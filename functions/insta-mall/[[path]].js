// kawaiimallcity.com/insta-mall/… serves the same game page; the page sees the /insta-mall path
// and opens INSTA MALL (the Malayalam @kutty_kawaii mall) with the stores in /insta-mall-data/.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.pathname === '/insta-mall') return Response.redirect(url.origin + '/insta-mall/' + url.search + url.hash, 301);
  const res = await env.ASSETS.fetch(new Request(url.origin + '/', request));
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'no-cache');
  return out;
}
