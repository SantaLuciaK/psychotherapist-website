const formats = new Set(['flexible', 'online', 'in-person']);
const languages = new Set(['ru', 'de']);
const clean = value => typeof value === 'string' ? value.trim() : '';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({success: false});
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
    return res.status(415).json({success: false});
  }
  const suppliedOrigin = req.headers.origin;
  const host = req.headers.host;
  if (suppliedOrigin && !['https://' + host, 'http://' + host].includes(suppliedOrigin)) {
    return res.status(403).json({success: false});
  }
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return res.status(400).json({success: false}); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({success: false});
  if (clean(body.website)) return res.status(200).json({success: true});
  const name = clean(body.name);
  const email = clean(body.email);
  const format = clean(body.format);
  const language = clean(body.language);
  const safeLine = value => !/[\x00-\x1f\x7f]/.test(value);
  if (name.length < 2 || name.length > 120 || !safeLine(name)
    || email.length > 254 || !safeLine(email) || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)
    || !formats.has(format) || !languages.has(language)) {
    return res.status(400).json({success: false});
  }
  // Preview and local verification never send mail or log visitor information.
  if (process.env.VERCEL_ENV !== 'production') {
    return res.status(200).json({success: true, preview: true});
  }
  const { RESEND_API_KEY, CONTACT_EMAIL, FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !CONTACT_EMAIL || !FROM_EMAIL) {
    return res.status(503).json({success: false});
  }
  try {
    const reply = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json'},
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: FROM_EMAIL, to: [CONTACT_EMAIL], reply_to: email,
        subject: 'Neue Anfrage · Einzelberatung',
        text: ['Name: ' + name, 'E-Mail: ' + email, 'Sprache: ' + language, 'Format: ' + format].join('\n')
      })
    });
    if (reply.ok) return res.status(200).json({success: true});
    console.error('Appointment email provider status:', reply.status);
  } catch {
    console.error('Appointment email provider unavailable');
  }
  return res.status(502).json({success: false});
};
