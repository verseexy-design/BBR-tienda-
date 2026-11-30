(() => {
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzB5B_RkVLstaF6SQ74WMmVae53P4TRMBO4xQ9oB3JIGYcxeHhRrD5Bqc1YK6l3I5fLfQ/exec';
  const UNIT_PRICE = 10000;
  const money = n => Math.round(n).toLocaleString('es-ES') + ' FCFA';
  const modal = document.querySelector('#bbr-direct-modal');
  const form = document.querySelector('#bbr-direct-form');
  if (!modal || !form) return;

  let quantity = 1;
  let audioContext;

  function feedback() {
    try {
      if (navigator.vibrate) navigator.vibrate([45, 35, 70]);
    } catch (_) {}
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audioContext = audioContext || new Audio();
      if (audioContext.state === 'suspended') audioContext.resume();
      const now = audioContext.currentTime;
      [880, 1175, 1568].forEach((frequency, index) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, now + index * 0.105);
        gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.105 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.105 + 0.19);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(now + index * 0.105);
        osc.stop(now + index * 0.105 + 0.2);
      });
    } catch (_) {}
  }

  function renderQuantity() {
    document.querySelector('#bbr-direct-qty').textContent = quantity;
    document.querySelector('#bbr-direct-total').textContent = money(quantity * UNIT_PRICE);
  }
  function openModal() {
    feedback();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    renderQuantity();
    window.setTimeout(() => document.querySelector('#bbr-direct-qty')?.focus(), 60);
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-bbr-buy]').forEach(button => button.addEventListener('click', openModal));
  modal.querySelectorAll('[data-bbr-close]').forEach(button => button.addEventListener('click', closeModal));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });
  modal.querySelectorAll('[data-bbr-qty]').forEach(button => button.addEventListener('click', () => {
    quantity = Math.max(1, Math.min(99, quantity + Number(button.dataset.bbrQty)));
    renderQuantity();
  }));

  form.addEventListener('submit', event => {
    event.preventDefault();
    const error = document.querySelector('#bbr-direct-error');
    const submit = form.querySelector('button[type="submit"]');
    const name = form.elements.nombre.value.trim();
    const phone = form.elements.tel.value.trim();
    const address = form.elements.dir.value.trim();
    if (name.length < 3 || phone.length < 7 || address.length < 8) {
      error.textContent = 'Revisa tu nombre, WhatsApp y dirección para continuar.';
      feedback();
      return;
    }
    const amount = quantity * UNIT_PRICE;
    const order = {
      customer_name: name,
      customer_phone: phone,
      product_name: 'Clip Nasal Antirronquidos Magnético de Silicona',
      quantity,
      unit_price_xaf: UNIT_PRICE,
      total_xaf: amount,
      delivery_address: address,
      payment_method: 'EFECTIVO_CONTRA_ENTREGA',
      status: 'REALIZADO',
      is_test: localStorage.getItem('bbr_test_mode') === '1',
      device_info: navigator.userAgent
    };

    submit.disabled = true;
    submit.textContent = 'ENVIANDO PEDIDO…';
    error.textContent = '';
    feedback();

    const frameName = 'bbr_direct_order_' + Date.now();
    const iframe = document.createElement('iframe');
    iframe.name = frameName;
    iframe.title = 'Envío del pedido directo BBR';
    iframe.style.display = 'none';
    iframe.src = 'about:blank';

    const hiddenForm = document.createElement('form');
    hiddenForm.method = 'POST';
    hiddenForm.action = ENDPOINT;
    hiddenForm.target = frameName;
    hiddenForm.style.display = 'none';
    const payload = document.createElement('input');
    payload.type = 'hidden';
    payload.name = 'payload';
    payload.value = JSON.stringify(order);
    hiddenForm.appendChild(payload);
    document.body.appendChild(hiddenForm);

    let finished = false;
    const timeout = window.setTimeout(() => {
      if (finished) return;
      finished = true;
      error.textContent = 'No pudimos confirmar el envío. Comprueba tu conexión antes de volver a intentarlo.';
      submit.disabled = false;
      submit.textContent = 'REINTENTAR PEDIDO';
      hiddenForm.remove();
      iframe.remove();
    }, 20000);

    const handleResponse = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timeout);
      form.hidden = true;
      document.querySelector('#bbr-direct-success').hidden = false;
      setTimeout(() => { hiddenForm.remove(); iframe.remove(); }, 1200);
    };
    iframe.addEventListener('load', function sendAfterInitialLoad() {
      iframe.removeEventListener('load', sendAfterInitialLoad);
      iframe.addEventListener('load', handleResponse, { once: true });
      hiddenForm.submit();
    }, { once: true });
    document.body.appendChild(iframe);
  });
})();
