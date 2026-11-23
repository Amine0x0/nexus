import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from "@nestjs/common";
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const PrismaClientBase = PrismaClient as unknown as {
  new (options?: any): Omit<PrismaClient, "$extends">;
};

@Injectable()
export class PrismaService
  extends PrismaClientBase
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private isConnect = false

  constructor() {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error("DATABASE_URL is required to initialize Prisma");
    }

    const adapter = new PrismaPg(
      { connectionString,
        max: 5,
        connectionTimeoutMillis: 3_000,
        query_timeout: 5_000,
      },
      { schema: "schedule" },
    );

    super({ adapter });
  }

  async onModuleInit() {
    try{
      await this.$connect();
      this.isConnect = true;
    }catch(error)
    {
      this.logger.log("could not connect to Database");
    }
  }

  async onModuleDestroy() {
    if(this.isConnect){
      try{
        await this.$disconnect();
      }catch{

      }
    }
  }
}
