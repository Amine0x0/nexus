import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateNodeDto, UpdateNodeDto } from '../dto/notes.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  async findNotes(userId: string) {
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

  async createNode(body: CreateNodeDto) {
    const { userId, name, type } = body;

    if (type === 'folder') {
      const folder = await this.prisma.folder.create({
        data: { userId, name, parentId: body.parentId ?? null },
      });
      return {
        id: folder.id,
        name: folder.name,
        type,
        parentId: folder.parentId,
      };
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

  async updateNode(id: string, body: UpdateNodeDto) {
    const { userId, type, name } = body;

    if (type === 'folder') {
      const existing = await this.prisma.folder.findFirst({
        where: { id, userId },
      });
      if (!existing) throw new NotFoundException('Folder not found');
      const folder = await this.prisma.folder.update({
        where: { id },
        data: {
          ...(name === undefined ? {} : { name }),
          ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
        },
      });
      return {
        id: folder.id,
        name: folder.name,
        type,
        parentId: folder.parentId,
      };
    }

    const existing = await this.prisma.note.findFirst({
      where: { id, userId },
    });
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

  async deleteNode(id: string, userId: string, nodeType: 'folder' | 'note') {
    if (nodeType === 'folder') {
      const existing = await this.prisma.folder.findFirst({
        where: { id, userId },
      });
      if (!existing) throw new NotFoundException('Folder not found');
      await this.prisma.folder.delete({ where: { id } });
    } else {
      const existing = await this.prisma.note.findFirst({
        where: { id, userId },
      });
      if (!existing) throw new NotFoundException('Note not found');
      await this.prisma.note.delete({ where: { id } });
    }

    return { id, type: nodeType };
  }
}
