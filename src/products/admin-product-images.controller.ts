import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  Put,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_IMAGES_PER_UPLOAD,
} from '../media/media.constants.js';
import { ProductImagesService } from './product-images.service.js';
import {
  idSchema,
  reorderProductImagesSchema,
  updateProductImageSchema,
  type ReorderProductImagesDto,
  type UpdateProductImageDto,
} from './products.schemas.js';

/** Photos of a product. Uploads are multipart, in the "images" field, up to 10 files of 10 MB. */
@Controller('admin/products/:id/images')
export class AdminProductImagesController {
  constructor(private readonly productImagesService: ProductImagesService) {}

  @Post()
  @UseInterceptors(
    FilesInterceptor('images', MAX_IMAGES_PER_UPLOAD, {
      limits: {
        fileSize: MAX_IMAGE_UPLOAD_BYTES,
        files: MAX_IMAGES_PER_UPLOAD,
      },
    }),
  )
  async upload(
    @Param('id', { schema: idSchema }) id: string,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
  ) {
    const uploads = (files ?? []).map((file) => file.buffer);
    return { product: await this.productImagesService.add(id, uploads) };
  }

  // Declared before ":imageId" routes: Express matches routes in declaration order.
  @Put('order')
  async reorder(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: reorderProductImagesSchema }) body: ReorderProductImagesDto,
  ) {
    return {
      product: await this.productImagesService.reorder(id, body.imageIds),
    };
  }

  @Patch(':imageId')
  async updateAlt(
    @Param('id', { schema: idSchema }) id: string,
    @Param('imageId', { schema: idSchema }) imageId: string,
    @Body({ schema: updateProductImageSchema }) body: UpdateProductImageDto,
  ) {
    return {
      product: await this.productImagesService.updateAlt(id, imageId, body.alt),
    };
  }

  @Delete(':imageId')
  async remove(
    @Param('id', { schema: idSchema }) id: string,
    @Param('imageId', { schema: idSchema }) imageId: string,
  ) {
    return { product: await this.productImagesService.remove(id, imageId) };
  }
}
