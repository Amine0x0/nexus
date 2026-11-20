import {  
    IsString,  
    IsNotEmpty,  
    MaxLength,  
    Length,  
    IsOptional,  
    IsInt,  
    Min,  
    Max,  
    Matches,  
    IsIn,  
} from 'class-validator';  
import { Type } from 'class-transformer';  

// ---------- params ----------  
export class IdParam {  
    @IsString() @Matches(/^\d{1,19}$/, { message: 'id must be a numeric id' })  
    id: string;  
}  

export class PartnerParam {  
    @IsString() @Matches(/^\d{1,19}$/, { message: 'partnerId must be a numeric id' })  
    partnerId: string;  
}  

export class UserIdParam {  
    @IsString() @Matches(/^\d{1,19}$/, { message: 'userId must be a numeric id' })  
    userId: string;  
}  

export class MemberParams {  
    @IsString() @Matches(/^\d{1,19}$/, { message: 'id must be a numeric id' })  
    id: string;  

    @IsString() @Matches(/^\d{1,19}$/, { message: 'userId must be a numeric id' })  
    userId: string;  
}  

export class CodeParam {  
    @IsString() @Length(4, 64, { message: 'invalid invite code' })  
    code: string;  
}  

// ---------- collectives ----------  
export class CreateCollectiveDto {  
    @IsString() @IsNotEmpty() @MaxLength(50)  
    name: string;  
}  

export class UpdateCollectiveDto {  
    @IsString() @IsNotEmpty() @MaxLength(50)  
    name: string;  
}  

export class CreateRoomDto {  
    @IsString() @IsNotEmpty() @MaxLength(32)  
    name: string;  

    @IsOptional() @IsString() @MaxLength(120)  
    topic?: string;  

    @IsOptional() @IsString() @MaxLength(32)  
    icon?: string;  

    @IsOptional() @IsString() @IsIn(['TEXT', 'VOICE'])  
    type?: string;  

    @IsOptional() @IsInt() @Min(2) @Max(100000)  
    capacity?: number;  
}  

// ---------- users ----------  
export class UpdateUserDto {           // PATCH /users/:id → updateUser(id, tag, data)  
    @IsOptional() @IsString() @MaxLength(32)  
    name?: string;                     // service maps it to `username`  

    @IsOptional() @IsString() @MaxLength(64)  
    roleTitle?: string;  

    @IsOptional() @IsString() @MaxLength(128)  
    currentActivity?: string;  

    @IsOptional() @IsString() @MaxLength(512)  
    avatarUrl?: string;  
}  

export class PresenceDto {             // PATCH /users/me/presence → setPresence  
    @IsString() @IsIn(['online', 'idle', 'dnd'])  
    status: string;  
}  

// ---------- messages ----------  
export class CreateMessageDto {        // POST /rooms/:id/messages → postMessage  
    @IsOptional() @IsString() @MaxLength(4000) @Matches(/^[^\u0000]*$/, { message: 'content cannot contain NUL characters' })  
    content?: string;  
                    // optional: a message can be files-only  

    @IsOptional() @IsString() @Matches(/^[1-9]\d{0,18}$/, { message: 'replyToId must be a numeric id' })  
    replyToId?: string;  
}  

export class EditMessageDto {          // PATCH /messages/:id → editMessage  
    @IsString() @IsNotEmpty() @MaxLength(4000) @Matches(/^[^\u0000]*$/, { message: 'content cannot contain NUL characters' })  
    content: string;    
}  

export class ReactionDto {             // POST /messages/:id/reactions → toggleReaction  
    @IsString() @IsNotEmpty() @MaxLength(16)  
    emoji: string;  
}  

export class SendDmDto {               // POST /dms/:partnerId/messages → sendDirectMessage  
    @IsString() @IsNotEmpty() @MaxLength(4000) @Matches(/^[^\u0000]*$/, { message: 'content cannot contain NUL characters' })  
    content: string;  
}  

// ---------- friends ----------  
export class FriendRequestDto {        // POST /friends/requests → sendFriendRequest(tag, userId)  
    @IsString() @Matches(/^\d{1,19}$/, { message: 'userId must be a numeric id' })  
    userId: string;  
}  

// ---------- query ----------  
export class MessagesQueryDto {        // GET /rooms/:id/messages?limit=&before=  
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)  
    limit?: number;  

    @IsOptional() @IsString() @Matches(/^\d{1,19}$/, { message: 'before must be a numeric id' })  
    before?: string;  
}  