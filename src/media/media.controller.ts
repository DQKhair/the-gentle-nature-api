import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { InjectDisk, serveFile, StorageDisk } from '@nestjs/storage';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { MEDIA_DISK } from './media.constants.js';

/**
 * Serves stored files at /uploads/... when they live on the local disk. With an S3 bucket,
 * MEDIA_BASE_URL points at the bucket's public domain instead and this route is not used.
 */
@Public()
@SkipThrottle()
@Controller('uploads')
export class MediaController {
  constructor(@InjectDisk(MEDIA_DISK) private readonly disk: StorageDisk) {}

  @Get('{*key}')
  serve(
    @Param('key') segments: string[],
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return serveFile(this.disk, segments.join('/'), {
      req,
      res,
      disposition: 'inline',
    });
  }
}
