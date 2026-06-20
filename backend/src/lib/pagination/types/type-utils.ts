/**
 * @fileoverview Type-safe key extraction utilities for pagination schemas.
 */

/**
 * Extract all keys from a DTO/entity class constructor.
 * Works with both class instances and constructor types.
 */
export type DtoKeys<T> = T extends new () => infer R
  ? keyof R
  : T extends object
    ? keyof T
    : never;

/**
 * Extract string keys only (filters out symbols, numbers).
 */
export type StringKeys<T> = Extract<DtoKeys<T>, string>;
