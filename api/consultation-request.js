const {createHmac} = require('node:crypto');
const inbox = 'hello@kuryazova.de';
const get = v => typeof v === 'string' ? v.trim() : '';

const offers = {
  standard: {ru:'Индивидуальная консультация: 50 минут, 80 €', de:'Einzelberatung: 50 Minuten, 80 €'},
  intro: {ru:'Первая короткая встреча: 30 минут, 40 €', de:'Kennenlerngespräch: 30 Minuten, 40 €'}
};

const messages = {
  ru: {
    subject:'Заявка на консультацию получена',
    greeting: name => name ? 'Здравствуйте, ' + name + '!' : 'Здравствуйте!',
    body:'Я получила вашу заявку на индивидуальную консультацию. Напишу вам по этому адресу, чтобы согласовать время встречи. Пока время не забронировано.',
    introBody:'Я получила вашу заявку на первую короткую встречу (30 минут, 40 €). Напишу вам по этому адресу, чтобы согласовать время встречи. Пока время не забронировано.',
    closing:'До связи,\nЛюся Курьязова'
  },
  de: {
    subject:'Ihre Anfrage zur Einzelberatung ist eingegangen',
    greeting: name => name ? 'Guten Tag, ' + name + '!' : 'Guten Tag!',
    body:'Ich habe Ihre Anfrage zur Einzelberatung erhalten. Ich melde mich per E-Mail, um einen Termin mit Ihnen zu vereinbaren. Ein Termin ist noch nicht gebucht.',
    introBody:'Ich habe Ihre Anfrage für ein Kennenlerngespräch (30 Minuten, 40 €) erhalten. Ich melde mich per E-Mail, um einen Termin mit Ihnen zu vereinbaren. Ein Termin ist noch nicht gebucht.',
    closing:'Freundliche Grüße\nLudmila Kuryazova'
  }
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({success:false});
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return res.status(415).json({success:false});
  const host = req.headers.host;
  const origin = req.headers.origin;
  const isProd = process.env.VERCEL_ENV === 'production';
  if ((isProd && !['https://www.kuryazova.de','https://kuryazova.de'].includes(origin)) ||
      (origin && !['https://'+host,'http://'+host].includes(origin)) ||
      (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')) {
    return res.status(403).json({success:false});
  }
  if (Number(req.headers['content-length'] || 0)>2048) return res.status(413).json({success:false});
  let body=req.body;
  if (typeof body==='string') {
    if (body.length>2048) return res.status(413).json({success:false});
    try { body=JSON.parse(body); } catch { return res.status(400).json({success:false}); }
  }
  if (!body || typeof body!=='object' || Array.isArray(body)) return res.status(400).json({success:false});
  if (get(body.website)) return res.status(200).json({success:true,preview:!isProd});
  const email=get(body.email).toLowerCase();
  const name=get(body.name);
  const language=get(body.language)||'ru';
  const format=body.format ?? 'standard';
  const safeLine=s=>!/[\x00-\x1f\x7f]/.test(s);
  if (typeof format!=='string' || !Object.hasOwn(offers,format) || !Object.hasOwn(messages,language) || (body.name!=null && typeof body.name!=='string') || name.length>120 || !safeLine(name)
      || email.length>254 || !safeLine(email) || !/^[^\s@<>(),;:"\\]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(email)) {
    return res.status(400).json({success:false});
  }
  if (!isProd) return res.status(200).json({success:true,preview:true});
  const {RESEND_API_KEY,FROM_EMAIL}=process.env;
  if (!RESEND_API_KEY || !FROM_EMAIL) return res.status(503).json({success:false});

  const m=messages[language];
  const payload=[
    {from:FROM_EMAIL,to:[inbox],reply_to:email,subject:'Новая заявка на консультацию / Neue Beratungsanfrage',
     text:['Имя / Name: '+(name||'—'),'Email: '+email,'Язык / Sprache: '+language,'Формат / Format: '+offers[format][language]].join('\n')},
    {from:FROM_EMAIL,to:[email],reply_to:inbox,subject:m.subject,text:[m.greeting(name),format==='intro'?m.introBody:m.body,m.closing].join('\n\n')}
  ];
  const bucket=new Date().toISOString().slice(0,10);
  const key='consultation-'+createHmac('sha256',RESEND_API_KEY).update(bucket+'\n'+email+(format==='intro'?'\nintro':'')).digest('hex');
  try {
    const reply=await fetch('https://api.resend.com/emails/batch',{
      method:'POST',
      headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},
      signal:AbortSignal.timeout(8000),body:JSON.stringify(payload)
    });
    if(reply.ok) return res.status(200).json({success:true});
    if(reply.status===409){
      const error=await reply.json().catch(()=>({}));
      if(error.name==='invalid_idempotent_request')return res.status(200).json({success:true});
    }
    console.error('Appointment email provider status:',reply.status);
  } catch {
    console.error('Appointment email provider unavailable');
  }
  return res.status(502).json({success:false});
};
