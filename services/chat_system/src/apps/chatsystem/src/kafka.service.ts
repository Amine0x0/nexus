import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Kafka, logLevel, Partitioners } from 'kafkajs';

/**
 * Stateless API tier only ever PRODUCES (spec: REST writes -> Kafka ->
 * Gateways consume and fan out). If Kafka is down the app keeps serving
 * HTTP and degrades to no real-time pushes.
 */


const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));  

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(KafkaService.name);
  private readonly kafka = new Kafka({
    clientId: 'chatsystem-api',
    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    logLevel: logLevel.WARN,
  });
  private readonly producer = this.kafka.producer({
    createPartitioner: Partitioners.DefaultPartitioner,
  });
  private connected = false;
  private connecting?: Promise<void>;

  
  async onModuleInit() {  
      for (let i = 1; ; i++) {  
          try {  
              await this.ensureConnected();  
              this.log.log('producer connected');  
              return;  
          } catch (e) {  
              if (i >= 20) throw e;   // crash -> docker restart  
              this.log.warn(`Kafka connect retry ${i}/20: ${(e as Error).message}`);  
              await sleep(2000);  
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
    } catch (e) {
      this.log.warn(`publish ${topic} failed: ${(e as Error).message}`);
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
