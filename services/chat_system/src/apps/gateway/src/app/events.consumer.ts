import { Injectable } from '@nestjs/common';
import { TOPICS } from './config';
import { KafkaService } from './kafka.service';
import { dispatch, Evt, ID_RE } from './protocol';
import { RegistryService } from './registry.service';
import { SessionLoader } from './session-loader.service';

@Injectable()
export class EventsConsumer {
  constructor(
    kafka: KafkaService,
    private readonly registry: RegistryService,
    private readonly loader: SessionLoader,
  ) {
    kafka.on(TOPICS.messages, (v) => this.onMessage(v));
    kafka.on(TOPICS.presence, (v) => this.onPresence(v));
    kafka.on(TOPICS.membership, (v) => this.onMembership(v));
  }

  private readonly membershipQueues = new Map<String, Promise<void>>();

  private onMessage(v: any) {
    const channelId = String(v?.channel_id ?? '');
    const messageId = String(v?.message_id ?? '');
    if (!channelId || !messageId) return;
    const eventType = v.type === 'MESSAGE_UPDATE' || v.type === 'MESSAGE_EDIT' ? Evt.MESSAGE_UPDATE : v.type === 'MESSAGE_DELETE' ? Evt.MESSAGE_DELETE : Evt.MESSAGE_CREATE;
    const out = dispatch(eventType, v.type === 'MESSAGE_DELETE' ? {
      ...v,
      channel_id: channelId,
      message_id: messageId,
      author_id: v.author_id != null ? String(v.author_id) : undefined,
    } : v.message ?? {
      ...v,
      channel_id: channelId,
      message_id: messageId,
    });
    if (eventType === Evt.MESSAGE_CREATE && ID_RE.test(messageId)) this.registry.remember(channelId, messageId, out);
    this.registry.toChannel(channelId, out);
  }

  private onMembership(v: any) {
    const userId = String(v?.user_id ?? '');
    if (!userId)
      return;

    const run = (this.membershipQueues.get(userId) ?? Promise.resolve())
      .then(() => this.applyMembership(userId))
      .catch((e) => console.error(`membership refresh failed for user ${userId}:`, e));
      this.membershipQueues.set(userId, run);
      void run.finally(() => {
        if (this.membershipQueues.get(userId) === run) this.membershipQueues.delete(userId);
      });
    // const state = await this.loader.loadByUserId(BigInt(userId));
    // if (state) this.registry.refresh(userId, state);
    // this.registry.toUser(userId, dispatch(Evt.MEMBERSHIP_UPDATE, {}));
  }
    private async applyMembership(userId: string) {
    const state = await this.loader.loadByUserId(BigInt(userId));
    if (state)
      this.registry.refresh(userId, state);
    else
        this.registry.removeUser(userId);
    this.registry.toUser(userId, dispatch(Evt.MEMBERSHIP_UPDATE, {}));
  }
  private onPresence(v: any) {
    const userId = String(v?.user_id ?? '');
    if (!userId) return;
    this.registry.toPresenceRecipients(
      userId,
      dispatch(Evt.PRESENCE_UPDATE, {
        user_id: userId,
        status: v.status,
        timestamp: v.timestamp,
      }),
    );
  }
}