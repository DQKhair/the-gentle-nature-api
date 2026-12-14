import { Injectable } from '@nestjs/common';
import { ProductsService } from '../products/products.service.js';
import { buildReply, toSuggestion } from './chat-engine.js';
import { ChatTopicsService } from './chat-topics.service.js';
import type { ChatReply, ChatRequest, ChatSuggestion } from './chat.types.js';

/**
 * Answers the chat from prepared topics and the catalog. This is the swap point for a real
 * language model later: callers keep using `answer()`.
 */
@Injectable()
export class ChatService {
  constructor(
    private readonly chatTopicsService: ChatTopicsService,
    private readonly productsService: ProductsService,
  ) {}

  async getSuggestions(): Promise<ChatSuggestion[]> {
    return (await this.chatTopicsService.findAll()).map(toSuggestion);
  }

  async answer(request: ChatRequest): Promise<ChatReply> {
    const [topics, products] = await Promise.all([
      this.chatTopicsService.findAll(),
      this.productsService.findPublished(),
    ]);
    return buildReply(request, topics, products);
  }
}
