// Страница оформления заказа: четыре карточки формы и блок «Ваш заказ».
// После отправки заказ уходит на сервер (POST /api/orders), а на экране появляется окно «Заказ оформлен».

import { createOrder } from '../api.js';
import { loadLines, calcTotals, removeItems, setPromoCode, selectedLines } from '../cart.js';
import { loadPromo, promoHtml, submitPromo } from '../components/promo.js';
import { formatPrice, escapeHtml } from '../utils.js';

const PAYMENT_KEY = 'velodom-payment'; // сохранённый способ оплаты («для будущих заказов»)
const INTERVALS = ['10:00–14:00', '14:00–18:00', '18:00–22:00'];

// даты доставки: со следующего дня и неделю вперёд
function dateOptions() {
  const options = [];
  for (let days = 1; days <= 7; days++) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    const value = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
    const label = date.toLocaleDateString('ru-RU', days === 1
      ? { day: 'numeric', month: 'long' }
      : { weekday: 'short', day: 'numeric', month: 'long' });
    options.push({ value, label: days === 1 ? `Завтра, ${label}` : label });
  }
  return options;
}

// ===== Кусочки формы =====

function field({ name, label, required, type = 'text', placeholder = '', hint = '', autocomplete = 'off' }) {
  return `
    <div class="field" data-field="${name}">
      <label class="field__label" for="f-${name}">${label}${required ? ' *' : ''}</label>
      <input class="field__input" id="f-${name}" name="${name}" type="${type}"
             placeholder="${placeholder}" autocomplete="${autocomplete}"
             ${type === 'email' ? 'aria-describedby="f-email-error"' : ''}>
      ${hint ? `<span class="field__hint">${hint}</span>` : ''}
      <span class="field__error" ${type === 'email' ? 'id="f-email-error" aria-live="polite"' : ''}></span>
    </div>
  `;
}

function selectField({ name, label, options }) {
  return `
    <div class="field" data-field="${name}">
      <label class="field__label" for="f-${name}">${label} *</label>
      <select class="field__input field__select" id="f-${name}" name="${name}">
        ${options.map(option => `<option value="${option.value}">${option.label}</option>`).join('')}
      </select>
      <span class="field__error"></span>
    </div>
  `;
}

function choice({ name, value, title, text, checked }) {
  return `
    <label class="choice">
      <input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''}>
      <span class="choice__mark"></span>
      <span class="choice__text"><b>${title}</b><span>${text}</span></span>
    </label>
  `;
}

function card(number, title, description, body) {
  return `
    <section class="form-card">
      <header class="form-card__head">
        <span class="form-card__num">${number}</span>
        <div>
          <h2 class="form-card__title">${title}</h2>
          <p class="form-card__desc">${description}</p>
        </div>
      </header>
      ${body}
    </section>
  `;
}

function checkbox(name, text, checked = false) {
  return `<label class="check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${text}</label>`;
}

function formHtml() {
  const savedPayment = localStorage.getItem(PAYMENT_KEY);
  const payment = ['card', 'cash', 'sbp'].includes(savedPayment) ? savedPayment : 'card';

  return `
    ${card(1, 'Контактные данные', 'Пришлём подтверждение заказа и свяжемся перед доставкой.', `
      <div class="form-grid form-grid--3">
        ${field({ name: 'name', label: 'Имя', required: true, placeholder: 'Алексей', autocomplete: 'name' })}
        ${field({ name: 'phone', label: 'Телефон', required: true, type: 'tel', placeholder: '+7 (999) 123-45-67', hint: 'Для подтверждения доставки', autocomplete: 'tel' })}
        ${field({ name: 'email', label: 'Email', required: true, type: 'email', placeholder: 'name@example.ru', hint: 'Чек и статус заказа придут на почту', autocomplete: 'email' })}
      </div>
      ${checkbox('newsletter', 'Получать новости о скидках и новых маршрутах')}
    `)}

    ${card(2, 'Способ получения', 'Стоимость и доступная дата обновятся автоматически.', `
      <div class="choices choices--2">
        ${choice({ name: 'deliveryMethod', value: 'courier', title: 'Доставка курьером', text: 'Завтра · 0 ₽', checked: true })}
        ${choice({ name: 'deliveryMethod', value: 'pickup', title: 'Самовывоз', text: 'Сегодня из 4 магазинов · бесплатно' })}
      </div>
      <div class="delivery-details" data-courier>
        <div class="form-grid form-grid--2">
          ${field({ name: 'city', label: 'Город', required: true, placeholder: 'Москва', autocomplete: 'address-level2' })}
          ${field({ name: 'street', label: 'Улица', required: true, placeholder: 'Лесная', autocomplete: 'address-line1' })}
        </div>
        <div class="form-grid form-grid--4">
          ${field({ name: 'house', label: 'Дом', required: true })}
          ${field({ name: 'building', label: 'Корпус' })}
          ${field({ name: 'apartment', label: 'Квартира' })}
          ${field({ name: 'entrance', label: 'Подъезд' })}
        </div>
        <div class="field" data-field="comment">
          <label class="field__label" for="f-comment">Комментарий курьеру</label>
          <textarea class="field__input field__textarea" id="f-comment" name="comment" rows="2"
                    placeholder="Позвонить за 30 минут. Въезд со стороны двора."></textarea>
          <span class="field__hint">Не указывайте здесь банковские данные</span>
        </div>
        <div class="form-grid form-grid--2">
          ${selectField({ name: 'date', label: 'Дата доставки', options: dateOptions() })}
          ${selectField({ name: 'interval', label: 'Интервал', options: INTERVALS.map(value => ({ value, label: value })) })}
        </div>
        <p class="form-note">✓ Велосипеды приедут собранными и настроенными. Курьер поможет проверить комплектацию.</p>
      </div>
    `)}

    ${card(3, 'Способ оплаты', 'Оплата защищена шифрованием. Комиссии нет.', `
      <div class="choices">
        ${choice({ name: 'payment', value: 'card', title: 'Картой онлайн', text: 'Visa, Mastercard, МИР · чек придёт на email', checked: payment === 'card' })}
        ${choice({ name: 'payment', value: 'cash', title: 'При получении', text: 'Картой или наличными курьеру после проверки заказа', checked: payment === 'cash' })}
        ${choice({ name: 'payment', value: 'sbp', title: 'СБП', text: 'Оплата по QR-коду в приложении вашего банка', checked: payment === 'sbp' })}
      </div>
      ${checkbox('savePayment', 'Сохранить выбранный способ для будущих заказов', Boolean(savedPayment))}
    `)}

    ${card(4, 'Получатель', 'Заполните, если заказ получит другой человек.', `
      ${checkbox('forSelf', 'Заказ получу я', true)}
      <div class="form-grid form-grid--2">
        ${field({ name: 'recipientName', label: 'Имя получателя', required: true, hint: 'Кто заберёт заказ' })}
        ${field({ name: 'recipientPhone', label: 'Телефон получателя', required: true, type: 'tel', placeholder: '+7 (999) 123-45-67', hint: 'Для связи с получателем' })}
      </div>
    `)}
  `;
}

// ===== Блок «Ваш заказ» справа =====

function summaryHtml(lines, promo, message) {
  const { count, subtotal, discount, total } = calcTotals(lines, promo?.percent);
  return `
    <div class="summary__head">
      <h2 class="summary__title">Ваш заказ</h2>
      <a class="summary__edit" href="#/cart">Изменить</a>
    </div>
    <div class="summary__items">
      ${lines.map(({ item, bike }) => `
        <div class="summary-item">
          <img src="${escapeHtml(bike.images[0])}" alt="">
          <div class="summary-item__info">
            <b>${escapeHtml(bike.name)}</b>
            <span>${escapeHtml([item.size, item.color].filter(Boolean).join(' · '))}</span>
          </div>
          <div class="summary-item__price">
            <span>${formatPrice(bike.price * item.qty)}</span>
            <span>${item.qty} шт.</span>
          </div>
        </div>
      `).join('')}
    </div>
    <hr class="summary__line">
    <div class="summary__row"><span>Товары, ${count} шт.</span><b>${formatPrice(subtotal)}</b></div>
    ${discount > 0 ? `<div class="summary__row"><span>Скидка</span><b class="summary__green">−${formatPrice(discount)}</b></div>` : ''}
    <div class="summary__row"><span data-delivery-label>Доставка курьером</span><b class="summary__green">0 ₽</b></div>
    <hr class="summary__line">
    <div class="summary__row summary__row--total"><span>К оплате</span><b>${formatPrice(total)}</b></div>
    ${promoHtml(promo, message, true)}
  `;
}

// ===== Окно «Заказ оформлен» =====

function successHtml(orderId) {
  return `
    <dialog class="modal" aria-labelledby="modal-title" aria-describedby="modal-description">
        <div class="modal__icon">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"></path></svg>
        </div>
        <h2 class="modal__title" id="modal-title">Заказ оформлен</h2>
        <p class="modal__text" id="modal-description">Ваш номер заказа: ${orderId}. Когда он будет готов, вам поступит СМС.</p>
        <a class="btn btn--primary" href="#/catalog">Вернуться к покупкам</a>
    </dialog>
  `;
}

// ===== Страница =====

export async function checkoutPage(app) {
  app.innerHTML = '<div class="container cart-loading"><p>Загружаем оформление…</p></div>';

  let lines;
  let promo;
  try {
    [lines, promo] = await Promise.all([loadLines(), loadPromo()]);
    lines = { all: lines, picked: selectedLines(lines) };
  } catch (error) {
    app.innerHTML = `
      <div class="container cart-loading">
        <h1 class="section-title">Не удалось загрузить заказ</h1>
        <p>Проверьте, что сервер запущен, и обновите страницу.</p>
      </div>`;
    return;
  }

  const allLines = lines.all;
  lines = lines.picked;

  if (allLines.length > 0 && lines.length === 0) {
    app.innerHTML = `
      <div class="container cart-loading">
        <h1 class="section-title">Нет выбранных товаров</h1>
        <p>Отметьте в корзине товары для заказа. <a class="buy__link" href="#/cart">Вернуться в корзину</a></p>
      </div>`;
    return;
  }

  if (lines.length === 0) {
    app.innerHTML = `
      <div class="container cart-loading">
        <h1 class="section-title">Корзина пуста</h1>
        <p>Добавьте велосипед, чтобы оформить заказ. <a class="buy__link" href="#/catalog">Перейти в каталог</a></p>
      </div>`;
    return;
  }

  let message = null; // сообщение под полем промокода

  app.innerHTML = `
    <div class="checkout-page">
      <section class="page-head">
        <div class="container">
          <p class="breadcrumbs"><a href="#/">Главная</a> — <a href="#/cart">Корзина</a> — Оформление заказа</p>
          <h1 class="page-head__title">Оформление заказа</h1>
        </div>
      </section>
      <section class="cart">
        <div class="container">
          <form class="checkout" id="checkout-form" novalidate>
            <div class="checkout__cards">${formHtml()}</div>
            <aside class="summary summary--checkout">
              <div id="checkout-summary"></div>
              <label class="check summary__agree">
                <input type="checkbox" name="agree">
                <span>Я ознакомился с <a class="checkout-legal" href="/docs/privacy-policy.pdf" target="_blank" rel="noopener">политикой конфиденциальности</a> и принимаю <a class="checkout-legal" href="/docs/privacy-policy.pdf#page=2" target="_blank" rel="noopener">условия возврата</a></span>
              </label>
              <p class="field__error summary__agree-error" data-agree-error></p>
              <button class="btn btn--primary summary__btn" type="submit">Оформить заказ</button>
              <p class="summary__error" id="checkout-error"></p>
              <p class="summary__hint">Менеджер свяжется с вами, чтобы подтвердить заказ.</p>
              <div class="notice">
                <b>🔒 Безопасная оплата</b>
                <div class="pay-icons"><b>VISA</b><b>МИР</b><b class="pay-icons__sbp">СБП</b></div>
              </div>
              <div class="support">
                <b>Есть вопрос?</b>
                <p>Менеджер поможет с доставкой, оплатой и документами.</p>
                <a href="tel:+78005553535">+7 800 555-35-35</a>
                <span>Ежедневно 9:00–21:00</span>
              </div>
            </aside>
          </form>
        </div>
      </section>
    </div>
  `;

  const root = app.firstElementChild;
  const form = root.querySelector('#checkout-form');
  const summary = root.querySelector('#checkout-summary');
  const errorBox = root.querySelector('#checkout-error');

  const drawSummary = () => {
    summary.innerHTML = summaryHtml(lines, promo, message);
    const pickup = form.elements.deliveryMethod.value === 'pickup';
    summary.querySelector('[data-delivery-label]').textContent = pickup ? 'Самовывоз' : 'Доставка курьером';
  };
  drawSummary();

  // ----- поведение формы -----

  // способ получения: для самовывоза адрес и дату не спрашиваем
  const courierBlock = form.querySelector('[data-courier]');
  const syncDelivery = () => {
    courierBlock.hidden = form.elements.deliveryMethod.value === 'pickup';
    drawSummary();
  };

  // «Заказ получу я»: поля получателя нужны, только если заказ заберёт другой человек
  const syncRecipient = () => {
    for (const name of ['recipientName', 'recipientPhone']) {
      form.elements[name].disabled = form.elements.forSelf.checked;
      if (form.elements.forSelf.checked) form.elements[name].value = '';
    }
  };
  syncRecipient();

  // ----- маски: лишние символы в поля просто не попадают -----
  const KEEP = {
    name: /[^A-Za-zА-Яа-яЁё \-']/g,
    recipientName: /[^A-Za-zА-Яа-яЁё \-']/g,
    city: /[^А-Яа-яЁё \-.]/g,
    street: /[^А-Яа-яЁё0-9 \-.]/g,
    house: /[^0-9А-Яа-я\/]/g,
    building: /[^0-9А-Яа-я]/g,
    apartment: /[^0-9]/g,
    entrance: /[^0-9]/g,
    email: /\s/g,
  };
  const emailOk = text => /^[^\s@]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(text);
  const MAXLEN = { house: 7, building: 4, apartment: 4, entrance: 2 };

  const formatPhone = (raw, previousDigits, isDelete) => {
    let digits = raw.replace(/\D/g, '');
    if (digits[0] === '7' || digits[0] === '8') digits = digits.slice(1);
    digits = digits.slice(0, 10);
    // удаление «служебного» символа маски стирает и предыдущую цифру
    if (isDelete && digits === previousDigits) digits = digits.slice(0, -1);
    if (!digits) return { text: '', digits };
    let text = '+7 (' + digits.slice(0, 3);
    if (digits.length >= 3) text += ')';
    if (digits.length > 3) text += ' ' + digits.slice(3, 6);
    if (digits.length > 6) text += '-' + digits.slice(6, 8);
    if (digits.length > 8) text += '-' + digits.slice(8, 10);
    return { text, digits };
  };

  form.addEventListener('input', event => {
    const input = event.target;
    if (input.name === 'phone' || input.name === 'recipientPhone') {
      const result = formatPhone(input.value, input.dataset.digits || '', event.inputType?.startsWith('delete'));
      input.value = result.text;
      input.dataset.digits = result.digits;
      return;
    }
    if (KEEP[input.name]) input.value = input.value.replace(KEEP[input.name], '');
    if (MAXLEN[input.name]) input.value = input.value.slice(0, MAXLEN[input.name]);
  });

  form.addEventListener('change', event => {
    if (event.target.name === 'deliveryMethod') syncDelivery();
    if (event.target.name === 'forSelf') syncRecipient();
  });

  // ошибка поля пропадает, как только человек начинает его исправлять
  form.addEventListener('input', event => {
    if (event.target.name === 'email') {
      const input = event.target;
      const invalid = input.value !== '' && !emailOk(input.value);
      if (invalid) showError('email', 'Укажите корректный email');
      else {
        const wrapper = input.closest('.field');
        wrapper.classList.remove('is-error');
        wrapper.querySelector('.field__error').textContent = '';
        input.removeAttribute('aria-invalid');
      }
      return;
    }
    event.target.closest('.field')?.classList.remove('is-error');
    if (event.target.name === 'agree') root.querySelector('[data-agree-error]').textContent = '';
  });

  // промокод: кнопка внутри формы не должна отправлять заказ
  const applyPromo = async () => {
    ({ promo, message } = await submitPromo(summary.querySelector('[data-promo-form]'), promo));
    drawSummary();
  };
  form.addEventListener('click', event => {
    if (event.target.closest('[data-promo-apply]')) applyPromo();
  });
  form.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.name === 'code') {
      event.preventDefault();
      applyPromo();
    }
  });

  // ----- проверка и отправка -----

  const showError = (name, text) => {
    const wrapper = form.querySelector(`[data-field="${name}"]`);
    wrapper.classList.add('is-error');
    if (name === 'email') form.elements.email.setAttribute('aria-invalid', 'true');
    wrapper.querySelector('.field__error').textContent = text;
  };

  function validate() {
    for (const wrapper of form.querySelectorAll('.field.is-error')) wrapper.classList.remove('is-error');
    const errors = [];
    const value = name => form.elements[name].value.trim();
    const add = (name, text) => errors.push([name, text]);

    const NAME = /^[A-Za-zА-Яа-яЁё]{2,}([ '-][A-Za-zА-Яа-яЁё]+)*$/;
    const PLACE = /^(?=.*[А-Яа-яЁё]{2})[А-Яа-яЁё0-9 .\-]+$/;
    const phoneOk = text => text.replace(/\D/g, '').length === 11;

    if (!NAME.test(value('name'))) add('name', 'Только буквы, минимум 2');
    if (!phoneOk(value('phone'))) add('phone', 'Укажите телефон полностью');
    if (!emailOk(value('email'))) add('email', 'Укажите корректный email');
    if (form.elements.deliveryMethod.value === 'courier') {
      if (!/^(?=.*[А-Яа-яЁё]{2})[А-Яа-яЁё .\-]+$/.test(value('city'))) add('city', 'Укажите город буквами');
      if (!PLACE.test(value('street'))) add('street', 'Укажите улицу, например «Лесная»');
      if (!/^\d{1,4}[А-Яа-я]?(\/\d{1,3})?$/.test(value('house'))) add('house', 'Например: 12, 12А или 12/1');
      if (value('building') && !/^\d{1,3}[А-Яа-я]?$/.test(value('building'))) add('building', 'Например: 2 или 2А');
      if (value('apartment') && !/^\d{1,4}$/.test(value('apartment'))) add('apartment', 'Только цифры');
      if (value('entrance') && !/^\d{1,2}$/.test(value('entrance'))) add('entrance', 'Только цифры');
    }
    if (!form.elements.forSelf.checked) {
      if (!NAME.test(value('recipientName'))) add('recipientName', 'Укажите имя получателя');
      if (!phoneOk(value('recipientPhone'))) add('recipientPhone', 'Укажите телефон полностью');
    }
    return errors;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    errorBox.textContent = '';

    const errors = validate();
    const agreeError = root.querySelector('[data-agree-error]');
    agreeError.textContent = form.elements.agree.checked ? '' : 'Нужно ваше согласие, чтобы оформить заказ';
    for (const [name, text] of errors) showError(name, text);
    if (errors.length || !form.elements.agree.checked) {
      (errors.length ? form.elements[errors[0][0]] : form.elements.agree).focus();
      return;
    }

    const value = name => form.elements[name].value.trim();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Оформляем…';

    try {
      const order = await createOrder({
        items: lines.map(({ item }) => ({ id: item.id, size: item.size, color: item.color, qty: item.qty })),
        name: value('name'),
        phone: value('phone'),
        email: value('email'),
        newsletter: form.elements.newsletter.checked,
        deliveryMethod: form.elements.deliveryMethod.value,
        city: value('city'),
        street: value('street'),
        house: value('house'),
        building: value('building'),
        apartment: value('apartment'),
        entrance: value('entrance'),
        comment: value('comment'),
        date: value('date'),
        interval: value('interval'),
        payment: form.elements.payment.value,
        recipientName: value('recipientName'),
        recipientPhone: value('recipientPhone'),
        promo: promo?.code ?? '',
      });

      if (form.elements.savePayment.checked) localStorage.setItem(PAYMENT_KEY, form.elements.payment.value);
      else localStorage.removeItem(PAYMENT_KEY);

      removeItems(lines.map(({ item }) => item)); // из корзины уходят только заказанные товары
      setPromoCode(null);
      root.insertAdjacentHTML('beforeend', successHtml(order.id));
      const dialog = root.querySelector('.modal');
      dialog.addEventListener('cancel', event => event.preventDefault());
      dialog.showModal();
    } catch (error) {
      errorBox.textContent = error.message;
      button.disabled = false;
      button.textContent = 'Оформить заказ';
    }
  });
}
