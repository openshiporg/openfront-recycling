import { revalidatePath } from 'next/cache';
import { platformRequest, trimmed } from './platformRequest';

export type ActResult = { ok: true; data?: unknown } | { ok: false; error: string; refused?: boolean };
export type Fields = Record<string, string | undefined>;

/** Run one staff command, then refresh the screens that show its result. */
export async function act(query: string, variables: Record<string, unknown>, paths: string[]): Promise<ActResult> {
  const r = await platformRequest<unknown>(query, variables);
  if (!r.ok) return r;
  paths.forEach((p) => revalidatePath(p));
  return { ok: true, data: r.data };
}

/** A field the form got wrong: nothing was sent. */
export const bad = (error: string): ActResult => ({ ok: false, error, refused: true });
export const text = (v: unknown, max = 500) => trimmed(v, max) || undefined;
export const need = (v: unknown, max = 200) => trimmed(v, max);
export const flag = (v: unknown) => v === 'true';

/** Whole cents from typed dollars; null when it is not an amount. Zero is allowed. */
export function dollars(v: unknown): number | null {
  const t = String(v ?? '').replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(t)) return null;
  const [d, c = ''] = t.split('.');
  return Number(d) * 100 + Number((c + '00').slice(0, 2));
}

/** A plain decimal weight or price as text, or undefined. */
export function decimal(v: unknown): string | undefined {
  const t = String(v ?? '').replace(/[$,\s]/g, '');
  return /^-?\d+(\.\d+)?$/.test(t) ? t : undefined;
}

/** The lines typed in a `rows` field. */
export function rows(v: unknown): Array<Record<string, string>> {
  try {
    const list = JSON.parse(String(v || '[]'));
    return Array.isArray(list) ? list.slice(0, 50).map((r) => Object.fromEntries(Object.entries(r || {}).map(([k, x]) => [k, trimmed(x, 200)]))) : [];
  } catch { return []; }
}
