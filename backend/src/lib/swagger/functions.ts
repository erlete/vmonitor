import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Logger } from '@nestjs/common';
import type { NestApplication } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { SwaggerUiOptions } from '@nestjs/swagger/dist/interfaces/swagger-ui-options.interface';
import type { SwaggerLibOptions } from './interfaces';

// import { setup as authPluginSetup } from './plugins/auth.plugin';

const logger = new Logger('SwaggerLib');

/**
 * Set up Swagger documentation for an application.
 *
 * @param {NestApplication | NestFastifyApplication} app The app to set up documentation for.
 * @param {SwaggerLibOptions?} options Short-hand for common options.
 * @returns {Promise<void>}
 */
export async function setup(
  app: NestApplication | NestFastifyApplication,
  options?: SwaggerLibOptions,
): Promise<void> {
  // Document build and options:
  const docBuilder = new DocumentBuilder()
    .setTitle(options?.title ?? 'Swagger Docs')
    .setDescription(options?.description ?? 'Swagger Docs')
    .addBearerAuth({
      bearerFormat: 'Bearer',
      in: 'Header',
      name: 'Authorization',
      scheme: 'Bearer',
      type: 'http',
    });
  const docConfig = docBuilder.build();
  const uiOptions: SwaggerUiOptions = {
    operationsSorter: 'alpha',
    tagsSorter: 'alpha',
  };

  // Plugins application:
  // if (options?.plugins?.authPlugin) authPluginSetup(app, docBuilder, uiOptions);

  // CSS styles application:
  const cssPath = resolve('src/lib/swagger/css/swagger-dark.css');
  let customCss: string | undefined = undefined;
  if (existsSync(cssPath)) {
    customCss = readFileSync(cssPath, 'utf8');
  } else {
    logger.warn(
      `The provided CSS path for Swagger UI was not found at "${cssPath}"`,
    );
  }

  // Document build:
  const document = SwaggerModule.createDocument(app, docConfig, {
    deepScanRoutes: true,
  });

  // Sanitize and safeguard endpoint:
  let endpoint = options?.endpoint ?? 'docs';
  endpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;

  SwaggerModule.setup(endpoint, app, document, {
    ...(customCss ? { customCss: customCss } : {}),
    swaggerOptions: uiOptions,
  });
}
