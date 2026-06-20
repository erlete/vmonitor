'use server';

import { backendClient } from '@/lib/backend/client';
import type { BackendDto } from '@/types/backend';
import { revalidatePath } from 'next/cache';

type ActionResult = { error?: string; ok: boolean };

function message(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const m = (error as { message?: unknown }).message;
    if (typeof m === 'string') return m;
    if (Array.isArray(m)) return m.join('; ');
  }
  return fallback;
}

export async function createSuppression(
  input: BackendDto['CreateSuppressionDto'],
): Promise<ActionResult> {
  const { error } = await backendClient.POST('/suppressions', { body: input });
  if (error)
    return { error: message(error, 'Failed to create suppression'), ok: false };
  revalidatePath('/suppressions');
  return { ok: true };
}

export async function revokeSuppression(id: string): Promise<ActionResult> {
  const { error } = await backendClient.DELETE('/suppressions/{id}', {
    params: { path: { id } },
  });
  if (error)
    return { error: message(error, 'Failed to revoke suppression'), ok: false };
  revalidatePath('/suppressions');
  return { ok: true };
}
