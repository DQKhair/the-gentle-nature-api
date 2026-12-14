import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  createChatTopicSchema,
  topicIdSchema,
  updateChatTopicSchema,
  type CreateChatTopicDto,
  type UpdateChatTopicDto,
} from './chat.schemas.js';
import { ChatTopicsService } from './chat-topics.service.js';

/** Management of the chat assistant's questions and answers. Admin only. */
@Controller('admin/chat-topics')
export class AdminChatTopicsController {
  constructor(private readonly chatTopicsService: ChatTopicsService) {}

  @Get()
  async findAll() {
    return { topics: await this.chatTopicsService.findAllForAdmin() };
  }

  @Get(':id')
  async findOne(@Param('id', { schema: topicIdSchema }) id: string) {
    return { topic: await this.chatTopicsService.findOneForAdmin(id) };
  }

  @Post()
  async create(
    @Body({ schema: createChatTopicSchema }) body: CreateChatTopicDto,
  ) {
    return { topic: await this.chatTopicsService.create(body) };
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: topicIdSchema }) id: string,
    @Body({ schema: updateChatTopicSchema }) body: UpdateChatTopicDto,
  ) {
    return { topic: await this.chatTopicsService.update(id, body) };
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', { schema: topicIdSchema }) id: string) {
    await this.chatTopicsService.remove(id);
  }
}
