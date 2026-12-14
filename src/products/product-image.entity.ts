import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { ProductEntity } from './product.entity.js';

/** One photo of a product. The file lives on the media disk under `storageKey`. */
@Entity({ name: 'product_images' })
@Index('product_images_product_position_idx', ['productId', 'position'])
export class ProductImageEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @ManyToOne(() => ProductEntity, (product) => product.images, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Relation<ProductEntity>;

  @Column({ name: 'storage_key', type: 'varchar', length: 300 })
  storageKey: string;

  /** Empty means the storefront builds the alt text from the product name. */
  @Column({ type: 'varchar', length: 300, default: '' })
  alt: string;

  /** Images are shown in ascending order; the lowest is the main photo. */
  @Column({ type: 'integer' })
  position: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
