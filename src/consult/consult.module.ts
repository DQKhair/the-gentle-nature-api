import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { ProductsModule } from '../products/products.module.js';
import { ConsultController } from './consult.controller.js';
import { ConsultService } from './consult.service.js';
import { ConsultNotifier } from './notifiers/consult-notifier.js';
import { TelegramNotifier } from './notifiers/telegram.notifier.js';
import { ZaloNotifier } from './notifiers/zalo.notifier.js';

@Module({
  imports: [ProductsModule],
  controllers: [ConsultController],
  providers: [
    ConsultService,
    TelegramNotifier,
    ZaloNotifier,
    {
      // CONSULT_CHANNEL picks where requests go: "telegram" (default) or "zalo".
      provide: ConsultNotifier,
      inject: [ConfigService, TelegramNotifier, ZaloNotifier],
      useFactory: (
        config: ConfigService<Env, true>,
        telegram: TelegramNotifier,
        zalo: ZaloNotifier,
      ) =>
        config.get('CONSULT_CHANNEL', { infer: true }) === 'zalo'
          ? zalo
          : telegram,
    },
  ],
})
export class ConsultModule {}
