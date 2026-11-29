/**
 * Alvos dos testes de ponta a ponta.
 * - `v51`: a v51 original, servida da tag `v51-original` (porta 4174).
 * - `app`: o build novo (`vite preview`, porta 4173).
 * O quadro de referência compara sempre a v51 com o código novo (`REF_NEW_URL`).
 */
export type Target = 'v51' | 'app';
export const TARGET: Target = (process.env.E2E_TARGET as Target) || 'app';
export const URLS: Record<Target, string> = { v51: 'http://localhost:4174/', app: 'http://localhost:4173/' };
export const APP_URL = URLS[TARGET];
export const REF_V51_URL = URLS.v51;
export const REF_NEW_URL = TARGET === 'v51' ? URLS.v51 : 'http://localhost:5173/tests/e2e/reference/harness.html';
