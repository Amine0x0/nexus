import { Logger, OnModuleDestroy } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
} from '@nestjs/websockets';
import { randomUUID } from 'crypto';
import { RawData, WebSocket } from 'ws';
import {
  HEARTBEAT_GRACE_MS,
  HEARTBEAT_INTERVAL_MS,
  IDENTIFY_TIMEOUT_MS,
  TYPING_COOLDOWN_MS,
} from './config';
import { PresenceService } from './presence.service';
import { Close, dispatch, Evt, frame, ID_RE, Op, Status } from './protocol';
import { RegistryService, Session } from './registry.service';
import { SessionLoader } from './session-loader.service';

interface Conn {
  ws: WebSocket;
  userTag: string,
  session?: Session;
  identifying: boolean;
  lastHeartbeat: number;
  identifyTimer: NodeJS.Timeout;
  frameTokens: number;
  frameRefillAt: number;   
}

const HELLO = frame(Op.HELLO, { heartbeat_interval: HEARTBEAT_INTERVAL_MS });
const HB_ACK = frame(Op.HEARTBEAT_ACK);
export const REVALIDATE_MS = 60_000;  
/**
 * Stateful "dumb pipe": holds sockets, pushes events.
 * No message persistence/validation here (REST API owns that).
 */
@WebSocketGateway({ path: '/gateway' })
export class MyGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy
{
  private readonly log = new Logger(MyGateway.name);
  private readonly conns = new Map<WebSocket, Conn>();
  private sweeper?: NodeJS.Timeout;
  private revalidator?: NodeJS.Timeout;  

  constructor(
    private readonly registry: RegistryService,
    private readonly presence: PresenceService,
    private readonly loader: SessionLoader,
  ) {}

    
  afterInit() {  
    this.sweeper = setInterval(() => this.sweep(), 5_000);  
    this.revalidator = setInterval(() => this.revalidate(), REVALIDATE_MS);  
    this.log.log('Gateway ready on /gateway');  
  }  
    
  onModuleDestroy() {  
    clearInterval(this.sweeper);  
    clearInterval(this.revalidator);  
  }  

  handleConnection(ws: WebSocket, req: { headers: Record<string, string | string[] | undefined> }) {  
    const raw = req.headers['x-user-tag'];  
    const conn: Conn = {  
      ws,  
      userTag: (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? '',  
      identifying: false,  
      lastHeartbeat: Date.now(),  
      frameTokens: 20,  
      frameRefillAt: Date.now(),  
      identifyTimer: setTimeout(  
        () => ws.close(Close.IDENTIFY_TIMEOUT, 'identify timeout'),  
        IDENTIFY_TIMEOUT_MS,  
      ),  
    };   
    this.conns.set(ws, conn);
    ws.on('error', (e) => this.log.warn(e.message));
    ws.on('message', (raw) =>
      this.onMessage(conn, raw).catch((e) => this.log.error(e)),
    );
    ws.send(HELLO);
  }

  handleDisconnect(ws: WebSocket) {
    const conn = this.conns.get(ws);
    if (!conn) return;
    clearTimeout(conn.identifyTimer);
    this.conns.delete(ws);
    const s = conn.session;
    if (!s) return;
    if (this.registry.remove(s))
      this.presence.set(s.userId, 'offline').catch((e) => this.log.warn(e.message));
    this.log.log(`- ${s.userId} (${s.id})`);
  }

  /** heartbeat miss -> drop */
  private sweep() {
    const limit = HEARTBEAT_INTERVAL_MS + HEARTBEAT_GRACE_MS;
    const now = Date.now();
    for (const c of this.conns.values()) {
      if (now - c.lastHeartbeat > limit) {
        this.registry.metrics.heartbeatMissed++;
        c.ws.terminate();
      }
    }
  }

  private revalidate() {  
    const seen = new Set<string>();  
    for (const conn of this.conns.values()) {
      try {  
        const userId = conn.session?.userId;  
        if (!userId || seen.has(userId)) continue;  
        seen.add(userId);  
        this.loader.loadByUserId(BigInt(userId))  
          .then((state) => {  
            if (state) this.registry.refresh(userId, state);  
            else this.registry.removeUser(userId);  
          })  
          .catch(() => undefined);
      } catch {};  
    }  
  }  



  private async onMessage(conn: Conn, raw: RawData) {
    const now = Date.now();  
    conn.frameTokens = Math.min(20, conn.frameTokens + (now - conn.frameRefillAt) / 100);  
    conn.frameRefillAt = now;  
    if (conn.frameTokens < 1) return;   // over limit -> drop the frame  
    conn.frameTokens -= 1;  
    let msg: { op?: number; d?: any } | null;
    try {
      const text = typeof raw === 'string'
        ? raw
        : Array.isArray(raw)
          ? Buffer.concat(raw).toString()
          : Buffer.from(raw).toString();
      msg = JSON.parse(text);
    } catch {
      conn.ws.close(Close.DECODE, 'decode error');
      return;
    }

    switch (msg?.op) {
      case Op.HEARTBEAT:
        return this.onHeartbeat(conn);
      case Op.IDENTIFY:
        return this.identify(conn, msg.d);
    }

    const s = conn.session;
    if (!s) {
      conn.ws.close(Close.NOT_AUTH, 'not authenticated');
      return;
    }
    switch (msg?.op) {
      case Op.PRESENCE:
        return this.onPresence(s, msg.d);
      case Op.TYPING:
        return this.onTyping(s, msg.d);
      case Op.ACK:
        return this.onAck(s, msg.d);
    }
  }

  private onHeartbeat(conn: Conn) {
    conn.lastHeartbeat = Date.now();
    conn.ws.send(HB_ACK);
    if (conn.session)
      this.presence.touch(conn.session.userId).catch(() => undefined);
  }

  private async identify(conn: Conn, d: any) {
    if (conn.session || conn.identifying) {
      conn.ws.close(Close.ALREADY_IDENTIFIED, 'already identified');
      return;
    }
    conn.identifying = true;
    clearTimeout(conn.identifyTimer);

    try {
      const state = await this.loader.load(conn.userTag);
      if (!state) {
        conn.ws.close(Close.AUTH_FAILED, 'authentication failed');
        return;
      }
      if (conn.ws.readyState !== WebSocket.OPEN) return; // closed while loading

      const session: Session = {
        id: randomUUID(),
        ws: conn.ws,
        ...state,
        acks: new Map(),
        lastAckAt: Date.now(),
        lastTypingAt: new Map(),
      };
      conn.session = session;
      this.registry.add(session);

      // reconnect: replay what this gateway still has after client's last id
      const lastId = ID_RE.test(String(d?.last_message_id ?? ''))
        ? String(d.last_message_id)
        : null;
      const missed = lastId
        ? this.registry.missed(session.channels.keys(), lastId)
        : { frames: [] as string[], truncated: false };
      if (lastId) this.registry.metrics.reconnects++;

      // presence: Redis + Kafka (non-fatal)
      await this.presence.set(session.userId, 'online').catch((e) => this.log.warn(e.message));
      const friendsOnline = await this.presence
        .online(session.friendIds)
        .catch(() => []);

      this.registry.send(
        session,
        dispatch(Evt.READY, {
          session_id: session.id,
          user: { id: session.userId, username: session.username },
          guild_ids: session.guildIds,
          channel_ids: [...session.channels.keys()],
          friends_online: friendsOnline,
          resync: missed.truncated, // true -> client must GET history from API
        }),
      );
      for (const f of missed.frames) this.registry.send(session, f);
      this.log.log(`+ ${session.userId} (${session.id})`);
    } catch (e) {
      this.log.error(e);
      conn.ws.close(1011, 'internal error');
    }
  }

  private onPresence(s: Session, d: any) {
    const status = d?.status as Status;
    if (!['online', 'idle', 'dnd'].includes(status)) return;
    this.presence.set(s.userId, status).catch((e) => this.log.warn(e.message));
  }

  private onTyping(s: Session, d: any) {
    const channelId = String(d?.channel_id ?? '');
    if (!s.channels.has(channelId)) return;
    const now = Date.now();
    if (now - (s.lastTypingAt.get(channelId) ?? 0) < TYPING_COOLDOWN_MS) return;
    s.lastTypingAt.set(channelId, now);
    this.registry.toChannel(
      channelId,
      dispatch(Evt.TYPING_START, {
        channel_id: channelId,
        user_id: s.userId,
        username: s.username,
        timestamp: new Date(now).toISOString(),
      }),
      s.userId,
    );
  }

  private onAck(s: Session, d: any) {
    const channelId = String(d?.channel_id ?? '');
    const last = String(d?.last_message_id ?? '');
    if (!s.channels.has(channelId) || !ID_RE.test(last)) return;
    s.acks.set(channelId, last);
    s.lastAckAt = Date.now();
  }
}