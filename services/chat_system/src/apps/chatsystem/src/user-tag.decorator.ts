// import { createParamDecorator, ExecutionContext, Logger} from '@nestjs/common';

// export const UserTag = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
//   const logger = new Logger();
//   const request = ctx.switchToHttp().getRequest();
//   const raw = request.headers['x-user-tag'];
//   logger.log(`this is the request sender ${raw}`);
//   return Array.isArray(raw) ? raw[0] : raw ?? '';
// });


import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';  
  
export const UserTag = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {  
  const request = ctx.switchToHttp().getRequest();  
  const raw = request.headers['x-user-tag'];  
  const tag = (Array.isArray(raw) ? raw[0] : raw)?.trim();  
  if (!tag) {  
    throw new UnauthorizedException('x-user-tag header is required');  
  }  
  return tag;  
});  