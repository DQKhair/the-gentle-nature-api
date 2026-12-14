import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schema.js';
import {
  ConsultNotifier,
  NotifierNotConfiguredError,
} from './consult-notifier.js';

const TELEGRAM_TIMEOUT_MS = 8000;

/** Sends the message to the shop's Telegram chat through a bot. */
@Injectable()
export class TelegramNotifier extends ConsultNotifier {
  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  async send(text: string): Promise<void> {
    const token = this.config.get('TELEGRAM_BOT_TOKEN', { infer: true });
    const chatId = this.config.get('TELEGRAM_CHAT_ID', { infer: true });
    if (!token || !chatId) {
      throw new NotifierNotConfiguredError(
        'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID',
      );
    }

    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
        signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
      },
    );
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as {
        description?: string;
      };
      throw new Error(
        `Telegram request failed with status ${response.status}: ${body.description ?? 'no description'}`,
      );
    }
  }
}
