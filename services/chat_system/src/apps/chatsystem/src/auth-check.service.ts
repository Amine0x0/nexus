import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from './prisma.service';

const MAX_BIGINT = 9223372036854775807n;

export function parseId(value: string | undefined, name = 'id'): bigint {
    if (!/^\d{1,19}$/.test(value ?? '')) throw new BadRequestException(`Invalid ${name}`);
    const id = BigInt(value!);
    if (id < 1n || id > MAX_BIGINT) throw new BadRequestException(`Invalid ${name}`);
    return id;
}

@Injectable()
export class UserCheckService {
    constructor(private readonly prisma: PrismaService) {}

    async requireUser(userTagId: string) {
        if (typeof userTagId !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(userTagId))
            throw new UnauthorizedException();
        const user = await this.prisma.user.findUnique({
            where: { userTagId },
            select: { userId: true, username: true },
        });
        if (!user) throw new UnauthorizedException();
        return user;
    }
}