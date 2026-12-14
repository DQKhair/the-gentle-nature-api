import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsModule } from '../products/products.module.js';
import { AdminChatTopicsController } from './admin-chat-topics.controller.js';
import { ChatTopicEntity } from './chat-topic.entity.js';
import { ChatTopicsService } from './chat-topics.service.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ChatTopicEntity]), ProductsModule],
  controllers: [ChatController, AdminChatTopicsController],
  providers: [ChatService, ChatTopicsService],
  exports: [ChatTopicsService],
})
export class ChatModule {}
