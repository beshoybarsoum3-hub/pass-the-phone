// Keeps people signed in. Safari deletes a page's own storage after about a week without a visit, but keeps cookies
// that a server sets. The page hands its session over, gets it back when its storage is gone, and nothing is stored here.
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const end = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
  const h = req.headers;
  let from = ''; try { from = new URL(h.origin).host; } catch (e) {}
  if (req.method !== 'POST' || (from !== h.host && h['sec-fetch-site'] !== 'same-origin') || !/^application\/json/.test(h['content-type'] || '')) return end(403, { error: 'no' });
  let b = {}; try { b = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {}; } catch (e) {}
  const cookie = (v, age) => res.setHeader('Set-Cookie', `ptp_s=${v}; Path=/api/session; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`);
  if (b.op === 'get') {
    const m = /(?:^|; )ptp_s=([^;]+)/.exec(h.cookie || '');
    let s = null; try { s = m && JSON.parse(Buffer.from(m[1], 'base64url').toString()); } catch (e) {}
    return end(200, { s });
  }
  if (b.op === 'del') { cookie('', 0); return end(200, {}); }
  const s = b.s;
  if (b.op !== 'set' || !s || !['uid', 'email', 'rt', 'k'].every(k => typeof s[k] === 'string')) return end(400, { error: 'bad' });
  const v = Buffer.from(JSON.stringify({ uid: s.uid, email: s.email, rt: s.rt, k: s.k, last4: s.last4 })).toString('base64url');
  if (v.length > 3800) return end(400, { error: 'big' });
  cookie(v, 34560000); // 400 days, the longest browsers allow; renewed on visits
  end(200, {});
};
