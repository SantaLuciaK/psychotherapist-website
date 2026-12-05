(() => {
  const dialog = document.getElementById('appointment');
  const form = document.getElementById('individual-appointment');
  if (!dialog || !form) return;
  const lang = document.documentElement.lang === 'de' ? 'de' : 'ru';
  const status = dialog.querySelector('.appointment-status');
  const submit = form.querySelector('button[type=submit]');
  const copy = lang === 'de' ? {
    sending: 'Anfrage wird gesendet …',
    success: 'Danke. Ihre Anfrage wurde gesendet. Ich melde mich per E-Mail.',
    preview: 'Vorschau: Das Formular funktioniert. Es wurde keine E-Mail verschickt.',
    error: 'Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es später erneut.'
  } : {
    sending: 'Отправляем заявку…',
    success: 'Спасибо, заявка отправлена. Я отвечу вам по email.',
    preview: 'Режим предпросмотра: форма работает, письмо не отправлено.',
    error: 'Не удалось отправить заявку. Попробуйте ещё раз позже.'
  };
  let opener;
  function open(event) {
    if (event) {
      event.preventDefault();
      opener = event.currentTarget;
    }
    if (!dialog.open) dialog.showModal();
  }
  document.querySelectorAll('[data-booking-open]').forEach(el => el.addEventListener('click', open));
  dialog.querySelector('[data-booking-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener?.focus());
  if (location.hash === '#appointment') open();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = copy.sending;
    try {
      const payload = Object.fromEntries(new FormData(form));
      const response = await fetch('/api/consultation-request', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...payload, language: lang})
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error('request could not be sent');
      status.textContent = result.preview ? copy.preview : copy.success;
      form.reset();
    } catch {
      status.textContent = copy.error;
    } finally {
      submit.disabled = false;
    }
  });
})();
