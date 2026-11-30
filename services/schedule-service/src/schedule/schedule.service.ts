import { Injectable, NotFoundException, ConflictException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { CreateScheduleDto } from './dto/create-schedule.dto.js';
import { UpdateScheduleDto } from './dto/update-schedule.dto.js';
import { ImportScheduleDto } from './dto/import-schedule.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Parse a 24-hour time string like "14:30" or "09:00" into total minutes since midnight. */
function parseTimeToMinutes(timeStr: string): number | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  return h <= 23 && m <= 59 ? h * 60 + m : null;
}

/** Parse duration (number of minutes) into a valid integer. */
function parseDurationToMinutes(dur?: number | null): number | null {
  if (dur === null || dur === undefined) return null;
  const n = Number(dur);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/** Format total minutes since midnight back to 24-hour "HH:MM". */
function minutesToTimeStr(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Validates that date input is a finite, reasonable date between 1970 and 2100. */
function parseValidDate(dateInput: string): Date {
  const raw = typeof dateInput === 'string' ? dateInput.trim() : '';
  if (!raw || /^0+[\/\-]0+[\/\-]0+$/.test(raw)) {
    throw new BadRequestException('A valid date is required (cannot be 0/0/0000).');
  }
  const parsed = new Date(raw);
  const year = parsed.getFullYear();
  if (!Number.isFinite(parsed.getTime()) || year < 1970 || year > 2100) {
    throw new BadRequestException('A valid date is required (between years 1970 and 2100, not 0/0/0000).');
  }
  return parsed;
}

/**
 * Dynamically computes status based on date, start time, and duration:
 * - 'upcoming': current time has not reached the start time
 * - 'now': current time is between start time and start time + duration (In Progress)
 * - 'finished': current time has passed start time + duration
 */
function calculateDynamicStatus(
  dateInput: Date | string,
  startTimeStr?: string | null,
  durationInput?: number | null,
  now: Date = new Date()
): { status: 'upcoming' | 'now' | 'finished'; badge_label: string } {
  if (!startTimeStr) {
    return { status: 'upcoming', badge_label: 'Upcoming' };
  }
  const startMins = parseTimeToMinutes(startTimeStr);
  const durMins = parseDurationToMinutes(durationInput) || 60;
  if (startMins === null) {
    return { status: 'upcoming', badge_label: 'Upcoming' };
  }

  let year: number;
  let monthIndex: number;
  let day: number;

  if (dateInput instanceof Date) {
    year = dateInput.getUTCFullYear();
    monthIndex = dateInput.getUTCMonth();
    day = dateInput.getUTCDate();
  } else if (typeof dateInput === 'string') {
    const cleanDate = dateInput.includes('T') ? dateInput.split('T')[0] : dateInput;
    const parts = cleanDate.split('-').map(Number);
    if (parts.length === 3 && !parts.some(isNaN)) {
      year = parts[0];
      monthIndex = parts[1] - 1;
      day = parts[2];
    } else {
      const d = new Date(dateInput);
      year = d.getUTCFullYear();
      monthIndex = d.getUTCMonth();
      day = d.getUTCDate();
    }
  } else {
    return { status: 'upcoming', badge_label: 'Upcoming' };
  }

  const startHours = Math.floor(startMins / 60);
  const startMinutes = startMins % 60;
  const eventStart = new Date(year, monthIndex, day, startHours, startMinutes, 0, 0);
  const startMs = eventStart.getTime();
  const endMs = startMs + durMins * 60 * 1000;
  const nowMs = now.getTime();

  if (nowMs < startMs) {
    return { status: 'upcoming', badge_label: 'Upcoming' };
  }
  if (nowMs <= endMs) {
    return { status: 'now', badge_label: 'In Progress' };
  }
  return { status: 'finished', badge_label: 'Finished' };
}

// ---------------------------------------------------------------------------
// CSV / import helpers
// ---------------------------------------------------------------------------

type ImportRow = {
  name: string;
  date: string;
  startTime: string;
  duration: number;
  description: string;
};

type RowError = { row: number; field: string; message: string };

const MAX_IMPORT_ROWS = 500;

/** RFC-4180-ish parser: handles quoted cells, CRLF and escaped quotes. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function csvRows(text: string): Record<string, string>[] {
  const table = parseCsv(text).filter((r) => r.some((c) => c.trim() !== ''));
  if (table.length === 0) return [];
  const header = table[0].map((h) => h.trim());
  return table
    .slice(1)
    .map((cells) =>
      Object.fromEntries(header.map((h, i) => [h, (cells[i] ?? '').trim()])),
    );
}

function csvCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Identity used to make re-importing the same file a no-op. */
function importKey(name: string, date: string, startTime: string): string {
  return `${name.trim().toLowerCase()}|${date}|${startTime}`;
}

@Injectable()
export class ScheduleService {
  constructor(private readonly prisma: PrismaService) { }

  async requireUser(userTagId: string) {
    if (!userTagId || !userTagId.trim()) {
      throw new UnauthorizedException('x-user-tag header is required');
    }
    const cleanTag = userTagId.trim();

    let user = await this.prisma.user.findUnique({
      where: { userTagId: cleanTag },
    });

    if (!user) {
      try {
        const synced = await this.findUserByTag(cleanTag);
        user = await this.prisma.user.findUnique({ where: { id: synced.id } });
      } catch {
        // user not found in UserSeeder
      }
    }

    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findUserByTag(userTagId: string) {
    if (!userTagId || !userTagId.trim()) {
      throw new BadRequestException('userTagId is required');
    }
    const cleanTag = userTagId.trim();

    // 1. Check in schedule.users strictly by userTagId
    let user = await this.prisma.user.findUnique({
      where: { userTagId: cleanTag },
    });

    if (user) {
      return {
        id: user.id,
        username: user.username,
        email: user.email || `${user.username}@nexuscampus.io`,
        avatarUrl: user.avatarUrl,
        role: 'USER',
      };
    }

    // 2. Try fetching from UserSeeder if available and sync to schedule.users
    const seederUrl = process.env.USER_SEEDER_URL || 'http://user-seeder:6969';
    const candidateUrls = [seederUrl, 'http://localhost:6969', 'http://127.0.0.1:6969'];
    for (const base of candidateUrls) {
      try {
        const res = await fetch(`${base}/user?userTagId=${encodeURIComponent(cleanTag)}`, {
          signal: AbortSignal.timeout(1500),
        });
        if (res.ok) {
          const body = (await res.json()) as any;
          if (body?.data) {
            const firstTable = Object.values(body.data)[0] as any;
            if (firstTable) {
              const userTagID = firstTable.userTagId || firstTable.user_tag_id || cleanTag;
              const username = firstTable.username || cleanTag;
              const email = firstTable.email || null;
              const avatarUrl = firstTable.avatarUrl || firstTable.avatar_url || null;

              user = await this.prisma.user.upsert({
                where: { userTagId: userTagID },
                update: { username, email, avatarUrl },
                create: {
                  userTagId: userTagID,
                  username,
                  email,
                  avatarUrl,
                },
              });

              return {
                id: user.id,
                username: user.username,
                email: user.email || `${user.username}@nexuscampus.io`,
                avatarUrl: user.avatarUrl,
                role: 'USER',
              };
            }
          }
        }
      } catch {
        // Continue checking other candidates
      }
    }

    throw new NotFoundException(`User with userTagId "${cleanTag}" was not found in database`);
  }

  private async assertNoTimeConflict(
    userId: string,
    taskDate: Date,
    startTime: string,
    duration: number,
    excludeId?: string,
  ): Promise<void> {
    const newStart = parseTimeToMinutes(startTime);
    const newDur = parseDurationToMinutes(duration);

    if (newStart === null || newDur === null || newDur < 1 || newDur > 1440 || newStart + newDur > 2880) {
      throw new BadRequestException('Use a valid time and a duration between 1 and 1440 minutes.');
    }

    const newEnd = newStart + newDur;

    // Fetch tasks on the same calendar day for this specific user
    const dayStart = new Date(taskDate);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

    const where: any = {
      date: { gte: new Date(dayStart.getTime() - 86400000), lt: dayEnd },
      userId: userId,
    };
    if (excludeId) {
      where.id = { not: excludeId };
    }

    const sameDayTasks = await this.prisma.schedule.findMany({ where });

    // Check for overlaps
    for (const existing of sameDayTasks) {
      const exStart = parseTimeToMinutes(existing.startTime);
      const exDur = parseDurationToMinutes(existing.duration);
      if (exStart === null || exDur === null) continue;
      const dayOffset = Math.round((new Date(existing.date).setUTCHours(0, 0, 0, 0) - dayStart.getTime()) / 60000);
      const existingStart = dayOffset + exStart;
      const exEnd = existingStart + exDur;

      const overlaps = newStart < exEnd && newEnd > existingStart;
      if (overlaps) {
        let nextFreeMinute = exEnd;
        const ordered = sameDayTasks
          .map((t) => ({ task: t, start: parseTimeToMinutes(t.startTime), duration: parseDurationToMinutes(t.duration) }))
          .filter((t) => t.start !== null && t.duration !== null)
          .map((t) => ({
            ...t,
            absoluteStart: Math.round((new Date(t.task.date).setUTCHours(0, 0, 0, 0) - dayStart.getTime()) / 60000) + t.start!,
          }))
          .sort((a, b) => a.absoluteStart - b.absoluteStart);

        for (const t of ordered) {
          const tEnd = t.absoluteStart + t.duration!;
          if (t.absoluteStart < nextFreeMinute + newDur && tEnd > nextFreeMinute) {
            nextFreeMinute = tEnd;
          }
        }

        const conflictTime = minutesToTimeStr(exStart);
        const nextDate = new Date(dayStart);
        nextDate.setUTCDate(nextDate.getUTCDate() + Math.floor(nextFreeMinute / 1440));
        const nextAvailable = minutesToTimeStr(nextFreeMinute % 1440);
        throw new ConflictException({
          message: `Time slot ${startTime} conflicts with an existing task starting at ${conflictTime}.`,
          nextAvailableTime: nextAvailable,
          nextAvailableDate: nextDate.toISOString().slice(0, 10),
          conflictsWith: existing.name,
        });
      }
    }
  }

  private toScheduleResponse(item: any) {
    const dynamic = calculateDynamicStatus(item.date, item.startTime, item.duration);
    return {
      ...item,
      title: item.name,
      start_time: item.startTime,
      status: dynamic.status,
      badge_label: dynamic.badge_label,
    };
  }

  async create(userId: string, createScheduleDto: CreateScheduleDto) {
    const taskName = createScheduleDto.name || createScheduleDto.title || 'Untitled Task';
    const taskDate = parseValidDate(createScheduleDto.date);
    const newDur = Number(createScheduleDto.duration);

    await this.assertNoTimeConflict(
      userId,
      taskDate,
      createScheduleDto.startTime,
      newDur,
    );

    const dynamic = calculateDynamicStatus(
      createScheduleDto.date,
      createScheduleDto.startTime,
      newDur,
    );

    const schedule = await this.prisma.schedule.create({
      data: {
        name: taskName,
        description: createScheduleDto.description ?? '',
        date: taskDate,
        startTime: createScheduleDto.startTime,
        duration: newDur,
        status: dynamic.status,
        userId: userId,
      },
    });

    return this.toScheduleResponse(schedule);
  }

  async findAll(userId: string) {
    const items = await this.prisma.schedule.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return items.map((item: any) => this.toScheduleResponse(item));
  }

  async findOne(id: string, userId?: string) {
    const where: any = { id };
    if (userId) {
      where.userId = userId;
    }
    const item = await this.prisma.schedule.findFirst({ where });
    if (!item) {
      throw new NotFoundException(`Schedule item with id "${id}" not found`);
    }
    return this.toScheduleResponse(item);
  }

  async update(id: string, userId: string, updateScheduleDto: UpdateScheduleDto) {
    const existing = await this.prisma.schedule.findFirst({
      where: { id, userId },
    });
    if (!existing) throw new NotFoundException(`Schedule item with id "${id}" not found`);
    const data: Record<string, any> = {};

    const name = updateScheduleDto.name || updateScheduleDto.title;
    if (name) data.name = name;
    if (updateScheduleDto.description !== undefined) data.description = updateScheduleDto.description;
    if (updateScheduleDto.date !== undefined) data.date = parseValidDate(updateScheduleDto.date);
    if (updateScheduleDto.startTime) data.startTime = updateScheduleDto.startTime;
    if (updateScheduleDto.duration !== undefined) data.duration = Number(updateScheduleDto.duration);
    if (updateScheduleDto.status !== undefined) data.status = updateScheduleDto.status;

    const nextDate = data.date ?? existing.date;
    const nextStart = data.startTime ?? existing.startTime;
    const nextDuration = data.duration ?? existing.duration;

    await this.assertNoTimeConflict(existing.userId, nextDate, nextStart, nextDuration, id);

    if (updateScheduleDto.status === undefined) {
      data.status = calculateDynamicStatus(nextDate, nextStart, nextDuration).status;
    }

    try {
      const item = await this.prisma.schedule.update({
        where: { id },
        data,
      });

      return this.toScheduleResponse(item);
    } catch (e: any) {
      if (e?.code === 'P2025') {
        throw new NotFoundException(`Schedule item with id "${id}" not found`);
      }
      throw e;
    }
  }

  /**
   * Export every owned row as JSON or CSV from the same flat shape, so an export
   * can be fed straight back into `importSchedules`.
   */
  async exportSchedules(userTagId: string, format: 'json' | 'csv') {
    const user = await this.requireUser(userTagId);
    const rows = await this.prisma.schedule.findMany({
      where: { userId: user.id },
      orderBy: { date: 'asc' },
    });
    const flat = rows.map((row) => ({
      name: row.name,
      description: row.description ?? '',
      date: row.date.toISOString().slice(0, 10),
      startTime: row.startTime,
      duration: row.duration,
    }));
    if (format === 'json') return { format, body: flat };

    const header = 'name,description,date,startTime,duration';
    const lines = [
      header,
      ...flat.map((r) =>
        [r.name, r.description, r.date, r.startTime, r.duration]
          .map((v) => csvCell(String(v)))
          .join(','),
      ),
    ];
    return { format, body: `${lines.join('\r\n')}\r\n` };
  }

  /**
   * Bulk delete. Ids outside the caller's account are ignored rather than
   * reported, so the endpoint cannot be used to probe someone else's rows.
   */
  async removeMany(userTagId: string, ids: string[]) {
    const user = await this.requireUser(userTagId);
    const unique = [...new Set(ids)].slice(0, 100);
    if (unique.length === 0) throw new BadRequestException('ids must not be empty');
    const result = await this.prisma.schedule.deleteMany({
      where: { id: { in: unique }, userId: user.id },
    });
    return { requested: unique.length, deleted: result.count };
  }

  /**
   * Import with server-side validation.
   *
   * Validation happens before any write and collects every error instead of
   * failing on the first row; `dryRun` returns the same report plus a preview and
   * inserts nothing. Re-importing the same file creates no duplicates
   * (`name`+`date`+`startTime`), and all rows are inserted in one transaction.
   * The time-conflict check of `create()` is intentionally skipped: restoring a
   * calendar must not be rejected because the slot is now busy.
   */
  async importSchedules(userTagId: string, dto: ImportScheduleDto) {
    const user = await this.requireUser(userTagId);

    const rawRows: Record<string, unknown>[] =
      dto.format === 'csv'
        ? csvRows(String(dto.data ?? ''))
        : Array.isArray(dto.data)
          ? (dto.data as Record<string, unknown>[])
          : [];
    if (rawRows.length === 0) throw new BadRequestException('No data rows found');
    if (rawRows.length > MAX_IMPORT_ROWS) {
      throw new BadRequestException(`At most ${MAX_IMPORT_ROWS} rows per import`);
    }

    const errors: RowError[] = [];
    const valid: ImportRow[] = [];

    rawRows.forEach((raw, index) => {
      const rowNumber = index + 1;
      const name = String(raw.name ?? '').trim();
      const date = String(raw.date ?? '').trim();
      const startTime = String(raw.startTime ?? raw.start_time ?? '').trim();
      const duration = String(raw.duration ?? '').trim();
      const description = String(raw.description ?? '').trim();
      const rowErrors: RowError[] = [];

      if (!name || name.length > 120) {
        rowErrors.push({ row: rowNumber, field: 'name', message: 'name is required (max 120)' });
      }

      const parsedDate = new Date(`${date}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime())) {
        rowErrors.push({ row: rowNumber, field: 'date', message: 'date must be YYYY-MM-DD' });
      } else {
        const year = parsedDate.getUTCFullYear();
        if (year < 1970 || year > 2100) {
          rowErrors.push({ row: rowNumber, field: 'date', message: 'date must be between 1970 and 2100' });
        }
      }

      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
        rowErrors.push({ row: rowNumber, field: 'startTime', message: 'startTime must be HH:MM' });
      }

      const minutes = Number(duration);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
        rowErrors.push({ row: rowNumber, field: 'duration', message: 'duration must be 1..1440 minutes' });
      }
      if (description.length > 2000) {
        rowErrors.push({ row: rowNumber, field: 'description', message: 'description is too long' });
      }

      if (rowErrors.length > 0) {
        errors.push(...rowErrors);
        return;
      }

      valid.push({ name, date, startTime, duration: minutes, description });
    });

    // De-duplicate against existing rows and against earlier rows in the file.
    const existing = await this.prisma.schedule.findMany({
      where: { userId: user.id },
      select: { name: true, date: true, startTime: true },
    });
    const seen = new Set(
      existing.map((r) => importKey(r.name, r.date.toISOString().slice(0, 10), r.startTime)),
    );
    let duplicates = 0;
    const fresh = valid.filter((row) => {
      const key = importKey(row.name, row.date, row.startTime);
      if (seen.has(key)) {
        duplicates += 1;
        return false;
      }
      seen.add(key);
      return true;
    });

    if (dto.dryRun) {
      return {
        dryRun: true,
        total: rawRows.length,
        valid: valid.length,
        duplicates,
        errors,
        preview: fresh.slice(0, 10),
      };
    }

    if (fresh.length > 0) {
      await this.prisma.$transaction(
        fresh.map((row) =>
          this.prisma.schedule.create({
            data: {
              name: row.name,
              description: row.description,
              date: new Date(`${row.date}T00:00:00.000Z`),
              startTime: row.startTime,
              duration: row.duration,
              userId: user.id,
            },
          }),
        ),
      );
    }

    return {
      dryRun: false,
      total: rawRows.length,
      created: fresh.length,
      duplicates,
      errors,
    };
  }

  async remove(id: string, userId: string) {
    const existing = await this.prisma.schedule.findFirst({
      where: { id, userId },
    });
    if (!existing) throw new NotFoundException(`Schedule item with id "${id}" not found`);

    try {
      const item = await this.prisma.schedule.delete({
        where: { id },
      });
      return { success: true, id: item.id };
    } catch (e: any) {
      if (e?.code === 'P2025') {
        return { success: true, id, message: 'Item already removed' };
      }
      throw e;
    }
  }
}
