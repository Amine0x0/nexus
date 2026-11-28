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

    @IsOptional() @IsString() @IsIn(['TEXT'])
    type?: string;

    @IsOptional() @IsInt() @Min(2) @Max(100000)
    capacity?: number;
}

export class UpdateUserDto {
    @IsOptional() @IsString() @MaxLength(32)
    name?: string;

    @IsOptional() @IsString() @MaxLength(64)
    roleTitle?: string;

    @IsOptional() @IsString() @MaxLength(128)
    currentActivity?: string;

    @IsOptional() @IsString() @MaxLength(512)
    avatarUrl?: string;
}

export class PresenceDto {
    @IsString() @IsIn(['online', 'idle', 'dnd'])
    status: string;
}

export class CreateMessageDto {
    @IsOptional() @IsString() @MaxLength(4000) @Matches(/^[^\u0000]*$/, { message: 'content cannot contain NUL characters' })
    content?: string;

    @IsOptional() @IsString() @Matches(/^[1-9]\d{0,18}$/, { message: 'replyToId must be a numeric id' })
    replyToId?: string;
}

export class EditMessageDto {
    @IsString() @IsNotEmpty() @MaxLength(4000) @Matches(/^[^\u0000]*$/, { message: 'content cannot contain NUL characters' })
    content: string;
}

export class ReactionDto {
    @IsString() @IsNotEmpty() @MaxLength(16)
    emoji: string;
}

export class SendDmDto {
    @IsString() @IsNotEmpty() @MaxLength(4000) @Matches(/^[^\u0000]*$/, { message: 'content cannot contain NUL characters' })
    content: string;
}

export class FriendRequestDto {
    @IsString() @Matches(/^\d{1,19}$/, { message: 'userId must be a numeric id' })
    userId: string;
}

export class MessagesQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
    limit?: number;

    @IsOptional() @IsString() @Matches(/^\d{1,19}$/, { message: 'before must be a numeric id' })
    before?: string;
}