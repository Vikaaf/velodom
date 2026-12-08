import { escapeHtml as esc, formatPrice } from '/js/utils.js';
import { TYPE_NAMES } from '/js/components/bikeCard.js';

const root = document.querySelector('#admin');
const logout = document.querySelector('#logout');
const groups = {
  black: 'Чёрный', white: 'Белый', gray: 'Серый', green: 'Зелёный', blue: 'Синий',
  red: 'Красный', yellow: 'Жёлтый', orange: 'Оранжевый', pink: 'Розовый',
  purple: 'Фиолетовый', other: 'Другой',
};
let screen = 0;
let orderStatus = 'new';
let orderPage = 1;

async function request(path, method = 'GET', body, base = '/api/admin') {
  const response = await fetch(base + path, {
    method,
    cache: 'no-store',
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Velodom-Admin': '1' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || 'Операцию не удалось выполнить');
    error.status = response.status;
    throw error;
  }
  return result;
}

function announce(element, text, isError = false) {
  element.textContent = text;
  element.classList.toggle('is-error', isError);
}

const message = '<p class="admin-message" data-message role="status"></p>';

function showLogin(reason = '') {
  screen += 1;
  logout.hidden = true;
  root.innerHTML = `
    <section class="admin-panel admin-login">
      <h1 class="admin-title">Вход в панель</h1>
      <p>Введите общий пароль магазина.</p>
      <form data-login>
        <label class="admin-field">Пароль
          <input type="password" name="password" required maxlength="1024" autocomplete="current-password">
        </label>
        <button class="btn btn--primary" type="submit">Войти</button>
        ${message}
      </form>
    </section>`;
  if (reason) announce(root.querySelector('[data-message]'), reason, true);
}

function shell(active, content) {
  logout.hidden = false;
  root.innerHTML = `
    <h1 class="admin-title">Управление магазином</h1>
    <nav class="admin-nav" aria-label="Разделы панели">
      <a class="btn btn--outline btn--small" href="#products" ${active === 'products' ? 'aria-current="page"' : ''}>Товары</a>
      <a class="btn btn--outline btn--small" href="#orders" ${active === 'orders' ? 'aria-current="page"' : ''}>Заказы</a>
    </nav>
    ${message}
    ${content}`;
}

function productsHtml(products) {
  return products.length ? products.map(product => `
    <li class="product-row">
      <div><strong>${esc(product.name)}</strong><small>${esc(product.brand)} · ${esc(product.sku)}</small></div>
      <b>${formatPrice(product.price)}</b>
      <small class="product-stock">Размеров в наличии: ${product.available_sizes}</small>
      <a class="btn btn--outline btn--small" href="#products/${product.id}">Редактировать</a>
    </li>`).join('') : '<li class="muted">Товары не найдены.</li>';
}

function input(name, label, value, options = {}) {
  const { type = 'text', required = true, min, max, step, placeholder = '' } = options;
  return `<label class="admin-field">${esc(label)}
    <input name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}"
      ${required ? 'required' : ''} ${min == null ? '' : `min="${min}"`}
      ${max == null ? '' : `max="${max}"`} ${step == null ? '' : `step="${step}"`}>
  </label>`;
}

function select(name, label, value, choices) {
  return `<label class="admin-field">${esc(label)}
    <select name="${name}">${Object.entries(choices).map(([key, text]) =>
      `<option value="${esc(key)}" ${key === String(value ?? '') ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>
  </label>`;
}

const money = { type: 'number', min: 0, max: 100000000 };
const optionalMoney = { ...money, required: false };
const growth = { type: 'number', min: 30, max: 300 };

function rowHtml(group, value = {}) {
  const fields = {
    sizes: () => [
      input('frame_size', 'Размер', value.frame_size, { placeholder: 'M' }),
      input('min_height', 'Рост от, см', value.min_height, growth),
      input('max_height', 'Рост до, см', value.max_height, growth),
      input('price', 'Доплата за раму, ₽', value.price, optionalMoney),
      input('old_price', 'Прежняя доплата, ₽', value.old_price, optionalMoney),
      select('in_stock', 'Наличие', value.in_stock ?? 1, { 0: 'Нет в наличии', 1: 'В наличии' }),
    ],
    colors: () => [
      input('name', 'Название', value.name),
      select('color_group', 'Группа для фильтра', value.color_group, groups),
      input('hex', 'Образец', value.hex || '#27a65a', { type: 'color' }),
    ],
    images: () => [input('url', 'HTTPS-ссылка или путь к фото', typeof value === 'string' ? value : '')],
    specs: () => [input('group_name', 'Группа', value.group_name), input('name', 'Характеристика', value.name), input('value', 'Значение', value.value)],
  };
  return `<div class="admin-row" data-row>${fields[group]().join('')}
    <button class="btn btn--outline btn--small" type="button" data-remove-row>Убрать</button>
  </div>`;
}

function rowsHtml(group, title, values, addLabel, hint = '') {
  return `<section class="admin-panel">
    <h2>${title}</h2>${hint ? `<p class="muted">${hint}</p>` : ''}
    <div data-rows="${group}">${values.map(value => rowHtml(group, value)).join('')}</div>
    <button class="btn btn--outline btn--small" type="button" data-add-row="${group}">${addLabel}</button>
  </section>`;
}

function editorHtml(product) {
  return `<form class="admin-editor" data-product="${product.id ?? ''}">
    <div class="admin-heading">
      <h2>${product.id ? esc(product.name) : 'Новый товар'}</h2>
      <a class="back-link" href="#products">← К товарам</a>
    </div>
    <section class="admin-panel" data-base-product>
      <h2>Основное</h2>
      <div class="admin-grid">
        ${input('sku', 'Артикул', product.sku)}
        ${input('name', 'Название', product.name)}
        ${input('brand', 'Бренд', product.brand)}
        ${select('type', 'Тип', product.type, TYPE_NAMES)}
        ${input('base_price', 'Базовая цена в каталоге, ₽', product.price, money)}
        ${input('base_old_price', 'Старая цена в каталоге, ₽', product.old_price, optionalMoney)}
        ${input('wheel_size', 'Диаметр колёс, ″', product.wheel_size, { type: 'number', min: 1, max: 50, step: 'any' })}
        ${input('speeds', 'Количество скоростей', product.speeds, { type: 'number', min: 1, max: 50 })}
        ${input('model_year', 'Год модели', product.model_year, { type: 'number', min: 1900, max: 2200 })}
        ${input('weight', 'Вес, кг', product.weight, { type: 'number', min: 0.1, max: 100, step: 'any' })}
        ${select('gender', 'Геометрия', product.gender, { unisex: 'Унисекс', male: 'Мужская', female: 'Женская' })}
        ${select('age_group', 'Возрастная группа', product.age_group, { adult: 'Взрослые', teen: 'Подростки', kids: 'Дети' })}
        ${select('badge', 'Метка', product.badge, { '': 'Без метки', hit: 'Хит', new: 'Новинка' })}
      </div>
      <label class="admin-field">Описание<textarea name="description" rows="3" maxlength="5000" required>${esc(product.description)}</textarea></label>
    </section>
    ${rowsHtml('sizes', 'Размеры рам', product.sizes ?? [{}], 'Добавить размер', 'Доплата за выбранную раму прибавляется к базовой цене велосипеда. Пустое поле доплаты означает 0 ₽. Если указана старая базовая цена, к ней прибавляется прежняя доплата или текущая, если прежняя не задана.')}
    ${rowsHtml('colors', 'Цвета', product.colors ?? [], 'Добавить цвет')}
    ${rowsHtml('images', 'Фотографии', product.images ?? [''], 'Добавить фото', 'Первое фото используется в каталоге.')}
    ${rowsHtml('specs', 'Характеристики', product.specs ?? [], 'Добавить характеристику')}
    <div class="admin-actions">
      <button class="btn btn--primary" type="submit">Сохранить товар</button>
      ${product.id ? `<a class="back-link" href="/#/bike/${product.id}">Открыть на сайте ↗</a>` : ''}
      ${product.id ? '<button class="btn btn--outline btn--small danger" type="button" data-delete-product>Удалить товар</button>' : ''}
    </div>
    ${message}
  </form>`;
}

function productPayload(form) {
  function values(parent) {
    return Object.fromEntries([...parent.querySelectorAll('input, select, textarea')].map(field => {
      const value = field.type === 'number' || field.name === 'in_stock'
        ? (field.value === '' ? null : Number(field.value)) : field.value.trim();
      return [field.name, value];
    }));
  }
  const { base_price, base_old_price, ...fields } = values(form.querySelector('[data-base-product]'));
  const payload = { ...fields, price: base_price, old_price: base_old_price };
  for (const section of form.querySelectorAll('[data-rows]')) {
    const group = section.dataset.rows;
    const rows = [...section.querySelectorAll('[data-row]')].map(values);
    payload[group] = group === 'images' ? rows.map(row => row.url) : rows;
  }
  payload.badge ||= null;
  return payload;
}

function orderHtml(order) {
  const delivery = [order.delivery_method === 'pickup' ? 'Самовывоз' : 'Курьер', order.address,
    order.delivery_date, order.delivery_interval].filter(Boolean).map(esc).join(' · ');
  const completed = order.status === 'completed';
  const date = new Date(order.created_at.replace(' ', 'T') + 'Z').toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });
  return `<details class="admin-panel order-card">
    <summary><strong>№ ${order.id}</strong> <span>${esc(date)}</span> <span>${esc(order.customer_name)}</span>
      <span>${formatPrice(order.total)}</span> <span class="order-status">${completed ? 'Выполнен' : 'Новый'}</span>
    </summary>
    <div class="order-detail">
      <p>${esc(order.customer_name)} · ${esc(order.phone)} · ${esc(order.email)}</p>
      <p>${delivery}</p>
      ${order.recipient_name || order.recipient_phone ? `<p>Получатель: ${esc(order.recipient_name)} ${esc(order.recipient_phone)}</p>` : ''}
      ${order.courier_comment ? `<p>Комментарий: ${esc(order.courier_comment)}</p>` : ''}
      <p>Оплата: ${{ cash: 'при получении', card: 'картой', sbp: 'СБП' }[order.payment_method] ?? ''}${order.promo_code ? ` · Промокод: ${esc(order.promo_code)}` : ''}</p>
      <ul>${order.items.map(item => `<li>${esc(item.name)} ${esc([item.frame_size, item.color].filter(Boolean).join(' · '))} ·
        ${item.quantity} шт. × ${formatPrice(item.price)}</li>`).join('')}</ul>
      <p>Скидка ${formatPrice(order.discount)} · <b>Итого ${formatPrice(order.total)}</b></p>
      <div class="admin-actions">
        <button class="btn btn--primary btn--small" data-order="${order.id}" data-status="${completed ? 'new' : 'completed'}" type="button">${completed ? 'Вернуть в новые' : 'Отметить выполненным'}</button>
        <button class="btn btn--outline btn--small danger" data-order="${order.id}" type="button">Удалить заказ</button>
      </div>
      ${message}
    </div>
  </details>`;
}

function ordersHtml(result) {
  return `<div class="admin-heading">
    <h2>Заказы</h2>
    <button class="btn btn--outline btn--small" type="button" data-refresh>Обновить</button>
  </div>
  <div class="admin-nav" aria-label="Статус заказа">
    <button class="btn btn--outline btn--small" type="button" data-filter="new" aria-pressed="${orderStatus === 'new'}">Новые</button>
    <button class="btn btn--outline btn--small" type="button" data-filter="completed" aria-pressed="${orderStatus === 'completed'}">Выполненные</button>
  </div>
  <p class="muted">Всего: ${result.count}</p>
  <div class="order-list">${result.orders.map(orderHtml).join('') || '<p class="admin-panel">Заказов в этом разделе пока нет.</p>'}</div>
  ${result.pages > 1 ? `<div class="admin-actions">
    <button class="btn btn--outline btn--small" data-page="${result.page - 1}" type="button" ${result.page === 1 ? 'disabled' : ''}>Назад</button>
    <span>Страница ${result.page} из ${result.pages}</span>
    <button class="btn btn--outline btn--small" data-page="${result.page + 1}" type="button" ${result.page >= result.pages ? 'disabled' : ''}>Далее</button>
  </div>` : ''}`;
}

async function draw(notice = '') {
  const current = ++screen;
  const route = location.hash.slice(1);
  const edit = /^products\/(new|[0-9]+)$/.exec(route);
  const orders = route === 'orders';
  const section = orders ? 'orders' : 'products';
  try {
    await request('/session');
    if (current !== screen) return;
    if (orders) {
      let result = await request(`/orders?status=${orderStatus}&page=${orderPage}`);
      if (current !== screen) return;
      if (orderPage > result.pages) {
        orderPage = result.pages;
        result = await request(`/orders?status=${orderStatus}&page=${orderPage}`);
      }
      if (current === screen) shell(section, ordersHtml(result));
    } else if (edit) {
      const product = edit[1] === 'new' ? {} : await request('/' + edit[1], 'GET', undefined, '/api/bikes');
      if (current === screen) shell(section, editorHtml(product));
    } else {
      const products = await request('/products');
      if (current !== screen) return;
      shell(section, `<section class="admin-panel">
        <div class="admin-heading"><h2>Товары</h2><a class="btn btn--primary btn--small" href="#products/new">Добавить товар</a></div>
        <input class="admin-search" type="search" aria-label="Поиск товаров" placeholder="Название, бренд или артикул">
        <ul class="products">${productsHtml(products)}</ul>
      </section>`);
      root.querySelector('.admin-search').addEventListener('input', event => {
        const query = event.target.value.trim().toLowerCase();
        const matches = products.filter(product => [product.name, product.brand, product.sku].some(value => value.toLowerCase().includes(query)));
        root.querySelector('.products').innerHTML = productsHtml(matches);
      });
    }
    if (notice && current === screen) announce(root.querySelector('[data-message]'), notice);
  } catch (error) {
    if (current !== screen) return;
    if (error.status === 401 || error.status === 503 || !error.status) showLogin(error.status === 401 ? '' : error.message);
    else {
      shell(section, '<button class="btn btn--outline" type="button" data-refresh>Повторить</button>');
      announce(root.querySelector('[data-message]'), error.message, true);
    }
  }
}

async function action(button, status, callback) {
  button.disabled = true;
  announce(status, '');
  try {
    await callback();
  } catch (error) {
    if (error.status === 401 && !root.querySelector('[data-login]')) showLogin('Сеанс завершён. Войдите снова.');
    else announce(status, error.message, true);
  } finally {
    button.disabled = false;
  }
}

root.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const status = form.querySelector('[data-message]');
  const button = form.querySelector('[type=submit]');
  if (form.matches('[data-login]')) {
    action(button, status, async () => {
      await request('/login', 'POST', { password: form.elements.password.value });
      await draw();
    });
  } else if (form.matches('[data-product]')) {
    action(button, status, async () => {
      const id = form.dataset.product;
      const result = await request(id ? '/products/' + id : '/products', id ? 'PUT' : 'POST', productPayload(form));
      if (!id) {
        history.replaceState(null, '', '#products/' + result.id);
        await draw('Товар добавлен');
      } else {
        announce(status, 'Изменения сохранены');
      }
    });
  }
});

root.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-refresh')) draw();
  if (button.hasAttribute('data-delete-product')) {
    if (!window.confirm('Удалить товар из каталога? Он сохранится в истории заказов.')) return;
    const form = button.closest('[data-product]');
    action(button, form.querySelector('[data-message]'), async () => {
      await request('/products/' + form.dataset.product, 'DELETE');
      history.replaceState(null, '', '#products');
      await draw('Товар удалён из каталога');
    });
  }
  if (button.dataset.addRow) {
    const group = button.dataset.addRow;
    const rows = root.querySelector(`[data-rows="${group}"]`);
    rows.insertAdjacentHTML('beforeend', rowHtml(group));
    rows.lastElementChild.querySelector('input').focus();
  }
  if (button.hasAttribute('data-remove-row')) button.closest('[data-row]').remove();
  if (button.dataset.filter) {
    orderStatus = button.dataset.filter;
    orderPage = 1;
    draw();
  }
  if (button.dataset.page) {
    orderPage = Number(button.dataset.page);
    draw();
  }
  if (button.dataset.order) {
    const { order, status } = button.dataset;
    if (!status && !window.confirm(`Удалить заказ № ${order}? Восстановить его через панель будет нельзя.`)) return;
    action(button, button.closest('.order-card').querySelector('[data-message]'), async () => {
      await request('/orders/' + order, status ? 'PATCH' : 'DELETE', status ? { status } : undefined);
      await draw(status ? 'Статус обновлён' : 'Заказ удалён');
    });
  }
});

logout.addEventListener('click', () => {
  action(logout, root.querySelector('[data-message]'), async () => {
    await request('/logout', 'POST');
    history.replaceState(null, '', location.pathname);
    showLogin();
  });
});

window.addEventListener('hashchange', () => draw());
draw();
