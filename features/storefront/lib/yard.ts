// null means no choice. Empty and repeated parameters are explicit invalid choices.
export function yardParam(value: string | string[] | undefined) {
  return value === undefined ? null : Array.isArray(value) ? '' : value;
}

// During sign-in and prerequisite steps the yard lives inside the local return path.
export function navigationYard(search: Pick<URLSearchParams, 'getAll' | 'get'>) {
  const values = search.getAll('yard');
  const next = search.get('next');
  if (!values.length && (next?.startsWith('/sell/check-in?') || next?.startsWith('/?') || next?.startsWith('/account?'))) {
    values.push(...new URLSearchParams(next.slice(next.indexOf('?') + 1)).getAll('yard'));
  }
  return yardParam(values.length > 1 ? values : values[0]);
}

export function yardQuery(slug: string | null | undefined) {
  return slug == null ? '' : '?yard=' + encodeURIComponent(slug);
}

// Setup entered from account navigation returns to that same account context.
// A direct prerequisite already has a check-in return path; keep it intact.
export function setupReturn(sp: Record<string, string | string[] | undefined>) {
  const next = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const yard = yardParam(sp.yard);
  if (yard === null) return next || null;
  const target = next?.split('?')[0] === '/sell/check-in' ? '/sell/check-in' : '/account';
  return target + yardQuery(yard);
}

export function selectPublic<T extends { slug: string; acceptsPublic: boolean | null }>(yards: T[], slug?: string | null) {
  return yards.find((y) => y.acceptsPublic === true && !!y.slug && (slug == null || slug === y.slug));
}
