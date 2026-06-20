import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import openapiTS, { astToString } from 'openapi-typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKEND_URL = process.env.BACKEND_URL || 'http://backend:3000';
const OUTPUT_PATH = path.resolve(__dirname, '../src/lib/backend/openapi.d.ts');

/**
 * Generates TypeScript types from the backend OpenAPI specification.
 */
export async function generateTypes() {
  try {
    const url = `${BACKEND_URL}/docs-json`;
    console.log(`Fetching OpenAPI spec from ${url}...`);

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(
        `Failed to fetch OpenAPI spec: ${res.status} ${res.statusText}`,
      );
    }

    const spec = await res.json();

    // openapi-typescript 7.x returns a TypeScript AST (ts.Node[])
    const ast = await openapiTS(spec, {
      // alphabetize: true,
      // exportType: true,
    });

    const content = astToString(ast);

    await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
    await fs.writeFile(OUTPUT_PATH, content, 'utf8');

    console.log(`✓ Types generated successfully at ${OUTPUT_PATH}`);
  } catch (error) {
    console.error('Failed to generate types:', error?.message ?? error);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  generateTypes();
}
