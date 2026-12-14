import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { z } from 'zod';
import { ProductsService } from './products.service.js';

/** Public catalog read by the storefront. */
@Public()
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async findAll() {
    return { products: await this.productsService.findPublished() };
  }

  @Get(':slug')
  async findOne(
    @Param('slug', { schema: z.string().trim().min(1).max(120) }) slug: string,
  ) {
    return { product: await this.productsService.findPublishedBySlug(slug) };
  }
}
