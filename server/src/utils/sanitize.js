/**
 * Input Sanitization & Safe Path Utilities
 * Complements React JSX default escaping and Zod schema validation by stripping
 * dangerous HTML markup and control/null characters from free-text clinical notes.
 */

/**
 * PostgreSQL-compatible UUID regex (accepts 8-4-4-4-12 hex format including RFC-4122 and deterministic seed UUIDs)
 */
export const PG_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Strip HTML/XML tags and null bytes from free-text plain strings.
 * Preserves medical symbols such as '+', '-', '/', '&', and spaces.
 *
 * @param {string} value
 * @returns {string}
 */
export function sanitizePlainText(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\0/g, '')
    .replace(/<[^>]*>?/g, '')
    .trim();
}
