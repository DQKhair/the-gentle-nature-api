import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from '../media/media.module.js';
import { AdminProductImagesController } from './admin-product-images.controller.js';
import { AdminProductsController } from './admin-products.controller.js';
import { ProductImageEntity } from './product-image.entity.js';
import { ProductImagesService } from './product-images.service.js';
import { ProductEntity } from './product.entity.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ProductEntity, ProductImageEntity]),
    MediaModule,
  ],
  controllers: [
    ProductsController,
    AdminProductsController,
    AdminProductImagesController,
  ],
  providers: [ProductsService, ProductImagesService],
  exports: [ProductsService],
})
export class ProductsModule {}
