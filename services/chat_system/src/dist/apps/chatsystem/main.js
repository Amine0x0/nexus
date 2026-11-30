(() => {
"use strict";
var __webpack_modules__ = ({
5(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  AppController: () => (AppController)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _social_service__rspack_import_1 = __webpack_require__(6);
/* import */ var _nestjs_platform_express__rspack_import_2 = __webpack_require__(23);
/* import */ var _nestjs_platform_express__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(_nestjs_platform_express__rspack_import_2);
/* import */ var _chat_service__rspack_import_3 = __webpack_require__(19);
/* import */ var _user_tag_decorator__rspack_import_4 = __webpack_require__(24);
/* import */ var _dto_collectives_dto__rspack_import_5 = __webpack_require__(25);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}






class AppController {
    me(tag) {
        return this.chat.getMe(tag);
    }
    users(tag) {
        return this.chat.getUsers(tag);
    }
    user(p, tag) {
        return this.chat.getUser(p.id, tag);
    }
    updateUser(p, tag, body) {
        return this.chat.updateUser(p.id, tag, body);
    }
    presence(tag, body) {
        return this.chat.setPresence(tag, body.status);
    }
    collectives(tag) {
        return this.chat.getCollectives(tag);
    }
    createCollective(tag, body) {
        return this.chat.createCollective(tag, body.name);
    }
    deleteCollective(p, tag) {
        return this.chat.deleteCollective(p.id, tag);
    }
    leaveCollective(p, tag) {
        return this.chat.leaveCollective(p.id, tag);
    }
    rooms(p, tag) {
        return this.chat.getCollectiveRooms(p.id, tag);
    }
    createRoom(p, tag, body) {
        return this.chat.createCollectiveRoom(p.id, tag, body);
    }
    deleteRoom(p, tag) {
        return this.chat.deleteRoom(p.id, tag);
    }
    invite(p, tag) {
        return this.chat.createInvite(p.id, tag);
    }
    joinInvite(p, tag) {
        return this.chat.joinByInvite(p.code, tag);
    }
    members(p, tag) {
        return this.chat.getRoomMembers(p.id, tag);
    }
    messages(p, tag, q) {
        return this.chat.getRoomMessages(p.id, tag, q.limit ?? 50, q.before);
    }
    channelMessages(p, tag, q) {
        return this.chat.getRoomMessages(p.id, tag, q.limit ?? 50, q.before);
    }
    sendMessage(p, tag, body, files) {
        return this.chat.createRoomMessage(p.id, tag, body.content ?? '', body.replyToId, files?.files ?? []);
    }
    editMessage(p, tag, body) {
        return this.chat.editMessage(p.id, tag, body.content);
    }
    deleteMessage(p, tag) {
        return this.chat.deleteMessage(p.id, tag);
    }
    reaction(p, tag, body) {
        return this.chat.toggleReaction(p.id, tag, body.emoji);
    }
    async file(p, tag, response) {
        const result = await this.chat.getFile(p.id, tag);
        const safe = (result.name ?? 'file').replace(/[\r\n"]/g, '_');
        const ascii = safe.replace(/[^\x20-\x7E]/g, '_');
        response.setHeader('Content-Type', result.type);
        response.setHeader('Content-Disposition', `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(safe)}`);
        return response.sendFile(result.path, (err)=>{
            if (err && !response.headersSent) {
                response.status(404).json({
                    message: 'file not found on disk'
                });
            }
        });
    }
    dms(tag) {
        return this.chat.getDirectMessages(tag);
    }
    dmHistory(tag, p) {
        return this.chat.getDirectMessageHistory(tag, p.partnerId);
    }
    readDm(tag, p) {
        return this.chat.markDmRead(tag, p.partnerId);
    }
    deleteDm(tag, p) {
        return this.chat.deleteDm(tag, p.partnerId);
    }
    friendRequests(tag) {
        return this.social.getFriendRequests(tag);
    }
    sendFriendRequest(tag, body) {
        return this.social.sendFriendRequest(tag, body.userId);
    }
    cancelFriendRequest(p, tag) {
        return this.social.cancelFriendRequest(tag, p.id);
    }
    acceptFriendRequest(p, tag) {
        return this.social.acceptFriendRequest(tag, p.id);
    }
    declineFriendRequest(p, tag) {
        return this.social.declineFriendRequest(tag, p.id);
    }
    removeFriend(p, tag) {
        return this.social.removeFriend(tag, p.userId);
    }
    blocked(tag) {
        return this.social.getBlocked(tag);
    }
    block(p, tag) {
        return this.social.blockUser(tag, p.userId);
    }
    unblock(p, tag) {
        return this.social.unblockUser(tag, p.userId);
    }
    updateCollective(p, tag, body) {
        return this.social.updateCollective(tag, p.id, body.name);
    }
    removeMember(p, tag) {
        return this.social.removeCollectiveMember(tag, p.id, p.userId);
    }
    unbanMember(p, tag) {
        return this.social.unbanCollectiveMember(tag, p.id, p.userId);
    }
    getBans(p, tag) {
        return this.social.getCollectiveBans(tag, p.id);
    }
    muteMember(p, tag) {
        return this.social.setCollectiveMute(tag, p.id, p.userId, true);
    }
    unmuteMember(p, tag) {
        return this.social.setCollectiveMute(tag, p.id, p.userId, false);
    }
    constructor(chat, social){
        _define_property(this, "chat", void 0);
        _define_property(this, "social", void 0);
        this.chat = chat;
        this.social = social;
    }
}
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('me'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "me", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('users'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "users", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('users/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "user", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('users/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof _dto_collectives_dto__rspack_import_5.UpdateUserDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.UpdateUserDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "updateUser", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('users/me/presence'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _dto_collectives_dto__rspack_import_5.PresenceDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.PresenceDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "presence", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('collectives'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "collectives", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('collectives'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _dto_collectives_dto__rspack_import_5.CreateCollectiveDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.CreateCollectiveDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "createCollective", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('collectives/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "deleteCollective", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('collectives/:id/leave'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "leaveCollective", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('collectives/:id/rooms'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "rooms", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('collectives/:id/rooms'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof _dto_collectives_dto__rspack_import_5.CreateRoomDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.CreateRoomDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "createRoom", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('rooms/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "deleteRoom", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('collectives/:id/invites'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "invite", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('invites/:code/join'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.CodeParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.CodeParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "joinInvite", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('rooms/:id/members'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "members", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('rooms/:id/messages'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Query)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof _dto_collectives_dto__rspack_import_5.MessagesQueryDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.MessagesQueryDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "messages", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('channels/:id/messages'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Query)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof _dto_collectives_dto__rspack_import_5.MessagesQueryDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.MessagesQueryDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "channelMessages", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('rooms/:id/messages'),
    (0,_nestjs_common__rspack_import_0.UseInterceptors)((0,_nestjs_platform_express__rspack_import_2.FileFieldsInterceptor)([
        {
            name: 'files',
            maxCount: 5
        }
    ], {
        limits: {
            fileSize: 100 * 1024 * 1024,
            files: 5
        }
    })),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_param(3, (0,_nestjs_common__rspack_import_0.UploadedFiles)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof _dto_collectives_dto__rspack_import_5.CreateMessageDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.CreateMessageDto,
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "sendMessage", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('messages/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof _dto_collectives_dto__rspack_import_5.EditMessageDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.EditMessageDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "editMessage", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('messages/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "deleteMessage", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('messages/:id/reactions'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof _dto_collectives_dto__rspack_import_5.ReactionDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.ReactionDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "reaction", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('files/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Res)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof Response === "undefined" ? Object : Response
    ]),
    _ts_metadata("design:returntype", Promise)
], AppController.prototype, "file", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('dms'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "dms", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('dms/:partnerId'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _dto_collectives_dto__rspack_import_5.PartnerParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.PartnerParam
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "dmHistory", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('dms/:partnerId/read'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _dto_collectives_dto__rspack_import_5.PartnerParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.PartnerParam
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "readDm", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('dms/:partnerId'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _dto_collectives_dto__rspack_import_5.PartnerParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.PartnerParam
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "deleteDm", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('friends/requests'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "friendRequests", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('friends/requests'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _dto_collectives_dto__rspack_import_5.FriendRequestDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.FriendRequestDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "sendFriendRequest", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('friends/requests/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "cancelFriendRequest", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('friends/requests/:id/accept'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "acceptFriendRequest", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('friends/requests/:id/decline'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "declineFriendRequest", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('friends/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.UserIdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.UserIdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "removeFriend", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('blocks'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "blocked", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Put)('blocks/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.UserIdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.UserIdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "block", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('blocks/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.UserIdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.UserIdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "unblock", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('collectives/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String,
        typeof _dto_collectives_dto__rspack_import_5.UpdateCollectiveDto === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.UpdateCollectiveDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "updateCollective", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('collectives/:id/members/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.MemberParams === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.MemberParams,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "removeMember", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('collectives/:id/bans/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.MemberParams === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.MemberParams,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "unbanMember", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('collectives/:id/bans'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.IdParam === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.IdParam,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "getBans", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Put)('collectives/:id/mutes/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.MemberParams === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.MemberParams,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "muteMember", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('collectives/:id/mutes/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)()),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dto_collectives_dto__rspack_import_5.MemberParams === "undefined" ? Object : _dto_collectives_dto__rspack_import_5.MemberParams,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "unmuteMember", null);
AppController = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Controller)('api'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _chat_service__rspack_import_3.ChatService === "undefined" ? Object : _chat_service__rspack_import_3.ChatService,
        typeof _social_service__rspack_import_1.SocialService === "undefined" ? Object : _social_service__rspack_import_1.SocialService
    ])
], AppController);


},
4(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  AppModule: () => (AppModule)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _nestjs_core__rspack_import_1 = __webpack_require__(2);
/* import */ var _nestjs_core__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_core__rspack_import_1);
/* import */ var _app_controller__rspack_import_2 = __webpack_require__(5);
/* import */ var _chat_service__rspack_import_3 = __webpack_require__(19);
/* import */ var _kafka_service__rspack_import_4 = __webpack_require__(14);
/* import */ var _prisma_service__rspack_import_5 = __webpack_require__(7);
/* import */ var _auth_check_service__rspack_import_6 = __webpack_require__(16);
/* import */ var _request_logging_interceptor__rspack_import_7 = __webpack_require__(28);
/* import */ var _presence_reader_service__rspack_import_8 = __webpack_require__(17);
/* import */ var _social_service__rspack_import_9 = __webpack_require__(6);
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}










class AppModule {
}
AppModule = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Module)({
        imports: [],
        controllers: [
            _app_controller__rspack_import_2.AppController
        ],
        providers: [
            _chat_service__rspack_import_3.ChatService,
            _kafka_service__rspack_import_4.KafkaService,
            _prisma_service__rspack_import_5.PrismaService,
            _auth_check_service__rspack_import_6.UserCheckService,
            _presence_reader_service__rspack_import_8.PresenceReader,
            _social_service__rspack_import_9.SocialService,
            {
                provide: _nestjs_core__rspack_import_1.APP_INTERCEPTOR,
                useClass: _request_logging_interceptor__rspack_import_7.RequestLoggingInterceptor
            }
        ]
    })
], AppModule);


},
16(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  UserCheckService: () => (UserCheckService),
  parseId: () => (parseId)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _prisma_service__rspack_import_1 = __webpack_require__(7);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}


const MAX_BIGINT = 9223372036854775807n;
function parseId(value, name = 'id') {
    if (!/^\d{1,19}$/.test(value ?? '')) throw new _nestjs_common__rspack_import_0.BadRequestException(`Invalid ${name}`);
    const id = BigInt(value);
    if (id < 1n || id > MAX_BIGINT) throw new _nestjs_common__rspack_import_0.BadRequestException(`Invalid ${name}`);
    return id;
}
class UserCheckService {
    async requireUser(userTagId) {
        if (typeof userTagId !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(userTagId)) throw new _nestjs_common__rspack_import_0.UnauthorizedException();
        const user = await this.prisma.user.findUnique({
            where: {
                userTagId
            },
            select: {
                userId: true,
                username: true
            }
        });
        if (!user) throw new _nestjs_common__rspack_import_0.UnauthorizedException();
        return user;
    }
    constructor(prisma){
        _define_property(this, "prisma", void 0);
        this.prisma = prisma;
    }
}
UserCheckService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prisma_service__rspack_import_1.PrismaService === "undefined" ? Object : _prisma_service__rspack_import_1.PrismaService
    ])
], UserCheckService);


},
19(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  ChatService: () => (ChatService)
});
/* import */ var crypto__rspack_import_0 = __webpack_require__(20);
/* import */ var crypto__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(crypto__rspack_import_0);
/* import */ var _nestjs_common__rspack_import_1 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_1);
/* import */ var node_fs_promises__rspack_import_2 = __webpack_require__(21);
/* import */ var node_fs_promises__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(node_fs_promises__rspack_import_2);
/* import */ var node_path__rspack_import_3 = __webpack_require__(22);
/* import */ var node_path__rspack_import_3_default = /*#__PURE__*/__webpack_require__.n(node_path__rspack_import_3);
/* import */ var _generated_prisma_client__rspack_import_4 = __webpack_require__(9);
/* import */ var _prisma_service__rspack_import_5 = __webpack_require__(7);
/* import */ var _kafka_service__rspack_import_6 = __webpack_require__(14);
/* import */ var _auth_check_service__rspack_import_7 = __webpack_require__(16);
/* import */ var _presence_reader_service__rspack_import_8 = __webpack_require__(17);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}









class chat_service_log {
    log(param) {
        this.logger.log(param);
    }
    constructor(place){
        _define_property(this, "logger", new _nestjs_common__rspack_import_1.Logger());
        this.logger.log(`======== ${place}==================`);
    }
}
const randomCode = ()=>(0,crypto__rspack_import_0.randomBytes)(24).toString('base64url');
function shortAgo(d) {
    const mins = Math.floor((Date.now() - d.getTime()) / 60_000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
}
const TOPICS = {
    messages: 'messages',
    presence: 'presence'
};
const s = (v)=>v == null ? undefined : String(v);
const shapeMessage = (m)=>({
        id: s(m.messageId),
        channelId: s(m.channelId ?? m.dmChannelId),
        senderId: s(m.authorId),
        senderName: m.author?.username ?? 'Unknown',
        avatarUrl: m.author?.avatarUrl ?? null,
        message: m.content,
        createdAt: m.createdAt.toISOString(),
        editedAt: m.editedAt ? m.editedAt.toISOString() : null,
        attachments: (m.files ?? []).map((f)=>({
                id: s(f.fileId),
                name: f.name,
                size: f.size,
                type: f.type,
                url: `/api/files/${s(f.fileId)}`
            })),
        replyTo: m.replyTo ? {
            id: s(m.replyTo.messageId),
            senderName: m.replyTo.author?.username ?? 'Unknown',
            message: m.replyTo.content
        } : null,
        reactions: [
            ...(m.reactions ?? []).reduce((groups, r)=>{
                const key = String(r.emoji);
                const list = groups.get(key) ?? [];
                list.push(s(r.userId));
                groups.set(key, list);
                return groups;
            }, new Map()).entries()
        ].map(([emoji, userIds])=>({
                emoji,
                userIds
            }))
    });
class ChatService {
    async uid(userTagId) {
        return (await this.userCheck.requireUser(userTagId)).userId;
    }
    async getMe(userTagId) {
        const id = await this.uid(userTagId);
        const user = await this.prisma.user.findUniqueOrThrow({
            where: {
                userId: id
            }
        });
        return {
            id: s(user.userId),
            username: user.username,
            avatarUrl: user.avatarUrl,
            roleTitle: user.roleTitle,
            currentActivity: user.currentActivity
        };
    }
    shapeCollective(g) {
        return {
            id: s(g.guildId),
            name: g.name,
            iconUrl: g.iconUrl ?? null,
            ownerId: s(g.ownerId),
            memberCount: g.memberCount,
            maxMembers: 20
        };
    }
    async targetUser(id, name = 'id') {
        const uid = (0,_auth_check_service__rspack_import_7.parseId)(id, name);
        const u = await this.prisma.user.findUnique({
            where: {
                userId: uid
            },
            select: {
                userId: true
            }
        });
        if (!u) throw new _nestjs_common__rspack_import_1.NotFoundException('User not found');
        return uid;
    }
    // ---------- users ----------
    async getUsers(userTagId) {
        const uid = await this.uid(userTagId);
        const users = await this.prisma.user.findMany({
            where: {
                userId: uid
            },
            select: {
                userId: true,
                username: true
            }
        });
        return users.map((u)=>({
                id: s(u.userId),
                name: u.username,
                username: u.username
            }));
    }
    async getUser(id, userTagId) {
        const uid = (0,_auth_check_service__rspack_import_7.parseId)(id, 'id');
        await this.uid(userTagId);
        const user = await this.prisma.user.findUnique({
            where: {
                userId: uid
            }
        });
        if (!user) throw new _nestjs_common__rspack_import_1.NotFoundException('User not found');
        const statuses = await this.presenceReader.statuses([
            uid
        ]);
        return {
            id: s(user.userId),
            name: user.username,
            username: user.username,
            avatarUrl: user.avatarUrl,
            roleTitle: user.roleTitle,
            currentActivity: user.currentActivity,
            subject: user.currentActivity,
            status: statuses.get(String(uid)) ?? 'offline'
        };
    }
    async updateUser(id, userTagId, data) {
        const callerId = await this.uid(userTagId);
        const targetId = (0,_auth_check_service__rspack_import_7.parseId)(id, 'id');
        if (callerId !== targetId) throw new _nestjs_common__rspack_import_1.ForbiddenException('Cannot edit another user');
        await this.prisma.user.update({
            where: {
                userId: targetId
            },
            data: {
                username: data.name || undefined,
                roleTitle: data.roleTitle || undefined,
                currentActivity: data.currentActivity || undefined,
                avatarUrl: data.avatarUrl || undefined
            }
        });
        return this.getUser(String(targetId), userTagId);
    }
    // ---------- guilds ("collectives") ----------
    guildChannels(guildId) {
        return this.prisma.channel.findMany({
            where: {
                guildId,
                type: {
                    not: 'CATEGORY'
                }
            },
            orderBy: {
                position: 'asc'
            },
            include: {
                _count: {
                    select: {
                        messages: true
                    }
                },
                messages: {
                    orderBy: {
                        messageId: 'desc'
                    },
                    take: 1,
                    include: {
                        author: {
                            select: {
                                username: true
                            }
                        }
                    }
                }
            }
        });
    }
    shapeRoom(c, memberCount, isMember) {
        const last = c.messages?.[0];
        return {
            id: s(c.channelId),
            channelId: s(c.channelId),
            collectiveId: s(c.guildId),
            name: c.name,
            topic: c.topic ?? '',
            icon: c.icon ?? 'tag',
            type: c.type,
            capacity: c.capacity,
            memberCount,
            messageCount: c._count?.messages ?? 0,
            isMember,
            lastMessage: last ? `${last.author?.username ?? 'Unknown'}: ${last.content}` : null,
            lastActiveAt: last ? last.createdAt.toISOString() : null
        };
    }
    async getCollectives(userTagId) {
        const uid = await this.uid(userTagId);
        const memberships = await this.prisma.member.findMany({
            where: {
                userId: uid
            },
            select: {
                guildId: true
            }
        });
        const guildIds = memberships.map((m)=>m.guildId);
        if (!guildIds.length) return [];
        const guilds = await this.prisma.guild.findMany({
            where: {
                guildId: {
                    in: guildIds
                }
            },
            include: {
                owner: {
                    select: {
                        username: true
                    }
                }
            },
            orderBy: {
                guildId: 'asc'
            }
        });
        return guilds.map((g)=>this.shapeCollective(g));
    }
    async createCollective(userTagId, name) {
        const uid = await this.uid(userTagId);
        const trimmed = name?.trim() ?? '';
        if (!trimmed || trimmed.length > 50) throw new _nestjs_common__rspack_import_1.BadRequestException('Collective name must be 1-50 characters');
        const guild = await this.prisma.guild.create({
            data: {
                name: trimmed,
                ownerId: uid,
                memberCount: 1,
                members: {
                    create: [
                        {
                            userId: uid
                        }
                    ]
                },
                channels: {
                    create: [
                        {
                            name: 'general',
                            topic: 'General discussion'
                        }
                    ]
                }
            }
        });
        await this.publishMembership([
            uid
        ]);
        return this.shapeCollective(guild);
    }
    async getCollectiveRooms(collectiveId, userTagId) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_7.parseId)(collectiveId, 'collectiveId');
        const guild = await this.prisma.guild.findUnique({
            where: {
                guildId: gid
            }
        });
        if (!guild) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
        const isMember = !!await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId: gid,
                    userId: uid
                }
            }
        });
        if (!isMember) throw new _nestjs_common__rspack_import_1.ForbiddenException('Not a member of this collective');
        const channels = await this.guildChannels(gid);
        return channels.filter((c)=>c.type === 'TEXT').map((c)=>this.shapeRoom(c, guild.memberCount, isMember));
    }
    async createCollectiveRoom(collectiveId, userTagId, data) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_7.parseId)(collectiveId, 'collectiveId');
        const guild = await this.prisma.guild.findUnique({
            where: {
                guildId: gid
            }
        });
        if (!guild) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
        await this.assertMember(gid, uid);
        if (guild.ownerId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('Only the owner can create rooms');
        const name = data.name?.trim() ?? '';
        const topic = data.topic?.trim() ?? '';
        if (!name || name.length > 32 || topic.length > 120) throw new _nestjs_common__rspack_import_1.BadRequestException('Room name or topic is invalid');
        const count = await this.prisma.channel.count({
            where: {
                guildId: gid
            }
        });
        const channel = await this.prisma.channel.create({
            data: {
                guildId: gid,
                name: name.toLowerCase().replace(/\s+/g, '-'),
                topic: topic || null,
                icon: data.icon || 'tag',
                type: 'TEXT',
                capacity: Math.min(Math.max(Number(data.capacity) || 100, 2), 100_000),
                position: count
            }
        });
        await this.publishMembershipForGuild(gid);
        return {
            id: s(channel.channelId),
            collectiveId: s(gid),
            name: channel.name,
            topic: channel.topic ?? '',
            type: 'TEXT'
        };
    }
    async deleteCollective(collectiveId, userTagId) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_7.parseId)(collectiveId, 'collectiveId');
        const { members, files } = await this.prisma.$transaction(async (tx)=>{
            const guild = await tx.guild.findUnique({
                where: {
                    guildId: gid
                },
                select: {
                    ownerId: true
                }
            });
            if (!guild) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
            if (guild.ownerId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('Only the owner can delete this collective');
            const members = await tx.member.findMany({
                where: {
                    guildId: gid
                },
                select: {
                    userId: true
                }
            });
            const files = await tx.file.findMany({
                where: {
                    message: {
                        channel: {
                            guildId: gid
                        }
                    }
                },
                select: {
                    path: true
                }
            });
            const deleted = await tx.guild.deleteMany({
                where: {
                    guildId: gid
                }
            });
            if (deleted.count === 0) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
            return {
                members,
                files
            };
        });
        for (const f of files)await (0,node_fs_promises__rspack_import_2.unlink)(f.path).catch(()=>{});
        await this.publishMembership(members.map((m)=>m.userId));
        return {
            ok: true
        };
    }
    async leaveCollective(collectiveId, userTagId) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_7.parseId)(collectiveId, 'collectiveId');
        await this.prisma.$transaction(async (tx)=>{
            const guild = await tx.guild.findUnique({
                where: {
                    guildId: gid
                },
                select: {
                    ownerId: true
                }
            });
            if (!guild) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
            if (guild.ownerId === uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('The owner cannot leave. Delete the collective instead.');
            const removed = await tx.member.deleteMany({
                where: {
                    guildId: gid,
                    userId: uid
                }
            });
            if (removed.count === 0) throw new _nestjs_common__rspack_import_1.ForbiddenException('Not a member of this collective');
            await tx.guild.updateMany({
                where: {
                    guildId: gid,
                    memberCount: {
                        gt: 0
                    }
                },
                data: {
                    memberCount: {
                        decrement: 1
                    }
                }
            });
        });
        let memberIds = [];
        try {
            const members = await this.prisma.member.findMany({
                where: {
                    guildId: gid
                },
                select: {
                    userId: true
                }
            });
            memberIds = members.map((m)=>m.userId);
        } catch (e) {
            console.error(`member lookup failed after leave for guild ${gid}:`, e);
        }
        await this.publishMembership([
            uid,
            ...memberIds
        ]);
        return {
            ok: true
        };
    }
    async deleteRoom(roomId, userTagId) {
        const uid = await this.uid(userTagId);
        const cid = (0,_auth_check_service__rspack_import_7.parseId)(roomId, 'roomId');
        const { members, files } = await this.prisma.$transaction(async (tx)=>{
            const room = await tx.channel.findUnique({
                where: {
                    channelId: cid
                }
            });
            if (!room) throw new _nestjs_common__rspack_import_1.ForbiddenException('No access');
            const guild = await tx.guild.findUnique({
                where: {
                    guildId: room.guildId
                },
                select: {
                    ownerId: true
                }
            });
            if (!guild || guild.ownerId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('Only the owner can delete this room');
            const members = await tx.member.findMany({
                where: {
                    guildId: room.guildId
                },
                select: {
                    userId: true
                }
            });
            const files = await tx.file.findMany({
                where: {
                    message: {
                        channelId: cid
                    }
                },
                select: {
                    path: true
                }
            });
            const deleted = await tx.channel.deleteMany({
                where: {
                    channelId: cid
                }
            });
            if (deleted.count === 0) throw new _nestjs_common__rspack_import_1.ForbiddenException('No access');
            return {
                members,
                files
            };
        });
        for (const f of files)await (0,node_fs_promises__rspack_import_2.unlink)(f.path).catch(()=>{});
        await this.publishMembership(members.map((m)=>m.userId));
        return {
            ok: true
        };
    }
    // ---------- membership / invites ----------
    async assertMember(guildId, userId) {
        const ok = await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId,
                    userId
                }
            }
        });
        if (!ok) throw new _nestjs_common__rspack_import_1.ForbiddenException('Not a member of this collective');
    }
    async publishMembership(userIds) {
        const ids = [
            ...new Set(userIds.map((id)=>BigInt(id)))
        ];
        const results = await Promise.all(ids.map((id)=>this.kafka.publish('membership', `user:${id}`, {
                user_id: String(id)
            })));
        if (results.includes(false)) console.error(`membership event lost for ${results.filter((r)=>!r).length} user(s) — gateway sessions may be stale until revalidation`);
    }
    async publishMembershipForGuild(guildId) {
        try {
            const members = await this.prisma.member.findMany({
                where: {
                    guildId
                },
                select: {
                    userId: true
                }
            });
            await this.publishMembership(members.map((m)=>m.userId));
        } catch (e) {
            console.error(`membership lookup failed for guild ${guildId} — sessions resync via revalidator:`, e);
        }
    }
    // async joinRoom(roomId: string, userTagId: string) {
    //   const uid = await this.uid(userTagId);
    //   const cid = parseId(roomId, 'roomId');
    //   const channel = await this.prisma.channel.findUnique({ where: { channelId: cid } });
    //   if (!channel) throw new NotFoundException('Room not found');
    //   const member = await this.prisma.member.findUnique({
    //     where: { guildId_userId: { guildId: channel.guildId, userId: uid } },
    //   });
    //   if (!member) {
    //     await this.prisma.$transaction([
    //       this.prisma.member.create({ data: { guildId: channel.guildId, userId: uid } }),
    //       this.prisma.guild.update({
    //         where: { guildId: channel.guildId },
    //         data: { memberCount: { increment: 1 } },
    //       }),
    //     ]);
    //   }
    //   return { ok: true, collectiveId: s(channel.guildId) };
    // }
    async createInvite(collectiveId, userTagId) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_7.parseId)(collectiveId, 'collectiveId');
        await this.assertMember(gid, uid);
        const guild = await this.prisma.guild.findUniqueOrThrow({
            where: {
                guildId: gid
            }
        });
        if (guild.memberCount >= 20) throw new _nestjs_common__rspack_import_1.ConflictException(`${guild.name} is full (20/20)`);
        const invite = await this.prisma.invite.create({
            data: {
                guildId: gid,
                code: randomCode(),
                createdById: uid,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            }
        });
        return {
            code: invite.code
        };
    }
    async Direct_removeMember(collectiveId, targetUserId, userTagId) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_7.parseId)(collectiveId, 'collectiveId');
        const target = await this.targetUser(targetUserId, 'userId');
        const guild = await this.prisma.guild.findUnique({
            where: {
                guildId: gid
            }
        });
        if (!guild) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
        if (guild.ownerId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('Only the owner can remove members');
        if (target === uid) throw new _nestjs_common__rspack_import_1.BadRequestException('The owner cannot be removed. Delete the collective instead.');
        const existing = await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId: gid,
                    userId: target
                }
            }
        });
        if (!existing) throw new _nestjs_common__rspack_import_1.NotFoundException('User is not a member of this collective');
        await this.prisma.$transaction([
            this.prisma.member.delete({
                where: {
                    guildId_userId: {
                        guildId: gid,
                        userId: target
                    }
                }
            }),
            this.prisma.guild.update({
                where: {
                    guildId: gid
                },
                data: {
                    memberCount: {
                        decrement: 1
                    }
                }
            })
        ]);
        const members = await this.prisma.member.findMany({
            where: {
                guildId: gid
            },
            select: {
                userId: true
            }
        });
        await this.publishMembership([
            target,
            ...members.map((m)=>m.userId)
        ]);
        return {
            ok: true
        };
    }
    async joinByInvite(token, userTagId) {
        const uid = await this.uid(userTagId);
        const invite = await this.prisma.invite.findUnique({
            where: {
                code: String(token ?? '')
            }
        });
        if (!invite) throw new _nestjs_common__rspack_import_1.NotFoundException('This invite code is not valid');
        // (b) expired invites are dead — clean them up and reject  
        if (invite.expiresAt && invite.expiresAt < new Date()) {
            await this.prisma.invite.delete({
                where: {
                    code: invite.code
                }
            }).catch(()=>{});
            throw new _nestjs_common__rspack_import_1.ForbiddenException('This invite code has expired');
        }
        // (a) banned users can never join this collective, even with a fresh code  
        const banned = await this.prisma.guildBan.findUnique({
            where: {
                guildId_userId: {
                    guildId: invite.guildId,
                    userId: uid
                }
            },
            select: {
                guildId: true
            }
        });
        if (banned) throw new _nestjs_common__rspack_import_1.ForbiddenException('You are banned from this collective');
        const existing = await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId: invite.guildId,
                    userId: uid
                }
            }
        });
        if (!existing) {
            try {
                await this.prisma.$transaction(async (tx)=>{
                    // (c) consume the invite atomically — only succeeds if still unused.  
                    // If two requests race, one gets count=0 and fails.  
                    const consumed = await tx.invite.updateMany({
                        where: {
                            code: invite.code,
                            usedAt: null
                        },
                        data: {
                            usedAt: new Date()
                        }
                    });
                    if (consumed.count !== 1) {
                        throw new _nestjs_common__rspack_import_1.ConflictException('This invite code has already been used');
                    }
                    const guild = await tx.guild.updateMany({
                        where: {
                            guildId: invite.guildId,
                            memberCount: {
                                lt: 20
                            }
                        },
                        data: {
                            memberCount: {
                                increment: 1
                            }
                        }
                    });
                    if (guild.count !== 1) {
                        const full = await tx.guild.findUniqueOrThrow({
                            where: {
                                guildId: invite.guildId
                            },
                            select: {
                                name: true
                            }
                        });
                        throw new _nestjs_common__rspack_import_1.ConflictException(`${full.name} is full`);
                    }
                    await tx.member.create({
                        data: {
                            guildId: invite.guildId,
                            userId: uid
                        }
                    });
                });
            } catch (error) {
                if (error instanceof _nestjs_common__rspack_import_1.ConflictException) throw error;
                // concurrent join via another code — treat as already a member  
                if (error?.code === 'P2002') {
                    throw new _nestjs_common__rspack_import_1.ConflictException('Already a member');
                }
                throw error;
            }
        }
        const guild = await this.prisma.guild.findUniqueOrThrow({
            where: {
                guildId: invite.guildId
            }
        });
        const members = await this.prisma.member.findMany({
            where: {
                guildId: invite.guildId
            },
            select: {
                userId: true
            }
        });
        await this.publishMembership(members.map((m)=>m.userId));
        return this.shapeCollective(guild);
    }
    // ---------- messages ----------
    /**
   * Resolve a room id against BOTH channel tables. Missing room -> 403
   * (same as no access) so ids can't be probed.
   */ async resolveChannel(cid) {
        const guildChannel = await this.prisma.channel.findUnique({
            where: {
                channelId: cid
            }
        });
        if (guildChannel) return {
            kind: 'guild',
            channel: guildChannel
        };
        const dmChannel = await this.prisma.directChannel.findUnique({
            where: {
                channelId: cid
            }
        });
        if (dmChannel) return {
            kind: 'dm',
            channel: dmChannel
        };
        throw new _nestjs_common__rspack_import_1.ForbiddenException('No access');
    }
    /** Membership check that works for guild channels and DM channels alike. */ async assertCanReadChannel(channelId, userId) {
        const resolved = await this.resolveChannel(channelId);
        if (resolved.kind === 'guild') {
            await this.assertMember(resolved.channel.guildId, userId);
        } else {
            const members = await this.prisma.directChannelMember.findMany({
                where: {
                    channelId
                },
                select: {
                    userId: true
                }
            });
            const me = members.find((m)=>m.userId === userId);
            const other = members.find((m)=>m.userId !== userId);
            if (!me || !other) throw new _nestjs_common__rspack_import_1.ForbiddenException('Not a member of this conversation');
            const [friendship, block] = await Promise.all([
                this.prisma.friendship.findFirst({
                    where: {
                        OR: [
                            {
                                userId,
                                friendId: other.userId
                            },
                            {
                                userId: other.userId,
                                friendId: userId
                            }
                        ]
                    },
                    select: {
                        userId: true
                    }
                }),
                this.prisma.block.findFirst({
                    where: {
                        OR: [
                            {
                                blockerId: userId,
                                blockedId: other.userId
                            },
                            {
                                blockerId: other.userId,
                                blockedId: userId
                            }
                        ]
                    },
                    select: {
                        blockerId: true
                    }
                })
            ]);
            if (!friendship || block) throw new _nestjs_common__rspack_import_1.ForbiddenException('Not a member of this conversation');
        }
        return resolved;
    }
    async getRoomMessages(roomId, userTagId, limit = 50, before) {
        const uid = await this.uid(userTagId);
        const cid = (0,_auth_check_service__rspack_import_7.parseId)(roomId, 'roomId');
        const beforeId = before ? (0,_auth_check_service__rspack_import_7.parseId)(before, 'before') : undefined;
        const resolved = await this.assertCanReadChannel(cid, uid);
        const take = Math.min(Math.max(Number(limit) || 50, 1), 100);
        // owner-muted members: their messages are hidden from everyone in this collective  
        let hiddenIds = [];
        if (resolved.kind === 'guild') {
            const muted = await this.prisma.member.findMany({
                where: {
                    guildId: resolved.channel.guildId,
                    muted: true
                },
                select: {
                    userId: true
                }
            });
            hiddenIds = muted.map((m)=>m.userId);
        }
        const messages = await this.prisma.message.findMany({
            where: {
                ...resolved.kind === 'guild' ? {
                    channelId: cid
                } : {
                    dmChannelId: cid
                },
                ...beforeId !== undefined ? {
                    messageId: {
                        lt: beforeId
                    }
                } : {},
                ...hiddenIds.length ? {
                    authorId: {
                        notIn: hiddenIds
                    }
                } : {}
            },
            orderBy: {
                messageId: 'desc'
            },
            take: take + 1,
            include: this.messageInclude
        });
        const hasMore = messages.length > take;
        return {
            items: messages.slice(0, take).reverse().map(shapeMessage),
            hasMore
        };
    }
    /** Guild channels only (used by the roster endpoint). */ async assertGuildChannel(channelId, userId) {
        const resolved = await this.resolveChannel(channelId);
        if (resolved.kind !== 'guild') throw new _nestjs_common__rspack_import_1.ForbiddenException('No access');
        await this.assertMember(resolved.channel.guildId, userId);
        return resolved.channel;
    }
    /** Public entry: caller identified by userTagId. */ async createRoomMessage(roomId, userTagId, content, replyToId, files = []) {
        const uid = await this.uid(userTagId);
        const cid = (0,_auth_check_service__rspack_import_7.parseId)(roomId, 'roomId');
        return this.postMessage(uid, cid, content, replyToId, files);
    }
    /** Internal: identity already verified. validate -> persist -> publish to Kafka. */ async postMessage(uid, cid, content, replyToId, files = []) {
        const text = String(content ?? '').trim();
        if (!text && files.length === 0) throw new _nestjs_common__rspack_import_1.BadRequestException('Empty message');
        if (text.length > 4000) throw new _nestjs_common__rspack_import_1.BadRequestException('Message too long');
        if (files.length > 5) throw new _nestjs_common__rspack_import_1.BadRequestException('A message can contain at most 5 files');
        const resolved = await this.assertCanReadChannel(cid, uid);
        if (resolved.kind === 'guild') {
            const member = await this.prisma.member.findUnique({
                where: {
                    guildId_userId: {
                        guildId: resolved.channel.guildId,
                        userId: uid
                    }
                },
                select: {
                    muted: true
                }
            });
            if (member?.muted) throw new _nestjs_common__rspack_import_1.ForbiddenException('You are muted in this collective');
        }
        const replyId = replyToId ? (0,_auth_check_service__rspack_import_7.parseId)(replyToId, 'replyToId') : undefined;
        if (replyId) {
            const original = await this.prisma.message.findUnique({
                where: {
                    messageId: replyId
                },
                select: {
                    channelId: true,
                    dmChannelId: true
                }
            });
            if (!original || (original.channelId ?? original.dmChannelId) !== cid) throw new _nestjs_common__rspack_import_1.BadRequestException('Reply must belong to this channel');
        }
        const stored = files.map((file)=>this.validateUpload(file));
        try {
            await (0,node_fs_promises__rspack_import_2.mkdir)(this.uploadDir, {
                recursive: true
            });
            await Promise.all(stored.map((file, index)=>(0,node_fs_promises__rspack_import_2.writeFile)(file.path, files[index].buffer)));
            const message = await this.prisma.message.create({
                data: {
                    ...resolved.kind === 'guild' ? {
                        channelId: cid
                    } : {
                        dmChannelId: cid
                    },
                    authorId: uid,
                    content: text,
                    replyToId: replyId,
                    files: stored.length ? {
                        create: stored.map((f)=>({
                                name: f.name,
                                size: f.size,
                                type: f.type,
                                path: f.path
                            }))
                    } : undefined
                },
                include: this.messageInclude
            });
            const payload = {
                channel_id: String(cid),
                ...resolved.kind === 'guild' ? {
                    guild_id: String(resolved.channel.guildId)
                } : {},
                message_id: String(message.messageId),
                type: 'MESSAGE_CREATE',
                message: shapeMessage(message)
            };
            void this.kafka.publish(TOPICS.messages, `channel:${cid}`, payload);
            return shapeMessage(message);
        } catch (err) {
            await Promise.allSettled(stored.map((f)=>(0,node_fs_promises__rspack_import_2.unlink)(f.path)));
            if (err instanceof _nestjs_common__rspack_import_1.HttpException || err instanceof _generated_prisma_client__rspack_import_4.Prisma.PrismaClientKnownRequestError || err instanceof _generated_prisma_client__rspack_import_4.Prisma.PrismaClientUnknownRequestError || err instanceof _generated_prisma_client__rspack_import_4.Prisma.PrismaClientInitializationError || err instanceof _generated_prisma_client__rspack_import_4.Prisma.PrismaClientValidationError || err instanceof _generated_prisma_client__rspack_import_4.Prisma.PrismaClientRustPanicError) {
                throw err;
            }
            console.error('postMessage failed:', err);
            throw new _nestjs_common__rspack_import_1.ServiceUnavailableException('Message could not be sent');
        }
    }
    async editMessage(messageId, userTagId, content) {
        const uid = await this.uid(userTagId);
        const mid = (0,_auth_check_service__rspack_import_7.parseId)(messageId, 'messageId');
        const text = String(content ?? '').trim();
        if (!text) throw new _nestjs_common__rspack_import_1.BadRequestException('Empty message');
        if (text.length > 4000) throw new _nestjs_common__rspack_import_1.BadRequestException('Message too long');
        const message = await this.prisma.message.findUnique({
            where: {
                messageId: mid
            }
        });
        if (!message) throw new _nestjs_common__rspack_import_1.NotFoundException('Message not found');
        if (message.authorId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('You can only edit your own messages');
        const messageChannelId = message.channelId ?? message.dmChannelId;
        await this.assertCanReadChannel(messageChannelId, uid); // ← ADD THIS  
        const updated = await this.prisma.message.update({
            where: {
                messageId: mid
            },
            data: {
                content: text,
                editedAt: new Date()
            },
            include: this.messageInclude
        });
        void this.kafka.publish(TOPICS.messages, `channel:${messageChannelId}`, {
            channel_id: String(messageChannelId),
            message_id: String(mid),
            type: 'MESSAGE_UPDATE',
            message: shapeMessage(updated)
        });
        return shapeMessage(updated);
    }
    async deleteMessage(messageId, userTagId) {
        const uid = await this.uid(userTagId);
        const mid = (0,_auth_check_service__rspack_import_7.parseId)(messageId, 'messageId');
        const { files, channelId } = await this.prisma.$transaction(async (tx)=>{
            const message = await tx.message.findUnique({
                where: {
                    messageId: mid
                },
                include: {
                    files: true
                }
            });
            if (!message) throw new _nestjs_common__rspack_import_1.NotFoundException('Message not found');
            if (message.authorId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('You can only delete your own messages');
            const deleted = await tx.message.deleteMany({
                where: {
                    messageId: mid,
                    authorId: uid
                }
            });
            if (deleted.count === 0) throw new _nestjs_common__rspack_import_1.NotFoundException('Message not found');
            return {
                files: message.files,
                channelId: message.channelId ?? message.dmChannelId
            };
        });
        // remove the blobs from disk — File rows are cascade-deleted, files are not
        for (const f of files)await (0,node_fs_promises__rspack_import_2.unlink)(f.path).catch(()=>{});
        void this.kafka.publish(TOPICS.messages, `channel:${channelId}`, {
            channel_id: String(channelId),
            message_id: String(mid),
            type: 'MESSAGE_DELETE',
            timestamp: new Date().toISOString()
        });
        return {
            ok: true
        };
    }
    matchesFileSignature(extension, buf) {
        if (extension === 'txt' || extension === 'md') return !buf.subarray(0, 8192).includes(0);
        if (extension === 'png') return buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([
            0x89,
            0x50,
            0x4e,
            0x47,
            0x0d,
            0x0a,
            0x1a,
            0x0a
        ]));
        if (extension === 'jpg' || extension === 'jpeg') return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        if (extension === 'gif') return buf.length >= 6 && (buf.subarray(0, 6).toString('ascii') === 'GIF87a' || buf.subarray(0, 6).toString('ascii') === 'GIF89a');
        if (extension === 'webp') return buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
        if (extension === 'pdf') return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
        if (extension === 'zip' || extension === 'docx' || extension === 'xlsx' || extension === 'pptx') {
            return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07);
        }
        return false;
    }
    validateUpload(file) {
        const allowed = {
            png: 'image/png',
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            gif: 'image/gif',
            webp: 'image/webp',
            pdf: 'application/pdf',
            txt: 'text/plain',
            md: 'text/markdown',
            zip: 'application/zip',
            docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        };
        const safeName = String(file.originalname ?? 'file').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 255) || 'file';
        const extension = safeName.includes('.') ? safeName.split('.').pop()?.toLowerCase() ?? '' : '';
        const type = Object.hasOwn(allowed, extension) ? allowed[extension] : undefined;
        if (typeof type !== 'string') throw new _nestjs_common__rspack_import_1.BadRequestException(`${safeName}: this file type is not allowed`);
        if (!file.size || file.size <= 0 || !file.buffer?.length) throw new _nestjs_common__rspack_import_1.BadRequestException(`${safeName}: file is empty`);
        if (file.size > 100 * 1024 * 1024) throw new _nestjs_common__rspack_import_1.BadRequestException(`${safeName}: file exceeds the 100 MB limit`);
        if (!this.matchesFileSignature(extension, file.buffer)) {
            throw new _nestjs_common__rspack_import_1.BadRequestException(`${safeName}: file content does not match .${extension}`);
        }
        const id = (0,crypto__rspack_import_0.randomBytes)(16).toString('hex');
        return {
            name: safeName,
            size: file.size,
            type,
            path: (0,node_path__rspack_import_3.join)(this.uploadDir, id)
        };
    }
    async getFile(fileId, userTagId) {
        const uid = await this.uid(userTagId);
        const id = (0,_auth_check_service__rspack_import_7.parseId)(fileId, 'fileId');
        const file = await this.prisma.file.findUnique({
            where: {
                fileId: id
            },
            include: {
                message: true
            }
        });
        if (!file || !file.message) throw new _nestjs_common__rspack_import_1.NotFoundException('File not found');
        await this.assertCanReadChannel(file.message.channelId ?? file.message.dmChannelId, uid);
        return file;
    }
    async toggleReaction(messageId, userTagId, emoji) {
        const uid = await this.uid(userTagId);
        if (!emoji || emoji.length > 16 || /^\d+$/.test(emoji) || [
            '__proto__',
            'constructor',
            'toString',
            'hasOwnProperty',
            'valueOf'
        ].includes(emoji)) throw new _nestjs_common__rspack_import_1.BadRequestException('Invalid reaction');
        const mid = (0,_auth_check_service__rspack_import_7.parseId)(messageId, 'messageId');
        const message = await this.prisma.message.findUnique({
            where: {
                messageId: mid
            }
        });
        if (!message) throw new _nestjs_common__rspack_import_1.NotFoundException('Message not found');
        const channelId = message.channelId ?? message.dmChannelId;
        await this.assertCanReadChannel(channelId, uid);
        const updated = await this.prisma.$transaction(async (tx)=>{
            const removed = await tx.reaction.deleteMany({
                where: {
                    messageId: mid,
                    userId: uid,
                    emoji
                }
            });
            if (removed.count === 0) {
                try {
                    await tx.reaction.create({
                        data: {
                            messageId: mid,
                            userId: uid,
                            emoji
                        }
                    });
                } catch (err) {
                    if (err?.code !== 'P2002') throw err;
                }
            }
            const next = await tx.message.findUnique({
                where: {
                    messageId: mid
                },
                include: this.messageInclude
            });
            if (!next) throw new _nestjs_common__rspack_import_1.NotFoundException('Message not found');
            return next;
        });
        void this.kafka.publish(TOPICS.messages, `channel:${channelId}`, {
            channel_id: String(channelId),
            message_id: String(mid),
            type: 'MESSAGE_UPDATE',
            message: shapeMessage(updated)
        });
        return shapeMessage(updated).reactions;
    }
    // ---------- roster / presence ----------
    async getRoomMembers(roomId, userTagId) {
        const uid = await this.uid(userTagId);
        const cid = (0,_auth_check_service__rspack_import_7.parseId)(roomId, 'roomId');
        const channel = await this.assertGuildChannel(cid, uid);
        const members = await this.prisma.member.findMany({
            where: {
                guildId: channel.guildId
            },
            include: {
                user: {
                    select: {
                        username: true,
                        avatarUrl: true,
                        roleTitle: true,
                        currentActivity: true,
                        lastPresence: true
                    }
                }
            },
            orderBy: {
                joinedAt: 'asc'
            }
        });
        const statuses = await this.presenceReader.statuses(members.map((m)=>m.userId));
        return members.map((m)=>({
                id: s(m.userId),
                userId: s(m.userId),
                username: m.user.username,
                name: m.user.username,
                nickname: m.nickname,
                avatarUrl: m.user.avatarUrl,
                roleTitle: m.user.roleTitle,
                currentActivity: m.user.currentActivity,
                status: statuses.get(String(m.userId)) ?? 'offline',
                muted: m.muted
            }));
    }
    async setPresence(userTagId, status) {
        const uid = await this.uid(userTagId);
        if (![
            'online',
            'idle',
            'dnd'
        ].includes(status)) throw new _nestjs_common__rspack_import_1.BadRequestException('bad status');
        await this.prisma.user.update({
            where: {
                userId: uid
            },
            data: {
                lastPresence: status
            }
        });
        void this.kafka.publish(TOPICS.presence, `user:${uid}`, {
            user_id: String(uid),
            status,
            timestamp: new Date().toISOString()
        });
        return {
            ok: true
        };
    }
    // ---------- DMs (friend graph, direct channels) ----------
    async getDirectMessages(userTagId) {
        const uid = await this.uid(userTagId);
        const friendships = await this.prisma.friendship.findMany({
            where: {
                userId: uid
            },
            include: {
                friend: {
                    select: {
                        username: true,
                        avatarUrl: true,
                        roleTitle: true,
                        lastPresence: true
                    }
                }
            }
        });
        if (!friendships.length) return [];
        const statuses = await this.presenceReader.statuses(friendships.map((f)=>f.friendId));
        const pairs = friendships.map((f)=>({
                userA: uid < f.friendId ? uid : f.friendId,
                userB: uid < f.friendId ? f.friendId : uid
            }));
        const dms = await this.prisma.directChannel.findMany({
            where: {
                OR: pairs
            }
        });
        const dmByPair = new Map(dms.map((dm)=>[
                `${dm.userA}:${dm.userB}`,
                dm
            ]));
        const dmIds = dms.map((dm)=>dm.channelId);
        const readStates = dmIds.length ? await this.prisma.directChannelMember.findMany({
            where: {
                channelId: {
                    in: dmIds
                },
                userId: uid
            },
            select: {
                channelId: true,
                lastReadMessageId: true
            }
        }) : [];
        const readMap = new Map(readStates.map((r)=>[
                r.channelId,
                r.lastReadMessageId ?? 0n
            ]));
        const dmMeta = new Map();
        for(let i = 0; i < dmIds.length; i += 4){
            const batch = dmIds.slice(i, i + 4);
            await Promise.all(batch.map(async (channelId)=>{
                const lastReadId = readMap.get(channelId) ?? 0n;
                const [last, unread] = await Promise.all([
                    this.prisma.message.findFirst({
                        where: {
                            dmChannelId: channelId
                        },
                        orderBy: {
                            messageId: 'desc'
                        },
                        include: {
                            author: {
                                select: {
                                    username: true
                                }
                            }
                        }
                    }),
                    this.prisma.message.count({
                        where: {
                            dmChannelId: channelId,
                            authorId: {
                                not: uid
                            },
                            messageId: {
                                gt: lastReadId
                            }
                        }
                    })
                ]);
                dmMeta.set(channelId, {
                    last,
                    unread
                });
            }));
        }
        return friendships.map((f)=>{
            const lo = uid < f.friendId ? uid : f.friendId;
            const hi = uid < f.friendId ? f.friendId : uid;
            const dm = dmByPair.get(`${lo}:${hi}`);
            const status = statuses.get(String(f.friendId)) ?? 'offline';
            if (!dm) {
                return {
                    partnerId: s(f.friendId),
                    id: s(f.friendId),
                    name: f.friend.username,
                    username: f.friend.username,
                    avatarUrl: f.friend.avatarUrl,
                    roleTitle: f.friend.roleTitle,
                    status,
                    channelId: null,
                    lastMessage: null,
                    lastActiveLabel: '',
                    unreadCount: 0
                };
            }
            const meta = dmMeta.get(dm.channelId);
            const last = meta?.last ?? null;
            return {
                partnerId: s(f.friendId),
                id: s(f.friendId),
                name: f.friend.username,
                username: f.friend.username,
                avatarUrl: f.friend.avatarUrl,
                roleTitle: f.friend.roleTitle,
                status,
                channelId: s(dm.channelId),
                lastMessage: last ? `${last.authorId === uid ? 'You' : last.author.username}: ${last.content}` : null,
                lastActiveLabel: last ? shortAgo(last.createdAt) : '',
                unreadCount: meta?.unread ?? 0
            };
        });
    }
    async getDirectMessageHistory(userTagId, partnerId) {
        const logger = new chat_service_log('getDirectMessageHistory');
        const uid = await this.uid(userTagId);
        const pid = await this.targetUser(partnerId, 'partnerId');
        await this.assertFriends(uid, pid);
        const dm = await this.getOrCreateDm(uid, pid);
        const messages = await this.prisma.message.findMany({
            where: {
                dmChannelId: dm.channelId
            },
            orderBy: {
                messageId: 'desc'
            },
            take: 51,
            include: this.messageInclude
        });
        return {
            channelId: s(dm.channelId),
            items: messages.slice(0, 50).reverse().map(shapeMessage),
            hasMore: messages.length > 50
        };
    }
    async markDmRead(userTagId, partnerId) {
        const uid = await this.uid(userTagId);
        const pid = await this.targetUser(partnerId, 'partnerId');
        await this.assertFriends(uid, pid);
        const lo = uid < pid ? uid : pid;
        const hi = uid < pid ? pid : uid;
        const dm = await this.prisma.directChannel.findUnique({
            where: {
                userA_userB: {
                    userA: lo,
                    userB: hi
                }
            }
        });
        if (!dm) return {
            ok: true
        };
        const last = await this.prisma.message.findFirst({
            where: {
                dmChannelId: dm.channelId
            },
            orderBy: {
                messageId: 'desc'
            },
            select: {
                messageId: true
            }
        });
        if (last) await this.prisma.directChannelMember.updateMany({
            where: {
                channelId: dm.channelId,
                userId: uid
            },
            data: {
                lastReadMessageId: last.messageId
            }
        });
        return {
            ok: true
        };
    }
    async sendDirectMessage(userTagId, partnerId, content) {
        const uid = await this.uid(userTagId);
        const pid = await this.targetUser(partnerId, 'partnerId');
        await this.assertFriends(uid, pid);
        const dm = await this.getOrCreateDm(uid, pid);
        return this.postMessage(uid, dm.channelId, content);
    }
    async getOrCreateDm(a, b) {
        if (a === b) throw new _nestjs_common__rspack_import_1.BadRequestException('Cannot DM self');
        const lo = a < b ? a : b;
        const hi = a < b ? b : a;
        let dm = await this.prisma.directChannel.findUnique({
            where: {
                userA_userB: {
                    userA: lo,
                    userB: hi
                }
            }
        });
        if (!dm) {
            try {
                dm = await this.prisma.$transaction(async (tx)=>{
                    const created = await tx.directChannel.create({
                        data: {
                            userA: lo,
                            userB: hi
                        }
                    });
                    await tx.directChannelMember.createMany({
                        data: [
                            {
                                channelId: created.channelId,
                                userId: lo
                            },
                            {
                                channelId: created.channelId,
                                userId: hi
                            }
                        ]
                    });
                    return created;
                });
            } catch  {
                dm = await this.prisma.directChannel.findUniqueOrThrow({
                    where: {
                        userA_userB: {
                            userA: lo,
                            userB: hi
                        }
                    }
                });
            }
        }
        return dm;
    }
    async assertFriends(a, b) {
        const friendship = await this.prisma.friendship.findFirst({
            where: {
                OR: [
                    {
                        userId: a,
                        friendId: b
                    },
                    {
                        userId: b,
                        friendId: a
                    }
                ]
            }
        });
        const log = new chat_service_log('assertFriends');
        log.log(friendship);
        if (!friendship) {
            throw new _nestjs_common__rspack_import_1.ForbiddenException('You must be friends to use direct messages');
        }
    }
    /** add friend both ways -> creates DM channel */ async addFriend(userTagId, partnerId) {
        const a = await this.uid(userTagId);
        const b = await this.targetUser(partnerId, 'partnerId');
        if (a === b) throw new _nestjs_common__rspack_import_1.BadRequestException('Cannot friend self');
        await this.prisma.$transaction([
            this.prisma.friendship.upsert({
                where: {
                    userId_friendId: {
                        userId: a,
                        friendId: b
                    }
                },
                update: {},
                create: {
                    userId: a,
                    friendId: b
                }
            }),
            this.prisma.friendship.upsert({
                where: {
                    userId_friendId: {
                        userId: b,
                        friendId: a
                    }
                },
                update: {},
                create: {
                    userId: b,
                    friendId: a
                }
            })
        ]);
        await this.getOrCreateDm(a, b);
        await this.publishMembership([
            a,
            b
        ]);
        return {
            ok: true
        };
    }
    async removeFriend(userTagId, partnerId) {
        const a = await this.uid(userTagId);
        const b = await this.targetUser(partnerId, 'userId');
        await this.prisma.friendship.deleteMany({
            where: {
                OR: [
                    {
                        userId: a,
                        friendId: b
                    },
                    {
                        userId: b,
                        friendId: a
                    }
                ]
            }
        });
        await this.deleteDmChannel(a, b);
        await this.publishMembership([
            a,
            b
        ]);
        return {
            ok: true
        };
    }
    /** Delete the DM channel between two users (and all messages inside it). */ async deleteDmChannel(a, b) {
        const lo = a < b ? a : b;
        const hi = a < b ? b : a;
        const dm = await this.prisma.directChannel.findUnique({
            where: {
                userA_userB: {
                    userA: lo,
                    userB: hi
                }
            },
            include: {
                messages: {
                    include: {
                        files: true
                    }
                }
            }
        });
        if (!dm) return;
        for (const msg of dm.messages){
            for (const file of msg.files){
                await (0,node_fs_promises__rspack_import_2.unlink)(file.path).catch(()=>{});
            }
        }
        const removed = await this.prisma.directChannel.deleteMany({
            where: {
                channelId: dm.channelId
            }
        });
        if (removed.count === 0) return;
        void this.kafka.publish(TOPICS.messages, `channel:${dm.channelId}`, {
            channel_id: String(dm.channelId),
            type: 'DM_DELETED',
            timestamp: new Date().toISOString()
        });
    }
    async deleteDm(userTagId, partnerId) {
        const uid = await this.uid(userTagId);
        const pid = await this.targetUser(partnerId, 'partnerId');
        await this.assertFriends(uid, pid);
        await this.deleteDmChannel(uid, pid);
        await this.publishMembership([
            uid,
            pid
        ]);
        return {
            ok: true
        };
    }
    gatewayUrl() {
        return {
            url: process.env.GATEWAY_PUBLIC_URL ?? 'ws://localhost:3001/gateway'
        };
    }
    constructor(prisma, kafka, userCheck, presenceReader){
        _define_property(this, "prisma", void 0);
        _define_property(this, "kafka", void 0);
        _define_property(this, "userCheck", void 0);
        _define_property(this, "presenceReader", void 0);
        _define_property(this, "uploadDir", void 0);
        _define_property(this, "messageInclude", void 0);
        this.prisma = prisma;
        this.kafka = kafka;
        this.userCheck = userCheck;
        this.presenceReader = presenceReader;
        this.uploadDir = (0,node_path__rspack_import_3.resolve)(process.env.UPLOAD_DIR ?? (0,node_path__rspack_import_3.join)(process.cwd(), 'data', 'uploads'));
        this.messageInclude = {
            author: {
                select: {
                    username: true,
                    avatarUrl: true
                }
            },
            files: true,
            reactions: true,
            replyTo: {
                include: {
                    author: {
                        select: {
                            username: true
                        }
                    }
                }
            }
        };
    }
}
ChatService = _ts_decorate([
    (0,_nestjs_common__rspack_import_1.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prisma_service__rspack_import_5.PrismaService === "undefined" ? Object : _prisma_service__rspack_import_5.PrismaService,
        typeof _kafka_service__rspack_import_6.KafkaService === "undefined" ? Object : _kafka_service__rspack_import_6.KafkaService,
        typeof _auth_check_service__rspack_import_7.UserCheckService === "undefined" ? Object : _auth_check_service__rspack_import_7.UserCheckService,
        typeof _presence_reader_service__rspack_import_8.PresenceReader === "undefined" ? Object : _presence_reader_service__rspack_import_8.PresenceReader
    ])
], ChatService);


},
25(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  CodeParam: () => (CodeParam),
  CreateCollectiveDto: () => (CreateCollectiveDto),
  CreateMessageDto: () => (CreateMessageDto),
  CreateRoomDto: () => (CreateRoomDto),
  EditMessageDto: () => (EditMessageDto),
  FriendRequestDto: () => (FriendRequestDto),
  IdParam: () => (IdParam),
  MemberParams: () => (MemberParams),
  MessagesQueryDto: () => (MessagesQueryDto),
  PartnerParam: () => (PartnerParam),
  PresenceDto: () => (PresenceDto),
  ReactionDto: () => (ReactionDto),
  SendDmDto: () => (SendDmDto),
  UpdateCollectiveDto: () => (UpdateCollectiveDto),
  UpdateUserDto: () => (UpdateUserDto),
  UserIdParam: () => (UserIdParam)
});
/* import */ var class_validator__rspack_import_0 = __webpack_require__(26);
/* import */ var class_validator__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(class_validator__rspack_import_0);
/* import */ var class_transformer__rspack_import_1 = __webpack_require__(27);
/* import */ var class_transformer__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(class_transformer__rspack_import_1);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}


class IdParam {
    constructor(){
        _define_property(this, "id", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Matches)(/^\d{1,19}$/, {
        message: 'id must be a numeric id'
    }),
    _ts_metadata("design:type", String)
], IdParam.prototype, "id", void 0);
class PartnerParam {
    constructor(){
        _define_property(this, "partnerId", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Matches)(/^\d{1,19}$/, {
        message: 'partnerId must be a numeric id'
    }),
    _ts_metadata("design:type", String)
], PartnerParam.prototype, "partnerId", void 0);
class UserIdParam {
    constructor(){
        _define_property(this, "userId", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Matches)(/^\d{1,19}$/, {
        message: 'userId must be a numeric id'
    }),
    _ts_metadata("design:type", String)
], UserIdParam.prototype, "userId", void 0);
class MemberParams {
    constructor(){
        _define_property(this, "id", void 0);
        _define_property(this, "userId", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Matches)(/^\d{1,19}$/, {
        message: 'id must be a numeric id'
    }),
    _ts_metadata("design:type", String)
], MemberParams.prototype, "id", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Matches)(/^\d{1,19}$/, {
        message: 'userId must be a numeric id'
    }),
    _ts_metadata("design:type", String)
], MemberParams.prototype, "userId", void 0);
class CodeParam {
    constructor(){
        _define_property(this, "code", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Length)(4, 64, {
        message: 'invalid invite code'
    }),
    _ts_metadata("design:type", String)
], CodeParam.prototype, "code", void 0);
class CreateCollectiveDto {
    constructor(){
        _define_property(this, "name", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.IsNotEmpty)(),
    (0,class_validator__rspack_import_0.MaxLength)(50),
    _ts_metadata("design:type", String)
], CreateCollectiveDto.prototype, "name", void 0);
class UpdateCollectiveDto {
    constructor(){
        _define_property(this, "name", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.IsNotEmpty)(),
    (0,class_validator__rspack_import_0.MaxLength)(50),
    _ts_metadata("design:type", String)
], UpdateCollectiveDto.prototype, "name", void 0);
class CreateRoomDto {
    constructor(){
        _define_property(this, "name", void 0);
        _define_property(this, "topic", void 0);
        _define_property(this, "icon", void 0);
        _define_property(this, "type", void 0);
        _define_property(this, "capacity", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.IsNotEmpty)(),
    (0,class_validator__rspack_import_0.MaxLength)(32),
    _ts_metadata("design:type", String)
], CreateRoomDto.prototype, "name", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.MaxLength)(120),
    _ts_metadata("design:type", String)
], CreateRoomDto.prototype, "topic", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.MaxLength)(32),
    _ts_metadata("design:type", String)
], CreateRoomDto.prototype, "icon", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.IsIn)([
        'TEXT'
    ]),
    _ts_metadata("design:type", String)
], CreateRoomDto.prototype, "type", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsInt)(),
    (0,class_validator__rspack_import_0.Min)(2),
    (0,class_validator__rspack_import_0.Max)(100000),
    _ts_metadata("design:type", Number)
], CreateRoomDto.prototype, "capacity", void 0);
class UpdateUserDto {
    constructor(){
        _define_property(this, "name", void 0);
        _define_property(this, "roleTitle", void 0);
        _define_property(this, "currentActivity", void 0);
        _define_property(this, "avatarUrl", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.MaxLength)(32),
    _ts_metadata("design:type", String)
], UpdateUserDto.prototype, "name", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.MaxLength)(64),
    _ts_metadata("design:type", String)
], UpdateUserDto.prototype, "roleTitle", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.MaxLength)(128),
    _ts_metadata("design:type", String)
], UpdateUserDto.prototype, "currentActivity", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.MaxLength)(512),
    _ts_metadata("design:type", String)
], UpdateUserDto.prototype, "avatarUrl", void 0);
class PresenceDto {
    constructor(){
        _define_property(this, "status", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.IsIn)([
        'online',
        'idle',
        'dnd'
    ]),
    _ts_metadata("design:type", String)
], PresenceDto.prototype, "status", void 0);
class CreateMessageDto {
    constructor(){
        _define_property(this, "content", void 0);
        _define_property(this, "replyToId", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.MaxLength)(4000),
    (0,class_validator__rspack_import_0.Matches)(/^[^\u0000]*$/, {
        message: 'content cannot contain NUL characters'
    }),
    _ts_metadata("design:type", String)
], CreateMessageDto.prototype, "content", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Matches)(/^[1-9]\d{0,18}$/, {
        message: 'replyToId must be a numeric id'
    }),
    _ts_metadata("design:type", String)
], CreateMessageDto.prototype, "replyToId", void 0);
class EditMessageDto {
    constructor(){
        _define_property(this, "content", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.IsNotEmpty)(),
    (0,class_validator__rspack_import_0.MaxLength)(4000),
    (0,class_validator__rspack_import_0.Matches)(/^[^\u0000]*$/, {
        message: 'content cannot contain NUL characters'
    }),
    _ts_metadata("design:type", String)
], EditMessageDto.prototype, "content", void 0);
class ReactionDto {
    constructor(){
        _define_property(this, "emoji", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.IsNotEmpty)(),
    (0,class_validator__rspack_import_0.MaxLength)(16),
    _ts_metadata("design:type", String)
], ReactionDto.prototype, "emoji", void 0);
class SendDmDto {
    constructor(){
        _define_property(this, "content", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.IsNotEmpty)(),
    (0,class_validator__rspack_import_0.MaxLength)(4000),
    (0,class_validator__rspack_import_0.Matches)(/^[^\u0000]*$/, {
        message: 'content cannot contain NUL characters'
    }),
    _ts_metadata("design:type", String)
], SendDmDto.prototype, "content", void 0);
class FriendRequestDto {
    constructor(){
        _define_property(this, "userId", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Matches)(/^\d{1,19}$/, {
        message: 'userId must be a numeric id'
    }),
    _ts_metadata("design:type", String)
], FriendRequestDto.prototype, "userId", void 0);
class MessagesQueryDto {
    constructor(){
        _define_property(this, "limit", void 0);
        _define_property(this, "before", void 0);
    }
}
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_transformer__rspack_import_1.Type)(()=>Number),
    (0,class_validator__rspack_import_0.IsInt)(),
    (0,class_validator__rspack_import_0.Min)(1),
    (0,class_validator__rspack_import_0.Max)(100),
    _ts_metadata("design:type", Number)
], MessagesQueryDto.prototype, "limit", void 0);
_ts_decorate([
    (0,class_validator__rspack_import_0.IsOptional)(),
    (0,class_validator__rspack_import_0.IsString)(),
    (0,class_validator__rspack_import_0.Matches)(/^\d{1,19}$/, {
        message: 'before must be a numeric id'
    }),
    _ts_metadata("design:type", String)
], MessagesQueryDto.prototype, "before", void 0);


},
14(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  KafkaService: () => (KafkaService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var kafkajs__rspack_import_1 = __webpack_require__(15);
/* import */ var kafkajs__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(kafkajs__rspack_import_1);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}


const sleep = (ms)=>new Promise((r)=>setTimeout(r, ms));
class KafkaService {
    async onModuleInit() {
        for(let i = 1; i <= 5; i++){
            try {
                await this.ensureConnected();
                this.log.log('producer connected');
                return;
            } catch (e) {
                this.log.warn(`Kafka connect retry ${i}/5: ${e.message}`);
                if (i < 5) await sleep(2000);
            }
        }
    }
    async publish(topic, key, value) {
        try {
            await this.ensureConnected();
            await this.producer.send({
                topic,
                messages: [
                    {
                        key,
                        value: JSON.stringify(value)
                    }
                ]
            });
            return true;
        } catch (e) {
            this.log.warn(`publish ${topic} failed: ${e.message}`);
            return false;
        }
    }
    async ensureConnected() {
        if (this.connected) return;
        if (!this.connecting) {
            this.connecting = this.producer.connect().then(()=>{
                this.connected = true;
            }).finally(()=>{
                this.connecting = undefined;
            });
        }
        await this.connecting;
    }
    async onModuleDestroy() {
        if (this.connected) await this.producer.disconnect().catch(()=>undefined);
    }
    constructor(){
        _define_property(this, "log", new _nestjs_common__rspack_import_0.Logger(KafkaService.name));
        _define_property(this, "kafka", new kafkajs__rspack_import_1.Kafka({
            clientId: 'chatsystem-api',
            brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
            logLevel: kafkajs__rspack_import_1.logLevel.WARN
        }));
        _define_property(this, "producer", this.kafka.producer({
            createPartitioner: kafkajs__rspack_import_1.Partitioners.DefaultPartitioner
        }));
        _define_property(this, "connected", false);
        _define_property(this, "connecting", void 0);
    }
}
KafkaService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)()
], KafkaService);


},
31(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  MulterExceptionFilter: () => (MulterExceptionFilter)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var multer__rspack_import_1 = __webpack_require__(32);
/* import */ var multer__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(multer__rspack_import_1);
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}


class MulterExceptionFilter {
    catch(exception, host) {
        const res = host.switchToHttp().getResponse();
        const msg = exception.code === 'LIMIT_FILE_SIZE' ? 'File exceeds the 100 MB limit' : exception.code === 'LIMIT_FILE_COUNT' || exception.code === 'LIMIT_UNEXPECTED_FILE' ? 'A message can contain at most 5 files' : 'Invalid upload';
        const status = new _nestjs_common__rspack_import_0.BadRequestException(msg).getStatus();
        res.status(status).json({
            statusCode: status,
            message: msg
        });
    }
}
MulterExceptionFilter = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Catch)(multer__rspack_import_1.MulterError)
], MulterExceptionFilter);


},
17(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  PresenceReader: () => (PresenceReader)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var ioredis__rspack_import_1 = __webpack_require__(18);
/* import */ var ioredis__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(ioredis__rspack_import_1);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}


class PresenceReader {
    async statuses(ids) {
        const offline = new Map(ids.map((id)=>[
                String(id),
                'offline'
            ]));
        if (!ids.length) return offline;
        let values;
        try {
            values = await this.redis.mget(ids.map((id)=>`user:${id}:presence`));
        } catch (e) {
            console.error('presence mget failed, defaulting to offline:', e);
            return offline; // Redis down -> everyone shows offline, no 500  
        }
        return new Map(ids.map((id, index)=>{
            const value = values[index];
            let status = 'offline';
            if (value) {
                try {
                    status = JSON.parse(value).status ?? 'offline';
                } catch  {
                    status = 'offline';
                }
            }
            return [
                String(id),
                [
                    'online',
                    'idle',
                    'dnd'
                ].includes(status) ? status : 'offline'
            ];
        }));
    }
    onModuleDestroy() {
        this.redis.disconnect();
    }
    constructor(){
        _define_property(this, "redis", new ioredis__rspack_import_1.Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
            maxRetriesPerRequest: 3
        }));
        this.redis.on('error', (err)=>console.error('Redis error:', err.message));
    }
}
PresenceReader = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [])
], PresenceReader);


},
30(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  PrismaExceptionFilter: () => (PrismaExceptionFilter)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _nestjs_core__rspack_import_1 = __webpack_require__(2);
/* import */ var _nestjs_core__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_core__rspack_import_1);
/* import */ var _generated_prisma_client__rspack_import_2 = __webpack_require__(9);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}



const KNOWN_ERROR_MAP = {
    P2002: [
        _nestjs_common__rspack_import_0.HttpStatus.CONFLICT,
        'Already exists'
    ],
    P2003: [
        _nestjs_common__rspack_import_0.HttpStatus.CONFLICT,
        'Operation conflicts with related data'
    ],
    P2020: [
        _nestjs_common__rspack_import_0.HttpStatus.BAD_REQUEST,
        'Value out of range'
    ],
    P2025: [
        _nestjs_common__rspack_import_0.HttpStatus.NOT_FOUND,
        'Record not found'
    ],
    P2034: [
        _nestjs_common__rspack_import_0.HttpStatus.CONFLICT,
        'Concurrent update conflict, please retry'
    ]
};
const PG_CONFLICT_CODES = new Set([
    '23505',
    '23503',
    '40001',
    '40P01'
]);
const PG_BAD_REQUEST_CODES = new Set([
    '22P02',
    '22003'
]);
const TRANSIENT_CODES = new Set([
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'EPIPE',
    'ENOTFOUND'
]);
const DB_UNAVAILABLE_RE = /server_login_retry|server login has been failing|connection terminated|timeout exceeded when trying to connect|too many clients|sorry, too many clients|the database system is starting up|database.*unavailable|p2024/i;
function pgErrorCode(err) {
    if (!err || typeof err !== 'object') return undefined;
    const e = err;
    if (typeof e.code === 'string') return e.code;
    if (e.cause && typeof e.cause === 'object' && typeof e.cause.code === 'string') {
        return e.cause.code;
    }
    return undefined;
}
class PrismaExceptionFilter extends _nestjs_core__rspack_import_1.BaseExceptionFilter {
    catch(exception, host) {
        if (exception instanceof _nestjs_common__rspack_import_0.HttpException) {
            super.catch(exception, host);
            return;
        }
        const res = host.switchToHttp().getResponse();
        if (exception instanceof _generated_prisma_client__rspack_import_2.Prisma.PrismaClientValidationError) {
            res.status(_nestjs_common__rspack_import_0.HttpStatus.BAD_REQUEST).json({
                statusCode: _nestjs_common__rspack_import_0.HttpStatus.BAD_REQUEST,
                message: 'Invalid query parameters'
            });
            return;
        }
        if (exception instanceof _generated_prisma_client__rspack_import_2.Prisma.PrismaClientKnownRequestError) {
            const mapped = KNOWN_ERROR_MAP[exception.code];
            if (mapped) {
                const [status, message] = mapped;
                res.status(status).json({
                    statusCode: status,
                    message
                });
                return;
            }
            this.logger.warn(`Prisma ${exception.code}: ${exception.message}`);
            this.sendDbUnavailable(res);
            return;
        }
        if (exception instanceof _generated_prisma_client__rspack_import_2.Prisma.PrismaClientUnknownRequestError || exception instanceof _generated_prisma_client__rspack_import_2.Prisma.PrismaClientInitializationError || exception instanceof _generated_prisma_client__rspack_import_2.Prisma.PrismaClientRustPanicError) {
            this.logger.warn(`Prisma error (${exception.name}): ${exception.message}`);
            this.sendDbUnavailable(res);
            return;
        }
        const code = pgErrorCode(exception);
        const msg = exception instanceof Error ? exception.message : '';
        if (code && PG_BAD_REQUEST_CODES.has(code)) {
            res.status(_nestjs_common__rspack_import_0.HttpStatus.BAD_REQUEST).json({
                statusCode: _nestjs_common__rspack_import_0.HttpStatus.BAD_REQUEST,
                message: 'Invalid database value'
            });
            return;
        }
        if (code && PG_CONFLICT_CODES.has(code)) {
            res.status(_nestjs_common__rspack_import_0.HttpStatus.CONFLICT).json({
                statusCode: _nestjs_common__rspack_import_0.HttpStatus.CONFLICT,
                message: 'Concurrent update conflict, please retry'
            });
            return;
        }
        if (code && (TRANSIENT_CODES.has(code) || code.startsWith('08') || code.startsWith('53') || code.startsWith('57')) || DB_UNAVAILABLE_RE.test(msg)) {
            this.logger.warn(`DB driver error (${code ?? 'unknown'}): ${msg}`);
            this.sendDbUnavailable(res);
            return;
        }
        super.catch(exception, host);
    }
    sendDbUnavailable(res) {
        res.setHeader?.('Retry-After', '5');
        res.status(_nestjs_common__rspack_import_0.HttpStatus.SERVICE_UNAVAILABLE).json({
            statusCode: _nestjs_common__rspack_import_0.HttpStatus.SERVICE_UNAVAILABLE,
            code: 'DB_UNAVAILABLE',
            retryAfter: 5,
            message: 'Database temporarily unavailable'
        });
    }
    constructor(applicationRef){
        super(applicationRef), _define_property(this, "logger", new _nestjs_common__rspack_import_0.Logger(PrismaExceptionFilter.name));
    }
}
PrismaExceptionFilter = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Catch)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _nestjs_common__rspack_import_0.HttpServer === "undefined" ? Object : _nestjs_common__rspack_import_0.HttpServer
    ])
], PrismaExceptionFilter);


},
7(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  PrismaService: () => (PrismaService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _prisma_adapter_pg__rspack_import_1 = __webpack_require__(8);
/* import */ var _prisma_adapter_pg__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_prisma_adapter_pg__rspack_import_1);
/* import */ var _generated_prisma_client__rspack_import_2 = __webpack_require__(9);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}



const dbLog = new _nestjs_common__rspack_import_0.Logger('PrismaService');
class PrismaService extends _generated_prisma_client__rspack_import_2.PrismaClient {
    async onModuleInit() {
        for(let i = 1; i <= 5; i++){
            try {
                await this.$connect();
                return;
            } catch (e) {
                this.log.warn(`DB connect attempt ${i}/5 failed: ${e.message}`);
                if (i < 5) await new Promise((r)=>setTimeout(r, 2000));
            }
        }
    }
    onModuleDestroy() {
        return this.$disconnect();
    }
    constructor(){
        super({
            adapter: new _prisma_adapter_pg__rspack_import_1.PrismaPg({
                connectionString: process.env.DATABASE_URL ?? process.env.CHAT_DATABASE_URL,
                max: Math.max(1, Number(process.env.DB_POOL_MAX ?? 10) || 10),
                connectionTimeoutMillis: 5000,
                idleTimeoutMillis: 30000
            }, {
                onPoolError: (err)=>dbLog.warn(`PG pool error: ${err.message}`),
                onConnectionError: (err)=>dbLog.warn(`PG connection error: ${err.message}`)
            })
        }), _define_property(this, "log", dbLog);
    }
}
PrismaService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [])
], PrismaService);


},
28(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  RequestLoggingInterceptor: () => (RequestLoggingInterceptor)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var rxjs_operators__rspack_import_1 = __webpack_require__(29);
/* import */ var rxjs_operators__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(rxjs_operators__rspack_import_1);
/* import */ var crypto__rspack_import_2 = __webpack_require__(20);
/* import */ var crypto__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(crypto__rspack_import_2);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}



class RequestLoggingInterceptor {
    intercept(context, next) {
        const contextType = context.getType();
        const id = crypto__rspack_import_2.randomUUID().slice(0, 8);
        const startedAt = Date.now();
        if (contextType === 'http') {
            const request = context.switchToHttp().getRequest();
            const response = context.switchToHttp().getResponse();
            const method = request.method;
            const url = request.originalUrl || request.url;
            const ip = request.ip || request.headers['x-forwarded-for'] || 'unknown';
            const userAgent = request.headers['user-agent'] || 'unknown';
            const userTag = request.headers['x-user-tag'] ? `${request.headers['x-user-tag']}` : 'none';
            const query = request.query && Object.keys(request.query).length ? JSON.stringify(request.query) : null;
            const body = request.body && Object.keys(request.body).length ? JSON.stringify(request.body) : null;
            // Log Request Details
            this.logger.log(`\n┌── [REQ:${id}] ${method} ${url}`);
            this.logger.log(`├── Client IP   : ${ip}`);
            this.logger.log(`├── User-Tag    : ${userTag}`);
            this.logger.log(`├── User-Agent  : ${userAgent}`);
            if (query) this.logger.log(`├── Query       : ${query}`);
            if (body) this.logger.log(`├── Body        : ${body}`);
            this.logger.log(`└── ----------------------------------------`);
            return next.handle().pipe((0,rxjs_operators__rspack_import_1.tap)(()=>{
                const duration = Date.now() - startedAt;
                const statusCode = response.statusCode;
                this.logger.log(`┌── [RES:${id}] ${method} ${url}`);
                this.logger.log(`├── Status      : ${statusCode}`);
                this.logger.log(`└── Duration    : ${duration}ms\n`);
            }), (0,rxjs_operators__rspack_import_1.catchError)((error)=>{
                const duration = Date.now() - startedAt;
                const status = error.status || 500;
                this.logger.error(`┌── [ERR:${id}] ${method} ${url}`);
                this.logger.error(`├── Status      : ${status}`);
                this.logger.error(`├── Message     : ${error.message}`);
                this.logger.error(`└── Duration    : ${duration}ms\n`);
                throw error;
            }));
        } else if (contextType === 'ws') {
            const data = context.switchToWs().getData();
            const pattern = context.switchToWs().getPattern();
            this.logger.log(`┌── [WS:${id}] Pattern: "${pattern}"`);
            this.logger.log(`└── Data        : ${JSON.stringify(data)}\n`);
            return next.handle();
        }
        return next.handle();
    }
    constructor(){
        _define_property(this, "logger", new _nestjs_common__rspack_import_0.Logger('HTTP'));
    }
}
RequestLoggingInterceptor = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)()
], RequestLoggingInterceptor);


},
6(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  SocialService: () => (SocialService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _prisma_service__rspack_import_1 = __webpack_require__(7);
/* import */ var _kafka_service__rspack_import_2 = __webpack_require__(14);
/* import */ var _auth_check_service__rspack_import_3 = __webpack_require__(16);
/* import */ var _presence_reader_service__rspack_import_4 = __webpack_require__(17);
/* import */ var _chat_service__rspack_import_5 = __webpack_require__(19);
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else obj[key] = value;
    return obj;
}
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}






const OK = {
    ok: true
};
const MAX_MEMBERS = 20;
const s = (v)=>v == null ? undefined : String(v);
class SocialService {
    async uid(tag) {
        return (await this.userCheck.requireUser(tag)).userId;
    }
    async target(id, name = 'userId') {
        const userId = (0,_auth_check_service__rspack_import_3.parseId)(id, name);
        const user = await this.prisma.user.findUnique({
            where: {
                userId
            },
            select: {
                userId: true
            }
        });
        if (!user) throw new _nestjs_common__rspack_import_0.NotFoundException('User not found');
        return userId;
    }
    async publicUsers(ids) {
        const users = await this.prisma.user.findMany({
            where: {
                userId: {
                    in: ids
                }
            },
            select: {
                userId: true,
                username: true,
                avatarUrl: true,
                roleTitle: true,
                currentActivity: true
            }
        });
        const statuses = await this.presence.statuses(ids);
        return new Map(users.map((u)=>[
                u.userId,
                {
                    id: s(u.userId),
                    username: u.username,
                    name: u.username,
                    avatarUrl: u.avatarUrl,
                    roleTitle: u.roleTitle,
                    currentActivity: u.currentActivity,
                    status: statuses.get(String(u.userId)) ?? 'offline'
                }
            ]));
    }
    async areFriends(a, b) {
        return !!await this.prisma.friendship.findFirst({
            where: {
                OR: [
                    {
                        userId: a,
                        friendId: b
                    },
                    {
                        userId: b,
                        friendId: a
                    }
                ]
            }
        });
    }
    async blockedEitherWay(a, b) {
        return !!await this.prisma.block.findFirst({
            where: {
                OR: [
                    {
                        blockerId: a,
                        blockedId: b
                    },
                    {
                        blockerId: b,
                        blockedId: a
                    }
                ]
            }
        });
    }
    async notify(userIds) {
        const ids = [
            ...new Set(userIds)
        ];
        await Promise.all(ids.map((id)=>this.kafka.publish('membership', `user:${id}`, {
                user_id: String(id)
            })));
    }
    // ---------- friend requests ----------
    async getFriendRequests(tag) {
        const me = await this.uid(tag);
        const [incoming, outgoing] = await Promise.all([
            this.prisma.friendRequest.findMany({
                where: {
                    toId: me,
                    status: 'PENDING'
                },
                orderBy: {
                    createdAt: 'desc'
                }
            }),
            this.prisma.friendRequest.findMany({
                where: {
                    fromId: me,
                    status: 'PENDING'
                },
                orderBy: {
                    createdAt: 'desc'
                }
            })
        ]);
        const users = await this.publicUsers([
            ...incoming.map((r)=>r.fromId),
            ...outgoing.map((r)=>r.toId)
        ]);
        return {
            incoming: incoming.flatMap((r)=>users.has(r.fromId) ? [
                    {
                        id: s(r.requestId),
                        createdAt: r.createdAt.toISOString(),
                        from: users.get(r.fromId)
                    }
                ] : []),
            outgoing: outgoing.flatMap((r)=>users.has(r.toId) ? [
                    {
                        id: s(r.requestId),
                        createdAt: r.createdAt.toISOString(),
                        to: users.get(r.toId)
                    }
                ] : [])
        };
    }
    async sendFriendRequest(tag, userId) {
        const me = await this.uid(tag);
        const other = await this.target(userId);
        if (other === me) throw new _nestjs_common__rspack_import_0.BadRequestException('Cannot friend self');
        // same text for both directions: never tell who blocked whom
        if (await this.blockedEitherWay(me, other)) throw new _nestjs_common__rspack_import_0.ForbiddenException('You cannot send a request to this user');
        if (await this.areFriends(me, other)) throw new _nestjs_common__rspack_import_0.ConflictException('You are already friends');
        // they already asked me: sending one back means yes
        const reverse = await this.prisma.friendRequest.findFirst({
            where: {
                fromId: other,
                toId: me,
                status: 'PENDING'
            }
        });
        if (reverse) {
            await this.acceptFriendRequest(tag, String(reverse.requestId));
            return {
                id: s(reverse.requestId),
                createdAt: reverse.createdAt.toISOString(),
                accepted: true
            };
        }
        const duplicate = await this.prisma.friendRequest.findFirst({
            where: {
                fromId: me,
                toId: other,
                status: 'PENDING'
            }
        });
        if (duplicate) throw new _nestjs_common__rspack_import_0.ConflictException('Request already sent');
        // optional: refuse for 24h after a decline (look for a DECLINED request me -> other with resolvedAt > now - 24h)
        let created;
        try {
            created = await this.prisma.friendRequest.create({
                data: {
                    fromId: me,
                    toId: other
                }
            });
        } catch (err) {
            if (err?.code === 'P2002') throw new _nestjs_common__rspack_import_0.ConflictException('Request already sent');
            throw err;
        }
        await this.notify([
            me,
            other
        ]);
        return {
            id: s(created.requestId),
            createdAt: created.createdAt.toISOString(),
            accepted: false
        };
    }
    // sender only: for anyone else the request does not exist
    async cancelFriendRequest(tag, requestId) {
        const me = await this.uid(tag);
        const request = await this.prisma.friendRequest.findFirst({
            where: {
                requestId: (0,_auth_check_service__rspack_import_3.parseId)(requestId, 'requestId'),
                fromId: me,
                status: 'PENDING'
            }
        });
        if (!request) throw new _nestjs_common__rspack_import_0.NotFoundException('Request not found');
        const { count } = await this.prisma.friendRequest.updateMany({
            where: {
                requestId: request.requestId,
                status: 'PENDING'
            },
            data: {
                status: 'CANCELLED',
                resolvedAt: new Date()
            }
        });
        if (count === 0) throw new _nestjs_common__rspack_import_0.ConflictException('Request already resolved');
        await this.notify([
            request.fromId,
            request.toId
        ]);
        return OK;
    }
    // recipient only. ChatService.addFriend already does the friendship rows (both ways) and the DM channel;
    // it is idempotent, so a retry after a failure is safe
    async acceptFriendRequest(tag, requestId) {
        const me = await this.uid(tag);
        const reqId = (0,_auth_check_service__rspack_import_3.parseId)(requestId, 'requestId');
        const request = await this.prisma.friendRequest.findFirst({
            where: {
                requestId: reqId,
                toId: me,
                status: 'PENDING'
            }
        });
        if (!request) throw new _nestjs_common__rspack_import_0.NotFoundException('Request not found');
        if (await this.blockedEitherWay(request.fromId, me)) throw new _nestjs_common__rspack_import_0.ForbiddenException('You cannot accept this request');
        const lo = request.fromId < me ? request.fromId : me;
        const hi = request.fromId < me ? me : request.fromId;
        await this.prisma.$transaction(async (tx)=>{
            const { count } = await tx.friendRequest.updateMany({
                where: {
                    requestId: request.requestId,
                    status: 'PENDING'
                },
                data: {
                    status: 'ACCEPTED',
                    resolvedAt: new Date()
                }
            });
            if (count === 0) throw new _nestjs_common__rspack_import_0.ConflictException('Request already resolved');
            await tx.friendship.upsert({
                where: {
                    userId_friendId: {
                        userId: me,
                        friendId: request.fromId
                    }
                },
                update: {},
                create: {
                    userId: me,
                    friendId: request.fromId
                }
            });
            await tx.friendship.upsert({
                where: {
                    userId_friendId: {
                        userId: request.fromId,
                        friendId: me
                    }
                },
                update: {},
                create: {
                    userId: request.fromId,
                    friendId: me
                }
            });
            const dm = await tx.directChannel.findUnique({
                where: {
                    userA_userB: {
                        userA: lo,
                        userB: hi
                    }
                }
            });
            if (!dm) {
                const created = await tx.directChannel.create({
                    data: {
                        userA: lo,
                        userB: hi
                    }
                });
                await tx.directChannelMember.createMany({
                    data: [
                        {
                            channelId: created.channelId,
                            userId: lo
                        },
                        {
                            channelId: created.channelId,
                            userId: hi
                        }
                    ]
                });
            }
        });
        await this.notify([
            request.fromId,
            me
        ]);
        return OK;
    }
    // recipient only: the sender is notified too, and their card returns to "Add friend"
    async declineFriendRequest(tag, requestId) {
        const me = await this.uid(tag);
        const request = await this.prisma.friendRequest.findFirst({
            where: {
                requestId: (0,_auth_check_service__rspack_import_3.parseId)(requestId, 'requestId'),
                toId: me,
                status: 'PENDING'
            }
        });
        if (!request) throw new _nestjs_common__rspack_import_0.NotFoundException('Request not found');
        const { count } = await this.prisma.friendRequest.updateMany({
            where: {
                requestId: request.requestId,
                status: 'PENDING'
            },
            data: {
                status: 'DECLINED',
                resolvedAt: new Date()
            }
        });
        if (count === 0) throw new _nestjs_common__rspack_import_0.ConflictException('Request already resolved');
        await this.notify([
            request.fromId,
            me
        ]);
        return OK;
    }
    // the DM channel and its history stay; assertFriends then refuses new DM traffic
    removeFriend(tag, userId) {
        return this.chat.removeFriend(tag, userId);
    }
    // ---------- blocks ----------
    // blocking deletes the friendship, and every DM route in ChatService starts with assertFriends,
    // so a blocked user cannot read or send DMs without any change there.
    async getBlocked(tag) {
        const me = await this.uid(tag);
        const rows = await this.prisma.block.findMany({
            where: {
                blockerId: me
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        const users = await this.publicUsers(rows.map((r)=>r.blockedId));
        return rows.flatMap((r)=>users.has(r.blockedId) ? [
                users.get(r.blockedId)
            ] : []);
    }
    async blockUser(tag, userId) {
        const me = await this.uid(tag);
        const other = await this.target(userId);
        if (other === me) throw new _nestjs_common__rspack_import_0.BadRequestException('Cannot block self');
        await this.prisma.$transaction([
            this.prisma.block.upsert({
                where: {
                    blockerId_blockedId: {
                        blockerId: me,
                        blockedId: other
                    }
                },
                update: {},
                create: {
                    blockerId: me,
                    blockedId: other
                }
            }),
            this.prisma.friendship.deleteMany({
                where: {
                    OR: [
                        {
                            userId: me,
                            friendId: other
                        },
                        {
                            userId: other,
                            friendId: me
                        }
                    ]
                }
            }),
            this.prisma.friendRequest.updateMany({
                where: {
                    status: 'PENDING',
                    OR: [
                        {
                            fromId: me,
                            toId: other
                        },
                        {
                            fromId: other,
                            toId: me
                        }
                    ]
                },
                data: {
                    status: 'CANCELLED',
                    resolvedAt: new Date()
                }
            })
        ]);
        await this.notify([
            me,
            other
        ]);
        return OK;
    }
    async unblockUser(tag, userId) {
        const me = await this.uid(tag);
        const other = (0,_auth_check_service__rspack_import_3.parseId)(userId, 'userId');
        await this.prisma.block.deleteMany({
            where: {
                blockerId: me,
                blockedId: other
            }
        }); // idempotent
        await this.notify([
            me
        ]);
        return OK;
    }
    // ---------- collective: update + members ----------
    async ownedGuild(tag, collectiveId) {
        const me = await this.uid(tag);
        const guildId = (0,_auth_check_service__rspack_import_3.parseId)(collectiveId, 'collectiveId');
        const guild = await this.prisma.guild.findUnique({
            where: {
                guildId
            }
        });
        if (!guild) throw new _nestjs_common__rspack_import_0.NotFoundException('Collective not found');
        const member = await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId,
                    userId: me
                }
            }
        });
        if (!member) throw new _nestjs_common__rspack_import_0.ForbiddenException('Not a member of this collective');
        if (guild.ownerId !== me) throw new _nestjs_common__rspack_import_0.ForbiddenException('Only the owner can do this');
        return {
            me,
            guild
        };
    }
    async memberIds(guildId) {
        const rows = await this.prisma.member.findMany({
            where: {
                guildId
            },
            select: {
                userId: true
            }
        });
        return rows.map((r)=>r.userId);
    }
    // same shape as ChatService.shapeCollective
    shapeCollective(g) {
        return {
            id: s(g.guildId),
            name: g.name,
            iconUrl: g.iconUrl ?? null,
            ownerId: s(g.ownerId),
            memberCount: g.memberCount,
            maxMembers: MAX_MEMBERS
        };
    }
    async updateCollective(tag, collectiveId, name) {
        const { guild } = await this.ownedGuild(tag, collectiveId);
        const clean = String(name ?? '').trim();
        if (!clean || clean.length > 50) throw new _nestjs_common__rspack_import_0.BadRequestException('Collective name must be 1-50 characters');
        const updated = await this.prisma.guild.update({
            where: {
                guildId: guild.guildId
            },
            data: {
                name: clean
            }
        });
        await this.notify(await this.memberIds(guild.guildId));
        return this.shapeCollective(updated);
    }
    async removeCollectiveMember(tag, collectiveId, userId) {
        const { me, guild } = await this.ownedGuild(tag, collectiveId);
        const other = (0,_auth_check_service__rspack_import_3.parseId)(userId, 'userId');
        if (other === guild.ownerId) throw new _nestjs_common__rspack_import_0.BadRequestException('The owner cannot be removed. Delete the collective instead.');
        await this.prisma.$transaction(async (tx)=>{
            const removed = await tx.member.deleteMany({
                where: {
                    guildId: guild.guildId,
                    userId: other
                }
            });
            if (removed.count === 0) throw new _nestjs_common__rspack_import_0.NotFoundException('Not a member');
            await tx.guild.updateMany({
                where: {
                    guildId: guild.guildId,
                    memberCount: {
                        gt: 0
                    }
                },
                data: {
                    memberCount: {
                        decrement: 1
                    }
                }
            });
            // kick = ban: the user can never rejoin via invite (joinByInvite checks this row)
            await tx.guildBan.upsert({
                where: {
                    guildId_userId: {
                        guildId: guild.guildId,
                        userId: other
                    }
                },
                create: {
                    guildId: guild.guildId,
                    userId: other,
                    bannedById: me
                },
                update: {
                    bannedById: me,
                    createdAt: new Date()
                }
            });
        });
        // the removed user is told too: their client fetches the collectives again and drops this one
        await this.notify([
            other,
            ...await this.memberIds(guild.guildId)
        ]);
        return OK;
    }
    async unbanCollectiveMember(tag, collectiveId, userId) {
        const { guild } = await this.ownedGuild(tag, collectiveId);
        const other = (0,_auth_check_service__rspack_import_3.parseId)(userId, 'userId');
        const removed = await this.prisma.guildBan.deleteMany({
            where: {
                guildId: guild.guildId,
                userId: other
            }
        });
        if (removed.count === 0) throw new _nestjs_common__rspack_import_0.NotFoundException('Not banned');
        await this.notify(await this.memberIds(guild.guildId));
        return OK;
    }
    async getCollectiveBans(tag, collectiveId) {
        const { guild } = await this.ownedGuild(tag, collectiveId);
        const bans = await this.prisma.guildBan.findMany({
            where: {
                guildId: guild.guildId
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        const users = await this.publicUsers(bans.map((b)=>b.userId));
        return bans.flatMap((b)=>users.has(b.userId) ? [
                {
                    ...users.get(b.userId),
                    createdAt: b.createdAt.toISOString(),
                    reason: b.reason
                }
            ] : []);
    }
    async setCollectiveMute(tag, collectiveId, userId, muted) {
        const { guild } = await this.ownedGuild(tag, collectiveId);
        const other = (0,_auth_check_service__rspack_import_3.parseId)(userId, 'userId');
        if (other === guild.ownerId) throw new _nestjs_common__rspack_import_0.BadRequestException('The owner cannot be muted');
        const member = await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId: guild.guildId,
                    userId: other
                }
            }
        });
        if (!member) throw new _nestjs_common__rspack_import_0.NotFoundException('Not a member');
        await this.prisma.member.update({
            where: {
                guildId_userId: {
                    guildId: guild.guildId,
                    userId: other
                }
            },
            data: {
                muted
            }
        });
        await this.notify(await this.memberIds(guild.guildId));
        return OK;
    }
    constructor(prisma, kafka, userCheck, presence, chat){
        _define_property(this, "prisma", void 0);
        _define_property(this, "kafka", void 0);
        _define_property(this, "userCheck", void 0);
        _define_property(this, "presence", void 0);
        _define_property(this, "chat", void 0);
        this.prisma = prisma;
        this.kafka = kafka;
        this.userCheck = userCheck;
        this.presence = presence;
        this.chat = chat;
    }
}
SocialService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prisma_service__rspack_import_1.PrismaService === "undefined" ? Object : _prisma_service__rspack_import_1.PrismaService,
        typeof _kafka_service__rspack_import_2.KafkaService === "undefined" ? Object : _kafka_service__rspack_import_2.KafkaService,
        typeof _auth_check_service__rspack_import_3.UserCheckService === "undefined" ? Object : _auth_check_service__rspack_import_3.UserCheckService,
        typeof _presence_reader_service__rspack_import_4.PresenceReader === "undefined" ? Object : _presence_reader_service__rspack_import_4.PresenceReader,
        typeof _chat_service__rspack_import_5.ChatService === "undefined" ? Object : _chat_service__rspack_import_5.ChatService
    ])
], SocialService);


},
24(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  UserTag: () => (UserTag)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);

const UserTag = (0,_nestjs_common__rspack_import_0.createParamDecorator)((_data, ctx)=>{
    const request = ctx.switchToHttp().getRequest();
    const raw = request.headers['x-user-tag'];
    const tag = (Array.isArray(raw) ? raw[0] : raw)?.trim();
    if (!tag) {
        throw new _nestjs_common__rspack_import_0.UnauthorizedException('x-user-tag header is required');
    }
    return tag;
});


},
9(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  $Enums: () => (/* reexport module object */ _enums__rspack_import_2),
  ChannelType: () => (/* reexport safe */ _enums__rspack_import_2.ChannelType),
  FriendRequestStatus: () => (/* reexport safe */ _enums__rspack_import_2.FriendRequestStatus),
  Prisma: () => (/* reexport module object */ _internal_prismaNamespace__rspack_import_1),
  PrismaClient: () => (PrismaClient)
});
/* import */ var _internal_class__rspack_import_0 = __webpack_require__(10);
/* import */ var _internal_prismaNamespace__rspack_import_1 = __webpack_require__(12);
/* import */ var _enums__rspack_import_2 = __webpack_require__(13);
/* !!! This is code generated by Prisma. Do not edit directly. !!! */ /* eslint-disable */ // biome-ignore-all lint: generated file
// @ts-nocheck 
/*
 * This file should be your main import to use Prisma. Through it you get access to all the models, enums, and input types.
 * If you're looking for something you can import in the client-side of your application, please refer to the `browser.ts` file instead.
 *
 * 🟢 You can import this file directly.
 */ 



/**
 * ## Prisma Client
 * 
 * Type-safe database client for TypeScript
 * @example
 * ```
 * const prisma = new PrismaClient({
 *   adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
 * })
 * // Fetch zero or more Users
 * const users = await prisma.user.findMany()
 * ```
 * 
 * Read more in our [docs](https://pris.ly/d/client).
 */ const PrismaClient = _internal_class__rspack_import_0.getPrismaClientClass();



},
13(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  ChannelType: () => (ChannelType),
  FriendRequestStatus: () => (FriendRequestStatus)
});
/* !!! This is code generated by Prisma. Do not edit directly. !!! */ /* eslint-disable */ // biome-ignore-all lint: generated file
// @ts-nocheck 
/*
* This file exports all enum related types from the schema.
*
* 🟢 You can import this file directly.
*/ const ChannelType = {
    TEXT: 'TEXT',
    VOICE: 'VOICE',
    CATEGORY: 'CATEGORY'
};
const FriendRequestStatus = {
    PENDING: 'PENDING',
    ACCEPTED: 'ACCEPTED',
    DECLINED: 'DECLINED',
    CANCELLED: 'CANCELLED'
};


},
10(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  getPrismaClientClass: () => (getPrismaClientClass)
});
/* import */ var _prisma_client_runtime_client__rspack_import_0 = __webpack_require__(11);
/* import */ var _prisma_client_runtime_client__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_prisma_client_runtime_client__rspack_import_0);
/* !!! This is code generated by Prisma. Do not edit directly. !!! */ /* eslint-disable */ // biome-ignore-all lint: generated file
// @ts-nocheck 
/*
 * WARNING: This is an internal file that is subject to change!
 *
 * 🛑 Under no circumstances should you import this file directly! 🛑
 *
 * Please import the `PrismaClient` class from the `client.ts` file instead.
 */ 
const config = {
    "previewFeatures": [],
    "clientVersion": "7.10.0",
    "engineVersion": "0edf323efd1d98336f3f0a68684b56f689b900d3",
    "activeProvider": "postgresql",
    "inlineSchema": "generator client {\n  provider            = \"prisma-client\"\n  output              = \"../../../services/chat_system/src/generated/prisma\"\n  moduleFormat        = \"cjs\"\n  importFileExtension = \"\"\n}\n\ndatasource db {\n  provider = \"postgresql\"\n  schemas  = [\"chat\"]\n}\n\nenum ChannelType {\n  TEXT\n  VOICE\n  CATEGORY\n\n  @@schema(\"chat\")\n}\n\nenum FriendRequestStatus {\n  PENDING\n  ACCEPTED\n  DECLINED\n  CANCELLED\n\n  @@schema(\"chat\")\n}\n\nmodel User {\n  userId          BigInt                @id @default(autoincrement()) @map(\"user_id\")\n  userTagId       String?               @unique @map(\"user_tag_id\")\n  username        String                @unique\n  avatarUrl       String?               @map(\"avatar_url\")\n  roleTitle       String?               @map(\"role_title\")\n  currentActivity String?               @map(\"current_activity\")\n  lastPresence    String?               @map(\"last_presence\")\n  guilds          Guild[]               @relation(\"GuildOwner\")\n  members         Member[]\n  messages        Message[]\n  reactions       Reaction[]\n  friendships     Friendship[]          @relation(\"FriendshipUser\")\n  friendOf        Friendship[]          @relation(\"FriendshipFriend\")\n  dmChannels      DirectChannelMember[]\n  invitesCreated  Invite[]\n\n  requestsSent     FriendRequest[] @relation(\"RequestFrom\")\n  requestsReceived FriendRequest[] @relation(\"RequestTo\")\n  blocksMade       Block[]         @relation(\"BlockMaker\")\n  blocksReceived   Block[]         @relation(\"BlockTarget\")\n\n  bansReceived GuildBan[] @relation(\"BanTarget\")\n  bansIssued   GuildBan[] @relation(\"BanIssuer\")\n\n  @@map(\"user\")\n  @@schema(\"chat\")\n}\n\nmodel Guild {\n  guildId     BigInt     @id @default(autoincrement()) @map(\"guild_id\")\n  name        String\n  iconUrl     String?    @map(\"icon_url\")\n  ownerId     BigInt     @map(\"owner_id\")\n  memberCount Int        @default(0) @map(\"member_count\")\n  owner       User       @relation(\"GuildOwner\", fields: [ownerId], references: [userId])\n  channels    Channel[]\n  members     Member[]\n  roles       Role[]\n  invites     Invite[]\n  bans        GuildBan[]\n\n  @@index([ownerId])\n  @@map(\"guild\")\n  @@schema(\"chat\")\n}\n\nmodel GuildBan {\n  guildId    BigInt   @map(\"guild_id\")\n  userId     BigInt   @map(\"user_id\")\n  bannedById BigInt   @map(\"banned_by_id\")\n  reason     String?\n  createdAt  DateTime @default(now()) @map(\"created_at\")\n  guild      Guild    @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  user       User     @relation(\"BanTarget\", fields: [userId], references: [userId], onDelete: Cascade)\n  bannedBy   User     @relation(\"BanIssuer\", fields: [bannedById], references: [userId])\n\n  @@id([guildId, userId])\n  @@index([userId])\n  @@map(\"guild_ban\")\n  @@schema(\"chat\")\n}\n\n// Owns the sequence chat.channel_channel_id_seq.\n// DirectChannel reuses it: one id space for rooms and DMs.\nmodel Channel {\n  channelId  BigInt      @id @default(autoincrement()) @map(\"channel_id\")\n  guildId    BigInt      @map(\"guild_id\")\n  name       String\n  topic      String?\n  icon       String?\n  capacity   Int         @default(100)\n  type       ChannelType @default(TEXT)\n  categoryId BigInt?     @map(\"category_id\")\n  position   Int         @default(0)\n  guild      Guild       @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  category   Channel?    @relation(\"Category\", fields: [categoryId], references: [channelId], onDelete: SetNull)\n  children   Channel[]   @relation(\"Category\")\n  messages   Message[]   @relation(\"ChannelMessages\")\n\n  @@index([guildId, position])\n  @@map(\"channel\")\n  @@schema(\"chat\")\n}\n\nmodel Member {\n  guildId        BigInt   @map(\"guild_id\")\n  userId         BigInt   @map(\"user_id\")\n  nickname       String?\n  roleIds        Json     @default(\"[]\") @map(\"role_ids\")\n  muted          Boolean  @default(false)\n  joinedAt       DateTime @default(now()) @map(\"joined_at\")\n  voiceChannelId BigInt?  @map(\"voice_channel_id\")\n  guild          Guild    @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  user           User     @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@id([guildId, userId])\n  @@index([userId])\n  @@map(\"member\")\n  @@schema(\"chat\")\n}\n\nmodel Role {\n  roleId      BigInt @id @default(autoincrement()) @map(\"role_id\")\n  guildId     BigInt @map(\"guild_id\")\n  name        String\n  permissions BigInt @default(0)\n  position    Int    @default(0)\n  guild       Guild  @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n\n  @@index([guildId])\n  @@map(\"role\")\n  @@schema(\"chat\")\n}\n\nmodel Message {\n  messageId   BigInt    @id @default(autoincrement()) @map(\"message_id\")\n  channelId   BigInt?   @map(\"channel_id\")\n  dmChannelId BigInt?   @map(\"dm_channel_id\")\n  authorId    BigInt    @map(\"author_id\")\n  content     String\n  embeds      Json?\n  replyToId   BigInt?   @map(\"reply_to_id\")\n  createdAt   DateTime  @default(now()) @map(\"created_at\")\n  editedAt    DateTime? @map(\"edited_at\")\n\n  channel   Channel?       @relation(\"ChannelMessages\", fields: [channelId], references: [channelId], onDelete: Cascade, map: \"message_channel_id_fkey\")\n  dmChannel DirectChannel? @relation(\"DmChannelMessages\", fields: [dmChannelId], references: [channelId], onDelete: Cascade, map: \"message_dm_channel_id_fkey\")\n  author    User           @relation(fields: [authorId], references: [userId])\n  replyTo   Message?       @relation(\"MessageReply\", fields: [replyToId], references: [messageId], onDelete: SetNull)\n  replies   Message[]      @relation(\"MessageReply\")\n  reactions Reaction[]\n  files     File[]\n\n  @@index([channelId, messageId])\n  @@index([dmChannelId, messageId])\n  @@index([replyToId])\n  @@map(\"message\")\n  @@schema(\"chat\")\n}\n\nmodel Reaction {\n  reactionId BigInt   @id @default(autoincrement()) @map(\"reaction_id\")\n  messageId  BigInt   @map(\"message_id\")\n  userId     BigInt   @map(\"user_id\")\n  emoji      String\n  createdAt  DateTime @default(now()) @map(\"created_at\")\n  message    Message  @relation(fields: [messageId], references: [messageId], onDelete: Cascade)\n  user       User     @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@unique([messageId, userId, emoji])\n  @@index([messageId])\n  @@map(\"reaction\")\n  @@schema(\"chat\")\n}\n\nmodel File {\n  fileId    BigInt  @id @default(autoincrement()) @map(\"file_id\")\n  messageId BigInt  @map(\"message_id\")\n  name      String\n  size      Int\n  type      String\n  path      String\n  message   Message @relation(fields: [messageId], references: [messageId], onDelete: Cascade)\n\n  @@index([messageId])\n  @@map(\"file\")\n  @@schema(\"chat\")\n}\n\nmodel Friendship {\n  userId    BigInt   @map(\"user_id\")\n  friendId  BigInt   @map(\"friend_id\")\n  createdAt DateTime @default(now()) @map(\"created_at\")\n  user      User     @relation(\"FriendshipUser\", fields: [userId], references: [userId], onDelete: Cascade)\n  friend    User     @relation(\"FriendshipFriend\", fields: [friendId], references: [userId], onDelete: Cascade)\n\n  @@id([userId, friendId])\n  @@index([friendId])\n  @@map(\"friendship\")\n  @@schema(\"chat\")\n}\n\nmodel FriendRequest {\n  requestId  BigInt              @id @default(autoincrement()) @map(\"request_id\")\n  fromId     BigInt              @map(\"from_id\")\n  toId       BigInt              @map(\"to_id\")\n  status     FriendRequestStatus @default(PENDING)\n  createdAt  DateTime            @default(now()) @map(\"created_at\")\n  resolvedAt DateTime?           @map(\"resolved_at\")\n  from       User                @relation(\"RequestFrom\", fields: [fromId], references: [userId], onDelete: Cascade)\n  to         User                @relation(\"RequestTo\", fields: [toId], references: [userId], onDelete: Cascade)\n\n  @@index([toId, status])\n  @@index([fromId, status])\n  @@map(\"friend_request\")\n  @@schema(\"chat\")\n}\n\nmodel Block {\n  blockerId BigInt   @map(\"blocker_id\")\n  blockedId BigInt   @map(\"blocked_id\")\n  createdAt DateTime @default(now()) @map(\"created_at\")\n  blocker   User     @relation(\"BlockMaker\", fields: [blockerId], references: [userId], onDelete: Cascade)\n  blocked   User     @relation(\"BlockTarget\", fields: [blockedId], references: [userId], onDelete: Cascade)\n\n  @@id([blockerId, blockedId])\n  @@index([blockedId])\n  @@map(\"block\")\n  @@schema(\"chat\")\n}\n\nmodel Invite {\n  inviteId    BigInt    @id @default(autoincrement()) @map(\"invite_id\")\n  guildId     BigInt    @map(\"guild_id\")\n  code        String    @unique\n  createdById BigInt    @map(\"created_by_id\")\n  createdAt   DateTime  @default(now()) @map(\"created_at\")\n  expiresAt   DateTime? @map(\"expires_at\")\n  guild       Guild     @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  createdBy   User      @relation(fields: [createdById], references: [userId])\n  usedAt      DateTime? @map(\"used_at\")\n\n  @@index([guildId])\n  @@map(\"invite\")\n  @@schema(\"chat\")\n}\n\n// Shares chat.channel_channel_id_seq with Channel.\n// userA < userB always (pair uniqueness).\nmodel DirectChannel {\n  channelId BigInt                @id @default(dbgenerated(\"nextval('chat.channel_channel_id_seq'::regclass)\")) @map(\"channel_id\")\n  userA     BigInt                @map(\"user_a\")\n  userB     BigInt                @map(\"user_b\")\n  createdAt DateTime              @default(now()) @map(\"created_at\")\n  members   DirectChannelMember[]\n  messages  Message[]             @relation(\"DmChannelMessages\")\n\n  @@unique([userA, userB])\n  @@map(\"direct_channel\")\n  @@schema(\"chat\")\n}\n\nmodel DirectChannelMember {\n  channelId         BigInt        @map(\"channel_id\")\n  userId            BigInt        @map(\"user_id\")\n  lastReadMessageId BigInt?       @map(\"last_read_message_id\")\n  channel           DirectChannel @relation(fields: [channelId], references: [channelId], onDelete: Cascade)\n  user              User          @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@id([channelId, userId])\n  @@index([userId])\n  @@index([channelId])\n  @@map(\"direct_channel_member\")\n  @@schema(\"chat\")\n}\n",
    "runtimeDataModel": {
        "models": {},
        "enums": {},
        "types": {}
    },
    "parameterizationSchema": {
        "strings": [],
        "graph": ""
    }
};
config.runtimeDataModel = JSON.parse("{\"models\":{\"User\":{\"fields\":[{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"userTagId\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"user_tag_id\"},{\"name\":\"username\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"avatarUrl\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"avatar_url\"},{\"name\":\"roleTitle\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"role_title\"},{\"name\":\"currentActivity\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"current_activity\"},{\"name\":\"lastPresence\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"last_presence\"},{\"name\":\"guilds\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildOwner\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"Member\",\"relationName\":\"MemberToUser\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageToUser\"},{\"name\":\"reactions\",\"kind\":\"object\",\"type\":\"Reaction\",\"relationName\":\"ReactionToUser\"},{\"name\":\"friendships\",\"kind\":\"object\",\"type\":\"Friendship\",\"relationName\":\"FriendshipUser\"},{\"name\":\"friendOf\",\"kind\":\"object\",\"type\":\"Friendship\",\"relationName\":\"FriendshipFriend\"},{\"name\":\"dmChannels\",\"kind\":\"object\",\"type\":\"DirectChannelMember\",\"relationName\":\"DirectChannelMemberToUser\"},{\"name\":\"invitesCreated\",\"kind\":\"object\",\"type\":\"Invite\",\"relationName\":\"InviteToUser\"},{\"name\":\"requestsSent\",\"kind\":\"object\",\"type\":\"FriendRequest\",\"relationName\":\"RequestFrom\"},{\"name\":\"requestsReceived\",\"kind\":\"object\",\"type\":\"FriendRequest\",\"relationName\":\"RequestTo\"},{\"name\":\"blocksMade\",\"kind\":\"object\",\"type\":\"Block\",\"relationName\":\"BlockMaker\"},{\"name\":\"blocksReceived\",\"kind\":\"object\",\"type\":\"Block\",\"relationName\":\"BlockTarget\"},{\"name\":\"bansReceived\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"BanTarget\"},{\"name\":\"bansIssued\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"BanIssuer\"}],\"dbName\":\"user\",\"schema\":\"chat\"},\"Guild\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"iconUrl\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"icon_url\"},{\"name\":\"ownerId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"owner_id\"},{\"name\":\"memberCount\",\"kind\":\"scalar\",\"type\":\"Int\",\"dbName\":\"member_count\"},{\"name\":\"owner\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"GuildOwner\"},{\"name\":\"channels\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"ChannelToGuild\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"Member\",\"relationName\":\"GuildToMember\"},{\"name\":\"roles\",\"kind\":\"object\",\"type\":\"Role\",\"relationName\":\"GuildToRole\"},{\"name\":\"invites\",\"kind\":\"object\",\"type\":\"Invite\",\"relationName\":\"GuildToInvite\"},{\"name\":\"bans\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"GuildToGuildBan\"}],\"dbName\":\"guild\",\"schema\":\"chat\"},\"GuildBan\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"bannedById\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"banned_by_id\"},{\"name\":\"reason\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToGuildBan\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BanTarget\"},{\"name\":\"bannedBy\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BanIssuer\"}],\"dbName\":\"guild_ban\",\"schema\":\"chat\"},\"Channel\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"topic\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"icon\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"capacity\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"type\",\"kind\":\"enum\",\"type\":\"ChannelType\"},{\"name\":\"categoryId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"category_id\"},{\"name\":\"position\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"ChannelToGuild\"},{\"name\":\"category\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"Category\"},{\"name\":\"children\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"Category\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"ChannelMessages\"}],\"dbName\":\"channel\",\"schema\":\"chat\"},\"Member\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"nickname\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"roleIds\",\"kind\":\"scalar\",\"type\":\"Json\",\"dbName\":\"role_ids\"},{\"name\":\"muted\",\"kind\":\"scalar\",\"type\":\"Boolean\"},{\"name\":\"joinedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"joined_at\"},{\"name\":\"voiceChannelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"voice_channel_id\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToMember\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"MemberToUser\"}],\"dbName\":\"member\",\"schema\":\"chat\"},\"Role\":{\"fields\":[{\"name\":\"roleId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"role_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"permissions\",\"kind\":\"scalar\",\"type\":\"BigInt\"},{\"name\":\"position\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToRole\"}],\"dbName\":\"role\",\"schema\":\"chat\"},\"Message\":{\"fields\":[{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"dmChannelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"dm_channel_id\"},{\"name\":\"authorId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"author_id\"},{\"name\":\"content\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"embeds\",\"kind\":\"scalar\",\"type\":\"Json\"},{\"name\":\"replyToId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"reply_to_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"editedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"edited_at\"},{\"name\":\"channel\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"ChannelMessages\"},{\"name\":\"dmChannel\",\"kind\":\"object\",\"type\":\"DirectChannel\",\"relationName\":\"DmChannelMessages\"},{\"name\":\"author\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"MessageToUser\"},{\"name\":\"replyTo\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageReply\"},{\"name\":\"replies\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageReply\"},{\"name\":\"reactions\",\"kind\":\"object\",\"type\":\"Reaction\",\"relationName\":\"MessageToReaction\"},{\"name\":\"files\",\"kind\":\"object\",\"type\":\"File\",\"relationName\":\"FileToMessage\"}],\"dbName\":\"message\",\"schema\":\"chat\"},\"Reaction\":{\"fields\":[{\"name\":\"reactionId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"reaction_id\"},{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"emoji\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"message\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageToReaction\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"ReactionToUser\"}],\"dbName\":\"reaction\",\"schema\":\"chat\"},\"File\":{\"fields\":[{\"name\":\"fileId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"file_id\"},{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"size\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"type\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"path\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"message\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"FileToMessage\"}],\"dbName\":\"file\",\"schema\":\"chat\"},\"Friendship\":{\"fields\":[{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"friendId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"friend_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"FriendshipUser\"},{\"name\":\"friend\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"FriendshipFriend\"}],\"dbName\":\"friendship\",\"schema\":\"chat\"},\"FriendRequest\":{\"fields\":[{\"name\":\"requestId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"request_id\"},{\"name\":\"fromId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"from_id\"},{\"name\":\"toId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"to_id\"},{\"name\":\"status\",\"kind\":\"enum\",\"type\":\"FriendRequestStatus\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"resolvedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"resolved_at\"},{\"name\":\"from\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"RequestFrom\"},{\"name\":\"to\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"RequestTo\"}],\"dbName\":\"friend_request\",\"schema\":\"chat\"},\"Block\":{\"fields\":[{\"name\":\"blockerId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"blocker_id\"},{\"name\":\"blockedId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"blocked_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"blocker\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BlockMaker\"},{\"name\":\"blocked\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BlockTarget\"}],\"dbName\":\"block\",\"schema\":\"chat\"},\"Invite\":{\"fields\":[{\"name\":\"inviteId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"invite_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"code\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdById\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"created_by_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"expiresAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"expires_at\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToInvite\"},{\"name\":\"createdBy\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"InviteToUser\"},{\"name\":\"usedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"used_at\"}],\"dbName\":\"invite\",\"schema\":\"chat\"},\"DirectChannel\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"userA\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_a\"},{\"name\":\"userB\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_b\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"DirectChannelMember\",\"relationName\":\"DirectChannelToDirectChannelMember\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"DmChannelMessages\"}],\"dbName\":\"direct_channel\",\"schema\":\"chat\"},\"DirectChannelMember\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"lastReadMessageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"last_read_message_id\"},{\"name\":\"channel\",\"kind\":\"object\",\"type\":\"DirectChannel\",\"relationName\":\"DirectChannelToDirectChannelMember\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"DirectChannelMemberToUser\"}],\"dbName\":\"direct_channel_member\",\"schema\":\"chat\"}},\"enums\":{},\"types\":{}}");
config.parameterizationSchema = {
    strings: JSON.parse("[\"where\",\"orderBy\",\"cursor\",\"owner\",\"guild\",\"category\",\"children\",\"channel\",\"user\",\"members\",\"messages\",\"_count\",\"dmChannel\",\"author\",\"replyTo\",\"replies\",\"message\",\"reactions\",\"files\",\"channels\",\"roles\",\"createdBy\",\"invites\",\"bannedBy\",\"bans\",\"guilds\",\"friend\",\"friendships\",\"friendOf\",\"dmChannels\",\"invitesCreated\",\"from\",\"to\",\"requestsSent\",\"requestsReceived\",\"blocker\",\"blocked\",\"blocksMade\",\"blocksReceived\",\"bansReceived\",\"bansIssued\",\"User.findUnique\",\"User.findUniqueOrThrow\",\"User.findFirst\",\"User.findFirstOrThrow\",\"User.findMany\",\"data\",\"User.createOne\",\"User.createMany\",\"User.createManyAndReturn\",\"User.updateOne\",\"User.updateMany\",\"User.updateManyAndReturn\",\"create\",\"update\",\"User.upsertOne\",\"User.deleteOne\",\"User.deleteMany\",\"having\",\"_avg\",\"_sum\",\"_min\",\"_max\",\"User.groupBy\",\"User.aggregate\",\"Guild.findUnique\",\"Guild.findUniqueOrThrow\",\"Guild.findFirst\",\"Guild.findFirstOrThrow\",\"Guild.findMany\",\"Guild.createOne\",\"Guild.createMany\",\"Guild.createManyAndReturn\",\"Guild.updateOne\",\"Guild.updateMany\",\"Guild.updateManyAndReturn\",\"Guild.upsertOne\",\"Guild.deleteOne\",\"Guild.deleteMany\",\"Guild.groupBy\",\"Guild.aggregate\",\"GuildBan.findUnique\",\"GuildBan.findUniqueOrThrow\",\"GuildBan.findFirst\",\"GuildBan.findFirstOrThrow\",\"GuildBan.findMany\",\"GuildBan.createOne\",\"GuildBan.createMany\",\"GuildBan.createManyAndReturn\",\"GuildBan.updateOne\",\"GuildBan.updateMany\",\"GuildBan.updateManyAndReturn\",\"GuildBan.upsertOne\",\"GuildBan.deleteOne\",\"GuildBan.deleteMany\",\"GuildBan.groupBy\",\"GuildBan.aggregate\",\"Channel.findUnique\",\"Channel.findUniqueOrThrow\",\"Channel.findFirst\",\"Channel.findFirstOrThrow\",\"Channel.findMany\",\"Channel.createOne\",\"Channel.createMany\",\"Channel.createManyAndReturn\",\"Channel.updateOne\",\"Channel.updateMany\",\"Channel.updateManyAndReturn\",\"Channel.upsertOne\",\"Channel.deleteOne\",\"Channel.deleteMany\",\"Channel.groupBy\",\"Channel.aggregate\",\"Member.findUnique\",\"Member.findUniqueOrThrow\",\"Member.findFirst\",\"Member.findFirstOrThrow\",\"Member.findMany\",\"Member.createOne\",\"Member.createMany\",\"Member.createManyAndReturn\",\"Member.updateOne\",\"Member.updateMany\",\"Member.updateManyAndReturn\",\"Member.upsertOne\",\"Member.deleteOne\",\"Member.deleteMany\",\"Member.groupBy\",\"Member.aggregate\",\"Role.findUnique\",\"Role.findUniqueOrThrow\",\"Role.findFirst\",\"Role.findFirstOrThrow\",\"Role.findMany\",\"Role.createOne\",\"Role.createMany\",\"Role.createManyAndReturn\",\"Role.updateOne\",\"Role.updateMany\",\"Role.updateManyAndReturn\",\"Role.upsertOne\",\"Role.deleteOne\",\"Role.deleteMany\",\"Role.groupBy\",\"Role.aggregate\",\"Message.findUnique\",\"Message.findUniqueOrThrow\",\"Message.findFirst\",\"Message.findFirstOrThrow\",\"Message.findMany\",\"Message.createOne\",\"Message.createMany\",\"Message.createManyAndReturn\",\"Message.updateOne\",\"Message.updateMany\",\"Message.updateManyAndReturn\",\"Message.upsertOne\",\"Message.deleteOne\",\"Message.deleteMany\",\"Message.groupBy\",\"Message.aggregate\",\"Reaction.findUnique\",\"Reaction.findUniqueOrThrow\",\"Reaction.findFirst\",\"Reaction.findFirstOrThrow\",\"Reaction.findMany\",\"Reaction.createOne\",\"Reaction.createMany\",\"Reaction.createManyAndReturn\",\"Reaction.updateOne\",\"Reaction.updateMany\",\"Reaction.updateManyAndReturn\",\"Reaction.upsertOne\",\"Reaction.deleteOne\",\"Reaction.deleteMany\",\"Reaction.groupBy\",\"Reaction.aggregate\",\"File.findUnique\",\"File.findUniqueOrThrow\",\"File.findFirst\",\"File.findFirstOrThrow\",\"File.findMany\",\"File.createOne\",\"File.createMany\",\"File.createManyAndReturn\",\"File.updateOne\",\"File.updateMany\",\"File.updateManyAndReturn\",\"File.upsertOne\",\"File.deleteOne\",\"File.deleteMany\",\"File.groupBy\",\"File.aggregate\",\"Friendship.findUnique\",\"Friendship.findUniqueOrThrow\",\"Friendship.findFirst\",\"Friendship.findFirstOrThrow\",\"Friendship.findMany\",\"Friendship.createOne\",\"Friendship.createMany\",\"Friendship.createManyAndReturn\",\"Friendship.updateOne\",\"Friendship.updateMany\",\"Friendship.updateManyAndReturn\",\"Friendship.upsertOne\",\"Friendship.deleteOne\",\"Friendship.deleteMany\",\"Friendship.groupBy\",\"Friendship.aggregate\",\"FriendRequest.findUnique\",\"FriendRequest.findUniqueOrThrow\",\"FriendRequest.findFirst\",\"FriendRequest.findFirstOrThrow\",\"FriendRequest.findMany\",\"FriendRequest.createOne\",\"FriendRequest.createMany\",\"FriendRequest.createManyAndReturn\",\"FriendRequest.updateOne\",\"FriendRequest.updateMany\",\"FriendRequest.updateManyAndReturn\",\"FriendRequest.upsertOne\",\"FriendRequest.deleteOne\",\"FriendRequest.deleteMany\",\"FriendRequest.groupBy\",\"FriendRequest.aggregate\",\"Block.findUnique\",\"Block.findUniqueOrThrow\",\"Block.findFirst\",\"Block.findFirstOrThrow\",\"Block.findMany\",\"Block.createOne\",\"Block.createMany\",\"Block.createManyAndReturn\",\"Block.updateOne\",\"Block.updateMany\",\"Block.updateManyAndReturn\",\"Block.upsertOne\",\"Block.deleteOne\",\"Block.deleteMany\",\"Block.groupBy\",\"Block.aggregate\",\"Invite.findUnique\",\"Invite.findUniqueOrThrow\",\"Invite.findFirst\",\"Invite.findFirstOrThrow\",\"Invite.findMany\",\"Invite.createOne\",\"Invite.createMany\",\"Invite.createManyAndReturn\",\"Invite.updateOne\",\"Invite.updateMany\",\"Invite.updateManyAndReturn\",\"Invite.upsertOne\",\"Invite.deleteOne\",\"Invite.deleteMany\",\"Invite.groupBy\",\"Invite.aggregate\",\"DirectChannel.findUnique\",\"DirectChannel.findUniqueOrThrow\",\"DirectChannel.findFirst\",\"DirectChannel.findFirstOrThrow\",\"DirectChannel.findMany\",\"DirectChannel.createOne\",\"DirectChannel.createMany\",\"DirectChannel.createManyAndReturn\",\"DirectChannel.updateOne\",\"DirectChannel.updateMany\",\"DirectChannel.updateManyAndReturn\",\"DirectChannel.upsertOne\",\"DirectChannel.deleteOne\",\"DirectChannel.deleteMany\",\"DirectChannel.groupBy\",\"DirectChannel.aggregate\",\"DirectChannelMember.findUnique\",\"DirectChannelMember.findUniqueOrThrow\",\"DirectChannelMember.findFirst\",\"DirectChannelMember.findFirstOrThrow\",\"DirectChannelMember.findMany\",\"DirectChannelMember.createOne\",\"DirectChannelMember.createMany\",\"DirectChannelMember.createManyAndReturn\",\"DirectChannelMember.updateOne\",\"DirectChannelMember.updateMany\",\"DirectChannelMember.updateManyAndReturn\",\"DirectChannelMember.upsertOne\",\"DirectChannelMember.deleteOne\",\"DirectChannelMember.deleteMany\",\"DirectChannelMember.groupBy\",\"DirectChannelMember.aggregate\",\"AND\",\"OR\",\"NOT\",\"channelId\",\"userId\",\"lastReadMessageId\",\"equals\",\"in\",\"notIn\",\"lt\",\"lte\",\"gt\",\"gte\",\"not\",\"userA\",\"userB\",\"createdAt\",\"userA_userB\",\"every\",\"some\",\"none\",\"inviteId\",\"guildId\",\"code\",\"createdById\",\"expiresAt\",\"usedAt\",\"contains\",\"startsWith\",\"endsWith\",\"blockerId\",\"blockedId\",\"requestId\",\"fromId\",\"toId\",\"FriendRequestStatus\",\"status\",\"resolvedAt\",\"friendId\",\"fileId\",\"messageId\",\"name\",\"size\",\"type\",\"path\",\"reactionId\",\"emoji\",\"dmChannelId\",\"authorId\",\"content\",\"embeds\",\"replyToId\",\"editedAt\",\"string_contains\",\"string_starts_with\",\"string_ends_with\",\"array_starts_with\",\"array_ends_with\",\"array_contains\",\"roleId\",\"permissions\",\"position\",\"nickname\",\"roleIds\",\"muted\",\"joinedAt\",\"voiceChannelId\",\"topic\",\"icon\",\"capacity\",\"ChannelType\",\"categoryId\",\"bannedById\",\"reason\",\"iconUrl\",\"ownerId\",\"memberCount\",\"userTagId\",\"username\",\"avatarUrl\",\"roleTitle\",\"currentActivity\",\"lastPresence\",\"blockerId_blockedId\",\"userId_friendId\",\"guildId_userId\",\"messageId_userId_emoji\",\"channelId_userId\",\"is\",\"isNot\",\"connectOrCreate\",\"upsert\",\"createMany\",\"set\",\"disconnect\",\"delete\",\"connect\",\"updateMany\",\"deleteMany\",\"increment\",\"decrement\",\"multiply\",\"divide\"]"),
    graph: "ngmcAfABGAkAAPYDACAKAADMAwAgEQAA9wMAIBkAAPUDACAbAAD4AwAgHAAA-AMAIB0AAMsDACAeAAD5AwAgIQAA-gMAICIAAPoDACAlAAD7AwAgJgAA-wMAICcAAPwDACAoAAD8AwAgoQIAAPIDADCiAgAAZAAQowIAAPIDADClAgQAAAAB7gIBAAAAAe8CAQAAAAHwAgEA8wMAIfECAQDzAwAh8gIBAPMDACHzAgEA8wMAIQEAAAABACAOAwAA_wMAIAkAAPYDACATAACfBAAgFAAAoQQAIBYAAPkDACAYAAD8AwAgoQIAAKAEADCiAgAAAwAQowIAAKAEADC3AgQAyQMAIcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhBwMAAPsHACAJAAD0BwAgEwAAgQgAIBQAAIIIACAWAAD3BwAgGAAA-gcAIOsCAACiBAAgDgMAAP8DACAJAAD2AwAgEwAAnwQAIBQAAKEEACAWAAD5AwAgGAAA_AMAIKECAACgBAAwogIAAAMAEKMCAACgBAAwtwIEAAAAAcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhAwAAAAMAIAEAAAQAMAIAAAUAIBAEAACHBAAgBQAAmQQAIAYAAJ8EACAKAADMAwAgoQIAAJ0EADCiAgAABwAQowIAAJ0EADCkAgQAyQMAIbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhBwQAAPwHACAFAAD_BwAgBgAAgQgAIAoAAIUFACDkAgAAogQAIOUCAACiBAAg6AIAAKIEACAQBAAAhwQAIAUAAJkEACAGAACfBAAgCgAAzAMAIKECAACdBAAwogIAAAcAEKMCAACdBAAwpAIEAAAAAbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhAwAAAAcAIAEAAAgAMAIAAAkAIAEAAAAHACADAAAABwAgAQAACAAwAgAACQAgEwcAAJkEACAMAACaBAAgDQAA_wMAIA4AAJsEACAPAADMAwAgEQAA9wMAIBIAAJwEACChAgAAlwQAMKICAAANABCjAgAAlwQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQwHAAD_BwAgDAAA_gcAIA0AAPsHACAOAAD9BwAgDwAAhQUAIBEAAPUHACASAACACAAgpAIAAKIEACDQAgAAogQAINMCAACiBAAg1AIAAKIEACDVAgAAogQAIBMHAACZBAAgDAAAmgQAIA0AAP8DACAOAACbBAAgDwAAzAMAIBEAAPcDACASAACcBAAgoQIAAJcEADCiAgAADQAQowIAAJcEADCkAgQAjwQAIbECQADKAwAhyQIEAAAAAdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQMAAAANACABAAAOADACAAAPACABAAAABwAgCQkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIQEAAAASACAIBwAAlgQAIAgAAP8DACChAgAAlQQAMKICAAAUABCjAgAAlQQAMKQCBADJAwAhpQIEAMkDACGmAgQAjwQAIQMHAAD-BwAgCAAA-wcAIKYCAACiBAAgCQcAAJYEACAIAAD_AwAgoQIAAJUEADCiAgAAFAAQowIAAJUEADCkAgQAyQMAIaUCBADJAwAhpgIEAI8EACH4AgAAlAQAIAMAAAAUACABAAAVADACAAAWACADAAAADQAgAQAADgAwAgAADwAgAQAAABQAIAEAAAANACABAAAADQAgAwAAAA0AIAEAAA4AMAIAAA8AIAoIAAD_AwAgEAAAkQQAIKECAACTBAAwogIAAB0AEKMCAACTBAAwpQIEAMkDACGxAkAAygMAIckCBADJAwAhzgIEAMkDACHPAgEA9AMAIQIIAAD7BwAgEAAA_QcAIAsIAAD_AwAgEAAAkQQAIKECAACTBAAwogIAAB0AEKMCAACTBAAwpQIEAMkDACGxAkAAygMAIckCBADJAwAhzgIEAAAAAc8CAQD0AwAh9wIAAJIEACADAAAAHQAgAQAAHgAwAgAAHwAgChAAAJEEACChAgAAkAQAMKICAAAhABCjAgAAkAQAMMgCBADJAwAhyQIEAMkDACHKAgEA9AMAIcsCAgCKBAAhzAIBAPQDACHNAgEA9AMAIQEQAAD9BwAgChAAAJEEACChAgAAkAQAMKICAAAhABCjAgAAkAQAMMgCBAAAAAHJAgQAyQMAIcoCAQD0AwAhywICAIoEACHMAgEA9AMAIc0CAQD0AwAhAwAAACEAIAEAACIAMAIAACMAIAEAAAANACABAAAAHQAgAQAAACEAIAEAAAAHACABAAAADQAgDAQAAIcEACAIAAD_AwAgoQIAAIwEADCiAgAAKgAQowIAAIwEADClAgQAyQMAIbcCBADJAwAh3wIBAPMDACHgAgAAjQQAIOECIACOBAAh4gJAAMoDACHjAgQAjwQAIQQEAAD8BwAgCAAA-wcAIN8CAACiBAAg4wIAAKIEACANBAAAhwQAIAgAAP8DACChAgAAjAQAMKICAAAqABCjAgAAjAQAMKUCBADJAwAhtwIEAMkDACHfAgEA8wMAIeACAACNBAAg4QIgAI4EACHiAkAAygMAIeMCBACPBAAh9gIAAIsEACADAAAAKgAgAQAAKwAwAgAALAAgCQQAAIcEACChAgAAiQQAMKICAAAuABCjAgAAiQQAMLcCBADJAwAhygIBAPQDACHcAgQAyQMAId0CBADJAwAh3gICAIoEACEBBAAA_AcAIAkEAACHBAAgoQIAAIkEADCiAgAALgAQowIAAIkEADC3AgQAyQMAIcoCAQD0AwAh3AIEAAAAAd0CBADJAwAh3gICAIoEACEDAAAALgAgAQAALwAwAgAAMAAgDAQAAIcEACAVAAD_AwAgoQIAAIgEADCiAgAAMgAQowIAAIgEADCxAkAAygMAIbYCBADJAwAhtwIEAMkDACG4AgEA9AMAIbkCBADJAwAhugJAAIIEACG7AkAAggQAIQQEAAD8BwAgFQAA-wcAILoCAACiBAAguwIAAKIEACAMBAAAhwQAIBUAAP8DACChAgAAiAQAMKICAAAyABCjAgAAiAQAMLECQADKAwAhtgIEAAAAAbcCBADJAwAhuAIBAAAAAbkCBADJAwAhugJAAIIEACG7AkAAggQAIQMAAAAyACABAAAzADACAAA0ACALBAAAhwQAIAgAAP8DACAXAAD_AwAgoQIAAIYEADCiAgAANgAQowIAAIYEADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHpAgQAyQMAIeoCAQDzAwAhBAQAAPwHACAIAAD7BwAgFwAA-wcAIOoCAACiBAAgDAQAAIcEACAIAAD_AwAgFwAA_wMAIKECAACGBAAwogIAADYAEKMCAACGBAAwpQIEAMkDACGxAkAAygMAIbcCBADJAwAh6QIEAMkDACHqAgEA8wMAIfYCAACFBAAgAwAAADYAIAEAADcAMAIAADgAIAEAAAAHACABAAAAKgAgAQAAAC4AIAEAAAAyACABAAAANgAgAwAAACoAIAEAACsAMAIAACwAIAMAAAANACABAAAOADACAAAPACADAAAAHQAgAQAAHgAwAgAAHwAgCAgAAP8DACAaAAD_AwAgoQIAAIQEADCiAgAAQgAQowIAAIQEADClAgQAyQMAIbECQADKAwAhxwIEAMkDACECCAAA-wcAIBoAAPsHACAJCAAA_wMAIBoAAP8DACChAgAAhAQAMKICAABCABCjAgAAhAQAMKUCBADJAwAhsQJAAMoDACHHAgQAyQMAIfUCAACDBAAgAwAAAEIAIAEAAEMAMAIAAEQAIAMAAABCACABAABDADACAABEACADAAAAFAAgAQAAFQAwAgAAFgAgAwAAADIAIAEAADMAMAIAADQAIAsfAAD_AwAgIAAA_wMAIKECAACABAAwogIAAEkAEKMCAACABAAwsQJAAMoDACHBAgQAyQMAIcICBADJAwAhwwIEAMkDACHFAgAAgQTFAiLGAkAAggQAIQMfAAD7BwAgIAAA-wcAIMYCAACiBAAgCx8AAP8DACAgAAD_AwAgoQIAAIAEADCiAgAASQAQowIAAIAEADCxAkAAygMAIcECBAAAAAHCAgQAyQMAIcMCBADJAwAhxQIAAIEExQIixgJAAIIEACEDAAAASQAgAQAASgAwAgAASwAgAwAAAEkAIAEAAEoAMAIAAEsAIAgjAAD_AwAgJAAA_wMAIKECAAD-AwAwogIAAE4AEKMCAAD-AwAwsQJAAMoDACG_AgQAyQMAIcACBADJAwAhAiMAAPsHACAkAAD7BwAgCSMAAP8DACAkAAD_AwAgoQIAAP4DADCiAgAATgAQowIAAP4DADCxAkAAygMAIb8CBADJAwAhwAIEAMkDACH0AgAA_QMAIAMAAABOACABAABPADACAABQACADAAAATgAgAQAATwAwAgAAUAAgAwAAADYAIAEAADcAMAIAADgAIAMAAAA2ACABAAA3ADACAAA4ACABAAAAAwAgAQAAACoAIAEAAAANACABAAAAHQAgAQAAAEIAIAEAAABCACABAAAAFAAgAQAAADIAIAEAAABJACABAAAASQAgAQAAAE4AIAEAAABOACABAAAANgAgAQAAADYAIAEAAAABACAYCQAA9gMAIAoAAMwDACARAAD3AwAgGQAA9QMAIBsAAPgDACAcAAD4AwAgHQAAywMAIB4AAPkDACAhAAD6AwAgIgAA-gMAICUAAPsDACAmAAD7AwAgJwAA_AMAICgAAPwDACChAgAA8gMAMKICAABkABCjAgAA8gMAMKUCBADJAwAh7gIBAPMDACHvAgEA9AMAIfACAQDzAwAh8QIBAPMDACHyAgEA8wMAIfMCAQDzAwAhEwkAAPQHACAKAACFBQAgEQAA9QcAIBkAAPMHACAbAAD2BwAgHAAA9gcAIB0AAIQFACAeAAD3BwAgIQAA-AcAICIAAPgHACAlAAD5BwAgJgAA-QcAICcAAPoHACAoAAD6BwAg7gIAAKIEACDwAgAAogQAIPECAACiBAAg8gIAAKIEACDzAgAAogQAIAMAAABkACABAABlADACAAABACADAAAAZAAgAQAAZQAwAgAAAQAgAwAAAGQAIAEAAGUAMAIAAAEAIBUJAADmBwAgCgAA5wcAIBEAAOgHACAZAADlBwAgGwAA6QcAIBwAAOoHACAdAADrBwAgHgAA7AcAICEAAO0HACAiAADuBwAgJQAA7wcAICYAAPAHACAnAADxBwAgKAAA8gcAIKUCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAEBLgAAaQAgB6UCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAEBLgAAawAwAS4AAGsAMBUJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhAgAAAAEAIC4AAG4AIAelAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIQIAAABkACAuAABwACACAAAAZAAgLgAAcAAgAwAAAAEAIDUAAGkAIDYAAG4AIAEAAAABACABAAAAZAAgCgsAAMgGACA7AADJBgAgPAAAzAYAID0AAMsGACA-AADKBgAg7gIAAKIEACDwAgAAogQAIPECAACiBAAg8gIAAKIEACDzAgAAogQAIAqhAgAA8QMAMKICAAB3ABCjAgAA8QMAMKUCBAC5AwAh7gIBAOMDACHvAgEAzgMAIfACAQDjAwAh8QIBAOMDACHyAgEA4wMAIfMCAQDjAwAhAwAAAGQAIAEAAHYAMDoAAHcAIAMAAABkACABAABlADACAAABACABAAAABQAgAQAAAAUAIAMAAAADACABAAAEADACAAAFACADAAAAAwAgAQAABAAwAgAABQAgAwAAAAMAIAEAAAQAMAIAAAUAIAsDAADCBgAgCQAAxAYAIBMAAMMGACAUAADFBgAgFgAAxgYAIBgAAMcGACC3AgQAAAABygIBAAAAAesCAQAAAAHsAgQAAAAB7QICAAAAAQEuAAB_ACAFtwIEAAAAAcoCAQAAAAHrAgEAAAAB7AIEAAAAAe0CAgAAAAEBLgAAgQEAMAEuAACBAQAwCwMAAIMGACAJAACFBgAgEwAAhAYAIBQAAIYGACAWAACHBgAgGAAAiAYAILcCBACpBAAhygIBAMAEACHrAgEAygUAIewCBACpBAAh7QICANMEACECAAAABQAgLgAAhAEAIAW3AgQAqQQAIcoCAQDABAAh6wIBAMoFACHsAgQAqQQAIe0CAgDTBAAhAgAAAAMAIC4AAIYBACACAAAAAwAgLgAAhgEAIAMAAAAFACA1AAB_ACA2AACEAQAgAQAAAAUAIAEAAAADACAGCwAA_gUAIDsAAP8FACA8AACCBgAgPQAAgQYAID4AAIAGACDrAgAAogQAIAihAgAA8AMAMKICAACNAQAQowIAAPADADC3AgQAuQMAIcoCAQDOAwAh6wIBAOMDACHsAgQAuQMAIe0CAgDbAwAhAwAAAAMAIAEAAIwBADA6AACNAQAgAwAAAAMAIAEAAAQAMAIAAAUAIAEAAAA4ACABAAAAOAAgAwAAADYAIAEAADcAMAIAADgAIAMAAAA2ACABAAA3ADACAAA4ACADAAAANgAgAQAANwAwAgAAOAAgCAQAAPsFACAIAAD8BQAgFwAA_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AgAgNgAAvAIAIAEAAABEACABAAAAQgAgBQsAAKIFACA7AACjBQAgPAAApgUAID0AAKUFACA-AACkBQAgBqECAADZAwAwogIAAMUCABCjAgAA2QMAMKUCBAC5AwAhsQJAAMQDACHHAgQAuQMAIQMAAABCACABAADEAgAwOgAAxQIAIAMAAABCACABAABDADACAABEACABAAAASwAgAQAAAEsAIAMAAABJACABAABKADACAABLACADAAAASQAgAQAASgAwAgAASwAgAwAAAEkAIAEAAEoAMAIAAEsAIAgfAACgBQAgIAAAoQUAILECQAAAAAHBAgQAAAABwgIEAAAAAcMCBAAAAAHFAgAAAMUCAsYCQAAAAAEBLgAAzQIAIAaxAkAAAAABwQIEAAAAAcICBAAAAAHDAgQAAAABxQIAAADFAgLGAkAAAAABAS4AAM8CADABLgAAzwIAMAgfAACeBQAgIAAAnwUAILECQACzBAAhwQIEAKkEACHCAgQAqQQAIcMCBACpBAAhxQIAAJ0FxQIixgJAAMEEACECAAAASwAgLgAA0gIAIAaxAkAAswQAIcECBACpBAAhwgIEAKkEACHDAgQAqQQAIcUCAACdBcUCIsYCQADBBAAhAgAAAEkAIC4AANQCACACAAAASQAgLgAA1AIAIAMAAABLACA1AADNAgAgNgAA0gIAIAEAAABLACABAAAASQAgBgsAAJgFACA7AACZBQAgPAAAnAUAID0AAJsFACA-AACaBQAgxgIAAKIEACAJoQIAANUDADCiAgAA2wIAEKMCAADVAwAwsQJAAMQDACHBAgQAuQMAIcICBAC5AwAhwwIEALkDACHFAgAA1gPFAiLGAkAAzwMAIQMAAABJACABAADaAgAwOgAA2wIAIAMAAABJACABAABKADACAABLACABAAAAUAAgAQAAAFAAIAMAAABOACABAABPADACAABQACADAAAATgAgAQAATwAwAgAAUAAgAwAAAE4AIAEAAE8AMAIAAFAAIAUjAACWBQAgJAAAlwUAILECQAAAAAG_AgQAAAABwAIEAAAAAQEuAADjAgAgA7ECQAAAAAG_AgQAAAABwAIEAAAAAQEuAADlAgAwAS4AAOUCADAFIwAAlAUAICQAAJUFACCxAkAAswQAIb8CBACpBAAhwAIEAKkEACECAAAAUAAgLgAA6AIAIAOxAkAAswQAIb8CBACpBAAhwAIEAKkEACECAAAATgAgLgAA6gIAIAIAAABOACAuAADqAgAgAwAAAFAAIDUAAOMCACA2AADoAgAgAQAAAFAAIAEAAABOACAFCwAAjwUAIDsAAJAFACA8AACTBQAgPQAAkgUAID4AAJEFACAGoQIAANQDADCiAgAA8QIAEKMCAADUAwAwsQJAAMQDACG_AgQAuQMAIcACBAC5AwAhAwAAAE4AIAEAAPACADA6AADxAgAgAwAAAE4AIAEAAE8AMAIAAFAAIAEAAAA0ACABAAAANAAgAwAAADIAIAEAADMAMAIAADQAIAMAAAAyACABAAAzADACAAA0ACADAAAAMgAgAQAAMwAwAgAANAAgCQQAAI0FACAVAACOBQAgsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAbkCBAAAAAG6AkAAAAABuwJAAAAAAQEuAAD5AgAgB7ECQAAAAAG2AgQAAAABtwIEAAAAAbgCAQAAAAG5AgQAAAABugJAAAAAAbsCQAAAAAEBLgAA-wIAMAEuAAD7AgAwCQQAAIsFACAVAACMBQAgsQJAALMEACG2AgQAqQQAIbcCBACpBAAhuAIBAMAEACG5AgQAqQQAIboCQADBBAAhuwJAAMEEACECAAAANAAgLgAA_gIAIAexAkAAswQAIbYCBACpBAAhtwIEAKkEACG4AgEAwAQAIbkCBACpBAAhugJAAMEEACG7AkAAwQQAIQIAAAAyACAuAACAAwAgAgAAADIAIC4AAIADACADAAAANAAgNQAA-QIAIDYAAP4CACABAAAANAAgAQAAADIAIAcLAACGBQAgOwAAhwUAIDwAAIoFACA9AACJBQAgPgAAiAUAILoCAACiBAAguwIAAKIEACAKoQIAAM0DADCiAgAAhwMAEKMCAADNAwAwsQJAAMQDACG2AgQAuQMAIbcCBAC5AwAhuAIBAM4DACG5AgQAuQMAIboCQADPAwAhuwJAAM8DACEDAAAAMgAgAQAAhgMAMDoAAIcDACADAAAAMgAgAQAAMwAwAgAANAAgCgkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAAAABrwIEAMkDACGwAgQAyQMAIbECQADKAwAhsgIAAMcDACABAAAAigMAIAEAAACKAwAgAgkAAIQFACAKAACFBQAgAwAAABIAIAEAAI0DADACAACKAwAgAwAAABIAIAEAAI0DADACAACKAwAgAwAAABIAIAEAAI0DADACAACKAwAgBgkAAIIFACAKAACDBQAgpAIEAAAAAa8CBAAAAAGwAgQAAAABsQJAAAAAAQEuAACRAwAgBKQCBAAAAAGvAgQAAAABsAIEAAAAAbECQAAAAAEBLgAAkwMAMAEuAACTAwAwBgkAALQEACAKAAC1BAAgpAIEAKkEACGvAgQAqQQAIbACBACpBAAhsQJAALMEACECAAAAigMAIC4AAJYDACAEpAIEAKkEACGvAgQAqQQAIbACBACpBAAhsQJAALMEACECAAAAEgAgLgAAmAMAIAIAAAASACAuAACYAwAgAwAAAIoDACA1AACRAwAgNgAAlgMAIAEAAACKAwAgAQAAABIAIAULAACuBAAgOwAArwQAIDwAALIEACA9AACxBAAgPgAAsAQAIAehAgAAwwMAMKICAACfAwAQowIAAMMDADCkAgQAuQMAIa8CBAC5AwAhsAIEALkDACGxAkAAxAMAIQMAAAASACABAACeAwAwOgAAnwMAIAMAAAASACABAACNAwAwAgAAigMAIAEAAAAWACABAAAAFgAgAwAAABQAIAEAABUAMAIAABYAIAMAAAAUACABAAAVADACAAAWACADAAAAFAAgAQAAFQAwAgAAFgAgBQcAAKwEACAIAACtBAAgpAIEAAAAAaUCBAAAAAGmAgQAAAABAS4AAKcDACADpAIEAAAAAaUCBAAAAAGmAgQAAAABAS4AAKkDADABLgAAqQMAMAUHAACqBAAgCAAAqwQAIKQCBACpBAAhpQIEAKkEACGmAgQAqAQAIQIAAAAWACAuAACsAwAgA6QCBACpBAAhpQIEAKkEACGmAgQAqAQAIQIAAAAUACAuAACuAwAgAgAAABQAIC4AAK4DACADAAAAFgAgNQAApwMAIDYAAKwDACABAAAAFgAgAQAAABQAIAYLAACjBAAgOwAApAQAIDwAAKcEACA9AACmBAAgPgAApQQAIKYCAACiBAAgBqECAAC4AwAwogIAALUDABCjAgAAuAMAMKQCBAC5AwAhpQIEALkDACGmAgQAugMAIQMAAAAUACABAAC0AwAwOgAAtQMAIAMAAAAUACABAAAVADACAAAWACAGoQIAALgDADCiAgAAtQMAEKMCAAC4AwAwpAIEALkDACGlAgQAuQMAIaYCBAC6AwAhDQsAAMADACA7AADBAwAgPAAAwgMAID0AAMIDACA-AADCAwAgpwIEAAAAAagCBAAAAASpAgQAAAAEqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC_AwAhDQsAALwDACA7AAC9AwAgPAAAvgMAID0AAL4DACA-AAC-AwAgpwIEAAAAAagCBAAAAAWpAgQAAAAFqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC7AwAhDQsAALwDACA7AAC9AwAgPAAAvgMAID0AAL4DACA-AAC-AwAgpwIEAAAAAagCBAAAAAWpAgQAAAAFqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC7AwAhCKcCAgAAAAGoAgIAAAAFqQICAAAABaoCAgAAAAGrAgIAAAABrAICAAAAAa0CAgAAAAGuAgIAvAMAIQinAggAAAABqAIIAAAABakCCAAAAAWqAggAAAABqwIIAAAAAawCCAAAAAGtAggAAAABrgIIAL0DACEIpwIEAAAAAagCBAAAAAWpAgQAAAAFqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC-AwAhDQsAAMADACA7AADBAwAgPAAAwgMAID0AAMIDACA-AADCAwAgpwIEAAAAAagCBAAAAASpAgQAAAAEqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBAC_AwAhCKcCAgAAAAGoAgIAAAAEqQICAAAABKoCAgAAAAGrAgIAAAABrAICAAAAAa0CAgAAAAGuAgIAwAMAIQinAggAAAABqAIIAAAABKkCCAAAAASqAggAAAABqwIIAAAAAawCCAAAAAGtAggAAAABrgIIAMEDACEIpwIEAAAAAagCBAAAAASpAgQAAAAEqgIEAAAAAasCBAAAAAGsAgQAAAABrQIEAAAAAa4CBADCAwAhB6ECAADDAwAwogIAAJ8DABCjAgAAwwMAMKQCBAC5AwAhrwIEALkDACGwAgQAuQMAIbECQADEAwAhCwsAAMADACA9AADGAwAgPgAAxgMAIKcCQAAAAAGoAkAAAAAEqQJAAAAABKoCQAAAAAGrAkAAAAABrAJAAAAAAa0CQAAAAAGuAkAAxQMAIQsLAADAAwAgPQAAxgMAID4AAMYDACCnAkAAAAABqAJAAAAABKkCQAAAAASqAkAAAAABqwJAAAAAAawCQAAAAAGtAkAAAAABrgJAAMUDACEIpwJAAAAAAagCQAAAAASpAkAAAAAEqgJAAAAAAasCQAAAAAGsAkAAAAABrQJAAAAAAa4CQADGAwAhAq8CBAAAAAGwAgQAAAABCQkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIQinAgQAAAABqAIEAAAABKkCBAAAAASqAgQAAAABqwIEAAAAAawCBAAAAAGtAgQAAAABrgIEAMIDACEIpwJAAAAAAagCQAAAAASpAkAAAAAEqgJAAAAAAasCQAAAAAGsAkAAAAABrQJAAAAAAa4CQADGAwAhA7MCAAAUACC0AgAAFAAgtQIAABQAIAOzAgAADQAgtAIAAA0AILUCAAANACAKoQIAAM0DADCiAgAAhwMAEKMCAADNAwAwsQJAAMQDACG2AgQAuQMAIbcCBAC5AwAhuAIBAM4DACG5AgQAuQMAIboCQADPAwAhuwJAAM8DACEOCwAAwAMAID0AANMDACA-AADTAwAgpwIBAAAAAagCAQAAAASpAgEAAAAEqgIBAAAAAasCAQAAAAGsAgEAAAABrQIBAAAAAa4CAQDSAwAhvAIBAAAAAb0CAQAAAAG-AgEAAAABCwsAALwDACA9AADRAwAgPgAA0QMAIKcCQAAAAAGoAkAAAAAFqQJAAAAABaoCQAAAAAGrAkAAAAABrAJAAAAAAa0CQAAAAAGuAkAA0AMAIQsLAAC8AwAgPQAA0QMAID4AANEDACCnAkAAAAABqAJAAAAABakCQAAAAAWqAkAAAAABqwJAAAAAAawCQAAAAAGtAkAAAAABrgJAANADACEIpwJAAAAAAagCQAAAAAWpAkAAAAAFqgJAAAAAAasCQAAAAAGsAkAAAAABrQJAAAAAAa4CQADRAwAhDgsAAMADACA9AADTAwAgPgAA0wMAIKcCAQAAAAGoAgEAAAAEqQIBAAAABKoCAQAAAAGrAgEAAAABrAIBAAAAAa0CAQAAAAGuAgEA0gMAIbwCAQAAAAG9AgEAAAABvgIBAAAAAQunAgEAAAABqAIBAAAABKkCAQAAAASqAgEAAAABqwIBAAAAAawCAQAAAAGtAgEAAAABrgIBANMDACG8AgEAAAABvQIBAAAAAb4CAQAAAAEGoQIAANQDADCiAgAA8QIAEKMCAADUAwAwsQJAAMQDACG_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-AMAIB0AAMsDACAeAAD5AwAgIQAA-gMAICIAAPoDACAlAAD7AwAgJgAA-wMAICcAAPwDACAoAAD8AwAgoQIAAPIDADCiAgAAZAAQowIAAPIDADClAgQAyQMAIe4CAQDzAwAh7wIBAPQDACHwAgEA8wMAIfECAQDzAwAh8gIBAPMDACHzAgEA8wMAIQunAgEAAAABqAIBAAAABakCAQAAAAWqAgEAAAABqwIBAAAAAawCAQAAAAGtAgEAAAABrgIBAOoDACG8AgEAAAABvQIBAAAAAb4CAQAAAAELpwIBAAAAAagCAQAAAASpAgEAAAAEqgIBAAAAAasCAQAAAAGsAgEAAAABrQIBAAAAAa4CAQDTAwAhvAIBAAAAAb0CAQAAAAG-AgEAAAABA7MCAAADACC0AgAAAwAgtQIAAAMAIAOzAgAAKgAgtAIAACoAILUCAAAqACADswIAAB0AILQCAAAdACC1AgAAHQAgA7MCAABCACC0AgAAQgAgtQIAAEIAIAOzAgAAMgAgtAIAADIAILUCAAAyACADswIAAEkAILQCAABJACC1AgAASQAgA7MCAABOACC0AgAATgAgtQIAAE4AIAOzAgAANgAgtAIAADYAILUCAAA2ACACvwIEAAAAAcACBAAAAAEIIwAA_wMAICQAAP8DACChAgAA_gMAMKICAABOABCjAgAA_gMAMLECQADKAwAhvwIEAMkDACHAAgQAyQMAIRoJAAD2AwAgCgAAzAMAIBEAAPcDACAZAAD1AwAgGwAA-AMAIBwAAPgDACAdAADLAwAgHgAA-QMAICEAAPoDACAiAAD6AwAgJQAA-wMAICYAAPsDACAnAAD8AwAgKAAA_AMAIKECAADyAwAwogIAAGQAEKMCAADyAwAwpQIEAMkDACHuAgEA8wMAIe8CAQD0AwAh8AIBAPMDACHxAgEA8wMAIfICAQDzAwAh8wIBAPMDACH5AgAAZAAg-gIAAGQAIAsfAAD_AwAgIAAA_wMAIKECAACABAAwogIAAEkAEKMCAACABAAwsQJAAMoDACHBAgQAyQMAIcICBADJAwAhwwIEAMkDACHFAgAAgQTFAiLGAkAAggQAIQSnAgAAAMUCAqgCAAAAxQIIqQIAAADFAgiuAgAA2APFAiIIpwJAAAAAAagCQAAAAAWpAkAAAAAFqgJAAAAAAasCQAAAAAGsAkAAAAABrQJAAAAAAa4CQADRAwAhAqUCBAAAAAHHAgQAAAABCAgAAP8DACAaAAD_AwAgoQIAAIQEADCiAgAAQgAQowIAAIQEADClAgQAyQMAIbECQADKAwAhxwIEAMkDACECpQIEAAAAAbcCBAAAAAELBAAAhwQAIAgAAP8DACAXAAD_AwAgoQIAAIYEADCiAgAANgAQowIAAIYEADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHpAgQAyQMAIeoCAQDzAwAhEAMAAP8DACAJAAD2AwAgEwAAnwQAIBQAAKEEACAWAAD5AwAgGAAA_AMAIKECAACgBAAwogIAAAMAEKMCAACgBAAwtwIEAMkDACHKAgEA9AMAIesCAQDzAwAh7AIEAMkDACHtAgIAigQAIfkCAAADACD6AgAAAwAgDAQAAIcEACAVAAD_AwAgoQIAAIgEADCiAgAAMgAQowIAAIgEADCxAkAAygMAIbYCBADJAwAhtwIEAMkDACG4AgEA9AMAIbkCBADJAwAhugJAAIIEACG7AkAAggQAIQkEAACHBAAgoQIAAIkEADCiAgAALgAQowIAAIkEADC3AgQAyQMAIcoCAQD0AwAh3AIEAMkDACHdAgQAyQMAId4CAgCKBAAhCKcCAgAAAAGoAgIAAAAEqQICAAAABKoCAgAAAAGrAgIAAAABrAICAAAAAa0CAgAAAAGuAgIAwAMAIQKlAgQAAAABtwIEAAAAAQwEAACHBAAgCAAA_wMAIKECAACMBAAwogIAACoAEKMCAACMBAAwpQIEAMkDACG3AgQAyQMAId8CAQDzAwAh4AIAAI0EACDhAiAAjgQAIeICQADKAwAh4wIEAI8EACEMpwKAAAAAAaoCgAAAAAGrAoAAAAABrAKAAAAAAa0CgAAAAAGuAoAAAAAB1gIBAAAAAdcCAQAAAAHYAgEAAAAB2QKAAAAAAdoCgAAAAAHbAoAAAAABAqcCIAAAAAGuAiAA5wMAIQinAgQAAAABqAIEAAAABakCBAAAAAWqAgQAAAABqwIEAAAAAawCBAAAAAGtAgQAAAABrgIEAL4DACEKEAAAkQQAIKECAACQBAAwogIAACEAEKMCAACQBAAwyAIEAMkDACHJAgQAyQMAIcoCAQD0AwAhywICAIoEACHMAgEA9AMAIc0CAQD0AwAhFQcAAJkEACAMAACaBAAgDQAA_wMAIA4AAJsEACAPAADMAwAgEQAA9wMAIBIAAJwEACChAgAAlwQAMKICAAANABCjAgAAlwQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIfkCAAANACD6AgAADQAgA6UCBAAAAAHJAgQAAAABzwIBAAAAAQoIAAD_AwAgEAAAkQQAIKECAACTBAAwogIAAB0AEKMCAACTBAAwpQIEAMkDACGxAkAAygMAIckCBADJAwAhzgIEAMkDACHPAgEA9AMAIQKkAgQAAAABpQIEAAAAAQgHAACWBAAgCAAA_wMAIKECAACVBAAwogIAABQAEKMCAACVBAAwpAIEAMkDACGlAgQAyQMAIaYCBACPBAAhCwkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIfkCAAASACD6AgAAEgAgEwcAAJkEACAMAACaBAAgDQAA_wMAIA4AAJsEACAPAADMAwAgEQAA9wMAIBIAAJwEACChAgAAlwQAMKICAAANABCjAgAAlwQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQynAoAAAAABqgKAAAAAAasCgAAAAAGsAoAAAAABrQKAAAAAAa4CgAAAAAHWAgEAAAAB1wIBAAAAAdgCAQAAAAHZAoAAAAAB2gKAAAAAAdsCgAAAAAESBAAAhwQAIAUAAJkEACAGAACfBAAgCgAAzAMAIKECAACdBAAwogIAAAcAEKMCAACdBAAwpAIEAMkDACG3AgQAyQMAIcoCAQD0AwAhzAIAAJ4E6AIi3gICAIoEACHkAgEA8wMAIeUCAQDzAwAh5gICAIoEACHoAgQAjwQAIfkCAAAHACD6AgAABwAgCwkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIfkCAAASACD6AgAAEgAgFQcAAJkEACAMAACaBAAgDQAA_wMAIA4AAJsEACAPAADMAwAgEQAA9wMAIBIAAJwEACChAgAAlwQAMKICAAANABCjAgAAlwQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIfkCAAANACD6AgAADQAgA7MCAAAhACC0AgAAIQAgtQIAACEAIBAEAACHBAAgBQAAmQQAIAYAAJ8EACAKAADMAwAgoQIAAJ0EADCiAgAABwAQowIAAJ0EADCkAgQAyQMAIbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhBKcCAAAA6AICqAIAAADoAgipAgAAAOgCCK4CAADuA-gCIgOzAgAABwAgtAIAAAcAILUCAAAHACAOAwAA_wMAIAkAAPYDACATAACfBAAgFAAAoQQAIBYAAPkDACAYAAD8AwAgoQIAAKAEADCiAgAAAwAQowIAAKAEADC3AgQAyQMAIcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhA7MCAAAuACC0AgAALgAgtQIAAC4AIAAAAAAAAAX-AgQAAAABhAMEAAAAAYUDBAAAAAGGAwQAAAABhwMEAAAAAQX-AgQAAAABhAMEAAAAAYUDBAAAAAGGAwQAAAABhwMEAAAAAQU1AACXCQAgNgAAnQkAIPsCAACYCQAg_AIAAJwJACCBAwAAigMAIAU1AACVCQAgNgAAmgkAIPsCAACWCQAg_AIAAJkJACCBAwAAAQAgAzUAAJcJACD7AgAAmAkAIIEDAACKAwAgAzUAAJUJACD7AgAAlgkAIIEDAAABACAAAAAAAAH-AkAAAAABCzUAAPYEADA2AAD7BAAw-wIAAPcEADD8AgAA-AQAMP0CAAD5BAAg_gIAAPoEADD_AgAA-gQAMIADAAD6BAAwgQMAAPoEADCCAwAA_AQAMIMDAAD9BAAwCzUAALYEADA2AAC7BAAw-wIAALcEADD8AgAAuAQAMP0CAAC5BAAg_gIAALoEADD_AgAAugQAMIADAAC6BAAwgQMAALoEADCCAwAAvAQAMIMDAAC9BAAwDgcAAO4EACANAADwBAAgDgAA9QQAIA8AAPEEACARAADyBAAgEgAA8wQAIKQCBAAAAAGxAkAAAAAByQIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABAgAAAA8AIDUAAPQEACADAAAADwAgNQAA9AQAIDYAAMIEACABLgAAlAkAMBMHAACZBAAgDAAAmgQAIA0AAP8DACAOAACbBAAgDwAAzAMAIBEAAPcDACASAACcBAAgoQIAAJcEADCiAgAADQAQowIAAJcEADCkAgQAjwQAIbECQADKAwAhyQIEAAAAAdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQIAAAAPACAuAADCBAAgAgAAAL4EACAuAAC_BAAgDKECAAC9BAAwogIAAL4EABCjAgAAvQQAMKQCBACPBAAhsQJAAMoDACHJAgQAyQMAIdACBACPBAAh0QIEAMkDACHSAgEA9AMAIdMCAACYBAAg1AIEAI8EACHVAkAAggQAIQyhAgAAvQQAMKICAAC-BAAQowIAAL0EADCkAgQAjwQAIbECQADKAwAhyQIEAMkDACHQAgQAjwQAIdECBADJAwAh0gIBAPQDACHTAgAAmAQAINQCBACPBAAh1QJAAIIEACEIpAIEAKgEACGxAkAAswQAIckCBACpBAAh0QIEAKkEACHSAgEAwAQAIdMCgAAAAAHUAgQAqAQAIdUCQADBBAAhAf4CAQAAAAEB_gJAAAAAAQ4HAADDBAAgDQAAxAQAIA4AAMUEACAPAADGBAAgEQAAxwQAIBIAAMgEACCkAgQAqAQAIbECQACzBAAhyQIEAKkEACHRAgQAqQQAIdICAQDABAAh0wKAAAAAAdQCBACoBAAh1QJAAMEEACEHNQAA_ggAIDYAAJIJACD7AgAA_wgAIPwCAACRCQAg_wIAAAcAIIADAAAHACCBAwAACQAgBTUAAPoIACA2AACPCQAg-wIAAPsIACD8AgAAjgkAIIEDAAABACAHNQAA-AgAIDYAAIwJACD7AgAA-QgAIPwCAACLCQAg_wIAAA0AIIADAAANACCBAwAADwAgCzUAAOQEADA2AADoBAAw-wIAAOUEADD8AgAA5gQAMP0CAADnBAAg_gIAALoEADD_AgAAugQAMIADAAC6BAAwgQMAALoEADCCAwAA6QQAMIMDAAC9BAAwCzUAANYEADA2AADbBAAw-wIAANcEADD8AgAA2AQAMP0CAADZBAAg_gIAANoEADD_AgAA2gQAMIADAADaBAAwgQMAANoEADCCAwAA3AQAMIMDAADdBAAwCzUAAMkEADA2AADOBAAw-wIAAMoEADD8AgAAywQAMP0CAADMBAAg_gIAAM0EADD_AgAAzQQAMIADAADNBAAwgQMAAM0EADCCAwAAzwQAMIMDAADQBAAwBcgCBAAAAAHKAgEAAAABywICAAAAAcwCAQAAAAHNAgEAAAABAgAAACMAIDUAANUEACADAAAAIwAgNQAA1QQAIDYAANQEACABLgAAigkAMAoQAACRBAAgoQIAAJAEADCiAgAAIQAQowIAAJAEADDIAgQAAAAByQIEAMkDACHKAgEA9AMAIcsCAgCKBAAhzAIBAPQDACHNAgEA9AMAIQIAAAAjACAuAADUBAAgAgAAANEEACAuAADSBAAgCaECAADQBAAwogIAANEEABCjAgAA0AQAMMgCBADJAwAhyQIEAMkDACHKAgEA9AMAIcsCAgCKBAAhzAIBAPQDACHNAgEA9AMAIQmhAgAA0AQAMKICAADRBAAQowIAANAEADDIAgQAyQMAIckCBADJAwAhygIBAPQDACHLAgIAigQAIcwCAQD0AwAhzQIBAPQDACEFyAIEAKkEACHKAgEAwAQAIcsCAgDTBAAhzAIBAMAEACHNAgEAwAQAIQX-AgIAAAABhAMCAAAAAYUDAgAAAAGGAwIAAAABhwMCAAAAAQXIAgQAqQQAIcoCAQDABAAhywICANMEACHMAgEAwAQAIc0CAQDABAAhBcgCBAAAAAHKAgEAAAABywICAAAAAcwCAQAAAAHNAgEAAAABBQgAAOMEACClAgQAAAABsQJAAAAAAc4CBAAAAAHPAgEAAAABAgAAAB8AIDUAAOIEACADAAAAHwAgNQAA4gQAIDYAAOAEACABLgAAiQkAMAsIAAD_AwAgEAAAkQQAIKECAACTBAAwogIAAB0AEKMCAACTBAAwpQIEAMkDACGxAkAAygMAIckCBADJAwAhzgIEAAAAAc8CAQD0AwAh9wIAAJIEACACAAAAHwAgLgAA4AQAIAIAAADeBAAgLgAA3wQAIAihAgAA3QQAMKICAADeBAAQowIAAN0EADClAgQAyQMAIbECQADKAwAhyQIEAMkDACHOAgQAyQMAIc8CAQD0AwAhCKECAADdBAAwogIAAN4EABCjAgAA3QQAMKUCBADJAwAhsQJAAMoDACHJAgQAyQMAIc4CBADJAwAhzwIBAPQDACEEpQIEAKkEACGxAkAAswQAIc4CBACpBAAhzwIBAMAEACEFCAAA4QQAIKUCBACpBAAhsQJAALMEACHOAgQAqQQAIc8CAQDABAAhBTUAAIQJACA2AACHCQAg-wIAAIUJACD8AgAAhgkAIIEDAAABACAFCAAA4wQAIKUCBAAAAAGxAkAAAAABzgIEAAAAAc8CAQAAAAEDNQAAhAkAIPsCAACFCQAggQMAAAEAIA4HAADuBAAgDAAA7wQAIA0AAPAEACAPAADxBAAgEQAA8gQAIBIAAPMEACCkAgQAAAABsQJAAAAAAckCBAAAAAHQAgQAAAAB0QIEAAAAAdICAQAAAAHTAoAAAAAB1QJAAAAAAQIAAAAPACA1AADtBAAgAwAAAA8AIDUAAO0EACA2AADrBAAgAS4AAIMJADACAAAADwAgLgAA6wQAIAIAAAC-BAAgLgAA6gQAIAikAgQAqAQAIbECQACzBAAhyQIEAKkEACHQAgQAqAQAIdECBACpBAAh0gIBAMAEACHTAoAAAAAB1QJAAMEEACEOBwAAwwQAIAwAAOwEACANAADEBAAgDwAAxgQAIBEAAMcEACASAADIBAAgpAIEAKgEACGxAkAAswQAIckCBACpBAAh0AIEAKgEACHRAgQAqQQAIdICAQDABAAh0wKAAAAAAdUCQADBBAAhBzUAAPwIACA2AACBCQAg-wIAAP0IACD8AgAAgAkAIP8CAAASACCAAwAAEgAggQMAAIoDACAOBwAA7gQAIAwAAO8EACANAADwBAAgDwAA8QQAIBEAAPIEACASAADzBAAgpAIEAAAAAbECQAAAAAHJAgQAAAAB0AIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdUCQAAAAAEDNQAA_ggAIPsCAAD_CAAggQMAAAkAIAM1AAD8CAAg-wIAAP0IACCBAwAAigMAIAM1AAD6CAAg-wIAAPsIACCBAwAAAQAgBDUAAOQEADD7AgAA5QQAMP0CAADnBAAggQMAALoEADAENQAA1gQAMPsCAADXBAAw_QIAANkEACCBAwAA2gQAMAQ1AADJBAAw-wIAAMoEADD9AgAAzAQAIIEDAADNBAAwDgcAAO4EACANAADwBAAgDgAA9QQAIA8AAPEEACARAADyBAAgEgAA8wQAIKQCBAAAAAGxAkAAAAAByQIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABAzUAAPgIACD7AgAA-QgAIIEDAAAPACADCAAArQQAIKUCBAAAAAGmAgQAAAABAgAAABYAIDUAAIEFACADAAAAFgAgNQAAgQUAIDYAAIAFACABLgAA9wgAMAkHAACWBAAgCAAA_wMAIKECAACVBAAwogIAABQAEKMCAACVBAAwpAIEAMkDACGlAgQAyQMAIaYCBACPBAAh-AIAAJQEACACAAAAFgAgLgAAgAUAIAIAAAD-BAAgLgAA_wQAIAahAgAA_QQAMKICAAD-BAAQowIAAP0EADCkAgQAyQMAIaUCBADJAwAhpgIEAI8EACEGoQIAAP0EADCiAgAA_gQAEKMCAAD9BAAwpAIEAMkDACGlAgQAyQMAIaYCBACPBAAhAqUCBACpBAAhpgIEAKgEACEDCAAAqwQAIKUCBACpBAAhpgIEAKgEACEDCAAArQQAIKUCBAAAAAGmAgQAAAABBDUAAPYEADD7AgAA9wQAMP0CAAD5BAAggQMAAPoEADAENQAAtgQAMPsCAAC3BAAw_QIAALkEACCBAwAAugQAMAAAAAAAAAAFNQAA7wgAIDYAAPUIACD7AgAA8AgAIPwCAAD0CAAggQMAAAUAIAU1AADtCAAgNgAA8ggAIPsCAADuCAAg_AIAAPEIACCBAwAAAQAgAzUAAO8IACD7AgAA8AgAIIEDAAAFACADNQAA7QgAIPsCAADuCAAggQMAAAEAIAAAAAAABTUAAOUIACA2AADrCAAg-wIAAOYIACD8AgAA6ggAIIEDAAABACAFNQAA4wgAIDYAAOgIACD7AgAA5AgAIPwCAADnCAAggQMAAAEAIAM1AADlCAAg-wIAAOYIACCBAwAAAQAgAzUAAOMIACD7AgAA5AgAIIEDAAABACAAAAAAAAH-AgAAAMUCAgU1AADbCAAgNgAA4QgAIPsCAADcCAAg_AIAAOAIACCBAwAAAQAgBTUAANkIACA2AADeCAAg-wIAANoIACD8AgAA3QgAIIEDAAABACADNQAA2wgAIPsCAADcCAAggQMAAAEAIAM1AADZCAAg-wIAANoIACCBAwAAAQAgAAAAAAAFNQAA0QgAIDYAANcIACD7AgAA0ggAIPwCAADWCAAggQMAAAEAIAU1AADPCAAgNgAA1AgAIPsCAADQCAAg_AIAANMIACCBAwAAAQAgAzUAANEIACD7AgAA0ggAIIEDAAABACADNQAAzwgAIPsCAADQCAAggQMAAAEAIAAAAAAABTUAAMoIACA2AADNCAAg-wIAAMsIACD8AgAAzAgAIIEDAAAPACADNQAAyggAIPsCAADLCAAggQMAAA8AIAAAAAAABTUAAMUIACA2AADICAAg-wIAAMYIACD8AgAAxwgAIIEDAAAPACADNQAAxQgAIPsCAADGCAAggQMAAA8AIAAAAAAAAAAAAAAFNQAAwAgAIDYAAMMIACD7AgAAwQgAIPwCAADCCAAggQMAAAUAIAM1AADACAAg-wIAAMEIACCBAwAABQAgAAAAAAAB_gIBAAAAAQH-AiAAAAABBTUAALgIACA2AAC-CAAg-wIAALkIACD8AgAAvQgAIIEDAAAFACAFNQAAtggAIDYAALsIACD7AgAAtwgAIPwCAAC6CAAggQMAAAEAIAM1AAC4CAAg-wIAALkIACCBAwAABQAgAzUAALYIACD7AgAAtwgAIIEDAAABACAAAAAAAAH-AgAAAOgCAgU1AACsCAAgNgAAtAgAIPsCAACtCAAg_AIAALMIACCBAwAABQAgBzUAAKoIACA2AACxCAAg-wIAAKsIACD8AgAAsAgAIP8CAAAHACCAAwAABwAggQMAAAkAIAs1AADjBQAwNgAA6AUAMPsCAADkBQAw_AIAAOUFADD9AgAA5gUAIP4CAADnBQAw_wIAAOcFADCAAwAA5wUAMIEDAADnBQAwggMAAOkFADCDAwAA6gUAMAs1AADaBQAwNgAA3gUAMPsCAADbBQAw_AIAANwFADD9AgAA3QUAIP4CAAC6BAAw_wIAALoEADCAAwAAugQAMIEDAAC6BAAwggMAAN8FADCDAwAAvQQAMA4MAADvBAAgDQAA8AQAIA4AAPUEACAPAADxBAAgEQAA8gQAIBIAAPMEACCxAkAAAAAByQIEAAAAAdACBAAAAAHRAgQAAAAB0gIBAAAAAdMCgAAAAAHUAgQAAAAB1QJAAAAAAQIAAAAPACA1AADiBQAgAwAAAA8AIDUAAOIFACA2AADhBQAgAS4AAK8IADACAAAADwAgLgAA4QUAIAIAAAC-BAAgLgAA4AUAIAixAkAAswQAIckCBACpBAAh0AIEAKgEACHRAgQAqQQAIdICAQDABAAh0wKAAAAAAdQCBACoBAAh1QJAAMEEACEODAAA7AQAIA0AAMQEACAOAADFBAAgDwAAxgQAIBEAAMcEACASAADIBAAgsQJAALMEACHJAgQAqQQAIdACBACoBAAh0QIEAKkEACHSAgEAwAQAIdMCgAAAAAHUAgQAqAQAIdUCQADBBAAhDgwAAO8EACANAADwBAAgDgAA9QQAIA8AAPEEACARAADyBAAgEgAA8wQAILECQAAAAAHJAgQAAAAB0AIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABCwQAAO8FACAGAADwBQAgCgAA8QUAIKQCBAAAAAG3AgQAAAABygIBAAAAAcwCAAAA6AIC3gICAAAAAeQCAQAAAAHlAgEAAAAB5gICAAAAAQIAAAAJACA1AADuBQAgAwAAAAkAIDUAAO4FACA2AADtBQAgAS4AAK4IADAQBAAAhwQAIAUAAJkEACAGAACfBAAgCgAAzAMAIKECAACdBAAwogIAAAcAEKMCAACdBAAwpAIEAAAAAbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhAgAAAAkAIC4AAO0FACACAAAA6wUAIC4AAOwFACAMoQIAAOoFADCiAgAA6wUAEKMCAADqBQAwpAIEAMkDACG3AgQAyQMAIcoCAQD0AwAhzAIAAJ4E6AIi3gICAIoEACHkAgEA8wMAIeUCAQDzAwAh5gICAIoEACHoAgQAjwQAIQyhAgAA6gUAMKICAADrBQAQowIAAOoFADCkAgQAyQMAIbcCBADJAwAhygIBAPQDACHMAgAAngToAiLeAgIAigQAIeQCAQDzAwAh5QIBAPMDACHmAgIAigQAIegCBACPBAAhCKQCBACpBAAhtwIEAKkEACHKAgEAwAQAIcwCAADVBegCIt4CAgDTBAAh5AIBAMoFACHlAgEAygUAIeYCAgDTBAAhCwQAANYFACAGAADYBQAgCgAA2QUAIKQCBACpBAAhtwIEAKkEACHKAgEAwAQAIcwCAADVBegCIt4CAgDTBAAh5AIBAMoFACHlAgEAygUAIeYCAgDTBAAhCwQAAO8FACAGAADwBQAgCgAA8QUAIKQCBAAAAAG3AgQAAAABygIBAAAAAcwCAAAA6AIC3gICAAAAAeQCAQAAAAHlAgEAAAAB5gICAAAAAQM1AACsCAAg-wIAAK0IACCBAwAABQAgBDUAAOMFADD7AgAA5AUAMP0CAADmBQAggQMAAOcFADAENQAA2gUAMPsCAADbBQAw_QIAAN0FACCBAwAAugQAMAM1AACqCAAg-wIAAKsIACCBAwAACQAgAAAAAAAFNQAAnwgAIDYAAKgIACD7AgAAoAgAIPwCAACnCAAggQMAAAUAIAU1AACdCAAgNgAApQgAIPsCAACeCAAg_AIAAKQIACCBAwAAAQAgBTUAAJsIACA2AACiCAAg-wIAAJwIACD8AgAAoQgAIIEDAAABACADNQAAnwgAIPsCAACgCAAggQMAAAUAIAM1AACdCAAg-wIAAJ4IACCBAwAAAQAgAzUAAJsIACD7AgAAnAgAIIEDAAABACAAAAAAAAU1AACRCAAgNgAAmQgAIPsCAACSCAAg_AIAAJgIACCBAwAAAQAgCzUAALkGADA2AAC9BgAw-wIAALoGADD8AgAAuwYAMP0CAAC8BgAg_gIAAOcFADD_AgAA5wUAMIADAADnBQAwgQMAAOcFADCCAwAAvgYAMIMDAADqBQAwCzUAAK0GADA2AACyBgAw-wIAAK4GADD8AgAArwYAMP0CAACwBgAg_gIAALEGADD_AgAAsQYAMIADAACxBgAwgQMAALEGADCCAwAAswYAMIMDAAC0BgAwCzUAAKEGADA2AACmBgAw-wIAAKIGADD8AgAAowYAMP0CAACkBgAg_gIAAKUGADD_AgAApQYAMIADAAClBgAwgQMAAKUGADCCAwAApwYAMIMDAACoBgAwCzUAAJUGADA2AACaBgAw-wIAAJYGADD8AgAAlwYAMP0CAACYBgAg_gIAAJkGADD_AgAAmQYAMIADAACZBgAwgQMAAJkGADCCAwAAmwYAMIMDAACcBgAwCzUAAIkGADA2AACOBgAw-wIAAIoGADD8AgAAiwYAMP0CAACMBgAg_gIAAI0GADD_AgAAjQYAMIADAACNBgAwgQMAAI0GADCCAwAAjwYAMIMDAACQBgAwBggAAPwFACAXAAD9BQAgpQIEAAAAAbECQAAAAAHpAgQAAAAB6gIBAAAAAQIAAAA4ACA1AACUBgAgAwAAADgAIDUAAJQGACA2AACTBgAgAS4AAJcIADAMBAAAhwQAIAgAAP8DACAXAAD_AwAgoQIAAIYEADCiAgAANgAQowIAAIYEADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHpAgQAyQMAIeoCAQDzAwAh9gIAAIUEACACAAAAOAAgLgAAkwYAIAIAAACRBgAgLgAAkgYAIAihAgAAkAYAMKICAACRBgAQowIAAJAGADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHpAgQAyQMAIeoCAQDzAwAhCKECAACQBgAwogIAAJEGABCjAgAAkAYAMKUCBADJAwAhsQJAAMoDACG3AgQAyQMAIekCBADJAwAh6gIBAPMDACEEpQIEAKkEACGxAkAAswQAIekCBACpBAAh6gIBAMoFACEGCAAA-QUAIBcAAPoFACClAgQAqQQAIbECQACzBAAh6QIEAKkEACHqAgEAygUAIQYIAAD8BQAgFwAA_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_QIAALwGACCBAwAA5wUAMAQ1AACtBgAw-wIAAK4GADD9AgAAsAYAIIEDAACxBgAwBDUAAKEGADD7AgAAogYAMP0CAACkBgAggQMAAKUGADAENQAAlQYAMPsCAACWBgAw_QIAAJgGACCBAwAAmQYAMAQ1AACJBgAw-wIAAIoGADD9AgAAjAYAIIEDAACNBgAwAAAAAAALNQAA2QcAMDYAAN4HADD7AgAA2gcAMPwCAADbBwAw_QIAANwHACD-AgAA3QcAMP8CAADdBwAwgAMAAN0HADCBAwAA3QcAMIIDAADfBwAwgwMAAOAHADALNQAA0AcAMDYAANQHADD7AgAA0QcAMPwCAADSBwAw_QIAANMHACD-AgAAsQYAMP8CAACxBgAwgAMAALEGADCBAwAAsQYAMIIDAADVBwAwgwMAALQGADALNQAAxwcAMDYAAMsHADD7AgAAyAcAMPwCAADJBwAw_QIAAMoHACD-AgAAugQAMP8CAAC6BAAwgAMAALoEADCBAwAAugQAMIIDAADMBwAwgwMAAL0EADALNQAAvgcAMDYAAMIHADD7AgAAvwcAMPwCAADABwAw_QIAAMEHACD-AgAA2gQAMP8CAADaBAAwgAMAANoEADCBAwAA2gQAMIIDAADDBwAwgwMAAN0EADALNQAAtQcAMDYAALkHADD7AgAAtgcAMPwCAAC3BwAw_QIAALgHACD-AgAArQcAMP8CAACtBwAwgAMAAK0HADCBAwAArQcAMIIDAAC6BwAwgwMAALAHADALNQAAqQcAMDYAAK4HADD7AgAAqgcAMPwCAACrBwAw_QIAAKwHACD-AgAArQcAMP8CAACtBwAwgAMAAK0HADCBAwAArQcAMIIDAACvBwAwgwMAALAHADALNQAAoAcAMDYAAKQHADD7AgAAoQcAMPwCAACiBwAw_QIAAKMHACD-AgAA-gQAMP8CAAD6BAAwgAMAAPoEADCBAwAA-gQAMIIDAAClBwAwgwMAAP0EADALNQAAlwcAMDYAAJsHADD7AgAAmAcAMPwCAACZBwAw_QIAAJoHACD-AgAAmQYAMP8CAACZBgAwgAMAAJkGADCBAwAAmQYAMIIDAACcBwAwgwMAAJwGADALNQAAjgcAMDYAAJIHADD7AgAAjwcAMPwCAACQBwAw_QIAAJEHACD-AgAAhgcAMP8CAACGBwAwgAMAAIYHADCBAwAAhgcAMIIDAACTBwAwgwMAAIkHADALNQAAggcAMDYAAIcHADD7AgAAgwcAMPwCAACEBwAw_QIAAIUHACD-AgAAhgcAMP8CAACGBwAwgAMAAIYHADCBAwAAhgcAMIIDAACIBwAwgwMAAIkHADALNQAA-QYAMDYAAP0GADD7AgAA-gYAMPwCAAD7BgAw_QIAAPwGACD-AgAA8QYAMP8CAADxBgAwgAMAAPEGADCBAwAA8QYAMIIDAAD-BgAwgwMAAPQGADALNQAA7QYAMDYAAPIGADD7AgAA7gYAMPwCAADvBgAw_QIAAPAGACD-AgAA8QYAMP8CAADxBgAwgAMAAPEGADCBAwAA8QYAMIIDAADzBgAwgwMAAPQGADALNQAA5AYAMDYAAOgGADD7AgAA5QYAMPwCAADmBgAw_QIAAOcGACD-AgAAjQYAMP8CAACNBgAwgAMAAI0GADCBAwAAjQYAMIIDAADpBgAwgwMAAJAGADALNQAA2wYAMDYAAN8GADD7AgAA3AYAMPwCAADdBgAw_QIAAN4GACD-AgAAjQYAMP8CAACNBgAwgAMAAI0GADCBAwAAjQYAMIIDAADgBgAwgwMAAJAGADAGBAAA-wUAIAgAAPwFACClAgQAAAABsQJAAAAAAbcCBAAAAAHqAgEAAAABAgAAADgAIDUAAOMGACADAAAAOAAgNQAA4wYAIDYAAOIGACABLgAAkAgAMAIAAAA4ACAuAADiBgAgAgAAAJEGACAuAADhBgAgBKUCBACpBAAhsQJAALMEACG3AgQAqQQAIeoCAQDKBQAhBgQAAPgFACAIAAD5BQAgpQIEAKkEACGxAkAAswQAIbcCBACpBAAh6gIBAMoFACEGBAAA-wUAIAgAAPwFACClAgQAAAABsQJAAAAAAbcCBAAAAAHqAgEAAAABBgQAAPsFACAXAAD9BQAgsQJAAAAAAbcCBAAAAAHpAgQAAAAB6gIBAAAAAQIAAAA4ACA1AADsBgAgAwAAADgAIDUAAOwGACA2AADrBgAgAS4AAI8IADACAAAAOAAgLgAA6wYAIAIAAACRBgAgLgAA6gYAIASxAkAAswQAIbcCBACpBAAh6QIEAKkEACHqAgEAygUAIQYEAAD4BQAgFwAA-gUAILECQACzBAAhtwIEAKkEACHpAgQAqQQAIeoCAQDKBQAhBgQAAPsFACAXAAD9BQAgsQJAAAAAAbcCBAAAAAHpAgQAAAAB6gIBAAAAAQMjAACWBQAgsQJAAAAAAb8CBAAAAAECAAAAUAAgNQAA-AYAIAMAAABQACA1AAD4BgAgNgAA9wYAIAEuAACOCAAwCSMAAP8DACAkAAD_AwAgoQIAAP4DADCiAgAATgAQowIAAP4DADCxAkAAygMAIb8CBADJAwAhwAIEAMkDACH0AgAA_QMAIAIAAABQACAuAAD3BgAgAgAAAPUGACAuAAD2BgAgBqECAAD0BgAwogIAAPUGABCjAgAA9AYAMLECQADKAwAhvwIEAMkDACHAAgQAyQMAIQahAgAA9AYAMKICAAD1BgAQowIAAPQGADCxAkAAygMAIb8CBADJAwAhwAIEAMkDACECsQJAALMEACG_AgQAqQQAIQMjAACUBQAgsQJAALMEACG_AgQAqQQAIQMjAACWBQAgsQJAAAAAAb8CBAAAAAEDJAAAlwUAILECQAAAAAHAAgQAAAABAgAAAFAAIDUAAIEHACADAAAAUAAgNQAAgQcAIDYAAIAHACABLgAAjQgAMAIAAABQACAuAACABwAgAgAAAPUGACAuAAD_BgAgArECQACzBAAhwAIEAKkEACEDJAAAlQUAILECQACzBAAhwAIEAKkEACEDJAAAlwUAILECQAAAAAHAAgQAAAABBh8AAKAFACCxAkAAAAABwQIEAAAAAcICBAAAAAHFAgAAAMUCAsYCQAAAAAECAAAASwAgNQAAjQcAIAMAAABLACA1AACNBwAgNgAAjAcAIAEuAACMCAAwCx8AAP8DACAgAAD_AwAgoQIAAIAEADCiAgAASQAQowIAAIAEADCxAkAAygMAIcECBAAAAAHCAgQAyQMAIcMCBADJAwAhxQIAAIEExQIixgJAAIIEACECAAAASwAgLgAAjAcAIAIAAACKBwAgLgAAiwcAIAmhAgAAiQcAMKICAACKBwAQowIAAIkHADCxAkAAygMAIcECBADJAwAhwgIEAMkDACHDAgQAyQMAIcUCAACBBMUCIsYCQACCBAAhCaECAACJBwAwogIAAIoHABCjAgAAiQcAMLECQADKAwAhwQIEAMkDACHCAgQAyQMAIcMCBADJAwAhxQIAAIEExQIixgJAAIIEACEFsQJAALMEACHBAgQAqQQAIcICBACpBAAhxQIAAJ0FxQIixgJAAMEEACEGHwAAngUAILECQACzBAAhwQIEAKkEACHCAgQAqQQAIcUCAACdBcUCIsYCQADBBAAhBh8AAKAFACCxAkAAAAABwQIEAAAAAcICBAAAAAHFAgAAAMUCAsYCQAAAAAEGIAAAoQUAILECQAAAAAHBAgQAAAABwwIEAAAAAcUCAAAAxQICxgJAAAAAAQIAAABLACA1AACWBwAgAwAAAEsAIDUAAJYHACA2AACVBwAgAS4AAIsIADACAAAASwAgLgAAlQcAIAIAAACKBwAgLgAAlAcAIAWxAkAAswQAIcECBACpBAAhwwIEAKkEACHFAgAAnQXFAiLGAkAAwQQAIQYgAACfBQAgsQJAALMEACHBAgQAqQQAIcMCBACpBAAhxQIAAJ0FxQIixgJAAMEEACEGIAAAoQUAILECQAAAAAHBAgQAAAABwwIEAAAAAcUCAAAAxQICxgJAAAAAAQcEAACNBQAgsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAboCQAAAAAG7AkAAAAABAgAAADQAIDUAAJ8HACADAAAANAAgNQAAnwcAIDYAAJ4HACABLgAAiggAMAIAAAA0ACAuAACeBwAgAgAAAJ0GACAuAACdBwAgBrECQACzBAAhtgIEAKkEACG3AgQAqQQAIbgCAQDABAAhugJAAMEEACG7AkAAwQQAIQcEAACLBQAgsQJAALMEACG2AgQAqQQAIbcCBACpBAAhuAIBAMAEACG6AkAAwQQAIbsCQADBBAAhBwQAAI0FACCxAkAAAAABtgIEAAAAAbcCBAAAAAG4AgEAAAABugJAAAAAAbsCQAAAAAEDBwAArAQAIKQCBAAAAAGmAgQAAAABAgAAABYAIDUAAKgHACADAAAAFgAgNQAAqAcAIDYAAKcHACABLgAAiQgAMAIAAAAWACAuAACnBwAgAgAAAP4EACAuAACmBwAgAqQCBACpBAAhpgIEAKgEACEDBwAAqgQAIKQCBACpBAAhpgIEAKgEACEDBwAArAQAIKQCBAAAAAGmAgQAAAABAwgAAKkFACClAgQAAAABsQJAAAAAAQIAAABEACA1AAC0BwAgAwAAAEQAIDUAALQHACA2AACzBwAgAS4AAIgIADAJCAAA_wMAIBoAAP8DACChAgAAhAQAMKICAABCABCjAgAAhAQAMKUCBADJAwAhsQJAAMoDACHHAgQAyQMAIfUCAACDBAAgAgAAAEQAIC4AALMHACACAAAAsQcAIC4AALIHACAGoQIAALAHADCiAgAAsQcAEKMCAACwBwAwpQIEAMkDACGxAkAAygMAIccCBADJAwAhBqECAACwBwAwogIAALEHABCjAgAAsAcAMKUCBADJAwAhsQJAAMoDACHHAgQAyQMAIQKlAgQAqQQAIbECQACzBAAhAwgAAKcFACClAgQAqQQAIbECQACzBAAhAwgAAKkFACClAgQAAAABsQJAAAAAAQMaAACqBQAgsQJAAAAAAccCBAAAAAECAAAARAAgNQAAvQcAIAMAAABEACA1AAC9BwAgNgAAvAcAIAEuAACHCAAwAgAAAEQAIC4AALwHACACAAAAsQcAIC4AALsHACACsQJAALMEACHHAgQAqQQAIQMaAACoBQAgsQJAALMEACHHAgQAqQQAIQMaAACqBQAgsQJAAAAAAccCBAAAAAEFEAAAuAUAILECQAAAAAHJAgQAAAABzgIEAAAAAc8CAQAAAAECAAAAHwAgNQAAxgcAIAMAAAAfACA1AADGBwAgNgAAxQcAIAEuAACGCAAwAgAAAB8AIC4AAMUHACACAAAA3gQAIC4AAMQHACAEsQJAALMEACHJAgQAqQQAIc4CBACpBAAhzwIBAMAEACEFEAAAtwUAILECQACzBAAhyQIEAKkEACHOAgQAqQQAIc8CAQDABAAhBRAAALgFACCxAkAAAAAByQIEAAAAAc4CBAAAAAHPAgEAAAABDgcAAO4EACAMAADvBAAgDgAA9QQAIA8AAPEEACARAADyBAAgEgAA8wQAIKQCBAAAAAGxAkAAAAAByQIEAAAAAdACBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABAgAAAA8AIDUAAM8HACADAAAADwAgNQAAzwcAIDYAAM4HACABLgAAhQgAMAIAAAAPACAuAADOBwAgAgAAAL4EACAuAADNBwAgCKQCBACoBAAhsQJAALMEACHJAgQAqQQAIdACBACoBAAh0gIBAMAEACHTAoAAAAAB1AIEAKgEACHVAkAAwQQAIQ4HAADDBAAgDAAA7AQAIA4AAMUEACAPAADGBAAgEQAAxwQAIBIAAMgEACCkAgQAqAQAIbECQACzBAAhyQIEAKkEACHQAgQAqAQAIdICAQDABAAh0wKAAAAAAdQCBACoBAAh1QJAAMEEACEOBwAA7gQAIAwAAO8EACAOAAD1BAAgDwAA8QQAIBEAAPIEACASAADzBAAgpAIEAAAAAbECQAAAAAHJAgQAAAAB0AIEAAAAAdICAQAAAAHTAoAAAAAB1AIEAAAAAdUCQAAAAAEHBAAAzgUAILcCBAAAAAHfAgEAAAAB4AKAAAAAAeECIAAAAAHiAkAAAAAB4wIEAAAAAQIAAAAsACA1AADYBwAgAwAAACwAIDUAANgHACA2AADXBwAgAS4AAIQIADACAAAALAAgLgAA1wcAIAIAAAC1BgAgLgAA1gcAIAa3AgQAqQQAId8CAQDKBQAh4AKAAAAAAeECIADLBQAh4gJAALMEACHjAgQAqAQAIQcEAADMBQAgtwIEAKkEACHfAgEAygUAIeACgAAAAAHhAiAAywUAIeICQACzBAAh4wIEAKgEACEHBAAAzgUAILcCBAAAAAHfAgEAAAAB4AKAAAAAAeECIAAAAAHiAkAAAAAB4wIEAAAAAQkJAADEBgAgEwAAwwYAIBQAAMUGACAWAADGBgAgGAAAxwYAILcCBAAAAAHKAgEAAAAB6wIBAAAAAe0CAgAAAAECAAAABQAgNQAA5AcAIAMAAAAFACA1AADkBwAgNgAA4wcAIAEuAACDCAAwDgMAAP8DACAJAAD2AwAgEwAAnwQAIBQAAKEEACAWAAD5AwAgGAAA_AMAIKECAACgBAAwogIAAAMAEKMCAACgBAAwtwIEAAAAAcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhAgAAAAUAIC4AAOMHACACAAAA4QcAIC4AAOIHACAIoQIAAOAHADCiAgAA4QcAEKMCAADgBwAwtwIEAMkDACHKAgEA9AMAIesCAQDzAwAh7AIEAMkDACHtAgIAigQAIQihAgAA4AcAMKICAADhBwAQowIAAOAHADC3AgQAyQMAIcoCAQD0AwAh6wIBAPMDACHsAgQAyQMAIe0CAgCKBAAhBLcCBACpBAAhygIBAMAEACHrAgEAygUAIe0CAgDTBAAhCQkAAIUGACATAACEBgAgFAAAhgYAIBYAAIcGACAYAACIBgAgtwIEAKkEACHKAgEAwAQAIesCAQDKBQAh7QICANMEACEJCQAAxAYAIBMAAMMGACAUAADFBgAgFgAAxgYAIBgAAMcGACC3AgQAAAABygIBAAAAAesCAQAAAAHtAgIAAAABBDUAANkHADD7AgAA2gcAMP0CAADcBwAggQMAAN0HADAENQAA0AcAMPsCAADRBwAw_QIAANMHACCBAwAAsQYAMAQ1AADHBwAw-wIAAMgHADD9AgAAygcAIIEDAAC6BAAwBDUAAL4HADD7AgAAvwcAMP0CAADBBwAggQMAANoEADAENQAAtQcAMPsCAAC2BwAw_QIAALgHACCBAwAArQcAMAQ1AACpBwAw-wIAAKoHADD9AgAArAcAIIEDAACtBwAwBDUAAKAHADD7AgAAoQcAMP0CAACjBwAggQMAAPoEADAENQAAlwcAMPsCAACYBwAw_QIAAJoHACCBAwAAmQYAMAQ1AACOBwAw-wIAAI8HADD9AgAAkQcAIIEDAACGBwAwBDUAAIIHADD7AgAAgwcAMP0CAACFBwAggQMAAIYHADAENQAA-QYAMPsCAAD6BgAw_QIAAPwGACCBAwAA8QYAMAQ1AADtBgAw-wIAAO4GADD9AgAA8AYAIIEDAADxBgAwBDUAAOQGADD7AgAA5QYAMP0CAADnBgAggQMAAI0GADAENQAA2wYAMPsCAADcBgAw_QIAAN4GACCBAwAAjQYAMAAAAAAAAAAAEwkAAPQHACAKAACFBQAgEQAA9QcAIBkAAPMHACAbAAD2BwAgHAAA9gcAIB0AAIQFACAeAAD3BwAgIQAA-AcAICIAAPgHACAlAAD5BwAgJgAA-QcAICcAAPoHACAoAAD6BwAg7gIAAKIEACDwAgAAogQAIPECAACiBAAg8gIAAKIEACDzAgAAogQAIAcDAAD7BwAgCQAA9AcAIBMAAIEIACAUAACCCAAgFgAA9wcAIBgAAPoHACDrAgAAogQAIAwHAAD_BwAgDAAA_gcAIA0AAPsHACAOAAD9BwAgDwAAhQUAIBEAAPUHACASAACACAAgpAIAAKIEACDQAgAAogQAINMCAACiBAAg1AIAAKIEACDVAgAAogQAIAIJAACEBQAgCgAAhQUAIAcEAAD8BwAgBQAA_wcAIAYAAIEIACAKAACFBQAg5AIAAKIEACDlAgAAogQAIOgCAACiBAAgAAAABLcCBAAAAAHKAgEAAAAB6wIBAAAAAe0CAgAAAAEGtwIEAAAAAd8CAQAAAAHgAoAAAAAB4QIgAAAAAeICQAAAAAHjAgQAAAABCKQCBAAAAAGxAkAAAAAByQIEAAAAAdACBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABBLECQAAAAAHJAgQAAAABzgIEAAAAAc8CAQAAAAECsQJAAAAAAccCBAAAAAECpQIEAAAAAbECQAAAAAECpAIEAAAAAaYCBAAAAAEGsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAboCQAAAAAG7AkAAAAABBbECQAAAAAHBAgQAAAABwwIEAAAAAcUCAAAAxQICxgJAAAAAAQWxAkAAAAABwQIEAAAAAcICBAAAAAHFAgAAAMUCAsYCQAAAAAECsQJAAAAAAcACBAAAAAECsQJAAAAAAb8CBAAAAAEEsQJAAAAAAbcCBAAAAAHpAgQAAAAB6gIBAAAAAQSlAgQAAAABsQJAAAAAAbcCBAAAAAHqAgEAAAABFAkAAOYHACAKAADnBwAgEQAA6AcAIBsAAOkHACAcAADqBwAgHQAA6wcAIB4AAOwHACAhAADtBwAgIgAA7gcAICUAAO8HACAmAADwBwAgJwAA8QcAICgAAPIHACClAgQAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAfICAQAAAAHzAgEAAAABAgAAAAEAIDUAAJEIACAIpAIEAAAAAcoCAQAAAAHMAgAAAOgCAt4CAgAAAAHkAgEAAAAB5QIBAAAAAeYCAgAAAAHoAgQAAAABBqUCBAAAAAHfAgEAAAAB4AKAAAAAAeECIAAAAAHiAkAAAAAB4wIEAAAAAQTKAgEAAAAB3AIEAAAAAd0CBAAAAAHeAgIAAAABBrECQAAAAAG2AgQAAAABuAIBAAAAAbkCBAAAAAG6AkAAAAABuwJAAAAAAQSlAgQAAAABsQJAAAAAAekCBAAAAAHqAgEAAAABAwAAAGQAIDUAAJEIACA2AACaCAAgFgAAAGQAIAkAAM4GACAKAADPBgAgEQAA0AYAIBsAANEGACAcAADSBgAgHQAA0wYAIB4AANQGACAhAADVBgAgIgAA1gYAICUAANcGACAmAADYBgAgJwAA2QYAICgAANoGACAuAACaCAAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEUCQAAzgYAIAoAAM8GACARAADQBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAOYHACAKAADnBwAgEQAA6AcAIBkAAOUHACAbAADpBwAgHAAA6gcAIB0AAOsHACAeAADsBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACClAgQAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAfICAQAAAAHzAgEAAAABAgAAAAEAIDUAAJsIACAUCQAA5gcAIAoAAOcHACARAADoBwAgGQAA5QcAIBsAAOkHACAcAADqBwAgHQAA6wcAIB4AAOwHACAhAADtBwAgIgAA7gcAICUAAO8HACAmAADwBwAgKAAA8gcAIKUCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAECAAAAAQAgNQAAnQgAIAoDAADCBgAgCQAAxAYAIBMAAMMGACAUAADFBgAgFgAAxgYAILcCBAAAAAHKAgEAAAAB6wIBAAAAAewCBAAAAAHtAgIAAAABAgAAAAUAIDUAAJ8IACADAAAAZAAgNQAAmwgAIDYAAKMIACAWAAAAZAAgCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBsAANEGACAcAADSBgAgHQAA0wYAIB4AANQGACAhAADVBgAgIgAA1gYAICUAANcGACAmAADYBgAgJwAA2QYAIC4AAKMIACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIRQJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEDAAAAZAAgNQAAnQgAIDYAAKYIACAWAAAAZAAgCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBsAANEGACAcAADSBgAgHQAA0wYAIB4AANQGACAhAADVBgAgIgAA1gYAICUAANcGACAmAADYBgAgKAAA2gYAIC4AAKYIACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIRQJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICYAANgGACAoAADaBgAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEDAAAAAwAgNQAAnwgAIDYAAKkIACAMAAAAAwAgAwAAgwYAIAkAAIUGACATAACEBgAgFAAAhgYAIBYAAIcGACAuAACpCAAgtwIEAKkEACHKAgEAwAQAIesCAQDKBQAh7AIEAKkEACHtAgIA0wQAIQoDAACDBgAgCQAAhQYAIBMAAIQGACAUAACGBgAgFgAAhwYAILcCBACpBAAhygIBAMAEACHrAgEAygUAIewCBACpBAAh7QICANMEACEMBAAA7wUAIAUAAPIFACAKAADxBQAgpAIEAAAAAbcCBAAAAAHKAgEAAAABzAIAAADoAgLeAgIAAAAB5AIBAAAAAeUCAQAAAAHmAgIAAAAB6AIEAAAAAQIAAAAJACA1AACqCAAgCgMAAMIGACAJAADEBgAgFAAAxQYAIBYAAMYGACAYAADHBgAgtwIEAAAAAcoCAQAAAAHrAgEAAAAB7AIEAAAAAe0CAgAAAAECAAAABQAgNQAArAgAIAikAgQAAAABtwIEAAAAAcoCAQAAAAHMAgAAAOgCAt4CAgAAAAHkAgEAAAAB5QIBAAAAAeYCAgAAAAEIsQJAAAAAAckCBAAAAAHQAgQAAAAB0QIEAAAAAdICAQAAAAHTAoAAAAAB1AIEAAAAAdUCQAAAAAEDAAAABwAgNQAAqggAIDYAALIIACAOAAAABwAgBAAA1gUAIAUAANcFACAKAADZBQAgLgAAsggAIKQCBACpBAAhtwIEAKkEACHKAgEAwAQAIcwCAADVBegCIt4CAgDTBAAh5AIBAMoFACHlAgEAygUAIeYCAgDTBAAh6AIEAKgEACEMBAAA1gUAIAUAANcFACAKAADZBQAgpAIEAKkEACG3AgQAqQQAIcoCAQDABAAhzAIAANUF6AIi3gICANMEACHkAgEAygUAIeUCAQDKBQAh5gICANMEACHoAgQAqAQAIQMAAAADACA1AACsCAAgNgAAtQgAIAwAAAADACADAACDBgAgCQAAhQYAIBQAAIYGACAWAACHBgAgGAAAiAYAIC4AALUIACC3AgQAqQQAIcoCAQDABAAh6wIBAMoFACHsAgQAqQQAIe0CAgDTBAAhCgMAAIMGACAJAACFBgAgFAAAhgYAIBYAAIcGACAYAACIBgAgtwIEAKkEACHKAgEAwAQAIesCAQDKBQAh7AIEAKkEACHtAgIA0wQAIRQKAADnBwAgEQAA6AcAIBkAAOUHACAbAADpBwAgHAAA6gcAIB0AAOsHACAeAADsBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACAoAADyBwAgpQIEAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAHyAgEAAAAB8wIBAAAAAQIAAAABACA1AAC2CAAgCgMAAMIGACATAADDBgAgFAAAxQYAIBYAAMYGACAYAADHBgAgtwIEAAAAAcoCAQAAAAHrAgEAAAAB7AIEAAAAAe0CAgAAAAECAAAABQAgNQAAuAgAIAMAAABkACA1AAC2CAAgNgAAvAgAIBYAAABkACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAlAADXBgAgJgAA2AYAICcAANkGACAoAADaBgAgLgAAvAgAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAoAAM8GACARAADQBgAgGQAAzQYAIBsAANEGACAcAADSBgAgHQAA0wYAIB4AANQGACAhAADVBgAgIgAA1gYAICUAANcGACAmAADYBgAgJwAA2QYAICgAANoGACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIQMAAAADACA1AAC4CAAgNgAAvwgAIAwAAAADACADAACDBgAgEwAAhAYAIBQAAIYGACAWAACHBgAgGAAAiAYAIC4AAL8IACC3AgQAqQQAIcoCAQDABAAh6wIBAMoFACHsAgQAqQQAIe0CAgDTBAAhCgMAAIMGACATAACEBgAgFAAAhgYAIBYAAIcGACAYAACIBgAgtwIEAKkEACHKAgEAwAQAIesCAQDKBQAh7AIEAKkEACHtAgIA0wQAIQoDAADCBgAgCQAAxAYAIBMAAMMGACAWAADGBgAgGAAAxwYAILcCBAAAAAHKAgEAAAAB6wIBAAAAAewCBAAAAAHtAgIAAAABAgAAAAUAIDUAAMAIACADAAAAAwAgNQAAwAgAIDYAAMQIACAMAAAAAwAgAwAAgwYAIAkAAIUGACATAACEBgAgFgAAhwYAIBgAAIgGACAuAADECAAgtwIEAKkEACHKAgEAwAQAIesCAQDKBQAh7AIEAKkEACHtAgIA0wQAIQoDAACDBgAgCQAAhQYAIBMAAIQGACAWAACHBgAgGAAAiAYAILcCBACpBAAhygIBAMAEACHrAgEAygUAIewCBACpBAAh7QICANMEACEPBwAA7gQAIAwAAO8EACANAADwBAAgDgAA9QQAIA8AAPEEACASAADzBAAgpAIEAAAAAbECQAAAAAHJAgQAAAAB0AIEAAAAAdECBAAAAAHSAgEAAAAB0wKAAAAAAdQCBAAAAAHVAkAAAAABAgAAAA8AIDUAAMUIACADAAAADQAgNQAAxQgAIDYAAMkIACARAAAADQAgBwAAwwQAIAwAAOwEACANAADEBAAgDgAAxQQAIA8AAMYEACASAADIBAAgLgAAyQgAIKQCBACoBAAhsQJAALMEACHJAgQAqQQAIdACBACoBAAh0QIEAKkEACHSAgEAwAQAIdMCgAAAAAHUAgQAqAQAIdUCQADBBAAhDwcAAMMEACAMAADsBAAgDQAAxAQAIA4AAMUEACAPAADGBAAgEgAAyAQAIKQCBACoBAAhsQJAALMEACHJAgQAqQQAIdACBACoBAAh0QIEAKkEACHSAgEAwAQAIdMCgAAAAAHUAgQAqAQAIdUCQADBBAAhDwcAAO4EACAMAADvBAAgDQAA8AQAIA4AAPUEACAPAADxBAAgEQAA8gQAIKQCBAAAAAGxAkAAAAAByQIEAAAAAdACBAAAAAHRAgQAAAAB0gIBAAAAAdMCgAAAAAHUAgQAAAAB1QJAAAAAAQIAAAAPACA1AADKCAAgAwAAAA0AIDUAAMoIACA2AADOCAAgEQAAAA0AIAcAAMMEACAMAADsBAAgDQAAxAQAIA4AAMUEACAPAADGBAAgEQAAxwQAIC4AAM4IACCkAgQAqAQAIbECQACzBAAhyQIEAKkEACHQAgQAqAQAIdECBACpBAAh0gIBAMAEACHTAoAAAAAB1AIEAKgEACHVAkAAwQQAIQ8HAADDBAAgDAAA7AQAIA0AAMQEACAOAADFBAAgDwAAxgQAIBEAAMcEACCkAgQAqAQAIbECQACzBAAhyQIEAKkEACHQAgQAqAQAIdECBACpBAAh0gIBAMAEACHTAoAAAAAB1AIEAKgEACHVAkAAwQQAIRQJAADmBwAgCgAA5wcAIBEAAOgHACAZAADlBwAgGwAA6QcAIB0AAOsHACAeAADsBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACAoAADyBwAgpQIEAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAHyAgEAAAAB8wIBAAAAAQIAAAABACA1AADPCAAgFAkAAOYHACAKAADnBwAgEQAA6AcAIBkAAOUHACAcAADqBwAgHQAA6wcAIB4AAOwHACAhAADtBwAgIgAA7gcAICUAAO8HACAmAADwBwAgJwAA8QcAICgAAPIHACClAgQAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAfICAQAAAAHzAgEAAAABAgAAAAEAIDUAANEIACADAAAAZAAgNQAAzwgAIDYAANUIACAWAAAAZAAgCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBsAANEGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIC4AANUIACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIRQJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAlAADXBgAgJgAA2AYAICcAANkGACAoAADaBgAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEDAAAAZAAgNQAA0QgAIDYAANgIACAWAAAAZAAgCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIC4AANgIACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIRQJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAlAADXBgAgJgAA2AYAICcAANkGACAoAADaBgAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEUCQAA5gcAIAoAAOcHACARAADoBwAgGQAA5QcAIBsAAOkHACAcAADqBwAgHQAA6wcAIB4AAOwHACAhAADtBwAgJQAA7wcAICYAAPAHACAnAADxBwAgKAAA8gcAIKUCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAECAAAAAQAgNQAA2QgAIBQJAADmBwAgCgAA5wcAIBEAAOgHACAZAADlBwAgGwAA6QcAIBwAAOoHACAdAADrBwAgHgAA7AcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACAoAADyBwAgpQIEAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAHyAgEAAAAB8wIBAAAAAQIAAAABACA1AADbCAAgAwAAAGQAIDUAANkIACA2AADfCAAgFgAAAGQAIAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICUAANcGACAmAADYBgAgJwAA2QYAICgAANoGACAuAADfCAAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEUCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBsAANEGACAcAADSBgAgHQAA0wYAIB4AANQGACAhAADVBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhAwAAAGQAIDUAANsIACA2AADiCAAgFgAAAGQAIAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIgAA1gYAICUAANcGACAmAADYBgAgJwAA2QYAICgAANoGACAuAADiCAAgpQIEAKkEACHuAgEAygUAIe8CAQDABAAh8AIBAMoFACHxAgEAygUAIfICAQDKBQAh8wIBAMoFACEUCQAAzgYAIAoAAM8GACARAADQBgAgGQAAzQYAIBsAANEGACAcAADSBgAgHQAA0wYAIB4AANQGACAiAADWBgAgJQAA1wYAICYAANgGACAnAADZBgAgKAAA2gYAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAOYHACAKAADnBwAgEQAA6AcAIBkAAOUHACAbAADpBwAgHAAA6gcAIB0AAOsHACAeAADsBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJwAA8QcAICgAAPIHACClAgQAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAfICAQAAAAHzAgEAAAABAgAAAAEAIDUAAOMIACAUCQAA5gcAIAoAAOcHACARAADoBwAgGQAA5QcAIBsAAOkHACAcAADqBwAgHQAA6wcAIB4AAOwHACAhAADtBwAgIgAA7gcAICYAAPAHACAnAADxBwAgKAAA8gcAIKUCBAAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAAB8gIBAAAAAfMCAQAAAAECAAAAAQAgNQAA5QgAIAMAAABkACA1AADjCAAgNgAA6QgAIBYAAABkACAJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJQAA1wYAICcAANkGACAoAADaBgAgLgAA6QgAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAlAADXBgAgJwAA2QYAICgAANoGACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIQMAAABkACA1AADlCAAgNgAA7AgAIBYAAABkACAJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgHgAA1AYAICEAANUGACAiAADWBgAgJgAA2AYAICcAANkGACAoAADaBgAgLgAA7AgAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAeAADUBgAgIQAA1QYAICIAANYGACAmAADYBgAgJwAA2QYAICgAANoGACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIRQJAADmBwAgCgAA5wcAIBEAAOgHACAZAADlBwAgGwAA6QcAIBwAAOoHACAdAADrBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACAoAADyBwAgpQIEAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAHyAgEAAAAB8wIBAAAAAQIAAAABACA1AADtCAAgCgMAAMIGACAJAADEBgAgEwAAwwYAIBQAAMUGACAYAADHBgAgtwIEAAAAAcoCAQAAAAHrAgEAAAAB7AIEAAAAAe0CAgAAAAECAAAABQAgNQAA7wgAIAMAAABkACA1AADtCAAgNgAA8wgAIBYAAABkACAJAADOBgAgCgAAzwYAIBEAANAGACAZAADNBgAgGwAA0QYAIBwAANIGACAdAADTBgAgIQAA1QYAICIAANYGACAlAADXBgAgJgAA2AYAICcAANkGACAoAADaBgAgLgAA8wgAIKUCBACpBAAh7gIBAMoFACHvAgEAwAQAIfACAQDKBQAh8QIBAMoFACHyAgEAygUAIfMCAQDKBQAhFAkAAM4GACAKAADPBgAgEQAA0AYAIBkAAM0GACAbAADRBgAgHAAA0gYAIB0AANMGACAhAADVBgAgIgAA1gYAICUAANcGACAmAADYBgAgJwAA2QYAICgAANoGACClAgQAqQQAIe4CAQDKBQAh7wIBAMAEACHwAgEAygUAIfECAQDKBQAh8gIBAMoFACHzAgEAygUAIQMAAAADACA1AADvCAAgNgAA9ggAIAwAAAADACADAACDBgAgCQAAhQYAIBMAAIQGACAUAACGBgAgGAAAiAYAIC4AAPYIACC3AgQAqQQAIcoCAQDABAAh6wIBAMoFACHsAgQAqQQAIe0CAgDTBAAhCgMAAIMGACAJAACFBgAgEwAAhAYAIBQAAIYGACAYAACIBgAgtwIEAKkEACHKAgEAwAQAIesCAQDKBQAh7AIEAKkEACHtAgIA0wQAIQKlAgQAAAABpgIEAAAAAQ8HAADuBAAgDAAA7wQAIA0AAPAEACAOAAD1BAAgEQAA8gQAIBIAAPMEACCkAgQAAAABsQJAAAAAAckCBAAAAAHQAgQAAAAB0QIEAAAAAdICAQAAAAHTAoAAAAAB1AIEAAAAAdUCQAAAAAECAAAADwAgNQAA-AgAIBQJAADmBwAgEQAA6AcAIBkAAOUHACAbAADpBwAgHAAA6gcAIB0AAOsHACAeAADsBwAgIQAA7QcAICIAAO4HACAlAADvBwAgJgAA8AcAICcAAPEHACAoAADyBwAgpQIEAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAHyAgEAAAAB8wIBAAAAAQIAAAABACA1AAD6CAAgBQkAAIIFACCkAgQAAAABrwIEAAAAAbACBAAAAAGxAkAAAAABAgAAAIoDACA1AAD8CAAgDAQAAO8FACAFAADyBQAgBgAA8AUAIKQCBAAAAAG3AgQAAAABygIBAAAAAcwCAAAA6AIC3gICAAAAAeQCAQAAAAHlAgEAAAAB5gICAAAAAegCBAAAAAECAAAACQAgNQAA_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-PAA_PQBAPgBBAAAAAAAFCwA9OwA-PAA_PQBAPgBBAQQAAgEEAAIFCwBGOwBHPABIPQBJPgBKAAAAAAAFCwBGOwBHPABIPQBJPgBKBAf0AQMM9QEFDQABDvYBBAQH_AEDDP0BBQ0AAQ7-AQQFCwBPOwBQPABRPQBSPgBTAAAAAAAFCwBPOwBQPABRPQBSPgBTAggAARAABAIIAAEQAAQFCwBYOwBZPABaPQBbPgBcAAAAAAAFCwBYOwBZPABaPQBbPgBcARAABAEQAAQFCwBhOwBiPABjPQBkPgBlAAAAAAAFCwBhOwBiPABjPQBkPgBlAggAARoAAQIIAAEaAAEFCwBqOwBrPABsPQBtPgBuAAAAAAAFCwBqOwBrPABsPQBtPgBuAh8AASAAAQIfAAEgAAEFCwBzOwB0PAB1PQB2PgB3AAAAAAAFCwBzOwB0PAB1PQB2PgB3AiMAASQAAQIjAAEkAAEFCwB8OwB9PAB-PQB_PgCAAQAAAAAABQsAfDsAfTwAfj0Afz4AgAECBAACFQABAgQAAhUAAQULAIUBOwCGATwAhwE9AIgBPgCJAQAAAAAABQsAhQE7AIYBPACHAT0AiAE-AIkBAAAFCwCOATsAjwE8AJABPQCRAT4AkgEAAAAAAAULAI4BOwCPATwAkAE9AJEBPgCSAQIHAAUIAAECBwAFCAABBQsAlwE7AJgBPACZAT0AmgE-AJsBAAAAAAAFCwCXATsAmAE8AJkBPQCaAT4AmwEpAgEqYwErZgEsZwEtaAEvagEwbBUxbRYybwEzcRU0chc3cwE4dAE5dRU_eBhAeR5BegJCewJDfAJEfQJFfgJGgAECR4IBFUiDAR9JhQECSocBFUuIASBMiQECTYoBAk6LARVPjgEhUI8BJ1GQAQ9SkQEPU5IBD1STAQ9VlAEPVpYBD1eYARVYmQEoWZsBD1qdARVbngEpXJ8BD12gAQ9eoQEVX6QBKmClATBhpgEDYqcBA2OoAQNkqQEDZaoBA2asAQNnrgEVaK8BMWmyAQNqtAEVa7UBMmy3AQNtuAEDbrkBFW-8ATNwvQE5cb4BDHK_AQxzwAEMdMEBDHXCAQx2xAEMd8YBFXjHATp5yQEMessBFXvMATt8zQEMfc4BDH7PARV_0gE8gAHTAUKBAdQBDYIB1QENgwHWAQ2EAdcBDYUB2AENhgHaAQ2HAdwBFYgB3QFDiQHfAQ2KAeEBFYsB4gFEjAHjAQ2NAeQBDY4B5QEVjwHoAUWQAekBS5EB6gEEkgHrAQSTAewBBJQB7QEElQHuAQSWAfABBJcB8gEVmAHzAUyZAfgBBJoB-gEVmwH7AU2cAf8BBJ0BgAIEngGBAhWfAYQCTqABhQJUoQGGAgiiAYcCCKMBiAIIpAGJAgilAYoCCKYBjAIIpwGOAhWoAY8CVakBkQIIqgGTAhWrAZQCVqwBlQIIrQGWAgiuAZcCFa8BmgJXsAGbAl2xAZwCCbIBnQIJswGeAgm0AZ8CCbUBoAIJtgGiAgm3AaQCFbgBpQJeuQGnAgm6AakCFbsBqgJfvAGrAgm9AawCCb4BrQIVvwGwAmDAAbECZsEBsgIRwgGzAhHDAbQCEcQBtQIRxQG2AhHGAbgCEccBugIVyAG7AmfJAb0CEcoBvwIVywHAAmjMAcECEc0BwgIRzgHDAhXPAcYCadABxwJv0QHIAhLSAckCEtMBygIS1AHLAhLVAcwCEtYBzgIS1wHQAhXYAdECcNkB0wIS2gHVAhXbAdYCcdwB1wIS3QHYAhLeAdkCFd8B3AJy4AHdAnjhAd4CE-IB3wIT4wHgAhPkAeECE-UB4gIT5gHkAhPnAeYCFegB5wJ56QHpAhPqAesCFesB7AJ67AHtAhPtAe4CE-4B7wIV7wHyAnvwAfMCgQHxAfQCDvIB9QIO8wH2Ag70AfcCDvUB-AIO9gH6Ag73AfwCFfgB_QKCAfkB_wIO-gGBAxX7AYIDgwH8AYMDDv0BhAMO_gGFAxX_AYgDhAGAAokDigGBAosDBYICjAMFgwKOAwWEAo8DBYUCkAMFhgKSAwWHApQDFYgClQOLAYkClwMFigKZAxWLApoDjAGMApsDBY0CnAMFjgKdAxWPAqADjQGQAqEDkwGRAqIDBpICowMGkwKkAwaUAqUDBpUCpgMGlgKoAwaXAqoDFZgCqwOUAZkCrQMGmgKvAxWbArADlQGcArEDBp0CsgMGngKzAxWfArYDlgGgArcDnAE"
};
async function decodeBase64AsWasm(wasmBase64) {
    const { Buffer } = await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, 33, 23));
    const wasmArray = Buffer.from(wasmBase64, 'base64');
    return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
    getRuntime: async ()=>await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, 34, 23)),
    getQueryCompilerWasmModule: async ()=>{
        const { wasm } = await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, 35, 23));
        return await decodeBase64AsWasm(wasm);
    },
    importName: "./query_compiler_fast_bg.js"
};
function getPrismaClientClass() {
    return _prisma_client_runtime_client__rspack_import_0.getPrismaClient(config);
}


},
12(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  AnyNull: () => (AnyNull),
  BlockScalarFieldEnum: () => (BlockScalarFieldEnum),
  ChannelScalarFieldEnum: () => (ChannelScalarFieldEnum),
  DbNull: () => (DbNull),
  Decimal: () => (Decimal),
  DirectChannelMemberScalarFieldEnum: () => (DirectChannelMemberScalarFieldEnum),
  DirectChannelScalarFieldEnum: () => (DirectChannelScalarFieldEnum),
  FileScalarFieldEnum: () => (FileScalarFieldEnum),
  FriendRequestScalarFieldEnum: () => (FriendRequestScalarFieldEnum),
  FriendshipScalarFieldEnum: () => (FriendshipScalarFieldEnum),
  GuildBanScalarFieldEnum: () => (GuildBanScalarFieldEnum),
  GuildScalarFieldEnum: () => (GuildScalarFieldEnum),
  InviteScalarFieldEnum: () => (InviteScalarFieldEnum),
  JsonNull: () => (JsonNull),
  JsonNullValueFilter: () => (JsonNullValueFilter),
  JsonNullValueInput: () => (JsonNullValueInput),
  MemberScalarFieldEnum: () => (MemberScalarFieldEnum),
  MessageScalarFieldEnum: () => (MessageScalarFieldEnum),
  ModelName: () => (ModelName),
  NullTypes: () => (NullTypes),
  NullableJsonNullValueInput: () => (NullableJsonNullValueInput),
  NullsOrder: () => (NullsOrder),
  PrismaClientInitializationError: () => (PrismaClientInitializationError),
  PrismaClientKnownRequestError: () => (PrismaClientKnownRequestError),
  PrismaClientRustPanicError: () => (PrismaClientRustPanicError),
  PrismaClientUnknownRequestError: () => (PrismaClientUnknownRequestError),
  PrismaClientValidationError: () => (PrismaClientValidationError),
  QueryMode: () => (QueryMode),
  ReactionScalarFieldEnum: () => (ReactionScalarFieldEnum),
  RoleScalarFieldEnum: () => (RoleScalarFieldEnum),
  SortOrder: () => (SortOrder),
  Sql: () => (Sql),
  TransactionIsolationLevel: () => (TransactionIsolationLevel),
  UserScalarFieldEnum: () => (UserScalarFieldEnum),
  defineExtension: () => (defineExtension),
  empty: () => (empty),
  getExtensionContext: () => (getExtensionContext),
  join: () => (join),
  prismaVersion: () => (prismaVersion),
  raw: () => (raw),
  sql: () => (sql)
});
/* import */ var _prisma_client_runtime_client__rspack_import_0 = __webpack_require__(11);
/* import */ var _prisma_client_runtime_client__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_prisma_client_runtime_client__rspack_import_0);
/* !!! This is code generated by Prisma. Do not edit directly. !!! */ /* eslint-disable */ // biome-ignore-all lint: generated file
// @ts-nocheck 
/*
 * WARNING: This is an internal file that is subject to change!
 *
 * 🛑 Under no circumstances should you import this file directly! 🛑
 *
 * All exports from this file are wrapped under a `Prisma` namespace object in the client.ts file.
 * While this enables partial backward compatibility, it is not part of the stable public API.
 *
 * If you are looking for your Models, Enums, and Input Types, please import them from the respective
 * model files in the `model` directory!
 */ 
/**
 * Prisma Errors
 */ const PrismaClientKnownRequestError = _prisma_client_runtime_client__rspack_import_0.PrismaClientKnownRequestError;
const PrismaClientUnknownRequestError = _prisma_client_runtime_client__rspack_import_0.PrismaClientUnknownRequestError;
const PrismaClientRustPanicError = _prisma_client_runtime_client__rspack_import_0.PrismaClientRustPanicError;
const PrismaClientInitializationError = _prisma_client_runtime_client__rspack_import_0.PrismaClientInitializationError;
const PrismaClientValidationError = _prisma_client_runtime_client__rspack_import_0.PrismaClientValidationError;
/**
 * Re-export of sql-template-tag
 */ const sql = _prisma_client_runtime_client__rspack_import_0.sqltag;
const empty = _prisma_client_runtime_client__rspack_import_0.empty;
const join = _prisma_client_runtime_client__rspack_import_0.join;
const raw = _prisma_client_runtime_client__rspack_import_0.raw;
const Sql = _prisma_client_runtime_client__rspack_import_0.Sql;
/**
 * Decimal.js
 */ const Decimal = _prisma_client_runtime_client__rspack_import_0.Decimal;
const getExtensionContext = _prisma_client_runtime_client__rspack_import_0.Extensions.getExtensionContext;
/**
 * Prisma Client JS version: 7.10.0
 * Query Engine version: 0edf323efd1d98336f3f0a68684b56f689b900d3
 */ const prismaVersion = {
    client: "7.10.0",
    engine: "0edf323efd1d98336f3f0a68684b56f689b900d3"
};
const NullTypes = {
    DbNull: _prisma_client_runtime_client__rspack_import_0.NullTypes.DbNull,
    JsonNull: _prisma_client_runtime_client__rspack_import_0.NullTypes.JsonNull,
    AnyNull: _prisma_client_runtime_client__rspack_import_0.NullTypes.AnyNull
};
/**
 * Helper for filtering JSON entries that have `null` on the database (empty on the db)
 *
 * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
 */ const DbNull = _prisma_client_runtime_client__rspack_import_0.DbNull;
/**
 * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
 *
 * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
 */ const JsonNull = _prisma_client_runtime_client__rspack_import_0.JsonNull;
/**
 * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
 *
 * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
 */ const AnyNull = _prisma_client_runtime_client__rspack_import_0.AnyNull;
const ModelName = {
    User: 'User',
    Guild: 'Guild',
    GuildBan: 'GuildBan',
    Channel: 'Channel',
    Member: 'Member',
    Role: 'Role',
    Message: 'Message',
    Reaction: 'Reaction',
    File: 'File',
    Friendship: 'Friendship',
    FriendRequest: 'FriendRequest',
    Block: 'Block',
    Invite: 'Invite',
    DirectChannel: 'DirectChannel',
    DirectChannelMember: 'DirectChannelMember'
};
/**
 * Enums
 */ const TransactionIsolationLevel = _prisma_client_runtime_client__rspack_import_0.makeStrictEnum({
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
});
const UserScalarFieldEnum = {
    userId: 'userId',
    userTagId: 'userTagId',
    username: 'username',
    avatarUrl: 'avatarUrl',
    roleTitle: 'roleTitle',
    currentActivity: 'currentActivity',
    lastPresence: 'lastPresence'
};
const GuildScalarFieldEnum = {
    guildId: 'guildId',
    name: 'name',
    iconUrl: 'iconUrl',
    ownerId: 'ownerId',
    memberCount: 'memberCount'
};
const GuildBanScalarFieldEnum = {
    guildId: 'guildId',
    userId: 'userId',
    bannedById: 'bannedById',
    reason: 'reason',
    createdAt: 'createdAt'
};
const ChannelScalarFieldEnum = {
    channelId: 'channelId',
    guildId: 'guildId',
    name: 'name',
    topic: 'topic',
    icon: 'icon',
    capacity: 'capacity',
    type: 'type',
    categoryId: 'categoryId',
    position: 'position'
};
const MemberScalarFieldEnum = {
    guildId: 'guildId',
    userId: 'userId',
    nickname: 'nickname',
    roleIds: 'roleIds',
    muted: 'muted',
    joinedAt: 'joinedAt',
    voiceChannelId: 'voiceChannelId'
};
const RoleScalarFieldEnum = {
    roleId: 'roleId',
    guildId: 'guildId',
    name: 'name',
    permissions: 'permissions',
    position: 'position'
};
const MessageScalarFieldEnum = {
    messageId: 'messageId',
    channelId: 'channelId',
    dmChannelId: 'dmChannelId',
    authorId: 'authorId',
    content: 'content',
    embeds: 'embeds',
    replyToId: 'replyToId',
    createdAt: 'createdAt',
    editedAt: 'editedAt'
};
const ReactionScalarFieldEnum = {
    reactionId: 'reactionId',
    messageId: 'messageId',
    userId: 'userId',
    emoji: 'emoji',
    createdAt: 'createdAt'
};
const FileScalarFieldEnum = {
    fileId: 'fileId',
    messageId: 'messageId',
    name: 'name',
    size: 'size',
    type: 'type',
    path: 'path'
};
const FriendshipScalarFieldEnum = {
    userId: 'userId',
    friendId: 'friendId',
    createdAt: 'createdAt'
};
const FriendRequestScalarFieldEnum = {
    requestId: 'requestId',
    fromId: 'fromId',
    toId: 'toId',
    status: 'status',
    createdAt: 'createdAt',
    resolvedAt: 'resolvedAt'
};
const BlockScalarFieldEnum = {
    blockerId: 'blockerId',
    blockedId: 'blockedId',
    createdAt: 'createdAt'
};
const InviteScalarFieldEnum = {
    inviteId: 'inviteId',
    guildId: 'guildId',
    code: 'code',
    createdById: 'createdById',
    createdAt: 'createdAt',
    expiresAt: 'expiresAt',
    usedAt: 'usedAt'
};
const DirectChannelScalarFieldEnum = {
    channelId: 'channelId',
    userA: 'userA',
    userB: 'userB',
    createdAt: 'createdAt'
};
const DirectChannelMemberScalarFieldEnum = {
    channelId: 'channelId',
    userId: 'userId',
    lastReadMessageId: 'lastReadMessageId'
};
const SortOrder = {
    asc: 'asc',
    desc: 'desc'
};
const JsonNullValueInput = {
    JsonNull: JsonNull
};
const NullableJsonNullValueInput = {
    DbNull: DbNull,
    JsonNull: JsonNull
};
const QueryMode = {
    default: 'default',
    insensitive: 'insensitive'
};
const NullsOrder = {
    first: 'first',
    last: 'last'
};
const JsonNullValueFilter = {
    DbNull: DbNull,
    JsonNull: JsonNull,
    AnyNull: AnyNull
};
const defineExtension = _prisma_client_runtime_client__rspack_import_0.Extensions.defineExtension;


},
3(module) {
module.exports = require("@nestjs/common");

},
2(module) {
module.exports = require("@nestjs/core");

},
23(module) {
module.exports = require("@nestjs/platform-express");

},
8(module) {
module.exports = require("@prisma/adapter-pg");

},
11(module) {
module.exports = require("@prisma/client/runtime/client");

},
34(module) {
module.exports = require("@prisma/client/runtime/query_compiler_fast_bg.postgresql.js");

},
35(module) {
module.exports = require("@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.js");

},
27(module) {
module.exports = require("class-transformer");

},
26(module) {
module.exports = require("class-validator");

},
1(module) {
module.exports = require("dotenv/config");

},
18(module) {
module.exports = require("ioredis");

},
15(module) {
module.exports = require("kafkajs");

},
32(module) {
module.exports = require("multer");

},
29(module) {
module.exports = require("rxjs/operators");

},
20(module) {
module.exports = require("crypto");

},
33(module) {
module.exports = require("node:buffer");

},
21(module) {
module.exports = require("node:fs/promises");

},
22(module) {
module.exports = require("node:path");

},

});
// The module cache
var __webpack_module_cache__ = {};

// The require function
function __webpack_require__(moduleId) {

// Check if module is in cache
var cachedModule = __webpack_module_cache__[moduleId];
if (cachedModule !== undefined) {
return cachedModule.exports;
}
// Create a new module (and put it into the cache)
var module = (__webpack_module_cache__[moduleId] = {
exports: {}
});
// Execute the module function
__webpack_modules__[moduleId](module, module.exports, __webpack_require__);

// Return the exports of the module
return module.exports;

}

// webpack/runtime/compat_get_default_export
(() => {
// getDefaultExport function for compatibility with non-ESM modules
__webpack_require__.n = (module) => {
	var getter = module && module.__esModule ?
		() => (module['default']) :
		() => (module);
	__webpack_require__.d(getter, { a: getter });
	return getter;
};

})();
// webpack/runtime/create_fake_namespace_object
(() => {
var getProto = Object.getPrototypeOf ? (obj) => (Object.getPrototypeOf(obj)) : (obj) => (obj.__proto__);
var leafPrototypes;
// create a fake namespace object
// mode & 1: value is a module id, require it
// mode & 2: merge all properties of value into the ns
// mode & 4: return value when already ns object
// mode & 16: return value when it's Promise-like
// mode & 8|1: behave like require
__webpack_require__.t = function(value, mode) {
	if(mode & 1) value = this(value);
	if(mode & 8) return value;
	if(typeof value === 'object' && value) {
		if((mode & 4) && value.__esModule) return value;
		if((mode & 16) && typeof value.then === 'function') return value;
	}
	var ns = Object.create(null);
  __webpack_require__.r(ns);
	var def = {};
	leafPrototypes = leafPrototypes || [null, getProto({}), getProto([]), getProto(getProto)];
	for(var current = mode & 2 && value; (typeof current == 'object' || typeof current == 'function') && !~leafPrototypes.indexOf(current); current = getProto(current)) {
		Object.getOwnPropertyNames(current).forEach((key) => { def[key] = () => (value[key]) });
	}
	def['default'] = () => (value);
	__webpack_require__.d(ns, def);
	return ns;
};
})();
// webpack/runtime/define_property_getters
(() => {
__webpack_require__.d = (exports, getters, values) => {
	var define = (defs, kind) => {
		for(var key in defs) {
			if(__webpack_require__.o(defs, key) && !__webpack_require__.o(exports, key)) {
				Object.defineProperty(exports, key, { enumerable: true, [kind]: defs[key] });
			}
		}
	};
	define(getters, "get");
	define(values, "value");
};
})();
// webpack/runtime/has_own_property
(() => {
__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
})();
// webpack/runtime/make_namespace_object
(() => {
// define __esModule on exports
__webpack_require__.r = (exports) => {
	if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
		Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
	}
	Object.defineProperty(exports, '__esModule', { value: true });
};
})();
var __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be isolated against other modules in the chunk.
(() => {
__webpack_require__.r(__webpack_exports__);
/* import */ var dotenv_config__rspack_import_0 = __webpack_require__(1);
/* import */ var dotenv_config__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(dotenv_config__rspack_import_0);
/* import */ var _nestjs_core__rspack_import_1 = __webpack_require__(2);
/* import */ var _nestjs_core__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_core__rspack_import_1);
/* import */ var _nestjs_common__rspack_import_2 = __webpack_require__(3);
/* import */ var _nestjs_common__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_2);
/* import */ var _app_module__rspack_import_3 = __webpack_require__(4);
/* import */ var _prisma_exception_filter__rspack_import_4 = __webpack_require__(30);
/* import */ var _multer_exception_filter__rspack_import_5 = __webpack_require__(31);






async function bootstrap() {
    const app = await _nestjs_core__rspack_import_1.NestFactory.create(_app_module__rspack_import_3.AppModule, {
        routeConflictPolicy: {
            duplicate: 'error',
            shadow: 'warn'
        }
    });
    const { httpAdapter } = app.get(_nestjs_core__rspack_import_1.HttpAdapterHost);
    app.useGlobalPipes(new _nestjs_common__rspack_import_2.ValidationPipe({
        whitelist: true,
        transform: true
    }));
    app.useGlobalFilters(new _prisma_exception_filter__rspack_import_4.PrismaExceptionFilter(httpAdapter), new _multer_exception_filter__rspack_import_5.MulterExceptionFilter());
    app.enableCors({
        origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5180'
    });
    await app.listen(process.env.CHAT_PORT ?? process.env.PORT ?? 3000);
}
void bootstrap();

})();

module.exports = __webpack_exports__;
})()
;
//# sourceMappingURL=main.js.map