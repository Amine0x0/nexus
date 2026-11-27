import { JsonNull } from "@prisma/client/runtime/client";


interface author {
    username: string;
    avatarUrl: string | null;
    userTagId?: string | null;
};
interface replyTo {
    messageId: bigint;
    content: string | null;
    author: {username: string} | null;
}


type DbMessage = {
    messageId: bigint,
    channelId: bigint | null,
    dmChannelId: bigint | null,
    authorId: bigint,
    content: string,
    createdAt: Date,
    editeAt: Date | null,
    author?: author
    replyTo: replyTo;
    reaction: Array<{emoji: string; userId: bigint}>;
};

const mystringigy = (v : bigint | number | string | null | undefined) => {
    v == null ? undefined : String(v);
}









const wireMessage = (m: DbMessage) => {
    messageId: mystringigy(m.messageId);
    channelId: mystringigy(m.channelId);
    dmChannelId: mystringigy(m.dmChannelId);
    authorId : mystringigy(m.authorId);
    content : m.content;
    createdAt : m.createdAt;
    editeAt: m.editeAt;
    author: {
        username: m.author?.username;
        avatarUrl: m.author?.avatarUrl;
        userTagId: m.author?.userTagId;
    };
    replyTo: {
        messageId: mystringigy(m.replyTo.messageId);
        content: m.replyTo.content;
        author: {
            username: m.replyTo.author?.username;
        };
    }
    reaction: m.reaction;
}
