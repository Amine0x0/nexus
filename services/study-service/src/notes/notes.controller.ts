import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import {
  CreateNodeDto,
  DeleteNodeQueryDto,
  UpdateNodeDto,
} from '../dto/notes.dto.js';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  async findNotes(@Headers('x-user-tag') userTagId?: string) {
    const tag = this.requireUserTag(userTagId);
    await this.notesService.requireUser(tag);
    return this.notesService.findNotes(tag);
  }

  @Post()
  async createNode(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Body() body: CreateNodeDto,
  ) {
    const tag = this.requireUserTag(userTagId);
    await this.notesService.requireUser(tag);
    return this.notesService.createNode(tag, body);
  }

  @Put(':id')
  async updateNode(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
    @Body() body: UpdateNodeDto,
  ) {
    const tag = this.requireUserTag(userTagId);
    await this.notesService.requireUser(tag);
    return this.notesService.updateNode(id, tag, body);
  }

  @Delete(':id')
  async deleteNode(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
    @Query() query: DeleteNodeQueryDto,
  ) {
    const tag = this.requireUserTag(userTagId);
    await this.notesService.requireUser(tag);
    return this.notesService.deleteNode(id, tag, query.type);
  }

  private requireUserTag(userTagId?: string): string {
    const tag = userTagId?.trim();
    if (!tag) {
      throw new UnauthorizedException('x-user-tag header is required');
    }
    return tag;
  }
}
