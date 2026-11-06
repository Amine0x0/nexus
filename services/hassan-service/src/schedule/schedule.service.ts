import { Injectable, NotFoundException, ConflictException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { CreateScheduleDto } from './dto/create-schedule.dto.js';
import { UpdateScheduleDto } from './dto/update-schedule.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Parse a time string like "10:00 AM" or "14:30" into total minutes since midnight. */
function parseTimeToMinutes(timeStr: string): number | null {
  if (!timeStr) return null;
  const s = timeStr.trim().toUpperCase();
  // Matches "HH:MM AM/PM" or "HH:MM"
  const ampmMatch = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = parseInt(ampmMatch[2], 10);
    const period = ampmMatch[3];
    if (h < 1 || h > 12 || m > 59) return null;
    if (period === 'AM' && h === 12) h = 0;
    if (period === 'PM' && h !== 12) h += 12;
    return h * 60 + m;
  }
  const plainMatch = s.match(/^(\d{1,2}):(\d{2})$/);
  if (plainMatch) {
    const h = parseInt(plainMatch[1], 10);
    const m = parseInt(plainMatch[2], 10);
    return h <= 23 && m <= 59 ? h * 60 + m : null;
  }
  return null;
}

/** Parse duration strings like "90 Mins", "60 min", "1h 30m", "90" into minutes. */
function parseDurationToMinutes(durStr: string): number | null {
  if (!durStr) return null;
  const s = durStr.trim().toLowerCase();
  // "90 mins" / "60 min" / "45 minutes"
  const minsOnly = s.match(/^(\d+)\s*(?:min|mins|minutes)$/);
  if (minsOnly) return parseInt(minsOnly[1], 10);
  // "1h 30m" / "2h"
  const hhmm = s.match(/^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?$/);
  if (hhmm && (hhmm[1] || hhmm[2])) {
    return (parseInt(hhmm[1] || '0', 10) * 60) + parseInt(hhmm[2] || '0', 10);
  }
  // Plain number — treat as minutes
  const plain = s.match(/^(\d+)$/);
  if (plain) return parseInt(plain[1], 10);
  return null;
}

/** Format total minutes since midnight back to "HH:MM AM/PM". */
function minutesToTimeStr(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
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
  durationStr?: string | null,
  now: Date = new Date()
): { status: 'upcoming' | 'now' | 'finished'; badge_label: string } {
  if (!startTimeStr) {
    return { status: 'upcoming', badge_label: 'Upcoming' };
  }
  const startMins = parseTimeToMinutes(startTimeStr);
  const durMins = parseDurationToMinutes(durationStr || '') || 60;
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

@Injectable()
export class ScheduleService {
  constructor(private readonly prisma: PrismaService) {}

  async requireUser(userTagId: string) {
    if (!userTagId || !userTagId.trim()) {
      throw new UnauthorizedException('x-user-tag header is required');
    }
    const cleanTag = userTagId.trim();

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { userTagId: cleanTag },
          { username: cleanTag },
        ],
      },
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

    // 1. Check in schedule.users
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { userTagId: cleanTag },
          { username: cleanTag },
        ],
      },
    });

    if (user) {
      return {
        id: user.id,
        userTagId: user.userTagId,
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
        const res = await fetch(`${base}/user?userTagId=${encodeURIComponent(cleanTag)}`);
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
                userTagId: user.userTagId,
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

  async findUser(userTagId?: string, userId?: string) {
    if (userTagId) return this.findUserByTag(userTagId);
    if (!userId) throw new BadRequestException('userId or userTagId is required');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User with id "${userId}" was not found`);
    return {
      id: user.id,
      userTagId: user.userTagId,
      username: user.username,
      email: user.email || `${user.username}@nexuscampus.io`,
      avatarUrl: user.avatarUrl,
      role: 'USER',
    };
  }

  async create(userId: string, createScheduleDto: CreateScheduleDto) {
    const taskName = createScheduleDto.name || createScheduleDto.title || 'Untitled Task';

    const rawDate = typeof createScheduleDto.date === 'string' ? createScheduleDto.date.trim() : '';
    if (!rawDate || /^0+[\/\-]0+[\/\-]0+$/.test(rawDate)) {
      throw new BadRequestException('A valid date is required (cannot be 0/0/0000).');
    }

    const taskDate = new Date(createScheduleDto.date);
    const taskYear = taskDate.getFullYear();
    if (!Number.isFinite(taskDate.getTime()) || taskYear < 1970 || taskYear > 2100) {
      throw new BadRequestException('A valid date is required (between years 1970 and 2100, not 0/0/0000).');
    }

    // ── Time-conflict detection (scoped to this specific user) ────────────────
    const newStart = parseTimeToMinutes(createScheduleDto.startTime);
    const newDur = parseDurationToMinutes(createScheduleDto.duration);

    if (newStart === null || newDur === null || newDur < 1 || newDur > 1440 || newStart + newDur > 2880) {
      throw new BadRequestException('Use a valid time and a duration between 1 and 1440 minutes.');
    }

    if (newStart !== null && newDur !== null) {
      const newEnd = newStart + newDur;

      // Fetch tasks on the same calendar day for this specific user
      const dayStart = new Date(taskDate);
      dayStart.setUTCHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

      const sameDayTasks = await this.prisma.schedule.findMany({
        where: {
          date: { gte: new Date(dayStart.getTime() - 86400000), lt: dayEnd },
          userId: userId,
        },
      });

      // Check for overlaps
      for (const existing of sameDayTasks) {
        const exStart = parseTimeToMinutes(existing.startTime);
        const exDur = parseDurationToMinutes(existing.duration);
        if (exStart === null || exDur === null) continue;
        const dayOffset = Math.round((new Date(existing.date).setUTCHours(0,0,0,0) - dayStart.getTime()) / 60000);
        const existingStart = dayOffset + exStart;
        const exEnd = existingStart + exDur;

        const overlaps = newStart < exEnd && newEnd > existingStart;
        if (overlaps) {
          let nextFreeMinute = exEnd;
          const ordered = sameDayTasks
            .map(t => ({ task: t, start: parseTimeToMinutes(t.startTime), duration: parseDurationToMinutes(t.duration) }))
            .filter(t => t.start !== null && t.duration !== null)
            .map(t => ({
              ...t,
              absoluteStart: Math.round((new Date(t.task.date).setUTCHours(0,0,0,0) - dayStart.getTime()) / 60000) + t.start!
            }))
            .sort((a,b) => a.absoluteStart - b.absoluteStart);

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
            message: `Time slot ${createScheduleDto.startTime} conflicts with an existing task starting at ${conflictTime}.`,
            nextAvailableTime: nextAvailable,
            nextAvailableDate: nextDate.toISOString().slice(0, 10),
            conflictsWith: existing.name,
          });
        }
      }
    }
    // ─────────────────────────────────────────────────────────────────────────

    // ── Compute dynamic status ────────────────────────────────────────────────
    const dynamic = calculateDynamicStatus(
      createScheduleDto.date,
      createScheduleDto.startTime,
      createScheduleDto.duration,
    );

    const schedule = await this.prisma.schedule.create({
      data: {
        name: taskName,
        description: createScheduleDto.description ?? '',
        date: taskDate,
        startTime: createScheduleDto.startTime,
        duration: createScheduleDto.duration,
        status: dynamic.status,
        tag: createScheduleDto.tag ?? 'all',
        userId: userId,
      },
    });

    return {
      ...schedule,
      title: schedule.name,
      start_time: schedule.startTime,
      status: dynamic.status,
      badge_label: dynamic.badge_label,
    };
  }

  async findAll(userId: string, tag?: string, status?: string) {
    const where: any = { userId };
    if (tag && tag !== 'all') {
      where.tag = tag;
    }

    const items = await this.prisma.schedule.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const mapped = items.map((item) => {
      const dynamic = calculateDynamicStatus(item.date, item.startTime, item.duration);
      return {
        ...item,
        title: item.name,
        start_time: item.startTime,
        status: dynamic.status,
        badge_label: dynamic.badge_label,
      };
    });

    if (status && status !== 'all') {
      return mapped.filter((item) => item.status === status);
    }

    return mapped;
  }

  async findOne(id: string, userId?: string) {
    const where: any = { id };
    if (userId) {
      where.userId = userId;
    }
    const item = await this.prisma.schedule.findFirst({
      where,
    });
    if (!item) {
      throw new NotFoundException(`Schedule item with id "${id}" not found`);
    }
    const dynamic = calculateDynamicStatus(item.date, item.startTime, item.duration);
    return {
      ...item,
      title: item.name,
      start_time: item.startTime,
      status: dynamic.status,
      badge_label: dynamic.badge_label,
    };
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
    if (updateScheduleDto.date !== undefined) {
      const rawDate = typeof updateScheduleDto.date === 'string' ? updateScheduleDto.date.trim() : '';
      if (!rawDate || /^0+[\/\-]0+[\/\-]0+$/.test(rawDate)) {
        throw new BadRequestException('A valid date is required (cannot be 0/0/0000).');
      }
      const parsedDate = new Date(updateScheduleDto.date);
      const parsedYear = parsedDate.getFullYear();
      if (!Number.isFinite(parsedDate.getTime()) || parsedYear < 1970 || parsedYear > 2100) {
        throw new BadRequestException('A valid date is required (between years 1970 and 2100, not 0/0/0000).');
      }
      data.date = parsedDate;
    }
    if (updateScheduleDto.startTime) data.startTime = updateScheduleDto.startTime;
    if (updateScheduleDto.duration) data.duration = updateScheduleDto.duration;
    if (updateScheduleDto.tag !== undefined) data.tag = updateScheduleDto.tag;
    if (updateScheduleDto.status !== undefined) data.status = updateScheduleDto.status;

    const nextDate = data.date ?? existing.date;
    const nextStart = data.startTime ?? existing.startTime;
    const nextDuration = data.duration ?? existing.duration;
    const start = parseTimeToMinutes(nextStart);
    const duration = parseDurationToMinutes(nextDuration);
    if (start === null || duration === null || duration < 1 || duration > 1440 || start + duration > 2880) {
      throw new BadRequestException('Use a valid time and a duration between 1 and 1440 minutes.');
    }

    const nextDayStart = new Date(nextDate);
    nextDayStart.setUTCHours(0,0,0,0);
    const nextDayEnd = new Date(nextDayStart);
    nextDayEnd.setUTCDate(nextDayEnd.getUTCDate() + 1);

    const candidates = await this.prisma.schedule.findMany({
      where: {
        userId: existing.userId,
        id: { not: id },
        date: { gte: nextDayStart, lt: nextDayEnd }
      }
    });

    const collision = candidates.find(t => {
      const s = parseTimeToMinutes(t.startTime);
      const d = parseDurationToMinutes(t.duration);
      return s !== null && d !== null && start < s + d && start + duration > s;
    });

    if (collision) {
      throw new ConflictException({
        message: `Time slot ${nextStart} conflicts with ${collision.name}.`,
        conflictsWith: collision.name
      });
    }

    const dynamic = calculateDynamicStatus(nextDate, nextStart, nextDuration);
    if (updateScheduleDto.status === undefined) {
      data.status = dynamic.status;
    }

    try {
      const item = await this.prisma.schedule.update({
        where: { id },
        data,
      });

      const updatedDynamic = calculateDynamicStatus(item.date, item.startTime, item.duration);
      return {
        ...item,
        title: item.name,
        start_time: item.startTime,
        status: item.status,
        badge_label: updatedDynamic.badge_label,
      };
    } catch (e: any) {
      if (e?.code === 'P2025') {
        throw new NotFoundException(`Schedule item with id "${id}" not found`);
      }
      throw e;
    }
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
