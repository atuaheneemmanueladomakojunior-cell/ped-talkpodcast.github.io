const ALLOWED_HOSTS = new Set([
  'anchor.fm',
  'd3ctxlq1ktw2nl.cloudfront.net'
]);

function isAllowed(url) {
  return url.protocol === 'https:' && ALLOWED_HOSTS.has(url.hostname.toLowerCase());
}

module.exports = async function audioProxy(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end('Method not allowed');
  }

  let source;
  try {
    source = new URL(req.query?.src || new URL(req.url, 'https://pedtalk.invalid').searchParams.get('src') || '');
  } catch (_) {
    res.statusCode = 400;
    return res.end('A valid audio source is required');
  }
  if (!isAllowed(source)) {
    res.statusCode = 403;
    return res.end('Audio source is not permitted');
  }

  try {
    const headers = {};
    if (req.headers.range) headers.Range = req.headers.range;
    // Follow redirects by hand so every hop is checked against the allow-list before it is requested.
    let upstream;
    let target = source;
    for (let hop = 0; hop < 5; hop += 1) {
      upstream = await fetch(target, { method: req.method, headers, redirect: 'manual' });
      if (upstream.status < 300 || upstream.status >= 400) break;
      const location = upstream.headers.get('location');
      let next;
      try { next = new URL(location || '', target); } catch (_) { next = null; }
      if (!next || !isAllowed(next)) {
        res.statusCode = 502;
        return res.end('Audio host redirect was not permitted');
      }
      target = next;
      upstream = null;
    }
    if (!upstream) {
      res.statusCode = 502;
      return res.end('Too many redirects');
    }
    if (!upstream.ok && upstream.status !== 206 && upstream.status !== 416) {
      res.statusCode = upstream.status;
      return res.end('Audio source unavailable');
    }

    res.statusCode = upstream.status;
    for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag']) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'HEAD' || !upstream.body) return res.end();
    const { Readable } = require('node:stream');
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    if (!res.headersSent) {
      res.statusCode = 502;
      res.end('Unable to reach the audio source');
    } else {
      res.destroy(error);
    }
  }
};
