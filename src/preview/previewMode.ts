/** Local UI demo is the default for Vite development only.
 * Production builds can never bypass authentication.
 * Add ?login (or ?live) to test the real auth/API flow locally.
 */
export function isPreviewMode(): boolean {
  if (!import.meta.env.DEV) return false;
  const params = new URLSearchParams(window.location.search);
  return !params.has('login') && !params.has('live');
}
