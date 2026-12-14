import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ProductsService } from './products.service.js';
import {
  createProductSchema,
  idSchema,
  updateProductSchema,
  type CreateProductDto,
  type UpdateProductDto,
} from './products.schemas.js';

/** Catalog management. Every route needs an admin token (the global authentication guard). */
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async findAll() {
    return { products: await this.productsService.findAllForAdmin() };
  }

  @Get(':id')
  async findOne(@Param('id', { schema: idSchema }) id: string) {
    return { product: await this.productsService.findOneForAdmin(id) };
  }

  @Post()
  async create(@Body({ schema: createProductSchema }) body: CreateProductDto) {
    return { product: await this.productsService.create(body) };
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: updateProductSchema }) body: UpdateProductDto,
  ) {
    return { product: await this.productsService.update(id, body) };
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', { schema: idSchema }) id: string) {
    await this.productsService.softDelete(id);
  }

  @Post(':id/restore')
  @HttpCode(200)
  async restore(@Param('id', { schema: idSchema }) id: string) {
    return { product: await this.productsService.restore(id) };
  }
}
