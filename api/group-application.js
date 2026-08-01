const nodemailer = require('nodemailer');

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { name, email, contact, group, message, agreement } = req.body;

    // Simple spam protection & validations
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: 'Имя обязательно и должно содержать не менее 2 символов' });
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email.trim())) {
      return res.status(400).json({ error: 'Пожалуйста, введите корректный адрес E-mail' });
    }

    if (!agreement) {
      return res.status(400).json({ error: 'Необходимо согласиться с политикой конфиденциальности' });
    }

    if (!group || group.trim() === '') {
      return res.status(400).json({ error: 'Название группы не указано' });
    }

    const emailTo = process.env.EMAIL_TO || 'lucia.kuryazova@gmail.com';
    const dateStr = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Berlin' });

    const mailOptions = {
      from: process.env.EMAIL_FROM || '"Сайт Люси Курьязовой" <noreply@kuryazova.de>',
      to: emailTo,
      subject: `Заявка в группу: ${group} — от ${name}`,
      text: `
Новая заявка на участие в терапевтической группе с сайта kuryazova.de

Дата подачи: ${dateStr}
Группа: ${group}

Контактные данные заявителя:
- Имя: ${name}
- E-mail: ${email}
- Telegram/WhatsApp: ${contact || 'Не указан'}

Сообщение заявителя перед встречей:
${message || 'Нет сообщения'}
      `,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <h2 style="color: #5c7262; border-bottom: 2px solid #5c7262; padding-bottom: 10px;">Новая заявка на группу</h2>
          <p><strong>Дата подачи:</strong> ${dateStr}</p>
          <p><strong>Выбранная группа:</strong> <span style="font-size: 1.1em; color: #ba7e6b; font-weight: bold;">${group}</span></p>
          
          <h3 style="margin-top: 20px; color: #333;">Данные заявителя:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee; width: 150px;"><strong>Имя:</strong></td>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>E-mail:</strong></td>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><a href="mailto:${email}">${email}</a></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Telegram/WhatsApp:</strong></td>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${contact || '<em>Не указан</em>'}</td>
            </tr>
          </table>

          <h3 style="margin-top: 25px; color: #333;">Сообщение перед первой встречей:</h3>
          <div style="background-color: #f9f8f6; padding: 15px; border-radius: 6px; border-left: 4px solid #ba7e6b; font-style: italic;">
            ${(message || 'Отсутствует').replace(/\n/g, '<br>')}
          </div>
          
          <p style="margin-top: 30px; font-size: 0.85em; color: #888; border-top: 1px solid #eee; padding-top: 10px; text-align: center;">
            Отправлено автоматически с сайта kuryazova.de
          </p>
        </div>
      `
    };

    // Check if SMTP credentials exist in environment variables
    const useSmtp = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

    if (useSmtp) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      await transporter.sendMail(mailOptions);
      return res.status(200).json({ success: true, message: 'Заявка отправлена успешно' });
    } else {
      // Local dev simulation
      console.log('--- VERCEL API EMAIL SIMULATION (SMTP variables not set) ---');
      console.log(mailOptions.text);
      console.log('------------------------------------------------------------');
      return res.status(200).json({
        success: true,
        simulated: true,
        message: 'Заявка принята имитацией Vercel (SMTP не настроен)'
      });
    }
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: 'Произошла внутренняя ошибка сервера: ' + error.message });
  }
};
