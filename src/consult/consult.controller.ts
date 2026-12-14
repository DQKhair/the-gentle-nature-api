import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import {
  consultRequestSchema,
  type ConsultRequestDto,
} from './consult.schemas.js';
import { ConsultService } from './consult.service.js';

const CONSULT_LIMIT = { default: { limit: 5, ttl: 60_000 } };

@Public()
@Controller('consult')
export class ConsultController {
  constructor(private readonly consultService: ConsultService) {}

  /** Sends the visitor's name, phone and chosen products to the shop. */
  @Post()
  @HttpCode(200)
  @Throttle(CONSULT_LIMIT)
  async send(@Body({ schema: consultRequestSchema }) body: ConsultRequestDto) {
    await this.consultService.send(body);
    return { status: 'sent' };
  }
}
