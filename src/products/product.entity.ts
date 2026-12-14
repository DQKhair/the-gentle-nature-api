import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import type { CategoryId } from './categories.js';
import { ProductImageEntity } from './product-image.entity.js';
import type { Benefit, ProductVariant } from './product.types.js';

/** A product of the catalog. Deleting one sets `deletedAt`, so it can be restored from the admin. */
@Entity({ name: 'products' })
@Index('products_slug_unique', ['slug'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('products_sort_order_idx', ['sortOrder', 'createdAt'])
export class ProductEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  slug: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  category: CategoryId;

  /** In VND, a whole number. */
  @Column({ type: 'integer' })
  price: number;

  @Column({ name: 'old_price', type: 'integer', nullable: true })
  oldPrice: number | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  badge: string | null;

  @Column({ type: 'varchar', length: 120 })
  size: string;

  @Column({ type: 'text' })
  summary: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  benefits: Benefit[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  ingredients: string[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  usage: string[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  cautions: string[];

  @Column({ name: 'suitable_for', type: 'text', nullable: true })
  suitableFor: string | null;

  @Column({ type: 'text', nullable: true })
  origin: string | null;

  @Column({ name: 'in_stock', type: 'boolean', default: true })
  inStock: boolean;

  /** Empty when the product comes in one version only. */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  variants: ProductVariant[];

  /** Lower numbers are listed first; the first product of a category is its cover. */
  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder: number;

  @OneToMany(() => ProductImageEntity, (image) => image.product)
  images: Relation<ProductImageEntity[]>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;
}
