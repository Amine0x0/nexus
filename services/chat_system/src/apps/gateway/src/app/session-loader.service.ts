import { Injectable } from '@nestjs/common';  
import { PrismaService } from './prisma.service';  

export interface LoadedSession {  
    userId: string;  
    username: string;  
    guildIds: string[];  
    channels: Map<string, string>; // channelId -> guildId ('' for DM)  
    friendIds: string[];  
}  
/**  
 * The gateway validates the user_tag_id issued by the auth service.  
 */  
@Injectable()  
export class SessionLoader {  
    constructor(private readonly prisma: PrismaService) {}  

    async load(token: string): Promise<LoadedSession | null> {  
        const user = await this.prisma.user.findUnique({  
            where: { userTagId: token },  
            select: { userId: true, username: true },  
        });  
        if (!user) return null;  
        return this.buildSession(user.userId, user.username);  
    }  
    
    async loadByUserId(userId: bigint): Promise<LoadedSession | null> {  
        const user = await this.prisma.user.findUnique({  
            where: { userId },  
            select: { userId: true, username: true },  
        });  
        if (!user) return null;  
        return this.buildSession(user.userId, user.username);  
    }  
    
    private async buildSession(userId: bigint, username: string): Promise<LoadedSession> {  
        const [members, friends, directChannels] = await Promise.all([  
            this.prisma.member.findMany({                          // ← member, not guildMember  
                where: { userId },  
                select: {  
                    guildId: true,  
                    guild: {  
                        select: {  
                            channels: {  
                                where: { type: { not: 'CATEGORY' } },  
                                select: { channelId: true },  
                            },  
                        },  
                    },  
                },  
            }),  
            this.prisma.friendship.findMany({  
                where: { OR: [{ userId }, { friendId: userId }] },  
                select: { userId: true, friendId: true },  
            }),    
            this.prisma.directChannelMember.findMany({  
                where: { userId },  
                select: { channelId: true, channel: { select: { userA: true, userB: true } } },  
            }),  
        ]);  
    
        const friendIds = friends.map((f) =>  
            (f.userId === userId ? f.friendId : f.userId).toString(),  
        );  
        const friendSet = new Set(friendIds);    
        const partnerIds = directChannels.map((c) =>  
            c.channel.userA === userId ? c.channel.userB : c.channel.userA,  
        );  
        const blocks = await this.prisma.block.findMany({  
            where: {  
                OR: [  
                    { blockerId: userId, blockedId: { in: partnerIds } },  
                    { blockedId: userId, blockerId: { in: partnerIds } },  
                ],  
            },  
            select: { blockerId: true, blockedId: true },  
        });  
        const blockedPartners = new Set(  
            blocks.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId).toString()),  
        );  
    
        const channels = new Map<string, string>();  
        for (const m of members)  
            for (const c of m.guild.channels)  
                channels.set(c.channelId.toString(), m.guildId.toString());  
        for (const c of directChannels) {  
            const partner = c.channel.userA === userId ? c.channel.userB : c.channel.userA;  
            if (friendSet.has(partner.toString()) && !blockedPartners.has(partner.toString()))  
                channels.set(c.channelId.toString(), '');  
        }  
    
        return {  
            userId: userId.toString(),  
            username,  
            guildIds: members.map((m) => m.guildId.toString()),  
            channels,  
            friendIds: friends.map((f) => f.friendId.toString()),  
        };  
    }    
}  