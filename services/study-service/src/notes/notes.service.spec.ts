import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotesService } from './notes.service.js';

describe('NotesService', () => {
  let service: NotesService;
  const prisma = {
    folder: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
    note: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [NotesService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<NotesService>(NotesService);
  });

  it('rejects a note whose parent folder is missing or owned by another user', async () => {
    prisma.folder.findFirst.mockResolvedValue(null);

    await expect(
      service.createNode('user-a', {
        type: 'note',
        name: 'Private note',
        parentId: 'other-users-folder',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.note.create).not.toHaveBeenCalled();
  });

  it('rejects moving a folder under one of its descendants', async () => {
    prisma.folder.findMany.mockResolvedValue([
      { id: 'folder-a', parentId: null },
      { id: 'folder-b', parentId: 'folder-a' },
    ]);

    await expect(
      service.updateNode('folder-a', 'user-a', {
        type: 'folder',
        parentId: 'folder-b',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.folder.update).not.toHaveBeenCalled();
  });

  it('turns duplicate nested-folder constraints into a conflict response', async () => {
    prisma.folder.findFirst.mockResolvedValue({ id: 'parent-folder' });
    prisma.folder.create.mockRejectedValue({ code: 'P2002' });

    await expect(
      service.createNode('user-a', {
        type: 'folder',
        name: 'Duplicate',
        parentId: 'parent-folder',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('deletes only the requesting user’s note and returns not found for a missing note', async () => {
    prisma.note.deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.deleteNode('note-id', 'user-a', 'note')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.note.deleteMany).toHaveBeenCalledWith({
      where: { id: 'note-id', userId: 'user-a' },
    });
  });
});
