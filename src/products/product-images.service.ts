import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { MediaService } from '../media/media.service.js';
import type { AdminProductResponse } from './product.mapper.js';
import { ProductImageEntity } from './product-image.entity.js';
import { ProductEntity } from './product.entity.js';
import { ProductsService } from './products.service.js';

const IMAGE_NOT_FOUND = 'Không tìm thấy ảnh';

/** Photos of a product: upload, alt text, order and removal. */
@Injectable()
export class ProductImagesService {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
    @InjectRepository(ProductImageEntity)
    private readonly images: Repository<ProductImageEntity>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly productsService: ProductsService,
    private readonly media: MediaService,
  ) {}

  /** Processes and stores the uploads, then appends them after the existing photos. */
  async add(
    productId: string,
    uploads: Buffer[],
  ): Promise<AdminProductResponse> {
    if (!uploads.length) throw new BadRequestException('Chưa chọn ảnh nào');
    await this.assertProductExists(productId);

    // Files are written before the transaction, so no connection is held while images are processed.
    const keys: string[] = [];
    try {
      for (const upload of uploads)
        keys.push(await this.media.storeImage(`products/${productId}`, upload));
      await this.dataSource.transaction(async (manager) => {
        // Locking the product row serialises concurrent uploads, so positions never collide.
        await manager.getRepository(ProductEntity).findOne({
          where: { id: productId },
          withDeleted: true,
          lock: { mode: 'pessimistic_write' },
        });
        const repository = manager.getRepository(ProductImageEntity);
        const last = await repository.maximum('position', { productId });
        const start = last === null ? 0 : last + 1;
        await repository.insert(
          keys.map((storageKey, index) => ({
            productId,
            storageKey,
            alt: '',
            position: start + index,
          })),
        );
      });
    } catch (error) {
      await this.media.deleteQuietly(keys);
      throw error;
    }
    return this.productsService.findOneForAdmin(productId);
  }

  async updateAlt(
    productId: string,
    imageId: string,
    alt: string,
  ): Promise<AdminProductResponse> {
    const result = await this.images.update(
      { id: imageId, productId },
      { alt },
    );
    if (!result.affected) throw new NotFoundException(IMAGE_NOT_FOUND);
    return this.productsService.findOneForAdmin(productId);
  }

  /** `imageIds` must list every photo of the product exactly once, main photo first. */
  async reorder(
    productId: string,
    imageIds: string[],
  ): Promise<AdminProductResponse> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(ProductImageEntity);
      const current = await repository.find({
        where: { productId },
        lock: { mode: 'pessimistic_write' },
      });
      const currentIds = new Set(current.map(({ id }) => id));
      const isSameSet =
        imageIds.length === currentIds.size &&
        new Set(imageIds).size === imageIds.length &&
        imageIds.every((id) => currentIds.has(id));
      if (!isSameSet) {
        throw new BadRequestException(
          'Danh sách ảnh không khớp với ảnh hiện có của sản phẩm',
        );
      }
      for (const [position, id] of imageIds.entries()) {
        await repository.update({ id, productId }, { position });
      }
    });
    return this.productsService.findOneForAdmin(productId);
  }

  async remove(
    productId: string,
    imageId: string,
  ): Promise<AdminProductResponse> {
    const image = await this.images.findOneBy({ id: imageId, productId });
    if (!image) throw new NotFoundException(IMAGE_NOT_FOUND);
    const result = await this.images.delete({ id: imageId, productId });
    if (!result.affected) throw new NotFoundException(IMAGE_NOT_FOUND);
    await this.media.deleteQuietly([image.storageKey]);
    return this.productsService.findOneForAdmin(productId);
  }

  private async assertProductExists(productId: string) {
    const exists = await this.products.exists({
      where: { id: productId },
      withDeleted: true,
    });
    if (!exists) throw new NotFoundException('Không tìm thấy sản phẩm');
  }
}
