import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { SocialService } from './social.service';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ChatService } from './chat.service';
import { UserTag } from './user-tag.decorator';
import {
  CodeParam,
  CreateCollectiveDto,
  CreateMessageDto,
  CreateRoomDto,
  EditMessageDto,
  FriendRequestDto,
  IdParam,
  MemberParams,
  MessagesQueryDto,
  PartnerParam,
  PresenceDto,
  ReactionDto,
  UpdateCollectiveDto,
  UpdateUserDto,
  UserIdParam,
} from './dto/collectives.dto';

@Controller('api')
export class AppController {
  constructor(private readonly chat: ChatService, private readonly social: SocialService) {}

  @Get('me')
  me(@UserTag() tag: string) { return this.chat.getMe(tag); }

  // ---- users ----
  @Get('users')
  users(@UserTag() tag: string) {
    return this.chat.getUsers(tag);
  }

  @Get('users/:id')
  user(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.getUser(p.id, tag);
  }

  @Patch('users/:id')
  updateUser(@Param() p: IdParam, @UserTag() tag: string, @Body() body: UpdateUserDto) {
    return this.chat.updateUser(p.id, tag, body);
  }

  // ---- presence ----
  @Patch('users/me/presence')
  presence(@UserTag() tag: string, @Body() body: PresenceDto) {
    return this.chat.setPresence(tag, body.status);
  }

  // ---- guilds / collectives ----
  @Get('collectives')
  collectives(@UserTag() tag: string) {
    return this.chat.getCollectives(tag);
  }

  @Post('collectives')
  createCollective(@UserTag() tag: string, @Body() body: CreateCollectiveDto) {
    return this.chat.createCollective(tag, body.name);
  }

  @Delete('collectives/:id')
  deleteCollective(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.deleteCollective(p.id, tag);
  }

  @Post('collectives/:id/leave')
  leaveCollective(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.leaveCollective(p.id, tag);
  }

  @Get('collectives/:id/rooms')
  rooms(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.getCollectiveRooms(p.id, tag);
  }

  @Post('collectives/:id/rooms')
  createRoom(@Param() p: IdParam, @UserTag() tag: string, @Body() body: CreateRoomDto) {
    return this.chat.createCollectiveRoom(p.id, tag, body);
  }

  @Delete('rooms/:id')
  deleteRoom(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.deleteRoom(p.id, tag);
  }

  @Post('collectives/:id/invites')
  invite(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.createInvite(p.id, tag);
  }

  @Post('invites/:code/join')
  joinInvite(@Param() p: CodeParam, @UserTag() tag: string) {
    return this.chat.joinByInvite(p.code, tag);
  }

  // ---- channels / rooms ----
  @Get('rooms/:id/members')
  members(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.getRoomMembers(p.id, tag);
  }

  @Get('rooms/:id/messages')
  messages(
    @Param() p: IdParam,
    @UserTag() tag: string,
    @Query() q: MessagesQueryDto,
  ) {
    return this.chat.getRoomMessages(p.id, tag, q.limit ?? 50, q.before);
  }

  @Get('channels/:id/messages')
  channelMessages(
    @Param() p: IdParam,
    @UserTag() tag: string,
    @Query() q: MessagesQueryDto,
  ) {
    return this.chat.getRoomMessages(p.id, tag, q.limit ?? 50, q.before);
  }

  @Post('rooms/:id/messages')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'files', maxCount: 5 }], {  
    limits: { fileSize: 10 * 1024 * 1024, files: 5 },  
  }))  
  sendMessage(
    @Param() p: IdParam,
    @UserTag() tag: string,
    @Body() body: CreateMessageDto,
    @UploadedFiles() files: { files?: Express.Multer.File[] },
  ) {
    return this.chat.createRoomMessage(p.id, tag, body.content ?? '', body.replyToId, files?.files ?? []);
  }

  @Patch('messages/:id')
  editMessage(@Param() p: IdParam, @UserTag() tag: string, @Body() body: EditMessageDto) {
    return this.chat.editMessage(p.id, tag, body.content);
  }

  @Delete('messages/:id')
  deleteMessage(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.deleteMessage(p.id, tag);
  }

  @Post('messages/:id/reactions')
  reaction(@Param() p: IdParam, @UserTag() tag: string, @Body() body: ReactionDto) {
    return this.chat.toggleReaction(p.id, tag, body.emoji);
  }

  @Get('files/:id')
  async file(@Param() p: IdParam, @UserTag() tag: string, @Res() response: Response) {
    const result = await this.chat.getFile(p.id, tag);

    const safe = (result.name ?? 'file').replace(/[\r\n"]/g, '_');  
    const ascii = safe.replace(/[^\x20-\x7E]/g, '_'); 
    response.setHeader('Content-Type', result.type);
    response.setHeader('Content-Disposition', `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(safe)}`);  
    return response.sendFile(result.path, (err) => {
      if (err && !response.headersSent) {
        response.status(404).json({ message: 'file not found on disk' });
      }
    });
  }

  // ---- voice ----
  @Post('channels/:id/join-voice')
  joinVoice(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.joinVoice(p.id, tag);
  }

  @Post('channels/:id/leave-voice')
  leaveVoice(@Param() p: IdParam, @UserTag() tag: string) {
    return this.chat.leaveVoice(p.id, tag);
  }

  // ---- DMs ----
  @Get('dms')
  dms(@UserTag() tag: string) {
    return this.chat.getDirectMessages(tag);
  }

  @Get('dms/:partnerId')
  dmHistory(@UserTag() tag: string, @Param() p: PartnerParam) {
    return this.chat.getDirectMessageHistory(tag, p.partnerId);
  }

  @Patch('dms/:partnerId/read')
  readDm(@UserTag() tag: string, @Param() p: PartnerParam) {
    return this.chat.markDmRead(tag, p.partnerId);
  }

  @Delete('dms/:partnerId')
  deleteDm(@UserTag() tag: string, @Param() p: PartnerParam) {
    return this.chat.deleteDm(tag, p.partnerId);
  }

  // ---- friend requests ----
  @Get('friends/requests')
  friendRequests(@UserTag() tag: string) {
    return this.social.getFriendRequests(tag);
  }

  @Post('friends/requests')
  sendFriendRequest(@UserTag() tag: string, @Body() body: FriendRequestDto) {
    return this.social.sendFriendRequest(tag, body.userId);
  }

  @Delete('friends/requests/:id')
  cancelFriendRequest(@Param() p: IdParam, @UserTag() tag: string) {
    return this.social.cancelFriendRequest(tag, p.id);
  }

  @Post('friends/requests/:id/accept')
  acceptFriendRequest(@Param() p: IdParam, @UserTag() tag: string) {
    return this.social.acceptFriendRequest(tag, p.id);
  }

  @Post('friends/requests/:id/decline')
  declineFriendRequest(@Param() p: IdParam, @UserTag() tag: string) {
    return this.social.declineFriendRequest(tag, p.id);
  }

  // ---- friends ----
  @Delete('friends/:userId')
  removeFriend(@Param() p: UserIdParam, @UserTag() tag: string) {
    return this.social.removeFriend(tag, p.userId);
  }

  // ---- blocks ----
  @Get('blocks')
  blocked(@UserTag() tag: string) {
    return this.social.getBlocked(tag);
  }

  @Put('blocks/:userId')
  block(@Param() p: UserIdParam, @UserTag() tag: string) {
    return this.social.blockUser(tag, p.userId);
  }

  @Delete('blocks/:userId')
  unblock(@Param() p: UserIdParam, @UserTag() tag: string) {
    return this.social.unblockUser(tag, p.userId);
  }

  // ---- collective: update + member management ----
  @Patch('collectives/:id')
  updateCollective(@Param() p: IdParam, @UserTag() tag: string, @Body() body: UpdateCollectiveDto) {
    return this.social.updateCollective(tag, p.id, body.name);
  }

  @Delete('collectives/:id/members/:userId')
  removeMember(@Param() p: MemberParams, @UserTag() tag: string) {
    return this.social.removeCollectiveMember(tag, p.id, p.userId);
  }

  @Delete('collectives/:id/bans/:userId')
  unbanMember(@Param() p: MemberParams, @UserTag() tag: string) {
    return this.social.unbanCollectiveMember(tag, p.id, p.userId);
  }

  @Get('collectives/:id/bans')
  getBans(@Param() p: IdParam, @UserTag() tag: string) {
    return this.social.getCollectiveBans(tag, p.id);
  }

  @Put('collectives/:id/mutes/:userId')
  muteMember(@Param() p: MemberParams, @UserTag() tag: string) {
    return this.social.setCollectiveMute(tag, p.id, p.userId, true);
  }

  @Delete('collectives/:id/mutes/:userId')
  unmuteMember(@Param() p: MemberParams, @UserTag() tag: string) {
    return this.social.setCollectiveMute(tag, p.id, p.userId, false);
  }
}