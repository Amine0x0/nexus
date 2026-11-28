(() => {
"use strict";
var __webpack_modules__ = ({
12(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  HEARTBEAT_GRACE_MS: () => (HEARTBEAT_GRACE_MS),
  HEARTBEAT_INTERVAL_MS: () => (HEARTBEAT_INTERVAL_MS),
  IDENTIFY_TIMEOUT_MS: () => (IDENTIFY_TIMEOUT_MS),
  MAX_BUFFERED_BYTES: () => (MAX_BUFFERED_BYTES),
  PRESENCE_TTL_S: () => (PRESENCE_TTL_S),
  REPLAY_BUFFER_PER_CHANNEL: () => (REPLAY_BUFFER_PER_CHANNEL),
  TOPICS: () => (TOPICS),
  TYPING_COOLDOWN_MS: () => (TYPING_COOLDOWN_MS)
});
const HEARTBEAT_INTERVAL_MS = 41_250;
const HEARTBEAT_GRACE_MS = 10_000;
const IDENTIFY_TIMEOUT_MS = 10_000;
const MAX_BUFFERED_BYTES = 1_000_000;
const TYPING_COOLDOWN_MS = 5_000;
const PRESENCE_TTL_S = 300;
const REPLAY_BUFFER_PER_CHANNEL = 100;
const TOPICS = {
    messages: 'messages',
    presence: 'presence',
    membership: 'membership'
};


},
28(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  EventsConsumer: () => (EventsConsumer)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _config__rspack_import_1 = __webpack_require__(12);
/* import */ var _kafka_service__rspack_import_2 = __webpack_require__(14);
/* import */ var _protocol__rspack_import_3 = __webpack_require__(18);
/* import */ var _registry_service__rspack_import_4 = __webpack_require__(19);
/* import */ var _session_loader_service__rspack_import_5 = __webpack_require__(20);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}






class EventsConsumer {
    onMessage(v) {
        const channelId = String(v?.channel_id ?? '');
        const messageId = String(v?.message_id ?? '');
        if (!channelId || !messageId) return;
        const eventType = v.type === 'MESSAGE_UPDATE' || v.type === 'MESSAGE_EDIT' ? _protocol__rspack_import_3.Evt.MESSAGE_UPDATE : v.type === 'MESSAGE_DELETE' ? _protocol__rspack_import_3.Evt.MESSAGE_DELETE : _protocol__rspack_import_3.Evt.MESSAGE_CREATE;
        const out = (0,_protocol__rspack_import_3.dispatch)(eventType, v.type === 'MESSAGE_DELETE' ? {
            ...v,
            channel_id: channelId,
            message_id: messageId,
            author_id: v.author_id != null ? String(v.author_id) : undefined
        } : v.message ?? {
            ...v,
            channel_id: channelId,
            message_id: messageId
        });
        if (eventType === _protocol__rspack_import_3.Evt.MESSAGE_CREATE && _protocol__rspack_import_3.ID_RE.test(messageId)) this.registry.remember(channelId, messageId, out);
        this.registry.toChannel(channelId, out);
    }
    onMembership(v) {
        const userId = String(v?.user_id ?? '');
        if (!userId) return;
        const run = (this.membershipQueues.get(userId) ?? Promise.resolve()).then(()=>this.applyMembership(userId)).catch((e)=>console.error(`membership refresh failed for user ${userId}:`, e));
        this.membershipQueues.set(userId, run);
        void run.finally(()=>{
            if (this.membershipQueues.get(userId) === run) this.membershipQueues.delete(userId);
        });
    // const state = await this.loader.loadByUserId(BigInt(userId));
    // if (state) this.registry.refresh(userId, state);
    // this.registry.toUser(userId, dispatch(Evt.MEMBERSHIP_UPDATE, {}));
    }
    async applyMembership(userId) {
        const state = await this.loader.loadByUserId(BigInt(userId));
        if (state) this.registry.refresh(userId, state);
        else this.registry.removeUser(userId);
        this.registry.toUser(userId, (0,_protocol__rspack_import_3.dispatch)(_protocol__rspack_import_3.Evt.MEMBERSHIP_UPDATE, {}));
    }
    onPresence(v) {
        const userId = String(v?.user_id ?? '');
        if (!userId) return;
        this.registry.toPresenceRecipients(userId, (0,_protocol__rspack_import_3.dispatch)(_protocol__rspack_import_3.Evt.PRESENCE_UPDATE, {
            user_id: userId,
            status: v.status,
            timestamp: v.timestamp
        }));
    }
    constructor(kafka, registry, loader){
        _define_property(this, "registry", void 0);
        _define_property(this, "loader", void 0);
        _define_property(this, "membershipQueues", void 0);
        this.registry = registry;
        this.loader = loader;
        this.membershipQueues = new Map();
        kafka.on(_config__rspack_import_1.TOPICS.messages, (v)=>this.onMessage(v));
        kafka.on(_config__rspack_import_1.TOPICS.presence, (v)=>this.onPresence(v));
        kafka.on(_config__rspack_import_1.TOPICS.membership, (v)=>this.onMembership(v));
    }
}
EventsConsumer = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _kafka_service__rspack_import_2.KafkaService === "undefined" ? Object : _kafka_service__rspack_import_2.KafkaService,
        typeof _registry_service__rspack_import_4.RegistryService === "undefined" ? Object : _registry_service__rspack_import_4.RegistryService,
        typeof _session_loader_service__rspack_import_5.SessionLoader === "undefined" ? Object : _session_loader_service__rspack_import_5.SessionLoader
    ])
], EventsConsumer);


},
8(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  MyGateway: () => (MyGateway),
  REVALIDATE_MS: () => (REVALIDATE_MS)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _nestjs_websockets__rspack_import_1 = __webpack_require__(9);
/* import */ var _nestjs_websockets__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_websockets__rspack_import_1);
/* import */ var crypto__rspack_import_2 = __webpack_require__(10);
/* import */ var crypto__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(crypto__rspack_import_2);
/* import */ var ws__rspack_import_3 = __webpack_require__(11);
/* import */ var ws__rspack_import_3_default = /*#__PURE__*/__webpack_require__.n(ws__rspack_import_3);
/* import */ var _config__rspack_import_4 = __webpack_require__(12);
/* import */ var _presence_service__rspack_import_5 = __webpack_require__(13);
/* import */ var _protocol__rspack_import_6 = __webpack_require__(18);
/* import */ var _registry_service__rspack_import_7 = __webpack_require__(19);
/* import */ var _session_loader_service__rspack_import_8 = __webpack_require__(20);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}









const HELLO = (0,_protocol__rspack_import_6.frame)(_protocol__rspack_import_6.Op.HELLO, {
    heartbeat_interval: _config__rspack_import_4.HEARTBEAT_INTERVAL_MS
});
const HB_ACK = (0,_protocol__rspack_import_6.frame)(_protocol__rspack_import_6.Op.HEARTBEAT_ACK);
const REVALIDATE_MS = 60_000;
class MyGateway {
    afterInit() {
        this.sweeper = setInterval(()=>this.sweep(), 5_000);
        this.revalidator = setInterval(()=>this.revalidate(), REVALIDATE_MS);
        this.log.log('Gateway ready on /gateway');
    }
    onModuleDestroy() {
        clearInterval(this.sweeper);
        clearInterval(this.revalidator);
    }
    handleConnection(ws, req) {
        const raw = req.headers['x-user-tag'];
        const conn = {
            ws,
            userTag: (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? '',
            identifying: false,
            lastHeartbeat: Date.now(),
            frameTokens: 20,
            frameRefillAt: Date.now(),
            identifyTimer: setTimeout(()=>ws.close(_protocol__rspack_import_6.Close.IDENTIFY_TIMEOUT, 'identify timeout'), _config__rspack_import_4.IDENTIFY_TIMEOUT_MS)
        };
        this.conns.set(ws, conn);
        ws.on('error', (e)=>this.log.warn(e.message));
        ws.on('message', (raw)=>this.onMessage(conn, raw).catch((e)=>this.log.error(e)));
        if (ws.readyState === ws__rspack_import_3.WebSocket.OPEN) ws.send(HELLO);
    }
    handleDisconnect(ws) {
        const conn = this.conns.get(ws);
        if (!conn) return;
        clearTimeout(conn.identifyTimer);
        this.conns.delete(ws);
        const s = conn.session;
        if (!s) return;
        if (this.registry.remove(s)) this.presence.set(s.userId, 'offline').catch((e)=>this.log.warn(e.message));
        this.log.log(`- ${s.userId} (${s.id})`);
    }
    /** heartbeat miss -> drop */ sweep() {
        const limit = _config__rspack_import_4.HEARTBEAT_INTERVAL_MS + _config__rspack_import_4.HEARTBEAT_GRACE_MS;
        const now = Date.now();
        for (const c of this.conns.values()){
            if (now - c.lastHeartbeat > limit) {
                this.registry.metrics.heartbeatMissed++;
                c.ws.terminate();
            }
        }
    }
    revalidate() {
        const seen = new Set();
        for (const conn of this.conns.values()){
            try {
                const userId = conn.session?.userId;
                if (!userId || seen.has(userId)) continue;
                seen.add(userId);
                this.loader.loadByUserId(BigInt(userId)).then((state)=>{
                    if (state) this.registry.refresh(userId, state);
                    else this.registry.removeUser(userId);
                }).catch(()=>undefined);
            } catch  {}
            ;
        }
    }
    async onMessage(conn, raw) {
        const now = Date.now();
        conn.frameTokens = Math.min(20, conn.frameTokens + (now - conn.frameRefillAt) / 100);
        conn.frameRefillAt = now;
        if (conn.frameTokens < 1) return; // over limit -> drop the frame
        conn.frameTokens -= 1;
        let msg;
        try {
            const text = typeof raw === 'string' ? raw : Array.isArray(raw) ? Buffer.concat(raw).toString() : Buffer.from(raw).toString();
            msg = JSON.parse(text);
        } catch  {
            conn.ws.close(_protocol__rspack_import_6.Close.DECODE, 'decode error');
            return;
        }
        switch(msg?.op){
            case _protocol__rspack_import_6.Op.HEARTBEAT:
                return this.onHeartbeat(conn);
            case _protocol__rspack_import_6.Op.IDENTIFY:
                return this.identify(conn, msg.d);
        }
        const s = conn.session;
        if (!s) {
            conn.ws.close(_protocol__rspack_import_6.Close.NOT_AUTH, 'not authenticated');
            return;
        }
        switch(msg?.op){
            case _protocol__rspack_import_6.Op.PRESENCE:
                return this.onPresence(s, msg.d);
            case _protocol__rspack_import_6.Op.TYPING:
                return this.onTyping(s, msg.d);
            case _protocol__rspack_import_6.Op.ACK:
                return this.onAck(s, msg.d);
        }
    }
    onHeartbeat(conn) {
        conn.lastHeartbeat = Date.now();
        if (conn.ws.readyState === ws__rspack_import_3.WebSocket.OPEN) conn.ws.send(HB_ACK);
        if (conn.session) this.presence.touch(conn.session.userId).catch(()=>undefined);
    }
    async identify(conn, d) {
        if (conn.session || conn.identifying) {
            conn.ws.close(_protocol__rspack_import_6.Close.ALREADY_IDENTIFIED, 'already identified');
            return;
        }
        conn.identifying = true;
        clearTimeout(conn.identifyTimer);
        try {
            const state = await this.loader.load(conn.userTag);
            if (!state) {
                conn.ws.close(_protocol__rspack_import_6.Close.AUTH_FAILED, 'authentication failed');
                return;
            }
            if (conn.ws.readyState !== ws__rspack_import_3.WebSocket.OPEN) return; // closed while loading
            const session = {
                id: (0,crypto__rspack_import_2.randomUUID)(),
                ws: conn.ws,
                ...state,
                acks: new Map(),
                lastAckAt: Date.now(),
                lastTypingAt: new Map()
            };
            conn.session = session;
            this.registry.add(session);
            // reconnect: replay what this gateway still has after client's last id
            const lastId = _protocol__rspack_import_6.ID_RE.test(String(d?.last_message_id ?? '')) ? String(d.last_message_id) : null;
            const missed = lastId ? this.registry.missed(session.channels.keys(), lastId) : {
                frames: [],
                truncated: false
            };
            if (lastId) this.registry.metrics.reconnects++;
            // presence: Redis + Kafka (non-fatal)
            await this.presence.set(session.userId, 'online').catch((e)=>this.log.warn(e.message));
            const friendsOnline = await this.presence.online(session.friendIds).catch(()=>[]);
            this.registry.send(session, (0,_protocol__rspack_import_6.dispatch)(_protocol__rspack_import_6.Evt.READY, {
                session_id: session.id,
                user: {
                    id: session.userId,
                    username: session.username
                },
                guild_ids: session.guildIds,
                channel_ids: [
                    ...session.channels.keys()
                ],
                friends_online: friendsOnline,
                resync: missed.truncated
            }));
            for (const f of missed.frames)this.registry.send(session, f);
            this.log.log(`+ ${session.userId} (${session.id})`);
        } catch (e) {
            this.log.error(e);
            conn.ws.close(1011, 'internal error');
        }
    }
    onPresence(s, d) {
        const status = d?.status;
        if (![
            'online',
            'idle',
            'dnd'
        ].includes(status)) return;
        this.presence.set(s.userId, status).catch((e)=>this.log.warn(e.message));
    }
    onTyping(s, d) {
        const channelId = String(d?.channel_id ?? '');
        if (!s.channels.has(channelId)) return;
        const now = Date.now();
        if (now - (s.lastTypingAt.get(channelId) ?? 0) < _config__rspack_import_4.TYPING_COOLDOWN_MS) return;
        s.lastTypingAt.set(channelId, now);
        this.registry.toChannel(channelId, (0,_protocol__rspack_import_6.dispatch)(_protocol__rspack_import_6.Evt.TYPING_START, {
            channel_id: channelId,
            user_id: s.userId,
            username: s.username,
            timestamp: new Date(now).toISOString()
        }), s.userId);
    }
    onAck(s, d) {
        const channelId = String(d?.channel_id ?? '');
        const last = String(d?.last_message_id ?? '');
        if (!s.channels.has(channelId) || !_protocol__rspack_import_6.ID_RE.test(last)) return;
        s.acks.set(channelId, last);
        s.lastAckAt = Date.now();
    }
    constructor(registry, presence, loader){
        _define_property(this, "registry", void 0);
        _define_property(this, "presence", void 0);
        _define_property(this, "loader", void 0);
        _define_property(this, "log", void 0);
        _define_property(this, "conns", void 0);
        _define_property(this, "sweeper", void 0);
        _define_property(this, "revalidator", void 0);
        this.registry = registry;
        this.presence = presence;
        this.loader = loader;
        this.log = new _nestjs_common__rspack_import_0.Logger(MyGateway.name);
        this.conns = new Map();
    }
}
MyGateway = _ts_decorate([
    (0,_nestjs_websockets__rspack_import_1.WebSocketGateway)({
        path: '/gateway'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _registry_service__rspack_import_7.RegistryService === "undefined" ? Object : _registry_service__rspack_import_7.RegistryService,
        typeof _presence_service__rspack_import_5.PresenceService === "undefined" ? Object : _presence_service__rspack_import_5.PresenceService,
        typeof _session_loader_service__rspack_import_8.SessionLoader === "undefined" ? Object : _session_loader_service__rspack_import_8.SessionLoader
    ])
], MyGateway);


},
29(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  InfoController: () => (InfoController)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _registry_service__rspack_import_1 = __webpack_require__(19);
/* import */ var _session_loader_service__rspack_import_2 = __webpack_require__(20);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}



class InfoController {
    url() {
        return {
            url: process.env.GATEWAY_PUBLIC_URL ?? `ws://localhost:${process.env.GATEWAY_PORT ?? process.env.PORT ?? 3001}/gateway`
        };
    }
    async stats(request) {
        const raw = request.headers['x-user-tag'];
        const userTagId = (Array.isArray(raw) ? raw[0] : raw)?.trim();
        if (!userTagId) throw new _nestjs_common__rspack_import_0.UnauthorizedException();
        let session;
        try {
            session = await this.loader.load(userTagId);
        } catch  {
            throw new _nestjs_common__rspack_import_0.ServiceUnavailableException('Database temporarily unavailable');
        }
        if (!session) throw new _nestjs_common__rspack_import_0.UnauthorizedException();
        return this.registry.stats();
    }
    constructor(registry, loader){
        _define_property(this, "registry", void 0);
        _define_property(this, "loader", void 0);
        this.registry = registry;
        this.loader = loader;
    }
}
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('url'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], InfoController.prototype, "url", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('stats'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Req)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], InfoController.prototype, "stats", null);
InfoController = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Controller)('gateway'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _registry_service__rspack_import_1.RegistryService === "undefined" ? Object : _registry_service__rspack_import_1.RegistryService,
        typeof _session_loader_service__rspack_import_2.SessionLoader === "undefined" ? Object : _session_loader_service__rspack_import_2.SessionLoader
    ])
], InfoController);


},
14(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  KafkaService: () => (KafkaService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var crypto__rspack_import_1 = __webpack_require__(10);
/* import */ var crypto__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(crypto__rspack_import_1);
/* import */ var kafkajs__rspack_import_2 = __webpack_require__(15);
/* import */ var kafkajs__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(kafkajs__rspack_import_2);
/* import */ var _config__rspack_import_3 = __webpack_require__(12);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}




const sleep = (ms)=>new Promise((r)=>setTimeout(r, ms));
async function retry(label, fn, tries = 20, ms = 2000) {
    for(let i = 1;; i++){
        try {
            return await fn();
        } catch (e) {
            if (i >= tries) throw e;
            console.warn(`[kafka] ${label} retry ${i}/${tries}: ${e.message}`);
            await sleep(ms);
        }
    }
}
class KafkaService {
    on(topic, fn) {
        this.handlers.set(topic, fn);
    }
    async publish(topic, key, value) {
        try {
            await this.producer.send({
                topic,
                messages: [
                    {
                        key,
                        value: JSON.stringify(value)
                    }
                ]
            });
            return true;
        } catch (e) {
            this.log.warn(`publish ${topic} failed: ${e.message}`);
            return false;
        }
    }
    async onModuleInit() {
        const topics = Object.values(_config__rspack_import_3.TOPICS);
        await retry('producer.connect', ()=>this.producer.connect());
        await retry('consumer.connect', ()=>this.consumer.connect());
        await retry('consumer.subscribe', ()=>this.consumer.subscribe({
                topics,
                fromBeginning: false
            }));
        await this.consumer.run({
            eachMessage: async ({ topic, message })=>{
                if (!message.value) return;
                try {
                    await this.handlers.get(topic)?.(JSON.parse(message.value.toString()));
                } catch (e) {
                    this.log.error(`${topic}: ${e.message}`);
                }
            }
        });
        this.log.log(`consuming ${topics.join(', ')}`);
    }
    // async onModuleInit() {
    //   const topics = Object.values(TOPICS);
    //   const admin = this.kafka.admin();
    //   await admin.connect();
    //   const existing = await admin.listTopics();
    //   const missing = topics.filter((t) => !existing.includes(t));
    //   if (missing.length)
    //     await admin.createTopics({
    //       waitForLeaders: true,
    //       topics: missing.map((topic) => ({ topic, numPartitions: 3 })),
    //     });
    //   await admin.disconnect();
    //   await this.producer.connect();
    //   await this.consumer.connect();
    //   await this.consumer.subscribe({ topics, fromBeginning: false });
    //   await this.consumer.run({
    //     eachMessage: async ({ topic, message }) => {
    //       if (!message.value) return;
    //       try {
    //         this.handlers.get(topic)?.(JSON.parse(message.value.toString()));
    //       } catch (e) {
    //         this.log.error(`${topic}: ${(e as Error).message}`);
    //       }
    //     },
    //   });
    //   this.log.log(`consuming ${topics.join(', ')}`);
    // }
    async onModuleDestroy() {
        await this.consumer.disconnect().catch(()=>undefined);
        await this.producer.disconnect().catch(()=>undefined);
    }
    constructor(){
        _define_property(this, "log", new _nestjs_common__rspack_import_0.Logger(KafkaService.name));
        _define_property(this, "kafka", new kafkajs__rspack_import_2.Kafka({
            clientId: 'gateway',
            brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
            logLevel: kafkajs__rspack_import_2.logLevel.WARN,
            retry: {
                initialRetryTime: 300,
                retries: 15
            }
        }));
        _define_property(this, "producer", this.kafka.producer({
            createPartitioner: kafkajs__rspack_import_2.Partitioners.DefaultPartitioner
        }));
        // unique group per instance: every gateway must see every event
        _define_property(this, "consumer", this.kafka.consumer({
            groupId: `gateway-${(0,crypto__rspack_import_1.randomUUID)()}`
        }));
        _define_property(this, "handlers", new Map());
    }
}
KafkaService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)()
], KafkaService);


},
13(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  PresenceService: () => (PresenceService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _config__rspack_import_1 = __webpack_require__(12);
/* import */ var _kafka_service__rspack_import_2 = __webpack_require__(14);
/* import */ var _redis_service__rspack_import_3 = __webpack_require__(16);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}




const key = (id)=>`user:${id}:presence`;
class PresenceService {
    /** 1) store in Redis (TTL) 2) publish to Kafka. Gateways fan out on consume. */ async set(userId, status) {
        const value = {
            user_id: userId,
            status,
            timestamp: new Date().toISOString()
        };
        if (status === 'offline') await this.redis.del(key(userId));
        else await this.redis.set(key(userId), JSON.stringify(value), 'EX', _config__rspack_import_1.PRESENCE_TTL_S);
        await this.kafka.publish(_config__rspack_import_1.TOPICS.presence, `user:${userId}`, value);
    }
    /** heartbeat refreshes TTL */ async touch(userId) {
        await this.redis.expire(key(userId), _config__rspack_import_1.PRESENCE_TTL_S);
    }
    async online(userIds) {
        if (!userIds.length) return [];
        const vals = await this.redis.mget(userIds.map(key));
        return vals.flatMap((v, i)=>{
            if (!v) return [];
            try {
                return [
                    {
                        user_id: userIds[i],
                        status: JSON.parse(v).status
                    }
                ];
            } catch  {
                return [];
            }
        });
    }
    constructor(redis, kafka){
        _define_property(this, "redis", void 0);
        _define_property(this, "kafka", void 0);
        this.redis = redis;
        this.kafka = kafka;
    }
}
PresenceService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _redis_service__rspack_import_3.RedisService === "undefined" ? Object : _redis_service__rspack_import_3.RedisService,
        typeof _kafka_service__rspack_import_2.KafkaService === "undefined" ? Object : _kafka_service__rspack_import_2.KafkaService
    ])
], PresenceService);


},
21(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  PrismaService: () => (PrismaService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _prisma_adapter_pg__rspack_import_1 = __webpack_require__(22);
/* import */ var _prisma_adapter_pg__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_prisma_adapter_pg__rspack_import_1);
/* import */ var _generated_prisma_client__rspack_import_2 = __webpack_require__(23);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}



class PrismaService extends _generated_prisma_client__rspack_import_2.PrismaClient {
    async onModuleInit() {
        for(let i = 1; i <= 5; i++){
            try {
                await this.$connect();
                return;
            } catch (e) {
                this.log.warn(`DB connect attempt ${i}/5 failed: ${e.message}`);
                if (i < 5) await new Promise((r)=>setTimeout(r, 2000));
            }
        }
    }
    onModuleDestroy() {
        return this.$disconnect();
    }
    constructor(){
        super({
            adapter: new _prisma_adapter_pg__rspack_import_1.PrismaPg({
                connectionString: process.env.DATABASE_URL ?? process.env.CHAT_DATABASE_URL
            })
        }), _define_property(this, "log", new _nestjs_common__rspack_import_0.Logger(PrismaService.name));
    }
}
PrismaService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [])
], PrismaService);


},
18(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  Close: () => (Close),
  Evt: () => (Evt),
  ID_RE: () => (ID_RE),
  Op: () => (Op),
  dispatch: () => (dispatch),
  frame: () => (frame)
});
var Op = /*#__PURE__*/ function(Op) {
    Op[Op["DISPATCH"] = 0] = "DISPATCH";
    Op[Op["HEARTBEAT"] = 1] = "HEARTBEAT";
    Op[Op["IDENTIFY"] = 2] = "IDENTIFY";
    Op[Op["PRESENCE"] = 3] = "PRESENCE";
    Op[Op["TYPING"] = 8] = "TYPING";
    Op[Op["HELLO"] = 10] = "HELLO";
    Op[Op["ACK"] = 11] = "ACK";
    Op[Op["HEARTBEAT_ACK"] = 12] = "HEARTBEAT_ACK";
    return Op;
}({});
var Close = /*#__PURE__*/ function(Close) {
    Close[Close["NOT_AUTH"] = 4001] = "NOT_AUTH";
    Close[Close["DECODE"] = 4002] = "DECODE";
    Close[Close["ALREADY_IDENTIFIED"] = 4003] = "ALREADY_IDENTIFIED";
    Close[Close["AUTH_FAILED"] = 4004] = "AUTH_FAILED";
    Close[Close["SLOW_CONSUMER"] = 4008] = "SLOW_CONSUMER";
    Close[Close["HEARTBEAT_TIMEOUT"] = 4009] = "HEARTBEAT_TIMEOUT";
    Close[Close["IDENTIFY_TIMEOUT"] = 4010] = "IDENTIFY_TIMEOUT";
    return Close;
}({});
const Evt = {
    READY: 'READY',
    MESSAGE_CREATE: 'MESSAGE_CREATE',
    MESSAGE_UPDATE: 'MESSAGE_UPDATE',
    MESSAGE_DELETE: 'MESSAGE_DELETE',
    PRESENCE_UPDATE: 'PRESENCE_UPDATE',
    TYPING_START: 'TYPING_START',
    MEMBERSHIP_UPDATE: 'MEMBERSHIP_UPDATE'
};
const ID_RE = /^\d{1,19}$/;
const frame = (op, d, t)=>JSON.stringify({
        op,
        t,
        d
    });
const dispatch = (t, d)=>frame(0, d, t);


},
16(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  RedisService: () => (RedisService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var ioredis__rspack_import_1 = __webpack_require__(17);
/* import */ var ioredis__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(ioredis__rspack_import_1);
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}


class RedisService extends ioredis__rspack_import_1.Redis {
    onModuleDestroy() {
        this.disconnect();
    }
    constructor(){
        super(process.env.REDIS_URL ?? 'redis://localhost:6379', {
            maxRetriesPerRequest: 3
        });
        this.on('error', (err)=>console.error('Redis error:', err.message));
    }
}
RedisService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [])
], RedisService);


},
19(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  RegistryService: () => (RegistryService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var ws__rspack_import_1 = __webpack_require__(11);
/* import */ var ws__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(ws__rspack_import_1);
/* import */ var _config__rspack_import_2 = __webpack_require__(12);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}



const put = (m, k, v)=>{
    let s = m.get(k);
    if (!s) m.set(k, s = new Set());
    s.add(v);
};
const drop = (m, k, v)=>{
    const s = m.get(k);
    if (!s) return;
    s.delete(v);
    if (!s.size) m.delete(k);
};
class RegistryService {
    add(s) {
        let m = this.sessions.get(s.userId);
        if (!m) this.sessions.set(s.userId, m = new Map());
        m.set(s.id, s);
        for (const [c, g] of s.channels){
            put(this.channelUsers, c, s.userId);
            this.channelGuild.set(c, g);
        }
        for (const g of s.guildIds)put(this.guildUsers, g, s.userId);
        for (const g of s.guildIds)put(this.userGuilds, s.userId, g);
        for (const f of s.friendIds)put(this.watchers, f, s.userId);
    }
    remove(s) {
        const m = this.sessions.get(s.userId);
        if (!m) return false;
        m.delete(s.id);
        if (m.size) return false;
        this.sessions.delete(s.userId);
        for (const c of s.channels.keys()){
            drop(this.channelUsers, c, s.userId);
            if (!this.channelUsers.has(c)) {
                this.channelGuild.delete(c);
                this.replay.delete(c);
            }
        }
        for (const g of s.guildIds)drop(this.guildUsers, g, s.userId);
        for (const g of s.guildIds)drop(this.userGuilds, s.userId, g);
        for (const f of s.friendIds)drop(this.watchers, f, s.userId);
        return true;
    }
    removeUser(userId) {
        const m = this.sessions.get(userId);
        if (!m) return false;
        let last = false;
        for (const s of [
            ...m.values()
        ])last = this.remove(s) || last;
        return last;
    }
    send(s, frame) {
        const ws = s.ws;
        if (ws.readyState !== ws__rspack_import_1.WebSocket.OPEN) return;
        if (ws.bufferedAmount > _config__rspack_import_2.MAX_BUFFERED_BYTES) {
            this.metrics.slowConsumers++;
            ws.terminate();
            return;
        }
        this.metrics.sent++;
        ws.send(frame);
    }
    toUsers(ids, frame, except) {
        for (const uid of ids){
            if (uid === except) continue;
            const m = this.sessions.get(uid);
            if (m) for (const s of m.values())this.send(s, frame);
        }
    }
    toChannel(channelId, frame, except) {
        this.toUsers(this.channelUsers.get(channelId) ?? [], frame, except);
    }
    refresh(userId, state) {
        const sessions = this.sessions.get(userId);
        if (!sessions) return;
        for (const session of sessions.values()){
            for (const channelId of session.channels.keys()){
                drop(this.channelUsers, channelId, userId);
                if (!this.channelUsers.has(channelId)) this.channelGuild.delete(channelId);
            }
            for (const guildId of session.guildIds)drop(this.guildUsers, guildId, userId);
            for (const guildId of session.guildIds)drop(this.userGuilds, userId, guildId);
            for (const friendId of session.friendIds)drop(this.watchers, friendId, userId);
            session.guildIds = state.guildIds;
            session.channels = state.channels;
            session.friendIds = state.friendIds;
            for (const [channelId, guildId] of session.channels){
                put(this.channelUsers, channelId, userId);
                this.channelGuild.set(channelId, guildId);
            }
            for (const guildId of session.guildIds)put(this.guildUsers, guildId, userId);
            for (const guildId of session.guildIds)put(this.userGuilds, userId, guildId);
            for (const friendId of session.friendIds)put(this.watchers, friendId, userId);
        }
    }
    toGuild(guildId, frame) {
        this.toUsers(this.guildUsers.get(guildId) ?? [], frame);
    }
    toWatchers(userId, frame) {
        this.toUsers(this.watchers.get(userId) ?? [], frame);
    }
    toPresenceRecipients(userId, frame) {
        this.toWatchers(userId, frame);
        for (const guildId of this.userGuilds.get(userId) ?? [])this.toGuild(guildId, frame);
    }
    toUser(userId, frame) {
        this.toUsers([
            userId
        ], frame);
    }
    guildOf(channelId) {
        return this.channelGuild.get(channelId);
    }
    remember(channelId, messageId, frame) {
        if (!this.channelUsers.has(channelId)) return;
        let buf = this.replay.get(channelId);
        if (!buf) this.replay.set(channelId, buf = []);
        buf.push({
            id: BigInt(messageId),
            frame
        });
        if (buf.length > _config__rspack_import_2.REPLAY_BUFFER_PER_CHANNEL) buf.shift();
    }
    missed(channelIds, lastId) {
        const last = BigInt(lastId);
        const out = [];
        let truncated = false;
        for (const c of channelIds){
            const buf = this.replay.get(c);
            if (!buf) continue;
            if (buf.length >= _config__rspack_import_2.REPLAY_BUFFER_PER_CHANNEL && buf[0].id > last) truncated = true;
            for (const e of buf)if (e.id > last) out.push(e);
        }
        out.sort((a, b)=>a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
        return {
            frames: out.map((e)=>e.frame),
            truncated
        };
    }
    stats() {
        let connections = 0;
        for (const m of this.sessions.values())connections += m.size;
        return {
            users: this.sessions.size,
            connections,
            channelsIndexed: this.channelUsers.size,
            ...this.metrics
        };
    }
    constructor(){
        _define_property(this, "sessions", new Map());
        _define_property(this, "channelUsers", new Map());
        _define_property(this, "guildUsers", new Map());
        _define_property(this, "userGuilds", new Map());
        _define_property(this, "watchers", new Map());
        _define_property(this, "channelGuild", new Map());
        _define_property(this, "replay", new Map());
        _define_property(this, "metrics", {
            slowConsumers: 0,
            heartbeatMissed: 0,
            reconnects: 0,
            sent: 0
        });
    }
}
RegistryService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)()
], RegistryService);


},
20(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  SessionLoader: () => (SessionLoader)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _prisma_service__rspack_import_1 = __webpack_require__(21);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}


class SessionLoader {
    async load(token) {
        const user = await this.prisma.user.findUnique({
            where: {
                userTagId: token
            },
            select: {
                userId: true,
                username: true
            }
        });
        if (!user) return null;
        return this.buildSession(user.userId, user.username);
    }
    async loadByUserId(userId) {
        const user = await this.prisma.user.findUnique({
            where: {
                userId
            },
            select: {
                userId: true,
                username: true
            }
        });
        if (!user) return null;
        return this.buildSession(user.userId, user.username);
    }
    async buildSession(userId, username) {
        const [members, friends, directChannels] = await Promise.all([
            this.prisma.member.findMany({
                where: {
                    userId
                },
                select: {
                    guildId: true,
                    guild: {
                        select: {
                            channels: {
                                where: {
                                    type: {
                                        not: 'CATEGORY'
                                    }
                                },
                                select: {
                                    channelId: true
                                }
                            }
                        }
                    }
                }
            }),
            this.prisma.friendship.findMany({
                where: {
                    OR: [
                        {
                            userId
                        },
                        {
                            friendId: userId
                        }
                    ]
                },
                select: {
                    userId: true,
                    friendId: true
                }
            }),
            this.prisma.directChannelMember.findMany({
                where: {
                    userId
                },
                select: {
                    channelId: true,
                    channel: {
                        select: {
                            userA: true,
                            userB: true
                        }
                    }
                }
            })
        ]);
        const friendIds = friends.map((f)=>(f.userId === userId ? f.friendId : f.userId).toString());
        const friendSet = new Set(friendIds);
        const partnerIds = directChannels.map((c)=>c.channel.userA === userId ? c.channel.userB : c.channel.userA);
        const blocks = await this.prisma.block.findMany({
            where: {
                OR: [
                    {
                        blockerId: userId,
                        blockedId: {
                            in: partnerIds
                        }
                    },
                    {
                        blockedId: userId,
                        blockerId: {
                            in: partnerIds
                        }
                    }
                ]
            },
            select: {
                blockerId: true,
                blockedId: true
            }
        });
        const blockedPartners = new Set(blocks.map((b)=>(b.blockerId === userId ? b.blockedId : b.blockerId).toString()));
        const channels = new Map();
        for (const m of members)for (const c of m.guild.channels)channels.set(c.channelId.toString(), m.guildId.toString());
        for (const c of directChannels){
            const partner = c.channel.userA === userId ? c.channel.userB : c.channel.userA;
            if (friendSet.has(partner.toString()) && !blockedPartners.has(partner.toString())) channels.set(c.channelId.toString(), '');
        }
        return {
            userId: userId.toString(),
            username,
            guildIds: members.map((m)=>m.guildId.toString()),
            channels,
            friendIds
        };
    }
    constructor(prisma){
        _define_property(this, "prisma", void 0);
        this.prisma = prisma;
    }
}
SessionLoader = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prisma_service__rspack_import_1.PrismaService === "undefined" ? Object : _prisma_service__rspack_import_1.PrismaService
    ])
], SessionLoader);


},
6(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  GatewayController: () => (GatewayController)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _gateway_service__rspack_import_1 = __webpack_require__(7);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}


class GatewayController {
    getHello() {
        return this.gatewayService.getHello();
    }
    constructor(gatewayService){
        _define_property(this, "gatewayService", void 0);
        this.gatewayService = gatewayService;
    }
}
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", String)
], GatewayController.prototype, "getHello", null);
GatewayController = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Controller)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _gateway_service__rspack_import_1.GatewayService === "undefined" ? Object : _gateway_service__rspack_import_1.GatewayService
    ])
], GatewayController);


},
4(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  GatewayModule: () => (GatewayModule)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _gateway_controller__rspack_import_1 = __webpack_require__(6);
/* import */ var _gateway_service__rspack_import_2 = __webpack_require__(7);
/* import */ var _app_gateway__rspack_import_3 = __webpack_require__(8);
/* import */ var _app_events_consumer__rspack_import_4 = __webpack_require__(28);
/* import */ var _app_info_controller__rspack_import_5 = __webpack_require__(29);
/* import */ var _app_kafka_service__rspack_import_6 = __webpack_require__(14);
/* import */ var _app_presence_service__rspack_import_7 = __webpack_require__(13);
/* import */ var _app_prisma_service__rspack_import_8 = __webpack_require__(21);
/* import */ var _app_redis_service__rspack_import_9 = __webpack_require__(16);
/* import */ var _app_registry_service__rspack_import_10 = __webpack_require__(19);
/* import */ var _app_session_loader_service__rspack_import_11 = __webpack_require__(20);
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}












class GatewayModule {
}
GatewayModule = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Module)({
        imports: [],
        controllers: [
            _gateway_controller__rspack_import_1.GatewayController,
            _app_info_controller__rspack_import_5.InfoController
        ],
        providers: [
            _gateway_service__rspack_import_2.GatewayService,
            _app_gateway__rspack_import_3.MyGateway,
            _app_prisma_service__rspack_import_8.PrismaService,
            _app_redis_service__rspack_import_9.RedisService,
            _app_kafka_service__rspack_import_6.KafkaService,
            _app_registry_service__rspack_import_10.RegistryService,
            _app_presence_service__rspack_import_7.PresenceService,
            _app_session_loader_service__rspack_import_11.SessionLoader,
            _app_events_consumer__rspack_import_4.EventsConsumer
        ]
    })
], GatewayModule);


},
7(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  GatewayService: () => (GatewayService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(5);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}

class GatewayService {
    getHello() {
        return 'Hello World!';
    }
}
GatewayService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)()
], GatewayService);


},
23(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  $Enums: () => (/* reexport module object */ _enums__rspack_import_2),
  ChannelType: () => (/* reexport safe */ _enums__rspack_import_2.ChannelType),
  FriendRequestStatus: () => (/* reexport safe */ _enums__rspack_import_2.FriendRequestStatus),
  Prisma: () => (/* reexport module object */ _internal_prismaNamespace__rspack_import_1),
  PrismaClient: () => (PrismaClient)
});
/* import */ var _internal_class__rspack_import_0 = __webpack_require__(24);
/* import */ var _internal_prismaNamespace__rspack_import_1 = __webpack_require__(26);
/* import */ var _enums__rspack_import_2 = __webpack_require__(27);
/* !!! This is code generated by Prisma. Do not edit directly. !!! */ /* eslint-disable */ // biome-ignore-all lint: generated file
// @ts-nocheck 
/*
 * This file should be your main import to use Prisma. Through it you get access to all the models, enums, and input types.
 * If you're looking for something you can import in the client-side of your application, please refer to the `browser.ts` file instead.
 *
 * 🟢 You can import this file directly.
 */ 



/**
 * ## Prisma Client
 * 
 * Type-safe database client for TypeScript
 * @example
 * ```
 * const prisma = new PrismaClient({
 *   adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
 * })
 * // Fetch zero or more Users
 * const users = await prisma.user.findMany()
 * ```
 * 
 * Read more in our [docs](https://pris.ly/d/client).
 */ const PrismaClient = _internal_class__rspack_import_0.getPrismaClientClass();



},
27(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  ChannelType: () => (ChannelType),
  FriendRequestStatus: () => (FriendRequestStatus)
});
/* !!! This is code generated by Prisma. Do not edit directly. !!! */ /* eslint-disable */ // biome-ignore-all lint: generated file
// @ts-nocheck 
/*
* This file exports all enum related types from the schema.
*
* 🟢 You can import this file directly.
*/ const ChannelType = {
    TEXT: 'TEXT',
    VOICE: 'VOICE',
    CATEGORY: 'CATEGORY'
};
const FriendRequestStatus = {
    PENDING: 'PENDING',
    ACCEPTED: 'ACCEPTED',
    DECLINED: 'DECLINED',
    CANCELLED: 'CANCELLED'
};


},
24(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  getPrismaClientClass: () => (getPrismaClientClass)
});
/* import */ var _prisma_client_runtime_client__rspack_import_0 = __webpack_require__(25);
/* import */ var _prisma_client_runtime_client__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_prisma_client_runtime_client__rspack_import_0);
/* !!! This is code generated by Prisma. Do not edit directly. !!! */ /* eslint-disable */ // biome-ignore-all lint: generated file
// @ts-nocheck 
/*
 * WARNING: This is an internal file that is subject to change!
 *
 * 🛑 Under no circumstances should you import this file directly! 🛑
 *
 * Please import the `PrismaClient` class from the `client.ts` file instead.
 */ 
const config = {
    "previewFeatures": [],
    "clientVersion": "7.10.0",
    "engineVersion": "0edf323efd1d98336f3f0a68684b56f689b900d3",
    "activeProvider": "postgresql",
    "inlineSchema": "generator client {\n  provider            = \"prisma-client\"\n  output              = \"../../../services/chat_system/src/generated/prisma\"\n  moduleFormat        = \"cjs\"\n  importFileExtension = \"\"\n}\n\ndatasource db {\n  provider = \"postgresql\"\n  schemas  = [\"chat\"]\n}\n\nenum ChannelType {\n  TEXT\n  VOICE\n  CATEGORY\n\n  @@schema(\"chat\")\n}\n\nenum FriendRequestStatus {\n  PENDING\n  ACCEPTED\n  DECLINED\n  CANCELLED\n\n  @@schema(\"chat\")\n}\n\nmodel User {\n  userId          BigInt                @id @default(autoincrement()) @map(\"user_id\")\n  userTagId       String?               @unique @map(\"user_tag_id\")\n  username        String                @unique\n  avatarUrl       String?               @map(\"avatar_url\")\n  roleTitle       String?               @map(\"role_title\")\n  currentActivity String?               @map(\"current_activity\")\n  lastPresence    String?               @map(\"last_presence\")\n  guilds          Guild[]               @relation(\"GuildOwner\")\n  members         Member[]\n  messages        Message[]\n  reactions       Reaction[]\n  friendships     Friendship[]          @relation(\"FriendshipUser\")\n  friendOf        Friendship[]          @relation(\"FriendshipFriend\")\n  dmChannels      DirectChannelMember[]\n  invitesCreated  Invite[]\n\n  requestsSent     FriendRequest[] @relation(\"RequestFrom\")\n  requestsReceived FriendRequest[] @relation(\"RequestTo\")\n  blocksMade       Block[]         @relation(\"BlockMaker\")\n  blocksReceived   Block[]         @relation(\"BlockTarget\")\n\n  bansReceived GuildBan[] @relation(\"BanTarget\")\n  bansIssued   GuildBan[] @relation(\"BanIssuer\")\n\n  @@map(\"user\")\n  @@schema(\"chat\")\n}\n\nmodel Guild {\n  guildId     BigInt     @id @default(autoincrement()) @map(\"guild_id\")\n  name        String\n  iconUrl     String?    @map(\"icon_url\")\n  ownerId     BigInt     @map(\"owner_id\")\n  memberCount Int        @default(0) @map(\"member_count\")\n  owner       User       @relation(\"GuildOwner\", fields: [ownerId], references: [userId])\n  channels    Channel[]\n  members     Member[]\n  roles       Role[]\n  invites     Invite[]\n  bans        GuildBan[]\n\n  @@index([ownerId])\n  @@map(\"guild\")\n  @@schema(\"chat\")\n}\n\nmodel GuildBan {\n  guildId    BigInt   @map(\"guild_id\")\n  userId     BigInt   @map(\"user_id\")\n  bannedById BigInt   @map(\"banned_by_id\")\n  reason     String?\n  createdAt  DateTime @default(now()) @map(\"created_at\")\n  guild      Guild    @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  user       User     @relation(\"BanTarget\", fields: [userId], references: [userId], onDelete: Cascade)\n  bannedBy   User     @relation(\"BanIssuer\", fields: [bannedById], references: [userId])\n\n  @@id([guildId, userId])\n  @@index([userId])\n  @@map(\"guild_ban\")\n  @@schema(\"chat\")\n}\n\n// Owns the sequence chat.channel_channel_id_seq.\n// DirectChannel reuses it: one id space for rooms and DMs.\nmodel Channel {\n  channelId  BigInt      @id @default(autoincrement()) @map(\"channel_id\")\n  guildId    BigInt      @map(\"guild_id\")\n  name       String\n  topic      String?\n  icon       String?\n  capacity   Int         @default(100)\n  type       ChannelType @default(TEXT)\n  categoryId BigInt?     @map(\"category_id\")\n  position   Int         @default(0)\n  guild      Guild       @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  category   Channel?    @relation(\"Category\", fields: [categoryId], references: [channelId], onDelete: SetNull)\n  children   Channel[]   @relation(\"Category\")\n  messages   Message[]   @relation(\"ChannelMessages\")\n\n  @@index([guildId, position])\n  @@map(\"channel\")\n  @@schema(\"chat\")\n}\n\nmodel Member {\n  guildId        BigInt   @map(\"guild_id\")\n  userId         BigInt   @map(\"user_id\")\n  nickname       String?\n  roleIds        Json     @default(\"[]\") @map(\"role_ids\")\n  muted          Boolean  @default(false)\n  joinedAt       DateTime @default(now()) @map(\"joined_at\")\n  voiceChannelId BigInt?  @map(\"voice_channel_id\")\n  guild          Guild    @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  user           User     @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@id([guildId, userId])\n  @@index([userId])\n  @@map(\"member\")\n  @@schema(\"chat\")\n}\n\nmodel Role {\n  roleId      BigInt @id @default(autoincrement()) @map(\"role_id\")\n  guildId     BigInt @map(\"guild_id\")\n  name        String\n  permissions BigInt @default(0)\n  position    Int    @default(0)\n  guild       Guild  @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n\n  @@index([guildId])\n  @@map(\"role\")\n  @@schema(\"chat\")\n}\n\nmodel Message {\n  messageId   BigInt    @id @default(autoincrement()) @map(\"message_id\")\n  channelId   BigInt?   @map(\"channel_id\")\n  dmChannelId BigInt?   @map(\"dm_channel_id\")\n  authorId    BigInt    @map(\"author_id\")\n  content     String\n  embeds      Json?\n  replyToId   BigInt?   @map(\"reply_to_id\")\n  createdAt   DateTime  @default(now()) @map(\"created_at\")\n  editedAt    DateTime? @map(\"edited_at\")\n\n  channel   Channel?       @relation(\"ChannelMessages\", fields: [channelId], references: [channelId], onDelete: Cascade, map: \"message_channel_id_fkey\")\n  dmChannel DirectChannel? @relation(\"DmChannelMessages\", fields: [dmChannelId], references: [channelId], onDelete: Cascade, map: \"message_dm_channel_id_fkey\")\n  author    User           @relation(fields: [authorId], references: [userId])\n  replyTo   Message?       @relation(\"MessageReply\", fields: [replyToId], references: [messageId], onDelete: SetNull)\n  replies   Message[]      @relation(\"MessageReply\")\n  reactions Reaction[]\n  files     File[]\n\n  @@index([channelId, messageId])\n  @@index([dmChannelId, messageId])\n  @@index([replyToId])\n  @@map(\"message\")\n  @@schema(\"chat\")\n}\n\nmodel Reaction {\n  reactionId BigInt   @id @default(autoincrement()) @map(\"reaction_id\")\n  messageId  BigInt   @map(\"message_id\")\n  userId     BigInt   @map(\"user_id\")\n  emoji      String\n  createdAt  DateTime @default(now()) @map(\"created_at\")\n  message    Message  @relation(fields: [messageId], references: [messageId], onDelete: Cascade)\n  user       User     @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@unique([messageId, userId, emoji])\n  @@index([messageId])\n  @@map(\"reaction\")\n  @@schema(\"chat\")\n}\n\nmodel File {\n  fileId    BigInt  @id @default(autoincrement()) @map(\"file_id\")\n  messageId BigInt  @map(\"message_id\")\n  name      String\n  size      Int\n  type      String\n  path      String\n  message   Message @relation(fields: [messageId], references: [messageId], onDelete: Cascade)\n\n  @@index([messageId])\n  @@map(\"file\")\n  @@schema(\"chat\")\n}\n\nmodel Friendship {\n  userId    BigInt   @map(\"user_id\")\n  friendId  BigInt   @map(\"friend_id\")\n  createdAt DateTime @default(now()) @map(\"created_at\")\n  user      User     @relation(\"FriendshipUser\", fields: [userId], references: [userId], onDelete: Cascade)\n  friend    User     @relation(\"FriendshipFriend\", fields: [friendId], references: [userId], onDelete: Cascade)\n\n  @@id([userId, friendId])\n  @@index([friendId])\n  @@map(\"friendship\")\n  @@schema(\"chat\")\n}\n\nmodel FriendRequest {\n  requestId  BigInt              @id @default(autoincrement()) @map(\"request_id\")\n  fromId     BigInt              @map(\"from_id\")\n  toId       BigInt              @map(\"to_id\")\n  status     FriendRequestStatus @default(PENDING)\n  createdAt  DateTime            @default(now()) @map(\"created_at\")\n  resolvedAt DateTime?           @map(\"resolved_at\")\n  from       User                @relation(\"RequestFrom\", fields: [fromId], references: [userId], onDelete: Cascade)\n  to         User                @relation(\"RequestTo\", fields: [toId], references: [userId], onDelete: Cascade)\n\n  @@index([toId, status])\n  @@index([fromId, status])\n  @@map(\"friend_request\")\n  @@schema(\"chat\")\n}\n\nmodel Block {\n  blockerId BigInt   @map(\"blocker_id\")\n  blockedId BigInt   @map(\"blocked_id\")\n  createdAt DateTime @default(now()) @map(\"created_at\")\n  blocker   User     @relation(\"BlockMaker\", fields: [blockerId], references: [userId], onDelete: Cascade)\n  blocked   User     @relation(\"BlockTarget\", fields: [blockedId], references: [userId], onDelete: Cascade)\n\n  @@id([blockerId, blockedId])\n  @@index([blockedId])\n  @@map(\"block\")\n  @@schema(\"chat\")\n}\n\nmodel Invite {\n  inviteId    BigInt    @id @default(autoincrement()) @map(\"invite_id\")\n  guildId     BigInt    @map(\"guild_id\")\n  code        String    @unique\n  createdById BigInt    @map(\"created_by_id\")\n  createdAt   DateTime  @default(now()) @map(\"created_at\")\n  expiresAt   DateTime? @map(\"expires_at\")\n  guild       Guild     @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  createdBy   User      @relation(fields: [createdById], references: [userId])\n  usedAt      DateTime? @map(\"used_at\")\n\n  @@index([guildId])\n  @@map(\"invite\")\n  @@schema(\"chat\")\n}\n\n// Shares chat.channel_channel_id_seq with Channel.\n// userA < userB always (pair uniqueness).\nmodel DirectChannel {\n  channelId BigInt                @id @default(dbgenerated(\"nextval('chat.channel_channel_id_seq'::regclass)\")) @map(\"channel_id\")\n  userA     BigInt                @map(\"user_a\")\n  userB     BigInt                @map(\"user_b\")\n  createdAt DateTime              @default(now()) @map(\"created_at\")\n  members   DirectChannelMember[]\n  messages  Message[]             @relation(\"DmChannelMessages\")\n\n  @@unique([userA, userB])\n  @@map(\"direct_channel\")\n  @@schema(\"chat\")\n}\n\nmodel DirectChannelMember {\n  channelId         BigInt        @map(\"channel_id\")\n  userId            BigInt        @map(\"user_id\")\n  lastReadMessageId BigInt?       @map(\"last_read_message_id\")\n  channel           DirectChannel @relation(fields: [channelId], references: [channelId], onDelete: Cascade)\n  user              User          @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@id([channelId, userId])\n  @@index([userId])\n  @@index([channelId])\n  @@map(\"direct_channel_member\")\n  @@schema(\"chat\")\n}\n",
    "runtimeDataModel": {
        "models": {},
        "enums": {},
        "types": {}
    },
    "parameterizationSchema": {
        "strings": [],
        "graph": ""
    }
};
config.runtimeDataModel = JSON.parse("{\"models\":{\"User\":{\"fields\":[{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"userTagId\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"user_tag_id\"},{\"name\":\"username\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"avatarUrl\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"avatar_url\"},{\"name\":\"roleTitle\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"role_title\"},{\"name\":\"currentActivity\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"current_activity\"},{\"name\":\"lastPresence\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"last_presence\"},{\"name\":\"guilds\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildOwner\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"Member\",\"relationName\":\"MemberToUser\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageToUser\"},{\"name\":\"reactions\",\"kind\":\"object\",\"type\":\"Reaction\",\"relationName\":\"ReactionToUser\"},{\"name\":\"friendships\",\"kind\":\"object\",\"type\":\"Friendship\",\"relationName\":\"FriendshipUser\"},{\"name\":\"friendOf\",\"kind\":\"object\",\"type\":\"Friendship\",\"relationName\":\"FriendshipFriend\"},{\"name\":\"dmChannels\",\"kind\":\"object\",\"type\":\"DirectChannelMember\",\"relationName\":\"DirectChannelMemberToUser\"},{\"name\":\"invitesCreated\",\"kind\":\"object\",\"type\":\"Invite\",\"relationName\":\"InviteToUser\"},{\"name\":\"requestsSent\",\"kind\":\"object\",\"type\":\"FriendRequest\",\"relationName\":\"RequestFrom\"},{\"name\":\"requestsReceived\",\"kind\":\"object\",\"type\":\"FriendRequest\",\"relationName\":\"RequestTo\"},{\"name\":\"blocksMade\",\"kind\":\"object\",\"type\":\"Block\",\"relationName\":\"BlockMaker\"},{\"name\":\"blocksReceived\",\"kind\":\"object\",\"type\":\"Block\",\"relationName\":\"BlockTarget\"},{\"name\":\"bansReceived\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"BanTarget\"},{\"name\":\"bansIssued\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"BanIssuer\"}],\"dbName\":\"user\",\"schema\":\"chat\"},\"Guild\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"iconUrl\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"icon_url\"},{\"name\":\"ownerId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"owner_id\"},{\"name\":\"memberCount\",\"kind\":\"scalar\",\"type\":\"Int\",\"dbName\":\"member_count\"},{\"name\":\"owner\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"GuildOwner\"},{\"name\":\"channels\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"ChannelToGuild\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"Member\",\"relationName\":\"GuildToMember\"},{\"name\":\"roles\",\"kind\":\"object\",\"type\":\"Role\",\"relationName\":\"GuildToRole\"},{\"name\":\"invites\",\"kind\":\"object\",\"type\":\"Invite\",\"relationName\":\"GuildToInvite\"},{\"name\":\"bans\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"GuildToGuildBan\"}],\"dbName\":\"guild\",\"schema\":\"chat\"},\"GuildBan\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"bannedById\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"banned_by_id\"},{\"name\":\"reason\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToGuildBan\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BanTarget\"},{\"name\":\"bannedBy\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BanIssuer\"}],\"dbName\":\"guild_ban\",\"schema\":\"chat\"},\"Channel\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"topic\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"icon\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"capacity\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"type\",\"kind\":\"enum\",\"type\":\"ChannelType\"},{\"name\":\"categoryId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"category_id\"},{\"name\":\"position\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"ChannelToGuild\"},{\"name\":\"category\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"Category\"},{\"name\":\"children\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"Category\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"ChannelMessages\"}],\"dbName\":\"channel\",\"schema\":\"chat\"},\"Member\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"nickname\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"roleIds\",\"kind\":\"scalar\",\"type\":\"Json\",\"dbName\":\"role_ids\"},{\"name\":\"muted\",\"kind\":\"scalar\",\"type\":\"Boolean\"},{\"name\":\"joinedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"joined_at\"},{\"name\":\"voiceChannelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"voice_channel_id\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToMember\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"MemberToUser\"}],\"dbName\":\"member\",\"schema\":\"chat\"},\"Role\":{\"fields\":[{\"name\":\"roleId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"role_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"permissions\",\"kind\":\"scalar\",\"type\":\"BigInt\"},{\"name\":\"position\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToRole\"}],\"dbName\":\"role\",\"schema\":\"chat\"},\"Message\":{\"fields\":[{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"dmChannelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"dm_channel_id\"},{\"name\":\"authorId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"author_id\"},{\"name\":\"content\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"embeds\",\"kind\":\"scalar\",\"type\":\"Json\"},{\"name\":\"replyToId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"reply_to_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"editedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"edited_at\"},{\"name\":\"channel\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"ChannelMessages\"},{\"name\":\"dmChannel\",\"kind\":\"object\",\"type\":\"DirectChannel\",\"relationName\":\"DmChannelMessages\"},{\"name\":\"author\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"MessageToUser\"},{\"name\":\"replyTo\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageReply\"},{\"name\":\"replies\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageReply\"},{\"name\":\"reactions\",\"kind\":\"object\",\"type\":\"Reaction\",\"relationName\":\"MessageToReaction\"},{\"name\":\"files\",\"kind\":\"object\",\"type\":\"File\",\"relationName\":\"FileToMessage\"}],\"dbName\":\"message\",\"schema\":\"chat\"},\"Reaction\":{\"fields\":[{\"name\":\"reactionId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"reaction_id\"},{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"emoji\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"message\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageToReaction\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"ReactionToUser\"}],\"dbName\":\"reaction\",\"schema\":\"chat\"},\"File\":{\"fields\":[{\"name\":\"fileId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"file_id\"},{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"size\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"type\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"path\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"message\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"FileToMessage\"}],\"dbName\":\"file\",\"schema\":\"chat\"},\"Friendship\":{\"fields\":[{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"friendId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"friend_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"FriendshipUser\"},{\"name\":\"friend\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"FriendshipFriend\"}],\"dbName\":\"friendship\",\"schema\":\"chat\"},\"FriendRequest\":{\"fields\":[{\"name\":\"requestId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"request_id\"},{\"name\":\"fromId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"from_id\"},{\"name\":\"toId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"to_id\"},{\"name\":\"status\",\"kind\":\"enum\",\"type\":\"FriendRequestStatus\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"resolvedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"resolved_at\"},{\"name\":\"from\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"RequestFrom\"},{\"name\":\"to\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"RequestTo\"}],\"dbName\":\"friend_request\",\"schema\":\"chat\"},\"Block\":{\"fields\":[{\"name\":\"blockerId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"blocker_id\"},{\"name\":\"blockedId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"blocked_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"blocker\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BlockMaker\"},{\"name\":\"blocked\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BlockTarget\"}],\"dbName\":\"block\",\"schema\":\"chat\"},\"Invite\":{\"fields\":[{\"name\":\"inviteId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"invite_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"code\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdById\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"created_by_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"expiresAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"expires_at\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToInvite\"},{\"name\":\"createdBy\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"InviteToUser\"},{\"name\":\"usedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"used_at\"}],\"dbName\":\"invite\",\"schema\":\"chat\"},\"DirectChannel\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"userA\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_a\"},{\"name\":\"userB\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_b\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"DirectChannelMember\",\"relationName\":\"DirectChannelToDirectChannelMember\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"DmChannelMessages\"}],\"dbName\":\"direct_channel\",\"schema\":\"chat\"},\"DirectChannelMember\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"lastReadMessageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"last_read_message_id\"},{\"name\":\"channel\",\"kind\":\"object\",\"type\":\"DirectChannel\",\"relationName\":\"DirectChannelToDirectChannelMember\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"DirectChannelMemberToUser\"}],\"dbName\":\"direct_channel_member\",\"schema\":\"chat\"}},\"enums\":{},\"types\":{}}");
config.parameterizationSchema = {
    strings: JSON.parse("[\"where\",\"orderBy\",\"cursor\",\"owner\",\"guild\",\"category\",\"children\",\"channel\",\"user\",\"members\",\"messages\",\"_count\",\"dmChannel\",\"author\",\"replyTo\",\"replies\",\"message\",\"reactions\",\"files\",\"channels\",\"roles\",\"createdBy\",\"invites\",\"bannedBy\",\"bans\",\"guilds\",\"friend\",\"friendships\",\"friendOf\",\"dmChannels\",\"invitesCreated\",\"from\",\"to\",\"requestsSent\",\"requestsReceived\",\"blocker\",\"blocked\",\"blocksMade\",\"blocksReceived\",\"bansReceived\",\"bansIssued\",\"User.findUnique\",\"User.findUniqueOrThrow\",\"User.findFirst\",\"User.findFirstOrThrow\",\"User.findMany\",\"data\",\"User.createOne\",\"User.createMany\",\"User.createManyAndReturn\",\"User.updateOne\",\"User.updateMany\",\"User.updateManyAndReturn\",\"create\",\"update\",\"User.upsertOne\",\"User.deleteOne\",\"User.deleteMany\",\"having\",\"_avg\",\"_sum\",\"_min\",\"_max\",\"User.groupBy\",\"User.aggregate\",\"Guild.findUnique\",\"Guild.findUniqueOrThrow\",\"Guild.findFirst\",\"Guild.findFirstOrThrow\",\"Guild.findMany\",\"Guild.createOne\",\"Guild.createMany\",\"Guild.createManyAndReturn\",\"Guild.updateOne\",\"Guild.updateMany\",\"Guild.updateManyAndReturn\",\"Guild.upsertOne\",\"Guild.deleteOne\",\"Guild.deleteMany\",\"Guild.groupBy\",\"Guild.aggregate\",\"GuildBan.findUnique\",\"GuildBan.findUniqueOrThrow\",\"GuildBan.findFirst\",\"GuildBan.findFirstOrThrow\",\"GuildBan.findMany\",\"GuildBan.createOne\",\"GuildBan.createMany\",\"GuildBan.createManyAndReturn\",\"GuildBan.updateOne\",\"GuildBan.updateMany\",\"GuildBan.updateManyAndReturn\",\"GuildBan.upsertOne\",\"GuildBan.deleteOne\",\"GuildBan.deleteMany\",\"GuildBan.groupBy\",\"GuildBan.aggregate\",\"Channel.findUnique\",\"Channel.findUniqueOrThrow\",\"Channel.findFirst\",\"Channel.findFirstOrThrow\",\"Channel.findMany\",\"Channel.createOne\",\"Channel.createMany\",\"Channel.createManyAndReturn\",\"Channel.updateOne\",\"Channel.updateMany\",\"Channel.updateManyAndReturn\",\"Channel.upsertOne\",\"Channel.deleteOne\",\"Channel.deleteMany\",\"Channel.groupBy\",\"Channel.aggregate\",\"Member.findUnique\",\"Member.findUniqueOrThrow\",\"Member.findFirst\",\"Member.findFirstOrThrow\",\"Member.findMany\",\"Member.createOne\",\"Member.createMany\",\"Member.createManyAndReturn\",\"Member.updateOne\",\"Member.updateMany\",\"Member.updateManyAndReturn\",\"Member.upsertOne\",\"Member.deleteOne\",\"Member.deleteMany\",\"Member.groupBy\",\"Member.aggregate\",\"Role.findUnique\",\"Role.findUniqueOrThrow\",\"Role.findFirst\",\"Role.findFirstOrThrow\",\"Role.findMany\",\"Role.createOne\",\"Role.createMany\",\"Role.createManyAndReturn\",\"Role.updateOne\",\"Role.updateMany\",\"Role.updateManyAndReturn\",\"Role.upsertOne\",\"Role.deleteOne\",\"Role.deleteMany\",\"Role.groupBy\",\"Role.aggregate\",\"Message.findUnique\",\"Message.findUniqueOrThrow\",\"Message.findFirst\",\"Message.findFirstOrThrow\",\"Message.findMany\",\"Message.createOne\",\"Message.createMany\",\"Message.createManyAndReturn\",\"Message.updateOne\",\"Message.updateMany\",\"Message.updateManyAndReturn\",\"Message.upsertOne\",\"Message.deleteOne\",\"Message.deleteMany\",\"Message.groupBy\",\"Message.aggregate\",\"Reaction.findUnique\",\"Reaction.findUniqueOrThrow\",\"Reaction.findFirst\",\"Reaction.findFirstOrThrow\",\"Reaction.findMany\",\"Reaction.createOne\",\"Reaction.createMany\",\"Reaction.createManyAndReturn\",\"Reaction.updateOne\",\"Reaction.updateMany\",\"Reaction.updateManyAndReturn\",\"Reaction.upsertOne\",\"Reaction.deleteOne\",\"Reaction.deleteMany\",\"Reaction.groupBy\",\"Reaction.aggregate\",\"File.findUnique\",\"File.findUniqueOrThrow\",\"File.findFirst\",\"File.findFirstOrThrow\",\"File.findMany\",\"File.createOne\",\"File.createMany\",\"File.createManyAndReturn\",\"File.updateOne\",\"File.updateMany\",\"File.updateManyAndReturn\",\"File.upsertOne\",\"File.deleteOne\",\"File.deleteMany\",\"File.groupBy\",\"File.aggregate\",\"Friendship.findUnique\",\"Friendship.findUniqueOrThrow\",\"Friendship.findFirst\",\"Friendship.findFirstOrThrow\",\"Friendship.findMany\",\"Friendship.createOne\",\"Friendship.createMany\",\"Friendship.createManyAndReturn\",\"Friendship.updateOne\",\"Friendship.updateMany\",\"Friendship.updateManyAndReturn\",\"Friendship.upsertOne\",\"Friendship.deleteOne\",\"Friendship.deleteMany\",\"Friendship.groupBy\",\"Friendship.aggregate\",\"FriendRequest.findUnique\",\"FriendRequest.findUniqueOrThrow\",\"FriendRequest.findFirst\",\"FriendRequest.findFirstOrThrow\",\"FriendRequest.findMany\",\"FriendRequest.createOne\",\"FriendRequest.createMany\",\"FriendRequest.createManyAndReturn\",\"FriendRequest.updateOne\",\"FriendRequest.updateMany\",\"FriendRequest.updateManyAndReturn\",\"FriendRequest.upsertOne\",\"FriendRequest.deleteOne\",\"FriendRequest.deleteMany\",\"FriendRequest.groupBy\",\"FriendRequest.aggregate\",\"Block.findUnique\",\"Block.findUniqueOrThrow\",\"Block.findFirst\",\"Block.findFirstOrThrow\",\"Block.findMany\",\"Block.createOne\",\"Block.createMany\",\"Block.createManyAndReturn\",\"Block.updateOne\",\"Block.updateMany\",\"Block.updateManyAndReturn\",\"Block.upsertOne\",\"Block.deleteOne\",\"Block.deleteMany\",\"Block.groupBy\",\"Block.aggregate\",\"Invite.findUnique\",\"Invite.findUniqueOrThrow\",\"Invite.findFirst\",\"Invite.findFirstOrThrow\",\"Invite.findMany\",\"Invite.createOne\",\"Invite.createMany\",\"Invite.createManyAndReturn\",\"Invite.updateOne\",\"Invite.updateMany\",\"Invite.updateManyAndReturn\",\"Invite.upsertOne\",\"Invite.deleteOne\",\"Invite.deleteMany\",\"Invite.groupBy\",\"Invite.aggregate\",\"DirectChannel.findUnique\",\"DirectChannel.findUniqueOrThrow\",\"DirectChannel.findFirst\",\"DirectChannel.findFirstOrThrow\",\"DirectChannel.findMany\",\"DirectChannel.createOne\",\"DirectChannel.createMany\",\"DirectChannel.createManyAndReturn\",\"DirectChannel.updateOne\",\"DirectChannel.updateMany\",\"DirectChannel.updateManyAndReturn\",\"DirectChannel.upsertOne\",\"DirectChannel.deleteOne\",\"DirectChannel.deleteMany\",\"DirectChannel.groupBy\",\"DirectChannel.aggregate\",\"DirectChannelMember.findUnique\",\"DirectChannelMember.findUniqueOrThrow\",\"DirectChannelMember.findFirst\",\"DirectChannelMember.findFirstOrThrow\",\"DirectChannelMember.findMany\",\"DirectChannelMember.createOne\",\"DirectChannelMember.createMany\",\"DirectChannelMember.createManyAndReturn\",\"DirectChannelMember.updateOne\",\"DirectChannelMember.updateMany\",\"DirectChannelMember.updateManyAndReturn\",\"DirectChannelMember.upsertOne\",\"DirectChannelMember.deleteOne\",\"DirectChannelMember.deleteMany\",\"DirectChannelMember.groupBy\",\"DirectChannelMember.aggregate\",\"AND\",\"OR\",\"NOT\",\"channelId\",\"userId\",\"lastReadMessageId\",\"equals\",\"in\",\"notIn\",\"lt\",\"lte\",\"gt\",\"gte\",\"not\",\"userA\",\"userB\",\"createdAt\",\"userA_userB\",\"every\",\"some\",\"none\",\"inviteId\",\"guildId\",\"code\",\"createdById\",\"expiresAt\",\"usedAt\",\"contains\",\"startsWith\",\"endsWith\",\"blockerId\",\"blockedId\",\"requestId\",\"fromId\",\"toId\",\"FriendRequestStatus\",\"status\",\"resolvedAt\",\"friendId\",\"fileId\",\"messageId\",\"name\",\"size\",\"type\",\"path\",\"reactionId\",\"emoji\",\"dmChannelId\",\"authorId\",\"content\",\"embeds\",\"replyToId\",\"editedAt\",\"string_contains\",\"string_starts_with\",\"string_ends_with\",\"array_starts_with\",\"array_ends_with\",\"array_contains\",\"roleId\",\"permissions\",\"position\",\"nickname\",\"roleIds\",\"muted\",\"joinedAt\",\"voiceChannelId\",\"topic\",\"icon\",\"capacity\",\"ChannelType\",\"categoryId\",\"bannedById\",\"reason\",\"iconUrl\",\"ownerId\",\"memberCount\",\"userTagId\",\"username\",\"avatarUrl\",\"roleTitle\",\"currentActivity\",\"lastPresence\",\"blockerId_blockedId\",\"userId_friendId\",\"guildId_userId\",\"messageId_userId_emoji\",\"channelId_userId\",\"is\",\"isNot\",\"connectOrCreate\",\"upsert\",\"createMany\",\"set\",\"disconnect\",\"delete\",\"connect\",\"updateMany\",\"deleteMany\",\"increment\",\"decrement\",\"multiply\",\"divide\"]"),
    graph: "ngmcAfABGAkAAPYDACAKAADMAwAgEQAA9wMAIBkAAPUDACAbAAD4AwAgHAAA-AMAIB0AAMsDACAeAAD5AwAgIQAA-gMAICIAAPoDACAlAAD7AwAgJgAA-wMAICcAAPwDACAoAAD8AwAgoQIAAPIDADCiAgAAZAAQowIAAPIDADClAgQAAAAB7gIBAAAAAe8CAQAAAAHwAgEA8wMAIfECAQDzAwAh8gIBAPMDACHzAgEA8wMAIQEAAAABACAOAwAA_wMAIAkAAPYDACATAACfBAAgFAAAoQQAIBYAAPkDACAYAAD8AwAgoQIAAKAEADCiAgAAAwAQowIAAKAEADC3AgQAyQMAIcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhBwMAAPsHACAJAAD0BwAgEwAAgQgAIBQAAIIIACAWAAD3BwAgGAAA-gcAIOsCAACiBAAgDgMAAP8DACAJAAD2AwAgEwAAnwQAIBQAAKEEACAWAAD5AwAgGAAA_AMAIKECAACgBAAwogIAAAMAEKMCAACgBAAwtwIEAAAAAcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhAwAAAAMAIAEAAAQAMAIAAAUAIBAEAACHBAAgBQAAmQQAIAYAAJ8EACAKAADMAwAgoQIAAJ0EADCiAgAABwAQowIAAJ0EADCkAgQAyQMAIbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhBwQAAPwHACAFAAD_BwAgBgAAgQgAIAoAAIUFACDkAgAAogQAIOUCAACiBAAg6AIAAKIEACAQBAAAhwQAIAUAAJkEACAGAACfBAAgCgAAzAMAIKECAACdBAAwogIAAAcAEKMCAACdBAAwpAIEAAAAAbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhAwAAAAcAIAEAAAgAMAIAAAkAIAEAAAAHACADAAAABwAgAQAACAAwAgAACQAgEwcAAJkEACAMAACaBAAgDQAA_wMAIA4AAJsEACAPAADMAwAgEQAA9wMAIBIAAJwEACChAgAAlwQAMKICAAANABCjAgAAlwQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQwHAAD_BwAgDAAA_gcAIA0AAPsHACAOAAD9BwAgDwAAhQUAIBEAAPUHACASAACACAAgpAIAAKIEACDQAgAAogQAINMCAACiBAAg1AIAAKIEACDVAgAAogQAIBMHAACZBAAgDAAAmgQAIA0AAP8DACAOAACbBAAgDwAAzAMAIBEAAPcDACASAACcBAAgoQIAAJcEADCiAgAADQAQowIAAJcEADCkAgQAjwQAIbECQADKAwAhyQIEAAAAAdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQMAAAANACABAAAOADACAAAPACABAAAABwAgCQkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIQEAAAASACAIBwAAlgQAIAgAAP8DACChAgAAlQQAMKICAAAUABCjAgAAlQQAMKQCBADJAwAhpQIEAMkDACGmAgQAjwQAIQMHAAD-BwAgCAAA-wcAIKYCAACiBAAgCQcAAJYEACAIAAD_AwAgoQIAAJUEADCiAgAAFAAQowIAAJUEADCkAgQAyQMAIaUCBADJAwAhpgIEAI8EACH4AgAAlAQAIAMAAAAUACABAAAVADACAAAWACADAAAADQAgAQAADgAwAgAADwAgAQAAABQAIAEAAAANACABAAAADQAgAwAAAA0AIAEAAA4AMAIAAA8AIAoIAAD_AwAgEAAAkQQAIKECAACTBAAwogIAAB0AEKMCAACTBAAwpQIEAMkDACGxAkAAygMAIckCBADJAwAhzgIEAMkDACHPAgEA9AMAIQIIAAD7BwAgEAAA_QcAIAsIAAD_AwAgEAAAkQQAIKECAACTBAAwogIAAB0AEKMCAACTBAAwpQIEAMkDACGxAkAAygMAIckCBADJAwAhzgIEAAAAAc8CAQD0AwAh9wIAAJIEACADAAAAHQAgAQAAHgAwAgAAHwAgChAAAJEEACChAgAAkAQAMKICAAAhABCjAgAAkAQAMMgCBADJAwAhyQIEAMkDACHKAgEA9AMAIcsCAgCKBAAhzAIBAPQDACHNAgEA9AMAIQEQAAD9BwAgChAAAJEEACChAgAAkAQAMKICAAAhABCjAgAAkAQAMMgCBAAAAAHJAgQAyQMAIcoCAQD0AwAhywICAIoEACHMAgEA9AMAIc0CAQD0AwAhAwAAACEAIAEAACIAMAIAACMAIAEAAAANACABAAAAHQAgAQAAACEAIAEAAAAHACABAAAADQAgDAQAAIcEACAIAAD_AwAgoQIAAIwEADCiAgAAKgAQowIAAIwEADClAgQAyQMAIbcCBADJAwAh3wIBAPMDACHgAgAAjQQAIOECIACOBAAh4gJAAMoDACHjAgQAjwQAIQQEAAD8BwAgCAAA-wcAIN8CAACiBAAg4wIAAKIEACANBAAAhwQAIAgAAP8DACChAgAAjAQAMKICAAAqABCjAgAAjAQAMKUCBADJAwAhtwIEAMkDACHfAgEA8wMAIeACAACNBAAg4QIgAI4EACHiAkAAygMAIeMCBACPBAAh9gIAAIsEACADAAAAKgAgAQAAKwAwAgAALAAgCQQAAIcEACChAgAAiQQAMKICAAAuABCjAgAAiQQAMLcCBADJAwAhygIBAPQDACHcAgQAyQMAId0CBADJAwAh3gICAIoEACEBBAAA_AcAIAkEAACHBAAgoQIAAIkEADCiAgAALgAQowIAAIkEADC3AgQAyQMAIcoCAQD0AwAh3AIEAAAAAd0CBADJAwAh3gICAIoEACEDAAAALgAgAQAALwAwAgAAMAAgDAQAAIcEACAVAAD_AwAgoQIAAIgEADCiAgAAMgAQowIAAIgEADCxAkAAygMAIbYCBADJAwAhtwIEAMkDACG4AgEA9AMAIbkCBADJAwAhugJAAIIEACG7AkAAggQAIQQEAAD8BwAgFQAA-wcAILoCAACiBAAguwIAAKIEACAMBAAAhwQAIBUAAP8DACChAgAAiAQAMKICAAAyABCjAgAAiAQAMLECQADKAwAhtgIEAAAAAbcCBADJAwAhuAIBAAAAAbkCBADJAwAhugJAAIIEACG7AkAAggQAIQMAAAAyACABAAAzADACAAA0ACALBAAAhwQAIAgAAP8DACAXAAD_AwAgoQIAAIYEADCiAgAANgAQowIAAIYEADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHpAgQAyQMAIeoCAQDzAwAhBAQAAPwHACAIAAD7BwAgFwAA-wcAIOoCAACiBAAgDAQAAIcEACAIAAD_AwAgFwAA_wMAIKECAACGBAAwogIAADYAEKMCAACGBAAwpQIEAMkDACGxAkAAygMAIbcCBADJAwAh6QIEAMkDACHqAgEA8wMAIfYCAACFBAAgAwAAADYAIAEAADcAMAIAADgAIAEAAAAHACABAAAAKgAgAQAAAC4AIAEAAAAyACABAAAANgAgAwAAACoAIAEAACsAMAIAACwAIAMAAAANACABAAAOADACAAAPACADAAAAHQAgAQAAHgAwAgAAHwAgCAgAAP8DACAaAAD_AwAgoQIAAIQEADCiAgAAQgAQowIAAIQEADClAgQAyQMAIbECQADKAwAhxwIEAMkDACECCAAA-wcAIBoAAPsHACAJCAAA_wMAIBoAAP8DACChAgAAhAQAMKICAABCABCjAgAAhAQAMKUCBADJAwAhsQJAAMoDACHHAgQAyQMAIfUCAACDBAAgAwAAAEIAIAEAAEMAMAIAAEQAIAMAAABCACABAABDADACAABEACADAAAAFAAgAQAAFQAwAgAAFgAgAwAAADIAIAEAADMAMAIAADQAIAsfAAD_AwAgIAAA_wMAIKECAACABAAwogIAAEkAEKMCAACABAAwsQJAAMoDACHBAgQAyQMAIcICBADJAwAhwwIEAMkDACHFAgAAgQTFAiLGAkAAggQAIQMfAAD7BwAgIAAA-wcAIMYCAACiBAAgCx8AAP8DACAgAAD_AwAgoQIAAIAEADCiAgAASQAQowIAAIAEADCxAkAAygMAIcECBAAAAAHCAgQAyQMAIcMCBADJAwAhxQIAAIEExQIixgJAAIIEACEDAAAASQAgAQAASgAwAgAASwAgAwAAAEkAIAEAAEoAMAIAAEsAIAgjAAD_AwAgJAAA_wMAIKECAAD-AwAwogIAAE4AEKMCAAD-AwAwsQJAAMoDACG_AgQAyQMAIcACBADJAwAhAiMAAPsHACAkAAD7BwAgCSMAAP8DACAkAAD_AwAgoQIAAP4DADCiAgAATgAQowIAAP4DADCxAkAAygMAIb8CBADJAwAhwAIEAMkDACH0AgAA_QMAIAMAAABOACABAABPADACAABQACADAAAATgAgAQAATwAwAgAAUAAgAwAAADYAIAEAADcAMAIAADgAIAMAAAA2ACABAAA3ADACAAA4ACABAAAAAwAgAQAAACoAIAEAAAANACABAAAAHQAgAQAAAEIAIAEAAABCACABAAAAFAAgAQAAADIAIAEAAABJACABAAAASQAgAQAAAE4AIAEAAABOACABAAAANgAgAQAAADYAIAEAAAABACAYCQAA9gMAIAoAAMwDACARAAD3AwAgGQAA9QMAIBsAAPgDACAcAAD4AwAgHQAAywMAIB4AAPkDACAhAAD6AwAgIgAA-gMAICUAAPsDACAmAAD7AwAgJwAA_AMAICgAAPwDACChAgAA8gMAMKICAABkABCjAgAA8gMAMKUCBADJAwAh7gIBAPMDACHvAgEA9AMAIfACAQDzAwAh8QIBAPMDACHyAgEA8wMAIfMCAQDzAwAhEwkAAPQHACAKAACFBQAgEQAA9QcAIBkAAPMHACAbAAD2BwAgHAAA9gcAIB0AAIQFACAeAAD3BwAgIQAA-AcAICIAAPgHACAlAAD5BwAgJgAA-QcAICcAAPoHACAoAAD6BwAg7gIAAKIEACDwAgAAogQAIPECAACiBAAg8gIAAKIEACDzAgAAogQAIAMAAABkACABAABlADACAAABACADAAAAZAAgAQAAZQAwAgAAAQAgAwAAAGQAIAEAAGUAMAIAAAEAIBUJAADmBwAgCgAA5wcAIBEAAOgHACAZAADlBwAgGwAA6QcAIBwAAOoHACAdAADrBwAgHgAA7AcAICEAAO0HACAiAADuBwAgJQAA7wcAICYAAPAHACAnAADxBwAgKAAA8gcAIKUCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAEBLgAAaQAgB6UCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAEBLgAAawAwAS4AAGsAMBUJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhAgAAAAEAIC4AAG4AIAelAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIQIAAABkACAuAABwACACAAAAZAAgLgAAcAAgAwAAAAEAIDUAAGkAIDYAAG4AIAEAAAABACABAAAAZAAgCgsAAMgGACA7AADJBgAgPAAAzAYAID0AAMsGACA-AADKBgAg7gIAAKIEACDwAgAAogQAIPECAACiBAAg8gIAAKIEACDzAgAAogQAIAqhAgAA8QMAMKICAAB3ABCjAgAA8QMAMKUCBAC5AwAh7gIBAOMDACHvAgEAzgMAIfACAQDjAwAh8QIBAOMDACHyAgEA4wMAIfMCAQDjAwAhAwAAAGQAIAEAAHYAMDoAAHcAIAMAAABkACABAABlADACAAABACABAAAABQAgAQAAAAUAIAMAAAADACABAAAEADACAAAFACADAAAAAwAgAQAABAAwAgAABQAgAwAAAAMAIAEAAAQAMAIAAAUAIAsDAADCBgAgCQAAxAYAIBMAAMMGACAUAADFBgAgFgAAxgYAIBgAAMcGACC3AgQAAAABygIBAAAAAesCAQAAAAHsAgQAAAAB7QICAAAAAQEuAAB_ACAFtwIEAAAAAcoCAQAAAAHrAgEAAAAB7AIEAAAAAe0CAgAAAAEBLgAAgQEAMAEuAACBAQAwCwMAAIMGACAJAACFBgAgEwAAhAYAIBQAAIYGACAWAACHBgAgGAAAiAYAILcCBACpBAAhygIBAMAEACHrAgEAygUAIewCBACpBAAh7QICANMEACECAAAABQAgLgAAhAEAIAW3AgQAqQQAIcoCAQDABAAh6wIBAMoFACHsAgQAqQQAIe0CAgDTBAAhAgAAAAMAIC4AAIYBACACAAAAAwAgLgAAhgEAIAMAAAAFACA1AAB_ACA2AACEAQAgAQAAAAUAIAEAAAADACAGCwAA_gUAIDsAAP8FACA8AACCBgAgPQAAgQYAID4AAIAGACDrAgAAogQAIAihAgAA8AMAMKICAACNAQAQowIAAPADADC3AgQAuQMAIcoCAQDOAwAh6wIBAOMDACHsAgQAuQMAIe0CAgDbAwAhAwAAAAMAIAEAAIwBADA6AACNAQAgAwAAAAMAIAEAAAQAMAIAAAUAIAEAAAA4ACABAAAAOAAgAwAAADYAIAEAADcAMAIAADgAIAMAAAA2ACABAAA3ADACAAA4ACADAAAANgAgAQAANwAwAgAAOAAgCAQAAPsFACAIAAD8BQAgFwAA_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AgAgNgAAvAIAIAEAAABEACABAAAAQgAgBQsAAKIFACA7AACjBQAgPAAApgUAID0AAKUFACA-AACkBQAgBqECAADZAwAwogIAAMUCABCjAgAA2QMAMKUCBAC5AwAhsQJAAMQDACHHAgQAuQMAIQMAAABCACABAADEAgAwOgAAxQIAIAMAAABCACABAABDADACAABEACABAAAASwAgAQAAAEsAIAMAAABJACABAABKADACAABLACADAAAASQAgAQAASgAwAgAASwAgAwAAAEkAIAEAAEoAMAIAAEsAIAgfAACgBQAgIAAAoQUAILECQAAAAAHBAgQAAAABwgIEAAAAAcMCBAAAAAHFAgAAAMUCAsYCQAAAAAEBLgAAzQIAIAaxAkAAAAABwQIEAAAAAcICBAAAAAHDAgQAAAABxQIAAADFAgLGAkAAAAABAS4AAM8CADABLgAAzwIAMAgfAACeBQAgIAAAnwUAILECQACzBAAhwQIEAKkEACHCAgQAqQQAIcMCBACpBAAhxQIAAJ0FxQIixgJAAMEEACECAAAASwAgLgAA0gIAIAaxAkAAswQAIcECBACpBAAhwgIEAKkEACHDAgQAqQQAIcUCAACdBcUCIsYCQADBBAAhAgAAAEkAIC4AANQCACACAAAASQAgLgAA1AIAIAMAAABLACA1AADNAgAgNgAA0gIAIAEAAABLACABAAAASQAgBgsAAJgFACA7AACZBQAgPAAAnAUAID0AAJsFACA-AACaBQAgxgIAAKIEACAJoQIAANUDADCiAgAA2wIAEKMCAADVAwAwsQJAAMQDACHBAgQAuQMAIcICBAC5AwAhwwIEALkDACHFAgAA1gPFAiLGAkAAzwMAIQMAAABJACABAADaAgAwOgAA2wIAIAMAAABJACABAABKADACAABLACABAAAAUAAgAQAAAFAAIAMAAABOACABAABPADACAABQACADAAAATgAgAQAATwAwAgAAUAAgAwAAAE4AIAEAAE8AMAIAAFAAIAUjAACWBQAgJAAAlwUAILECQAAAAAG_AgQAAAABwAIEAAAAAQEuAADjAgAgA7ECQAAAAAG_AgQAAAABwAIEAAAAAQEuAADlAgAwAS4AAOUCADAFIwAAlAUAICQAAJUFACCxAkAAswQAIb8CBACpBAAhwAIEAKkEACECAAAAUAAgLgAA6AIAIAOxAkAAswQAIb8CBACpBAAhwAIEAKkEACECAAAATgAgLgAA6gIAIAIAAABOACAuAADqAgAgAwAAAFAAIDUAAOMCACA2AADoAgAgAQAAAFAAIAEAAABOACAFCwAAjwUAIDsAAJAFACA8AACTBQAgPQAAkgUAID4AAJEFACAGoQIAANQDADCiAgAA8QIAEKMCAADUAwAwsQJAAMQDACG_AgQAuQMAIcACBAC5AwAhAwAAAE4AIAEAAPACADA6AADxAgAgAwAAAE4AIAEAAE8AMAIAAFAAIAEAAAA0ACABAAAANAAgAwAAADIAIAEAADMAMAIAADQAIAMAAAAyACABAAAzADACAAA0ACADAAAAMgAgAQAAMwAwAgAANAAgCQQAAI0FACAVAACOBQAgsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAbkCBAAAAAG6AkAAAAABuwJAAAAAAQEuAAD5AgAgB7ECQAAAAAG2AgQAAAABtwIEAAAAAbgCAQAAAAG5AgQAAAABugJAAAAAAbsCQAAAAAEBLgAA-wIAMAEuAAD7AgAwCQQAAIsFACAVAACMBQAgsQJAALMEACG2AgQAqQQAIbcCBACpBAAhuAIBAMAEACG5AgQAqQQAIboCQADBBAAhuwJAAMEEACECAAAANAAgLgAA_gIAIAexAkAAswQAIbYCBACpBAAhtwIEAKkEACG4AgEAwAQAIbkCBACpBAAhugJAAMEEACG7AkAAwQQAIQIAAAAyACAuAACAAwAgAgAAADIAIC4AAIADACADAAAANAAgNQAA-QIAIDYAAP4CACABAAAANAAgAQAAADIAIAcLAACGBQAgOwAAhwUAIDwAAIoFACA9AACJBQAgPgAAiAUAILoCAACiBAAguwIAAKIEACAKoQIAAM0DADCiAgAAhwMAEKMCAADNAwAwsQJAAMQDACG2AgQAuQMAIbcCBAC5AwAhuAIBAM4DACG5AgQAuQMAIboCQADPAwAhuwJAAM8DACEDAAAAMgAgAQAAhgMAMDoAAIcDACADAAAAMgAgAQAAMwAwAgAANAAgCgkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAAAABrwIEAMkDACGwAgQAyQMAIbECQADKAwAhsgIAAMcDACABAAAAigMAIAEAAACKAwAgAgkAAIQFACAKAACFBQAgAwAAABIAIAEAAI0DADACAACKAwAgAwAAABIAIAEAAI0DADACAACKAwAgAwAAABIAIAEAAI0DADACAACKAwAgBgkAAIIFACAKAACDBQAgpAIEAAAAAa8CBAAAAAGwAgQAAAABsQJAAAAAAQEuAACRAwAgBKQCBAAAAAGvAgQAAAABsAIEAAAAAbECQAAAAAEBLgAAkwMAMAEuAACTAwAwBgkAALQEACAKAAC1BAAgpAIEAKkEACGvAgQAqQQAIbACBACpBAAhsQJAALMEACECAAAAigMAIC4AAJYDACAEpAIEAKkEACGvAgQAqQQAIbACBACpBAAhsQJAALMEACECAAAAEgAgLgAAmAMAIAIAAAASACAuAACYAwAgAwAAAIoDACA1AACRAwAgNgAAlgMAIAEAAACKAwAgAQAAABIAIAULAACuBAAgOwAArwQAIDwAALIEACA9AACxBAAgPgAAsAQAIAehAgAAwwMAMKICAACfAwAQowIAAMMDADCkAgQAuQMAIa8CBAC5AwAhsAIEALkDACGxAkAAxAMAIQMAAAASACABAACeAwAwOgAAnwMAIAMAAAASACABAACNAwAwAgAAigMAIAEAAAAWACABAAAAFgAgAwAAABQAIAEAABUAMAIAABYAIAMAAAAUACABAAAVADACAAAWACADAAAAFAAgAQAAFQAwAgAAFgAgBQcAAKwEACAIAACtBAAgpAIEAAAAAaUCBAAAAAGmAgQAAAABAS4AAKcDACADpAIEAAAAAaUCBAAAAAGmAgQAAAABAS4AAKkDADABLgAAqQMAMAUHAACqBAAgCAAAqwQAIKQCBACpBAAhpQIEAKkEACGmAgQAqAQAIQIAAAAWACAuAACsAwAgA6QCBACpBAAhpQIEAKkEACGmAgQAqAQAIQIAAAAUACAuAACuAwAgAgAAABQAIC4AAK4DACADAAAAFgAgNQAApwMAIDYAAKwDACABAAAAFgAgAQAAABQAIAYLAACjBAAgOwAApAQAIDwAAKcEACA9AACmBAAgPgAApQQAIKYCAACiBAAgBqECAAC4AwAwogIAALUDABCjAgAAuAMAMKQCBAC5AwAhpQIEALkDACGmAgQAugMAIQMAAAAUACABAAC0AwAwOgAAtQMAIAMAAAAUACABAAAVADACAAAWACAGoQIAALgDADCiAgAAtQMAEKMCAAC4AwAwpAIEALkDACGlAgQAuQMAIaYCBAC6AwAhDQsAAMADACA7AADBAwAgPAAAwgMAID0AAMIDACA-AADCAwAgpwIEAAAAAagCBAAAAASpAgQAAAAEqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC_AwAhDQsAALwDACA7AAC9AwAgPAAAvgMAID0AAL4DACA-AAC-AwAgpwIEAAAAAagCBAAAAAWpAgQAAAAFqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC7AwAhDQsAALwDACA7AAC9AwAgPAAAvgMAID0AAL4DACA-AAC-AwAgpwIEAAAAAagCBAAAAAWpAgQAAAAFqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC7AwAhCKcCAgAAAAGoAgIAAAAFqQICAAAABaoCAgAAAAGrAgIAAAABrAICAAAAAa0CAgAAAAGuAgIAvAMAIQinAggAAAABqAIIAAAABakCCAAAAAWqAggAAAABqwIIAAAAAawCCAAAAAGtAggAAAABrgIIAL0DACEIpwIEAAAAAagCBAAAAAWpAgQAAAAFqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC-AwAhDQsAAMADACA7AADBAwAgPAAAwgMAID0AAMIDACA-AADCAwAgpwIEAAAAAagCBAAAAASpAgQAAAAEqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC_AwAhCKcCAgAAAAGoAgIAAAAEqQICAAAABKoCAgAAAAGrAgIAAAABrAICAAAAAa0CAgAAAAGuAgIAwAMAIQinAggAAAABqAIIAAAABKkCCAAAAASqAggAAAABqwIIAAAAAawCCAAAAAGtAggAAAABrgIIAMEDACEIpwIEAAAAAagCBAAAAASpAgQAAAAEqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBADCAwAhB6ECAADDAwAwogIAAJ8DABCjAgAAwwMAMKQCBAC5AwAhrwIEALkDACGwAgQAuQMAIbECQADEAwAhCwsAAMADACA9AADGAwAgPgAAxgMAIKcCQAAAAAGoAkAAAAAEqQJAAAAABKoCQAAAAAGrAkAAAAABrAJAAAAAAa0CQAAAAAGuAkAAxQMAIQsLAADAAwAgPQAAxgMAID4AAMYDACCnAkAAAAABqAJAAAAABKkCQAAAAASqAkAAAAABqwJAAAAAAawCQAAAAAGtAkAAAAABrgJAAMUDACEIpwJAAAAAAagCQAAAAASpAkAAAAAEqgJAAAAAAasCQAAAAAGsAkAAAAABrQJAAAAAAa4CQADGAwAhAq8CBAAAAAGwAgQAAAABCQkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIQinAgQAAAABqAIEAAAABKkCBAAAAASqAgQAAAABqwIEAAAAAawCBAAAAAGtAgQAAAABrgIEAMIDACEIpwJAAAAAAagCQAAAAASpAkAAAAAEqgJAAAAAAasCQAAAAAGsAkAAAAABrQJAAAAAAa4CQADGAwAhA7MCAAAUACC0AgAAFAAgtQIAABQAIAOzAgAADQAgtAIAAA0AILUCAAANACAKoQIAAM0DADCiAgAAhwMAEKMCAADNAwAwsQJAAMQDACG2AgQAuQMAIbcCBAC5AwAhuAIBAM4DACG5AgQAuQMAIboCQADPAwAhuwJAAM8DACEOCwAAwAMAID0AANMDACA-AADTAwAgpwIBAAAAAagCAQAAAASpAgEAAAAEqgIBAAAAAasCAQAAAAGsAgEAAAABrQIBAAAAAa4CAQDSAwAhvAIBAAAAAb0CAQAAAAG-AgEAAAABCwsAALwDACA9AADRAwAgPgAA0QMAIKcCQAAAAAGoAkAAAAAFqQJAAAAABaoCQAAAAAGrAkAAAAABrAJAAAAAAa0CQAAAAAGuAkAA0AMAIQsLAAC8AwAgPQAA0QMAID4AANEDACCnAkAAAAABqAJAAAAABakCQAAAAAWqAkAAAAABqwJAAAAAAawCQAAAAAGtAkAAAAABrgJAANADACEIpwJAAAAAAagCQAAAAAWpAkAAAAAFqgJAAAAAAasCQAAAAAGsAkAAAAABrQJAAAAAAa4CQADRAwAhDgsAAMADACA9AADTAwAgPgAA0wMAIKcCAQAAAAGoAgEAAAAEqQIBAAAABKoCAQAAAAGrAgEAAAABrAIBAAAAAa0CAQAAAAGuAgEA0gMAIbwCAQAAAAG9AgEAAAABvgIBAAAAAQunAgEAAAABqAIBAAAABKkCAQAAAASqAgEAAAABqwIBAAAAAawCAQAAAAGtAgEAAAABrgIBANMDACG8AgEAAAABvQIBAAAAAb4CAQAAAAEGoQIAANQDADCiAgAA8QIAEKMCAADUAwAwsQJAAMQDACG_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-AMAIB0AAMsDACAeAAD5AwAgIQAA-gMAICIAAPoDACAlAAD7AwAgJgAA-wMAICcAAPwDACAoAAD8AwAgoQIAAPIDADCiAgAAZAAQowIAAPIDADClAgQAyQMAIe4CAQDzAwAh7wIBAPQDACHwAgEA8wMAIfECAQDzAwAh8gIBAPMDACHzAgEA8wMAIQunAgEAAAABqAIBAAAABakCAQAAAAWqAgEAAAABqwIBAAAAAawCAQAAAAGtAgEAAAABrgIBAOoDACG8AgEAAAABvQIBAAAAAb4CAQAAAAELpwIBAAAAAagCAQAAAASpAgEAAAAEqgIBAAAAAasCAQAAAAGsAgEAAAABrQIBAAAAAa4CAQDTAwAhvAIBAAAAAb0CAQAAAAG-AgEAAAABA7MCAAADACC0AgAAAwAgtQIAAAMAIAOzAgAAKgAgtAIAACoAILUCAAAqACADswIAAB0AILQCAAAdACC1AgAAHQAgA7MCAABCACC0AgAAQgAgtQIAAEIAIAOzAgAAMgAgtAIAADIAILUCAAAyACADswIAAEkAILQCAABJACC1AgAASQAgA7MCAABOACC0AgAATgAgtQIAAE4AIAOzAgAANgAgtAIAADYAILUCAAA2ACACvwIEAAAAAcACBAAAAAEIIwAA_wMAICQAAP8DACChAgAA_gMAMKICAABOABCjAgAA_gMAMLECQADKAwAhvwIEAMkDACHAAgQAyQMAIRoJAAD2AwAgCgAAzAMAIBEAAPcDACAZAAD1AwAgGwAA-AMAIBwAAPgDACAdAADLAwAgHgAA-QMAICEAAPoDACAiAAD6AwAgJQAA-wMAICYAAPsDACAnAAD8AwAgKAAA_AMAIKECAADyAwAwogIAAGQAEKMCAADyAwAwpQIEAMkDACHuAgEA8wMAIe8CAQD0AwAh8AIBAPMDACHxAgEA8wMAIfICAQDzAwAh8wIBAPMDACH5AgAAZAAg-gIAAGQAIAsfAAD_AwAgIAAA_wMAIKECAACABAAwogIAAEkAEKMCAACABAAwsQJAAMoDACHBAgQAyQMAIcICBADJAwAhwwIEAMkDACHFAgAAgQTFAiLGAkAAggQAIQSnAgAAAMUCAqgCAAAAxQIIqQIAAADFAgiuAgAA2APFAiIIpwJAAAAAAagCQAAAAAWpAkAAAAAFqgJAAAAAAasCQAAAAAGsAkAAAAABrQJAAAAAAa4CQADRAwAhAqUCBAAAAAHHAgQAAAABCAgAAP8DACAaAAD_AwAgoQIAAIQEADCiAgAAQgAQowIAAIQEADClAgQAyQMAIbECQADKAwAhxwIEAMkDACECpQIEAAAAAbcCBAAAAAELBAAAhwQAIAgAAP8DACAXAAD_AwAgoQIAAIYEADCiAgAANgAQowIAAIYEADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHpAgQAyQMAIeoCAQDzAwAhEAMAAP8DACAJAAD2AwAgEwAAnwQAIBQAAKEEACAWAAD5AwAgGAAA_AMAIKECAACgBAAwogIAAAMAEKMCAACgBAAwtwIEAMkDACHKAgEA9AMAIesCAQDzAwAh7AIEAMkDACHtAgIAigQAIfkCAAADACD6AgAAAwAgDAQAAIcEACAVAAD_AwAgoQIAAIgEADCiAgAAMgAQowIAAIgEADCxAkAAygMAIbYCBADJAwAhtwIEAMkDACG4AgEA9AMAIbkCBADJAwAhugJAAIIEACG7AkAAggQAIQkEAACHBAAgoQIAAIkEADCiAgAALgAQowIAAIkEADC3AgQAyQMAIcoCAQD0AwAh3AIEAMkDACHdAgQAyQMAId4CAgCKBAAhCKcCAgAAAAGoAgIAAAAEqQICAAAABKoCAgAAAAGrAgIAAAABrAICAAAAAa0CAgAAAAGuAgIAwAMAIQKlAgQAAAABtwIEAAAAAQwEAACHBAAgCAAA_wMAIKECAACMBAAwogIAACoAEKMCAACMBAAwpQIEAMkDACG3AgQAyQMAId8CAQDzAwAh4AIAAI0EACDhAiAAjgQAIeICQADKAwAh4wIEAI8EACEMpwKAAAAAAaoCgAAAAAGrAoAAAAABrAKAAAAAAa0CgAAAAAGuAoAAAAAB1gIBAAAAAdcCAQAAAAHYAgEAAAAB2QKAAAAAAdoCgAAAAAHbAoAAAAABAqcCIAAAAAGuAiAA5wMAIQinAgQAAAABqAIEAAAABakCBAAAAAWqAgQAAAABqwIEAAAAAawCBAAAAAGtAgQAAAABrgIEAL4DACEKEAAAkQQAIKECAACQBAAwogIAACEAEKMCAACQBAAwyAIEAMkDACHJAgQAyQMAIcoCAQD0AwAhywICAIoEACHMAgEA9AMAIc0CAQD0AwAhFQcAAJkEACAMAACaBAAgDQAA_wMAIA4AAJsEACAPAADMAwAgEQAA9wMAIBIAAJwEACChAgAAlwQAMKICAAANABCjAgAAlwQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIfkCAAANACD6AgAADQAgA6UCBAAAAAHJAgQAAAABzwIBAAAAAQoIAAD_AwAgEAAAkQQAIKECAACTBAAwogIAAB0AEKMCAACTBAAwpQIEAMkDACGxAkAAygMAIckCBADJAwAhzgIEAMkDACHPAgEA9AMAIQKkAgQAAAABpQIEAAAAAQgHAACWBAAgCAAA_wMAIKECAACVBAAwogIAABQAEKMCAACVBAAwpAIEAMkDACGlAgQAyQMAIaYCBACPBAAhCwkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIfkCAAASACD6AgAAEgAgEwcAAJkEACAMAACaBAAgDQAA_wMAIA4AAJsEACAPAADMAwAgEQAA9wMAIBIAAJwEACChAgAAlwQAMKICAAANABCjAgAAlwQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQynAoAAAAABqgKAAAAAAasCgAAAAAGsAoAAAAABrQKAAAAAAa4CgAAAAAHWAgEAAAAB1wIBAAAAAdgCAQAAAAHZAoAAAAAB2gKAAAAAAdsCgAAAAAESBAAAhwQAIAUAAJkEACAGAACfBAAgCgAAzAMAIKECAACdBAAwogIAAAcAEKMCAACdBAAwpAIEAMkDACG3AgQAyQMAIcoCAQD0AwAhzAIAAJ4E6AIi3gICAIoEACHkAgEA8wMAIeUCAQDzAwAh5gICAIoEACHoAgQAjwQAIfkCAAAHACD6AgAABwAgCwkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIfkCAAASACD6AgAAEgAgFQcAAJkEACAMAACaBAAgDQAA_wMAIA4AAJsEACAPAADMAwAgEQAA9wMAIBIAAJwEACChAgAAlwQAMKICAAANABCjAgAAlwQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIfkCAAANACD6AgAADQAgA7MCAAAhACC0AgAAIQAgtQIAACEAIBAEAACHBAAgBQAAmQQAIAYAAJ8EACAKAADMAwAgoQIAAJ0EADCiAgAABwAQowIAAJ0EADCkAgQAyQMAIbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhBKcCAAAA6AICqAIAAADoAgipAgAAAOgCCK4CAADuA-gCIgOzAgAABwAgtAIAAAcAILUCAAAHACAOAwAA_wMAIAkAAPYDACATAACfBAAgFAAAoQQAIBYAAPkDACAYAAD8AwAgoQIAAKAEADCiAgAAAwAQowIAAKAEADC3AgQAyQMAIcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhA7MCAAAuACC0AgAALgAgtQIAAC4AIAAAAAAAAAX-AgQAAAABhAMEAAAAAYUDBAAAAAGGAwQAAAABhwMEAAAAAQX-AgQAAAABhAMEAAAAAYUDBAAAAAGGAwQAAAABhwMEAAAAAQU1AACXCQAgNgAAnQkAIPsCAACYCQAg_AIAAJwJACCBAwAAigMAIAU1AACVCQAgNgAAmgkAIPsCAACWCQAg_AIAAJkJACCBAwAAAQAgAzUAAJcJACD7AgAAmAkAIIEDAACKAwAgAzUAAJUJACD7AgAAlgkAIIEDAAABACAAAAAAAAH-AkAAAAABCzUAAPYEADA2AAD7BAAw-wIAAPcEADD8AgAA-AQAMP0CAAD5BAAg_gIAAPoEADD_AgAA-gQAMIADAAD6BAAwgQMAAPoEADCCAwAA_AQAMIMDAAD9BAAwCzUAALYEADA2AAC7BAAw-wIAALcEADD8AgAAuAQAMP0CAAC5BAAg_gIAALoEADD_AgAAugQAMIADAAC6BAAwgQMAALoEADCCAwAAvAQAMIMDAAC9BAAwDgcAAO4EACANAADwBAAgDgAA9QQAIA8AAPEEACARAADyBAAgEgAA8wQAIKQCBAAAAAGxAkAAAAAByQIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABAgAAAA8AIDUAAPQEACADAAAADwAgNQAA9AQAIDYAAMIEACABLgAAlAkAMBMHAACZBAAgDAAAmgQAIA0AAP8DACAOAACbBAAgDwAAzAMAIBEAAPcDACASAACcBAAgoQIAAJcEADCiAgAADQAQowIAAJcEADCkAgQAjwQAIbECQADKAwAhyQIEAAAAAdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQIAAAAPACAuAADCBAAgAgAAAL4EACAuAAC_BAAgDKECAAC9BAAwogIAAL4EABCjAgAAvQQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQyhAgAAvQQAMKICAAC-BAAQowIAAL0EADCkAgQAjwQAIbECQADKAwAhyQIEAMkDACHQAgQAjwQAIdECBADJAwAh0gIBAPQDACHTAgAAmAQAINQCBACPBAAh1QJAAIIEACEIpAIEAKgEACGxAkAAswQAIckCBACpBAAh0QIEAKkEACHSAgEAwAQAIdMCgAAAAAHUAgQAqAQAIdUCQADBBAAhAf4CAQAAAAEB_gJAAAAAAQ4HAADDBAAgDQAAxAQAIA4AAMUEACAPAADGBAAgEQAAxwQAIBIAAMgEACCkAgQAqAQAIbECQACzBAAhyQIEAKkEACHRAgQAqQQAIdICAQDABAAh0wKAAAAAAdQCBACoBAAh1QJAAMEEACEHNQAA_ggAIDYAAJIJACD7AgAA_wgAIPwCAACRCQAg_wIAAAcAIIADAAAHACCBAwAACQAgBTUAAPoIACA2AACPCQAg-wIAAPsIACD8AgAAjgkAIIEDAAABACAHNQAA-AgAIDYAAIwJACD7AgAA-QgAIPwCAACLCQAg_wIAAA0AIIADAAANACCBAwAADwAgCzUAAOQEADA2AADoBAAw-wIAAOUEADD8AgAA5gQAMP0CAADnBAAg_gIAALoEADD_AgAAugQAMIADAAC6BAAwgQMAALoEADCCAwAA6QQAMIMDAAC9BAAwCzUAANYEADA2AADbBAAw-wIAANcEADD8AgAA2AQAMP0CAADZBAAg_gIAANoEADD_AgAA2gQAMIADAADaBAAwgQMAANoEADCCAwAA3AQAMIMDAADdBAAwCzUAAMkEADA2AADOBAAw-wIAAMoEADD8AgAAywQAMP0CAADMBAAg_gIAAM0EADD_AgAAzQQAMIADAADNBAAwgQMAAM0EADCCAwAAzwQAMIMDAADQBAAwBcgCBAAAAAHKAgEAAAABywICAAAAAcwCAQAAAAHNAgEAAAABAgAAACMAIDUAANUEACADAAAAIwAgNQAA1QQAIDYAANQEACABLgAAigkAMAoQAACRBAAgoQIAAJAEADCiAgAAIQAQowIAAJAEADDIAgQAAAAByQIEAMkDACHKAgEA9AMAIcsCAgCKBAAhzAIBAPQDACHNAgEA9AMAIQIAAAAjACAuAADUBAAgAgAAANEEACAuAADSBAAgCaECAADQBAAwogIAANEEABCjAgAA0AQAMMgCBADJAwAhyQIEAMkDACHKAgEA9AMAIcsCAgCKBAAhzAIBAPQDACHNAgEA9AMAIQmhAgAA0AQAMKICAADRBAAQowIAANAEADDIAgQAyQMAIckCBADJAwAhygIBAPQDACHLAgIAigQAIcwCAQD0AwAhzQIBAPQDACEFyAIEAKkEACHKAgEAwAQAIcsCAgDTBAAhzAIBAMAEACHNAgEAwAQAIQX-AgIAAAABhAMCAAAAAYUDAgAAAAGGAwIAAAABhwMCAAAAAQXIAgQAqQQAIcoCAQDABAAhywICANMEACHMAgEAwAQAIc0CAQDABAAhBcgCBAAAAAHKAgEAAAABywICAAAAAcwCAQAAAAHNAgEAAAABBQgAAOMEACClAgQAAAABsQJAAAAAAc4CBAAAAAHPAgEAAAABAgAAAB8AIDUAAOIEACADAAAAHwAgNQAA4gQAIDYAAOAEACABLgAAiQkAMAsIAAD_AwAgEAAAkQQAIKECAACTBAAwogIAAB0AEKMCAACTBAAwpQIEAMkDACGxAkAAygMAIckCBADJAwAhzgIEAAAAAc8CAQD0AwAh9wIAAJIEACACAAAAHwAgLgAA4AQAIAIAAADeBAAgLgAA3wQAIAihAgAA3QQAMKICAADeBAAQowIAAN0EADClAgQAyQMAIbECQADKAwAhyQIEAMkDACHOAgQAyQMAIc8CAQD0AwAhCKECAADdBAAwogIAAN4EABCjAgAA3QQAMKUCBADJAwAhsQJAAMoDACHJAgQAyQMAIc4CBADJAwAhzwIBAPQDACEEpQIEAKkEACGxAkAAswQAIc4CBACpBAAhzwIBAMAEACEFCAAA4QQAIKUCBACpBAAhsQJAALMEACHOAgQAqQQAIc8CAQDABAAhBTUAAIQJACA2AACHCQAg-wIAAIUJACD8AgAAhgkAIIEDAAABACAFCAAA4wQAIKUCBAAAAAGxAkAAAAABzgIEAAAAAc8CAQAAAAEDNQAAhAkAIPsCAACFCQAggQMAAAEAIA4HAADuBAAgDAAA7wQAIA0AAPAEACAPAADxBAAgEQAA8gQAIBIAAPMEACCkAgQAAAABsQJAAAAAAckCBAAAAAHQAgQAAAAB0QIEAAAAAdICAQAAAAHTAoAAAAAB1QJAAAAAAQIAAAAPACA1AADtBAAgAwAAAA8AIDUAAO0EACA2AADrBAAgAS4AAIMJADACAAAADwAgLgAA6wQAIAIAAAC-BAAgLgAA6gQAIAikAgQAqAQAIbECQACzBAAhyQIEAKkEACHQAgQAqAQAIdECBACpBAAh0gIBAMAEACHTAoAAAAAB1QJAAMEEACEOBwAAwwQAIAwAAOwEACANAADEBAAgDwAAxgQAIBEAAMcEACASAADIBAAgpAIEAKgEACGxAkAAswQAIckCBACpBAAh0AIEAKgEACHRAgQAqQQAIdICAQDABAAh0wKAAAAAAdUCQADBBAAhBzUAAPwIACA2AACBCQAg-wIAAP0IACD8AgAAgAkAIP8CAAASACCAAwAAEgAggQMAAIoDACAOBwAA7gQAIAwAAO8EACANAADwBAAgDwAA8QQAIBEAAPIEACASAADzBAAgpAIEAAAAAbECQAAAAAHJAgQAAAAB0AIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdUCQAAAAAEDNQAA_ggAIPsCAAD_CAAggQMAAAkAIAM1AAD8CAAg-wIAAP0IACCBAwAAigMAIAM1AAD6CAAg-wIAAPsIACCBAwAAAQAgBDUAAOQEADD7AgAA5QQAMP0CAADnBAAggQMAALoEADAENQAA1gQAMPsCAADXBAAw_QIAANkEACCBAwAA2gQAMAQ1AADJBAAw-wIAAMoEADD9AgAAzAQAIIEDAADNBAAwDgcAAO4EACANAADwBAAgDgAA9QQAIA8AAPEEACARAADyBAAgEgAA8wQAIKQCBAAAAAGxAkAAAAAByQIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABAzUAAPgIACD7AgAA-QgAIIEDAAAPACADCAAArQQAIKUCBAAAAAGmAgQAAAABAgAAABYAIDUAAIEFACADAAAAFgAgNQAAgQUAIDYAAIAFACABLgAA9wgAMAkHAACWBAAgCAAA_wMAIKECAACVBAAwogIAABQAEKMCAACVBAAwpAIEAMkDACGlAgQAyQMAIaYCBACPBAAh-AIAAJQEACACAAAAFgAgLgAAgAUAIAIAAAD-BAAgLgAA_wQAIAahAgAA_QQAMKICAAD-BAAQowIAAP0EADCkAgQAyQMAIaUCBADJAwAhpgIEAI8EACEGoQIAAP0EADCiAgAA_gQAEKMCAAD9BAAwpAIEAMkDACGlAgQAyQMAIaYCBACPBAAhAqUCBACpBAAhpgIEAKgEACEDCAAAqwQAIKUCBACpBAAhpgIEAKgEACEDCAAArQQAIKUCBAAAAAGmAgQAAAABBDUAAPYEADD7AgAA9wQAMP0CAAD5BAAggQMAAPoEADAENQAAtgQAMPsCAAC3BAAw_QIAALkEACCBAwAAugQAMAAAAAAAAAAFNQAA7wgAIDYAAPUIACD7AgAA8AgAIPwCAAD0CAAggQMAAAUAIAU1AADtCAAgNgAA8ggAIPsCAADuCAAg_AIAAPEIACCBAwAAAQAgAzUAAO8IACD7AgAA8AgAIIEDAAAFACADNQAA7QgAIPsCAADuCAAggQMAAAEAIAAAAAAABTUAAOUIACA2AADrCAAg-wIAAOYIACD8AgAA6ggAIIEDAAABACAFNQAA4wgAIDYAAOgIACD7AgAA5AgAIPwCAADnCAAggQMAAAEAIAM1AADlCAAg-wIAAOYIACCBAwAAAQAgAzUAAOMIACD7AgAA5AgAIIEDAAABACAAAAAAAAH-AgAAAMUCAgU1AADbCAAgNgAA4QgAIPsCAADcCAAg_AIAAOAIACCBAwAAAQAgBTUAANkIACA2AADeCAAg-wIAANoIACD8AgAA3QgAIIEDAAABACADNQAA2wgAIPsCAADcCAAggQMAAAEAIAM1AADZCAAg-wIAANoIACCBAwAAAQAgAAAAAAAFNQAA0QgAIDYAANcIACD7AgAA0ggAIPwCAADWCAAggQMAAAEAIAU1AADPCAAgNgAA1AgAIPsCAADQCAAg_AIAANMIACCBAwAAAQAgAzUAANEIACD7AgAA0ggAIIEDAAABACADNQAAzwgAIPsCAADQCAAggQMAAAEAIAAAAAAABTUAAMoIACA2AADNCAAg-wIAAMsIACD8AgAAzAgAIIEDAAAPACADNQAAyggAIPsCAADLCAAggQMAAA8AIAAAAAAABTUAAMUIACA2AADICAAg-wIAAMYIACD8AgAAxwgAIIEDAAAPACADNQAAxQgAIPsCAADGCAAggQMAAA8AIAAAAAAAAAAAAAAFNQAAwAgAIDYAAMMIACD7AgAAwQgAIPwCAADCCAAggQMAAAUAIAM1AADACAAg-wIAAMEIACCBAwAABQAgAAAAAAAB_gIBAAAAAQH-AiAAAAABBTUAALgIACA2AAC-CAAg-wIAALkIACD8AgAAvQgAIIEDAAAFACAFNQAAtggAIDYAALsIACD7AgAAtwgAIPwCAAC6CAAggQMAAAEAIAM1AAC4CAAg-wIAALkIACCBAwAABQAgAzUAALYIACD7AgAAtwgAIIEDAAABACAAAAAAAAH-AgAAAOgCAgU1AACsCAAgNgAAtAgAIPsCAACtCAAg_AIAALMIACCBAwAABQAgBzUAAKoIACA2AACxCAAg-wIAAKsIACD8AgAAsAgAIP8CAAAHACCAAwAABwAggQMAAAkAIAs1AADjBQAwNgAA6AUAMPsCAADkBQAw_AIAAOUFADD9AgAA5gUAIP4CAADnBQAw_wIAAOcFADCAAwAA5wUAMIEDAADnBQAwggMAAOkFADCDAwAA6gUAMAs1AADaBQAwNgAA3gUAMPsCAADbBQAw_AIAANwFADD9AgAA3QUAIP4CAAC6BAAw_wIAALoEADCAAwAAugQAMIEDAAC6BAAwggMAAN8FADCDAwAAvQQAMA4MAADvBAAgDQAA8AQAIA4AAPUEACAPAADxBAAgEQAA8gQAIBIAAPMEACCxAkAAAAAByQIEAAAAAdACBAAAAAHRAgQAAAAB0gIBAAAAAdMCgAAAAAHUAgQAAAAB1QJAAAAAAQIAAAAPACA1AADiBQAgAwAAAA8AIDUAAOIFACA2AADhBQAgAS4AAK8IADACAAAADwAgLgAA4QUAIAIAAAC-BAAgLgAA4AUAIAixAkAAswQAIckCBACpBAAh0AIEAKgEACHRAgQAqQQAIdICAQDABAAh0wKAAAAAAdQCBACoBAAh1QJAAMEEACEODAAA7AQAIA0AAMQEACAOAADFBAAgDwAAxgQAIBEAAMcEACASAADIBAAgsQJAALMEACHJAgQAqQQAIdACBACoBAAh0QIEAKkEACHSAgEAwAQAIdMCgAAAAAHUAgQAqAQAIdUCQADBBAAhDgwAAO8EACANAADwBAAgDgAA9QQAIA8AAPEEACARAADyBAAgEgAA8wQAILECQAAAAAHJAgQAAAAB0AIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABCwQAAO8FACAGAADwBQAgCgAA8QUAIKQCBAAAAAG3AgQAAAABygIBAAAAAcwCAAAA6AIC3gICAAAAAeQCAQAAAAHlAgEAAAAB5gICAAAAAQIAAAAJACA1AADuBQAgAwAAAAkAIDUAAO4FACA2AADtBQAgAS4AAK4IADAQBAAAhwQAIAUAAJkEACAGAACfBAAgCgAAzAMAIKECAACdBAAwogIAAAcAEKMCAACdBAAwpAIEAAAAAbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhAgAAAAkAIC4AAO0FACACAAAA6wUAIC4AAOwFACAMoQIAAOoFADCiAgAA6wUAEKMCAADqBQAwpAIEAMkDACG3AgQAyQMAIcoCAQD0AwAhzAIAAJ4E6AIi3gICAIoEACHkAgEA8wMAIeUCAQDzAwAh5gICAIoEACHoAgQAjwQAIQyhAgAA6gUAMKICAADrBQAQowIAAOoFADCkAgQAyQMAIbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhCKQCBACpBAAhtwIEAKkEACHKAgEAwAQAIcwCAADVBegCIt4CAgDTBAAh5AIBAMoFACHlAgEAygUAIeYCAgDTBAAhCwQAANYFACAGAADYBQAgCgAA2QUAIKQCBACpBAAhtwIEAKkEACHKAgEAwAQAIcwCAADVBegCIt4CAgDTBAAh5AIBAMoFACHlAgEAygUAIeYCAgDTBAAhCwQAAO8FACAGAADwBQAgCgAA8QUAIKQCBAAAAAG3AgQAAAABygIBAAAAAcwCAAAA6AIC3gICAAAAAeQCAQAAAAHlAgEAAAAB5gICAAAAAQM1AACsCAAg-wIAAK0IACCBAwAABQAgBDUAAOMFADD7AgAA5AUAMP0CAADmBQAggQMAAOcFADAENQAA2gUAMPsCAADbBQAw_QIAAN0FACCBAwAAugQAMAM1AACqCAAg-wIAAKsIACCBAwAACQAgAAAAAAAFNQAAnwgAIDYAAKgIACD7AgAAoAgAIPwCAACnCAAggQMAAAUAIAU1AACdCAAgNgAApQgAIPsCAACeCAAg_AIAAKQIACCBAwAAAQAgBTUAAJsIACA2AACiCAAg-wIAAJwIACD8AgAAoQgAIIEDAAABACADNQAAnwgAIPsCAACgCAAggQMAAAUAIAM1AACdCAAg-wIAAJ4IACCBAwAAAQAgAzUAAJsIACD7AgAAnAgAIIEDAAABACAAAAAAAAU1AACRCAAgNgAAmQgAIPsCAACSCAAg_AIAAJgIACCBAwAAAQAgCzUAALkGADA2AAC9BgAw-wIAALoGADD8AgAAuwYAMP0CAAC8BgAg_gIAAOcFADD_AgAA5wUAMIADAADnBQAwgQMAAOcFADCCAwAAvgYAMIMDAADqBQAwCzUAAK0GADA2AACyBgAw-wIAAK4GADD8AgAArwYAMP0CAACwBgAg_gIAALEGADD_AgAAsQYAMIADAACxBgAwgQMAALEGADCCAwAAswYAMIMDAAC0BgAwCzUAAKEGADA2AACmBgAw-wIAAKIGADD8AgAAowYAMP0CAACkBgAg_gIAAKUGADD_AgAApQYAMIADAAClBgAwgQMAAKUGADCCAwAApwYAMIMDAACoBgAwCzUAAJUGADA2AACaBgAw-wIAAJYGADD8AgAAlwYAMP0CAACYBgAg_gIAAJkGADD_AgAAmQYAMIADAACZBgAwgQMAAJkGADCCAwAAmwYAMIMDAACcBgAwCzUAAIkGADA2AACOBgAw-wIAAIoGADD8AgAAiwYAMP0CAACMBgAg_gIAAI0GADD_AgAAjQYAMIADAACNBgAwgQMAAI0GADCCAwAAjwYAMIMDAACQBgAwBggAAPwFACAXAAD9BQAgpQIEAAAAAbECQAAAAAHpAgQAAAAB6gIBAAAAAQIAAAA4ACA1AACUBgAgAwAAADgAIDUAAJQGACA2AACTBgAgAS4AAJcIADAMBAAAhwQAIAgAAP8DACAXAAD_AwAgoQIAAIYEADCiAgAANgAQowIAAIYEADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHpAgQAyQMAIeoCAQDzAwAh9gIAAIUEACACAAAAOAAgLgAAkwYAIAIAAACRBgAgLgAAkgYAIAihAgAAkAYAMKICAACRBgAQowIAAJAGADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHpAgQAyQMAIeoCAQDzAwAhCKECAACQBgAwogIAAJEGABCjAgAAkAYAMKUCBADJAwAhsQJAAMoDACG3AgQAyQMAIekCBADJAwAh6gIBAPMDACEEpQIEAKkEACGxAkAAswQAIekCBACpBAAh6gIBAMoFACEGCAAA-QUAIBcAAPoFACClAgQAqQQAIbECQACzBAAh6QIEAKkEACHqAgEAygUAIQYIAAD8BQAgFwAA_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_QIAALwGACCBAwAA5wUAMAQ1AACtBgAw-wIAAK4GADD9AgAAsAYAIIEDAACxBgAwBDUAAKEGADD7AgAAogYAMP0CAACkBgAggQMAAKUGADAENQAAlQYAMPsCAACWBgAw_QIAAJgGACCBAwAAmQYAMAQ1AACJBgAw-wIAAIoGADD9AgAAjAYAIIEDAACNBgAwAAAAAAALNQAA2QcAMDYAAN4HADD7AgAA2gcAMPwCAADbBwAw_QIAANwHACD-AgAA3QcAMP8CAADdBwAwgAMAAN0HADCBAwAA3QcAMIIDAADfBwAwgwMAAOAHADALNQAA0AcAMDYAANQHADD7AgAA0QcAMPwCAADSBwAw_QIAANMHACD-AgAAsQYAMP8CAACxBgAwgAMAALEGADCBAwAAsQYAMIIDAADVBwAwgwMAALQGADALNQAAxwcAMDYAAMsHADD7AgAAyAcAMPwCAADJBwAw_QIAAMoHACD-AgAAugQAMP8CAAC6BAAwgAMAALoEADCBAwAAugQAMIIDAADMBwAwgwMAAL0EADALNQAAvgcAMDYAAMIHADD7AgAAvwcAMPwCAADABwAw_QIAAMEHACD-AgAA2gQAMP8CAADaBAAwgAMAANoEADCBAwAA2gQAMIIDAADDBwAwgwMAAN0EADALNQAAtQcAMDYAALkHADD7AgAAtgcAMPwCAAC3BwAw_QIAALgHACD-AgAArQcAMP8CAACtBwAwgAMAAK0HADCBAwAArQcAMIIDAAC6BwAwgwMAALAHADALNQAAqQcAMDYAAK4HADD7AgAAqgcAMPwCAACrBwAw_QIAAKwHACD-AgAArQcAMP8CAACtBwAwgAMAAK0HADCBAwAArQcAMIIDAACvBwAwgwMAALAHADALNQAAoAcAMDYAAKQHADD7AgAAoQcAMPwCAACiBwAw_QIAAKMHACD-AgAA-gQAMP8CAAD6BAAwgAMAAPoEADCBAwAA-gQAMIIDAAClBwAwgwMAAP0EADALNQAAlwcAMDYAAJsHADD7AgAAmAcAMPwCAACZBwAw_QIAAJoHACD-AgAAmQYAMP8CAACZBgAwgAMAAJkGADCBAwAAmQYAMIIDAACcBwAwgwMAAJwGADALNQAAjgcAMDYAAJIHADD7AgAAjwcAMPwCAACQBwAw_QIAAJEHACD-AgAAhgcAMP8CAACGBwAwgAMAAIYHADCBAwAAhgcAMIIDAACTBwAwgwMAAIkHADALNQAAggcAMDYAAIcHADD7AgAAgwcAMPwCAACEBwAw_QIAAIUHACD-AgAAhgcAMP8CAACGBwAwgAMAAIYHADCBAwAAhgcAMIIDAACIBwAwgwMAAIkHADALNQAA-QYAMDYAAP0GADD7AgAA-gYAMPwCAAD7BgAw_QIAAPwGACD-AgAA8QYAMP8CAADxBgAwgAMAAPEGADCBAwAA8QYAMIIDAAD-BgAwgwMAAPQGADALNQAA7QYAMDYAAPIGADD7AgAA7gYAMPwCAADvBgAw_QIAAPAGACD-AgAA8QYAMP8CAADxBgAwgAMAAPEGADCBAwAA8QYAMIIDAADzBgAwgwMAAPQGADALNQAA5AYAMDYAAOgGADD7AgAA5QYAMPwCAADmBgAw_QIAAOcGACD-AgAAjQYAMP8CAACNBgAwgAMAAI0GADCBAwAAjQYAMIIDAADpBgAwgwMAAJAGADALNQAA2wYAMDYAAN8GADD7AgAA3AYAMPwCAADdBgAw_QIAAN4GACD-AgAAjQYAMP8CAACNBgAwgAMAAI0GADCBAwAAjQYAMIIDAADgBgAwgwMAAJAGADAGBAAA-wUAIAgAAPwFACClAgQAAAABsQJAAAAAAbcCBAAAAAHqAgEAAAABAgAAADgAIDUAAOMGACADAAAAOAAgNQAA4wYAIDYAAOIGACABLgAAkAgAMAIAAAA4ACAuAADiBgAgAgAAAJEGACAuAADhBgAgBKUCBACpBAAhsQJAALMEACG3AgQAqQQAIeoCAQDKBQAhBgQAAPgFACAIAAD5BQAgpQIEAKkEACGxAkAAswQAIbcCBACpBAAh6gIBAMoFACEGBAAA-wUAIAgAAPwFACClAgQAAAABsQJAAAAAAbcCBAAAAAHqAgEAAAABBgQAAPsFACAXAAD9BQAgsQJAAAAAAbcCBAAAAAHpAgQAAAAB6gIBAAAAAQIAAAA4ACA1AADsBgAgAwAAADgAIDUAAOwGACA2AADrBgAgAS4AAI8IADACAAAAOAAgLgAA6wYAIAIAAACRBgAgLgAA6gYAIASxAkAAswQAIbcCBACpBAAh6QIEAKkEACHqAgEAygUAIQYEAAD4BQAgFwAA-gUAILECQACzBAAhtwIEAKkEACHpAgQAqQQAIeoCAQDKBQAhBgQAAPsFACAXAAD9BQAgsQJAAAAAAbcCBAAAAAHpAgQAAAAB6gIBAAAAAQMjAACWBQAgsQJAAAAAAb8CBAAAAAECAAAAUAAgNQAA-AYAIAMAAABQACA1AAD4BgAgNgAA9wYAIAEuAACOCAAwCSMAAP8DACAkAAD_AwAgoQIAAP4DADCiAgAATgAQowIAAP4DADCxAkAAygMAIb8CBADJAwAhwAIEAMkDACH0AgAA_QMAIAIAAABQACAuAAD3BgAgAgAAAPUGACAuAAD2BgAgBqECAAD0BgAwogIAAPUGABCjAgAA9AYAMLECQADKAwAhvwIEAMkDACHAAgQAyQMAIQahAgAA9AYAMKICAAD1BgAQowIAAPQGADCxAkAAygMAIb8CBADJAwAhwAIEAMkDACECsQJAALMEACG_AgQAqQQAIQMjAACUBQAgsQJAALMEACG_AgQAqQQAIQMjAACWBQAgsQJAAAAAAb8CBAAAAAEDJAAAlwUAILECQAAAAAHAAgQAAAABAgAAAFAAIDUAAIEHACADAAAAUAAgNQAAgQcAIDYAAIAHACABLgAAjQgAMAIAAABQACAuAACABwAgAgAAAPUGACAuAAD_BgAgArECQACzBAAhwAIEAKkEACEDJAAAlQUAILECQACzBAAhwAIEAKkEACEDJAAAlwUAILECQAAAAAHAAgQAAAABBh8AAKAFACCxAkAAAAABwQIEAAAAAcICBAAAAAHFAgAAAMUCAsYCQAAAAAECAAAASwAgNQAAjQcAIAMAAABLACA1AACNBwAgNgAAjAcAIAEuAACMCAAwCx8AAP8DACAgAAD_AwAgoQIAAIAEADCiAgAASQAQowIAAIAEADCxAkAAygMAIcECBAAAAAHCAgQAyQMAIcMCBADJAwAhxQIAAIEExQIixgJAAIIEACECAAAASwAgLgAAjAcAIAIAAACKBwAgLgAAiwcAIAmhAgAAiQcAMKICAACKBwAQowIAAIkHADCxAkAAygMAIcECBADJAwAhwgIEAMkDACHDAgQAyQMAIcUCAACBBMUCIsYCQACCBAAhCaECAACJBwAwogIAAIoHABCjAgAAiQcAMLECQADKAwAhwQIEAMkDACHCAgQAyQMAIcMCBADJAwAhxQIAAIEExQIixgJAAIIEACEFsQJAALMEACHBAgQAqQQAIcICBACpBAAhxQIAAJ0FxQIixgJAAMEEACEGHwAAngUAILECQACzBAAhwQIEAKkEACHCAgQAqQQAIcUCAACdBcUCIsYCQADBBAAhBh8AAKAFACCxAkAAAAABwQIEAAAAAcICBAAAAAHFAgAAAMUCAsYCQAAAAAEGIAAAoQUAILECQAAAAAHBAgQAAAABwwIEAAAAAcUCAAAAxQICxgJAAAAAAQIAAABLACA1AACWBwAgAwAAAEsAIDUAAJYHACA2AACVBwAgAS4AAIsIADACAAAASwAgLgAAlQcAIAIAAACKBwAgLgAAlAcAIAWxAkAAswQAIcECBACpBAAhwwIEAKkEACHFAgAAnQXFAiLGAkAAwQQAIQYgAACfBQAgsQJAALMEACHBAgQAqQQAIcMCBACpBAAhxQIAAJ0FxQIixgJAAMEEACEGIAAAoQUAILECQAAAAAHBAgQAAAABwwIEAAAAAcUCAAAAxQICxgJAAAAAAQcEAACNBQAgsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAboCQAAAAAG7AkAAAAABAgAAADQAIDUAAJ8HACADAAAANAAgNQAAnwcAIDYAAJ4HACABLgAAiggAMAIAAAA0ACAuAACeBwAgAgAAAJ0GACAuAACdBwAgBrECQACzBAAhtgIEAKkEACG3AgQAqQQAIbgCAQDABAAhugJAAMEEACG7AkAAwQQAIQcEAACLBQAgsQJAALMEACG2AgQAqQQAIbcCBACpBAAhuAIBAMAEACG6AkAAwQQAIbsCQADBBAAhBwQAAI0FACCxAkAAAAABtgIEAAAAAbcCBAAAAAG4AgEAAAABugJAAAAAAbsCQAAAAAEDBwAArAQAIKQCBAAAAAGmAgQAAAABAgAAABYAIDUAAKgHACADAAAAFgAgNQAAqAcAIDYAAKcHACABLgAAiQgAMAIAAAAWACAuAACnBwAgAgAAAP4EACAuAACmBwAgAqQCBACpBAAhpgIEAKgEACEDBwAAqgQAIKQCBACpBAAhpgIEAKgEACEDBwAArAQAIKQCBAAAAAGmAgQAAAABAwgAAKkFACClAgQAAAABsQJAAAAAAQIAAABEACA1AAC0BwAgAwAAAEQAIDUAALQHACA2AACzBwAgAS4AAIgIADAJCAAA_wMAIBoAAP8DACChAgAAhAQAMKICAABCABCjAgAAhAQAMKUCBADJAwAhsQJAAMoDACHHAgQAyQMAIfUCAACDBAAgAgAAAEQAIC4AALMHACACAAAAsQcAIC4AALIHACAGoQIAALAHADCiAgAAsQcAEKMCAACwBwAwpQIEAMkDACGxAkAAygMAIccCBADJAwAhBqECAACwBwAwogIAALEHABCjAgAAsAcAMKUCBADJAwAhsQJAAMoDACHHAgQAyQMAIQKlAgQAqQQAIbECQACzBAAhAwgAAKcFACClAgQAqQQAIbECQACzBAAhAwgAAKkFACClAgQAAAABsQJAAAAAAQMaAACqBQAgsQJAAAAAAccCBAAAAAECAAAARAAgNQAAvQcAIAMAAABEACA1AAC9BwAgNgAAvAcAIAEuAACHCAAwAgAAAEQAIC4AALwHACACAAAAsQcAIC4AALsHACACsQJAALMEACHHAgQAqQQAIQMaAACoBQAgsQJAALMEACHHAgQAqQQAIQMaAACqBQAgsQJAAAAAAccCBAAAAAEFEAAAuAUAILECQAAAAAHJAgQAAAABzgIEAAAAAc8CAQAAAAECAAAAHwAgNQAAxgcAIAMAAAAfACA1AADGBwAgNgAAxQcAIAEuAACGCAAwAgAAAB8AIC4AAMUHACACAAAA3gQAIC4AAMQHACAEsQJAALMEACHJAgQAqQQAIc4CBACpBAAhzwIBAMAEACEFEAAAtwUAILECQACzBAAhyQIEAKkEACHOAgQAqQQAIc8CAQDABAAhBRAAALgFACCxAkAAAAAByQIEAAAAAc4CBAAAAAHPAgEAAAABDgcAAO4EACAMAADvBAAgDgAA9QQAIA8AAPEEACARAADyBAAgEgAA8wQAIKQCBAAAAAGxAkAAAAAByQIEAAAAAdACBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABAgAAAA8AIDUAAM8HACADAAAADwAgNQAAzwcAIDYAAM4HACABLgAAhQgAMAIAAAAPACAuAADOBwAgAgAAAL4EACAuAADNBwAgCKQCBACoBAAhsQJAALMEACHJAgQAqQQAIdACBACoBAAh0gIBAMAEACHTAoAAAAAB1AIEAKgEACHVAkAAwQQAIQ4HAADDBAAgDAAA7AQAIA4AAMUEACAPAADGBAAgEQAAxwQAIBIAAMgEACCkAgQAqAQAIbECQACzBAAhyQIEAKkEACHQAgQAqAQAIdICAQDABAAh0wKAAAAAAdQCBACoBAAh1QJAAMEEACEOBwAA7gQAIAwAAO8EACAOAAD1BAAgDwAA8QQAIBEAAPIEACASAADzBAAgpAIEAAAAAbECQAAAAAHJAgQAAAAB0AIEAAAAAdICAQAAAAHTAoAAAAAB1AIEAAAAAdUCQAAAAAEHBAAAzgUAILcCBAAAAAHfAgEAAAAB4AKAAAAAAeECIAAAAAHiAkAAAAAB4wIEAAAAAQIAAAAsACA1AADYBwAgAwAAACwAIDUAANgHACA2AADXBwAgAS4AAIQIADACAAAALAAgLgAA1wcAIAIAAAC1BgAgLgAA1gcAIAa3AgQAqQQAId8CAQDKBQAh4AKAAAAAAeECIADLBQAh4gJAALMEACHjAgQAqAQAIQcEAADMBQAgtwIEAKkEACHfAgEAygUAIeACgAAAAAHhAiAAywUAIeICQACzBAAh4wIEAKgEACEHBAAAzgUAILcCBAAAAAHfAgEAAAAB4AKAAAAAAeECIAAAAAHiAkAAAAAB4wIEAAAAAQkJAADEBgAgEwAAwwYAIBQAAMUGACAWAADGBgAgGAAAxwYAILcCBAAAAAHKAgEAAAAB6wIBAAAAAe0CAgAAAAECAAAABQAgNQAA5AcAIAMAAAAFACA1AADkBwAgNgAA4wcAIAEuAACDCAAwDgMAAP8DACAJAAD2AwAgEwAAnwQAIBQAAKEEACAWAAD5AwAgGAAA_AMAIKECAACgBAAwogIAAAMAEKMCAACgBAAwtwIEAAAAAcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhAgAAAAUAIC4AAOMHACACAAAA4QcAIC4AAOIHACAIoQIAAOAHADCiAgAA4QcAEKMCAADgBwAwtwIEAMkDACHKAgEA9AMAIesCAQDzAwAh7AIEAMkDACHtAgIAigQAIQihAgAA4AcAMKICAADhBwAQowIAAOAHADC3AgQAyQMAIcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhBLcCBACpBAAhygIBAMAEACHrAgEAygUAIe0CAgDTBAAhCQkAAIUGACATAACEBgAgFAAAhgYAIBYAAIcGACAYAACIBgAgtwIEAKkEACHKAgEAwAQAIesCAQDKBQAh7QICANMEACEJCQAAxAYAIBMAAMMGACAUAADFBgAgFgAAxgYAIBgAAMcGACC3AgQAAAABygIBAAAAAesCAQAAAAHtAgIAAAABBDUAANkHADD7AgAA2gcAMP0CAADcBwAggQMAAN0HADAENQAA0AcAMPsCAADRBwAw_QIAANMHACCBAwAAsQYAMAQ1AADHBwAw-wIAAMgHADD9AgAAygcAIIEDAAC6BAAwBDUAAL4HADD7AgAAvwcAMP0CAADBBwAggQMAANoEADAENQAAtQcAMPsCAAC2BwAw_QIAALgHACCBAwAArQcAMAQ1AACpBwAw-wIAAKoHADD9AgAArAcAIIEDAACtBwAwBDUAAKAHADD7AgAAoQcAMP0CAACjBwAggQMAAPoEADAENQAAlwcAMPsCAACYBwAw_QIAAJoHACCBAwAAmQYAMAQ1AACOBwAw-wIAAI8HADD9AgAAkQcAIIEDAACGBwAwBDUAAIIHADD7AgAAgwcAMP0CAACFBwAggQMAAIYHADAENQAA-QYAMPsCAAD6BgAw_QIAAPwGACCBAwAA8QYAMAQ1AADtBgAw-wIAAO4GADD9AgAA8AYAIIEDAADxBgAwBDUAAOQGADD7AgAA5QYAMP0CAADnBgAggQMAAI0GADAENQAA2wYAMPsCAADcBgAw_QIAAN4GACCBAwAAjQYAMAAAAAAAAAAAEwkAAPQHACAKAACFBQAgEQAA9QcAIBkAAPMHACAbAAD2BwAgHAAA9gcAIB0AAIQFACAeAAD3BwAgIQAA-AcAICIAAPgHACAlAAD5BwAgJgAA-QcAICcAAPoHACAoAAD6BwAg7gIAAKIEACDwAgAAogQAIPECAACiBAAg8gIAAKIEACDzAgAAogQAIAcDAAD7BwAgCQAA9AcAIBMAAIEIACAUAACCCAAgFgAA9wcAIBgAAPoHACDrAgAAogQAIAwHAAD_BwAgDAAA_gcAIA0AAPsHACAOAAD9BwAgDwAAhQUAIBEAAPUHACASAACACAAgpAIAAKIEACDQAgAAogQAINMCAACiBAAg1AIAAKIEACDVAgAAogQAIAIJAACEBQAgCgAAhQUAIAcEAAD8BwAgBQAA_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gAgGwAA0QYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAlAADXBgAgJgAA2AYAICcAANkGACAoAADaBgAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEDAAAAZAAgNQAA0QgAIDYAANgIACAWAAAAZAAgCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIC4AANgIACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIRQJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAlAADXBgAgJgAA2AYAICcAANkGACAoAADaBgAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEUCQAA5gcAIAoAAOcHACARAADoBwAgGQAA5QcAIBsAAOkHACAcAADqBwAgHQAA6wcAIB4AAOwHACAhAADtBwAgJQAA7wcAICYAAPAHACAnAADxBwAgKAAA8gcAIKUCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAECAAAAAQAgNQAA2QgAIBQJAADmBwAgCgAA5wcAIBEAAOgHACAZAADlBwAgGwAA6QcAIBwAAOoHACAdAADrBwAgHgAA7AcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACAoAADyBwAgpQIEAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAHyAgEAAAAB8wIBAAAAAQIAAAABACA1AADbCAAgAwAAAGQAIDUAANkIACA2AADfCAAgFgAAAGQAIAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICUAANcGACAmAADYBgAgJwAA2QYAICgAANoGACAuAADfCAAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEUCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBsAANEGACAcAADSBgAgHQAA0wYAIB4AANQGACAhAADVBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhAwAAAGQAIDUAANsIACA2AADiCAAgFgAAAGQAIAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIgAA1gYAICUAANcGACAmAADYBgAgJwAA2QYAICgAANoGACAuAADiCAAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEUCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBsAANEGACAcAADSBgAgHQAA0wYAIB4AANQGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAOYHACAKAADnBwAgEQAA6AcAIBkAAOUHACAbAADpBwAgHAAA6gcAIB0AAOsHACAeAADsBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJwAA8QcAICgAAPIHACClAgQAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAfICAQAAAAHzAgEAAAABAgAAAAEAIDUAAOMIACAUCQAA5gcAIAoAAOcHACARAADoBwAgGQAA5QcAIBsAAOkHACAcAADqBwAgHQAA6wcAIB4AAOwHACAhAADtBwAgIgAA7gcAICYAAPAHACAnAADxBwAgKAAA8gcAIKUCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAECAAAAAQAgNQAA5QgAIAMAAABkACA1AADjCAAgNgAA6QgAIBYAAABkACAJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICcAANkGACAoAADaBgAgLgAA6QgAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAlAADXBgAgJwAA2QYAICgAANoGACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIQMAAABkACA1AADlCAAgNgAA7AgAIBYAAABkACAJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJgAA2AYAICcAANkGACAoAADaBgAgLgAA7AgAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAmAADYBgAgJwAA2QYAICgAANoGACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIRQJAADmBwAgCgAA5wcAIBEAAOgHACAZAADlBwAgGwAA6QcAIBwAAOoHACAdAADrBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACAoAADyBwAgpQIEAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAHyAgEAAAAB8wIBAAAAAQIAAAABACA1AADtCAAgCgMAAMIGACAJAADEBgAgEwAAwwYAIBQAAMUGACAYAADHBgAgtwIEAAAAAcoCAQAAAAHrAgEAAAAB7AIEAAAAAe0CAgAAAAECAAAABQAgNQAA7wgAIAMAAABkACA1AADtCAAgNgAA8wgAIBYAAABkACAJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgIQAA1QYAICIAANYGACAlAADXBgAgJgAA2AYAICcAANkGACAoAADaBgAgLgAA8wgAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAhAADVBgAgIgAA1gYAICUAANcGACAmAADYBgAgJwAA2QYAICgAANoGACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIQMAAAADACA1AADvCAAgNgAA9ggAIAwAAAADACADAACDBgAgCQAAhQYAIBMAAIQGACAUAACGBgAgGAAAiAYAIC4AAPYIACC3AgQAqQQAIcoCAQDABAAh6wIBAMoFACHsAgQAqQQAIe0CAgDTBAAhCgMAAIMGACAJAACFBgAgEwAAhAYAIBQAAIYGACAYAACIBgAgtwIEAKkEACHKAgEAwAQAIesCAQDKBQAh7AIEAKkEACHtAgIA0wQAIQKlAgQAAAABpgIEAAAAAQ8HAADuBAAgDAAA7wQAIA0AAPAEACAOAAD1BAAgEQAA8gQAIBIAAPMEACCkAgQAAAABsQJAAAAAAckCBAAAAAHQAgQAAAAB0QIEAAAAAdICAQAAAAHTAoAAAAAB1AIEAAAAAdUCQAAAAAECAAAADwAgNQAA-AgAIBQJAADmBwAgEQAA6AcAIBkAAOUHACAbAADpBwAgHAAA6gcAIB0AAOsHACAeAADsBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACAoAADyBwAgpQIEAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAHyAgEAAAAB8wIBAAAAAQIAAAABACA1AAD6CAAgBQkAAIIFACCkAgQAAAABrwIEAAAAAbACBAAAAAGxAkAAAAABAgAAAIoDACA1AAD8CAAgDAQAAO8FACAFAADyBQAgBgAA8AUAIKQCBAAAAAG3AgQAAAABygIBAAAAAcwCAAAA6AIC3gICAAAAAeQCAQAAAAHlAgEAAAAB5gICAAAAAegCBAAAAAECAAAACQAgNQAA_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-PAA_PQBAPgBBAAAAAAAFCwA9OwA-PAA_PQBAPgBBAQQAAgEEAAIFCwBGOwBHPABIPQBJPgBKAAAAAAAFCwBGOwBHPABIPQBJPgBKBAf0AQMM9QEFDQABDvYBBAQH_AEDDP0BBQ0AAQ7-AQQFCwBPOwBQPABRPQBSPgBTAAAAAAAFCwBPOwBQPABRPQBSPgBTAggAARAABAIIAAEQAAQFCwBYOwBZPABaPQBbPgBcAAAAAAAFCwBYOwBZPABaPQBbPgBcARAABAEQAAQFCwBhOwBiPABjPQBkPgBlAAAAAAAFCwBhOwBiPABjPQBkPgBlAggAARoAAQIIAAEaAAEFCwBqOwBrPABsPQBtPgBuAAAAAAAFCwBqOwBrPABsPQBtPgBuAh8AASAAAQIfAAEgAAEFCwBzOwB0PAB1PQB2PgB3AAAAAAAFCwBzOwB0PAB1PQB2PgB3AiMAASQAAQIjAAEkAAEFCwB8OwB9PAB-PQB_PgCAAQAAAAAABQsAfDsAfTwAfj0Afz4AgAECBAACFQABAgQAAhUAAQULAIUBOwCGATwAhwE9AIgBPgCJAQAAAAAABQsAhQE7AIYBPACHAT0AiAE-AIkBAAAFCwCOATsAjwE8AJABPQCRAT4AkgEAAAAAAAULAI4BOwCPATwAkAE9AJEBPgCSAQIHAAUIAAECBwAFCAABBQsAlwE7AJgBPACZAT0AmgE-AJsBAAAAAAAFCwCXATsAmAE8AJkBPQCaAT4AmwEpAgEqYwErZgEsZwEtaAEvagEwbBUxbRYybwEzcRU0chc3cwE4dAE5dRU_eBhAeR5BegJCewJDfAJEfQJFfgJGgAECR4IBFUiDAR9JhQECSocBFUuIASBMiQECTYoBAk6LARVPjgEhUI8BJ1GQAQ9SkQEPU5IBD1STAQ9VlAEPVpYBD1eYARVYmQEoWZsBD1qdARVbngEpXJ8BD12gAQ9eoQEVX6QBKmClATBhpgEDYqcBA2OoAQNkqQEDZaoBA2asAQNnrgEVaK8BMWmyAQNqtAEVa7UBMmy3AQNtuAEDbrkBFW-8ATNwvQE5cb4BDHK_AQxzwAEMdMEBDHXCAQx2xAEMd8YBFXjHATp5yQEMessBFXvMATt8zQEMfc4BDH7PARV_0gE8gAHTAUKBAdQBDYIB1QENgwHWAQ2EAdcBDYUB2AENhgHaAQ2HAdwBFYgB3QFDiQHfAQ2KAeEBFYsB4gFEjAHjAQ2NAeQBDY4B5QEVjwHoAUWQAekBS5EB6gEEkgHrAQSTAewBBJQB7QEElQHuAQSWAfABBJcB8gEVmAHzAUyZAfgBBJoB-gEVmwH7AU2cAf8BBJ0BgAIEngGBAhWfAYQCTqABhQJUoQGGAgiiAYcCCKMBiAIIpAGJAgilAYoCCKYBjAIIpwGOAhWoAY8CVakBkQIIqgGTAhWrAZQCVqwBlQIIrQGWAgiuAZcCFa8BmgJXsAGbAl2xAZwCCbIBnQIJswGeAgm0AZ8CCbUBoAIJtgGiAgm3AaQCFbgBpQJeuQGnAgm6AakCFbsBqgJfvAGrAgm9AawCCb4BrQIVvwGwAmDAAbECZsEBsgIRwgGzAhHDAbQCEcQBtQIRxQG2AhHGAbgCEccBugIVyAG7AmfJAb0CEcoBvwIVywHAAmjMAcECEc0BwgIRzgHDAhXPAcYCadABxwJv0QHIAhLSAckCEtMBygIS1AHLAhLVAcwCEtYBzgIS1wHQAhXYAdECcNkB0wIS2gHVAhXbAdYCcdwB1wIS3QHYAhLeAdkCFd8B3AJy4AHdAnjhAd4CE-IB3wIT4wHgAhPkAeECE-UB4gIT5gHkAhPnAeYCFegB5wJ56QHpAhPqAesCFesB7AJ67AHtAhPtAe4CE-4B7wIV7wHyAnvwAfMCgQHxAfQCDvIB9QIO8wH2Ag70AfcCDvUB-AIO9gH6Ag73AfwCFfgB_QKCAfkB_wIO-gGBAxX7AYIDgwH8AYMDDv0BhAMO_gGFAxX_AYgDhAGAAokDigGBAosDBYICjAMFgwKOAwWEAo8DBYUCkAMFhgKSAwWHApQDFYgClQOLAYkClwMFigKZAxWLApoDjAGMApsDBY0CnAMFjgKdAxWPAqADjQGQAqEDkwGRAqIDBpICowMGkwKkAwaUAqUDBpUCpgMGlgKoAwaXAqoDFZgCqwOUAZkCrQMGmgKvAxWbArADlQGcArEDBp0CsgMGngKzAxWfArYDlgGgArcDnAE"
};
async function decodeBase64AsWasm(wasmBase64) {
    const { Buffer } = await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, 30, 23));
    const wasmArray = Buffer.from(wasmBase64, 'base64');
    return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
    getRuntime: async ()=>await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, 31, 23)),
    getQueryCompilerWasmModule: async ()=>{
        const { wasm } = await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, 32, 23));
        return await decodeBase64AsWasm(wasm);
    },
    importName: "./query_compiler_fast_bg.js"
};
function getPrismaClientClass() {
    return _prisma_client_runtime_client__rspack_import_0.getPrismaClient(config);
}


},
26(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  AnyNull: () => (AnyNull),
  BlockScalarFieldEnum: () => (BlockScalarFieldEnum),
  ChannelScalarFieldEnum: () => (ChannelScalarFieldEnum),
  DbNull: () => (DbNull),
  Decimal: () => (Decimal),
  DirectChannelMemberScalarFieldEnum: () => (DirectChannelMemberScalarFieldEnum),
  DirectChannelScalarFieldEnum: () => (DirectChannelScalarFieldEnum),
  FileScalarFieldEnum: () => (FileScalarFieldEnum),
  FriendRequestScalarFieldEnum: () => (FriendRequestScalarFieldEnum),
  FriendshipScalarFieldEnum: () => (FriendshipScalarFieldEnum),
  GuildBanScalarFieldEnum: () => (GuildBanScalarFieldEnum),
  GuildScalarFieldEnum: () => (GuildScalarFieldEnum),
  InviteScalarFieldEnum: () => (InviteScalarFieldEnum),
  JsonNull: () => (JsonNull),
  JsonNullValueFilter: () => (JsonNullValueFilter),
  JsonNullValueInput: () => (JsonNullValueInput),
  MemberScalarFieldEnum: () => (MemberScalarFieldEnum),
  MessageScalarFieldEnum: () => (MessageScalarFieldEnum),
  ModelName: () => (ModelName),
  NullTypes: () => (NullTypes),
  NullableJsonNullValueInput: () => (NullableJsonNullValueInput),
  NullsOrder: () => (NullsOrder),
  PrismaClientInitializationError: () => (PrismaClientInitializationError),
  PrismaClientKnownRequestError: () => (PrismaClientKnownRequestError),
  PrismaClientRustPanicError: () => (PrismaClientRustPanicError),
  PrismaClientUnknownRequestError: () => (PrismaClientUnknownRequestError),
  PrismaClientValidationError: () => (PrismaClientValidationError),
  QueryMode: () => (QueryMode),
  ReactionScalarFieldEnum: () => (ReactionScalarFieldEnum),
  RoleScalarFieldEnum: () => (RoleScalarFieldEnum),
  SortOrder: () => (SortOrder),
  Sql: () => (Sql),
  TransactionIsolationLevel: () => (TransactionIsolationLevel),
  UserScalarFieldEnum: () => (UserScalarFieldEnum),
  defineExtension: () => (defineExtension),
  empty: () => (empty),
  getExtensionContext: () => (getExtensionContext),
  join: () => (join),
  prismaVersion: () => (prismaVersion),
  raw: () => (raw),
  sql: () => (sql)
});
/* import */ var _prisma_client_runtime_client__rspack_import_0 = __webpack_require__(25);
/* import */ var _prisma_client_runtime_client__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_prisma_client_runtime_client__rspack_import_0);
/* !!! This is code generated by Prisma. Do not edit directly. !!! */ /* eslint-disable */ // biome-ignore-all lint: generated file
// @ts-nocheck 
/*
 * WARNING: This is an internal file that is subject to change!
 *
 * 🛑 Under no circumstances should you import this file directly! 🛑
 *
 * All exports from this file are wrapped under a `Prisma` namespace object in the client.ts file.
 * While this enables partial backward compatibility, it is not part of the stable public API.
 *
 * If you are looking for your Models, Enums, and Input Types, please import them from the respective
 * model files in the `model` directory!
 */ 
/**
 * Prisma Errors
 */ const PrismaClientKnownRequestError = _prisma_client_runtime_client__rspack_import_0.PrismaClientKnownRequestError;
const PrismaClientUnknownRequestError = _prisma_client_runtime_client__rspack_import_0.PrismaClientUnknownRequestError;
const PrismaClientRustPanicError = _prisma_client_runtime_client__rspack_import_0.PrismaClientRustPanicError;
const PrismaClientInitializationError = _prisma_client_runtime_client__rspack_import_0.PrismaClientInitializationError;
const PrismaClientValidationError = _prisma_client_runtime_client__rspack_import_0.PrismaClientValidationError;
/**
 * Re-export of sql-template-tag
 */ const sql = _prisma_client_runtime_client__rspack_import_0.sqltag;
const empty = _prisma_client_runtime_client__rspack_import_0.empty;
const join = _prisma_client_runtime_client__rspack_import_0.join;
const raw = _prisma_client_runtime_client__rspack_import_0.raw;
const Sql = _prisma_client_runtime_client__rspack_import_0.Sql;
/**
 * Decimal.js
 */ const Decimal = _prisma_client_runtime_client__rspack_import_0.Decimal;
const getExtensionContext = _prisma_client_runtime_client__rspack_import_0.Extensions.getExtensionContext;
/**
 * Prisma Client JS version: 7.10.0
 * Query Engine version: 0edf323efd1d98336f3f0a68684b56f689b900d3
 */ const prismaVersion = {
    client: "7.10.0",
    engine: "0edf323efd1d98336f3f0a68684b56f689b900d3"
};
const NullTypes = {
    DbNull: _prisma_client_runtime_client__rspack_import_0.NullTypes.DbNull,
    JsonNull: _prisma_client_runtime_client__rspack_import_0.NullTypes.JsonNull,
    AnyNull: _prisma_client_runtime_client__rspack_import_0.NullTypes.AnyNull
};
/**
 * Helper for filtering JSON entries that have `null` on the database (empty on the db)
 *
 * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
 */ const DbNull = _prisma_client_runtime_client__rspack_import_0.DbNull;
/**
 * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
 *
 * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
 */ const JsonNull = _prisma_client_runtime_client__rspack_import_0.JsonNull;
/**
 * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
 *
 * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
 */ const AnyNull = _prisma_client_runtime_client__rspack_import_0.AnyNull;
const ModelName = {
    User: 'User',
    Guild: 'Guild',
    GuildBan: 'GuildBan',
    Channel: 'Channel',
    Member: 'Member',
    Role: 'Role',
    Message: 'Message',
    Reaction: 'Reaction',
    File: 'File',
    Friendship: 'Friendship',
    FriendRequest: 'FriendRequest',
    Block: 'Block',
    Invite: 'Invite',
    DirectChannel: 'DirectChannel',
    DirectChannelMember: 'DirectChannelMember'
};
/**
 * Enums
 */ const TransactionIsolationLevel = _prisma_client_runtime_client__rspack_import_0.makeStrictEnum({
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
});
const UserScalarFieldEnum = {
    userId: 'userId',
    userTagId: 'userTagId',
    username: 'username',
    avatarUrl: 'avatarUrl',
    roleTitle: 'roleTitle',
    currentActivity: 'currentActivity',
    lastPresence: 'lastPresence'
};
const GuildScalarFieldEnum = {
    guildId: 'guildId',
    name: 'name',
    iconUrl: 'iconUrl',
    ownerId: 'ownerId',
    memberCount: 'memberCount'
};
const GuildBanScalarFieldEnum = {
    guildId: 'guildId',
    userId: 'userId',
    bannedById: 'bannedById',
    reason: 'reason',
    createdAt: 'createdAt'
};
const ChannelScalarFieldEnum = {
    channelId: 'channelId',
    guildId: 'guildId',
    name: 'name',
    topic: 'topic',
    icon: 'icon',
    capacity: 'capacity',
    type: 'type',
    categoryId: 'categoryId',
    position: 'position'
};
const MemberScalarFieldEnum = {
    guildId: 'guildId',
    userId: 'userId',
    nickname: 'nickname',
    roleIds: 'roleIds',
    muted: 'muted',
    joinedAt: 'joinedAt',
    voiceChannelId: 'voiceChannelId'
};
const RoleScalarFieldEnum = {
    roleId: 'roleId',
    guildId: 'guildId',
    name: 'name',
    permissions: 'permissions',
    position: 'position'
};
const MessageScalarFieldEnum = {
    messageId: 'messageId',
    channelId: 'channelId',
    dmChannelId: 'dmChannelId',
    authorId: 'authorId',
    content: 'content',
    embeds: 'embeds',
    replyToId: 'replyToId',
    createdAt: 'createdAt',
    editedAt: 'editedAt'
};
const ReactionScalarFieldEnum = {
    reactionId: 'reactionId',
    messageId: 'messageId',
    userId: 'userId',
    emoji: 'emoji',
    createdAt: 'createdAt'
};
const FileScalarFieldEnum = {
    fileId: 'fileId',
    messageId: 'messageId',
    name: 'name',
    size: 'size',
    type: 'type',
    path: 'path'
};
const FriendshipScalarFieldEnum = {
    userId: 'userId',
    friendId: 'friendId',
    createdAt: 'createdAt'
};
const FriendRequestScalarFieldEnum = {
    requestId: 'requestId',
    fromId: 'fromId',
    toId: 'toId',
    status: 'status',
    createdAt: 'createdAt',
    resolvedAt: 'resolvedAt'
};
const BlockScalarFieldEnum = {
    blockerId: 'blockerId',
    blockedId: 'blockedId',
    createdAt: 'createdAt'
};
const InviteScalarFieldEnum = {
    inviteId: 'inviteId',
    guildId: 'guildId',
    code: 'code',
    createdById: 'createdById',
    createdAt: 'createdAt',
    expiresAt: 'expiresAt',
    usedAt: 'usedAt'
};
const DirectChannelScalarFieldEnum = {
    channelId: 'channelId',
    userA: 'userA',
    userB: 'userB',
    createdAt: 'createdAt'
};
const DirectChannelMemberScalarFieldEnum = {
    channelId: 'channelId',
    userId: 'userId',
    lastReadMessageId: 'lastReadMessageId'
};
const SortOrder = {
    asc: 'asc',
    desc: 'desc'
};
const JsonNullValueInput = {
    JsonNull: JsonNull
};
const NullableJsonNullValueInput = {
    DbNull: DbNull,
    JsonNull: JsonNull
};
const QueryMode = {
    default: 'default',
    insensitive: 'insensitive'
};
const NullsOrder = {
    first: 'first',
    last: 'last'
};
const JsonNullValueFilter = {
    DbNull: DbNull,
    JsonNull: JsonNull,
    AnyNull: AnyNull
};
const defineExtension = _prisma_client_runtime_client__rspack_import_0.Extensions.defineExtension;


},
5(module) {
module.exports = require("@nestjs/common");

},
2(module) {
module.exports = require("@nestjs/core");

},
3(module) {
module.exports = require("@nestjs/platform-ws");

},
9(module) {
module.exports = require("@nestjs/websockets");

},
22(module) {
module.exports = require("@prisma/adapter-pg");

},
25(module) {
module.exports = require("@prisma/client/runtime/client");

},
31(module) {
module.exports = require("@prisma/client/runtime/query_compiler_fast_bg.postgresql.js");

},
32(module) {
module.exports = require("@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.js");

},
1(module) {
module.exports = require("dotenv/config");

},
17(module) {
module.exports = require("ioredis");

},
15(module) {
module.exports = require("kafkajs");

},
11(module) {
module.exports = require("ws");

},
10(module) {
module.exports = require("crypto");

},
30(module) {
module.exports = require("node:buffer");

},

});
// The module cache
var __webpack_module_cache__ = {};

// The require function
function __webpack_require__(moduleId) {

// Check if module is in cache
var cachedModule = __webpack_module_cache__[moduleId];
if (cachedModule !== undefined) {
return cachedModule.exports;
}
// Create a new module (and put it into the cache)
var module = (__webpack_module_cache__[moduleId] = {
exports: {}
});
// Execute the module function
__webpack_modules__[moduleId](module, module.exports, __webpack_require__);

// Return the exports of the module
return module.exports;

}

// webpack/runtime/compat_get_default_export
(() => {
// getDefaultExport function for compatibility with non-ESM modules
__webpack_require__.n = (module) => {
	var getter = module && module.__esModule ?
		() => (module['default']) :
		() => (module);
	__webpack_require__.d(getter, { a: getter });
	return getter;
};

})();
// webpack/runtime/create_fake_namespace_object
(() => {
var getProto = Object.getPrototypeOf ? (obj) => (Object.getPrototypeOf(obj)) : (obj) => (obj.__proto__);
var leafPrototypes;
// create a fake namespace object
// mode & 1: value is a module id, require it
// mode & 2: merge all properties of value into the ns
// mode & 4: return value when already ns object
// mode & 16: return value when it's Promise-like
// mode & 8|1: behave like require
__webpack_require__.t = function(value, mode) {
	if(mode & 1) value = this(value);
	if(mode & 8) return value;
	if(typeof value === 'object' && value) {
		if((mode & 4) && value.__esModule) return value;
		if((mode & 16) && typeof value.then === 'function') return value;
	}
	var ns = Object.create(null);
  __webpack_require__.r(ns);
	var def = {};
	leafPrototypes = leafPrototypes || [null, getProto({}), getProto([]), getProto(getProto)];
	for(var current = mode & 2 && value; (typeof current == 'object' || typeof current == 'function') && !~leafPrototypes.indexOf(current); current = getProto(current)) {
		Object.getOwnPropertyNames(current).forEach((key) => { def[key] = () => (value[key]) });
	}
	def['default'] = () => (value);
	__webpack_require__.d(ns, def);
	return ns;
};
})();
// webpack/runtime/define_property_getters
(() => {
__webpack_require__.d = (exports, getters, values) => {
	var define = (defs, kind) => {
		for(var key in defs) {
			if(__webpack_require__.o(defs, key) && !__webpack_require__.o(exports, key)) {
				Object.defineProperty(exports, key, { enumerable: true, [kind]: defs[key] });
			}
		}
	};
	define(getters, "get");
	define(values, "value");
};
})();
// webpack/runtime/has_own_property
(() => {
__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
})();
// webpack/runtime/make_namespace_object
(() => {
// define __esModule on exports
__webpack_require__.r = (exports) => {
	if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
		Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
	}
	Object.defineProperty(exports, '__esModule', { value: true });
};
})();
var __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be isolated against other modules in the chunk.
(() => {
__webpack_require__.r(__webpack_exports__);
/* import */ var dotenv_config__rspack_import_0 = __webpack_require__(1);
/* import */ var dotenv_config__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(dotenv_config__rspack_import_0);
/* import */ var _nestjs_core__rspack_import_1 = __webpack_require__(2);
/* import */ var _nestjs_core__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_core__rspack_import_1);
/* import */ var _nestjs_platform_ws__rspack_import_2 = __webpack_require__(3);
/* import */ var _nestjs_platform_ws__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(_nestjs_platform_ws__rspack_import_2);
/* import */ var _gateway_module__rspack_import_3 = __webpack_require__(4);




async function bootstrap() {
    const app = await _nestjs_core__rspack_import_1.NestFactory.create(_gateway_module__rspack_import_3.GatewayModule);
    app.useWebSocketAdapter(new _nestjs_platform_ws__rspack_import_2.WsAdapter(app, {
        maxPayload: 4096
    }));
    app.enableCors({
        origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5180'
    });
    app.enableShutdownHooks();
    await app.listen(process.env.GATEWAY_PORT ?? process.env.PORT ?? 3001);
}
void bootstrap();

})();

module.exports = __webpack_exports__;
})()
;
//# sourceMappingURL=main.js.map