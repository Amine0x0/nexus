(() => {
"use strict";
var __webpack_modules__ = ({
"./apps/chatsystem/src/app.controller.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  AppController: () => (AppController)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _social_service__rspack_import_1 = __webpack_require__("./apps/chatsystem/src/social.service.ts");
/* import */ var _nestjs_platform_express__rspack_import_2 = __webpack_require__("@nestjs/platform-express");
/* import */ var _nestjs_platform_express__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(_nestjs_platform_express__rspack_import_2);
/* import */ var _chat_service__rspack_import_3 = __webpack_require__("./apps/chatsystem/src/chat.service.ts");
/* import */ var _user_tag_decorator__rspack_import_4 = __webpack_require__("./apps/chatsystem/src/user-tag.decorator.ts");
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
    // ---- users ----
    users(tag) {
        return this.chat.getUsers(tag);
    }
    user(id, tag) {
        return this.chat.getUser(id, tag);
    }
    updateUser(id, tag, body) {
        return this.chat.updateUser(id, tag, body);
    }
    // ---- presence ----
    presence(tag, body) {
        return this.chat.setPresence(tag, body.status);
    }
    // ---- guilds / collectives ----
    collectives(tag) {
        return this.chat.getCollectives(tag);
    }
    createCollective(tag, body) {
        return this.chat.createCollective(tag, body.name);
    }
    deleteCollective(id, tag) {
        return this.chat.deleteCollective(id, tag);
    }
    leaveCollective(id, tag) {
        return this.chat.leaveCollective(id, tag);
    }
    rooms(id, tag) {
        return this.chat.getCollectiveRooms(id, tag);
    }
    createRoom(id, tag, body) {
        return this.chat.createCollectiveRoom(id, tag, body);
    }
    deleteRoom(id, tag) {
        return this.chat.deleteRoom(id, tag);
    }
    invite(id, tag) {
        return this.chat.createInvite(id, tag);
    }
    DirectaddMember(id, userId, tag) {
        return this.chat.Direct_addMember(id, userId, tag);
    }
    // @Delete('collectives/:id/members/:userId')  
    // DirectremoveMember(@Param('id') id: string, @Param('userId') userId: string, @UserTag() tag: string) {  
    //   return this.chat.Direct_removeMember(id, userId, tag);  
    // }
    joinInvite(code, tag) {
        return this.chat.joinByInvite(code, tag);
    }
    // ---- channels / rooms ----
    // @Post('rooms/:id/join')
    // joinRoom(@Param('id') id: string, @UserTag() tag: string) {
    //   return this.chat.joinRoom(id, tag);
    // }
    members(id, tag) {
        return this.chat.getRoomMembers(id, tag);
    }
    messages(id, tag, limit, before) {
        return this.chat.getRoomMessages(id, tag, Number(limit) || 50, before);
    }
    channelMessages(id, tag, limit, before) {
        return this.chat.getRoomMessages(id, tag, Number(limit) || 50, before);
    }
    sendMessage(id, tag, body, files) {
        return this.chat.createRoomMessage(id, tag, body.content ?? '', body.replyToId, files?.files ?? []);
    }
    editMessage(messageId, tag, body) {
        return this.chat.editMessage(messageId, tag, body.content);
    }
    deleteMessage(messageId, tag) {
        return this.chat.deleteMessage(messageId, tag);
    }
    reaction(id, tag, body) {
        return this.chat.toggleReaction(id, tag, body.emoji);
    }
    async file(id, tag, response) {
        const result = await this.chat.getFile(id, tag);
        response.setHeader('Content-Type', result.type);
        response.setHeader('Content-Disposition', `inline; filename="${result.name.replace(/"/g, '')}"`);
        return response.sendFile(result.path);
    }
    // ---- voice ----
    joinVoice(id, tag) {
        return this.chat.joinVoice(id, tag);
    }
    leaveVoice(id, tag) {
        return this.chat.leaveVoice(id, tag);
    }
    // ---- DMs (caller = header, :partnerId = public numeric id) ----
    dms(tag) {
        return this.chat.getDirectMessages(tag);
    }
    dmHistory(tag, partnerId) {
        return this.chat.getDirectMessageHistory(tag, partnerId);
    }
    readDm(tag, partnerId) {
        return this.chat.markDmRead(tag, partnerId);
    }
    // @Post('friends/:userId')
    // addFriend(@UserTag() tag: string, @Param('userId') userId: string) { return this.chat.addFriend(tag, userId); }
    // @Delete('friends/:userId')
    // removeFriend(@UserTag() tag: string, @Param('userId') userId: string) { return this.chat.removeFriend(tag, userId); }
    friendRequests(tag) {
        return this.social.getFriendRequests(tag);
    }
    // optional: @Throttle({ default: { limit: 20, ttl: 60_000 } })   (@nestjs/throttler)
    sendFriendRequest(tag, body) {
        return this.social.sendFriendRequest(tag, body.userId);
    }
    cancelFriendRequest(id, tag) {
        return this.social.cancelFriendRequest(tag, id);
    }
    acceptFriendRequest(id, tag) {
        return this.social.acceptFriendRequest(tag, id);
    }
    declineFriendRequest(id, tag) {
        return this.social.declineFriendRequest(tag, id);
    }
    // ---- friends ----
    // the old direct `POST friends/:userId` is gone: friendship now only starts from an accepted request
    removeFriend(userId, tag) {
        return this.social.removeFriend(tag, userId);
    }
    // ---- blocks ----
    blocked(tag) {
        return this.social.getBlocked(tag);
    }
    block(userId, tag) {
        return this.social.blockUser(tag, userId);
    }
    unblock(userId, tag) {
        return this.social.unblockUser(tag, userId);
    }
    // ---- collective: update + member management ----
    updateCollective(id, tag, body) {
        return this.social.updateCollective(tag, id, body.name);
    }
    // @Post('collectives/:id/members')
    // addMember(@Param('id') id: string, @UserTag() tag: string, @Body() body: { userId: string }) {
    //   return this.social.addCollectiveMember(tag, id, body.userId);
    // }
    removeMember(id, userId, tag) {
        return this.social.removeCollectiveMember(tag, id, userId);
    }
    unbanMember(id, userId, tag) {
        return this.social.unbanCollectiveMember(tag, id, userId);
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
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "user", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('users/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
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
        Object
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
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "createCollective", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('collectives/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "deleteCollective", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('collectives/:id/leave'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "leaveCollective", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('collectives/:id/rooms'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "rooms", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('collectives/:id/rooms'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "createRoom", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('rooms/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "deleteRoom", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('collectives/:id/invites'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "invite", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('collectives/:id/members/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Param)('userId')),
    _ts_param(2, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "DirectaddMember", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('invites/:code/join'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('code')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "joinInvite", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('rooms/:id/members'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "members", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('rooms/:id/messages'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Query)('limit')),
    _ts_param(3, (0,_nestjs_common__rspack_import_0.Query)('before')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "messages", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('channels/:id/messages'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Query)('limit')),
    _ts_param(3, (0,_nestjs_common__rspack_import_0.Query)('before')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String,
        String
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
    ])),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_param(3, (0,_nestjs_common__rspack_import_0.UploadedFiles)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object,
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "sendMessage", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('messages/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "editMessage", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('messages/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "deleteMessage", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('messages/:id/reactions'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "reaction", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Get)('files/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Res)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        typeof Response === "undefined" ? Object : Response
    ]),
    _ts_metadata("design:returntype", Promise)
], AppController.prototype, "file", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('channels/:id/join-voice'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "joinVoice", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('channels/:id/leave-voice'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "leaveVoice", null);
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
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Param)('partnerId')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "dmHistory", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('dms/:partnerId/read'),
    _ts_param(0, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Param)('partnerId')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "readDm", null);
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
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "sendFriendRequest", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('friends/requests/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "cancelFriendRequest", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('friends/requests/:id/accept'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "acceptFriendRequest", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Post)('friends/requests/:id/decline'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "declineFriendRequest", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('friends/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('userId')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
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
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('userId')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "block", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('blocks/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('userId')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "unblock", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Patch)('collectives/:id'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_param(2, (0,_nestjs_common__rspack_import_0.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "updateCollective", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('collectives/:id/members/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Param)('userId')),
    _ts_param(2, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "removeMember", null);
_ts_decorate([
    (0,_nestjs_common__rspack_import_0.Delete)('collectives/:id/bans/:userId'),
    _ts_param(0, (0,_nestjs_common__rspack_import_0.Param)('id')),
    _ts_param(1, (0,_nestjs_common__rspack_import_0.Param)('userId')),
    _ts_param(2, (0,_user_tag_decorator__rspack_import_4.UserTag)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], AppController.prototype, "unbanMember", null);
AppController = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Controller)('api'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _chat_service__rspack_import_3.ChatService === "undefined" ? Object : _chat_service__rspack_import_3.ChatService,
        typeof _social_service__rspack_import_1.SocialService === "undefined" ? Object : _social_service__rspack_import_1.SocialService
    ])
], AppController);


},
"./apps/chatsystem/src/app.module.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  AppModule: () => (AppModule)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _nestjs_core__rspack_import_1 = __webpack_require__("@nestjs/core");
/* import */ var _nestjs_core__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_core__rspack_import_1);
/* import */ var _app_controller__rspack_import_2 = __webpack_require__("./apps/chatsystem/src/app.controller.ts");
/* import */ var _chat_service__rspack_import_3 = __webpack_require__("./apps/chatsystem/src/chat.service.ts");
/* import */ var _kafka_service__rspack_import_4 = __webpack_require__("./apps/chatsystem/src/kafka.service.ts");
/* import */ var _prisma_service__rspack_import_5 = __webpack_require__("./apps/chatsystem/src/prisma.service.ts");
/* import */ var _auth_check_service__rspack_import_6 = __webpack_require__("./apps/chatsystem/src/auth-check.service.ts");
/* import */ var _request_logging_interceptor__rspack_import_7 = __webpack_require__("./apps/chatsystem/src/request-logging.interceptor.ts");
/* import */ var _presence_reader_service__rspack_import_8 = __webpack_require__("./apps/chatsystem/src/presence-reader.service.ts");
/* import */ var _social_service__rspack_import_9 = __webpack_require__("./apps/chatsystem/src/social.service.ts");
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
"./apps/chatsystem/src/auth-check.service.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  UserCheckService: () => (UserCheckService),
  parseId: () => (parseId)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _prisma_service__rspack_import_1 = __webpack_require__("./apps/chatsystem/src/prisma.service.ts");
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


function parseId(value, name = 'id') {
    if (!/^\d+$/.test(value ?? '')) throw new _nestjs_common__rspack_import_0.BadRequestException(`Invalid ${name}`);
    {
        return BigInt(value);
    }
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
"./apps/chatsystem/src/chat.service.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  ChatService: () => (ChatService)
});
/* import */ var crypto__rspack_import_0 = __webpack_require__("crypto");
/* import */ var crypto__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(crypto__rspack_import_0);
/* import */ var _nestjs_common__rspack_import_1 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_1);
/* import */ var node_fs_promises__rspack_import_2 = __webpack_require__("node:fs/promises");
/* import */ var node_fs_promises__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(node_fs_promises__rspack_import_2);
/* import */ var node_path__rspack_import_3 = __webpack_require__("node:path");
/* import */ var node_path__rspack_import_3_default = /*#__PURE__*/__webpack_require__.n(node_path__rspack_import_3);
/* import */ var _prisma_service__rspack_import_4 = __webpack_require__("./apps/chatsystem/src/prisma.service.ts");
/* import */ var _kafka_service__rspack_import_5 = __webpack_require__("./apps/chatsystem/src/kafka.service.ts");
/* import */ var _auth_check_service__rspack_import_6 = __webpack_require__("./apps/chatsystem/src/auth-check.service.ts");
/* import */ var _presence_reader_service__rspack_import_7 = __webpack_require__("./apps/chatsystem/src/presence-reader.service.ts");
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
    presence: 'presence',
    voice: 'voice_state'
};
const s = (v)=>v == null ? undefined : String(v);
/** BigInt-safe shaping of a Message row for the wire. Never include userTagId. */ const shapeMessage = (m)=>({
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
        reactions: Object.values((m.reactions ?? []).reduce((groups, r)=>{
            (groups[r.emoji] ??= []).push(s(r.userId));
            return groups;
        }, {})).map((userIds, index)=>({
                emoji: [
                    ...new Set((m.reactions ?? []).map((r)=>r.emoji))
                ][index],
                userIds
            }))
    });
class ChatService {
    // ---------- identity helpers ----------
    /**
   * Caller identity. Input = userTagId (secret hash from client).
   * Output = internal numeric User.userId. 401 on fail.
   */ async uid(userTagId) {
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
    /** Target user (public numeric id, not the caller): 400 / 404. */ async targetUser(id, name = 'id') {
        const uid = (0,_auth_check_service__rspack_import_6.parseId)(id, name);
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
        const uid = (0,_auth_check_service__rspack_import_6.parseId)(id, 'id');
        const callerId = await this.uid(userTagId);
        if (uid !== callerId) throw new _nestjs_common__rspack_import_1.ForbiddenException('Cannot read another user');
        const user = await this.prisma.user.findUnique({
            where: {
                userId: uid
            }
        });
        if (!user) throw new _nestjs_common__rspack_import_1.NotFoundException('User not found');
        return {
            id: s(user.userId),
            name: user.username,
            username: user.username,
            avatarUrl: user.avatarUrl,
            roleTitle: user.roleTitle,
            currentActivity: user.currentActivity,
            subject: user.currentActivity,
            status: user.lastPresence ?? 'offline'
        };
    }
    /** Caller must be the user being edited. */ async updateUser(id, userTagId, data) {
        const callerId = await this.uid(userTagId);
        const targetId = (0,_auth_check_service__rspack_import_6.parseId)(id, 'id');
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
    /** every channel in a guild that isn't a category, with last message info */ guildChannels(guildId) {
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
        const out = [];
        for (const g of guilds){
            const channels = await this.guildChannels(g.guildId);
            out.push({
                ...this.shapeCollective(g)
            });
        }
        return out;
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
        const gid = (0,_auth_check_service__rspack_import_6.parseId)(collectiveId, 'collectiveId');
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
        const gid = (0,_auth_check_service__rspack_import_6.parseId)(collectiveId, 'collectiveId');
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
        if (data.type === 'VOICE') throw new _nestjs_common__rspack_import_1.BadRequestException('Voice rooms are coming soon');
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
        const gid = (0,_auth_check_service__rspack_import_6.parseId)(collectiveId, 'collectiveId');
        const guild = await this.prisma.guild.findUnique({
            where: {
                guildId: gid
            },
            select: {
                ownerId: true
            }
        });
        if (!guild) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
        if (guild.ownerId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('Only the owner can delete this collective');
        const members = await this.prisma.member.findMany({
            where: {
                guildId: gid
            },
            select: {
                userId: true
            }
        });
        await this.prisma.guild.delete({
            where: {
                guildId: gid
            }
        });
        await this.publishMembership(members.map((m)=>m.userId));
        return {
            ok: true
        };
    }
    async leaveCollective(collectiveId, userTagId) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_6.parseId)(collectiveId, 'collectiveId');
        const guild = await this.prisma.guild.findUnique({
            where: {
                guildId: gid
            }
        });
        if (!guild) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
        await this.assertMember(gid, uid);
        if (guild.ownerId === uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('The owner cannot leave. Delete the collective instead.');
        await this.prisma.$transaction([
            this.prisma.member.delete({
                where: {
                    guildId_userId: {
                        guildId: gid,
                        userId: uid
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
            uid,
            ...members.map((m)=>m.userId)
        ]);
        return {
            ok: true
        };
    }
    async deleteRoom(roomId, userTagId) {
        const uid = await this.uid(userTagId);
        const cid = (0,_auth_check_service__rspack_import_6.parseId)(roomId, 'roomId');
        const room = await this.prisma.channel.findUnique({
            where: {
                channelId: cid
            }
        });
        if (!room) throw new _nestjs_common__rspack_import_1.ForbiddenException('No access');
        const guild = await this.prisma.guild.findUnique({
            where: {
                guildId: room.guildId
            }
        });
        if (!guild || guild.ownerId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('Only the owner can delete this room');
        const members = await this.prisma.member.findMany({
            where: {
                guildId: room.guildId
            },
            select: {
                userId: true
            }
        });
        await this.prisma.channel.delete({
            where: {
                channelId: cid
            }
        });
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
        const users = await this.prisma.user.findMany({
            where: {
                userId: {
                    in: ids
                }
            },
            select: {
                userId: true,
                userTagId: true
            }
        });
        await Promise.all(users.map((user)=>this.kafka.publish('membership', `user:${user.userId}`, {
                user_id: String(user.userId),
                user_tag_id: user.userTagId
            })));
    }
    async publishMembershipForGuild(guildId) {
        const members = await this.prisma.member.findMany({
            where: {
                guildId
            },
            select: {
                userId: true
            }
        });
        await this.publishMembership(members.map((m)=>m.userId));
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
        const gid = (0,_auth_check_service__rspack_import_6.parseId)(collectiveId, 'collectiveId');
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
                createdById: uid
            }
        });
        return {
            code: invite.code
        };
    }
    async Direct_addMember(collectiveId, targetUserId, userTagId) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_6.parseId)(collectiveId, 'collectiveId');
        const target = await this.targetUser(targetUserId, 'userId');
        const guild = await this.prisma.guild.findUnique({
            where: {
                guildId: gid
            }
        });
        if (!guild) throw new _nestjs_common__rspack_import_1.NotFoundException('Collective not found');
        if (guild.ownerId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('Only the owner can add members');
        const existing = await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId: gid,
                    userId: target
                }
            }
        });
        if (!existing) {
            await this.prisma.$transaction(async (tx)=>{
                const updated = await tx.guild.updateMany({
                    where: {
                        guildId: gid,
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
                if (updated.count !== 1) throw new _nestjs_common__rspack_import_1.ConflictException(`${guild.name} is full (20/20)`);
                await tx.member.create({
                    data: {
                        guildId: gid,
                        userId: target
                    }
                });
            });
        }
        const members = await this.prisma.member.findMany({
            where: {
                guildId: gid
            },
            select: {
                userId: true
            }
        });
        await this.publishMembership(members.map((m)=>m.userId));
        return this.shapeCollective(await this.prisma.guild.findUniqueOrThrow({
            where: {
                guildId: gid
            }
        }));
    }
    async Direct_removeMember(collectiveId, targetUserId, userTagId) {
        const uid = await this.uid(userTagId);
        const gid = (0,_auth_check_service__rspack_import_6.parseId)(collectiveId, 'collectiveId');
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
            const isMember = await this.prisma.directChannelMember.findFirst({
                where: {
                    channelId,
                    userId
                },
                select: {
                    channelId: true
                }
            });
            if (!isMember) throw new _nestjs_common__rspack_import_1.ForbiddenException('Not a member of this conversation');
        }
        return resolved;
    }
    async getRoomMessages(roomId, userTagId, limit = 50, before) {
        const uid = await this.uid(userTagId);
        const cid = (0,_auth_check_service__rspack_import_6.parseId)(roomId, 'roomId');
        const beforeId = before ? (0,_auth_check_service__rspack_import_6.parseId)(before, 'before') : undefined;
        const resolved = await this.assertCanReadChannel(cid, uid);
        const take = Math.min(Math.max(Number(limit) || 50, 1), 100);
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
        const cid = (0,_auth_check_service__rspack_import_6.parseId)(roomId, 'roomId');
        return this.postMessage(uid, cid, content, replyToId, files);
    }
    /** Internal: identity already verified. validate -> persist -> publish to Kafka. */ async postMessage(uid, cid, content, replyToId, files = []) {
        const text = String(content ?? '').trim();
        if (!text && files.length === 0) throw new _nestjs_common__rspack_import_1.BadRequestException('Empty message');
        if (text.length > 4000) throw new _nestjs_common__rspack_import_1.BadRequestException('Message too long');
        if (files.length > 5) throw new _nestjs_common__rspack_import_1.BadRequestException('A message can contain at most 5 files');
        const resolved = await this.assertCanReadChannel(cid, uid);
        const replyId = replyToId ? (0,_auth_check_service__rspack_import_6.parseId)(replyToId, 'replyToId') : undefined;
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
        await (0,node_fs_promises__rspack_import_2.mkdir)(this.uploadDir, {
            recursive: true
        });
        const stored = files.map((file)=>this.validateUpload(file));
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
        // fire-and-forget; ordering guaranteed by partition key = channel_id
        void this.kafka.publish(TOPICS.messages, `channel:${cid}`, payload);
        return shapeMessage(message);
    }
    async editMessage(messageId, userTagId, content) {
        const uid = await this.uid(userTagId);
        const mid = (0,_auth_check_service__rspack_import_6.parseId)(messageId, 'messageId');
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
        const messageChannelId = message.channelId ?? message.dmChannelId;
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
        const mid = (0,_auth_check_service__rspack_import_6.parseId)(messageId, 'messageId');
        const message = await this.prisma.message.findUnique({
            where: {
                messageId: mid
            }
        });
        if (!message) throw new _nestjs_common__rspack_import_1.NotFoundException('Message not found');
        if (message.authorId !== uid) throw new _nestjs_common__rspack_import_1.ForbiddenException('You can only delete your own messages');
        await this.prisma.message.delete({
            where: {
                messageId: mid
            }
        });
        const messageChannelId = message.channelId ?? message.dmChannelId;
        void this.kafka.publish(TOPICS.messages, `channel:${messageChannelId}`, {
            channel_id: String(messageChannelId),
            message_id: String(mid),
            type: 'MESSAGE_DELETE',
            timestamp: new Date().toISOString()
        });
        return {
            ok: true
        };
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
        const extension = file.originalname.split('.').pop()?.toLowerCase() ?? '';
        const type = allowed[extension];
        if (!type) throw new _nestjs_common__rspack_import_1.BadRequestException(`${file.originalname}: this file type is not allowed`);
        if (file.size > 10 * 1024 * 1024) throw new _nestjs_common__rspack_import_1.BadRequestException(`${file.originalname}: file is too large`);
        const id = (0,crypto__rspack_import_0.randomBytes)(16).toString('hex');
        return {
            name: file.originalname,
            size: file.size,
            type,
            path: (0,node_path__rspack_import_3.join)(this.uploadDir, id)
        };
    }
    async getFile(fileId, userTagId) {
        const uid = await this.uid(userTagId);
        const id = (0,_auth_check_service__rspack_import_6.parseId)(fileId, 'fileId');
        const file = await this.prisma.file.findUnique({
            where: {
                fileId: id
            },
            include: {
                message: true
            }
        });
        if (!file) throw new _nestjs_common__rspack_import_1.NotFoundException('File not found');
        await this.assertCanReadChannel(file.message.channelId ?? file.message.dmChannelId, uid);
        return file;
    }
    async toggleReaction(messageId, userTagId, emoji) {
        const uid = await this.uid(userTagId);
        if (!emoji || emoji.length > 16) throw new _nestjs_common__rspack_import_1.BadRequestException('Emoji must be 1-16 characters');
        const mid = (0,_auth_check_service__rspack_import_6.parseId)(messageId, 'messageId');
        const message = await this.prisma.message.findUnique({
            where: {
                messageId: mid
            }
        });
        if (!message) throw new _nestjs_common__rspack_import_1.NotFoundException('Message not found');
        const channelId = message.channelId ?? message.dmChannelId;
        await this.assertCanReadChannel(channelId, uid);
        const existing = await this.prisma.reaction.findUnique({
            where: {
                messageId_userId_emoji: {
                    messageId: mid,
                    userId: uid,
                    emoji
                }
            }
        });
        if (existing) await this.prisma.reaction.delete({
            where: {
                reactionId: existing.reactionId
            }
        });
        else await this.prisma.reaction.create({
            data: {
                messageId: mid,
                userId: uid,
                emoji
            }
        });
        const updated = await this.prisma.message.findUniqueOrThrow({
            where: {
                messageId: mid
            },
            include: this.messageInclude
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
        const cid = (0,_auth_check_service__rspack_import_6.parseId)(roomId, 'roomId');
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
                inVoice: m.voiceChannelId != null,
                voiceChannelId: s(m.voiceChannelId)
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
        const statuses = await this.presenceReader.statuses(friendships.map((f)=>f.friendId));
        const out = [];
        for (const f of friendships){
            const lo = uid < f.friendId ? uid : f.friendId;
            const hi = uid < f.friendId ? f.friendId : uid;
            const dm = await this.prisma.directChannel.findUnique({
                where: {
                    userA_userB: {
                        userA: lo,
                        userB: hi
                    }
                }
            });
            if (!dm) {
                out.push({
                    partnerId: s(f.friendId),
                    id: s(f.friendId),
                    name: f.friend.username,
                    username: f.friend.username,
                    avatarUrl: f.friend.avatarUrl,
                    roleTitle: f.friend.roleTitle,
                    status: statuses.get(String(f.friendId)) ?? 'offline',
                    channelId: null,
                    lastMessage: null,
                    lastActiveLabel: '',
                    unreadCount: 0
                });
                continue;
            }
            const readState = await this.prisma.directChannelMember.findUnique({
                where: {
                    channelId_userId: {
                        channelId: dm.channelId,
                        userId: uid
                    }
                },
                select: {
                    lastReadMessageId: true
                }
            });
            const last = await this.prisma.message.findFirst({
                where: {
                    dmChannelId: dm.channelId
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
            });
            const unread = await this.prisma.message.count({
                where: {
                    dmChannelId: dm.channelId,
                    authorId: {
                        not: uid
                    },
                    messageId: {
                        gt: readState?.lastReadMessageId ?? 0n
                    }
                }
            });
            out.push({
                partnerId: s(f.friendId),
                id: s(f.friendId),
                name: f.friend.username,
                username: f.friend.username,
                avatarUrl: f.friend.avatarUrl,
                roleTitle: f.friend.roleTitle,
                status: statuses.get(String(f.friendId)) ?? 'offline',
                channelId: s(dm.channelId),
                lastMessage: last ? `${last.authorId === uid ? 'You' : last.author.username}: ${last.content}` : null,
                lastActiveLabel: last ? shortAgo(last.createdAt) : '',
                unreadCount: unread
            });
        }
        return out;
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
        if (last) await this.prisma.directChannelMember.update({
            where: {
                channelId_userId: {
                    channelId: dm.channelId,
                    userId: uid
                }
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
        await this.publishMembership([
            a,
            b
        ]);
        return {
            ok: true
        };
    }
    // ---------- voice signaling passthrough events ----------
    async joinVoice(channelId, userTagId) {
        const uid = await this.uid(userTagId);
        const cid = (0,_auth_check_service__rspack_import_6.parseId)(channelId, 'channelId');
        const channel = await this.prisma.channel.findUnique({
            where: {
                channelId: cid
            }
        });
        if (!channel || channel.type !== 'VOICE') throw new _nestjs_common__rspack_import_1.BadRequestException('Not a voice channel');
        await this.assertMember(channel.guildId, uid);
        await this.prisma.member.update({
            where: {
                guildId_userId: {
                    guildId: channel.guildId,
                    userId: uid
                }
            },
            data: {
                voiceChannelId: cid
            }
        });
        void this.kafka.publish(TOPICS.voice, `guild:${channel.guildId}`, {
            user_id: String(uid),
            channel_id: String(cid),
            guild_id: String(channel.guildId),
            action: 'join',
            self_mute: false,
            self_deaf: false
        });
        return {
            ok: true,
            sfu: process.env.SFU_URL ?? 'wss://sfu.local.example/stream'
        };
    }
    async leaveVoice(channelId, userTagId) {
        const uid = await this.uid(userTagId);
        const cid = (0,_auth_check_service__rspack_import_6.parseId)(channelId, 'channelId');
        const channel = await this.prisma.channel.findUnique({
            where: {
                channelId: cid
            }
        });
        if (!channel) throw new _nestjs_common__rspack_import_1.NotFoundException('Channel not found');
        await this.prisma.member.updateMany({
            where: {
                guildId: channel.guildId,
                userId: uid,
                voiceChannelId: cid
            },
            data: {
                voiceChannelId: null
            }
        });
        void this.kafka.publish(TOPICS.voice, `guild:${channel.guildId}`, {
            user_id: String(uid),
            channel_id: String(cid),
            guild_id: String(channel.guildId),
            action: 'leave',
            self_mute: false,
            self_deaf: false
        });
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
        this.uploadDir = process.env.UPLOAD_DIR ?? (0,node_path__rspack_import_3.join)(process.cwd(), 'data', 'uploads');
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
        typeof _prisma_service__rspack_import_4.PrismaService === "undefined" ? Object : _prisma_service__rspack_import_4.PrismaService,
        typeof _kafka_service__rspack_import_5.KafkaService === "undefined" ? Object : _kafka_service__rspack_import_5.KafkaService,
        typeof _auth_check_service__rspack_import_6.UserCheckService === "undefined" ? Object : _auth_check_service__rspack_import_6.UserCheckService,
        typeof _presence_reader_service__rspack_import_7.PresenceReader === "undefined" ? Object : _presence_reader_service__rspack_import_7.PresenceReader
    ])
], ChatService);


},
"./apps/chatsystem/src/kafka.service.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  KafkaService: () => (KafkaService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var kafkajs__rspack_import_1 = __webpack_require__("kafkajs");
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


class KafkaService {
    async onModuleInit() {
        try {
            await this.ensureConnected();
            this.log.log('producer connected');
        } catch (e) {
            this.log.warn(`Kafka unavailable: ${e.message}`);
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
"./apps/chatsystem/src/presence-reader.service.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  PresenceReader: () => (PresenceReader)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var ioredis__rspack_import_1 = __webpack_require__("ioredis");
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


class PresenceReader {
    async statuses(ids) {
        if (!ids.length) return new Map();
        const values = await this.redis.mget(ids.map((id)=>`user:${id}:presence`));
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
    }
}
PresenceReader = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)()
], PresenceReader);


},
"./apps/chatsystem/src/prisma.service.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  PrismaService: () => (PrismaService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _prisma_adapter_pg__rspack_import_1 = __webpack_require__("@prisma/adapter-pg");
/* import */ var _prisma_adapter_pg__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_prisma_adapter_pg__rspack_import_1);
/* import */ var _generated_prisma_client__rspack_import_2 = __webpack_require__("./generated/prisma/client.ts");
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


// apps/chatsystem/src -> repo root = 4 levels up

class PrismaService extends _generated_prisma_client__rspack_import_2.PrismaClient {
    onModuleInit() {
        return this.$connect();
    }
    onModuleDestroy() {
        return this.$disconnect();
    }
    constructor(){
        super({
            adapter: new _prisma_adapter_pg__rspack_import_1.PrismaPg({
                connectionString: process.env.DATABASE_URL ?? process.env.CHAT_DATABASE_URL
            })
        });
    }
}
PrismaService = _ts_decorate([
    (0,_nestjs_common__rspack_import_0.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [])
], PrismaService);


},
"./apps/chatsystem/src/request-logging.interceptor.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  RequestLoggingInterceptor: () => (RequestLoggingInterceptor)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var rxjs_operators__rspack_import_1 = __webpack_require__("rxjs/operators");
/* import */ var rxjs_operators__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(rxjs_operators__rspack_import_1);
/* import */ var crypto__rspack_import_2 = __webpack_require__("crypto");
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
        // Handle HTTP (REST API) Requests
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
"./apps/chatsystem/src/social.service.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  SocialService: () => (SocialService)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);
/* import */ var _prisma_service__rspack_import_1 = __webpack_require__("./apps/chatsystem/src/prisma.service.ts");
/* import */ var _kafka_service__rspack_import_2 = __webpack_require__("./apps/chatsystem/src/kafka.service.ts");
/* import */ var _auth_check_service__rspack_import_3 = __webpack_require__("./apps/chatsystem/src/auth-check.service.ts");
/* import */ var _presence_reader_service__rspack_import_4 = __webpack_require__("./apps/chatsystem/src/presence-reader.service.ts");
/* import */ var _chat_service__rspack_import_5 = __webpack_require__("./apps/chatsystem/src/chat.service.ts");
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
// social.service.ts
// Friend requests, blocks, collective rename and member management.
// Uses your real models (User.userId, Guild, Member, Friendship both ways) and your Kafka 'membership' topic.
// Needs the FriendRequest and Block models (see social.schema-additions.prisma).






const OK = {
    ok: true
};
const MAX_MEMBERS = 20; // same limit as ChatService
const s = (v)=>v == null ? undefined : String(v);
class SocialService {
    // ---------- helpers ----------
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
    // the shape of the roster / contacts users, so the frontend can reuse its components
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
    // same 'membership' event as ChatService.publishMembership: the gateway sends MEMBERSHIP_UPDATE to these users
    // and the frontend's resync() then fetches requests, blocks, contacts and collectives again
    async notify(userIds) {
        const ids = [
            ...new Set(userIds)
        ];
        const users = await this.prisma.user.findMany({
            where: {
                userId: {
                    in: ids
                }
            },
            select: {
                userId: true,
                userTagId: true
            }
        });
        await Promise.all(users.map((u)=>this.kafka.publish('membership', `user:${u.userId}`, {
                user_id: String(u.userId),
                user_tag_id: u.userTagId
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
        } catch  {
            throw new _nestjs_common__rspack_import_0.ConflictException('Request already sent'); // lost a race against the one-pending-per-pair index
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
        await this.prisma.friendRequest.update({
            where: {
                requestId: request.requestId
            },
            data: {
                status: 'CANCELLED',
                resolvedAt: new Date()
            }
        });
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
        const request = await this.prisma.friendRequest.findFirst({
            where: {
                requestId: (0,_auth_check_service__rspack_import_3.parseId)(requestId, 'requestId'),
                toId: me,
                status: 'PENDING'
            }
        });
        if (!request) throw new _nestjs_common__rspack_import_0.NotFoundException('Request not found');
        if (await this.blockedEitherWay(request.fromId, me)) throw new _nestjs_common__rspack_import_0.ForbiddenException('You cannot accept this request');
        await this.chat.addFriend(tag, String(request.fromId));
        await this.prisma.friendRequest.update({
            where: {
                requestId: request.requestId
            },
            data: {
                status: 'ACCEPTED',
                resolvedAt: new Date()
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
        await this.prisma.friendRequest.update({
            where: {
                requestId: request.requestId
            },
            data: {
                status: 'DECLINED',
                resolvedAt: new Date()
            }
        });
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
    // owner adds one of their friends; the capacity check and the increment are one atomic update (as in joinByInvite)
    async addCollectiveMember(tag, collectiveId, userId) {
        const { me, guild } = await this.ownedGuild(tag, collectiveId);
        const other = await this.target(userId);
        if (other === me) throw new _nestjs_common__rspack_import_0.ConflictException('Already a member');
        if (!await this.areFriends(me, other)) throw new _nestjs_common__rspack_import_0.ForbiddenException('You can only add your friends');
        if (await this.blockedEitherWay(me, other)) throw new _nestjs_common__rspack_import_0.ForbiddenException('You cannot add this user');
        const existing = await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId: guild.guildId,
                    userId: other
                }
            }
        });
        if (existing) throw new _nestjs_common__rspack_import_0.ConflictException('Already a member');
        await this.prisma.$transaction(async (tx)=>{
            const updated = await tx.guild.updateMany({
                where: {
                    guildId: guild.guildId,
                    memberCount: {
                        lt: MAX_MEMBERS
                    }
                },
                data: {
                    memberCount: {
                        increment: 1
                    }
                }
            });
            if (updated.count !== 1) throw new _nestjs_common__rspack_import_0.ConflictException(`${guild.name} is full (${MAX_MEMBERS}/${MAX_MEMBERS})`);
            await tx.member.create({
                data: {
                    guildId: guild.guildId,
                    userId: other
                }
            });
        });
        await this.notify(await this.memberIds(guild.guildId));
        return OK;
    }
    async removeCollectiveMember(tag, collectiveId, userId) {
        const { me, guild } = await this.ownedGuild(tag, collectiveId);
        const other = (0,_auth_check_service__rspack_import_3.parseId)(userId, 'userId');
        if (other === guild.ownerId) throw new _nestjs_common__rspack_import_0.BadRequestException('The owner cannot be removed. Delete the collective instead.');
        const existing = await this.prisma.member.findUnique({
            where: {
                guildId_userId: {
                    guildId: guild.guildId,
                    userId: other
                }
            }
        });
        if (!existing) throw new _nestjs_common__rspack_import_0.NotFoundException('Not a member');
        await this.prisma.$transaction([
            this.prisma.member.delete({
                where: {
                    guildId_userId: {
                        guildId: guild.guildId,
                        userId: other
                    }
                }
            }),
            this.prisma.guild.update({
                where: {
                    guildId: guild.guildId
                },
                data: {
                    memberCount: {
                        decrement: 1
                    }
                }
            }),
            // kick = ban: the user can never rejoin via invite (joinByInvite checks this row)  
            this.prisma.guildBan.upsert({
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
            })
        ]);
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
        const ban = await this.prisma.guildBan.findUnique({
            where: {
                guildId_userId: {
                    guildId: guild.guildId,
                    userId: other
                }
            }
        });
        if (!ban) throw new _nestjs_common__rspack_import_0.NotFoundException('Not banned');
        await this.prisma.guildBan.delete({
            where: {
                guildId_userId: {
                    guildId: guild.guildId,
                    userId: other
                }
            }
        });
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
"./apps/chatsystem/src/user-tag.decorator.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  UserTag: () => (UserTag)
});
/* import */ var _nestjs_common__rspack_import_0 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_0);

const UserTag = (0,_nestjs_common__rspack_import_0.createParamDecorator)((_data, ctx)=>{
    const logger = new _nestjs_common__rspack_import_0.Logger();
    const request = ctx.switchToHttp().getRequest();
    const raw = request.headers['x-user-tag'];
    logger.log(`this is the request sender ${raw}`);
    return Array.isArray(raw) ? raw[0] : raw ?? '';
});


},
"./generated/prisma/client.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  $Enums: () => (/* reexport module object */ _enums__rspack_import_2),
  ChannelType: () => (/* reexport safe */ _enums__rspack_import_2.ChannelType),
  FriendRequestStatus: () => (/* reexport safe */ _enums__rspack_import_2.FriendRequestStatus),
  Prisma: () => (/* reexport module object */ _internal_prismaNamespace__rspack_import_1),
  PrismaClient: () => (PrismaClient)
});
/* import */ var _internal_class__rspack_import_0 = __webpack_require__("./generated/prisma/internal/class.ts");
/* import */ var _internal_prismaNamespace__rspack_import_1 = __webpack_require__("./generated/prisma/internal/prismaNamespace.ts");
/* import */ var _enums__rspack_import_2 = __webpack_require__("./generated/prisma/enums.ts");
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
"./generated/prisma/enums.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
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
"./generated/prisma/internal/class.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
__webpack_require__.r(__webpack_exports__);
__webpack_require__.d(__webpack_exports__, {
  getPrismaClientClass: () => (getPrismaClientClass)
});
/* import */ var _prisma_client_runtime_client__rspack_import_0 = __webpack_require__("@prisma/client/runtime/client");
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
    "clientVersion": "7.10.1",
    "engineVersion": "d1b3f377ca835d73fd50954a5e22128b9ebdd6b8",
    "activeProvider": "postgresql",
    "inlineSchema": "generator client {\n  provider            = \"prisma-client\"\n  output              = \"../../../services/chat_system/src/generated/prisma\"\n  moduleFormat        = \"cjs\"\n  importFileExtension = \"\"\n}\n\ndatasource db {\n  provider = \"postgresql\"\n  schemas  = [\"chat\"]\n}\n\nenum ChannelType {\n  TEXT\n  VOICE\n  CATEGORY\n\n  @@schema(\"chat\")\n}\n\nenum FriendRequestStatus {\n  PENDING\n  ACCEPTED\n  DECLINED\n  CANCELLED\n\n  @@schema(\"chat\")\n}\n\nmodel User {\n  userId          BigInt                @id @default(autoincrement()) @map(\"user_id\")\n  userTagId       String?               @unique @map(\"user_tag_id\")\n  username        String                @unique\n  avatarUrl       String?               @map(\"avatar_url\")\n  roleTitle       String?               @map(\"role_title\")\n  currentActivity String?               @map(\"current_activity\")\n  lastPresence    String?               @map(\"last_presence\")\n  guilds          Guild[]               @relation(\"GuildOwner\")\n  members         Member[]\n  messages        Message[]\n  reactions       Reaction[]\n  friendships     Friendship[]          @relation(\"FriendshipUser\")\n  friendOf        Friendship[]          @relation(\"FriendshipFriend\")\n  dmChannels      DirectChannelMember[]\n  invitesCreated  Invite[]\n\n  requestsSent     FriendRequest[] @relation(\"RequestFrom\")\n  requestsReceived FriendRequest[] @relation(\"RequestTo\")\n  blocksMade       Block[]         @relation(\"BlockMaker\")\n  blocksReceived   Block[]         @relation(\"BlockTarget\")\n\n  bansReceived GuildBan[] @relation(\"BanTarget\")\n  bansIssued   GuildBan[] @relation(\"BanIssuer\")\n\n  @@map(\"user\")\n  @@schema(\"chat\")\n}\n\nmodel Guild {\n  guildId     BigInt     @id @default(autoincrement()) @map(\"guild_id\")\n  name        String\n  iconUrl     String?    @map(\"icon_url\")\n  ownerId     BigInt     @map(\"owner_id\")\n  memberCount Int        @default(0) @map(\"member_count\")\n  owner       User       @relation(\"GuildOwner\", fields: [ownerId], references: [userId])\n  channels    Channel[]\n  members     Member[]\n  roles       Role[]\n  invites     Invite[]\n  bans        GuildBan[]\n\n  @@index([ownerId])\n  @@map(\"guild\")\n  @@schema(\"chat\")\n}\n\nmodel GuildBan {\n  guildId    BigInt   @map(\"guild_id\")\n  userId     BigInt   @map(\"user_id\")\n  bannedById BigInt   @map(\"banned_by_id\")\n  reason     String?\n  createdAt  DateTime @default(now()) @map(\"created_at\")\n  guild      Guild    @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  user       User     @relation(\"BanTarget\", fields: [userId], references: [userId], onDelete: Cascade)\n  bannedBy   User     @relation(\"BanIssuer\", fields: [bannedById], references: [userId])\n\n  @@id([guildId, userId])\n  @@index([userId])\n  @@map(\"guild_ban\")\n  @@schema(\"chat\")\n}\n\n// Owns the sequence chat.channel_channel_id_seq.\n// DirectChannel reuses it: one id space for rooms and DMs.\nmodel Channel {\n  channelId  BigInt      @id @default(autoincrement()) @map(\"channel_id\")\n  guildId    BigInt      @map(\"guild_id\")\n  name       String\n  topic      String?\n  icon       String?\n  capacity   Int         @default(100)\n  type       ChannelType @default(TEXT)\n  categoryId BigInt?     @map(\"category_id\")\n  position   Int         @default(0)\n  guild      Guild       @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  category   Channel?    @relation(\"Category\", fields: [categoryId], references: [channelId], onDelete: SetNull)\n  children   Channel[]   @relation(\"Category\")\n  messages   Message[]   @relation(\"ChannelMessages\")\n\n  @@index([guildId, position])\n  @@map(\"channel\")\n  @@schema(\"chat\")\n}\n\nmodel Member {\n  guildId        BigInt   @map(\"guild_id\")\n  userId         BigInt   @map(\"user_id\")\n  nickname       String?\n  roleIds        Json     @default(\"[]\") @map(\"role_ids\")\n  joinedAt       DateTime @default(now()) @map(\"joined_at\")\n  voiceChannelId BigInt?  @map(\"voice_channel_id\")\n  guild          Guild    @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  user           User     @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@id([guildId, userId])\n  @@index([userId])\n  @@map(\"member\")\n  @@schema(\"chat\")\n}\n\nmodel Role {\n  roleId      BigInt @id @default(autoincrement()) @map(\"role_id\")\n  guildId     BigInt @map(\"guild_id\")\n  name        String\n  permissions BigInt @default(0)\n  position    Int    @default(0)\n  guild       Guild  @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n\n  @@index([guildId])\n  @@map(\"role\")\n  @@schema(\"chat\")\n}\n\nmodel Message {\n  messageId   BigInt    @id @default(autoincrement()) @map(\"message_id\")\n  channelId   BigInt?   @map(\"channel_id\")\n  dmChannelId BigInt?   @map(\"dm_channel_id\")\n  authorId    BigInt    @map(\"author_id\")\n  content     String\n  embeds      Json?\n  replyToId   BigInt?   @map(\"reply_to_id\")\n  createdAt   DateTime  @default(now()) @map(\"created_at\")\n  editedAt    DateTime? @map(\"edited_at\")\n\n  channel   Channel?       @relation(\"ChannelMessages\", fields: [channelId], references: [channelId], onDelete: Cascade, map: \"message_channel_id_fkey\")\n  dmChannel DirectChannel? @relation(\"DmChannelMessages\", fields: [dmChannelId], references: [channelId], onDelete: Cascade, map: \"message_dm_channel_id_fkey\")\n  author    User           @relation(fields: [authorId], references: [userId])\n  replyTo   Message?       @relation(\"MessageReply\", fields: [replyToId], references: [messageId], onDelete: SetNull)\n  replies   Message[]      @relation(\"MessageReply\")\n  reactions Reaction[]\n  files     File[]\n\n  @@index([channelId, messageId])\n  @@index([dmChannelId, messageId])\n  @@index([replyToId])\n  @@map(\"message\")\n  @@schema(\"chat\")\n}\n\nmodel Reaction {\n  reactionId BigInt   @id @default(autoincrement()) @map(\"reaction_id\")\n  messageId  BigInt   @map(\"message_id\")\n  userId     BigInt   @map(\"user_id\")\n  emoji      String\n  createdAt  DateTime @default(now()) @map(\"created_at\")\n  message    Message  @relation(fields: [messageId], references: [messageId], onDelete: Cascade)\n  user       User     @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@unique([messageId, userId, emoji])\n  @@index([messageId])\n  @@map(\"reaction\")\n  @@schema(\"chat\")\n}\n\nmodel File {\n  fileId    BigInt  @id @default(autoincrement()) @map(\"file_id\")\n  messageId BigInt  @map(\"message_id\")\n  name      String\n  size      Int\n  type      String\n  path      String\n  message   Message @relation(fields: [messageId], references: [messageId], onDelete: Cascade)\n\n  @@index([messageId])\n  @@map(\"file\")\n  @@schema(\"chat\")\n}\n\nmodel Friendship {\n  userId    BigInt   @map(\"user_id\")\n  friendId  BigInt   @map(\"friend_id\")\n  createdAt DateTime @default(now()) @map(\"created_at\")\n  user      User     @relation(\"FriendshipUser\", fields: [userId], references: [userId], onDelete: Cascade)\n  friend    User     @relation(\"FriendshipFriend\", fields: [friendId], references: [userId], onDelete: Cascade)\n\n  @@id([userId, friendId])\n  @@index([friendId])\n  @@map(\"friendship\")\n  @@schema(\"chat\")\n}\n\nmodel FriendRequest {\n  requestId  BigInt              @id @default(autoincrement()) @map(\"request_id\")\n  fromId     BigInt              @map(\"from_id\")\n  toId       BigInt              @map(\"to_id\")\n  status     FriendRequestStatus @default(PENDING)\n  createdAt  DateTime            @default(now()) @map(\"created_at\")\n  resolvedAt DateTime?           @map(\"resolved_at\")\n  from       User                @relation(\"RequestFrom\", fields: [fromId], references: [userId], onDelete: Cascade)\n  to         User                @relation(\"RequestTo\", fields: [toId], references: [userId], onDelete: Cascade)\n\n  @@index([toId, status])\n  @@index([fromId, status])\n  @@map(\"friend_request\")\n  @@schema(\"chat\")\n}\n\nmodel Block {\n  blockerId BigInt   @map(\"blocker_id\")\n  blockedId BigInt   @map(\"blocked_id\")\n  createdAt DateTime @default(now()) @map(\"created_at\")\n  blocker   User     @relation(\"BlockMaker\", fields: [blockerId], references: [userId], onDelete: Cascade)\n  blocked   User     @relation(\"BlockTarget\", fields: [blockedId], references: [userId], onDelete: Cascade)\n\n  @@id([blockerId, blockedId])\n  @@index([blockedId])\n  @@map(\"block\")\n  @@schema(\"chat\")\n}\n\nmodel Invite {\n  inviteId    BigInt    @id @default(autoincrement()) @map(\"invite_id\")\n  guildId     BigInt    @map(\"guild_id\")\n  code        String    @unique\n  createdById BigInt    @map(\"created_by_id\")\n  createdAt   DateTime  @default(now()) @map(\"created_at\")\n  expiresAt   DateTime? @map(\"expires_at\")\n  guild       Guild     @relation(fields: [guildId], references: [guildId], onDelete: Cascade)\n  createdBy   User      @relation(fields: [createdById], references: [userId])\n\n  @@index([guildId])\n  @@map(\"invite\")\n  @@schema(\"chat\")\n}\n\n// Shares chat.channel_channel_id_seq with Channel.\n// userA < userB always (pair uniqueness).\nmodel DirectChannel {\n  channelId BigInt                @id @default(dbgenerated(\"nextval('chat.channel_channel_id_seq'::regclass)\")) @map(\"channel_id\")\n  userA     BigInt                @map(\"user_a\")\n  userB     BigInt                @map(\"user_b\")\n  createdAt DateTime              @default(now()) @map(\"created_at\")\n  members   DirectChannelMember[]\n  messages  Message[]             @relation(\"DmChannelMessages\")\n\n  @@unique([userA, userB])\n  @@map(\"direct_channel\")\n  @@schema(\"chat\")\n}\n\nmodel DirectChannelMember {\n  channelId         BigInt        @map(\"channel_id\")\n  userId            BigInt        @map(\"user_id\")\n  lastReadMessageId BigInt?       @map(\"last_read_message_id\")\n  channel           DirectChannel @relation(fields: [channelId], references: [channelId], onDelete: Cascade)\n  user              User          @relation(fields: [userId], references: [userId], onDelete: Cascade)\n\n  @@id([channelId, userId])\n  @@index([userId])\n  @@index([channelId])\n  @@map(\"direct_channel_member\")\n  @@schema(\"chat\")\n}\n",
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
config.runtimeDataModel = JSON.parse("{\"models\":{\"User\":{\"fields\":[{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"userTagId\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"user_tag_id\"},{\"name\":\"username\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"avatarUrl\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"avatar_url\"},{\"name\":\"roleTitle\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"role_title\"},{\"name\":\"currentActivity\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"current_activity\"},{\"name\":\"lastPresence\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"last_presence\"},{\"name\":\"guilds\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildOwner\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"Member\",\"relationName\":\"MemberToUser\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageToUser\"},{\"name\":\"reactions\",\"kind\":\"object\",\"type\":\"Reaction\",\"relationName\":\"ReactionToUser\"},{\"name\":\"friendships\",\"kind\":\"object\",\"type\":\"Friendship\",\"relationName\":\"FriendshipUser\"},{\"name\":\"friendOf\",\"kind\":\"object\",\"type\":\"Friendship\",\"relationName\":\"FriendshipFriend\"},{\"name\":\"dmChannels\",\"kind\":\"object\",\"type\":\"DirectChannelMember\",\"relationName\":\"DirectChannelMemberToUser\"},{\"name\":\"invitesCreated\",\"kind\":\"object\",\"type\":\"Invite\",\"relationName\":\"InviteToUser\"},{\"name\":\"requestsSent\",\"kind\":\"object\",\"type\":\"FriendRequest\",\"relationName\":\"RequestFrom\"},{\"name\":\"requestsReceived\",\"kind\":\"object\",\"type\":\"FriendRequest\",\"relationName\":\"RequestTo\"},{\"name\":\"blocksMade\",\"kind\":\"object\",\"type\":\"Block\",\"relationName\":\"BlockMaker\"},{\"name\":\"blocksReceived\",\"kind\":\"object\",\"type\":\"Block\",\"relationName\":\"BlockTarget\"},{\"name\":\"bansReceived\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"BanTarget\"},{\"name\":\"bansIssued\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"BanIssuer\"}],\"dbName\":\"user\",\"schema\":\"chat\"},\"Guild\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"iconUrl\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"icon_url\"},{\"name\":\"ownerId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"owner_id\"},{\"name\":\"memberCount\",\"kind\":\"scalar\",\"type\":\"Int\",\"dbName\":\"member_count\"},{\"name\":\"owner\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"GuildOwner\"},{\"name\":\"channels\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"ChannelToGuild\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"Member\",\"relationName\":\"GuildToMember\"},{\"name\":\"roles\",\"kind\":\"object\",\"type\":\"Role\",\"relationName\":\"GuildToRole\"},{\"name\":\"invites\",\"kind\":\"object\",\"type\":\"Invite\",\"relationName\":\"GuildToInvite\"},{\"name\":\"bans\",\"kind\":\"object\",\"type\":\"GuildBan\",\"relationName\":\"GuildToGuildBan\"}],\"dbName\":\"guild\",\"schema\":\"chat\"},\"GuildBan\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"bannedById\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"banned_by_id\"},{\"name\":\"reason\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToGuildBan\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BanTarget\"},{\"name\":\"bannedBy\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BanIssuer\"}],\"dbName\":\"guild_ban\",\"schema\":\"chat\"},\"Channel\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"topic\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"icon\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"capacity\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"type\",\"kind\":\"enum\",\"type\":\"ChannelType\"},{\"name\":\"categoryId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"category_id\"},{\"name\":\"position\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"ChannelToGuild\"},{\"name\":\"category\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"Category\"},{\"name\":\"children\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"Category\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"ChannelMessages\"}],\"dbName\":\"channel\",\"schema\":\"chat\"},\"Member\":{\"fields\":[{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"nickname\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"roleIds\",\"kind\":\"scalar\",\"type\":\"Json\",\"dbName\":\"role_ids\"},{\"name\":\"joinedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"joined_at\"},{\"name\":\"voiceChannelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"voice_channel_id\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToMember\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"MemberToUser\"}],\"dbName\":\"member\",\"schema\":\"chat\"},\"Role\":{\"fields\":[{\"name\":\"roleId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"role_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"permissions\",\"kind\":\"scalar\",\"type\":\"BigInt\"},{\"name\":\"position\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToRole\"}],\"dbName\":\"role\",\"schema\":\"chat\"},\"Message\":{\"fields\":[{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"dmChannelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"dm_channel_id\"},{\"name\":\"authorId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"author_id\"},{\"name\":\"content\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"embeds\",\"kind\":\"scalar\",\"type\":\"Json\"},{\"name\":\"replyToId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"reply_to_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"editedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"edited_at\"},{\"name\":\"channel\",\"kind\":\"object\",\"type\":\"Channel\",\"relationName\":\"ChannelMessages\"},{\"name\":\"dmChannel\",\"kind\":\"object\",\"type\":\"DirectChannel\",\"relationName\":\"DmChannelMessages\"},{\"name\":\"author\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"MessageToUser\"},{\"name\":\"replyTo\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageReply\"},{\"name\":\"replies\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageReply\"},{\"name\":\"reactions\",\"kind\":\"object\",\"type\":\"Reaction\",\"relationName\":\"MessageToReaction\"},{\"name\":\"files\",\"kind\":\"object\",\"type\":\"File\",\"relationName\":\"FileToMessage\"}],\"dbName\":\"message\",\"schema\":\"chat\"},\"Reaction\":{\"fields\":[{\"name\":\"reactionId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"reaction_id\"},{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"emoji\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"message\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"MessageToReaction\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"ReactionToUser\"}],\"dbName\":\"reaction\",\"schema\":\"chat\"},\"File\":{\"fields\":[{\"name\":\"fileId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"file_id\"},{\"name\":\"messageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"message_id\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"size\",\"kind\":\"scalar\",\"type\":\"Int\"},{\"name\":\"type\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"path\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"message\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"FileToMessage\"}],\"dbName\":\"file\",\"schema\":\"chat\"},\"Friendship\":{\"fields\":[{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"friendId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"friend_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"FriendshipUser\"},{\"name\":\"friend\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"FriendshipFriend\"}],\"dbName\":\"friendship\",\"schema\":\"chat\"},\"FriendRequest\":{\"fields\":[{\"name\":\"requestId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"request_id\"},{\"name\":\"fromId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"from_id\"},{\"name\":\"toId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"to_id\"},{\"name\":\"status\",\"kind\":\"enum\",\"type\":\"FriendRequestStatus\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"resolvedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"resolved_at\"},{\"name\":\"from\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"RequestFrom\"},{\"name\":\"to\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"RequestTo\"}],\"dbName\":\"friend_request\",\"schema\":\"chat\"},\"Block\":{\"fields\":[{\"name\":\"blockerId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"blocker_id\"},{\"name\":\"blockedId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"blocked_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"blocker\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BlockMaker\"},{\"name\":\"blocked\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"BlockTarget\"}],\"dbName\":\"block\",\"schema\":\"chat\"},\"Invite\":{\"fields\":[{\"name\":\"inviteId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"invite_id\"},{\"name\":\"guildId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"guild_id\"},{\"name\":\"code\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"createdById\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"created_by_id\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"expiresAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"expires_at\"},{\"name\":\"guild\",\"kind\":\"object\",\"type\":\"Guild\",\"relationName\":\"GuildToInvite\"},{\"name\":\"createdBy\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"InviteToUser\"}],\"dbName\":\"invite\",\"schema\":\"chat\"},\"DirectChannel\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"userA\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_a\"},{\"name\":\"userB\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_b\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"members\",\"kind\":\"object\",\"type\":\"DirectChannelMember\",\"relationName\":\"DirectChannelToDirectChannelMember\"},{\"name\":\"messages\",\"kind\":\"object\",\"type\":\"Message\",\"relationName\":\"DmChannelMessages\"}],\"dbName\":\"direct_channel\",\"schema\":\"chat\"},\"DirectChannelMember\":{\"fields\":[{\"name\":\"channelId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"channel_id\"},{\"name\":\"userId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"user_id\"},{\"name\":\"lastReadMessageId\",\"kind\":\"scalar\",\"type\":\"BigInt\",\"dbName\":\"last_read_message_id\"},{\"name\":\"channel\",\"kind\":\"object\",\"type\":\"DirectChannel\",\"relationName\":\"DirectChannelToDirectChannelMember\"},{\"name\":\"user\",\"kind\":\"object\",\"type\":\"User\",\"relationName\":\"DirectChannelMemberToUser\"}],\"dbName\":\"direct_channel_member\",\"schema\":\"chat\"}},\"enums\":{},\"types\":{}}");
config.parameterizationSchema = {
    strings: JSON.parse("[\"where\",\"orderBy\",\"cursor\",\"owner\",\"guild\",\"category\",\"children\",\"channel\",\"user\",\"members\",\"messages\",\"_count\",\"dmChannel\",\"author\",\"replyTo\",\"replies\",\"message\",\"reactions\",\"files\",\"channels\",\"roles\",\"createdBy\",\"invites\",\"bannedBy\",\"bans\",\"guilds\",\"friend\",\"friendships\",\"friendOf\",\"dmChannels\",\"invitesCreated\",\"from\",\"to\",\"requestsSent\",\"requestsReceived\",\"blocker\",\"blocked\",\"blocksMade\",\"blocksReceived\",\"bansReceived\",\"bansIssued\",\"User.findUnique\",\"User.findUniqueOrThrow\",\"User.findFirst\",\"User.findFirstOrThrow\",\"User.findMany\",\"data\",\"User.createOne\",\"User.createMany\",\"User.createManyAndReturn\",\"User.updateOne\",\"User.updateMany\",\"User.updateManyAndReturn\",\"create\",\"update\",\"User.upsertOne\",\"User.deleteOne\",\"User.deleteMany\",\"having\",\"_avg\",\"_sum\",\"_min\",\"_max\",\"User.groupBy\",\"User.aggregate\",\"Guild.findUnique\",\"Guild.findUniqueOrThrow\",\"Guild.findFirst\",\"Guild.findFirstOrThrow\",\"Guild.findMany\",\"Guild.createOne\",\"Guild.createMany\",\"Guild.createManyAndReturn\",\"Guild.updateOne\",\"Guild.updateMany\",\"Guild.updateManyAndReturn\",\"Guild.upsertOne\",\"Guild.deleteOne\",\"Guild.deleteMany\",\"Guild.groupBy\",\"Guild.aggregate\",\"GuildBan.findUnique\",\"GuildBan.findUniqueOrThrow\",\"GuildBan.findFirst\",\"GuildBan.findFirstOrThrow\",\"GuildBan.findMany\",\"GuildBan.createOne\",\"GuildBan.createMany\",\"GuildBan.createManyAndReturn\",\"GuildBan.updateOne\",\"GuildBan.updateMany\",\"GuildBan.updateManyAndReturn\",\"GuildBan.upsertOne\",\"GuildBan.deleteOne\",\"GuildBan.deleteMany\",\"GuildBan.groupBy\",\"GuildBan.aggregate\",\"Channel.findUnique\",\"Channel.findUniqueOrThrow\",\"Channel.findFirst\",\"Channel.findFirstOrThrow\",\"Channel.findMany\",\"Channel.createOne\",\"Channel.createMany\",\"Channel.createManyAndReturn\",\"Channel.updateOne\",\"Channel.updateMany\",\"Channel.updateManyAndReturn\",\"Channel.upsertOne\",\"Channel.deleteOne\",\"Channel.deleteMany\",\"Channel.groupBy\",\"Channel.aggregate\",\"Member.findUnique\",\"Member.findUniqueOrThrow\",\"Member.findFirst\",\"Member.findFirstOrThrow\",\"Member.findMany\",\"Member.createOne\",\"Member.createMany\",\"Member.createManyAndReturn\",\"Member.updateOne\",\"Member.updateMany\",\"Member.updateManyAndReturn\",\"Member.upsertOne\",\"Member.deleteOne\",\"Member.deleteMany\",\"Member.groupBy\",\"Member.aggregate\",\"Role.findUnique\",\"Role.findUniqueOrThrow\",\"Role.findFirst\",\"Role.findFirstOrThrow\",\"Role.findMany\",\"Role.createOne\",\"Role.createMany\",\"Role.createManyAndReturn\",\"Role.updateOne\",\"Role.updateMany\",\"Role.updateManyAndReturn\",\"Role.upsertOne\",\"Role.deleteOne\",\"Role.deleteMany\",\"Role.groupBy\",\"Role.aggregate\",\"Message.findUnique\",\"Message.findUniqueOrThrow\",\"Message.findFirst\",\"Message.findFirstOrThrow\",\"Message.findMany\",\"Message.createOne\",\"Message.createMany\",\"Message.createManyAndReturn\",\"Message.updateOne\",\"Message.updateMany\",\"Message.updateManyAndReturn\",\"Message.upsertOne\",\"Message.deleteOne\",\"Message.deleteMany\",\"Message.groupBy\",\"Message.aggregate\",\"Reaction.findUnique\",\"Reaction.findUniqueOrThrow\",\"Reaction.findFirst\",\"Reaction.findFirstOrThrow\",\"Reaction.findMany\",\"Reaction.createOne\",\"Reaction.createMany\",\"Reaction.createManyAndReturn\",\"Reaction.updateOne\",\"Reaction.updateMany\",\"Reaction.updateManyAndReturn\",\"Reaction.upsertOne\",\"Reaction.deleteOne\",\"Reaction.deleteMany\",\"Reaction.groupBy\",\"Reaction.aggregate\",\"File.findUnique\",\"File.findUniqueOrThrow\",\"File.findFirst\",\"File.findFirstOrThrow\",\"File.findMany\",\"File.createOne\",\"File.createMany\",\"File.createManyAndReturn\",\"File.updateOne\",\"File.updateMany\",\"File.updateManyAndReturn\",\"File.upsertOne\",\"File.deleteOne\",\"File.deleteMany\",\"File.groupBy\",\"File.aggregate\",\"Friendship.findUnique\",\"Friendship.findUniqueOrThrow\",\"Friendship.findFirst\",\"Friendship.findFirstOrThrow\",\"Friendship.findMany\",\"Friendship.createOne\",\"Friendship.createMany\",\"Friendship.createManyAndReturn\",\"Friendship.updateOne\",\"Friendship.updateMany\",\"Friendship.updateManyAndReturn\",\"Friendship.upsertOne\",\"Friendship.deleteOne\",\"Friendship.deleteMany\",\"Friendship.groupBy\",\"Friendship.aggregate\",\"FriendRequest.findUnique\",\"FriendRequest.findUniqueOrThrow\",\"FriendRequest.findFirst\",\"FriendRequest.findFirstOrThrow\",\"FriendRequest.findMany\",\"FriendRequest.createOne\",\"FriendRequest.createMany\",\"FriendRequest.createManyAndReturn\",\"FriendRequest.updateOne\",\"FriendRequest.updateMany\",\"FriendRequest.updateManyAndReturn\",\"FriendRequest.upsertOne\",\"FriendRequest.deleteOne\",\"FriendRequest.deleteMany\",\"FriendRequest.groupBy\",\"FriendRequest.aggregate\",\"Block.findUnique\",\"Block.findUniqueOrThrow\",\"Block.findFirst\",\"Block.findFirstOrThrow\",\"Block.findMany\",\"Block.createOne\",\"Block.createMany\",\"Block.createManyAndReturn\",\"Block.updateOne\",\"Block.updateMany\",\"Block.updateManyAndReturn\",\"Block.upsertOne\",\"Block.deleteOne\",\"Block.deleteMany\",\"Block.groupBy\",\"Block.aggregate\",\"Invite.findUnique\",\"Invite.findUniqueOrThrow\",\"Invite.findFirst\",\"Invite.findFirstOrThrow\",\"Invite.findMany\",\"Invite.createOne\",\"Invite.createMany\",\"Invite.createManyAndReturn\",\"Invite.updateOne\",\"Invite.updateMany\",\"Invite.updateManyAndReturn\",\"Invite.upsertOne\",\"Invite.deleteOne\",\"Invite.deleteMany\",\"Invite.groupBy\",\"Invite.aggregate\",\"DirectChannel.findUnique\",\"DirectChannel.findUniqueOrThrow\",\"DirectChannel.findFirst\",\"DirectChannel.findFirstOrThrow\",\"DirectChannel.findMany\",\"DirectChannel.createOne\",\"DirectChannel.createMany\",\"DirectChannel.createManyAndReturn\",\"DirectChannel.updateOne\",\"DirectChannel.updateMany\",\"DirectChannel.updateManyAndReturn\",\"DirectChannel.upsertOne\",\"DirectChannel.deleteOne\",\"DirectChannel.deleteMany\",\"DirectChannel.groupBy\",\"DirectChannel.aggregate\",\"DirectChannelMember.findUnique\",\"DirectChannelMember.findUniqueOrThrow\",\"DirectChannelMember.findFirst\",\"DirectChannelMember.findFirstOrThrow\",\"DirectChannelMember.findMany\",\"DirectChannelMember.createOne\",\"DirectChannelMember.createMany\",\"DirectChannelMember.createManyAndReturn\",\"DirectChannelMember.updateOne\",\"DirectChannelMember.updateMany\",\"DirectChannelMember.updateManyAndReturn\",\"DirectChannelMember.upsertOne\",\"DirectChannelMember.deleteOne\",\"DirectChannelMember.deleteMany\",\"DirectChannelMember.groupBy\",\"DirectChannelMember.aggregate\",\"AND\",\"OR\",\"NOT\",\"channelId\",\"userId\",\"lastReadMessageId\",\"equals\",\"in\",\"notIn\",\"lt\",\"lte\",\"gt\",\"gte\",\"not\",\"userA\",\"userB\",\"createdAt\",\"userA_userB\",\"every\",\"some\",\"none\",\"inviteId\",\"guildId\",\"code\",\"createdById\",\"expiresAt\",\"contains\",\"startsWith\",\"endsWith\",\"blockerId\",\"blockedId\",\"requestId\",\"fromId\",\"toId\",\"FriendRequestStatus\",\"status\",\"resolvedAt\",\"friendId\",\"fileId\",\"messageId\",\"name\",\"size\",\"type\",\"path\",\"reactionId\",\"emoji\",\"dmChannelId\",\"authorId\",\"content\",\"embeds\",\"replyToId\",\"editedAt\",\"string_contains\",\"string_starts_with\",\"string_ends_with\",\"array_starts_with\",\"array_ends_with\",\"array_contains\",\"roleId\",\"permissions\",\"position\",\"nickname\",\"roleIds\",\"joinedAt\",\"voiceChannelId\",\"topic\",\"icon\",\"capacity\",\"ChannelType\",\"categoryId\",\"bannedById\",\"reason\",\"iconUrl\",\"ownerId\",\"memberCount\",\"userTagId\",\"username\",\"avatarUrl\",\"roleTitle\",\"currentActivity\",\"lastPresence\",\"blockerId_blockedId\",\"userId_friendId\",\"guildId_userId\",\"messageId_userId_emoji\",\"channelId_userId\",\"is\",\"isNot\",\"connectOrCreate\",\"upsert\",\"createMany\",\"set\",\"disconnect\",\"delete\",\"connect\",\"updateMany\",\"deleteMany\",\"increment\",\"decrement\",\"multiply\",\"divide\"]"),
    graph: "mQmcAfABGAkAAPMDACAKAADMAwAgEQAA9AMAIBkAAPIDACAbAAD1AwAgHAAA9QMAIB0AAMsDACAeAAD2AwAgIQAA9wMAICIAAPcDACAlAAD4AwAgJgAA-AMAICcAAPkDACAoAAD5AwAgoQIAAO8DADCiAgAAZAAQowIAAO8DADClAgQAAAAB7AIBAAAAAe0CAQAAAAHuAgEA8AMAIe8CAQDwAwAh8AIBAPADACHxAgEA8AMAIQEAAAABACAOAwAA_AMAIAkAAPMDACATAACbBAAgFAAAnQQAIBYAAPYDACAYAAD5AwAgoQIAAJwEADCiAgAAAwAQowIAAJwEADC3AgQAyQMAIckCAQDxAwAh6QIBAPADACHqAgQAyQMAIesCAgCHBAAhBwMAAPYHACAJAADvBwAgEwAA_AcAIBQAAP0HACAWAADyBwAgGAAA9QcAIOkCAACeBAAgDgMAAPwDACAJAADzAwAgEwAAmwQAIBQAAJ0EACAWAAD2AwAgGAAA-QMAIKECAACcBAAwogIAAAMAEKMCAACcBAAwtwIEAAAAAckCAQDxAwAh6QIBAPADACHqAgQAyQMAIesCAgCHBAAhAwAAAAMAIAEAAAQAMAIAAAUAIBAEAACEBAAgBQAAlQQAIAYAAJsEACAKAADMAwAgoQIAAJkEADCiAgAABwAQowIAAJkEADCkAgQAyQMAIbcCBADJAwAhyQIBAPEDACHLAgAAmgTmAiLdAgIAhwQAIeICAQDwAwAh4wIBAPADACHkAgIAhwQAIeYCBACLBAAhBwQAAPcHACAFAAD6BwAgBgAA_AcAIAoAAIEFACDiAgAAngQAIOMCAACeBAAg5gIAAJ4EACAQBAAAhAQAIAUAAJUEACAGAACbBAAgCgAAzAMAIKECAACZBAAwogIAAAcAEKMCAACZBAAwpAIEAAAAAbcCBADJAwAhyQIBAPEDACHLAgAAmgTmAiLdAgIAhwQAIeICAQDwAwAh4wIBAPADACHkAgIAhwQAIeYCBACLBAAhAwAAAAcAIAEAAAgAMAIAAAkAIAEAAAAHACADAAAABwAgAQAACAAwAgAACQAgEwcAAJUEACAMAACWBAAgDQAA_AMAIA4AAJcEACAPAADMAwAgEQAA9AMAIBIAAJgEACChAgAAkwQAMKICAAANABCjAgAAkwQAMKQCBACLBAAhsQJAAMoDACHIAgQAyQMAIc8CBACLBAAh0AIEAMkDACHRAgEA8QMAIdICAACUBAAg0wIEAIsEACHUAkAA_wMAIQwHAAD6BwAgDAAA-QcAIA0AAPYHACAOAAD4BwAgDwAAgQUAIBEAAPAHACASAAD7BwAgpAIAAJ4EACDPAgAAngQAINICAACeBAAg0wIAAJ4EACDUAgAAngQAIBMHAACVBAAgDAAAlgQAIA0AAPwDACAOAACXBAAgDwAAzAMAIBEAAPQDACASAACYBAAgoQIAAJMEADCiAgAADQAQowIAAJMEADCkAgQAiwQAIbECQADKAwAhyAIEAAAAAc8CBACLBAAh0AIEAMkDACHRAgEA8QMAIdICAACUBAAg0wIEAIsEACHUAkAA_wMAIQMAAAANACABAAAOADACAAAPACABAAAABwAgCQkAAMsDACAKAADMAwAgoQIAAMgDADCiAgAAEgAQowIAAMgDADCkAgQAyQMAIa8CBADJAwAhsAIEAMkDACGxAkAAygMAIQEAAAASACAIBwAAkgQAIAgAAPwDACChAgAAkQQAMKICAAAUABCjAgAAkQQAMKQCBADJAwAhpQIEAMkDACGmAgQAiwQAIQMHAAD5BwAgCAAA9gcAIKYCAACeBAAgCQcAAJIEACAIAAD8AwAgoQIAAJEEADCiAgAAFAAQowIAAJEEADCkAgQAyQMAIaUCBADJAwAhpgIEAIsEACH2AgAAkAQAIAMAAAAUACABAAAVADACAAAWACADAAAADQAgAQAADgAwAgAADwAgAQAAABQAIAEAAAANACABAAAADQAgAwAAAA0AIAEAAA4AMAIAAA8AIAoIAAD8AwAgEAAAjQQAIKECAACPBAAwogIAAB0AEKMCAACPBAAwpQIEAMkDACGxAkAAygMAIcgCBADJAwAhzQIEAMkDACHOAgEA8QMAIQIIAAD2BwAgEAAA-AcAIAsIAAD8AwAgEAAAjQQAIKECAACPBAAwogIAAB0AEKMCAACPBAAwpQIEAMkDACGxAkAAygMAIcgCBADJAwAhzQIEAAAAAc4CAQDxAwAh9QIAAI4EACADAAAAHQAgAQAAHgAwAgAAHwAgChAAAI0EACChAgAAjAQAMKICAAAhABCjAgAAjAQAMMcCBADJAwAhyAIEAMkDACHJAgEA8QMAIcoCAgCHBAAhywIBAPEDACHMAgEA8QMAIQEQAAD4BwAgChAAAI0EACChAgAAjAQAMKICAAAhABCjAgAAjAQAMMcCBAAAAAHIAgQAyQMAIckCAQDxAwAhygICAIcEACHLAgEA8QMAIcwCAQDxAwAhAwAAACEAIAEAACIAMAIAACMAIAEAAAANACABAAAAHQAgAQAAACEAIAEAAAAHACABAAAADQAgCwQAAIQEACAIAAD8AwAgoQIAAIkEADCiAgAAKgAQowIAAIkEADClAgQAyQMAIbcCBADJAwAh3gIBAPADACHfAgAAigQAIOACQADKAwAh4QIEAIsEACEEBAAA9wcAIAgAAPYHACDeAgAAngQAIOECAACeBAAgDAQAAIQEACAIAAD8AwAgoQIAAIkEADCiAgAAKgAQowIAAIkEADClAgQAyQMAIbcCBADJAwAh3gIBAPADACHfAgAAigQAIOACQADKAwAh4QIEAIsEACH0AgAAiAQAIAMAAAAqACABAAArADACAAAsACAJBAAAhAQAIKECAACGBAAwogIAAC4AEKMCAACGBAAwtwIEAMkDACHJAgEA8QMAIdsCBADJAwAh3AIEAMkDACHdAgIAhwQAIQEEAAD3BwAgCQQAAIQEACChAgAAhgQAMKICAAAuABCjAgAAhgQAMLcCBADJAwAhyQIBAPEDACHbAgQAAAAB3AIEAMkDACHdAgIAhwQAIQMAAAAuACABAAAvADACAAAwACALBAAAhAQAIBUAAPwDACChAgAAhQQAMKICAAAyABCjAgAAhQQAMLECQADKAwAhtgIEAMkDACG3AgQAyQMAIbgCAQDxAwAhuQIEAMkDACG6AkAA_wMAIQMEAAD3BwAgFQAA9gcAILoCAACeBAAgCwQAAIQEACAVAAD8AwAgoQIAAIUEADCiAgAAMgAQowIAAIUEADCxAkAAygMAIbYCBAAAAAG3AgQAyQMAIbgCAQAAAAG5AgQAyQMAIboCQAD_AwAhAwAAADIAIAEAADMAMAIAADQAIAsEAACEBAAgCAAA_AMAIBcAAPwDACChAgAAgwQAMKICAAA2ABCjAgAAgwQAMKUCBADJAwAhsQJAAMoDACG3AgQAyQMAIecCBADJAwAh6AIBAPADACEEBAAA9wcAIAgAAPYHACAXAAD2BwAg6AIAAJ4EACAMBAAAhAQAIAgAAPwDACAXAAD8AwAgoQIAAIMEADCiAgAANgAQowIAAIMEADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHnAgQAyQMAIegCAQDwAwAh9AIAAIIEACADAAAANgAgAQAANwAwAgAAOAAgAQAAAAcAIAEAAAAqACABAAAALgAgAQAAADIAIAEAAAA2ACADAAAAKgAgAQAAKwAwAgAALAAgAwAAAA0AIAEAAA4AMAIAAA8AIAMAAAAdACABAAAeADACAAAfACAICAAA_AMAIBoAAPwDACChAgAAgQQAMKICAABCABCjAgAAgQQAMKUCBADJAwAhsQJAAMoDACHGAgQAyQMAIQIIAAD2BwAgGgAA9gcAIAkIAAD8AwAgGgAA_AMAIKECAACBBAAwogIAAEIAEKMCAACBBAAwpQIEAMkDACGxAkAAygMAIcYCBADJAwAh8wIAAIAEACADAAAAQgAgAQAAQwAwAgAARAAgAwAAAEIAIAEAAEMAMAIAAEQAIAMAAAAUACABAAAVADACAAAWACADAAAAMgAgAQAAMwAwAgAANAAgCx8AAPwDACAgAAD8AwAgoQIAAP0DADCiAgAASQAQowIAAP0DADCxAkAAygMAIcACBADJAwAhwQIEAMkDACHCAgQAyQMAIcQCAAD-A8QCIsUCQAD_AwAhAx8AAPYHACAgAAD2BwAgxQIAAJ4EACALHwAA_AMAICAAAPwDACChAgAA_QMAMKICAABJABCjAgAA_QMAMLECQADKAwAhwAIEAAAAAcECBADJAwAhwgIEAMkDACHEAgAA_gPEAiLFAkAA_wMAIQMAAABJACABAABKADACAABLACADAAAASQAgAQAASgAwAgAASwAgCCMAAPwDACAkAAD8AwAgoQIAAPsDADCiAgAATgAQowIAAPsDADCxAkAAygMAIb4CBADJAwAhvwIEAMkDACECIwAA9gcAICQAAPYHACAJIwAA_AMAICQAAPwDACChAgAA-wMAMKICAABOABCjAgAA-wMAMLECQADKAwAhvgIEAMkDACG_AgQAyQMAIfICAAD6AwAgAwAAAE4AIAEAAE8AMAIAAFAAIAMAAABOACABAABPADACAABQACADAAAANgAgAQAANwAwAgAAOAAgAwAAADYAIAEAADcAMAIAADgAIAEAAAADACABAAAAKgAgAQAAAA0AIAEAAAAdACABAAAAQgAgAQAAAEIAIAEAAAAUACABAAAAMgAgAQAAAEkAIAEAAABJACABAAAATgAgAQAAAE4AIAEAAAA2ACABAAAANgAgAQAAAAEAIBgJAADzAwAgCgAAzAMAIBEAAPQDACAZAADyAwAgGwAA9QMAIBwAAPUDACAdAADLAwAgHgAA9gMAICEAAPcDACAiAAD3AwAgJQAA-AMAICYAAPgDACAnAAD5AwAgKAAA-QMAIKECAADvAwAwogIAAGQAEKMCAADvAwAwpQIEAMkDACHsAgEA8AMAIe0CAQDxAwAh7gIBAPADACHvAgEA8AMAIfACAQDwAwAh8QIBAPADACETCQAA7wcAIAoAAIEFACARAADwBwAgGQAA7gcAIBsAAPEHACAcAADxBwAgHQAAgAUAIB4AAPIHACAhAADzBwAgIgAA8wcAICUAAPQHACAmAAD0BwAgJwAA9QcAICgAAPUHACDsAgAAngQAIO4CAACeBAAg7wIAAJ4EACDwAgAAngQAIPECAACeBAAgAwAAAGQAIAEAAGUAMAIAAAEAIAMAAABkACABAABlADACAAABACADAAAAZAAgAQAAZQAwAgAAAQAgFQkAAOEHACAKAADiBwAgEQAA4wcAIBkAAOAHACAbAADkBwAgHAAA5QcAIB0AAOYHACAeAADnBwAgIQAA6AcAICIAAOkHACAlAADqBwAgJgAA6wcAICcAAOwHACAoAADtBwAgpQIEAAAAAewCAQAAAAHtAgEAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAQEuAABpACAHpQIEAAAAAewCAQAAAAHtAgEAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAQEuAABrADABLgAAawAwFQkAAMkGACAKAADKBgAgEQAAywYAIBkAAMgGACAbAADMBgAgHAAAzQYAIB0AAM4GACAeAADPBgAgIQAA0AYAICIAANEGACAlAADSBgAgJgAA0wYAICcAANQGACAoAADVBgAgpQIEAKUEACHsAgEAxgUAIe0CAQC8BAAh7gIBAMYFACHvAgEAxgUAIfACAQDGBQAh8QIBAMYFACECAAAAAQAgLgAAbgAgB6UCBAClBAAh7AIBAMYFACHtAgEAvAQAIe4CAQDGBQAh7wIBAMYFACHwAgEAxgUAIfECAQDGBQAhAgAAAGQAIC4AAHAAIAIAAABkACAuAABwACADAAAAAQAgNQAAaQAgNgAAbgAgAQAAAAEAIAEAAABkACAKCwAAwwYAIDsAAMQGACA8AADHBgAgPQAAxgYAID4AAMUGACDsAgAAngQAIO4CAACeBAAg7wIAAJ4EACDwAgAAngQAIPECAACeBAAgCqECAADuAwAwogIAAHcAEKMCAADuAwAwpQIEALkDACHsAgEA4wMAIe0CAQDOAwAh7gIBAOMDACHvAgEA4wMAIfACAQDjAwAh8QIBAOMDACEDAAAAZAAgAQAAdgAwOgAAdwAgAwAAAGQAIAEAAGUAMAIAAAEAIAEAAAAFACABAAAABQAgAwAAAAMAIAEAAAQAMAIAAAUAIAMAAAADACABAAAEADACAAAFACADAAAAAwAgAQAABAAwAgAABQAgCwMAAL0GACAJAAC_BgAgEwAAvgYAIBQAAMAGACAWAADBBgAgGAAAwgYAILcCBAAAAAHJAgEAAAAB6QIBAAAAAeoCBAAAAAHrAgIAAAABAS4AAH8AIAW3AgQAAAAByQIBAAAAAekCAQAAAAHqAgQAAAAB6wICAAAAAQEuAACBAQAwAS4AAIEBADALAwAA_gUAIAkAAIAGACATAAD_BQAgFAAAgQYAIBYAAIIGACAYAACDBgAgtwIEAKUEACHJAgEAvAQAIekCAQDGBQAh6gIEAKUEACHrAgIAzwQAIQIAAAAFACAuAACEAQAgBbcCBAClBAAhyQIBALwEACHpAgEAxgUAIeoCBAClBAAh6wICAM8EACECAAAAAwAgLgAAhgEAIAIAAAADACAuAACGAQAgAwAAAAUAIDUAAH8AIDYAAIQBACABAAAABQAgAQAAAAMAIAYLAAD5BQAgOwAA-gUAIDwAAP0FACA9AAD8BQAgPgAA-wUAIOkCAACeBAAgCKECAADtAwAwogIAAI0BABCjAgAA7QMAMLcCBAC5AwAhyQIBAM4DACHpAgEA4wMAIeoCBAC5AwAh6wICANsDACEDAAAAAwAgAQAAjAEAMDoAAI0BACADAAAAAwAgAQAABAAwAgAABQAgAQAAADgAIAEAAAA4ACADAAAANgAgAQAANwAwAgAAOAAgAwAAADYAIAEAADcAMAIAADgAIAMAAAA2ACABAAA3ADACAAA4ACAIBAAA9gUAIAgAAPcFACAXAAD4BQAgpQIEAAAAAbECQAAAAAG3AgQAAAAB5wIEAAAAAegCAQAAAAEBLgAAlQEAIAWlAgQAAAABsQJAAAAAAbcCBAAAAAHnAgQAAAAB6AIBAAAAAQEuAACXAQAwAS4AAJcBADAIBAAA8wUAIAgAAPQFACAXAAD1BQAgpQIEAKUEACGxAkAArwQAIbcCBAClBAAh5wIEAKUEACHoAgEAxgUAIQIAAAA4ACAuAACaAQAgBaUCBAClBAAhsQJAAK8EACG3AgQApQQAIecCBAClBAAh6AIBAMYFACECAAAANgAgLgAAnAEAIAIAAAA2ACAuAACcAQAgAwAAADgAIDUAAJUBACA2AACaAQAgAQAAADgAIAEAAAA2ACAGCwAA7gUAIDsAAO8FACA8AADyBQAgPQAA8QUAID4AAPAFACDoAgAAngQAIAihAgAA7AMAMKICAACjAQAQowIAAOwDADClAgQAuQMAIbECQADEAwAhtwIEALkDACHnAgQAuQMAIegCAQDjAwAhAwAAADYAIAEAAKIBADA6AACjAQAgAwAAADYAIAEAADcAMAIAADgAIAEAAAAJACABAAAACQAgAwAAAAcAIAEAAAgAMAIAAAkAIAMAAAAHACABAAAIADACAAAJACADAAAABwAgAQAACAAwAgAACQAgDQQAAOoFACAFAADtBQAgBgAA6wUAIAoAAOwFACCkAgQAAAABtwIEAAAAAckCAQAAAAHLAgAAAOYCAt0CAgAAAAHiAgEAAAAB4wIBAAAAAeQCAgAAAAHmAgQAAAABAS4AAKsBACAJpAIEAAAAAbcCBAAAAAHJAgEAAAABywIAAADmAgLdAgIAAAAB4gIBAAAAAeMCAQAAAAHkAgIAAAAB5gIEAAAAAQEuAACtAQAwAS4AAK0BADABAAAABwAgDQQAANEFACAFAADSBQAgBgAA0wUAIAoAANQFACCkAgQApQQAIbcCBAClBAAhyQIBALwEACHLAgAA0AXmAiLdAgIAzwQAIeICAQDGBQAh4wIBAMYFACHkAgIAzwQAIeYCBACkBAAhAgAAAAkAIC4AALEBACAJpAIEAKUEACG3AgQApQQAIckCAQC8BAAhywIAANAF5gIi3QICAM8EACHiAgEAxgUAIeMCAQDGBQAh5AICAM8EACHmAgQApAQAIQIAAAAHACAuAACzAQAgAgAAAAcAIC4AALMBACABAAAABwAgAwAAAAkAIDUAAKsBACA2AACxAQAgAQAAAAkAIAEAAAAHACAICwAAywUAIDsAAMwFACA8AADPBQAgPQAAzgUAID4AAM0FACDiAgAAngQAIOMCAACeBAAg5gIAAJ4EACAMoQIAAOgDADCiAgAAuwEAEKMCAADoAwAwpAIEALkDACG3AgQAuQMAIckCAQDOAwAhywIAAOkD5gIi3QICANsDACHiAgEA4wMAIeMCAQDjAwAh5AICANsDACHmAgQAugMAIQMAAAAHACABAAC6AQAwOgAAuwEAIAMAAAAHACABAAAIADACAAAJACABAAAALAAgAQAAACwAIAMAAAAqACABAAArADACAAAsACADAAAAKgAgAQAAKwAwAgAALAAgAwAAACoAIAEAACsAMAIAACwAIAgEAADJBQAgCAAAygUAIKUCBAAAAAG3AgQAAAAB3gIBAAAAAd8CgAAAAAHgAkAAAAAB4QIEAAAAAQEuAADDAQAgBqUCBAAAAAG3AgQAAAAB3gIBAAAAAd8CgAAAAAHgAkAAAAAB4QIEAAAAAQEuAADFAQAwAS4AAMUBADAIBAAAxwUAIAgAAMgFACClAgQApQQAIbcCBAClBAAh3gIBAMYFACHfAoAAAAAB4AJAAK8EACHhAgQApAQAIQIAAAAsACAuAADIAQAgBqUCBAClBAAhtwIEAKUEACHeAgEAxgUAId8CgAAAAAHgAkAArwQAIeECBACkBAAhAgAAACoAIC4AAMoBACACAAAAKgAgLgAAygEAIAMAAAAsACA1AADDAQAgNgAAyAEAIAEAAAAsACABAAAAKgAgBwsAAMEFACA7AADCBQAgPAAAxQUAID0AAMQFACA-AADDBQAg3gIAAJ4EACDhAgAAngQAIAmhAgAA4gMAMKICAADRAQAQowIAAOIDADClAgQAuQMAIbcCBAC5AwAh3gIBAOMDACHfAgAA5AMAIOACQADEAwAh4QIEALoDACEDAAAAKgAgAQAA0AEAMDoAANEBACADAAAAKgAgAQAAKwAwAgAALAAgAQAAADAAIAEAAAAwACADAAAALgAgAQAALwAwAgAAMAAgAwAAAC4AIAEAAC8AMAIAADAAIAMAAAAuACABAAAvADACAAAwACAGBAAAwAUAILcCBAAAAAHJAgEAAAAB2wIEAAAAAdwCBAAAAAHdAgIAAAABAS4AANkBACAFtwIEAAAAAckCAQAAAAHbAgQAAAAB3AIEAAAAAd0CAgAAAAEBLgAA2wEAMAEuAADbAQAwBgQAAL8FACC3AgQApQQAIckCAQC8BAAh2wIEAKUEACHcAgQApQQAId0CAgDPBAAhAgAAADAAIC4AAN4BACAFtwIEAKUEACHJAgEAvAQAIdsCBAClBAAh3AIEAKUEACHdAgIAzwQAIQIAAAAuACAuAADgAQAgAgAAAC4AIC4AAOABACADAAAAMAAgNQAA2QEAIDYAAN4BACABAAAAMAAgAQAAAC4AIAULAAC6BQAgOwAAuwUAIDwAAL4FACA9AAC9BQAgPgAAvAUAIAihAgAA4QMAMKICAADnAQAQowIAAOEDADC3AgQAuQMAIckCAQDOAwAh2wIEALkDACHcAgQAuQMAId0CAgDbAwAhAwAAAC4AIAEAAOYBADA6AADnAQAgAwAAAC4AIAEAAC8AMAIAADAAIAEAAAAPACABAAAADwAgAwAAAA0AIAEAAA4AMAIAAA8AIAMAAAANACABAAAOADACAAAPACADAAAADQAgAQAADgAwAgAADwAgEAcAAOoEACAMAADrBAAgDQAA7AQAIA4AAPEEACAPAADtBAAgEQAA7gQAIBIAAO8EACCkAgQAAAABsQJAAAAAAcgCBAAAAAHPAgQAAAAB0AIEAAAAAdECAQAAAAHSAoAAAAAB0wIEAAAAAdQCQAAAAAEBLgAA7wEAIAmkAgQAAAABsQJAAAAAAcgCBAAAAAHPAgQAAAAB0AIEAAAAAdECAQAAAAHSAoAAAAAB0wIEAAAAAdQCQAAAAAEBLgAA8QEAMAEuAADxAQAwAQAAAAcAIAEAAAASACABAAAADQAgEAcAAL8EACAMAADoBAAgDQAAwAQAIA4AAMEEACAPAADCBAAgEQAAwwQAIBIAAMQEACCkAgQApAQAIbECQACvBAAhyAIEAKUEACHPAgQApAQAIdACBAClBAAh0QIBALwEACHSAoAAAAAB0wIEAKQEACHUAkAAvQQAIQIAAAAPACAuAAD3AQAgCaQCBACkBAAhsQJAAK8EACHIAgQApQQAIc8CBACkBAAh0AIEAKUEACHRAgEAvAQAIdICgAAAAAHTAgQApAQAIdQCQAC9BAAhAgAAAA0AIC4AAPkBACACAAAADQAgLgAA-QEAIAEAAAAHACABAAAAEgAgAQAAAA0AIAMAAAAPACA1AADvAQAgNgAA9wEAIAEAAAAPACABAAAADQAgCgsAALUFACA7AAC2BQAgPAAAuQUAID0AALgFACA-AAC3BQAgpAIAAJ4EACDPAgAAngQAINICAACeBAAg0wIAAJ4EACDUAgAAngQAIAyhAgAA3gMAMKICAACDAgAQowIAAN4DADCkAgQAugMAIbECQADEAwAhyAIEALkDACHPAgQAugMAIdACBAC5AwAh0QIBAM4DACHSAgAA3wMAINMCBAC6AwAh1AJAAM8DACEDAAAADQAgAQAAggIAMDoAAIMCACADAAAADQAgAQAADgAwAgAADwAgAQAAAB8AIAEAAAAfACADAAAAHQAgAQAAHgAwAgAAHwAgAwAAAB0AIAEAAB4AMAIAAB8AIAMAAAAdACABAAAeADACAAAfACAHCAAA3wQAIBAAALQFACClAgQAAAABsQJAAAAAAcgCBAAAAAHNAgQAAAABzgIBAAAAAQEuAACLAgAgBaUCBAAAAAGxAkAAAAAByAIEAAAAAc0CBAAAAAHOAgEAAAABAS4AAI0CADABLgAAjQIAMAcIAADdBAAgEAAAswUAIKUCBAClBAAhsQJAAK8EACHIAgQApQQAIc0CBAClBAAhzgIBALwEACECAAAAHwAgLgAAkAIAIAWlAgQApQQAIbECQACvBAAhyAIEAKUEACHNAgQApQQAIc4CAQC8BAAhAgAAAB0AIC4AAJICACACAAAAHQAgLgAAkgIAIAMAAAAfACA1AACLAgAgNgAAkAIAIAEAAAAfACABAAAAHQAgBQsAAK4FACA7AACvBQAgPAAAsgUAID0AALEFACA-AACwBQAgCKECAADdAwAwogIAAJkCABCjAgAA3QMAMKUCBAC5AwAhsQJAAMQDACHIAgQAuQMAIc0CBAC5AwAhzgIBAM4DACEDAAAAHQAgAQAAmAIAMDoAAJkCACADAAAAHQAgAQAAHgAwAgAAHwAgAQAAACMAIAEAAAAjACADAAAAIQAgAQAAIgAwAgAAIwAgAwAAACEAIAEAACIAMAIAACMAIAMAAAAhACABAAAiADACAAAjACAHEAAArQUAIMcCBAAAAAHIAgQAAAAByQIBAAAAAcoCAgAAAAHLAgEAAAABzAIBAAAAAQEuAAChAgAgBscCBAAAAAHIAgQAAAAByQIBAAAAAcoCAgAAAAHLAgEAAAABzAIBAAAAAQEuAACjAgAwAS4AAKMCADAHEAAArAUAIMcCBAClBAAhyAIEAKUEACHJAgEAvAQAIcoCAgDPBAAhywIBALwEACHMAgEAvAQAIQIAAAAjACAuAACmAgAgBscCBAClBAAhyAIEAKUEACHJAgEAvAQAIcoCAgDPBAAhywIBALwEACHMAgEAvAQAIQIAAAAhACAuAACoAgAgAgAAACEAIC4AAKgCACADAAAAIwAgNQAAoQIAIDYAAKYCACABAAAAIwAgAQAAACEAIAULAACnBQAgOwAAqAUAIDwAAKsFACA9AACqBQAgPgAAqQUAIAmhAgAA2gMAMKICAACvAgAQowIAANoDADDHAgQAuQMAIcgCBAC5AwAhyQIBAM4DACHKAgIA2wMAIcsCAQDOAwAhzAIBAM4DACEDAAAAIQAgAQAArgIAMDoAAK8CACADAAAAIQAgAQAAIgAwAgAAIwAgAQAAAEQAIAEAAABEACADAAAAQgAgAQAAQwAwAgAARAAgAwAAAEIAIAEAAEMAMAIAAEQAIAMAAABCACABAABDADACAABEACAFCAAApQUAIBoAAKYFACClAgQAAAABsQJAAAAAAcYCBAAAAAEBLgAAtwIAIAOlAgQAAAABsQJAAAAAAcYCBAAAAAEBLgAAuQIAMAEuAAC5AgAwBQgAAKMFACAaAACkBQAgpQIEAKUEACGxAkAArwQAIcYCBAClBAAhAgAAAEQAIC4AALwCACADpQIEAKUEACGxAkAArwQAIcYCBAClBAAhAgAAAEIAIC4AAL4CACACAAAAQgAgLgAAvgIAIAMAAABEACA1AAC3AgAgNgAAvAIAIAEAAABEACABAAAAQgAgBQsAAJ4FACA7AACfBQAgPAAAogUAID0AAKEFACA-AACgBQAgBqECAADZAwAwogIAAMUCABCjAgAA2QMAMKUCBAC5AwAhsQJAAMQDACHGAgQAuQMAIQMAAABCACABAADEAgAwOgAAxQIAIAMAAABCACABAABDADACAABEACABAAAASwAgAQAAAEsAIAMAAABJACABAABKADACAABLACADAAAASQAgAQAASgAwAgAASwAgAwAAAEkAIAEAAEoAMAIAAEsAIAgfAACcBQAgIAAAnQUAILECQAAAAAHAAgQAAAABwQIEAAAAAcICBAAAAAHEAgAAAMQCAsUCQAAAAAEBLgAAzQIAIAaxAkAAAAABwAIEAAAAAcECBAAAAAHCAgQAAAABxAIAAADEAgLFAkAAAAABAS4AAM8CADABLgAAzwIAMAgfAACaBQAgIAAAmwUAILECQACvBAAhwAIEAKUEACHBAgQApQQAIcICBAClBAAhxAIAAJkFxAIixQJAAL0EACECAAAASwAgLgAA0gIAIAaxAkAArwQAIcACBAClBAAhwQIEAKUEACHCAgQApQQAIcQCAACZBcQCIsUCQAC9BAAhAgAAAEkAIC4AANQCACACAAAASQAgLgAA1AIAIAMAAABLACA1AADNAgAgNgAA0gIAIAEAAABLACABAAAASQAgBgsAAJQFACA7AACVBQAgPAAAmAUAID0AAJcFACA-AACWBQAgxQIAAJ4EACAJoQIAANUDADCiAgAA2wIAEKMCAADVAwAwsQJAAMQDACHAAgQAuQMAIcECBAC5AwAhwgIEALkDACHEAgAA1gPEAiLFAkAAzwMAIQMAAABJACABAADaAgAwOgAA2wIAIAMAAABJACABAABKADACAABLACABAAAAUAAgAQAAAFAAIAMAAABOACABAABPADACAABQACADAAAATgAgAQAATwAwAgAAUAAgAwAAAE4AIAEAAE8AMAIAAFAAIAUjAACSBQAgJAAAkwUAILECQAAAAAG-AgQAAAABvwIEAAAAAQEuAADjAgAgA7ECQAAAAAG-AgQAAAABvwIEAAAAAQEuAADlAgAwAS4AAOUCADAFIwAAkAUAICQAAJEFACCxAkAArwQAIb4CBAClBAAhvwIEAKUEACECAAAAUAAgLgAA6AIAIAOxAkAArwQAIb4CBAClBAAhvwIEAKUEACECAAAATgAgLgAA6gIAIAIAAABOACAuAADqAgAgAwAAAFAAIDUAAOMCACA2AADoAgAgAQAAAFAAIAEAAABOACAFCwAAiwUAIDsAAIwFACA8AACPBQAgPQAAjgUAID4AAI0FACAGoQIAANQDADCiAgAA8QIAEKMCAADUAwAwsQJAAMQDACG-AgQAuQMAIb8CBAC5AwAhAwAAAE4AIAEAAPACADA6AADxAgAgAwAAAE4AIAEAAE8AMAIAAFAAIAEAAAA0ACABAAAANAAgAwAAADIAIAEAADMAMAIAADQAIAMAAAAyACABAAAzADACAAA0ACADAAAAMgAgAQAAMwAwAgAANAAgCAQAAIkFACAVAACKBQAgsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAbkCBAAAAAG6AkAAAAABAS4AAPkCACAGsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAbkCBAAAAAG6AkAAAAABAS4AAPsCADABLgAA-wIAMAgEAACHBQAgFQAAiAUAILECQACvBAAhtgIEAKUEACG3AgQApQQAIbgCAQC8BAAhuQIEAKUEACG6AkAAvQQAIQIAAAA0ACAuAAD-AgAgBrECQACvBAAhtgIEAKUEACG3AgQApQQAIbgCAQC8BAAhuQIEAKUEACG6AkAAvQQAIQIAAAAyACAuAACAAwAgAgAAADIAIC4AAIADACADAAAANAAgNQAA-QIAIDYAAP4CACABAAAANAAgAQAAADIAIAYLAACCBQAgOwAAgwUAIDwAAIYFACA9AACFBQAgPgAAhAUAILoCAACeBAAgCaECAADNAwAwogIAAIcDABCjAgAAzQMAMLECQADEAwAhtgIEALkDACG3AgQAuQMAIbgCAQDOAwAhuQIEALkDACG6AkAAzwMAIQMAAAAyACABAACGAwAwOgAAhwMAIAMAAAAyACABAAAzADACAAA0ACAKCQAAywMAIAoAAMwDACChAgAAyAMAMKICAAASABCjAgAAyAMAMKQCBAAAAAGvAgQAyQMAIbACBADJAwAhsQJAAMoDACGyAgAAxwMAIAEAAACKAwAgAQAAAIoDACACCQAAgAUAIAoAAIEFACADAAAAEgAgAQAAjQMAMAIAAIoDACADAAAAEgAgAQAAjQMAMAIAAIoDACADAAAAEgAgAQAAjQMAMAIAAIoDACAGCQAA_gQAIAoAAP8EACCkAgQAAAABrwIEAAAAAbACBAAAAAGxAkAAAAABAS4AAJEDACAEpAIEAAAAAa8CBAAAAAGwAgQAAAABsQJAAAAAAQEuAACTAwAwAS4AAJMDADAGCQAAsAQAIAoAALEEACCkAgQApQQAIa8CBAClBAAhsAIEAKUEACGxAkAArwQAIQIAAACKAwAgLgAAlgMAIASkAgQApQQAIa8CBAClBAAhsAIEAKUEACGxAkAArwQAIQIAAAASACAuAACYAwAgAgAAABIAIC4AAJgDACADAAAAigMAIDUAAJEDACA2AACWAwAgAQAAAIoDACABAAAAEgAgBQsAAKoEACA7AACrBAAgPAAArgQAID0AAK0EACA-AACsBAAgB6ECAADDAwAwogIAAJ8DABCjAgAAwwMAMKQCBAC5AwAhrwIEALkDACGwAgQAuQMAIbECQADEAwAhAwAAABIAIAEAAJ4DADA6AACfAwAgAwAAABIAIAEAAI0DADACAACKAwAgAQAAABYAIAEAAAAWACADAAAAFAAgAQAAFQAwAgAAFgAgAwAAABQAIAEAABUAMAIAABYAIAMAAAAUACABAAAVADACAAAWACAFBwAAqAQAIAgAAKkEACCkAgQAAAABpQIEAAAAAaYCBAAAAAEBLgAApwMAIAOkAgQAAAABpQIEAAAAAaYCBAAAAAEBLgAAqQMAMAEuAACpAwAwBQcAAKYEACAIAACnBAAgpAIEAKUEACGlAgQApQQAIaYCBACkBAAhAgAAABYAIC4AAKwDACADpAIEAKUEACGlAgQApQQAIaYCBACkBAAhAgAAABQAIC4AAK4DACACAAAAFAAgLgAArgMAIAMAAAAWACA1AACnAwAgNgAArAMAIAEAAAAWACABAAAAFAAgBgsAAJ8EACA7AACgBAAgPAAAowQAID0AAKIEACA-AAChBAAgpgIAAJ4EACAGoQIAALgDADCiAgAAtQMAEKMCAAC4AwAwpAIEALkDACGlAgQAuQMAIaYCBAC6AwAhAwAAABQAIAEAALQDADA6AAC1AwAgAwAAABQAIAEAABUAMAIAABYAIAahAgAAuAMAMKICAAC1AwAQowIAALgDADCkAgQAuQMAIaUCBAC5AwAhpgIEALoDACENCwAAwAMAIDsAAMEDACA8AADCAwAgPQAAwgMAID4AAMIDACCnAgQAAAABqAIEAAAABKkCBAAAAASqAgQAAAABqwIEAAAAAawCBAAAAAGtAgQAAAABrgIEAL8DACENCwAAvAMAIDsAAL0DACA8AAC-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-AMAICYAAPgDACAnAAD5AwAgKAAA-QMAIKECAADvAwAwogIAAGQAEKMCAADvAwAwpQIEAMkDACHsAgEA8AMAIe0CAQDxAwAh7gIBAPADACHvAgEA8AMAIfACAQDwAwAh8QIBAPADACELpwIBAAAAAagCAQAAAAWpAgEAAAAFqgIBAAAAAasCAQAAAAGsAgEAAAABrQIBAAAAAa4CAQDnAwAhuwIBAAAAAbwCAQAAAAG9AgEAAAABC6cCAQAAAAGoAgEAAAAEqQIBAAAABKoCAQAAAAGrAgEAAAABrAIBAAAAAa0CAQAAAAGuAgEA0wMAIbsCAQAAAAG8AgEAAAABvQIBAAAAAQOzAgAAAwAgtAIAAAMAILUCAAADACADswIAACoAILQCAAAqACC1AgAAKgAgA7MCAAAdACC0AgAAHQAgtQIAAB0AIAOzAgAAQgAgtAIAAEIAILUCAABCACADswIAADIAILQCAAAyACC1AgAAMgAgA7MCAABJACC0AgAASQAgtQIAAEkAIAOzAgAATgAgtAIAAE4AILUCAABOACADswIAADYAILQCAAA2ACC1AgAANgAgAr4CBAAAAAG_AgQAAAABCCMAAPwDACAkAAD8AwAgoQIAAPsDADCiAgAATgAQowIAAPsDADCxAkAAygMAIb4CBADJAwAhvwIEAMkDACEaCQAA8wMAIAoAAMwDACARAAD0AwAgGQAA8gMAIBsAAPUDACAcAAD1AwAgHQAAywMAIB4AAPYDACAhAAD3AwAgIgAA9wMAICUAAPgDACAmAAD4AwAgJwAA-QMAICgAAPkDACChAgAA7wMAMKICAABkABCjAgAA7wMAMKUCBADJAwAh7AIBAPADACHtAgEA8QMAIe4CAQDwAwAh7wIBAPADACHwAgEA8AMAIfECAQDwAwAh9wIAAGQAIPgCAABkACALHwAA_AMAICAAAPwDACChAgAA_QMAMKICAABJABCjAgAA_QMAMLECQADKAwAhwAIEAMkDACHBAgQAyQMAIcICBADJAwAhxAIAAP4DxAIixQJAAP8DACEEpwIAAADEAgKoAgAAAMQCCKkCAAAAxAIIrgIAANgDxAIiCKcCQAAAAAGoAkAAAAAFqQJAAAAABaoCQAAAAAGrAkAAAAABrAJAAAAAAa0CQAAAAAGuAkAA0QMAIQKlAgQAAAABxgIEAAAAAQgIAAD8AwAgGgAA_AMAIKECAACBBAAwogIAAEIAEKMCAACBBAAwpQIEAMkDACGxAkAAygMAIcYCBADJAwAhAqUCBAAAAAG3AgQAAAABCwQAAIQEACAIAAD8AwAgFwAA_AMAIKECAACDBAAwogIAADYAEKMCAACDBAAwpQIEAMkDACGxAkAAygMAIbcCBADJAwAh5wIEAMkDACHoAgEA8AMAIRADAAD8AwAgCQAA8wMAIBMAAJsEACAUAACdBAAgFgAA9gMAIBgAAPkDACChAgAAnAQAMKICAAADABCjAgAAnAQAMLcCBADJAwAhyQIBAPEDACHpAgEA8AMAIeoCBADJAwAh6wICAIcEACH3AgAAAwAg-AIAAAMAIAsEAACEBAAgFQAA_AMAIKECAACFBAAwogIAADIAEKMCAACFBAAwsQJAAMoDACG2AgQAyQMAIbcCBADJAwAhuAIBAPEDACG5AgQAyQMAIboCQAD_AwAhCQQAAIQEACChAgAAhgQAMKICAAAuABCjAgAAhgQAMLcCBADJAwAhyQIBAPEDACHbAgQAyQMAIdwCBADJAwAh3QICAIcEACEIpwICAAAAAagCAgAAAASpAgIAAAAEqgICAAAAAasCAgAAAAGsAgIAAAABrQICAAAAAa4CAgDAAwAhAqUCBAAAAAG3AgQAAAABCwQAAIQEACAIAAD8AwAgoQIAAIkEADCiAgAAKgAQowIAAIkEADClAgQAyQMAIbcCBADJAwAh3gIBAPADACHfAgAAigQAIOACQADKAwAh4QIEAIsEACEMpwKAAAAAAaoCgAAAAAGrAoAAAAABrAKAAAAAAa0CgAAAAAGuAoAAAAAB1QIBAAAAAdYCAQAAAAHXAgEAAAAB2AKAAAAAAdkCgAAAAAHaAoAAAAABCKcCBAAAAAGoAgQAAAAFqQIEAAAABaoCBAAAAAGrAgQAAAABrAIEAAAAAa0CBAAAAAGuAgQAvgMAIQoQAACNBAAgoQIAAIwEADCiAgAAIQAQowIAAIwEADDHAgQAyQMAIcgCBADJAwAhyQIBAPEDACHKAgIAhwQAIcsCAQDxAwAhzAIBAPEDACEVBwAAlQQAIAwAAJYEACANAAD8AwAgDgAAlwQAIA8AAMwDACARAAD0AwAgEgAAmAQAIKECAACTBAAwogIAAA0AEKMCAACTBAAwpAIEAIsEACGxAkAAygMAIcgCBADJAwAhzwIEAIsEACHQAgQAyQMAIdECAQDxAwAh0gIAAJQEACDTAgQAiwQAIdQCQAD_AwAh9wIAAA0AIPgCAAANACADpQIEAAAAAcgCBAAAAAHOAgEAAAABCggAAPwDACAQAACNBAAgoQIAAI8EADCiAgAAHQAQowIAAI8EADClAgQAyQMAIbECQADKAwAhyAIEAMkDACHNAgQAyQMAIc4CAQDxAwAhAqQCBAAAAAGlAgQAAAABCAcAAJIEACAIAAD8AwAgoQIAAJEEADCiAgAAFAAQowIAAJEEADCkAgQAyQMAIaUCBADJAwAhpgIEAIsEACELCQAAywMAIAoAAMwDACChAgAAyAMAMKICAAASABCjAgAAyAMAMKQCBADJAwAhrwIEAMkDACGwAgQAyQMAIbECQADKAwAh9wIAABIAIPgCAAASACATBwAAlQQAIAwAAJYEACANAAD8AwAgDgAAlwQAIA8AAMwDACARAAD0AwAgEgAAmAQAIKECAACTBAAwogIAAA0AEKMCAACTBAAwpAIEAIsEACGxAkAAygMAIcgCBADJAwAhzwIEAIsEACHQAgQAyQMAIdECAQDxAwAh0gIAAJQEACDTAgQAiwQAIdQCQAD_AwAhDKcCgAAAAAGqAoAAAAABqwKAAAAAAawCgAAAAAGtAoAAAAABrgKAAAAAAdUCAQAAAAHWAgEAAAAB1wIBAAAAAdgCgAAAAAHZAoAAAAAB2gKAAAAAARIEAACEBAAgBQAAlQQAIAYAAJsEACAKAADMAwAgoQIAAJkEADCiAgAABwAQowIAAJkEADCkAgQAyQMAIbcCBADJAwAhyQIBAPEDACHLAgAAmgTmAiLdAgIAhwQAIeICAQDwAwAh4wIBAPADACHkAgIAhwQAIeYCBACLBAAh9wIAAAcAIPgCAAAHACALCQAAywMAIAoAAMwDACChAgAAyAMAMKICAAASABCjAgAAyAMAMKQCBADJAwAhrwIEAMkDACGwAgQAyQMAIbECQADKAwAh9wIAABIAIPgCAAASACAVBwAAlQQAIAwAAJYEACANAAD8AwAgDgAAlwQAIA8AAMwDACARAAD0AwAgEgAAmAQAIKECAACTBAAwogIAAA0AEKMCAACTBAAwpAIEAIsEACGxAkAAygMAIcgCBADJAwAhzwIEAIsEACHQAgQAyQMAIdECAQDxAwAh0gIAAJQEACDTAgQAiwQAIdQCQAD_AwAh9wIAAA0AIPgCAAANACADswIAACEAILQCAAAhACC1AgAAIQAgEAQAAIQEACAFAACVBAAgBgAAmwQAIAoAAMwDACChAgAAmQQAMKICAAAHABCjAgAAmQQAMKQCBADJAwAhtwIEAMkDACHJAgEA8QMAIcsCAACaBOYCIt0CAgCHBAAh4gIBAPADACHjAgEA8AMAIeQCAgCHBAAh5gIEAIsEACEEpwIAAADmAgKoAgAAAOYCCKkCAAAA5gIIrgIAAOsD5gIiA7MCAAAHACC0AgAABwAgtQIAAAcAIA4DAAD8AwAgCQAA8wMAIBMAAJsEACAUAACdBAAgFgAA9gMAIBgAAPkDACChAgAAnAQAMKICAAADABCjAgAAnAQAMLcCBADJAwAhyQIBAPEDACHpAgEA8AMAIeoCBADJAwAh6wICAIcEACEDswIAAC4AILQCAAAuACC1AgAALgAgAAAAAAAABfwCBAAAAAGCAwQAAAABgwMEAAAAAYQDBAAAAAGFAwQAAAABBfwCBAAAAAGCAwQAAAABgwMEAAAAAYQDBAAAAAGFAwQAAAABBTUAAJIJACA2AACYCQAg-QIAAJMJACD6AgAAlwkAIP8CAACKAwAgBTUAAJAJACA2AACVCQAg-QIAAJEJACD6AgAAlAkAIP8CAAABACADNQAAkgkAIPkCAACTCQAg_wIAAIoDACADNQAAkAkAIPkCAACRCQAg_wIAAAEAIAAAAAAAAfwCQAAAAAELNQAA8gQAMDYAAPcEADD5AgAA8wQAMPoCAAD0BAAw-wIAAPUEACD8AgAA9gQAMP0CAAD2BAAw_gIAAPYEADD_AgAA9gQAMIADAAD4BAAwgQMAAPkEADALNQAAsgQAMDYAALcEADD5AgAAswQAMPoCAAC0BAAw-wIAALUEACD8AgAAtgQAMP0CAAC2BAAw_gIAALYEADD_AgAAtgQAMIADAAC4BAAwgQMAALkEADAOBwAA6gQAIA0AAOwEACAOAADxBAAgDwAA7QQAIBEAAO4EACASAADvBAAgpAIEAAAAAbECQAAAAAHIAgQAAAAB0AIEAAAAAdECAQAAAAHSAoAAAAAB0wIEAAAAAdQCQAAAAAECAAAADwAgNQAA8AQAIAMAAAAPACA1AADwBAAgNgAAvgQAIAEuAACPCQAwEwcAAJUEACAMAACWBAAgDQAA_AMAIA4AAJcEACAPAADMAwAgEQAA9AMAIBIAAJgEACChAgAAkwQAMKICAAANABCjAgAAkwQAMKQCBACLBAAhsQJAAMoDACHIAgQAAAABzwIEAIsEACHQAgQAyQMAIdECAQDxAwAh0gIAAJQEACDTAgQAiwQAIdQCQAD_AwAhAgAAAA8AIC4AAL4EACACAAAAugQAIC4AALsEACAMoQIAALkEADCiAgAAugQAEKMCAAC5BAAwpAIEAIsEACGxAkAAygMAIcgCBADJAwAhzwIEAIsEACHQAgQAyQMAIdECAQDxAwAh0gIAAJQEACDTAgQAiwQAIdQCQAD_AwAhDKECAAC5BAAwogIAALoEABCjAgAAuQQAMKQCBACLBAAhsQJAAMoDACHIAgQAyQMAIc8CBACLBAAh0AIEAMkDACHRAgEA8QMAIdICAACUBAAg0wIEAIsEACHUAkAA_wMAIQikAgQApAQAIbECQACvBAAhyAIEAKUEACHQAgQApQQAIdECAQC8BAAh0gKAAAAAAdMCBACkBAAh1AJAAL0EACEB_AIBAAAAAQH8AkAAAAABDgcAAL8EACANAADABAAgDgAAwQQAIA8AAMIEACARAADDBAAgEgAAxAQAIKQCBACkBAAhsQJAAK8EACHIAgQApQQAIdACBAClBAAh0QIBALwEACHSAoAAAAAB0wIEAKQEACHUAkAAvQQAIQc1AAD5CAAgNgAAjQkAIPkCAAD6CAAg-gIAAIwJACD9AgAABwAg_gIAAAcAIP8CAAAJACAFNQAA9QgAIDYAAIoJACD5AgAA9ggAIPoCAACJCQAg_wIAAAEAIAc1AADzCAAgNgAAhwkAIPkCAAD0CAAg-gIAAIYJACD9AgAADQAg_gIAAA0AIP8CAAAPACALNQAA4AQAMDYAAOQEADD5AgAA4QQAMPoCAADiBAAw-wIAAOMEACD8AgAAtgQAMP0CAAC2BAAw_gIAALYEADD_AgAAtgQAMIADAADlBAAwgQMAALkEADALNQAA0gQAMDYAANcEADD5AgAA0wQAMPoCAADUBAAw-wIAANUEACD8AgAA1gQAMP0CAADWBAAw_gIAANYEADD_AgAA1gQAMIADAADYBAAwgQMAANkEADALNQAAxQQAMDYAAMoEADD5AgAAxgQAMPoCAADHBAAw-wIAAMgEACD8AgAAyQQAMP0CAADJBAAw_gIAAMkEADD_AgAAyQQAMIADAADLBAAwgQMAAMwEADAFxwIEAAAAAckCAQAAAAHKAgIAAAABywIBAAAAAcwCAQAAAAECAAAAIwAgNQAA0QQAIAMAAAAjACA1AADRBAAgNgAA0AQAIAEuAACFCQAwChAAAI0EACChAgAAjAQAMKICAAAhABCjAgAAjAQAMMcCBAAAAAHIAgQAyQMAIckCAQDxAwAhygICAIcEACHLAgEA8QMAIcwCAQDxAwAhAgAAACMAIC4AANAEACACAAAAzQQAIC4AAM4EACAJoQIAAMwEADCiAgAAzQQAEKMCAADMBAAwxwIEAMkDACHIAgQAyQMAIckCAQDxAwAhygICAIcEACHLAgEA8QMAIcwCAQDxAwAhCaECAADMBAAwogIAAM0EABCjAgAAzAQAMMcCBADJAwAhyAIEAMkDACHJAgEA8QMAIcoCAgCHBAAhywIBAPEDACHMAgEA8QMAIQXHAgQApQQAIckCAQC8BAAhygICAM8EACHLAgEAvAQAIcwCAQC8BAAhBfwCAgAAAAGCAwIAAAABgwMCAAAAAYQDAgAAAAGFAwIAAAABBccCBAClBAAhyQIBALwEACHKAgIAzwQAIcsCAQC8BAAhzAIBALwEACEFxwIEAAAAAckCAQAAAAHKAgIAAAABywIBAAAAAcwCAQAAAAEFCAAA3wQAIKUCBAAAAAGxAkAAAAABzQIEAAAAAc4CAQAAAAECAAAAHwAgNQAA3gQAIAMAAAAfACA1AADeBAAgNgAA3AQAIAEuAACECQAwCwgAAPwDACAQAACNBAAgoQIAAI8EADCiAgAAHQAQowIAAI8EADClAgQAyQMAIbECQADKAwAhyAIEAMkDACHNAgQAAAABzgIBAPEDACH1AgAAjgQAIAIAAAAfACAuAADcBAAgAgAAANoEACAuAADbBAAgCKECAADZBAAwogIAANoEABCjAgAA2QQAMKUCBADJAwAhsQJAAMoDACHIAgQAyQMAIc0CBADJAwAhzgIBAPEDACEIoQIAANkEADCiAgAA2gQAEKMCAADZBAAwpQIEAMkDACGxAkAAygMAIcgCBADJAwAhzQIEAMkDACHOAgEA8QMAIQSlAgQApQQAIbECQACvBAAhzQIEAKUEACHOAgEAvAQAIQUIAADdBAAgpQIEAKUEACGxAkAArwQAIc0CBAClBAAhzgIBALwEACEFNQAA_wgAIDYAAIIJACD5AgAAgAkAIPoCAACBCQAg_wIAAAEAIAUIAADfBAAgpQIEAAAAAbECQAAAAAHNAgQAAAABzgIBAAAAAQM1AAD_CAAg-QIAAIAJACD_AgAAAQAgDgcAAOoEACAMAADrBAAgDQAA7AQAIA8AAO0EACARAADuBAAgEgAA7wQAIKQCBAAAAAGxAkAAAAAByAIEAAAAAc8CBAAAAAHQAgQAAAAB0QIBAAAAAdICgAAAAAHUAkAAAAABAgAAAA8AIDUAAOkEACADAAAADwAgNQAA6QQAIDYAAOcEACABLgAA_ggAMAIAAAAPACAuAADnBAAgAgAAALoEACAuAADmBAAgCKQCBACkBAAhsQJAAK8EACHIAgQApQQAIc8CBACkBAAh0AIEAKUEACHRAgEAvAQAIdICgAAAAAHUAkAAvQQAIQ4HAAC_BAAgDAAA6AQAIA0AAMAEACAPAADCBAAgEQAAwwQAIBIAAMQEACCkAgQApAQAIbECQACvBAAhyAIEAKUEACHPAgQApAQAIdACBAClBAAh0QIBALwEACHSAoAAAAAB1AJAAL0EACEHNQAA9wgAIDYAAPwIACD5AgAA-AgAIPoCAAD7CAAg_QIAABIAIP4CAAASACD_AgAAigMAIA4HAADqBAAgDAAA6wQAIA0AAOwEACAPAADtBAAgEQAA7gQAIBIAAO8EACCkAgQAAAABsQJAAAAAAcgCBAAAAAHPAgQAAAAB0AIEAAAAAdECAQAAAAHSAoAAAAAB1AJAAAAAAQM1AAD5CAAg-QIAAPoIACD_AgAACQAgAzUAAPcIACD5AgAA-AgAIP8CAACKAwAgAzUAAPUIACD5AgAA9ggAIP8CAAABACAENQAA4AQAMPkCAADhBAAw-wIAAOMEACD_AgAAtgQAMAQ1AADSBAAw-QIAANMEADD7AgAA1QQAIP8CAADWBAAwBDUAAMUEADD5AgAAxgQAMPsCAADIBAAg_wIAAMkEADAOBwAA6gQAIA0AAOwEACAOAADxBAAgDwAA7QQAIBEAAO4EACASAADvBAAgpAIEAAAAAbECQAAAAAHIAgQAAAAB0AIEAAAAAdECAQAAAAHSAoAAAAAB0wIEAAAAAdQCQAAAAAEDNQAA8wgAIPkCAAD0CAAg_wIAAA8AIAMIAACpBAAgpQIEAAAAAaYCBAAAAAECAAAAFgAgNQAA_QQAIAMAAAAWACA1AAD9BAAgNgAA_AQAIAEuAADyCAAwCQcAAJIEACAIAAD8AwAgoQIAAJEEADCiAgAAFAAQowIAAJEEADCkAgQAyQMAIaUCBADJAwAhpgIEAIsEACH2AgAAkAQAIAIAAAAWACAuAAD8BAAgAgAAAPoEACAuAAD7BAAgBqECAAD5BAAwogIAAPoEABCjAgAA-QQAMKQCBADJAwAhpQIEAMkDACGmAgQAiwQAIQahAgAA-QQAMKICAAD6BAAQowIAAPkEADCkAgQAyQMAIaUCBADJAwAhpgIEAIsEACECpQIEAKUEACGmAgQApAQAIQMIAACnBAAgpQIEAKUEACGmAgQApAQAIQMIAACpBAAgpQIEAAAAAaYCBAAAAAEENQAA8gQAMPkCAADzBAAw-wIAAPUEACD_AgAA9gQAMAQ1AACyBAAw-QIAALMEADD7AgAAtQQAIP8CAAC2BAAwAAAAAAAAAAU1AADqCAAgNgAA8AgAIPkCAADrCAAg-gIAAO8IACD_AgAABQAgBTUAAOgIACA2AADtCAAg-QIAAOkIACD6AgAA7AgAIP8CAAABACADNQAA6ggAIPkCAADrCAAg_wIAAAUAIAM1AADoCAAg-QIAAOkIACD_AgAAAQAgAAAAAAAFNQAA4AgAIDYAAOYIACD5AgAA4QgAIPoCAADlCAAg_wIAAAEAIAU1AADeCAAgNgAA4wgAIPkCAADfCAAg-gIAAOIIACD_AgAAAQAgAzUAAOAIACD5AgAA4QgAIP8CAAABACADNQAA3ggAIPkCAADfCAAg_wIAAAEAIAAAAAAAAfwCAAAAxAICBTUAANYIACA2AADcCAAg-QIAANcIACD6AgAA2wgAIP8CAAABACAFNQAA1AgAIDYAANkIACD5AgAA1QgAIPoCAADYCAAg_wIAAAEAIAM1AADWCAAg-QIAANcIACD_AgAAAQAgAzUAANQIACD5AgAA1QgAIP8CAAABACAAAAAAAAU1AADMCAAgNgAA0ggAIPkCAADNCAAg-gIAANEIACD_AgAAAQAgBTUAAMoIACA2AADPCAAg-QIAAMsIACD6AgAAzggAIP8CAAABACADNQAAzAgAIPkCAADNCAAg_wIAAAEAIAM1AADKCAAg-QIAAMsIACD_AgAAAQAgAAAAAAAFNQAAxQgAIDYAAMgIACD5AgAAxggAIPoCAADHCAAg_wIAAA8AIAM1AADFCAAg-QIAAMYIACD_AgAADwAgAAAAAAAFNQAAwAgAIDYAAMMIACD5AgAAwQgAIPoCAADCCAAg_wIAAA8AIAM1AADACAAg-QIAAMEIACD_AgAADwAgAAAAAAAAAAAAAAU1AAC7CAAgNgAAvggAIPkCAAC8CAAg-gIAAL0IACD_AgAABQAgAzUAALsIACD5AgAAvAgAIP8CAAAFACAAAAAAAAH8AgEAAAABBTUAALMIACA2AAC5CAAg-QIAALQIACD6AgAAuAgAIP8CAAAFACAFNQAAsQgAIDYAALYIACD5AgAAsggAIPoCAAC1CAAg_wIAAAEAIAM1AACzCAAg-QIAALQIACD_AgAABQAgAzUAALEIACD5AgAAsggAIP8CAAABACAAAAAAAAH8AgAAAOYCAgU1AACnCAAgNgAArwgAIPkCAACoCAAg-gIAAK4IACD_AgAABQAgBzUAAKUIACA2AACsCAAg-QIAAKYIACD6AgAAqwgAIP0CAAAHACD-AgAABwAg_wIAAAkAIAs1AADeBQAwNgAA4wUAMPkCAADfBQAw-gIAAOAFADD7AgAA4QUAIPwCAADiBQAw_QIAAOIFADD-AgAA4gUAMP8CAADiBQAwgAMAAOQFADCBAwAA5QUAMAs1AADVBQAwNgAA2QUAMPkCAADWBQAw-gIAANcFADD7AgAA2AUAIPwCAAC2BAAw_QIAALYEADD-AgAAtgQAMP8CAAC2BAAwgAMAANoFADCBAwAAuQQAMA4MAADrBAAgDQAA7AQAIA4AAPEEACAPAADtBAAgEQAA7gQAIBIAAO8EACCxAkAAAAAByAIEAAAAAc8CBAAAAAHQAgQAAAAB0QIBAAAAAdICgAAAAAHTAgQAAAAB1AJAAAAAAQIAAAAPACA1AADdBQAgAwAAAA8AIDUAAN0FACA2AADcBQAgAS4AAKoIADACAAAADwAgLgAA3AUAIAIAAAC6BAAgLgAA2wUAIAixAkAArwQAIcgCBAClBAAhzwIEAKQEACHQAgQApQQAIdECAQC8BAAh0gKAAAAAAdMCBACkBAAh1AJAAL0EACEODAAA6AQAIA0AAMAEACAOAADBBAAgDwAAwgQAIBEAAMMEACASAADEBAAgsQJAAK8EACHIAgQApQQAIc8CBACkBAAh0AIEAKUEACHRAgEAvAQAIdICgAAAAAHTAgQApAQAIdQCQAC9BAAhDgwAAOsEACANAADsBAAgDgAA8QQAIA8AAO0EACARAADuBAAgEgAA7wQAILECQAAAAAHIAgQAAAABzwIEAAAAAdACBAAAAAHRAgEAAAAB0gKAAAAAAdMCBAAAAAHUAkAAAAABCwQAAOoFACAGAADrBQAgCgAA7AUAIKQCBAAAAAG3AgQAAAAByQIBAAAAAcsCAAAA5gIC3QICAAAAAeICAQAAAAHjAgEAAAAB5AICAAAAAQIAAAAJACA1AADpBQAgAwAAAAkAIDUAAOkFACA2AADoBQAgAS4AAKkIADAQBAAAhAQAIAUAAJUEACAGAACbBAAgCgAAzAMAIKECAACZBAAwogIAAAcAEKMCAACZBAAwpAIEAAAAAbcCBADJAwAhyQIBAPEDACHLAgAAmgTmAiLdAgIAhwQAIeICAQDwAwAh4wIBAPADACHkAgIAhwQAIeYCBACLBAAhAgAAAAkAIC4AAOgFACACAAAA5gUAIC4AAOcFACAMoQIAAOUFADCiAgAA5gUAEKMCAADlBQAwpAIEAMkDACG3AgQAyQMAIckCAQDxAwAhywIAAJoE5gIi3QICAIcEACHiAgEA8AMAIeMCAQDwAwAh5AICAIcEACHmAgQAiwQAIQyhAgAA5QUAMKICAADmBQAQowIAAOUFADCkAgQAyQMAIbcCBADJAwAhyQIBAPEDACHLAgAAmgTmAiLdAgIAhwQAIeICAQDwAwAh4wIBAPADACHkAgIAhwQAIeYCBACLBAAhCKQCBAClBAAhtwIEAKUEACHJAgEAvAQAIcsCAADQBeYCIt0CAgDPBAAh4gIBAMYFACHjAgEAxgUAIeQCAgDPBAAhCwQAANEFACAGAADTBQAgCgAA1AUAIKQCBAClBAAhtwIEAKUEACHJAgEAvAQAIcsCAADQBeYCIt0CAgDPBAAh4gIBAMYFACHjAgEAxgUAIeQCAgDPBAAhCwQAAOoFACAGAADrBQAgCgAA7AUAIKQCBAAAAAG3AgQAAAAByQIBAAAAAcsCAAAA5gIC3QICAAAAAeICAQAAAAHjAgEAAAAB5AICAAAAAQM1AACnCAAg-QIAAKgIACD_AgAABQAgBDUAAN4FADD5AgAA3wUAMPsCAADhBQAg_wIAAOIFADAENQAA1QUAMPkCAADWBQAw-wIAANgFACD_AgAAtgQAMAM1AAClCAAg-QIAAKYIACD_AgAACQAgAAAAAAAFNQAAmggAIDYAAKMIACD5AgAAmwgAIPoCAACiCAAg_wIAAAUAIAU1AACYCAAgNgAAoAgAIPkCAACZCAAg-gIAAJ8IACD_AgAAAQAgBTUAAJYIACA2AACdCAAg-QIAAJcIACD6AgAAnAgAIP8CAAABACADNQAAmggAIPkCAACbCAAg_wIAAAUAIAM1AACYCAAg-QIAAJkIACD_AgAAAQAgAzUAAJYIACD5AgAAlwgAIP8CAAABACAAAAAAAAU1AACMCAAgNgAAlAgAIPkCAACNCAAg-gIAAJMIACD_AgAAAQAgCzUAALQGADA2AAC4BgAw-QIAALUGADD6AgAAtgYAMPsCAAC3BgAg_AIAAOIFADD9AgAA4gUAMP4CAADiBQAw_wIAAOIFADCAAwAAuQYAMIEDAADlBQAwCzUAAKgGADA2AACtBgAw-QIAAKkGADD6AgAAqgYAMPsCAACrBgAg_AIAAKwGADD9AgAArAYAMP4CAACsBgAw_wIAAKwGADCAAwAArgYAMIEDAACvBgAwCzUAAJwGADA2AAChBgAw-QIAAJ0GADD6AgAAngYAMPsCAACfBgAg_AIAAKAGADD9AgAAoAYAMP4CAACgBgAw_wIAAKAGADCAAwAAogYAMIEDAACjBgAwCzUAAJAGADA2AACVBgAw-QIAAJEGADD6AgAAkgYAMPsCAACTBgAg_AIAAJQGADD9AgAAlAYAMP4CAACUBgAw_wIAAJQGADCAAwAAlgYAMIEDAACXBgAwCzUAAIQGADA2AACJBgAw-QIAAIUGADD6AgAAhgYAMPsCAACHBgAg_AIAAIgGADD9AgAAiAYAMP4CAACIBgAw_wIAAIgGADCAAwAAigYAMIEDAACLBgAwBggAAPcFACAXAAD4BQAgpQIEAAAAAbECQAAAAAHnAgQAAAAB6AIBAAAAAQIAAAA4ACA1AACPBgAgAwAAADgAIDUAAI8GACA2AACOBgAgAS4AAJIIADAMBAAAhAQAIAgAAPwDACAXAAD8AwAgoQIAAIMEADCiAgAANgAQowIAAIMEADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHnAgQAyQMAIegCAQDwAwAh9AIAAIIEACACAAAAOAAgLgAAjgYAIAIAAACMBgAgLgAAjQYAIAihAgAAiwYAMKICAACMBgAQowIAAIsGADClAgQAyQMAIbECQADKAwAhtwIEAMkDACHnAgQAyQMAIegCAQDwAwAhCKECAACLBgAwogIAAIwGABCjAgAAiwYAMKUCBADJAwAhsQJAAMoDACG3AgQAyQMAIecCBADJAwAh6AIBAPADACEEpQIEAKUEACGxAkAArwQAIecCBAClBAAh6AIBAMYFACEGCAAA9AUAIBcAAPUFACClAgQApQQAIbECQACvBAAh5wIEAKUEACHoAgEAxgUAIQYIAAD3BQAgFwAA-AUAIKUCBAAAAAGxAkAAAAAB5wIEAAAAAegCAQAAAAEGFQAAigUAILECQAAAAAG2AgQAAAABuAIBAAAAAbkCBAAAAAG6AkAAAAABAgAAADQAIDUAAJsGACADAAAANAAgNQAAmwYAIDYAAJoGACABLgAAkQgAMAsEAACEBAAgFQAA_AMAIKECAACFBAAwogIAADIAEKMCAACFBAAwsQJAAMoDACG2AgQAAAABtwIEAMkDACG4AgEAAAABuQIEAMkDACG6AkAA_wMAIQIAAAA0ACAuAACaBgAgAgAAAJgGACAuAACZBgAgCaECAACXBgAwogIAAJgGABCjAgAAlwYAMLECQADKAwAhtgIEAMkDACG3AgQAyQMAIbgCAQDxAwAhuQIEAMkDACG6AkAA_wMAIQmhAgAAlwYAMKICAACYBgAQowIAAJcGADCxAkAAygMAIbYCBADJAwAhtwIEAMkDACG4AgEA8QMAIbkCBADJAwAhugJAAP8DACEFsQJAAK8EACG2AgQApQQAIbgCAQC8BAAhuQIEAKUEACG6AkAAvQQAIQYVAACIBQAgsQJAAK8EACG2AgQApQQAIbgCAQC8BAAhuQIEAKUEACG6AkAAvQQAIQYVAACKBQAgsQJAAAAAAbYCBAAAAAG4AgEAAAABuQIEAAAAAboCQAAAAAEEyQIBAAAAAdsCBAAAAAHcAgQAAAAB3QICAAAAAQIAAAAwACA1AACnBgAgAwAAADAAIDUAAKcGACA2AACmBgAgAS4AAJAIADAJBAAAhAQAIKECAACGBAAwogIAAC4AEKMCAACGBAAwtwIEAMkDACHJAgEA8QMAIdsCBAAAAAHcAgQAyQMAId0CAgCHBAAhAgAAADAAIC4AAKYGACACAAAApAYAIC4AAKUGACAIoQIAAKMGADCiAgAApAYAEKMCAACjBgAwtwIEAMkDACHJAgEA8QMAIdsCBADJAwAh3AIEAMkDACHdAgIAhwQAIQihAgAAowYAMKICAACkBgAQowIAAKMGADC3AgQAyQMAIckCAQDxAwAh2wIEAMkDACHcAgQAyQMAId0CAgCHBAAhBMkCAQC8BAAh2wIEAKUEACHcAgQApQQAId0CAgDPBAAhBMkCAQC8BAAh2wIEAKUEACHcAgQApQQAId0CAgDPBAAhBMkCAQAAAAHbAgQAAAAB3AIEAAAAAd0CAgAAAAEGCAAAygUAIKUCBAAAAAHeAgEAAAAB3wKAAAAAAeACQAAAAAHhAgQAAAABAgAAACwAIDUAALMGACADAAAALAAgNQAAswYAIDYAALIGACABLgAAjwgAMAwEAACEBAAgCAAA_AMAIKECAACJBAAwogIAACoAEKMCAACJBAAwpQIEAMkDACG3AgQAyQMAId4CAQDwAwAh3wIAAIoEACDgAkAAygMAIeECBACLBAAh9AIAAIgEACACAAAALAAgLgAAsgYAIAIAAACwBgAgLgAAsQYAIAmhAgAArwYAMKICAACwBgAQowIAAK8GADClAgQAyQMAIbcCBADJAwAh3gIBAPADACHfAgAAigQAIOACQADKAwAh4QIEAIsEACEJoQIAAK8GADCiAgAAsAYAEKMCAACvBgAwpQIEAMkDACG3AgQAyQMAId4CAQDwAwAh3wIAAIoEACDgAkAAygMAIeECBACLBAAhBaUCBAClBAAh3gIBAMYFACHfAoAAAAAB4AJAAK8EACHhAgQApAQAIQYIAADIBQAgpQIEAKUEACHeAgEAxgUAId8CgAAAAAHgAkAArwQAIeECBACkBAAhBggAAMoFACClAgQAAAAB3gIBAAAAAd8CgAAAAAHgAkAAAAAB4QIEAAAAAQsFAADtBQAgBgAA6wUAIAoAAOwFACCkAgQAAAAByQIBAAAAAcsCAAAA5gIC3QICAAAAAeICAQAAAAHjAgEAAAAB5AICAAAAAeYCBAAAAAECAAAACQAgNQAAvAYAIAMAAAAJACA1AAC8BgAgNgAAuwYAIAEuAACOCAAwAgAAAAkAIC4AALsGACACAAAA5gUAIC4AALoGACAIpAIEAKUEACHJAgEAvAQAIcsCAADQBeYCIt0CAgDPBAAh4gIBAMYFACHjAgEAxgUAIeQCAgDPBAAh5gIEAKQEACELBQAA0gUAIAYAANMFACAKAADUBQAgpAIEAKUEACHJAgEAvAQAIcsCAADQBeYCIt0CAgDPBAAh4gIBAMYFACHjAgEAxgUAIeQCAgDPBAAh5gIEAKQEACELBQAA7QUAIAYAAOsFACAKAADsBQAgpAIEAAAAAckCAQAAAAHLAgAAAOYCAt0CAgAAAAHiAgEAAAAB4wIBAAAAAeQCAgAAAAHmAgQAAAABAzUAAIwIACD5AgAAjQgAIP8CAAABACAENQAAtAYAMPkCAAC1BgAw-wIAALcGACD_AgAA4gUAMAQ1AACoBgAw-QIAAKkGADD7AgAAqwYAIP8CAACsBgAwBDUAAJwGADD5AgAAnQYAMPsCAACfBgAg_wIAAKAGADAENQAAkAYAMPkCAACRBgAw-wIAAJMGACD_AgAAlAYAMAQ1AACEBgAw-QIAAIUGADD7AgAAhwYAIP8CAACIBgAwAAAAAAALNQAA1AcAMDYAANkHADD5AgAA1QcAMPoCAADWBwAw-wIAANcHACD8AgAA2AcAMP0CAADYBwAw_gIAANgHADD_AgAA2AcAMIADAADaBwAwgQMAANsHADALNQAAywcAMDYAAM8HADD5AgAAzAcAMPoCAADNBwAw-wIAAM4HACD8AgAArAYAMP0CAACsBgAw_gIAAKwGADD_AgAArAYAMIADAADQBwAwgQMAAK8GADALNQAAwgcAMDYAAMYHADD5AgAAwwcAMPoCAADEBwAw-wIAAMUHACD8AgAAtgQAMP0CAAC2BAAw_gIAALYEADD_AgAAtgQAMIADAADHBwAwgQMAALkEADALNQAAuQcAMDYAAL0HADD5AgAAugcAMPoCAAC7BwAw-wIAALwHACD8AgAA1gQAMP0CAADWBAAw_gIAANYEADD_AgAA1gQAMIADAAC-BwAwgQMAANkEADALNQAAsAcAMDYAALQHADD5AgAAsQcAMPoCAACyBwAw-wIAALMHACD8AgAAqAcAMP0CAACoBwAw_gIAAKgHADD_AgAAqAcAMIADAAC1BwAwgQMAAKsHADALNQAApAcAMDYAAKkHADD5AgAApQcAMPoCAACmBwAw-wIAAKcHACD8AgAAqAcAMP0CAACoBwAw_gIAAKgHADD_AgAAqAcAMIADAACqBwAwgQMAAKsHADALNQAAmwcAMDYAAJ8HADD5AgAAnAcAMPoCAACdBwAw-wIAAJ4HACD8AgAA9gQAMP0CAAD2BAAw_gIAAPYEADD_AgAA9gQAMIADAACgBwAwgQMAAPkEADALNQAAkgcAMDYAAJYHADD5AgAAkwcAMPoCAACUBwAw-wIAAJUHACD8AgAAlAYAMP0CAACUBgAw_gIAAJQGADD_AgAAlAYAMIADAACXBwAwgQMAAJcGADALNQAAiQcAMDYAAI0HADD5AgAAigcAMPoCAACLBwAw-wIAAIwHACD8AgAAgQcAMP0CAACBBwAw_gIAAIEHADD_AgAAgQcAMIADAACOBwAwgQMAAIQHADALNQAA_QYAMDYAAIIHADD5AgAA_gYAMPoCAAD_BgAw-wIAAIAHACD8AgAAgQcAMP0CAACBBwAw_gIAAIEHADD_AgAAgQcAMIADAACDBwAwgQMAAIQHADALNQAA9AYAMDYAAPgGADD5AgAA9QYAMPoCAAD2BgAw-wIAAPcGACD8AgAA7AYAMP0CAADsBgAw_gIAAOwGADD_AgAA7AYAMIADAAD5BgAwgQMAAO8GADALNQAA6AYAMDYAAO0GADD5AgAA6QYAMPoCAADqBgAw-wIAAOsGACD8AgAA7AYAMP0CAADsBgAw_gIAAOwGADD_AgAA7AYAMIADAADuBgAwgQMAAO8GADALNQAA3wYAMDYAAOMGADD5AgAA4AYAMPoCAADhBgAw-wIAAOIGACD8AgAAiAYAMP0CAACIBgAw_gIAAIgGADD_AgAAiAYAMIADAADkBgAwgQMAAIsGADALNQAA1gYAMDYAANoGADD5AgAA1wYAMPoCAADYBgAw-wIAANkGACD8AgAAiAYAMP0CAACIBgAw_gIAAIgGADD_AgAAiAYAMIADAADbBgAwgQMAAIsGADAGBAAA9gUAIAgAAPcFACClAgQAAAABsQJAAAAAAbcCBAAAAAHoAgEAAAABAgAAADgAIDUAAN4GACADAAAAOAAgNQAA3gYAIDYAAN0GACABLgAAiwgAMAIAAAA4ACAuAADdBgAgAgAAAIwGACAuAADcBgAgBKUCBAClBAAhsQJAAK8EACG3AgQApQQAIegCAQDGBQAhBgQAAPMFACAIAAD0BQAgpQIEAKUEACGxAkAArwQAIbcCBAClBAAh6AIBAMYFACEGBAAA9gUAIAgAAPcFACClAgQAAAABsQJAAAAAAbcCBAAAAAHoAgEAAAABBgQAAPYFACAXAAD4BQAgsQJAAAAAAbcCBAAAAAHnAgQAAAAB6AIBAAAAAQIAAAA4ACA1AADnBgAgAwAAADgAIDUAAOcGACA2AADmBgAgAS4AAIoIADACAAAAOAAgLgAA5gYAIAIAAACMBgAgLgAA5QYAIASxAkAArwQAIbcCBAClBAAh5wIEAKUEACHoAgEAxgUAIQYEAADzBQAgFwAA9QUAILECQACvBAAhtwIEAKUEACHnAgQApQQAIegCAQDGBQAhBgQAAPYFACAXAAD4BQAgsQJAAAAAAbcCBAAAAAHnAgQAAAAB6AIBAAAAAQMjAACSBQAgsQJAAAAAAb4CBAAAAAECAAAAUAAgNQAA8wYAIAMAAABQACA1AADzBgAgNgAA8gYAIAEuAACJCAAwCSMAAPwDACAkAAD8AwAgoQIAAPsDADCiAgAATgAQowIAAPsDADCxAkAAygMAIb4CBADJAwAhvwIEAMkDACHyAgAA-gMAIAIAAABQACAuAADyBgAgAgAAAPAGACAuAADxBgAgBqECAADvBgAwogIAAPAGABCjAgAA7wYAMLECQADKAwAhvgIEAMkDACG_AgQAyQMAIQahAgAA7wYAMKICAADwBgAQowIAAO8GADCxAkAAygMAIb4CBADJAwAhvwIEAMkDACECsQJAAK8EACG-AgQApQQAIQMjAACQBQAgsQJAAK8EACG-AgQApQQAIQMjAACSBQAgsQJAAAAAAb4CBAAAAAEDJAAAkwUAILECQAAAAAG_AgQAAAABAgAAAFAAIDUAAPwGACADAAAAUAAgNQAA_AYAIDYAAPsGACABLgAAiAgAMAIAAABQACAuAAD7BgAgAgAAAPAGACAuAAD6BgAgArECQACvBAAhvwIEAKUEACEDJAAAkQUAILECQACvBAAhvwIEAKUEACEDJAAAkwUAILECQAAAAAG_AgQAAAABBh8AAJwFACCxAkAAAAABwAIEAAAAAcECBAAAAAHEAgAAAMQCAsUCQAAAAAECAAAASwAgNQAAiAcAIAMAAABLACA1AACIBwAgNgAAhwcAIAEuAACHCAAwCx8AAPwDACAgAAD8AwAgoQIAAP0DADCiAgAASQAQowIAAP0DADCxAkAAygMAIcACBAAAAAHBAgQAyQMAIcICBADJAwAhxAIAAP4DxAIixQJAAP8DACECAAAASwAgLgAAhwcAIAIAAACFBwAgLgAAhgcAIAmhAgAAhAcAMKICAACFBwAQowIAAIQHADCxAkAAygMAIcACBADJAwAhwQIEAMkDACHCAgQAyQMAIcQCAAD-A8QCIsUCQAD_AwAhCaECAACEBwAwogIAAIUHABCjAgAAhAcAMLECQADKAwAhwAIEAMkDACHBAgQAyQMAIcICBADJAwAhxAIAAP4DxAIixQJAAP8DACEFsQJAAK8EACHAAgQApQQAIcECBAClBAAhxAIAAJkFxAIixQJAAL0EACEGHwAAmgUAILECQACvBAAhwAIEAKUEACHBAgQApQQAIcQCAACZBcQCIsUCQAC9BAAhBh8AAJwFACCxAkAAAAABwAIEAAAAAcECBAAAAAHEAgAAAMQCAsUCQAAAAAEGIAAAnQUAILECQAAAAAHAAgQAAAABwgIEAAAAAcQCAAAAxAICxQJAAAAAAQIAAABLACA1AACRBwAgAwAAAEsAIDUAAJEHACA2AACQBwAgAS4AAIYIADACAAAASwAgLgAAkAcAIAIAAACFBwAgLgAAjwcAIAWxAkAArwQAIcACBAClBAAhwgIEAKUEACHEAgAAmQXEAiLFAkAAvQQAIQYgAACbBQAgsQJAAK8EACHAAgQApQQAIcICBAClBAAhxAIAAJkFxAIixQJAAL0EACEGIAAAnQUAILECQAAAAAHAAgQAAAABwgIEAAAAAcQCAAAAxAICxQJAAAAAAQYEAACJBQAgsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAboCQAAAAAECAAAANAAgNQAAmgcAIAMAAAA0ACA1AACaBwAgNgAAmQcAIAEuAACFCAAwAgAAADQAIC4AAJkHACACAAAAmAYAIC4AAJgHACAFsQJAAK8EACG2AgQApQQAIbcCBAClBAAhuAIBALwEACG6AkAAvQQAIQYEAACHBQAgsQJAAK8EACG2AgQApQQAIbcCBAClBAAhuAIBALwEACG6AkAAvQQAIQYEAACJBQAgsQJAAAAAAbYCBAAAAAG3AgQAAAABuAIBAAAAAboCQAAAAAEDBwAAqAQAIKQCBAAAAAGmAgQAAAABAgAAABYAIDUAAKMHACADAAAAFgAgNQAAowcAIDYAAKIHACABLgAAhAgAMAIAAAAWACAuAACiBwAgAgAAAPoEACAuAAChBwAgAqQCBAClBAAhpgIEAKQEACEDBwAApgQAIKQCBAClBAAhpgIEAKQEACEDBwAAqAQAIKQCBAAAAAGmAgQAAAABAwgAAKUFACClAgQAAAABsQJAAAAAAQIAAABEACA1AACvBwAgAwAAAEQAIDUAAK8HACA2AACuBwAgAS4AAIMIADAJCAAA_AMAIBoAAPwDACChAgAAgQQAMKICAABCABCjAgAAgQQAMKUCBADJAwAhsQJAAMoDACHGAgQAyQMAIfMCAACABAAgAgAAAEQAIC4AAK4HACACAAAArAcAIC4AAK0HACAGoQIAAKsHADCiAgAArAcAEKMCAACrBwAwpQIEAMkDACGxAkAAygMAIcYCBADJAwAhBqECAACrBwAwogIAAKwHABCjAgAAqwcAMKUCBADJAwAhsQJAAMoDACHGAgQAyQMAIQKlAgQApQQAIbECQACvBAAhAwgAAKMFACClAgQApQQAIbECQACvBAAhAwgAAKUFACClAgQAAAABsQJAAAAAAQMaAACmBQAgsQJAAAAAAcYCBAAAAAECAAAARAAgNQAAuAcAIAMAAABEACA1AAC4BwAgNgAAtwcAIAEuAACCCAAwAgAAAEQAIC4AALcHACACAAAArAcAIC4AALYHACACsQJAAK8EACHGAgQApQQAIQMaAACkBQAgsQJAAK8EACHGAgQApQQAIQMaAACmBQAgsQJAAAAAAcYCBAAAAAEFEAAAtAUAILECQAAAAAHIAgQAAAABzQIEAAAAAc4CAQAAAAECAAAAHwAgNQAAwQcAIAMAAAAfACA1AADBBwAgNgAAwAcAIAEuAACBCAAwAgAAAB8AIC4AAMAHACACAAAA2gQAIC4AAL8HACAEsQJAAK8EACHIAgQApQQAIc0CBAClBAAhzgIBALwEACEFEAAAswUAILECQACvBAAhyAIEAKUEACHNAgQApQQAIc4CAQC8BAAhBRAAALQFACCxAkAAAAAByAIEAAAAAc0CBAAAAAHOAgEAAAABDgcAAOoEACAMAADrBAAgDgAA8QQAIA8AAO0EACARAADuBAAgEgAA7wQAIKQCBAAAAAGxAkAAAAAByAIEAAAAAc8CBAAAAAHRAgEAAAAB0gKAAAAAAdMCBAAAAAHUAkAAAAABAgAAAA8AIDUAAMoHACADAAAADwAgNQAAygcAIDYAAMkHACABLgAAgAgAMAIAAAAPACAuAADJBwAgAgAAALoEACAuAADIBwAgCKQCBACkBAAhsQJAAK8EACHIAgQApQQAIc8CBACkBAAh0QIBALwEACHSAoAAAAAB0wIEAKQEACHUAkAAvQQAIQ4HAAC_BAAgDAAA6AQAIA4AAMEEACAPAADCBAAgEQAAwwQAIBIAAMQEACCkAgQApAQAIbECQACvBAAhyAIEAKUEACHPAgQApAQAIdECAQC8BAAh0gKAAAAAAdMCBACkBAAh1AJAAL0EACEOBwAA6gQAIAwAAOsEACAOAADxBAAgDwAA7QQAIBEAAO4EACASAADvBAAgpAIEAAAAAbECQAAAAAHIAgQAAAABzwIEAAAAAdECAQAAAAHSAoAAAAAB0wIEAAAAAdQCQAAAAAEGBAAAyQUAILcCBAAAAAHeAgEAAAAB3wKAAAAAAeACQAAAAAHhAgQAAAABAgAAACwAIDUAANMHACADAAAALAAgNQAA0wcAIDYAANIHACABLgAA_wcAMAIAAAAsACAuAADSBwAgAgAAALAGACAuAADRBwAgBbcCBAClBAAh3gIBAMYFACHfAoAAAAAB4AJAAK8EACHhAgQApAQAIQYEAADHBQAgtwIEAKUEACHeAgEAxgUAId8CgAAAAAHgAkAArwQAIeECBACkBAAhBgQAAMkFACC3AgQAAAAB3gIBAAAAAd8CgAAAAAHgAkAAAAAB4QIEAAAAAQkJAAC_BgAgEwAAvgYAIBQAAMAGACAWAADBBgAgGAAAwgYAILcCBAAAAAHJAgEAAAAB6QIBAAAAAesCAgAAAAECAAAABQAgNQAA3wcAIAMAAAAFACA1AADfBwAgNgAA3gcAIAEuAAD-BwAwDgMAAPwDACAJAADzAwAgEwAAmwQAIBQAAJ0EACAWAAD2AwAgGAAA-QMAIKECAACcBAAwogIAAAMAEKMCAACcBAAwtwIEAAAAAckCAQDxAwAh6QIBAPADACHqAgQAyQMAIesCAgCHBAAhAgAAAAUAIC4AAN4HACACAAAA3AcAIC4AAN0HACAIoQIAANsHADCiAgAA3AcAEKMCAADbBwAwtwIEAMkDACHJAgEA8QMAIekCAQDwAwAh6gIEAMkDACHrAgIAhwQAIQihAgAA2wcAMKICAADcBwAQowIAANsHADC3AgQAyQMAIckCAQDxAwAh6QIBAPADACHqAgQAyQMAIesCAgCHBAAhBLcCBAClBAAhyQIBALwEACHpAgEAxgUAIesCAgDPBAAhCQkAAIAGACATAAD_BQAgFAAAgQYAIBYAAIIGACAYAACDBgAgtwIEAKUEACHJAgEAvAQAIekCAQDGBQAh6wICAM8EACEJCQAAvwYAIBMAAL4GACAUAADABgAgFgAAwQYAIBgAAMIGACC3AgQAAAAByQIBAAAAAekCAQAAAAHrAgIAAAABBDUAANQHADD5AgAA1QcAMPsCAADXBwAg_wIAANgHADAENQAAywcAMPkCAADMBwAw-wIAAM4HACD_AgAArAYAMAQ1AADCBwAw-QIAAMMHADD7AgAAxQcAIP8CAAC2BAAwBDUAALkHADD5AgAAugcAMPsCAAC8BwAg_wIAANYEADAENQAAsAcAMPkCAACxBwAw-wIAALMHACD_AgAAqAcAMAQ1AACkBwAw-QIAAKUHADD7AgAApwcAIP8CAACoBwAwBDUAAJsHADD5AgAAnAcAMPsCAACeBwAg_wIAAPYEADAENQAAkgcAMPkCAACTBwAw-wIAAJUHACD_AgAAlAYAMAQ1AACJBwAw-QIAAIoHADD7AgAAjAcAIP8CAACBBwAwBDUAAP0GADD5AgAA_gYAMPsCAACABwAg_wIAAIEHADAENQAA9AYAMPkCAAD1BgAw-wIAAPcGACD_AgAA7AYAMAQ1AADoBgAw-QIAAOkGADD7AgAA6wYAIP8CAADsBgAwBDUAAN8GADD5AgAA4AYAMPsCAADiBgAg_wIAAIgGADAENQAA1gYAMPkCAADXBgAw-wIAANkGACD_AgAAiAYAMAAAAAAAAAAAEwkAAO8HACAKAACBBQAgEQAA8AcAIBkAAO4HACAbAADxBwAgHAAA8QcAIB0AAIAFACAeAADyBwAgIQAA8wcAICIAAPMHACAlAAD0BwAgJgAA9AcAICcAAPUHACAoAAD1BwAg7AIAAJ4EACDuAgAAngQAIO8CAACeBAAg8AIAAJ4EACDxAgAAngQAIAcDAAD2BwAgCQAA7wcAIBMAAPwHACAUAAD9BwAgFgAA8gcAIBgAAPUHACDpAgAAngQAIAwHAAD6BwAgDAAA-QcAIA0AAPYHACAOAAD4BwAgDwAAgQUAIBEAAPAHACASAAD7BwAgpAIAAJ4EACDPAgAAngQAINICAACeBAAg0wIAAJ4EACDUAgAAngQAIAIJAACABQAgCgAAgQUAIAcEAAD3BwAgBQAA-gcAIAYAAPwHACAKAACBBQAg4gIAAJ4EACDjAgAAngQAIOYCAACeBAAgAAAABLcCBAAAAAHJAgEAAAAB6QIBAAAAAesCAgAAAAEFtwIEAAAAAd4CAQAAAAHfAoAAAAAB4AJAAAAAAeECBAAAAAEIpAIEAAAAAbECQAAAAAHIAgQAAAABzwIEAAAAAdECAQAAAAHSAoAAAAAB0wIEAAAAAdQCQAAAAAEEsQJAAAAAAcgCBAAAAAHNAgQAAAABzgIBAAAAAQKxAkAAAAABxgIEAAAAAQKlAgQAAAABsQJAAAAAAQKkAgQAAAABpgIEAAAAAQWxAkAAAAABtgIEAAAAAbcCBAAAAAG4AgEAAAABugJAAAAAAQWxAkAAAAABwAIEAAAAAcICBAAAAAHEAgAAAMQCAsUCQAAAAAEFsQJAAAAAAcACBAAAAAHBAgQAAAABxAIAAADEAgLFAkAAAAABArECQAAAAAG_AgQAAAABArECQAAAAAG-AgQAAAABBLECQAAAAAG3AgQAAAAB5wIEAAAAAegCAQAAAAEEpQIEAAAAAbECQAAAAAG3AgQAAAAB6AIBAAAAARQJAADhBwAgCgAA4gcAIBEAAOMHACAbAADkBwAgHAAA5QcAIB0AAOYHACAeAADnBwAgIQAA6AcAICIAAOkHACAlAADqBwAgJgAA6wcAICcAAOwHACAoAADtBwAgpQIEAAAAAewCAQAAAAHtAgEAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAQIAAAABACA1AACMCAAgCKQCBAAAAAHJAgEAAAABywIAAADmAgLdAgIAAAAB4gIBAAAAAeMCAQAAAAHkAgIAAAAB5gIEAAAAAQWlAgQAAAAB3gIBAAAAAd8CgAAAAAHgAkAAAAAB4QIEAAAAAQTJAgEAAAAB2wIEAAAAAdwCBAAAAAHdAgIAAAABBbECQAAAAAG2AgQAAAABuAIBAAAAAbkCBAAAAAG6AkAAAAABBKUCBAAAAAGxAkAAAAAB5wIEAAAAAegCAQAAAAEDAAAAZAAgNQAAjAgAIDYAAJUIACAWAAAAZAAgCQAAyQYAIAoAAMoGACARAADLBgAgGwAAzAYAIBwAAM0GACAdAADOBgAgHgAAzwYAICEAANAGACAiAADRBgAgJQAA0gYAICYAANMGACAnAADUBgAgKAAA1QYAIC4AAJUIACClAgQApQQAIewCAQDGBQAh7QIBALwEACHuAgEAxgUAIe8CAQDGBQAh8AIBAMYFACHxAgEAxgUAIRQJAADJBgAgCgAAygYAIBEAAMsGACAbAADMBgAgHAAAzQYAIB0AAM4GACAeAADPBgAgIQAA0AYAICIAANEGACAlAADSBgAgJgAA0wYAICcAANQGACAoAADVBgAgpQIEAKUEACHsAgEAxgUAIe0CAQC8BAAh7gIBAMYFACHvAgEAxgUAIfACAQDGBQAh8QIBAMYFACEUCQAA4QcAIAoAAOIHACARAADjBwAgGQAA4AcAIBsAAOQHACAcAADlBwAgHQAA5gcAIB4AAOcHACAhAADoBwAgIgAA6QcAICUAAOoHACAmAADrBwAgJwAA7AcAIKUCBAAAAAHsAgEAAAAB7QIBAAAAAe4CAQAAAAHvAgEAAAAB8AIBAAAAAfECAQAAAAECAAAAAQAgNQAAlggAIBQJAADhBwAgCgAA4gcAIBEAAOMHACAZAADgBwAgGwAA5AcAIBwAAOUHACAdAADmBwAgHgAA5wcAICEAAOgHACAiAADpBwAgJQAA6gcAICYAAOsHACAoAADtBwAgpQIEAAAAAewCAQAAAAHtAgEAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAQIAAAABACA1AACYCAAgCgMAAL0GACAJAAC_BgAgEwAAvgYAIBQAAMAGACAWAADBBgAgtwIEAAAAAckCAQAAAAHpAgEAAAAB6gIEAAAAAesCAgAAAAECAAAABQAgNQAAmggAIAMAAABkACA1AACWCAAgNgAAnggAIBYAAABkACAJAADJBgAgCgAAygYAIBEAAMsGACAZAADIBgAgGwAAzAYAIBwAAM0GACAdAADOBgAgHgAAzwYAICEAANAGACAiAADRBgAgJQAA0gYAICYAANMGACAnAADUBgAgLgAAnggAIKUCBAClBAAh7AIBAMYFACHtAgEAvAQAIe4CAQDGBQAh7wIBAMYFACHwAgEAxgUAIfECAQDGBQAhFAkAAMkGACAKAADKBgAgEQAAywYAIBkAAMgGACAbAADMBgAgHAAAzQYAIB0AAM4GACAeAADPBgAgIQAA0AYAICIAANEGACAlAADSBgAgJgAA0wYAICcAANQGACClAgQApQQAIewCAQDGBQAh7QIBALwEACHuAgEAxgUAIe8CAQDGBQAh8AIBAMYFACHxAgEAxgUAIQMAAABkACA1AACYCAAgNgAAoQgAIBYAAABkACAJAADJBgAgCgAAygYAIBEAAMsGACAZAADIBgAgGwAAzAYAIBwAAM0GACAdAADOBgAgHgAAzwYAICEAANAGACAiAADRBgAgJQAA0gYAICYAANMGACAoAADVBgAgLgAAoQgAIKUCBAClBAAh7AIBAMYFACHtAgEAvAQAIe4CAQDGBQAh7wIBAMYFACHwAgEAxgUAIfECAQDGBQAhFAkAAMkGACAKAADKBgAgEQAAywYAIBkAAMgGACAbAADMBgAgHAAAzQYAIB0AAM4GACAeAADPBgAgIQAA0AYAICIAANEGACAlAADSBgAgJgAA0wYAICgAANUGACClAgQApQQAIewCAQDGBQAh7QIBALwEACHuAgEAxgUAIe8CAQDGBQAh8AIBAMYFACHxAgEAxgUAIQMAAAADACA1AACaCAAgNgAApAgAIAwAAAADACADAAD-BQAgCQAAgAYAIBMAAP8FACAUAACBBgAgFgAAggYAIC4AAKQIACC3AgQApQQAIckCAQC8BAAh6QIBAMYFACHqAgQApQQAIesCAgDPBAAhCgMAAP4FACAJAACABgAgEwAA_wUAIBQAAIEGACAWAACCBgAgtwIEAKUEACHJAgEAvAQAIekCAQDGBQAh6gIEAKUEACHrAgIAzwQAIQwEAADqBQAgBQAA7QUAIAoAAOwFACCkAgQAAAABtwIEAAAAAckCAQAAAAHLAgAAAOYCAt0CAgAAAAHiAgEAAAAB4wIBAAAAAeQCAgAAAAHmAgQAAAABAgAAAAkAIDUAAKUIACAKAwAAvQYAIAkAAL8GACAUAADABgAgFgAAwQYAIBgAAMIGACC3AgQAAAAByQIBAAAAAekCAQAAAAHqAgQAAAAB6wICAAAAAQIAAAAFACA1AACnCAAgCKQCBAAAAAG3AgQAAAAByQIBAAAAAcsCAAAA5gIC3QICAAAAAeICAQAAAAHjAgEAAAAB5AICAAAAAQixAkAAAAAByAIEAAAAAc8CBAAAAAHQAgQAAAAB0QIBAAAAAdICgAAAAAHTAgQAAAAB1AJAAAAAAQMAAAAHACA1AAClCAAgNgAArQgAIA4AAAAHACAEAADRBQAgBQAA0gUAIAoAANQFACAuAACtCAAgpAIEAKUEACG3AgQApQQAIckCAQC8BAAhywIAANAF5gIi3QICAM8EACHiAgEAxgUAIeMCAQDGBQAh5AICAM8EACHmAgQApAQAIQwEAADRBQAgBQAA0gUAIAoAANQFACCkAgQApQQAIbcCBAClBAAhyQIBALwEACHLAgAA0AXmAiLdAgIAzwQAIeICAQDGBQAh4wIBAMYFACHkAgIAzwQAIeYCBACkBAAhAwAAAAMAIDUAAKcIACA2AACwCAAgDAAAAAMAIAMAAP4FACAJAACABgAgFAAAgQYAIBYAAIIGACAYAACDBgAgLgAAsAgAILcCBAClBAAhyQIBALwEACHpAgEAxgUAIeoCBAClBAAh6wICAM8EACEKAwAA_gUAIAkAAIAGACAUAACBBgAgFgAAggYAIBgAAIMGACC3AgQApQQAIckCAQC8BAAh6QIBAMYFACHqAgQApQQAIesCAgDPBAAhFAoAAOIHACARAADjBwAgGQAA4AcAIBsAAOQHACAcAADlBwAgHQAA5gcAIB4AAOcHACAhAADoBwAgIgAA6QcAICUAAOoHACAmAADrBwAgJwAA7AcAICgAAO0HACClAgQAAAAB7AIBAAAAAe0CAQAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAABAgAAAAEAIDUAALEIACAKAwAAvQYAIBMAAL4GACAUAADABgAgFgAAwQYAIBgAAMIGACC3AgQAAAAByQIBAAAAAekCAQAAAAHqAgQAAAAB6wICAAAAAQIAAAAFACA1AACzCAAgAwAAAGQAIDUAALEIACA2AAC3CAAgFgAAAGQAIAoAAMoGACARAADLBgAgGQAAyAYAIBsAAMwGACAcAADNBgAgHQAAzgYAIB4AAM8GACAhAADQBgAgIgAA0QYAICUAANIGACAmAADTBgAgJwAA1AYAICgAANUGACAuAAC3CAAgpQIEAKUEACHsAgEAxgUAIe0CAQC8BAAh7gIBAMYFACHvAgEAxgUAIfACAQDGBQAh8QIBAMYFACEUCgAAygYAIBEAAMsGACAZAADIBgAgGwAAzAYAIBwAAM0GACAdAADOBgAgHgAAzwYAICEAANAGACAiAADRBgAgJQAA0gYAICYAANMGACAnAADUBgAgKAAA1QYAIKUCBAClBAAh7AIBAMYFACHtAgEAvAQAIe4CAQDGBQAh7wIBAMYFACHwAgEAxgUAIfECAQDGBQAhAwAAAAMAIDUAALMIACA2AAC6CAAgDAAAAAMAIAMAAP4FACATAAD_BQAgFAAAgQYAIBYAAIIGACAYAACDBgAgLgAAuggAILcCBAClBAAhyQIBALwEACHpAgEAxgUAIeoCBAClBAAh6wICAM8EACEKAwAA_gUAIBMAAP8FACAUAACBBgAgFgAAggYAIBgAAIMGACC3AgQApQQAIckCAQC8BAAh6QIBAMYFACHqAgQApQQAIesCAgDPBAAhCgMAAL0GACAJAAC_BgAgEwAAvgYAIBYAAMEGACAYAADCBgAgtwIEAAAAAckCAQAAAAHpAgEAAAAB6gIEAAAAAesCAgAAAAECAAAABQAgNQAAuwgAIAMAAAADACA1AAC7CAAgNgAAvwgAIAwAAAADACADAAD-BQAgCQAAgAYAIBMAAP8FACAWAACCBgAgGAAAgwYAIC4AAL8IACC3AgQApQQAIckCAQC8BAAh6QIBAMYFACHqAgQApQQAIesCAgDPBAAhCgMAAP4FACAJAACABgAgEwAA_wUAIBYAAIIGACAYAACDBgAgtwIEAKUEACHJAgEAvAQAIekCAQDGBQAh6gIEAKUEACHrAgIAzwQAIQ8HAADqBAAgDAAA6wQAIA0AAOwEACAOAADxBAAgDwAA7QQAIBIAAO8EACCkAgQAAAABsQJAAAAAAcgCBAAAAAHPAgQAAAAB0AIEAAAAAdECAQAAAAHSAoAAAAAB0wIEAAAAAdQCQAAAAAECAAAADwAgNQAAwAgAIAMAAAANACA1AADACAAgNgAAxAgAIBEAAAANACAHAAC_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_wUAIBQAAIEGACAYAACDBgAgLgAA8QgAILcCBAClBAAhyQIBALwEACHpAgEAxgUAIeoCBAClBAAh6wICAM8EACEKAwAA_gUAIAkAAIAGACATAAD_BQAgFAAAgQYAIBgAAIMGACC3AgQApQQAIckCAQC8BAAh6QIBAMYFACHqAgQApQQAIesCAgDPBAAhAqUCBAAAAAGmAgQAAAABDwcAAOoEACAMAADrBAAgDQAA7AQAIA4AAPEEACARAADuBAAgEgAA7wQAIKQCBAAAAAGxAkAAAAAByAIEAAAAAc8CBAAAAAHQAgQAAAAB0QIBAAAAAdICgAAAAAHTAgQAAAAB1AJAAAAAAQIAAAAPACA1AADzCAAgFAkAAOEHACARAADjBwAgGQAA4AcAIBsAAOQHACAcAADlBwAgHQAA5gcAIB4AAOcHACAhAADoBwAgIgAA6QcAICUAAOoHACAmAADrBwAgJwAA7AcAICgAAO0HACClAgQAAAAB7AIBAAAAAe0CAQAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAABAgAAAAEAIDUAAPUIACAFCQAA_gQAIKQCBAAAAAGvAgQAAAABsAIEAAAAAbECQAAAAAECAAAAigMAIDUAAPcIACAMBAAA6gUAIAUAAO0FACAGAADrBQAgpAIEAAAAAbcCBAAAAAHJAgEAAAABywIAAADmAgLdAgIAAAAB4gIBAAAAAeMCAQAAAAHkAgIAAAAB5gIEAAAAAQIAAAAJACA1AAD5CAAgAwAAABIAIDUAAPcIACA2AAD9CAAgBwAAABIAIAkAALAEACAuAAD9CAAgpAIEAKUEACGvAgQApQQAIbACBAClBAAhsQJAAK8EACEFCQAAsAQAIKQCBAClBAAhrwIEAKUEACGwAgQApQQAIbECQACvBAAhCKQCBAAAAAGxAkAAAAAByAIEAAAAAc8CBAAAAAHQAgQAAAAB0QIBAAAAAdICgAAAAAHUAkAAAAABFAkAAOEHACAKAADiBwAgGQAA4AcAIBsAAOQHACAcAADlBwAgHQAA5gcAIB4AAOcHACAhAADoBwAgIgAA6QcAICUAAOoHACAmAADrBwAgJwAA7AcAICgAAO0HACClAgQAAAAB7AIBAAAAAe0CAQAAAAHuAgEAAAAB7wIBAAAAAfACAQAAAAHxAgEAAAABAgAAAAEAIDUAAP8IACADAAAAZAAgNQAA_wgAIDYAAIMJACAWAAAAZAAgCQAAyQYAIAoAAMoGACAZAADIBgAgGwAAzAYAIBwAAM0GACAdAADOBgAgHgAAzwYAICEAANAGACAiAADRBgAgJQAA0gYAICYAANMGACAnAADUBgAgKAAA1QYAIC4AAIMJACClAgQApQQAIewCAQDGBQAh7QIBALwEACHuAgEAxgUAIe8CAQDGBQAh8AIBAMYFACHxAgEAxgUAIRQJAADJBgAgCgAAygYAIBkAAMgGACAbAADMBgAgHAAAzQYAIB0AAM4GACAeAADPBgAgIQAA0AYAICIAANEGACAlAADSBgAgJgAA0wYAICcAANQGACAoAADVBgAgpQIEAKUEACHsAgEAxgUAIe0CAQC8BAAh7gIBAMYFACHvAgEAxgUAIfACAQDGBQAh8QIBAMYFACEEpQIEAAAAAbECQAAAAAHNAgQAAAABzgIBAAAAAQXHAgQAAAAByQIBAAAAAcoCAgAAAAHLAgEAAAABzAIBAAAAAQMAAAANACA1AADzCAAgNgAAiAkAIBEAAAANACAHAAC_BAAgDAAA6AQAIA0AAMAEACAOAADBBAAgEQAAwwQAIBIAAMQEACAuAACICQAgpAIEAKQEACGxAkAArwQAIcgCBAClBAAhzwIEAKQEACHQAgQApQQAIdECAQC8BAAh0gKAAAAAAdMCBACkBAAh1AJAAL0EACEPBwAAvwQAIAwAAOgEACANAADABAAgDgAAwQQAIBEAAMMEACASAADEBAAgpAIEAKQEACGxAkAArwQAIcgCBAClBAAhzwIEAKQEACHQAgQApQQAIdECAQC8BAAh0gKAAAAAAdMCBACkBAAh1AJAAL0EACEDAAAAZAAgNQAA9QgAIDYAAIsJACAWAAAAZAAgCQAAyQYAIBEAAMsGACAZAADIBgAgGwAAzAYAIBwAAM0GACAdAADOBgAgHgAAzwYAICEAANAGACAiAADRBgAgJQAA0gYAICYAANMGACAnAADUBgAgKAAA1QYAIC4AAIsJACClAgQApQQAIewCAQDGBQAh7QIBALwEACHuAgEAxgUAIe8CAQDGBQAh8AIBAMYFACHxAgEAxgUAIRQJAADJBgAgEQAAywYAIBkAAMgGACAbAADMBgAgHAAAzQYAIB0AAM4GACAeAADPBgAgIQAA0AYAICIAANEGACAlAADSBgAgJgAA0wYAICcAANQGACAoAADVBgAgpQIEAKUEACHsAgEAxgUAIe0CAQC8BAAh7gIBAMYFACHvAgEAxgUAIfACAQDGBQAh8QIBAMYFACEDAAAABwAgNQAA-QgAIDYAAI4JACAOAAAABwAgBAAA0QUAIAUAANIFACAGAADTBQAgLgAAjgkAIKQCBAClBAAhtwIEAKUEACHJAgEAvAQAIcsCAADQBeYCIt0CAgDPBAAh4gIBAMYFACHjAgEAxgUAIeQCAgDPBAAh5gIEAKQEACEMBAAA0QUAIAUAANIFACAGAADTBQAgpAIEAKUEACG3AgQApQQAIckCAQC8BAAhywIAANAF5gIi3QICAM8EACHiAgEAxgUAIeMCAQDGBQAh5AICAM8EACHmAgQApAQAIQikAgQAAAABsQJAAAAAAcgCBAAAAAHQAgQAAAAB0QIBAAAAAdICgAAAAAHTAgQAAAAB1AJAAAAAARQJAADhBwAgCgAA4gcAIBEAAOMHACAZAADgBwAgGwAA5AcAIBwAAOUHACAeAADnBwAgIQAA6AcAICIAAOkHACAlAADqBwAgJgAA6wcAICcAAOwHACAoAADtBwAgpQIEAAAAAewCAQAAAAHtAgEAAAAB7gIBAAAAAe8CAQAAAAHwAgEAAAAB8QIBAAAAAQIAAAABACA1AACQCQAgBQoAAP8EACCkAgQAAAABrwIEAAAAAbACBAAAAAGxAkAAAAABAgAAAIoDACA1AACSCQAgAwAAAGQAIDUAAJAJACA2AACWCQAgFgAAAGQAIAkAAMkGACAKAADKBgAgEQAAywYAIBkAAMgGACAbAADMBgAgHAAAzQYAIB4AAM8GACAhAADQBgAgIgAA0QYAICUAANIGACAmAADTBgAgJwAA1AYAICgAANUGACAuAACWCQAgpQIEAKUEACHsAgEAxgUAIe0CAQC8BAAh7gIBAMYFACHvAgEAxgUAIfACAQDGBQAh8QIBAMYFACEUCQAAyQYAIAoAAMoGACARAADLBgAgGQAAyAYAIBsAAMwGACAcAADNBgAgHgAAzwYAICEAANAGACAiAADRBgAgJQAA0gYAICYAANMGACAnAADUBgAgKAAA1QYAIKUCBAClBAAh7AIBAMYFACHtAgEAvAQAIe4CAQDGBQAh7wIBAMYFACHwAgEAxgUAIfECAQDGBQAhAwAAABIAIDUAAJIJACA2AACZCQAgBwAAABIAIAoAALEEACAuAACZCQAgpAIEAKUEACGvAgQApQQAIbACBAClBAAhsQJAAK8EACEFCgAAsQQAIKQCBAClBAAhrwIEAKUEACGwAgQApQQAIbECQACvBAAhDwk_DApABAsAFBFBCBkGAhtFERxGER1HBh5IDiFMEiJNEiVREyZSEydTDyhUDwcDAAEJLQwLABATCgMUMQ0WNQ4YOQ8FBAACBQsDBgwDChAECwALCAcRAwsACgwTBQ0AAQ4bBA8cBBEgCBIkCQMJFwYKGAQLAAcCBwAFCAABAgkZAAoaAAIIAAEQAAQBEAAEAw8lABEmABInAAIGKAAKKQACBAACCAABAQQAAgIEAAIVAAEDBAACCAABFwABBQk7ABM6ABQ8ABY9ABg-AAIIAAEaAAECHwABIAABAiMAASQAAQ4JVgAKVwARWAAZVQAbWQAcWgAdWwAeXAAhXQAiXgAlXwAmYAAnYQAoYgAAAAAFCwAZOwAaPAAbPQAcPgAdAAAAAAAFCwAZOwAaPAAbPQAcPgAdAQMAAQEDAAEFCwAiOwAjPAAkPQAlPgAmAAAAAAAFCwAiOwAjPAAkPQAlPgAmAwQAAggAARcAAQMEAAIIAAEXAAEFCwArOwAsPAAtPQAuPgAvAAAAAAAFCwArOwAsPAAtPQAuPgAvAgQAAgWwAQMCBAACBbYBAwULADQ7ADU8ADY9ADc-ADgAAAAAAAULADQ7ADU8ADY9ADc-ADgCBAACCAABAgQAAggAAQULAD07AD48AD89AEA-AEEAAAAAAAULAD07AD48AD89AEA-AEEBBAACAQQAAgULAEY7AEc8AEg9AEk-AEoAAAAAAAULAEY7AEc8AEg9AEk-AEoEB_QBAwz1AQUNAAEO9gEEBAf8AQMM_QEFDQABDv4BBAULAE87AFA8AFE9AFI-AFMAAAAAAAULAE87AFA8AFE9AFI-AFMCCAABEAAEAggAARAABAULAFg7AFk8AFo9AFs-AFwAAAAAAAULAFg7AFk8AFo9AFs-AFwBEAAEARAABAULAGE7AGI8AGM9AGQ-AGUAAAAAAAULAGE7AGI8AGM9AGQ-AGUCCAABGgABAggAARoAAQULAGo7AGs8AGw9AG0-AG4AAAAAAAULAGo7AGs8AGw9AG0-AG4CHwABIAABAh8AASAAAQULAHM7AHQ8AHU9AHY-AHcAAAAAAAULAHM7AHQ8AHU9AHY-AHcCIwABJAABAiMAASQAAQULAHw7AH08AH49AH8-AIABAAAAAAAFCwB8OwB9PAB-PQB_PgCAAQIEAAIVAAECBAACFQABBQsAhQE7AIYBPACHAT0AiAE-AIkBAAAAAAAFCwCFATsAhgE8AIcBPQCIAT4AiQEAAAULAI4BOwCPATwAkAE9AJEBPgCSAQAAAAAABQsAjgE7AI8BPACQAT0AkQE-AJIBAgcABQgAAQIHAAUIAAEFCwCXATsAmAE8AJkBPQCaAT4AmwEAAAAAAAULAJcBOwCYATwAmQE9AJoBPgCbASkCASpjAStmASxnAS1oAS9qATBsFTFtFjJvATNxFTRyFzdzATh0ATl1FT94GEB5HkF6AkJ7AkN8AkR9AkV-AkaAAQJHggEVSIMBH0mFAQJKhwEVS4gBIEyJAQJNigECTosBFU-OASFQjwEnUZABD1KRAQ9TkgEPVJMBD1WUAQ9WlgEPV5gBFViZAShZmwEPWp0BFVueASlcnwEPXaABD16hARVfpAEqYKUBMGGmAQNipwEDY6gBA2SpAQNlqgEDZqwBA2euARVorwExabIBA2q0ARVrtQEybLcBA224AQNuuQEVb7wBM3C9ATlxvgEMcr8BDHPAAQx0wQEMdcIBDHbEAQx3xgEVeMcBOnnJAQx6ywEVe8wBO3zNAQx9zgEMfs8BFX_SATyAAdMBQoEB1AENggHVAQ2DAdYBDYQB1wENhQHYAQ2GAdoBDYcB3AEViAHdAUOJAd8BDYoB4QEViwHiAUSMAeMBDY0B5AENjgHlARWPAegBRZAB6QFLkQHqAQSSAesBBJMB7AEElAHtAQSVAe4BBJYB8AEElwHyARWYAfMBTJkB-AEEmgH6ARWbAfsBTZwB_wEEnQGAAgSeAYECFZ8BhAJOoAGFAlShAYYCCKIBhwIIowGIAgikAYkCCKUBigIIpgGMAginAY4CFagBjwJVqQGRAgiqAZMCFasBlAJWrAGVAgitAZYCCK4BlwIVrwGaAlewAZsCXbEBnAIJsgGdAgmzAZ4CCbQBnwIJtQGgAgm2AaICCbcBpAIVuAGlAl65AacCCboBqQIVuwGqAl-8AasCCb0BrAIJvgGtAhW_AbACYMABsQJmwQGyAhHCAbMCEcMBtAIRxAG1AhHFAbYCEcYBuAIRxwG6AhXIAbsCZ8kBvQIRygG_AhXLAcACaMwBwQIRzQHCAhHOAcMCFc8BxgJp0AHHAm_RAcgCEtIByQIS0wHKAhLUAcsCEtUBzAIS1gHOAhLXAdACFdgB0QJw2QHTAhLaAdUCFdsB1gJx3AHXAhLdAdgCEt4B2QIV3wHcAnLgAd0CeOEB3gIT4gHfAhPjAeACE-QB4QIT5QHiAhPmAeQCE-cB5gIV6AHnAnnpAekCE-oB6wIV6wHsAnrsAe0CE-0B7gIT7gHvAhXvAfICe_AB8wKBAfEB9AIO8gH1Ag7zAfYCDvQB9wIO9QH4Ag72AfoCDvcB_AIV-AH9AoIB-QH_Ag76AYEDFfsBggODAfwBgwMO_QGEAw7-AYUDFf8BiAOEAYACiQOKAYECiwMFggKMAwWDAo4DBYQCjwMFhQKQAwWGApIDBYcClAMViAKVA4sBiQKXAwWKApkDFYsCmgOMAYwCmwMFjQKcAwWOAp0DFY8CoAONAZACoQOTAZECogMGkgKjAwaTAqQDBpQCpQMGlQKmAwaWAqgDBpcCqgMVmAKrA5QBmQKtAwaaAq8DFZsCsAOVAZwCsQMGnQKyAwaeArMDFZ8CtgOWAaACtwOcAQ"
};
async function decodeBase64AsWasm(wasmBase64) {
    const { Buffer } = await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, "node:buffer", 23));
    const wasmArray = Buffer.from(wasmBase64, 'base64');
    return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
    getRuntime: async ()=>await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, "@prisma/client/runtime/query_compiler_fast_bg.postgresql.js", 23)),
    getQueryCompilerWasmModule: async ()=>{
        const { wasm } = await Promise.resolve(/* import() */).then(__webpack_require__.t.bind(__webpack_require__, "@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.js", 23));
        return await decodeBase64AsWasm(wasm);
    },
    importName: "./query_compiler_fast_bg.js"
};
function getPrismaClientClass() {
    return _prisma_client_runtime_client__rspack_import_0.getPrismaClient(config);
}


},
"./generated/prisma/internal/prismaNamespace.ts"(__unused_rspack_module, __webpack_exports__, __webpack_require__) {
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
/* import */ var _prisma_client_runtime_client__rspack_import_0 = __webpack_require__("@prisma/client/runtime/client");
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
 * Prisma Client JS version: 7.10.1
 * Query Engine version: d1b3f377ca835d73fd50954a5e22128b9ebdd6b8
 */ const prismaVersion = {
    client: "7.10.1",
    engine: "d1b3f377ca835d73fd50954a5e22128b9ebdd6b8"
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
    expiresAt: 'expiresAt'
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
"@nestjs/common"(module) {
module.exports = require("@nestjs/common");

},
"@nestjs/core"(module) {
module.exports = require("@nestjs/core");

},
"@nestjs/platform-express"(module) {
module.exports = require("@nestjs/platform-express");

},
"@prisma/adapter-pg"(module) {
module.exports = require("@prisma/adapter-pg");

},
"@prisma/client/runtime/client"(module) {
module.exports = require("@prisma/client/runtime/client");

},
"@prisma/client/runtime/query_compiler_fast_bg.postgresql.js"(module) {
module.exports = require("@prisma/client/runtime/query_compiler_fast_bg.postgresql.js");

},
"@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.js"(module) {
module.exports = require("@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.js");

},
"dotenv/config"(module) {
module.exports = require("dotenv/config");

},
"ioredis"(module) {
module.exports = require("ioredis");

},
"kafkajs"(module) {
module.exports = require("kafkajs");

},
"rxjs/operators"(module) {
module.exports = require("rxjs/operators");

},
"crypto"(module) {
module.exports = require("crypto");

},
"node:buffer"(module) {
module.exports = require("node:buffer");

},
"node:fs/promises"(module) {
module.exports = require("node:fs/promises");

},
"node:path"(module) {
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
/* import */ var dotenv_config__rspack_import_0 = __webpack_require__("dotenv/config");
/* import */ var dotenv_config__rspack_import_0_default = /*#__PURE__*/__webpack_require__.n(dotenv_config__rspack_import_0);
/* import */ var _nestjs_core__rspack_import_1 = __webpack_require__("@nestjs/core");
/* import */ var _nestjs_core__rspack_import_1_default = /*#__PURE__*/__webpack_require__.n(_nestjs_core__rspack_import_1);
/* import */ var _nestjs_common__rspack_import_2 = __webpack_require__("@nestjs/common");
/* import */ var _nestjs_common__rspack_import_2_default = /*#__PURE__*/__webpack_require__.n(_nestjs_common__rspack_import_2);
/* import */ var _app_module__rspack_import_3 = __webpack_require__("./apps/chatsystem/src/app.module.ts");




async function bootstrap() {
    const app = await _nestjs_core__rspack_import_1.NestFactory.create(_app_module__rspack_import_3.AppModule, {
        routeConflictPolicy: {
            duplicate: 'error',
            shadow: 'warn'
        }
    });
    app.useGlobalPipes(new _nestjs_common__rspack_import_2.ValidationPipe({
        whitelist: true,
        transform: true
    }));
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