import { randomBytes } from 'crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  ServiceUnavailableException,
  Injectable,
  NotFoundException,
  Logger
} from '@nestjs/common';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Express } from 'express';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from './prisma.service';
import { KafkaService } from './kafka.service';
import { UserCheckService, parseId } from './auth-check.service';
import { PresenceReader } from './presence-reader.service';


class chat_service_log {
  private readonly logger = new Logger();
  constructor(place: string) {
    this.logger.log(`======== ${place}==================`);
  }
  log(param: any) : void {
    this.logger.log(param);
  };
}

const randomCode = () => randomBytes(24).toString('base64url');

function shortAgo(d: Date) {
  const mins = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

const TOPICS = { messages: 'messages', presence: 'presence' } as const;

const s = (v: bigint | number | string | null | undefined) =>
  v == null ? undefined : String(v);


const shapeMessage = (m: any) => ({
  id: s(m.messageId),
  channelId: s(m.channelId ?? m.dmChannelId),
  senderId: s(m.authorId),
  senderName: m.author?.username ?? 'Unknown',
  avatarUrl: m.author?.avatarUrl ?? null,
  message: m.content,
  createdAt: m.createdAt.toISOString(),
  editedAt: m.editedAt ? m.editedAt.toISOString() : null,
  attachments: (m.files ?? []).map((f: any) => ({
    id: s(f.fileId), name: f.name, size: f.size, type: f.type, url: `/api/files/${s(f.fileId)}`,
  })),
  replyTo: m.replyTo ? {
    id: s(m.replyTo.messageId),
    senderName: m.replyTo.author?.username ?? 'Unknown',
    message: m.replyTo.content,
  } : null,
  reactions: [...(m.reactions ?? []).reduce((groups: Map<string, string[]>, r: any) => {  
    const key = String(r.emoji);  
    const list = groups.get(key) ?? [];  
    list.push(s(r.userId)!);  
    groups.set(key, list);  
    return groups;  
  }, new Map<string, string[]>()).entries()].map(([emoji, userIds]) => ({ emoji, userIds })),  
});

@Injectable()
export class ChatService {
  private readonly uploadDir = resolve(process.env.UPLOAD_DIR ?? join(process.cwd(), 'data', 'uploads'));

  constructor(
    private readonly prisma: PrismaService,
    private readonly kafka: KafkaService,
    private readonly userCheck: UserCheckService,
    private readonly presenceReader: PresenceReader,
  ) {}

  private readonly messageInclude = {
    author: { select: { username: true, avatarUrl: true } },
    files: true,
    reactions: true,
    replyTo: { include: { author: { select: { username: true } } } },
  } as const;

  private async uid(userTagId: string): Promise<bigint> {
    return (await this.userCheck.requireUser(userTagId)).userId;
  }

  async getMe(userTagId: string) {
    const id = await this.uid(userTagId);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { userId: id }
    });
    return {
      id: s(user.userId), username: user.username, avatarUrl: user.avatarUrl,
      roleTitle: user.roleTitle, currentActivity: user.currentActivity,
    };
  }

  private shapeCollective(g: any) {
    return {
      id: s(g.guildId), name: g.name, iconUrl: g.iconUrl ?? null,
      ownerId: s(g.ownerId), memberCount: g.memberCount, maxMembers: 20,
    };
  }

  private async targetUser(id: string, name = 'id'): Promise<bigint> {
    const uid = parseId(id, name);
    const u = await this.prisma.user.findUnique({
      where: { userId: uid },
      select: { userId: true },
    });
    if (!u) throw new NotFoundException('User not found');
    return uid;
  }

  // ---------- users ----------
  async getUsers(userTagId: string) {
    const uid = await this.uid(userTagId);
    const users = await this.prisma.user.findMany({
      where: { userId: uid },
      select: { userId: true, username: true },
    });
    return users.map((u) => ({ id: s(u.userId), name: u.username, username: u.username }));
  }

  async getUser(id: string, userTagId: string) {
    const uid = parseId(id, 'id');
    await this.uid(userTagId);
    const user = await this.prisma.user.findUnique({ where: { userId: uid } });
    if (!user) throw new NotFoundException('User not found');
    const statuses = await this.presenceReader.statuses([uid]);
    return {
      id: s(user.userId),
      name: user.username,
      username: user.username,
      avatarUrl: user.avatarUrl,
      roleTitle: user.roleTitle,
      currentActivity: user.currentActivity,
      subject: user.currentActivity,
      status: statuses.get(String(uid)) ?? 'offline',
    };
  }

  async updateUser(
    id: string,
    userTagId: string,
    data: { name?: string; roleTitle?: string; currentActivity?: string; avatarUrl?: string },
  ) {
    const callerId = await this.uid(userTagId);
    const targetId = parseId(id, 'id');
    if (callerId !== targetId) throw new ForbiddenException('Cannot edit another user');
    await this.prisma.user.update({
      where: { userId: targetId },
      data: {
        username: data.name || undefined,
        roleTitle: data.roleTitle || undefined,
        currentActivity: data.currentActivity || undefined,
        avatarUrl: data.avatarUrl || undefined,
      },
    });
    return this.getUser(String(targetId), userTagId);
  }

  // ---------- guilds ("collectives") ----------
  private guildChannels(guildId: bigint) {
    return this.prisma.channel.findMany({
      where: { guildId, type: { not: 'CATEGORY' } },
      orderBy: { position: 'asc' },
      include: {
        _count: { select: { messages: true } },
        messages: { orderBy: { messageId: 'desc' }, take: 1, include: { author: { select: { username: true } } } },
      },
    });
  }

  private shapeRoom(c: any, memberCount: number, isMember: boolean) {
    const last = c.messages?.[0];
    return {
      id: s(c.channelId),
      channelId: s(c.channelId),
      collectiveId: s(c.guildId),
      name: c.name,
      topic: c.topic ?? '',
      icon: c.icon ?? 'tag',
      type: c.type,
      capacity: c.capacity,
      memberCount,
      messageCount: c._count?.messages ?? 0,
      isMember,
      lastMessage: last ? `${last.author?.username ?? 'Unknown'}: ${last.content}` : null,
      lastActiveAt: last ? last.createdAt.toISOString() : null,
    };
  }

  async getCollectives(userTagId: string) {
    const uid = await this.uid(userTagId);
    const memberships = await this.prisma.member.findMany({
      where: { userId: uid },
      select: { guildId: true },
    });
    const guildIds = memberships.map((m) => m.guildId);
    if (!guildIds.length) return [];
    const guilds = await this.prisma.guild.findMany({
      where: { guildId: { in: guildIds } },
      include: { owner: { select: { username: true } } },
      orderBy: { guildId: 'asc' },
    });
    return guilds.map((g) => this.shapeCollective(g));
  }

  async createCollective(userTagId: string, name: string) {
    const uid = await this.uid(userTagId);
    const trimmed = name?.trim() ?? '';
    if (!trimmed || trimmed.length > 50) throw new BadRequestException('Collective name must be 1-50 characters');
    const guild = await this.prisma.guild.create({
      data: {
        name: trimmed,
        ownerId: uid,
        memberCount: 1,
        members: { create: [{ userId: uid }] },
        channels: { create: [{ name: 'general', topic: 'General discussion' }] },
      },
    });
    await this.publishMembership([uid]);
    return this.shapeCollective(guild);
  }

  async getCollectiveRooms(collectiveId: string, userTagId: string) {
    const uid = await this.uid(userTagId);
    const gid = parseId(collectiveId, 'collectiveId');
    const guild = await this.prisma.guild.findUnique({ where: { guildId: gid } });
    if (!guild) throw new NotFoundException('Collective not found');
    const isMember = !!(await this.prisma.member.findUnique({
      where: { guildId_userId: { guildId: gid, userId: uid } },
    }));
    if (!isMember) throw new ForbiddenException('Not a member of this collective');
    const channels = await this.guildChannels(gid);
    return channels.filter((c) => c.type === 'TEXT').map((c) => this.shapeRoom(c, guild.memberCount, isMember));
  }

  async createCollectiveRoom(
    collectiveId: string,
    userTagId: string,
    data: { name: string; topic?: string; capacity?: number; icon?: string; type?: string },
  ) {
    const uid = await this.uid(userTagId);
    const gid = parseId(collectiveId, 'collectiveId');
    const guild = await this.prisma.guild.findUnique({ where: { guildId: gid } });
    if (!guild) throw new NotFoundException('Collective not found');
    await this.assertMember(gid, uid);
    if (guild.ownerId !== uid) throw new ForbiddenException('Only the owner can create rooms');
    const name = data.name?.trim() ?? '';
    const topic = data.topic?.trim() ?? '';
    if (!name || name.length > 32 || topic.length > 120) throw new BadRequestException('Room name or topic is invalid');
    const count = await this.prisma.channel.count({ where: { guildId: gid } });
    const channel = await this.prisma.channel.create({
      data: {
        guildId: gid,
        name: name.toLowerCase().replace(/\s+/g, '-'),
        topic: topic || null,
        icon: data.icon || 'tag',
        type: 'TEXT',
        capacity: Math.min(Math.max(Number(data.capacity) || 100, 2), 100_000),
        position: count,
      },
    });
    await this.publishMembershipForGuild(gid);
    return { id: s(channel.channelId), collectiveId: s(gid), name: channel.name, topic: channel.topic ?? '', type: 'TEXT' };
  }

  async deleteCollective(collectiveId: string, userTagId: string) {
    const uid = await this.uid(userTagId);
    const gid = parseId(collectiveId, 'collectiveId');
    const { members, files } = await this.prisma.$transaction(async (tx) => {
      const guild = await tx.guild.findUnique({ where: { guildId: gid }, select: { ownerId: true } });
      if (!guild) throw new NotFoundException('Collective not found');
      if (guild.ownerId !== uid) throw new ForbiddenException('Only the owner can delete this collective');
      const members = await tx.member.findMany({ where: { guildId: gid }, select: { userId: true } });
      const files = await tx.file.findMany({ where: { message: { channel: { guildId: gid } } }, select: { path: true } });
      const deleted = await tx.guild.deleteMany({ where: { guildId: gid } });
      if (deleted.count === 0) throw new NotFoundException('Collective not found');
      return { members, files };
    });
    for (const f of files) await unlink(f.path).catch(() => {});
    await this.publishMembership(members.map((m) => m.userId));
    return { ok: true };
  }

  async leaveCollective(collectiveId: string, userTagId: string) {
    const uid = await this.uid(userTagId);
    const gid = parseId(collectiveId, 'collectiveId');
    await this.prisma.$transaction(async (tx) => {
      const guild = await tx.guild.findUnique({ where: { guildId: gid }, select: { ownerId: true } });
      if (!guild) throw new NotFoundException('Collective not found');
      if (guild.ownerId === uid) throw new ForbiddenException('The owner cannot leave. Delete the collective instead.');
      const removed = await tx.member.deleteMany({ where: { guildId: gid, userId: uid } });
      if (removed.count === 0) throw new ForbiddenException('Not a member of this collective');
      await tx.guild.updateMany({
        where: { guildId: gid, memberCount: { gt: 0 } },
        data: { memberCount: { decrement: 1 } },
      });
    });
    let memberIds: bigint[] = [];
    try {
      const members = await this.prisma.member.findMany({ where: { guildId: gid }, select: { userId: true } });
      memberIds = members.map((m) => m.userId);
    } catch (e) {
      console.error(`member lookup failed after leave for guild ${gid}:`, e);
    }
    await this.publishMembership([uid, ...memberIds]);
    return { ok: true };
  }

  async deleteRoom(roomId: string, userTagId: string) {
    const uid = await this.uid(userTagId);
    const cid = parseId(roomId, 'roomId');
    const { members, files } = await this.prisma.$transaction(async (tx) => {
      const room = await tx.channel.findUnique({ where: { channelId: cid } });
      if (!room) throw new ForbiddenException('No access');
      const guild = await tx.guild.findUnique({ where: { guildId: room.guildId }, select: { ownerId: true } });
      if (!guild || guild.ownerId !== uid) throw new ForbiddenException('Only the owner can delete this room');
      const members = await tx.member.findMany({ where: { guildId: room.guildId }, select: { userId: true } });
      const files = await tx.file.findMany({ where: { message: { channelId: cid } }, select: { path: true } });
      const deleted = await tx.channel.deleteMany({ where: { channelId: cid } });
      if (deleted.count === 0) throw new ForbiddenException('No access');
      return { members, files };
    });
    for (const f of files) await unlink(f.path).catch(() => {});
    await this.publishMembership(members.map((m) => m.userId));
    return { ok: true };
  }

  // ---------- membership / invites ----------
  private async assertMember(guildId: bigint, userId: bigint) {
    const ok = await this.prisma.member.findUnique({
      where: { guildId_userId: { guildId, userId } },
    });
    if (!ok) throw new ForbiddenException('Not a member of this collective');
  }

  private async publishMembership(userIds: bigint[]) {  
    const ids = [...new Set(userIds.map((id) => BigInt(id)))];  
    const results = await Promise.all(ids.map((id) =>  
      this.kafka.publish('membership', `user:${id}`, { user_id: String(id) })));  
    if (results.includes(false))  
      console.error(`membership event lost for ${results.filter(r => !r).length} user(s) — gateway sessions may be stale until revalidation`);  
  }
  
  private async publishMembershipForGuild(guildId: bigint) {  
    try {  
      const members = await this.prisma.member.findMany({ where: { guildId }, select: { userId: true } });  
      await this.publishMembership(members.map((m) => m.userId));  
    } catch (e) {  
      console.error(`membership lookup failed for guild ${guildId} — sessions resync via revalidator:`, e);  
    }  
  }  
  // async joinRoom(roomId: string, userTagId: string) {
  //   const uid = await this.uid(userTagId);
  //   const cid = parseId(roomId, 'roomId');
  //   const channel = await this.prisma.channel.findUnique({ where: { channelId: cid } });
  //   if (!channel) throw new NotFoundException('Room not found');
  //   const member = await this.prisma.member.findUnique({
  //     where: { guildId_userId: { guildId: channel.guildId, userId: uid } },
  //   });
  //   if (!member) {
  //     await this.prisma.$transaction([
  //       this.prisma.member.create({ data: { guildId: channel.guildId, userId: uid } }),
  //       this.prisma.guild.update({
  //         where: { guildId: channel.guildId },
  //         data: { memberCount: { increment: 1 } },
  //       }),
  //     ]);
  //   }
  //   return { ok: true, collectiveId: s(channel.guildId) };
  // }

  async createInvite(collectiveId: string, userTagId: string) {
    const uid = await this.uid(userTagId);
    const gid = parseId(collectiveId, 'collectiveId');
    await this.assertMember(gid, uid);
    const guild = await this.prisma.guild.findUniqueOrThrow({ where: { guildId: gid } });
    if (guild.memberCount >= 20)
      throw new ConflictException(`${guild.name} is full (20/20)`);
    const invite = await this.prisma.invite.create({
      data: {
        guildId: gid,
        code: randomCode(),
        createdById: uid,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    return {
      code: invite.code
    };
  }

  async Direct_removeMember(collectiveId: string, targetUserId: string, userTagId: string) {  
    const uid = await this.uid(userTagId);  
    const gid = parseId(collectiveId, 'collectiveId');  
    const target = await this.targetUser(targetUserId, 'userId');  
    const guild = await this.prisma.guild.findUnique({ where: { guildId: gid } });  
    if (!guild) throw new NotFoundException('Collective not found');  
    if (guild.ownerId !== uid) throw new ForbiddenException('Only the owner can remove members');  
    if (target === uid) throw new BadRequestException('The owner cannot be removed. Delete the collective instead.');  
    
    const existing = await this.prisma.member.findUnique({  
      where: { guildId_userId: { guildId: gid, userId: target } },  
    });  
    if (!existing) throw new NotFoundException('User is not a member of this collective');  
    
    await this.prisma.$transaction([  
      this.prisma.member.delete({ where: { guildId_userId: { guildId: gid, userId: target } } }),  
      this.prisma.guild.update({ where: { guildId: gid }, data: { memberCount: { decrement: 1 } } }),  
    ]);  
    
    const members = await this.prisma.member.findMany({ where: { guildId: gid }, select: { userId: true } });  
    await this.publishMembership([target, ...members.map((m) => m.userId)]);  
    return { ok: true };  
  }



async joinByInvite(token: string, userTagId: string) {  
    const uid = await this.uid(userTagId);  
    const invite = await this.prisma.invite.findUnique({ where: { code: String(token ?? '') } });  
    if (!invite) throw new NotFoundException('This invite code is not valid');  
  
    // (b) expired invites are dead — clean them up and reject  
    if (invite.expiresAt && invite.expiresAt < new Date()) {  
      await this.prisma.invite.delete({ where: { code: invite.code } }).catch(() => {});  
      throw new ForbiddenException('This invite code has expired');  
    }  
  
    // (a) banned users can never join this collective, even with a fresh code  
    const banned = await this.prisma.guildBan.findUnique({  
      where: { guildId_userId: { guildId: invite.guildId, userId: uid } },  
      select: { guildId: true },  
    });  
    if (banned) throw new ForbiddenException('You are banned from this collective');  
  
    const existing = await this.prisma.member.findUnique({  
      where: { guildId_userId: { guildId: invite.guildId, userId: uid } },  
    });  
    if (!existing) {  
      try {  
        await this.prisma.$transaction(async (tx) => {  
          // (c) consume the invite atomically — only succeeds if still unused.  
          // If two requests race, one gets count=0 and fails.  
          const consumed = await tx.invite.updateMany({  
            where: { code: invite.code, usedAt: null },  
            data: { usedAt: new Date() },  
          });  
          if (consumed.count !== 1) {  
            throw new ConflictException('This invite code has already been used');  
          }  
          const guild = await tx.guild.updateMany({  
            where: { guildId: invite.guildId, memberCount: { lt: 20 } },  
            data: { memberCount: { increment: 1 } },  
          });  
          if (guild.count !== 1) {  
            const full = await tx.guild.findUniqueOrThrow({ where: { guildId: invite.guildId }, select: { name: true } });  
            throw new ConflictException(`${full.name} is full`);  
          }  
          await tx.member.create({ data: { guildId: invite.guildId, userId: uid } });  
        });  
      } catch (error) {  
        if (error instanceof ConflictException) throw error;  
        // concurrent join via another code — treat as already a member  
        if ((error as { code?: string })?.code === 'P2002') {  
          throw new ConflictException('Already a member');  
        }  
        throw error;  
      }  
    }  
    const guild = await this.prisma.guild.findUniqueOrThrow({ where: { guildId: invite.guildId } });  
    const members = await this.prisma.member.findMany({ where: { guildId: invite.guildId }, select: { userId: true } });  
    await this.publishMembership(members.map((m) => m.userId));  
    return this.shapeCollective(guild);  
  }

  // ---------- messages ----------
  /**
   * Resolve a room id against BOTH channel tables. Missing room -> 403
   * (same as no access) so ids can't be probed.
   */
  private async resolveChannel(cid: bigint) {
    const guildChannel = await this.prisma.channel.findUnique({ where: { channelId: cid } });
    if (guildChannel) return { kind: 'guild' as const, channel: guildChannel };
    const dmChannel = await this.prisma.directChannel.findUnique({ where: { channelId: cid } });
    if (dmChannel) return { kind: 'dm' as const, channel: dmChannel };
    throw new ForbiddenException('No access');
  }

  /** Membership check that works for guild channels and DM channels alike. */
  private async assertCanReadChannel(channelId: bigint, userId: bigint) {
    const resolved = await this.resolveChannel(channelId);
    if (resolved.kind === 'guild') {
      await this.assertMember(resolved.channel.guildId, userId);
    } else {  
    const members = await this.prisma.directChannelMember.findMany({  
    where: { channelId },  
    select: { userId: true },  
    });  

    const me = members.find(m => m.userId === userId);  
    const other = members.find(m => m.userId !== userId);  
    if (!me || !other)
      throw new ForbiddenException('Not a member of this conversation');  
    const [friendship, block] = await Promise.all([  
    this.prisma.friendship.findFirst({  
      where: { OR: [{ userId, friendId: other.userId }, { userId: other.userId, friendId: userId }] },  
      select: { userId: true },  
    }),  
    this.prisma.block.findFirst({  
      where: { OR: [{ blockerId: userId, blockedId: other.userId }, { blockerId: other.userId, blockedId: userId }] },  
      select: { blockerId: true },  
      }),  
    ]);  
    if (!friendship || block)
      throw new ForbiddenException('Not a member of this conversation');  
    }  
    return resolved;
  }

  async getRoomMessages(roomId: string, userTagId: string, limit = 50, before?: string) {  
    const uid = await this.uid(userTagId);  
    const cid = parseId(roomId, 'roomId');  
    const beforeId = before ? parseId(before, 'before') : undefined;  
    const resolved = await this.assertCanReadChannel(cid, uid);  
    const take = Math.min(Math.max(Number(limit) || 50, 1), 100);  
  
    // owner-muted members: their messages are hidden from everyone in this collective  
    let hiddenIds: bigint[] = [];  
    if (resolved.kind === 'guild') {  
      const muted = await this.prisma.member.findMany({  
        where: { guildId: resolved.channel.guildId, muted: true },  
        select: { userId: true },  
      });  
      hiddenIds = muted.map(m => m.userId);  
    }  
  
    const messages = await this.prisma.message.findMany({  
      where: {  
        ...(resolved.kind === 'guild' ? { channelId: cid } : { dmChannelId: cid }),  
        ...(beforeId !== undefined ? { messageId: { lt: beforeId } } : {}),  
        ...(hiddenIds.length ? { authorId: { notIn: hiddenIds } } : {}),  
      },  
      orderBy: { messageId: 'desc' },  
      take: take + 1,  
      include: this.messageInclude,  
    });  
    const hasMore = messages.length > take;  
    return {  
      items: messages.slice(0, take).reverse().map(shapeMessage),  
      hasMore,  
    };  
  }  

  /** Guild channels only (used by the roster endpoint). */
  private async assertGuildChannel(channelId: bigint, userId: bigint) {
    const resolved = await this.resolveChannel(channelId);
    if (resolved.kind !== 'guild') throw new ForbiddenException('No access');
    await this.assertMember(resolved.channel.guildId, userId);
    return resolved.channel;
  }

  /** Public entry: caller identified by userTagId. */
  async createRoomMessage(roomId: string, userTagId: string, content: string, replyToId?: string, files: Express.Multer.File[] = []) {
    const uid = await this.uid(userTagId);
    const cid = parseId(roomId, 'roomId');
    return this.postMessage(uid, cid, content, replyToId, files);
  }

  /** Internal: identity already verified. validate -> persist -> publish to Kafka. */
  private async postMessage(uid: bigint, cid: bigint, content: string, replyToId?: string, files: Express.Multer.File[] = []) {
    const text = String(content ?? '').trim();
    if (!text && files.length === 0) throw new BadRequestException('Empty message');
    if (text.length > 4000) throw new BadRequestException('Message too long');
    if (files.length > 5) throw new BadRequestException('A message can contain at most 5 files');
    const resolved = await this.assertCanReadChannel(cid, uid);
    if (resolved.kind === 'guild') {  
      const member = await this.prisma.member.findUnique({  
        where: { guildId_userId: { guildId: resolved.channel.guildId, userId: uid } },  
        select: { muted: true },  
      });  
      if (member?.muted) throw new ForbiddenException('You are muted in this collective');  
    }  
    const replyId = replyToId ? parseId(replyToId, 'replyToId') : undefined;
    if (replyId) {
      const original = await this.prisma.message.findUnique({ where: { messageId: replyId }, select: { channelId: true, dmChannelId: true } });
      if (!original || (original.channelId ?? original.dmChannelId) !== cid) throw new BadRequestException('Reply must belong to this channel');
    }
    const stored = files.map((file) => this.validateUpload(file));
    try {
      await mkdir(this.uploadDir, { recursive: true });  
      await Promise.all(stored.map((file, index) => writeFile(file.path, files[index].buffer)));
      const message = await this.prisma.message.create({
        data: {
          ...(resolved.kind === 'guild' ? { channelId: cid } : { dmChannelId: cid }),
          authorId: uid,
          content: text,
          replyToId: replyId,
          files: stored.length ? { create: stored.map((f) => ({ name: f.name, size: f.size, type: f.type, path: f.path })) } : undefined,
        },
        include: this.messageInclude,
      });

      const payload = {
        channel_id: String(cid),
        ...(resolved.kind === 'guild' ? { guild_id: String(resolved.channel.guildId) } : {}),
        message_id: String(message.messageId),
        type: 'MESSAGE_CREATE',
        message: shapeMessage(message),
      };
      void this.kafka.publish(TOPICS.messages, `channel:${cid}`, payload);
      return shapeMessage(message);
    } catch (err) {
      await Promise.allSettled(stored.map((f) => unlink(f.path)));
      if (
        err instanceof HttpException ||
        err instanceof Prisma.PrismaClientKnownRequestError ||
        err instanceof Prisma.PrismaClientUnknownRequestError ||
        err instanceof Prisma.PrismaClientInitializationError ||
        err instanceof Prisma.PrismaClientValidationError ||
        err instanceof Prisma.PrismaClientRustPanicError
      ) {
        throw err;
      }
      console.error('postMessage failed:', err);
      throw new ServiceUnavailableException('Message could not be sent');
    }  
  }

  async editMessage(messageId: string, userTagId: string, content: string) {  
    const uid = await this.uid(userTagId);  
    const mid = parseId(messageId, 'messageId');  
    const text = String(content ?? '').trim();  
    if (!text) throw new BadRequestException('Empty message');  
    if (text.length > 4000) throw new BadRequestException('Message too long');  
  
    const message = await this.prisma.message.findUnique({ where: { messageId: mid } });  
    if (!message) throw new NotFoundException('Message not found');  
    if (message.authorId !== uid) throw new ForbiddenException('You can only edit your own messages');  
  
    const messageChannelId = message.channelId ?? message.dmChannelId;  
    await this.assertCanReadChannel(messageChannelId!, uid);   // ← ADD THIS  
  
    const updated = await this.prisma.message.update({  
      where: { messageId: mid },  
      data: { content: text, editedAt: new Date() },  
      include: this.messageInclude,  
    });  
    void this.kafka.publish(TOPICS.messages, `channel:${messageChannelId}`, {  
      channel_id: String(messageChannelId),  
      message_id: String(mid),  
      type: 'MESSAGE_UPDATE', message: shapeMessage(updated),  
    });  
    return shapeMessage(updated);  
  }  

  async deleteMessage(messageId: string, userTagId: string) {
    const uid = await this.uid(userTagId);
    const mid = parseId(messageId, 'messageId');

    const { files, channelId } = await this.prisma.$transaction(async (tx) => {
      const message = await tx.message.findUnique({
        where: { messageId: mid },
        include: { files: true },
      });
      if (!message) throw new NotFoundException('Message not found');
      if (message.authorId !== uid) throw new ForbiddenException('You can only delete your own messages');
      const deleted = await tx.message.deleteMany({ where: { messageId: mid, authorId: uid } });
      if (deleted.count === 0) throw new NotFoundException('Message not found');
      return { files: message.files, channelId: message.channelId ?? message.dmChannelId };
    });
    // remove the blobs from disk — File rows are cascade-deleted, files are not
    for (const f of files) await unlink(f.path).catch(() => {});

    void this.kafka.publish(TOPICS.messages, `channel:${channelId}`, {
      channel_id: String(channelId),
      message_id: String(mid),
      type: 'MESSAGE_DELETE',
      timestamp: new Date().toISOString(),
    });
    return { ok: true };
  }

  private matchesFileSignature(extension: string, buf: Buffer): boolean {
    if (extension === 'txt' || extension === 'md') return !buf.subarray(0, 8192).includes(0);
    if (extension === 'png') return buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (extension === 'jpg' || extension === 'jpeg') return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    if (extension === 'gif') return buf.length >= 6 && (buf.subarray(0, 6).toString('ascii') === 'GIF87a' || buf.subarray(0, 6).toString('ascii') === 'GIF89a');
    if (extension === 'webp') return buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
    if (extension === 'pdf') return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
    if (extension === 'zip' || extension === 'docx' || extension === 'xlsx' || extension === 'pptx') {
      return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07);
    }
    return false;
  }

  private validateUpload(file: Express.Multer.File) {
    const allowed: Record<string, string> = {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
      pdf: 'application/pdf', txt: 'text/plain', md: 'text/markdown', zip: 'application/zip',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    };
    const safeName = String(file.originalname ?? 'file').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 255) || 'file';
    const extension = safeName.includes('.') ? safeName.split('.').pop()?.toLowerCase() ?? '' : '';
    const type = Object.hasOwn(allowed, extension) ? allowed[extension] : undefined;
    if (typeof type !== 'string') throw new BadRequestException(`${safeName}: this file type is not allowed`);
    if (!file.size || file.size <= 0 || !file.buffer?.length) throw new BadRequestException(`${safeName}: file is empty`);
    if (file.size > 100 * 1024 * 1024) throw new BadRequestException(`${safeName}: file exceeds the 100 MB limit`);
    if (!this.matchesFileSignature(extension, file.buffer)) {
      throw new BadRequestException(`${safeName}: file content does not match .${extension}`);
    }
    const id = randomBytes(16).toString('hex');
    return { name: safeName, size: file.size, type, path: join(this.uploadDir, id) };
  }

  async getFile(fileId: string, userTagId: string) {  
    const uid = await this.uid(userTagId);  
    const id = parseId(fileId, 'fileId');  
    const file = await this.prisma.file.findUnique({ where: { fileId: id }, include: { message: true } });  
    if (!file || !file.message) throw new NotFoundException('File not found');  
    await this.assertCanReadChannel(file.message.channelId ?? file.message.dmChannelId!, uid);  
    return file;  
}  

  async toggleReaction(messageId: string, userTagId: string, emoji: string) {
    const uid = await this.uid(userTagId);
    if (!emoji || emoji.length > 16 || /^\d+$/.test(emoji)
      || ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf'].includes(emoji))
      throw new BadRequestException('Invalid reaction');
    const mid = parseId(messageId, 'messageId');
    const message = await this.prisma.message.findUnique({ where: { messageId: mid } });
    if (!message) throw new NotFoundException('Message not found');
    const channelId = message.channelId ?? message.dmChannelId;
    await this.assertCanReadChannel(channelId!, uid);

    const updated = await this.prisma.$transaction(async (tx) => {
      const removed = await tx.reaction.deleteMany({
        where: { messageId: mid, userId: uid, emoji },
      });
      if (removed.count === 0) {
        try {
          await tx.reaction.create({ data: { messageId: mid, userId: uid, emoji } });
        } catch (err) {
          if ((err as { code?: string })?.code !== 'P2002') throw err;
        }
      }
      const next = await tx.message.findUnique({ where: { messageId: mid }, include: this.messageInclude });
      if (!next) throw new NotFoundException('Message not found');
      return next;
    });
    void this.kafka.publish(TOPICS.messages, `channel:${channelId}`, { channel_id: String(channelId), message_id: String(mid), type: 'MESSAGE_UPDATE', message: shapeMessage(updated) });
    return shapeMessage(updated).reactions;
  }

  // ---------- roster / presence ----------
  async getRoomMembers(roomId: string, userTagId: string) {
    const uid = await this.uid(userTagId);
    const cid = parseId(roomId, 'roomId');
    const channel = await this.assertGuildChannel(cid, uid);
    const members = await this.prisma.member.findMany({
      where: { guildId: channel.guildId },
      include: {
        user: {
          select: {
            username: true,
            avatarUrl: true,
            roleTitle: true,
            currentActivity: true,
            lastPresence: true,
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });
    const statuses = await this.presenceReader.statuses(members.map((m) => m.userId));
        return members.map((m) => ({  
      id: s(m.userId),  
      userId: s(m.userId),  
      username: m.user.username,  
      name: m.user.username,  
      nickname: m.nickname,  
      avatarUrl: m.user.avatarUrl,  
      roleTitle: m.user.roleTitle,  
      currentActivity: m.user.currentActivity,  
      status: statuses.get(String(m.userId)) ?? 'offline',
      muted: m.muted,  
    }));  
  }

  async setPresence(userTagId: string, status: string) {
    const uid = await this.uid(userTagId);
    if (!['online', 'idle', 'dnd'].includes(status))
      throw new BadRequestException('bad status');
    await this.prisma.user.update({
      where: { userId: uid },
      data: { lastPresence: status },
    });
    void this.kafka.publish(TOPICS.presence, `user:${uid}`, {
      user_id: String(uid),
      status,
      timestamp: new Date().toISOString(),
    });
    return { ok: true };
  }

  // ---------- DMs (friend graph, direct channels) ----------
  async getDirectMessages(userTagId: string) {
    const uid = await this.uid(userTagId);
    const friendships = await this.prisma.friendship.findMany({
      where: { userId: uid },
      include: {
        friend: {
          select: {
            username: true,
            avatarUrl: true,
            roleTitle: true,
            lastPresence: true,
          },
        },
      },
    });
    if (!friendships.length) return [];

    const statuses = await this.presenceReader.statuses(friendships.map((f) => f.friendId));
    const pairs = friendships.map((f) => ({
      userA: uid < f.friendId ? uid : f.friendId,
      userB: uid < f.friendId ? f.friendId : uid,
    }));
    const dms = await this.prisma.directChannel.findMany({ where: { OR: pairs } });
    const dmByPair = new Map(dms.map((dm) => [`${dm.userA}:${dm.userB}`, dm]));
    const dmIds = dms.map((dm) => dm.channelId);

    const readStates = dmIds.length
      ? await this.prisma.directChannelMember.findMany({
          where: { channelId: { in: dmIds }, userId: uid },
          select: { channelId: true, lastReadMessageId: true },
        })
      : [];
    const readMap = new Map(readStates.map((r) => [r.channelId, r.lastReadMessageId ?? 0n]));

    const dmMeta = new Map<bigint, { last: { authorId: bigint; content: string; createdAt: Date; author: { username: string } } | null; unread: number }>();
    for (let i = 0; i < dmIds.length; i += 4) {
      const batch = dmIds.slice(i, i + 4);
      await Promise.all(
        batch.map(async (channelId) => {
          const lastReadId = readMap.get(channelId) ?? 0n;
          const [last, unread] = await Promise.all([
            this.prisma.message.findFirst({
              where: { dmChannelId: channelId },
              orderBy: { messageId: 'desc' },
              include: { author: { select: { username: true } } },
            }),
            this.prisma.message.count({
              where: { dmChannelId: channelId, authorId: { not: uid }, messageId: { gt: lastReadId } },
            }),
          ]);
          dmMeta.set(channelId, { last, unread });
        }),
      );
    }

    return friendships.map((f) => {
      const lo = uid < f.friendId ? uid : f.friendId;
      const hi = uid < f.friendId ? f.friendId : uid;
      const dm = dmByPair.get(`${lo}:${hi}`);
      const status = statuses.get(String(f.friendId)) ?? 'offline';
      if (!dm) {
        return {
          partnerId: s(f.friendId), id: s(f.friendId), name: f.friend.username, username: f.friend.username,
          avatarUrl: f.friend.avatarUrl, roleTitle: f.friend.roleTitle, status,
          channelId: null, lastMessage: null, lastActiveLabel: '', unreadCount: 0,
        };
      }
      const meta = dmMeta.get(dm.channelId);
      const last = meta?.last ?? null;
      return {
        partnerId: s(f.friendId),
        id: s(f.friendId),
        name: f.friend.username,
        username: f.friend.username,
        avatarUrl: f.friend.avatarUrl,
        roleTitle: f.friend.roleTitle,
        status,
        channelId: s(dm.channelId),
        lastMessage: last ? `${last.authorId === uid ? 'You' : last.author.username}: ${last.content}` : null,
        lastActiveLabel: last ? shortAgo(last.createdAt) : '',
        unreadCount: meta?.unread ?? 0,
      };
    });
  }

  async getDirectMessageHistory(userTagId: string, partnerId: string) {
    const logger = new chat_service_log('getDirectMessageHistory');

    const uid = await this.uid(userTagId);
    const pid = await this.targetUser(partnerId, 'partnerId');
    
    await this.assertFriends(uid, pid);
    const dm = await this.getOrCreateDm(uid, pid);
    
    const messages = await this.prisma.message.findMany({
      where: { dmChannelId: dm.channelId },
      orderBy: { messageId: 'desc' },
      take: 51,
      include: this.messageInclude,
    });
    return {
      channelId: s(dm.channelId),
      items: messages.slice(0, 50).reverse().map(shapeMessage),
      hasMore: messages.length > 50,
    };
  }

  async markDmRead(userTagId: string, partnerId: string) {
    const uid = await this.uid(userTagId);
    const pid = await this.targetUser(partnerId, 'partnerId');
    await this.assertFriends(uid, pid);
    const lo = uid < pid ? uid : pid;
    const hi = uid < pid ? pid : uid;
    const dm = await this.prisma.directChannel.findUnique({ where: { userA_userB: { userA: lo, userB: hi } } });
    if (!dm) return { ok: true };
    const last = await this.prisma.message.findFirst({ where: { dmChannelId: dm.channelId }, orderBy: { messageId: 'desc' }, select: { messageId: true } });
    if (last)  
      await this.prisma.directChannelMember.updateMany({  
        where: { channelId: dm.channelId, userId: uid },  
        data: { lastReadMessageId: last.messageId },  
      });  
    return { ok: true };
  }

  async sendDirectMessage(userTagId: string, partnerId: string, content: string) {
    const uid = await this.uid(userTagId);
    const pid = await this.targetUser(partnerId, 'partnerId');
    await this.assertFriends(uid, pid);
    const dm = await this.getOrCreateDm(uid, pid);
    return this.postMessage(uid, dm.channelId, content);
  }

  private async getOrCreateDm(a: bigint, b: bigint) {
    if (a === b) throw new BadRequestException('Cannot DM self');
    const lo = a < b ? a : b;
    const hi = a < b ? b : a;
    let dm = await this.prisma.directChannel.findUnique({
      where: { userA_userB: { userA: lo, userB: hi } },
    });
    if (!dm) {
      try {
        dm = await this.prisma.$transaction(async (tx) => {
          const created = await tx.directChannel.create({ data: { userA: lo, userB: hi } });
          await tx.directChannelMember.createMany({ data: [{ channelId: created.channelId, userId: lo }, { channelId: created.channelId, userId: hi }] });
          return created;
        });
      } catch {
        dm = await this.prisma.directChannel.findUniqueOrThrow({ where: { userA_userB: { userA: lo, userB: hi } } });
      }
    }
    return dm;
  }

  private async assertFriends(a: bigint, b: bigint) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { userId: a, friendId: b },
          { userId: b, friendId: a },
        ],
      },
    });
    const log = new chat_service_log('assertFriends');
    log.log(friendship);
    if (!friendship) {
      throw new ForbiddenException('You must be friends to use direct messages');
  }
  }
  /** add friend both ways -> creates DM channel */
  async addFriend(userTagId: string, partnerId: string) {
    const a = await this.uid(userTagId);
    const b = await this.targetUser(partnerId, 'partnerId');
    if (a === b) throw new BadRequestException('Cannot friend self');
    await this.prisma.$transaction([
      this.prisma.friendship.upsert({
        where: { userId_friendId: { userId: a, friendId: b } },
        update: {},
        create: { userId: a, friendId: b },
      }),
      this.prisma.friendship.upsert({
        where: { userId_friendId: { userId: b, friendId: a } },
        update: {},
        create: { userId: b, friendId: a },
      }),
    ]);
    await this.getOrCreateDm(a, b);
    await this.publishMembership([a, b]);
    return { ok: true };
  }

  async removeFriend(userTagId: string, partnerId: string) {
    const a = await this.uid(userTagId);
    const b = await this.targetUser(partnerId, 'userId');
    await this.prisma.friendship.deleteMany({
      where: { OR: [{ userId: a, friendId: b }, { userId: b, friendId: a }] },
    });
    await this.deleteDmChannel(a, b);
    await this.publishMembership([a, b]);
    return { ok: true };
  }

  /** Delete the DM channel between two users (and all messages inside it). */
  private async deleteDmChannel(a: bigint, b: bigint) {
    const lo = a < b ? a : b;
    const hi = a < b ? b : a;
    const dm = await this.prisma.directChannel.findUnique({
      where: { userA_userB: { userA: lo, userB: hi } },
      include: {
        messages: {
          include: { files: true },
        },
      },
    });
    if (!dm) return;

    for (const msg of dm.messages) {
      for (const file of msg.files) {
        await unlink(file.path).catch(() => {});
      }
    }

    const removed = await this.prisma.directChannel.deleteMany({
      where: { channelId: dm.channelId },
    });
    if (removed.count === 0) return;

    void this.kafka.publish(TOPICS.messages, `channel:${dm.channelId}`, {
      channel_id: String(dm.channelId),
      type: 'DM_DELETED',
      timestamp: new Date().toISOString(),
    });
  }

  async deleteDm(userTagId: string, partnerId: string) {
    const uid = await this.uid(userTagId);
    const pid = await this.targetUser(partnerId, 'partnerId');
    await this.assertFriends(uid, pid);
    await this.deleteDmChannel(uid, pid);
    await this.publishMembership([uid, pid]);
    return { ok: true };
  }

  gatewayUrl() {
    return {
      url: process.env.GATEWAY_PUBLIC_URL ?? 'ws://localhost:3001/gateway',
    };
  }
}