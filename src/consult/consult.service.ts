import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ProductsService } from '../products/products.service.js';
import { buildConsultMessage } from './build-consult-message.js';
import type { ConsultRequestDto } from './consult.schemas.js';
import {
  ConsultNotifier,
  NotifierNotConfiguredError,
} from './notifiers/consult-notifier.js';

/** Forwards a visitor's consult request ("Cần tư vấn") to the shop. */
@Injectable()
export class ConsultService {
  private readonly logger = new Logger(ConsultService.name);

  constructor(
    private readonly productsService: ProductsService,
    private readonly notifier: ConsultNotifier,
  ) {}

  async send(request: ConsultRequestDto): Promise<void> {
    // Bots fill the hidden "website" field: answer as if it worked, but send nothing.
    if (request.website?.trim()) return;

    const slugs = [...new Set(request.items.map(({ slug }) => slug))];
    const products = await this.productsService.findPublishedBySlugs(slugs);
    if (products.length !== slugs.length) {
      throw new BadRequestException('Có sản phẩm không tồn tại');
    }

    try {
      await this.notifier.send(buildConsultMessage(request, products));
    } catch (error) {
      if (error instanceof NotifierNotConfiguredError) {
        this.logger.error('Consult channel is not configured', {
          reason: error.message,
        });
        throw new ServiceUnavailableException(
          'Chức năng gửi yêu cầu chưa được cấu hình',
        );
      }
      this.logger.error('Consult request was not delivered', { error });
      throw new BadGatewayException(
        'Chưa gửi được yêu cầu, bạn thử lại sau nhé',
      );
    }
  }
}
