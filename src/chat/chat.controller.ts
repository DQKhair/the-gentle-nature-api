import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { chatRequestSchema, type ChatRequestDto } from './chat.schemas.js';
import { ChatService } from './chat.service.js';

const CHAT_LIMIT = { default: { limit: 30, ttl: 60_000 } };

/** The storefront chat assistant. */
@Public()
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('suggestions')
  async suggestions() {
    return { suggestions: await this.chatService.getSuggestions() };
  }

  @Post()
  @HttpCode(200)
  @Throttle(CHAT_LIMIT)
  async answer(@Body({ schema: chatRequestSchema }) body: ChatRequestDto) {
    return { reply: await this.chatService.answer(body) };
  }
}
