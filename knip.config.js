/**
 * @file knip.config.js
 * @description Knip configuration for this NestJS + Next.js npm-workspaces monorepo.
 * @see {@link https://knip.dev/reference/configuration}
 */

/** @type {import("knip").KnipConfig} */
const config = {
  treatConfigHintsAsErrors: true,

  ignore: ['**/dist/**', '**/coverage/**', '**/*.d.ts', '**/i18n/generated/**'],

  // Used dynamically / by tooling, so not detectable by static analysis.
  ignoreDependencies: [
    '@nestjs/schematics',
    'ts-loader',
    'tsconfig-paths',
    'source-map-support',
    // Optional peer of @swc/cli, loaded at runtime to power `nest start --watch`.
    'chokidar',
    // Loaded by name at runtime via the Fastify/pino transport target string.
    'pino-pretty',
    // Used by the frontend type-gen script (frontend/scripts), outside project globs.
    'openapi-typescript',
    // Consumed only via a `declare module '@react-types/shared'` augmentation.
    '@react-types/shared',
  ],

  ignoreExportsUsedInFile: {
    interface: true,
    type: true,
  },

  workspaces: {
    // Root: build/dev tooling scripts only.
    '.': {
      entry: 'scripts/**/*.{js,mjs,cjs,ts,mts}',
      project: 'scripts/**/*.{js,mjs,cjs,ts,mts}',
    },
    // Backend: app entrypoint + the TypeORM CLI data source and migrations,
    // which are loaded dynamically (glob / CLI), not imported. The pagination
    // library exposes a public barrel API (consumed lib, more surface than any
    // single caller uses), so its index is an entry.
    backend: {
      entry: [
        'src/main.ts',
        'src/db/data-source.ts',
        'src/db/migrations/*.ts',
        'src/lib/pagination/index.ts',
      ],
      project: 'src/**/*.ts',
    },
    // Frontend: the Next.js plugin auto-detects app-router entries. Project glob
    // must include .tsx or React components (which import the .ts helpers/actions)
    // are never scanned, yielding false "unused export" reports.
    frontend: {
      project: 'src/**/*.{ts,tsx}',
    },
  },

  prettier: {
    config: ['prettier.config.mjs'],
  },
};

export default config;
