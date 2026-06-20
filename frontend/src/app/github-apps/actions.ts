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

export async function createApp(
  input: BackendDto['CreateGithubAppDto'],
): Promise<ActionResult> {
  const { error } = await backendClient.POST('/github-apps', { body: input });
  if (error)
    return { error: message(error, 'Failed to create app'), ok: false };
  revalidatePath('/github-apps');
  return { ok: true };
}

export async function updateApp(
  id: string,
  input: BackendDto['UpdateGithubAppDto'],
): Promise<ActionResult> {
  const { error } = await backendClient.PATCH('/github-apps/{id}', {
    body: input,
    params: { path: { id } },
  });
  if (error)
    return { error: message(error, 'Failed to update app'), ok: false };
  revalidatePath('/github-apps');
  return { ok: true };
}

export async function validateApp(id: string): Promise<ActionResult> {
  const { error } = await backendClient.POST('/github-apps/{id}/validate', {
    params: { path: { id } },
  });
  if (error) return { error: message(error, 'Validation failed'), ok: false };
  revalidatePath('/github-apps');
  return { ok: true };
}

export async function deleteApp(id: string): Promise<ActionResult> {
  const { error } = await backendClient.DELETE('/github-apps/{id}', {
    params: { path: { id } },
  });
  if (error)
    return { error: message(error, 'Failed to delete app'), ok: false };
  revalidatePath('/github-apps');
  return { ok: true };
}
