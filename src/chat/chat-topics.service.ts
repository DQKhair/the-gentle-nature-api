import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../database/is-unique-violation.js';
import { ProductsService } from '../products/products.service.js';
import { ChatTopicEntity } from './chat-topic.entity.js';
import {
  toAdminChatTopicResponse,
  toChatTopic,
  type AdminChatTopicResponse,
} from './chat-topic.mapper.js';
import type { CreateChatTopicDto, UpdateChatTopicDto } from './chat.schemas.js';
import type { ChatTopic } from './chat.types.js';

const TOPIC_NOT_FOUND = 'Không tìm thấy câu hỏi';
const TOPIC_ORDER = { sortOrder: 'ASC', createdAt: 'ASC' } as const;

/** The prepared questions and answers of the chat assistant. */
@Injectable()
export class ChatTopicsService {
  constructor(
    @InjectRepository(ChatTopicEntity)
    private readonly topics: Repository<ChatTopicEntity>,
    private readonly productsService: ProductsService,
  ) {}

  /** Topics in the order the engine checks them and suggests them. */
  async findAll(): Promise<ChatTopic[]> {
    const topics = await this.topics.find({ order: TOPIC_ORDER });
    return topics.map(toChatTopic);
  }

  async findAllForAdmin(): Promise<AdminChatTopicResponse[]> {
    const topics = await this.topics.find({ order: TOPIC_ORDER });
    return topics.map(toAdminChatTopicResponse);
  }

  async findOneForAdmin(id: string): Promise<AdminChatTopicResponse> {
    const topic = await this.topics.findOneBy({ id });
    if (!topic) throw new NotFoundException(TOPIC_NOT_FOUND);
    return toAdminChatTopicResponse(topic);
  }

  async create(dto: CreateChatTopicDto): Promise<AdminChatTopicResponse> {
    await this.assertProductsExist(dto.productSlugs);
    try {
      await this.topics.insert(dto);
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Mã câu hỏi này đã được dùng');
      throw error;
    }
    return this.findOneForAdmin(dto.id);
  }

  async update(
    id: string,
    dto: UpdateChatTopicDto,
  ): Promise<AdminChatTopicResponse> {
    if (dto.productSlugs) await this.assertProductsExist(dto.productSlugs);
    const result = await this.topics.update({ id }, dto);
    if (!result.affected) throw new NotFoundException(TOPIC_NOT_FOUND);
    return this.findOneForAdmin(id);
  }

  async remove(id: string): Promise<void> {
    const result = await this.topics.delete({ id });
    if (!result.affected) throw new NotFoundException(TOPIC_NOT_FOUND);
  }

  /** A topic may only recommend products that are on the storefront. */
  private async assertProductsExist(slugs: string[]) {
    const found = await this.productsService.findPublishedBySlugs(slugs);
    const missing = slugs.filter(
      (slug) => !found.some((product) => product.slug === slug),
    );
    if (missing.length) {
      throw new BadRequestException(
        `Không có sản phẩm với slug: ${missing.join(', ')}`,
      );
    }
  }
}
