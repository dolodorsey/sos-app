// Keep the mobile install action in the actual login form, not above it.
export const AUTH_INSTALL_FORM_SELECTOR = 'form.sos2-auth-panel,form.shc-auth-card';
export const isAuthEntryRoute = path =>
  ['/app', '/hero'].includes(String(path || '').toLowerCase().replace(/\/index\.html$/, '').replace(/\/+$/, ''));
export function installButtonPlacement({path, mobile, hasAuthForm, sessionPresent}) {
  if (!mobile || !isAuthEntryRoute(path)) return 'floating';
  if (hasAuthForm) return 'inline';
  return sessionPresent ? 'floating' : 'pending';
}
