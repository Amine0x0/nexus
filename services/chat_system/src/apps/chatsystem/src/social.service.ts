// social.service.ts
// Friend requests, blocks, collective rename and member management.
// Uses your real models (User.userId, Guild, Member, Friendship both ways) and your Kafka 'membership' topic.
// Needs the FriendRequest and Block models (see social.schema-additions.prisma).

import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { KafkaService } from './kafka.service';
import { UserCheckService, parseId } from './auth-check.service';
import { PresenceReader } from './presence-reader.service';
import { ChatService } from './chat.service';

const OK = { ok: true };
const MAX_MEMBERS = 20;   // same limit as ChatService
const s = (v: bigint | number | string | null | undefined) => (v == null ? undefined : String(v));

@Injectable()
export class SocialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kafka: KafkaService,
    private readonly userCheck: UserCheckService,
    private readonly presence: PresenceReader,
    private readonly chat: ChatService,
  ) {}

  // ---------- helpers ----------

  private async uid(tag: string): Promise<bigint> {
    return (await this.userCheck.requireUser(tag)).userId;
  }

  private async target(id: string, name = 'userId'): Promise<bigint> {
    const userId = parseId(id, name);
    const user = await this.prisma.user.findUnique({ where: { userId }, select: { userId: true } });
    if (!user) throw new NotFoundException('User not found');
    return userId;
  }

  // the shape of the roster / contacts users, so the frontend can reuse its components
  private async publicUsers(ids: bigint[]) {
    const users = await this.prisma.user.findMany({
      where: { userId: { in: ids } },
      select: { userId: true, username: true, avatarUrl: true, roleTitle: true, currentActivity: true },
    });
    const statuses = await this.presence.statuses(ids);
    return new Map(users.map(u => [u.userId, {
      id: s(u.userId)!, username: u.username, name: u.username, avatarUrl: u.avatarUrl,
      roleTitle: u.roleTitle, currentActivity: u.currentActivity, status: statuses.get(String(u.userId)) ?? 'offline',
    }]));
  }

  private async areFriends(a: bigint, b: bigint) {
    return !!(await this.prisma.friendship.findFirst({
      where: { OR: [{ userId: a, friendId: b }, { userId: b, friendId: a }] },
    }));
  }

  private async blockedEitherWay(a: bigint, b: bigint) {
    return !!(await this.prisma.block.findFirst({
      where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] },
    }));
  }

  // same 'membership' event as ChatService.publishMembership: the gateway sends MEMBERSHIP_UPDATE to these users
  // and the frontend's resync() then fetches requests, blocks, contacts and collectives again
  private async notify(userIds: bigint[]) {
    const ids = [...new Set(userIds)];
    const users = await this.prisma.user.findMany({ where: { userId: { in: ids } }, select: { userId: true, userTagId: true } });
    await Promise.all(users.map(u => this.kafka.publish('membership', `user:${u.userId}`, {
      user_id: String(u.userId), user_tag_id: u.userTagId,
    })));
  }

  // ---------- friend requests ----------

  async getFriendRequests(tag: string) {
    const me = await this.uid(tag);
    const [incoming, outgoing] = await Promise.all([
      this.prisma.friendRequest.findMany({ where: { toId: me, status: 'PENDING' }, orderBy: { createdAt: 'desc' } }),
      this.prisma.friendRequest.findMany({ where: { fromId: me, status: 'PENDING' }, orderBy: { createdAt: 'desc' } }),
    ]);
    const users = await this.publicUsers([...incoming.map(r => r.fromId), ...outgoing.map(r => r.toId)]);
    return {
      incoming: incoming.flatMap(r => users.has(r.fromId) ? [{ id: s(r.requestId), createdAt: r.createdAt.toISOString(), from: users.get(r.fromId) }] : []),
      outgoing: outgoing.flatMap(r => users.has(r.toId) ? [{ id: s(r.requestId), createdAt: r.createdAt.toISOString(), to: users.get(r.toId) }] : []),
    };
  }

  async sendFriendRequest(tag: string, userId: string) {
    const me = await this.uid(tag);
    const other = await this.target(userId);
    if (other === me) throw new BadRequestException('Cannot friend self');
    // same text for both directions: never tell who blocked whom
    if (await this.blockedEitherWay(me, other)) throw new ForbiddenException('You cannot send a request to this user');
    if (await this.areFriends(me, other)) throw new ConflictException('You are already friends');

    // they already asked me: sending one back means yes
    const reverse = await this.prisma.friendRequest.findFirst({ where: { fromId: other, toId: me, status: 'PENDING' } });
    if (reverse) {
      await this.acceptFriendRequest(tag, String(reverse.requestId));
      return { id: s(reverse.requestId), createdAt: reverse.createdAt.toISOString(), accepted: true };
    }
    const duplicate = await this.prisma.friendRequest.findFirst({ where: { fromId: me, toId: other, status: 'PENDING' } });
    if (duplicate) throw new ConflictException('Request already sent');

    // optional: refuse for 24h after a decline (look for a DECLINED request me -> other with resolvedAt > now - 24h)
    let created;
    try {
      created = await this.prisma.friendRequest.create({ data: { fromId: me, toId: other } });
    } catch {
      throw new ConflictException('Request already sent');   // lost a race against the one-pending-per-pair index
    }
    await this.notify([me, other]);
    return { id: s(created.requestId), createdAt: created.createdAt.toISOString(), accepted: false };
  }

  // sender only: for anyone else the request does not exist
  async cancelFriendRequest(tag: string, requestId: string) {
    const me = await this.uid(tag);
    const request = await this.prisma.friendRequest.findFirst({ where: { requestId: parseId(requestId, 'requestId'), fromId: me, status: 'PENDING' } });
    if (!request) throw new NotFoundException('Request not found');
    await this.prisma.friendRequest.update({ where: { requestId: request.requestId }, data: { status: 'CANCELLED', resolvedAt: new Date() } });
    await this.notify([request.fromId, request.toId]);
    return OK;
  }

  // recipient only. ChatService.addFriend already does the friendship rows (both ways) and the DM channel;
  // it is idempotent, so a retry after a failure is safe
  async acceptFriendRequest(tag: string, requestId: string) {
    const me = await this.uid(tag);
    const request = await this.prisma.friendRequest.findFirst({ where: { requestId: parseId(requestId, 'requestId'), toId: me, status: 'PENDING' } });
    if (!request) throw new NotFoundException('Request not found');
    if (await this.blockedEitherWay(request.fromId, me)) throw new ForbiddenException('You cannot accept this request');
    await this.chat.addFriend(tag, String(request.fromId));
    await this.prisma.friendRequest.update({ where: { requestId: request.requestId }, data: { status: 'ACCEPTED', resolvedAt: new Date() } });
    await this.notify([request.fromId, me]);
    return OK;
  }

  // recipient only: the sender is notified too, and their card returns to "Add friend"
  async declineFriendRequest(tag: string, requestId: string) {
    const me = await this.uid(tag);
    const request = await this.prisma.friendRequest.findFirst({ where: { requestId: parseId(requestId, 'requestId'), toId: me, status: 'PENDING' } });
    if (!request) throw new NotFoundException('Request not found');
    await this.prisma.friendRequest.update({ where: { requestId: request.requestId }, data: { status: 'DECLINED', resolvedAt: new Date() } });
    await this.notify([request.fromId, me]);
    return OK;
  }

  // the DM channel and its history stay; assertFriends then refuses new DM traffic
  removeFriend(tag: string, userId: string) {
    return this.chat.removeFriend(tag, userId);
  }

  // ---------- blocks ----------
  // blocking deletes the friendship, and every DM route in ChatService starts with assertFriends,
  // so a blocked user cannot read or send DMs without any change there.

  async getBlocked(tag: string) {
    const me = await this.uid(tag);
    const rows = await this.prisma.block.findMany({ where: { blockerId: me }, orderBy: { createdAt: 'desc' } });
    const users = await this.publicUsers(rows.map(r => r.blockedId));
    return rows.flatMap(r => users.has(r.blockedId) ? [users.get(r.blockedId)] : []);
  }

  async blockUser(tag: string, userId: string) {
    const me = await this.uid(tag);
    const other = await this.target(userId);
    if (other === me) throw new BadRequestException('Cannot block self');
    await this.prisma.$transaction([
      this.prisma.block.upsert({
        where: { blockerId_blockedId: { blockerId: me, blockedId: other } },
        update: {},
        create: { blockerId: me, blockedId: other },
      }),
      this.prisma.friendship.deleteMany({ where: { OR: [{ userId: me, friendId: other }, { userId: other, friendId: me }] } }),
      this.prisma.friendRequest.updateMany({
        where: { status: 'PENDING', OR: [{ fromId: me, toId: other }, { fromId: other, toId: me }] },
        data: { status: 'CANCELLED', resolvedAt: new Date() },
      }),
    ]);
    await this.notify([me, other]);
    return OK;
  }

  async unblockUser(tag: string, userId: string) {
    const me = await this.uid(tag);
    const other = parseId(userId, 'userId');
    await this.prisma.block.deleteMany({ where: { blockerId: me, blockedId: other } });   // idempotent
    await this.notify([me]);
    return OK;
  }

  // ---------- collective: update + members ----------

  private async ownedGuild(tag: string, collectiveId: string) {
    const me = await this.uid(tag);
    const guildId = parseId(collectiveId, 'collectiveId');
    const guild = await this.prisma.guild.findUnique({ where: { guildId } });
    if (!guild) throw new NotFoundException('Collective not found');
    const member = await this.prisma.member.findUnique({ where: { guildId_userId: { guildId, userId: me } } });
    if (!member) throw new ForbiddenException('Not a member of this collective');
    if (guild.ownerId !== me) throw new ForbiddenException('Only the owner can do this');
    return { me, guild };
  }

  private async memberIds(guildId: bigint) {
    const rows = await this.prisma.member.findMany({ where: { guildId }, select: { userId: true } });
    return rows.map(r => r.userId);
  }

  // same shape as ChatService.shapeCollective
  private shapeCollective(g: { guildId: bigint; name: string; iconUrl: string | null; ownerId: bigint; memberCount: number }) {
    return { id: s(g.guildId), name: g.name, iconUrl: g.iconUrl ?? null, ownerId: s(g.ownerId), memberCount: g.memberCount, maxMembers: MAX_MEMBERS };
  }

  async updateCollective(tag: string, collectiveId: string, name: string) {
    const { guild } = await this.ownedGuild(tag, collectiveId);
    const clean = String(name ?? '').trim();
    if (!clean || clean.length > 50) throw new BadRequestException('Collective name must be 1-50 characters');
    const updated = await this.prisma.guild.update({ where: { guildId: guild.guildId }, data: { name: clean } });
    await this.notify(await this.memberIds(guild.guildId));
    return this.shapeCollective(updated);
  }

  // owner adds one of their friends; the capacity check and the increment are one atomic update (as in joinByInvite)
  async addCollectiveMember(tag: string, collectiveId: string, userId: string) {
    const { me, guild } = await this.ownedGuild(tag, collectiveId);
    const other = await this.target(userId);
    if (other === me) throw new ConflictException('Already a member');
    if (!(await this.areFriends(me, other))) throw new ForbiddenException('You can only add your friends');
    if (await this.blockedEitherWay(me, other)) throw new ForbiddenException('You cannot add this user');
    const existing = await this.prisma.member.findUnique({ where: { guildId_userId: { guildId: guild.guildId, userId: other } } });
    if (existing) throw new ConflictException('Already a member');
    await this.prisma.$transaction(async tx => {
      const updated = await tx.guild.updateMany({
        where: { guildId: guild.guildId, memberCount: { lt: MAX_MEMBERS } },
        data: { memberCount: { increment: 1 } },
      });
      if (updated.count !== 1) throw new ConflictException(`${guild.name} is full (${MAX_MEMBERS}/${MAX_MEMBERS})`);
      await tx.member.create({ data: { guildId: guild.guildId, userId: other } });
    });
    await this.notify(await this.memberIds(guild.guildId));
    return OK;
  }

  async removeCollectiveMember(tag: string, collectiveId: string, userId: string) {  
    const { me, guild } = await this.ownedGuild(tag, collectiveId);  
    const other = parseId(userId, 'userId');  
    if (other === guild.ownerId) throw new BadRequestException('The owner cannot be removed. Delete the collective instead.');  
    const existing = await this.prisma.member.findUnique({ where: { guildId_userId: { guildId: guild.guildId, userId: other } } });  
    if (!existing) throw new NotFoundException('Not a member');  
    await this.prisma.$transaction([  
      this.prisma.member.delete({ where: { guildId_userId: { guildId: guild.guildId, userId: other } } }),  
      this.prisma.guild.update({ where: { guildId: guild.guildId }, data: { memberCount: { decrement: 1 } } }),  
      // kick = ban: the user can never rejoin via invite (joinByInvite checks this row)  
      this.prisma.guildBan.upsert({  
        where: { guildId_userId: { guildId: guild.guildId, userId: other } },  
        create: { guildId: guild.guildId, userId: other, bannedById: me },  
        update: { bannedById: me, createdAt: new Date() },  
      }),  
    ]);  
    // the removed user is told too: their client fetches the collectives again and drops this one  
    await this.notify([other, ...(await this.memberIds(guild.guildId))]);  
    return OK;  
  }  

  async unbanCollectiveMember(tag: string, collectiveId: string, userId: string) {  
    const { guild } = await this.ownedGuild(tag, collectiveId);  
    const other = parseId(userId, 'userId');  
    const ban = await this.prisma.guildBan.findUnique({ where: { guildId_userId: { guildId: guild.guildId, userId: other } } });  
    if (!ban) throw new NotFoundException('Not banned');  
    await this.prisma.guildBan.delete({ where: { guildId_userId: { guildId: guild.guildId, userId: other } } });  
    return OK;  
  }
  async getCollectiveBans(tag: string, collectiveId: string) {  
    const { guild } = await this.ownedGuild(tag, collectiveId);  
    const bans = await this.prisma.guildBan.findMany({  
      where: { guildId: guild.guildId },  
      orderBy: { createdAt: 'desc' },  
    });  
    const users = await this.publicUsers(bans.map(b => b.userId));  
    return bans.flatMap(b => users.has(b.userId)  
      ? [{ ...users.get(b.userId), bannedAt: b.createdAt.toISOString(), reason: b.reason }]  
      : []);  
  }    
}