// Serverless function to handle group registration submissions using Resend
// API Endpoint: POST /api/group-application

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function stripHtml(text) {
  if (!text) return '';
  return String(text).replace(/<[^>]*>/g, '');
}

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    const { group, name, email, contact, message, consent, website } = req.body;

    // 1. Honeypot Spam Protection
    // If the hidden website field is filled, silently discard the message and return success to mislead the bot.
    if (website && website.trim() !== '') {
      console.log(`[SPAM BLOCKED] Honeypot field filled: "${website}"`);
      return res.status(200).json({ success: true });
    }

    // 2. Server-side Validation
    if (!group || typeof group !== 'string' || group.trim() === '' || group.length > 200) {
      return res.status(400).json({ success: false, message: 'Проверьте заполнение обязательных полей.' });
    }

    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.length > 150) {
      return res.status(400).json({ success: false, message: 'Проверьте заполнение обязательных полей.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || typeof email !== 'string' || !emailRegex.test(email.trim()) || email.length > 150) {
      return res.status(400).json({ success: false, message: 'Проверьте заполнение обязательных полей.' });
    }

    if (!consent) {
      return res.status(400).json({ success: false, message: 'Проверьте заполнение обязательных полей.' });
    }

    // Max length bounds for optional inputs
    const cleanContact = contact && typeof contact === 'string' ? contact.trim().substring(0, 150) : '';
    const cleanMessage = message && typeof message === 'string' ? message.trim().substring(0, 3000) : '';

    // 3. Email Formatting & Escaping user-entered fields
    const dateStr = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Berlin' });
    
    // HTML version (safely escaped)
    const escapedGroup = escapeHtml(group);
    const escapedName = escapeHtml(name);
    const escapedEmail = escapeHtml(email);
    const escapedContact = escapeHtml(cleanContact);
    const escapedMessage = escapeHtml(cleanMessage).replace(/\n/g, '<br>');

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #eaeaea; border-radius: 8px; background-color: #ffffff;">
        <h2 style="color: #5c7262; font-size: 20px; font-weight: 600; border-bottom: 2px solid #5c7262; padding-bottom: 12px; margin-top: 0;">
          Новая заявка на участие в терапевтической группе
        </h2>
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; width: 160px; font-weight: bold; color: #666;">Дата и время:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #333;">${dateStr}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: bold; color: #666;">Группа:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: bold; color: #ba7e6b;">${escapedGroup}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: bold; color: #666;">Имя заявителя:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #333;">${escapedName}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: bold; color: #666;">E-mail:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #333;"><a href="mailto:${escapedEmail}" style="color: #5c7262;">${escapedEmail}</a></td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-weight: bold; color: #666;">Telegram / WhatsApp:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #f0f0f0; color: #333;">${escapedContact || '<em>Не указан</em>'}</td>
          </tr>
        </table>
        
        <h3 style="color: #333; font-size: 16px; margin-top: 25px; margin-bottom: 10px; font-weight: 600;">
          Сообщение перед первой встречей:
        </h3>
        <div style="background-color: #fcfbfa; padding: 15px; border-radius: 6px; border-left: 4px solid #ba7e6b; color: #4a4a4a; font-style: italic; white-space: pre-wrap; font-size: 14px;">
          ${escapedMessage || 'Сообщение отсутствует'}
        </div>
        
        <p style="margin-top: 30px; font-size: 12px; color: #a0a0a0; border-top: 1px solid #f0f0f0; padding-top: 15px; text-align: center; margin-bottom: 0;">
          Отправлено автоматически с сайта kuryazova.de
        </p>
      </div>
    `;

    // Plain text version (stripped of HTML elements)
    const textContent = `
Новая заявка на участие в терапевтической группе с сайта kuryazova.de

Дата и время: ${dateStr}
Группа: ${stripHtml(group)}

Данные заявителя:
- Имя: ${stripHtml(name)}
- E-mail: ${stripHtml(email)}
- Telegram/WhatsApp: ${stripHtml(cleanContact) || 'Не указан'}

Сообщение перед первой встречей:
${stripHtml(cleanMessage) || 'Сообщение отсутствует'}
    `;

    // 4. Send Email via Resend
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'hello@kuryazova.de';
    const FROM_EMAIL = process.env.FROM_EMAIL || 'Applications <applications@kuryazova.de>';

    const isProduction = process.env.NODE_ENV === 'production';

    // In production, check that all essential variables are present
    if (isProduction && (!RESEND_API_KEY || !process.env.CONTACT_EMAIL || !process.env.FROM_EMAIL)) {
      console.error('[CONFIGURATION ERROR] Missing essential environment variables in production:', {
        hasApiKey: !!RESEND_API_KEY,
        hasContactEmail: !!process.env.CONTACT_EMAIL,
        hasFromEmail: !!process.env.FROM_EMAIL
      });
      return res.status(500).json({ 
        success: false, 
        message: 'Не удалось отправить заявку. Попробуйте ещё раз позже.' 
      });
    }

    // Local development simulation fallback (only when NOT in production AND API Key is missing)
    if (!isProduction && !RESEND_API_KEY) {
      console.log('=== LOCAL DEVELOPMENT RESEND SIMULATION ===');
      console.log('To email:', CONTACT_EMAIL);
      console.log('From email:', FROM_EMAIL);
      console.log('Reply-To:', email);
      console.log('Subject:', `Новая заявка: ${group}`);
      console.log('Content (Plain):\n', textContent);
      console.log('===========================================');
      return res.status(200).json({ success: true, simulated: true });
    }

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [CONTACT_EMAIL],
        subject: `Новая заявка: ${group}`,
        reply_to: email,
        text: textContent,
        html: htmlContent
      })
    });

    if (resendResponse.ok) {
      return res.status(200).json({ success: true });
    } else {
      let errorData;
      try {
        errorData = await resendResponse.json();
      } catch (e) {
        errorData = { message: 'Could not parse error JSON' };
      }
      console.error(`[RESEND API ERROR] Status: ${resendResponse.status}`, errorData);
      return res.status(500).json({ 
        success: false, 
        message: 'Не удалось отправить заявку. Попробуйте ещё раз позже.' 
      });
    }
  } catch (error) {
    console.error('Vercel Function Server Error:', error);
    return res.status(500).json({ success: false, message: 'Не удалось отправить заявку. Попробуйте ещё раз позже.' });
  }
};
