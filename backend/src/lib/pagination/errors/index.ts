/**
 * Errores tipados para fallos de paginación.
 *
 * El objetivo es diferenciar con claridad:
 * - errores de formato (sort/cursor),
 * - errores de seguridad (firma HMAC),
 * - errores de coherencia (cursor usado con otros filtros/sorts).
 */

class PaginationError extends Error {
  /** @param {string} message - Mensaje del error. */
  constructor(message: string) {
    super(message);
    this.name = 'PaginationError';
  }
}

export class InvalidSortError extends PaginationError {
  /** @param {string} value - Valor de sort inválido. */
  constructor(value: string) {
    super(`Sort inválido: ${value}`);
    this.name = 'InvalidSortError';
  }
}

export class InvalidCursorError extends PaginationError {
  /** @param {string} message - Detalle del cursor inválido. */
  constructor(message: string) {
    super(`Cursor inválido: ${message}`);
    this.name = 'InvalidCursorError';
  }
}
