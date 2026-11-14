import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GATEWAY_URL, GatewayClient, socketUrl } from '../../src/realtime/gatewayClient.ts';

const TAG = 'a'.repeat(64);

// A stand-in for the browser WebSocket: records what the client sends, lets the test play the server.
class FakeSocket {
    static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
    static all: FakeSocket[] = [];
    readyState = FakeSocket.CONNECTING;
    sent: any[] = [];
    onopen: (() => void) | null = null;
    onmessage: ((e: { data: string }) => void) | null = null;
    onclose: ((e: { code: number }) => void) | null = null;
    constructor(public url: string) { FakeSocket.all.push(this); }
    send(data: string) { this.sent.push(JSON.parse(data)); }
    close() { this.readyState = FakeSocket.CLOSED; }
    // server side
    accept() { this.readyState = FakeSocket.OPEN; this.onopen?.(); }
    push(frame: unknown) { this.onmessage?.({ data: JSON.stringify(frame) }); }
    drop(code: number) { this.readyState = FakeSocket.CLOSED; this.onclose?.({ code }); }
}

const last = () => FakeSocket.all[FakeSocket.all.length - 1];
const HELLO = { op: 10, d: { heartbeat_interval: 1000 } };
const READY = { op: 0, t: 'READY', d: { session_id: 's1', user: { id: '1', username: 'sara' }, guild_ids: [], channel_ids: [], friends_online: [] } };

let client: GatewayClient;
let statuses: string[];

// play the server on a socket: accept, HELLO, and READY unless told not to
const serve = (socket: FakeSocket, ready = true) => {
    socket.accept();
    socket.push(HELLO);
    if (ready) socket.push(READY);
    return socket;
};
const start = (ready = true) => { client.connect(TAG); return serve(last(), ready); };

// runs the clock to the next timer (the retry) and answers how long that was
const waitForRetry = () => {
    const from = Date.now();
    vi.advanceTimersToNextTimer();
    return Date.now() - from;
};

beforeEach(() => {
    vi.useFakeTimers();
    FakeSocket.all = [];
    vi.stubGlobal('WebSocket', FakeSocket);
    client = new GatewayClient();
    statuses = [];
    client.onStatus(s => statuses.push(s));
});
afterEach(() => { client.disconnect(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('GatewayClient speaks §11 of BACKEND-CONTRACT.md', () => {
    it('connect(tag) opens GATEWAY_URL directly and reports "connecting"', () => {
        client.connect(TAG);
        expect(FakeSocket.all).toHaveLength(1);
        expect(last().url).toBe(GATEWAY_URL);
        expect(statuses).toEqual(['connecting']);
    });

    it('on HELLO it sends IDENTIFY { op: 2, d: { user_tag_id } } and nothing else (no last_message_id)', () => {
        const socket = start(false);
        expect(socket.sent).toEqual([{ op: 2, d: { user_tag_id: TAG } }]);
    });

    it('sends a heartbeat { op: 1 } every heartbeat_interval', () => {
        const socket = start();
        vi.advanceTimersByTime(1000);
        vi.advanceTimersByTime(1000);
        expect(socket.sent.filter(f => f.op === 1)).toEqual([{ op: 1 }, { op: 1 }]);
    });

    it('on READY it reports "ready" and calls the READY handlers with d', () => {
        const onReady = vi.fn();
        client.on('READY', onReady);
        start();
        expect(statuses).toEqual(['connecting', 'ready']);
        expect(onReady).toHaveBeenCalledWith(READY.d);
    });

    it('dispatches op 0 events to the handlers of their t, and an unsubscribed handler hears nothing', () => {
        const onDelete = vi.fn();
        const onUpdate = vi.fn();
        client.on('MESSAGE_DELETE', onDelete);
        const off = client.on('MESSAGE_UPDATE', onUpdate);
        off();
        const socket = start();
        socket.push({ op: 0, t: 'MESSAGE_DELETE', d: { message_id: '5', channel_id: '9' } });
        socket.push({ op: 0, t: 'MESSAGE_UPDATE', d: { id: '5' } });
        expect(onDelete).toHaveBeenCalledWith({ message_id: '5', channel_id: '9' });
        expect(onUpdate).not.toHaveBeenCalled();
    });

    it('after each MESSAGE_CREATE it sends the read ack { op: 11, d: { channel_id, last_message_id } }', () => {
        const onCreate = vi.fn();
        client.on('MESSAGE_CREATE', onCreate);
        const socket = start();
        socket.push({ op: 0, t: 'MESSAGE_CREATE', d: { id: '120', channelId: '7', message: 'hi' } });
        expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ id: '120' }));
        expect(socket.sent).toContainEqual({ op: 11, d: { channel_id: '7', last_message_id: '120' } });
    });

    it('sendPresence → op 3, sendTyping → op 8, acknowledge → op 11', () => {
        const socket = start();
        client.sendPresence('dnd');
        client.sendTyping('9');
        client.acknowledge('9', '120');
        expect(socket.sent.slice(1)).toEqual([
            { op: 3, d: { status: 'dnd' } },
            { op: 8, d: { channel_id: '9' } },
            { op: 11, d: { channel_id: '9', last_message_id: '120' } },
        ]);
    });

    it('close code 4004 → "unauthorized" and it never retries', () => {
        start(false).drop(4004);
        vi.advanceTimersByTime(60000);
        expect(statuses.at(-1)).toBe('unauthorized');
        expect(FakeSocket.all).toHaveLength(1);
    });

    it('any other close → "reconnecting", retries, and reports "ready" again on the next READY', () => {
        start().drop(1006);
        expect(statuses.at(-1)).toBe('reconnecting');
        vi.advanceTimersByTime(1000);
        expect(FakeSocket.all).toHaveLength(2);
        serve(last());
        expect(last().sent[0]).toEqual({ op: 2, d: { user_tag_id: TAG } });
        expect(statuses.at(-1)).toBe('ready');
    });

    it('the retry delay grows and never goes past 15 s', () => {
        start(false);
        const delays: number[] = [];
        for (let i = 0; i < 7; i++) {
            last().drop(1006);
            delays.push(waitForRetry());
            expect(FakeSocket.all).toHaveLength(i + 2);   // the retry opened a new socket
        }
        for (let i = 1; i < delays.length; i++) expect(delays[i]).toBeGreaterThanOrEqual(delays[i - 1]);
        expect(delays.at(-1)).toBeLessThanOrEqual(15000);
        expect(delays.at(-1)).toBeGreaterThan(delays[0]);
    });

    it('disconnect() → "closed" and no reconnect', () => {
        start();
        client.disconnect();
        vi.advanceTimersByTime(60000);
        expect(statuses.at(-1)).toBe('closed');
        expect(FakeSocket.all).toHaveLength(1);
    });
});

describe('socketUrl: the gateway address behind nginx', () => {
    it('keeps a full ws:// address as it is', () => {
        expect(socketUrl('ws://localhost:3001/gateway')).toBe('ws://localhost:3001/gateway');
    });
    it('turns "/gateway" into ws(s)://<page host>/gateway', () => {
        expect(socketUrl('/gateway')).toBe(`${location.origin.replace(/^http/, 'ws')}/gateway`);
    });
});
