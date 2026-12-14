import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { ChatCta } from './chat.types.js';

/** A prepared question and its answer. The id is a readable slug, stable across edits. */
@Entity({ name: 'chat_topics' })
export class ChatTopicEntity {
  @PrimaryColumn({ type: 'varchar', length: 80 })
  id: string;

  @Column({ type: 'varchar', length: 300 })
  question: string;

  /** Phrases that point to this topic. Matched without accents, so keep them distinct after accent removal. */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  keywords: string[];

  /** May contain {{placeholders}} that the storefront fills, such as {{freeShippingThreshold}}. */
  @Column({ type: 'text' })
  answer: string;

  @Column({ name: 'product_slugs', type: 'jsonb', default: () => "'[]'" })
  productSlugs: string[];

  @Column({ type: 'varchar', length: 20, nullable: true })
  cta: ChatCta | null;

  /** Featured topics are offered as suggestions when the chat opens and after each answer. */
  @Column({ type: 'boolean', default: false })
  featured: boolean;

  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
