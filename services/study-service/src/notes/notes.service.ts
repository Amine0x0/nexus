import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateNodeDto, UpdateNodeDto } from '../dto/notes.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

function prismaErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const { code } = error as { code?: unknown };
  return typeof code === 'string' ? code : undefined;
}

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  async requireUser(userTagId: string) {
    const user = await this.prisma.user.findUnique({
      where: { userTagId },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findNotes(userTagId: string) {
    const [folders, notes] = await Promise.all([
      this.prisma.folder.findMany({
        where: { userId: userTagId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.note.findMany({
        where: { userId: userTagId },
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

  async createNode(userTagId: string, body: CreateNodeDto) {
    const { name, type } = body;

    if (type === 'folder') {
      if (body.parentId) await this.requireParentFolder(userTagId, body.parentId);
      let folder;
      try {
        folder = await this.prisma.folder.create({
          data: { userId: userTagId, name, parentId: body.parentId ?? null },
        });
      } catch (error) {
        this.handleMutationError(error);
      }
      return {
        id: folder.id,
        name: folder.name,
        type,
        parentId: folder.parentId,
      };
    }

    if (body.parentId) await this.requireParentFolder(userTagId, body.parentId);
    let note;
    try {
      note = await this.prisma.note.create({
        data: {
          userId: userTagId,
          name,
          content: body.content ?? `# ${name}\n\nStart writing here...`,
          parentId: body.parentId ?? null,
        },
      });
    } catch (error) {
      this.handleMutationError(error);
    }
    return {
      id: note.id,
      name: note.name,
      type,
      parentId: note.parentId,
      content: note.content,
    };
  }

  async updateNode(id: string, userTagId: string, body: UpdateNodeDto) {
    const { type, name } = body;

    if (type === 'folder') {
      if (body.parentId) {
        await this.validateFolderParent(userTagId, id, body.parentId);
      }
      let folder;
      try {
        folder = await this.prisma.folder.update({
          where: { id, userId: userTagId },
          data: {
            ...(name === undefined ? {} : { name }),
            ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
          },
        });
      } catch (error) {
        this.handleMutationError(error, 'Folder');
      }
      return {
        id: folder.id,
        name: folder.name,
        type,
        parentId: folder.parentId,
      };
    }

    if (body.parentId) await this.requireParentFolder(userTagId, body.parentId);
    let note;
    try {
      note = await this.prisma.note.update({
        where: { id, userId: userTagId },
        data: {
          ...(name === undefined ? {} : { name }),
          ...(body.content === undefined ? {} : { content: body.content }),
          ...(body.parentId === undefined ? {} : { parentId: body.parentId }),
        },
      });
    } catch (error) {
      this.handleMutationError(error, 'Note');
    }
    return {
      id: note.id,
      name: note.name,
      type,
      parentId: note.parentId,
      content: note.content,
    };
  }

  async deleteNode(id: string, userTagId: string, nodeType: 'folder' | 'note') {
    if (nodeType === 'folder') {
      const { count } = await this.prisma.folder.deleteMany({
        where: { id, userId: userTagId },
      });
      if (!count) throw new NotFoundException('Folder not found');
    } else {
      const { count } = await this.prisma.note.deleteMany({
        where: { id, userId: userTagId },
      });
      if (!count) throw new NotFoundException('Note not found');
    }

    return { id, type: nodeType };
  }

  private async requireParentFolder(userTagId: string, parentId: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id: parentId, userId: userTagId },
      select: { id: true },
    });
    if (!folder) throw new NotFoundException('Parent folder not found');
  }

  private async validateFolderParent(userTagId: string, folderId: string, parentId: string) {
    const folders = await this.prisma.folder.findMany({
      where: { userId: userTagId },
      select: { id: true, parentId: true },
    });
    const parents = new Map(folders.map((folder) => [folder.id, folder.parentId]));
    if (!parents.has(parentId)) throw new NotFoundException('Parent folder not found');

    const visited = new Set<string>();
    let currentId: string | null = parentId;
    while (currentId) {
      if (currentId === folderId) {
        throw new BadRequestException('A folder cannot be moved into itself or a descendant');
      }
      if (visited.has(currentId)) {
        throw new ConflictException('The folder hierarchy is invalid');
      }
      visited.add(currentId);
      currentId = parents.get(currentId) ?? null;
    }
  }

  private handleMutationError(error: unknown, nodeType = 'Folder'): never {
    const code = prismaErrorCode(error);
    if (code === 'P2002') {
      throw new ConflictException('A folder with this name already exists in this location');
    }
    if (code === 'P2003') {
      throw new BadRequestException('Parent folder is invalid');
    }
    if (code === 'P2025') {
      throw new NotFoundException(`${nodeType} not found`);
    }
    throw error;
  }
}
