import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type FindOptionsOrder } from 'typeorm';
import { isUniqueViolation } from '../database/is-unique-violation.js';
import { MediaService } from '../media/media.service.js';
import {
  toAdminProductResponse,
  toProductResponse,
  type AdminProductResponse,
  type ProductResponse,
} from './product.mapper.js';
import { ProductEntity } from './product.entity.js';
import type { CreateProductDto, UpdateProductDto } from './products.schemas.js';

const CATALOG_ORDER: FindOptionsOrder<ProductEntity> = {
  sortOrder: 'ASC',
  createdAt: 'ASC',
};
const WITH_IMAGES = { images: true } as const;

const SLUG_TAKEN = 'Đường dẫn (slug) này đã có sản phẩm khác dùng';
const PRODUCT_NOT_FOUND = 'Không tìm thấy sản phẩm';

/** Turns the optional text fields of a DTO into column values: an empty string clears the field. */
const toNullable = (value: string | number | null | undefined) =>
  value === undefined ? undefined : value === '' ? null : value;

/** Catalog rules: reading the public catalog, and creating, editing, deleting and restoring products. */
@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
    private readonly media: MediaService,
  ) {}

  /** Products shown on the storefront, in catalog order. */
  async findPublished(): Promise<ProductResponse[]> {
    const products = await this.products.find({
      relations: WITH_IMAGES,
      order: CATALOG_ORDER,
    });
    return products.map((product) =>
      toProductResponse(product, this.media.url),
    );
  }

  async findPublishedBySlug(slug: string): Promise<ProductResponse> {
    const product = await this.products.findOne({
      where: { slug },
      relations: WITH_IMAGES,
    });
    if (!product) throw new NotFoundException(PRODUCT_NOT_FOUND);
    return toProductResponse(product, this.media.url);
  }

  /** Published products with these slugs, for the chat and consult features. Unknown slugs are skipped. */
  async findPublishedBySlugs(slugs: string[]): Promise<ProductResponse[]> {
    if (!slugs.length) return [];
    const products = await this.products.find({
      where: { slug: In(slugs) },
      relations: WITH_IMAGES,
    });
    return products.map((product) =>
      toProductResponse(product, this.media.url),
    );
  }

  /** Every product, deleted ones included, for the admin list. */
  async findAllForAdmin(): Promise<AdminProductResponse[]> {
    const products = await this.products.find({
      relations: WITH_IMAGES,
      order: CATALOG_ORDER,
      withDeleted: true,
    });
    return products.map((product) =>
      toAdminProductResponse(product, this.media.url),
    );
  }

  async findOneForAdmin(id: string): Promise<AdminProductResponse> {
    return toAdminProductResponse(await this.loadForAdmin(id), this.media.url);
  }

  async create(dto: CreateProductDto): Promise<AdminProductResponse> {
    const entity = this.products.create({
      ...dto,
      oldPrice: dto.oldPrice ?? null,
      badge: dto.badge || null,
      suitableFor: dto.suitableFor || null,
      origin: dto.origin || null,
    });
    try {
      const saved = await this.products.insert(entity);
      return this.findOneForAdmin(saved.identifiers[0].id as string);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(SLUG_TAKEN);
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateProductDto,
  ): Promise<AdminProductResponse> {
    const current = await this.loadForAdmin(id);
    const price = dto.price ?? current.price;
    const oldPrice =
      dto.oldPrice === undefined ? current.oldPrice : dto.oldPrice;
    if (oldPrice !== null && oldPrice <= price) {
      throw new BadRequestException('Giá cũ phải lớn hơn giá bán');
    }

    const changes = {
      ...dto,
      oldPrice: toNullable(dto.oldPrice),
      badge: toNullable(dto.badge),
      suitableFor: toNullable(dto.suitableFor),
      origin: toNullable(dto.origin),
    } as Partial<ProductEntity>;
    try {
      // One UPDATE ... WHERE id: a concurrent delete leaves affected = 0 instead of re-inserting the row.
      const result = await this.products.update({ id }, changes);
      if (!result.affected) throw new NotFoundException(PRODUCT_NOT_FOUND);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(SLUG_TAKEN);
      throw error;
    }
    return this.findOneForAdmin(id);
  }

  /** Hides the product from the storefront. Its data and photos stay, so it can be restored. */
  async softDelete(id: string): Promise<void> {
    const result = await this.products.softDelete({ id });
    if (!result.affected) throw new NotFoundException(PRODUCT_NOT_FOUND);
  }

  async restore(id: string): Promise<AdminProductResponse> {
    try {
      const result = await this.products.restore({ id });
      if (!result.affected) throw new NotFoundException(PRODUCT_NOT_FOUND);
    } catch (error) {
      // Another live product took the slug while this one was deleted.
      if (isUniqueViolation(error)) throw new ConflictException(SLUG_TAKEN);
      throw error;
    }
    return this.findOneForAdmin(id);
  }

  private async loadForAdmin(id: string): Promise<ProductEntity> {
    const product = await this.products.findOne({
      where: { id },
      relations: WITH_IMAGES,
      withDeleted: true,
    });
    if (!product) throw new NotFoundException(PRODUCT_NOT_FOUND);
    return product;
  }
}
