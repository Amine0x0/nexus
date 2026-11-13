import { Global, Module } from '@nestjs/common';
import { MailService } from './mail.service.js';

// making it Global so i can add GFPR module 
 
@Global()
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
