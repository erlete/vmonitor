/**
 * Custom Swagger plugin options.
 */
export interface SwaggerLibPluginOptions {
  authPlugin: boolean;
  collapsePlugin: boolean;
}

/**
 * Custom Swagger short-hand options.
 */
export interface SwaggerLibOptions {
  title?: string;
  description?: string;
  endpoint?: string;
  plugins: SwaggerLibPluginOptions;
}
