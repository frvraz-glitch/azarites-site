// The member app is private. Every request under /app/ (the page, its scripts, its data files) passes this check
// on the server before any file is sent. Visitors who aren't signed-in members get a redirect and nothing else.
import { currentUser } from '../../lib/session.js';
import { hasAccess } from '../../lib/db.js';

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const user = await currentUser(env, request);
  if (!user) return Response.redirect(`${url.origin}/signin/?next=${encodeURIComponent(url.pathname)}`, 302);
  if (!(await hasAccess(env, user, 'app'))) return Response.redirect(`${url.origin}/join/?need=app`, 302);
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'private, no-store');
  out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return out;
}
