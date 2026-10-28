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
import {
  CreateNodeDto,
  DeleteNodeQueryDto,
  FindNotesQueryDto,
  UpdateNodeDto,
} from '../dto/notes.dto.js';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  async findNotes(@Query() query: FindNotesQueryDto) {
    return this.notesService.findNotes(query.user);
  }

  @Post()
  async createNode(@Body() body: CreateNodeDto) {
    return this.notesService.createNode(body);
  }

  @Put(':id')
  async updateNode(@Param('id') id: string, @Body() body: UpdateNodeDto) {
    return this.notesService.updateNode(id, body);
  }

  @Delete(':id')
  async deleteNode(
    @Param('id') id: string,
    @Query() query: DeleteNodeQueryDto,
  ) {
    return this.notesService.deleteNode(id, query.user, query.type);
  }
}
