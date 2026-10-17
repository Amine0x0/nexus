import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { NotesService } from './notes.service.js';

type NodeType = 'folder' | 'note';

@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  async findNotes(@Query('user') userId: string) {
    return this.notesService.findNotes(userId);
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
    return this.notesService.createNode(body);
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
    return this.notesService.updateNode(id, body);
  }

  @Delete(':id')
  async deleteNode(
    @Param('id') id: string,
    @Query('user') userId: string,
    @Query('type') type?: NodeType,
  ) {
    return this.notesService.deleteNode(id, userId, type);
  }
}