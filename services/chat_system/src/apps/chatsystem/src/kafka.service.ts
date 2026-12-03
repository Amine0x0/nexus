import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Kafka, logLevel, Partitioners } from 'kafkajs';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly kafka = new Kafka({
    clientId: 'chatsystem-api',
    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    logLevel: logLevel.NOTHING,
  });
  private readonly producer = this.kafka.producer({
    createPartitioner: Partitioners.DefaultPartitioner,
  });
  private connected = false;
  private connecting?: Promise<void>;

  async onModuleInit() {
      for (let i = 1; i <= 5; i++) {
          try {
              await this.ensureConnected();
              return;
          } catch {
              if (i < 5) await sleep(2000);
          }
      }
  }
  async publish(topic: string, key: string, value: unknown) {
    try {
      await this.ensureConnected();
      await this.producer.send({
        topic,
        messages: [{ key, value: JSON.stringify(value) }],
      });
      return true;
    } catch {
      return false;
    }
  }

  private async ensureConnected() {
    if (this.connected) return;
    if (!this.connecting) {
      this.connecting = this.producer.connect().then(() => {
        this.connected = true;
      }).finally(() => {
        this.connecting = undefined;
      });
    }
    await this.connecting;
  }

  async onModuleDestroy() {
    if (this.connected) await this.producer.disconnect().catch(() => undefined);
  }
}
