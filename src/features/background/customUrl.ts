export type CustomUrlResult = { ok: true; url: string } | { ok: false; error: string };

export const CUSTOM_URL_ERRORS = {
  empty: 'Paste an image URL first.',
  invalid: 'That doesn’t look like a valid URL.',
  https: 'Only https:// image URLs are supported.',
} as const;

/** Validates a user-supplied background URL: must parse and use https (TECH_ARCHITECTURE §4.4). */
export function validateCustomUrl(input: string): CustomUrlResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: CUSTOM_URL_ERRORS.empty };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: CUSTOM_URL_ERRORS.invalid };
  }
  if (parsed.protocol !== 'https:') return { ok: false, error: CUSTOM_URL_ERRORS.https };
  return { ok: true, url: parsed.href };
}
