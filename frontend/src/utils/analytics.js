/** Only anonymous public marketplace pageviews are collected. */
export function sanitizeAnalyticsEvent(event, expectedOrigin) {
  if (event?.type !== 'pageview') return null;

  try {
    const url = new URL(event.url);
    if (url.origin !== expectedOrigin || !['https:', 'http:'].includes(url.protocol)
      || url.username || url.password) {
      return null;
    }

    // Do not report search terms, query values, fragments or individual project IDs.
    const pathname = url.pathname.replace(/\/$/, '') || '/';
    if (pathname === '/' || pathname === '/gigs') {
      url.pathname = pathname;
    } else if (/^\/gigs\/[a-f0-9]{24}$/i.test(pathname)) {
      url.pathname = '/gigs/detail';
    } else {
      // Private workspaces, auth/profile pages, forms and unknown URLs are not tracked.
      return null;
    }
    url.search = '';
    url.hash = '';
    return { type: 'pageview', url: url.toString() };
  } catch {
    return null;
  }
}
