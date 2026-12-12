// Error reports to Sentry, only when the server gives a DSN (/api/client-config). The Sentry
// code is downloaded only then, so the app stays as light as before without it.
// Nothing personal is sent: no username, no IP address, no text the learner said or typed.

export function startErrorReports() {
  fetch('/api/client-config')
    .then((r) => (r.ok ? r.json() : null))
    .then(async (config) => {
      if (!config?.sentry_dsn) return;
      const Sentry = await import('@sentry/browser');
      Sentry.init({
        dsn: config.sentry_dsn,
        environment: config.environment,
        sendDefaultPii: false,
        tracesSampleRate: 0,
        // Console lines may quote the server's error text; keep reports to the error itself.
        beforeBreadcrumb: (crumb) => (crumb.category === 'console' ? null : crumb),
      });
    })
    .catch(() => {}); // no reports is fine; never let this break the app
}
