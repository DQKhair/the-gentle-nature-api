import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schema.js';
import {
  ConsultNotifier,
  NotifierNotConfiguredError,
} from './consult-notifier.js';

const ZALO_TIMEOUT_MS = 8000;
/** The Zalo Bot API accepts 1 to 2000 characters. */
const ZALO_MAX_TEXT_LENGTH = 2000;

/** Sends the message through the shop's Zalo Bot (bot.zapps.me). */
@Injectable()
export class ZaloNotifier extends ConsultNotifier {
  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  async send(text: string): Promise<void> {
    const token = this.config.get('ZALO_BOT_TOKEN', { infer: true });
    const chatId = this.config.get('ZALO_CHAT_ID', { infer: true });
    if (!token || !chatId) {
      throw new NotifierNotConfiguredError('ZALO_BOT_TOKEN or ZALO_CHAT_ID');
    }

    const response = await fetch(
      `https://bot-api.zaloplatforms.com/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: text.slice(0, ZALO_MAX_TEXT_LENGTH),
        }),
        signal: AbortSignal.timeout(ZALO_TIMEOUT_MS),
      },
    );
    const body = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      description?: string;
    };
    if (!response.ok || body.ok === false) {
      throw new Error(
        `Zalo request failed with status ${response.status}: ${body.description ?? 'no description'}`,
      );
    }
  }
}
