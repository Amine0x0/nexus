import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

type NodeType = 'folder' | 'note';

@Controller('notes')
export class NotesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async findNotes(@Query('user') userId: string) {
    this.requireUserId(userId);

    const [folders, notes] = await Promise.all([
      this.prisma.folder.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.note.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    return [
      ...folders.map((folder) => ({
        id: folder.id,
        name: folder.name,
        type: 'folder' as const,
        parentId: folder.parentId,
      })),
      ...notes.map((note) => ({
        id: note.id,
        name: note.name,
        type: 'note' as const,
        parentId: note.parentId,
        content: note.content,
      })),
    ];
  }

  @Post()
  async createNode(
    @Body()
    body: {
      userId?: string;
      name?: string;
      type?: NodeType;
      parentId?: string | null;
      content?: string;
    },
  ) {
    const userId = this.requireUserId(body.userId);
    const name = this.requireName(body.name);
    const type = this.requireType(body.type);

    if (type === 'folder') {
      const folder = await this.prisma.folder.create({
        data: { userId, name, parentId: body.parentId ?? null },
      });
      return { id: folder.id, name: folder.name, type, parentId: folder.parentId };
    }
 
    const note = await this.prisma.note.create({
      data: {
        userId,
        name,
        content: body.content ?? `# ${name}\n\nStart writing here...`,
        parentId: body.parentId ?? null,
      },
    });
    return {
      id: note.id,
      name: note.name,
      type,
      parentId: note.parentId,
      content: note.content,
    };
  }

  @Put(':id')
  async updateNode(
    @Param('id') id: string,
    @Body()
    body: {
      userId?: string;
      name?: string;
      content?: string;
      parentId?: string | null;
      type?: NodeType;
    },
  ) {
    const userId = this.requireUserId(body.userId);
    const type = this.requireType(body.type);
    const name = body.name === undefined ? undefined : this.requireName(body.name);

    if (type === 'folder') {
      const existing = await this.prisma.folder.findFirst({ where: { id, userId } });
      if (!existing) throw new NotFoundException('Folder not found');
      const folder = await this.prisma.folder.update({
        where: { id },
        data: {
          ...(name === undefined ? {} : { name }),
          ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
        },
      });
      return { id: folder.id, name: folder.name, type, parentId: folder.parentId };
    }

    const existing = await this.prisma.note.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Note not found');
    const note = await this.prisma.note.update({
      where: { id },
      data: {
        ...(name === undefined ? {} : { name }),
        ...(body.content === undefined ? {} : { content: body.content }),
        ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
      },
    });
    return {
      id: note.id,
      name: note.name,
      type,
      parentId: note.parentId,
      content: note.content,
    };
  }

  @Delete(':id')
  async deleteNode(
    @Param('id') id: string,
    @Query('user') userId: string,
    @Query('type') type?: NodeType,
  ) {
    this.requireUserId(userId);
    const nodeType = this.requireType(type);

    if (nodeType === 'folder') {
      const existing = await this.prisma.folder.findFirst({ where: { id, userId } });
      if (!existing) throw new NotFoundException('Folder not found');
      await this.prisma.folder.delete({ where: { id } });
    } else {
      const existing = await this.prisma.note.findFirst({ where: { id, userId } });
      if (!existing) throw new NotFoundException('Note not found');
      await this.prisma.note.delete({ where: { id } });
    }

    return { id, type: nodeType };
  }

  private requireUserId(userId?: string): string {
    if (!userId?.trim()) throw new BadRequestException('user is required');
    return userId.trim();
  }

  private requireName(name?: string): string {
    if (!name?.trim()) throw new BadRequestException('name is required');
    return name.trim();
  }

  private requireType(type?: NodeType): NodeType {
    if (type !== 'folder' && type !== 'note') {
      throw new BadRequestException('type must be folder or note');
    }
    return type;
  }
}
