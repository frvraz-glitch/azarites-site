// The admin is for the owner only, checked on the server before the page is sent.
import { currentUser } from '../../lib/session.js';

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const user = await currentUser(env, request);
  if (!user) return Response.redirect(`${url.origin}/signin/?next=/admin/`, 302);
  if (user.role !== 'owner') return new Response('Not found', { status: 404 });
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'private, no-store');
  out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return out;
}
