import { InjectQueue } from '@nestjs/bull';
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Logger,
  Post,
  RawBodyRequest,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Webhooks } from '@octokit/webhooks';
import type { Queue } from 'bull';
import type { FastifyRequest } from 'fastify';
import { JOB_BACKOFF, MAX_JOB_ATTEMPTS } from '../constants/limits.constants';
import { GitHubAppRegistryService } from '../services/github-app-registry.service';
import type { GithubWebhookJob } from '../types/github-webhook.types';

/**
 * GitHub Webhook Controller.
 *
 * @remarks
 * Single endpoint design. Each GitHub App has its own webhook secret (managed in
 * the DB, decrypted in the registry). The delivery's
 * `X-GitHub-Hook-Installation-Target-ID` header carries the GitHub App ID, so we
 * verify against that app's secret directly; if it is absent/unknown we fall
 * back to trying every registered app's secret. This controller only validates
 * the signature and enqueues the payload - heavy processing is in the Bull
 * processor.
 */
@Controller('github-webhook')
@ApiExcludeController()
export class GithubWebhookController {
  private readonly logger = new Logger(GithubWebhookController.name);

  constructor(
    private readonly appRegistry: GitHubAppRegistryService,
    @InjectQueue('github-webhooks') private readonly queue: Queue,
  ) {}

  /** Verifies the HMAC against a single secret; never throws. */
  private async verifyWith(
    secret: string,
    payload: string,
    signature: string,
  ): Promise<boolean> {
    try {
      await new Webhooks({ secret }).verify(payload, signature);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * GitHub Webhook Endpoint.
   *
   * @remarks
   * This endpoint must accept fast (202) to avoid GitHub timeouts/retries.
   * Raw body is required for signature verification.
   */
  @Post()
  @HttpCode(202)
  async handle(
    @Req() req: RawBodyRequest<FastifyRequest>,
    @Headers('x-github-event') eventName: string,
    @Headers('x-github-delivery') deliveryId: string,
    @Headers('x-hub-signature-256') signature256: string,
    @Headers('x-github-hook-installation-target-id') targetAppId: string,
    @Body() _parsedBody: unknown,
  ) {
    // region Reception
    this.logger.log(
      `[Delivery ${deliveryId}] Received GitHub webhook (${signature256 ? 'signed' : 'unsigned'})`,
    );

    if (!eventName || !deliveryId) {
      this.logger.error(`[Delivery ${deliveryId}] Missing webhook headers`);
      throw new UnauthorizedException();
    }

    if (!signature256) {
      this.logger.error(
        `[Delivery ${deliveryId}] Missing signature header 'X-Hub-Signature-256'`,
      );
      throw new UnauthorizedException();
    }

    const raw = req.rawBody;
    if (!raw || !(raw instanceof Buffer)) {
      this.logger.error(
        `[Delivery ${deliveryId}] Missing or invalid raw body (type: ${typeof raw}). Potential Nest config conflict for 'rawBody: true'`,
      );
      throw new UnauthorizedException();
    }

    const payload = raw.toString('utf8');
    this.logger.debug(
      `[Delivery ${deliveryId}] Received payload of ${raw.length}B`,
    );

    // region Signature - verify against the target app's secret, else try all.
    let verified = false;
    if (targetAppId) {
      const secret = this.appRegistry.getWebhookSecretByAppId(targetAppId);
      if (secret)
        verified = await this.verifyWith(secret, payload, signature256);
    }
    if (!verified) {
      for (const secret of this.appRegistry.getAllWebhookSecrets()) {
        if (await this.verifyWith(secret, payload, signature256)) {
          verified = true;
          break;
        }
      }
    }
    if (!verified) {
      this.logger.error(
        `[Delivery ${deliveryId}] Signature verification failed (app target=${targetAppId ?? 'none'})`,
      );
      throw new UnauthorizedException();
    }
    this.logger.debug(
      `[Delivery ${deliveryId}] Signature verified successfully`,
    );

    const job: GithubWebhookJob = {
      deliveryId,
      eventName,
      payload,
      receivedAt: new Date().toISOString(),
      signature256,
    };

    // region Enqueue
    try {
      const addedJob = await this.queue.add('delivery', job, {
        attempts: MAX_JOB_ATTEMPTS,
        backoff: JOB_BACKOFF,
        jobId: deliveryId,
        removeOnComplete: true,
        removeOnFail: false,
      });

      this.logger.log(
        `[Delivery ${deliveryId}] Enqueued webhook job with ID ${addedJob.id}`,
      );

      this.logger.debug(
        `[Delivery ${deliveryId}] [Job ${addedJob.id}] Maximum ${MAX_JOB_ATTEMPTS} attempts with ${JOB_BACKOFF.type} backoff at ${JOB_BACKOFF.delay}ms intervals`,
      );
    } catch (error) {
      this.logger.error(
        `[Delivery ${deliveryId}] Failed to enqueue job: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }

    return { ok: true };
  }
}
