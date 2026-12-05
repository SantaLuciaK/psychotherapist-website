const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const email = '<a href="mailto:hello@kuryazova.de">hello@kuryazova.de</a>';
const hostLink='<a href="https://vercel.com/legal/privacy-notice">Vercel</a>';
const fontsLink='<a href="https://developers.google.com/fonts/faq/privacy">Google Fonts</a>';
const iconsLink='<a href="https://www.cloudflare.com/privacypolicy/">Cloudflare/cdnjs</a>';
const authority='<a href="https://www.lda.bayern.de/">Bayerisches Landesamt für Datenschutzaufsicht</a>';
const russian={
  home:'/', back:'Русская версия', notice:'Сведения о владельце сайта', privacy:'Обработка персональных данных',
  preview:'Предпросмотр. Адрес здесь не показан.',
  intro:'Сведения по § 5 DDG',
  address:'Этот адрес предназначен для официальной корреспонденции. Это не адрес приёма.',
  identity:'Кто отвечает за обработку данных', hosting:'Посещение сайта', contact:'Запись и переписка', rights:'Твои права',
  hostingCopy:'Сайт размещён у '+hostLink+'. При открытии страницы хостинг получает технические данные запроса, в том числе IP-адрес, чтобы отдать страницу и обеспечить работу и безопасность сайта. На русской странице браузер также загружает шрифты из '+fontsLink+' и иконки через '+iconsLink+'; этим сервисам передаются технические данные подключения. Цель обработки — показ и безопасная работа сайта (ст. 6(1)(f) GDPR).',
  contactCopy:'Для заявки через сайт нужен email; имя указывать необязательно. Я использую эти данные, чтобы подтвердить получение заявки и согласовать консультацию. Если ты пишешь в Telegram или по email, я также обрабатываю данные из сообщения, необходимые для ответа (ст. 6(1)(b) GDPR для запросов о консультации; для других обращений — ст. 6(1)(f) GDPR). Для отправки письма с подтверждением и уведомления о новой заявке используется <a href="https://resend.com/legal/dpa">Resend</a>, для получения и переписки по почте — Google Workspace. В Telegram обработка также регулируется <a href="https://telegram.org/privacy">правилами Telegram</a>. Не отправляй в первой заявке сведения о здоровье. Если заявка не перешла в консультацию, я удаляю её через три месяца после последнего контакта, если нет обязанности или законного основания хранить её дольше.',
  rightsCopy:'В предусмотренных GDPR случаях ты можешь запросить доступ к данным, исправление, удаление, ограничение обработки и перенос данных, а также возразить против обработки на основании законного интереса. Подать жалобу можно, например, в '+authority+'.'
};
const german={
  home:'/de/', back:'Deutsche Seite', notice:'Impressum', privacy:'Datenschutzerklärung',
  preview:'Vorschau. Die Anschrift wird hier nicht angezeigt.',
  intro:'Angaben gemäß § 5 DDG',
  address:'Diese Anschrift dient der Zustellung. Sie ist nicht der Ort für Beratungstermine.',
  identity:'Verantwortliche', hosting:'Bereitstellung der Website', contact:'Terminanfragen und Kontakt', rights:'Ihre Rechte',
  hostingCopy:'Die Website wird bei '+hostLink+' gehostet. Beim Aufruf erhält der Hosting-Anbieter technische Zugriffsdaten, darunter die IP-Adresse, um die Seite auszuliefern und den Betrieb zu sichern. Die russische Seite lädt zudem Schriftarten über '+fontsLink+' und Symbole über '+iconsLink+'; dabei werden technische Verbindungsdaten an diese Anbieter übermittelt. Zweck ist die Darstellung und der sichere Betrieb der Website (Art. 6 Abs. 1 lit. f DSGVO).',
  contactCopy:'Für eine Terminanfrage über das Formular benötigen Sie eine E-Mail-Adresse. Den Namen können Sie freiwillig angeben. Ich verwende die Angaben für die Eingangsbestätigung und die Terminabstimmung. Wenn Sie mir über Telegram oder per E-Mail schreiben, verarbeite ich auch die zur Beantwortung erforderlichen Angaben aus Ihrer Nachricht (Art. 6 Abs. 1 lit. b DSGVO für vorvertragliche Anfragen, sonst Art. 6 Abs. 1 lit. f DSGVO). Der Versand der Eingangsbestätigung und der Benachrichtigung über eine neue Anfrage erfolgt über <a href="https://resend.com/legal/dpa">Resend</a>; für Empfang und Korrespondenz nutze ich Google Workspace. Für die Verarbeitung durch Telegram gelten zudem die <a href="https://telegram.org/privacy">Datenschutzhinweise von Telegram</a>. Bitte teilen Sie in einer ersten Anfrage keine Gesundheitsdaten mit. Kommt keine Beratung zustande, lösche ich die Anfrage drei Monate nach dem letzten Kontakt, sofern keine Pflicht oder ein rechtlicher Grund zur längeren Aufbewahrung besteht.',
  rightsCopy:'Nach Maßgabe der DSGVO können Sie Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit verlangen und der Verarbeitung auf Grundlage berechtigter Interessen widersprechen. Eine Beschwerde ist beispielsweise beim '+authority+' möglich.'
};
module.exports = (req,res) => {
  if(req.method!=='GET' && req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).end();}
  const doc=req.query.doc, lang=req.query.lang==='ru'?'ru':'de';
  if(doc!=='impressum' && doc!=='datenschutz')return res.status(404).end();
  const c=lang==='ru'?russian:german, production=process.env.VERCEL_ENV==='production';
  const address=production?String(process.env.LEGAL_POSTAL_ADDRESS||'').trim():'';
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  if(production&&!address)return res.status(503).send('Legal contact has not yet been configured.');
  const contact='<p>Ludmila Kuryazova<br>'+(address?escape(address).replace(/\r?\n/g,'<br>'):escape(c.preview))+'<br>'+email+'</p>';
  const imprint=doc==='impressum';
  const title=imprint?c.notice:c.privacy;
  const content=imprint?'<h2>'+c.intro+'</h2>'+contact+'<p>'+c.address+'</p>'
    :'<h2>'+c.identity+'</h2>'+contact+'<h2>'+c.hosting+'</h2><p>'+c.hostingCopy+'</p><h2>'+c.contact+'</h2><p>'+c.contactCopy+'</p><h2>'+c.rights+'</h2><p>'+c.rightsCopy+'</p>';
  return res.status(200).send('<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+'</title><style>body{margin:2rem auto;padding:0 1.25rem;max-width:48rem;background:#fffaf6;color:#302832;font:1rem/1.65 system-ui,sans-serif}a{color:#51335d}h1,h2{line-height:1.2}</style></head><body><main><p><a href="'+c.home+'">'+c.back+'</a></p><h1>'+title+'</h1>'+content+'</main></body></html>');
};
