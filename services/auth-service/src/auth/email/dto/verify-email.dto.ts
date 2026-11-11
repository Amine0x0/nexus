import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

//  Body of POST /api/auth/email/verify.
//
//  The token arrives here in the JSON body (not a query string) on purpose:
//  the frontend reads it from the URL FRAGMENT (#token=...) and POSTs it, so the
//  secret never lands in nginx access logs or a Referer header. The endpoint is a
//  POST (not a GET) because mail scanners pre-fetch links and would otherwise
//  burn the token before the human clicks.

export class VerifyEmailDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  @MaxLength(256)
  token: string;
}
