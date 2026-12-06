// Страница корзины: список товаров, выбор галочками, промокод и блок «Ваш заказ».
// Сама корзина лежит в localStorage (cart.js), а данные велосипедов берём с сервера.

import { loadLines, changeQty, removeItems, calcTotals, getUnselected, setUnselected, selectedLines } from '../cart.js';
import { loadPromo, promoHtml, submitPromo } from '../components/promo.js';
import { formatPrice, escapeHtml, plural } from '../utils.js';

// ключ строки корзины, по которому находим её при клике
const keyOf = item => `${item.id}|${item.size}|${item.color}`;

function itemHtml({ item, bike }, selected) {
  const sizeRow = bike.sizes.find(size => size.frame_size === item.size);
  const inStock = Boolean(sizeRow?.in_stock);
  const params = [item.size && `Размер: ${item.size}`, item.color && `Цвет: ${item.color}`].filter(Boolean).join(' · ');

  return `
    <article class="cart-item" data-key="${escapeHtml(keyOf(item))}">
      <label class="check cart-item__check">
        <input type="checkbox" data-select ${selected ? 'checked' : ''} aria-label="Выбрать товар">
      </label>
      <a class="cart-item__photo" href="#/bike/${bike.id}">
        <img src="${escapeHtml(bike.images[0])}" alt="${escapeHtml(bike.name)}">
      </a>
      <div class="cart-item__info">
        <span class="cart-item__brand">${escapeHtml(bike.brand)}</span>
        <a class="cart-item__name" href="#/bike/${bike.id}">${escapeHtml(bike.name)}</a>
        <span class="cart-item__params">${escapeHtml(params)}</span>
        <span class="cart-item__stock ${inStock ? '' : 'cart-item__stock--out'}">● ${inStock ? 'В наличии' : 'Нет в наличии'}</span>
      </div>
      <div class="cart-item__side">
        <button class="cart-item__remove" type="button" data-remove>Удалить</button>
        <div class="cart-item__prices">
          <b>${formatPrice(bike.price * item.qty)}</b>
          ${bike.old_price > bike.price ? `<s>${formatPrice(bike.old_price * item.qty)}</s>` : ''}
        </div>
        <div class="qty">
          <button type="button" data-qty="-1" aria-label="Меньше">−</button>
          <b>${item.qty}</b>
          <button type="button" data-qty="1" aria-label="Больше">+</button>
        </div>
      </div>
    </article>
  `;
}

function summaryHtml(allLines, promo) {
  const lines = selectedLines(allLines);
  const { count, subtotal, discount, total } = calcTotals(lines, promo?.percent);
  const nothing = lines.length === 0;
  const hasOut = lines.some(({ item, bike }) => !bike.sizes.find(size => size.frame_size === item.size)?.in_stock);

  return `
    <aside class="summary">
      <h2 class="summary__title">Ваш заказ</h2>
      <div class="summary__row"><span>Товары, ${count} шт.</span><b>${formatPrice(subtotal)}</b></div>
      ${discount > 0 ? `<div class="summary__row"><span>Скидка</span><b class="summary__green">−${formatPrice(discount)}</b></div>` : ''}
      <div class="summary__row"><span>Доставка</span><b class="summary__green">Бесплатно</b></div>
      <hr class="summary__line">
      <div class="summary__row summary__row--total"><span>Итого</span><b>${formatPrice(total)}</b></div>
      ${nothing
        ? '<p class="summary__warning">Отметьте товары, которые хотите заказать.</p>'
        : hasOut
          ? '<p class="summary__warning">Снимите отметку или удалите товары, которых нет в наличии.</p>'
          : ''}
      <a class="btn btn--primary summary__btn ${hasOut || nothing ? 'is-disabled' : ''}" href="#/checkout">Перейти к оформлению</a>
      <div class="notice">
        <b>✓ Безопасная оплата</b>
        <p>Данные карты защищены. Оплата спишется только после подтверждения заказа.</p>
      </div>
      <div class="summary__terms">
        <p>Доставим завтра или в удобный день. Самовывоз из 4 магазинов — бесплатно.</p>
        <p>Возврат в течение 14 дней при сохранении товарного вида.</p>
      </div>
      <div class="pay-icons"><b>VISA</b><b>МИР</b><b class="pay-icons__sbp">СБП</b></div>
    </aside>
  `;
}

const emptyHtml = `
  <div class="empty">
    <div class="empty__icon">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 4h2l2.4 11h10.2L20 7H6.2"></path><circle cx="9" cy="19" r="1.5"></circle><circle cx="17" cy="19" r="1.5"></circle>
      </svg>
    </div>
    <h2 class="empty__title">В корзине пока пусто</h2>
    <p class="empty__text">Загляните в каталог или пройдите опрос, и мы подберём велосипед.</p>
    <div class="empty__actions">
      <a class="btn btn--primary" href="#/catalog">Перейти в каталог</a>
      <a class="btn btn--outline" href="#/quiz">Пройти опрос</a>
    </div>
  </div>
`;

export async function cartPage(app) {
  app.innerHTML = '<div class="container cart-loading"><p>Загружаем корзину…</p></div>';

  let lines;
  let promo;
  try {
    [lines, promo] = await Promise.all([loadLines(), loadPromo()]);
  } catch (error) {
    app.innerHTML = `
      <div class="container cart-loading">
        <h1 class="section-title">Не удалось загрузить корзину</h1>
        <p>Проверьте, что сервер запущен, и обновите страницу.</p>
      </div>`;
    return;
  }

  const unselected = getUnselected(); // ключи строк, с которых снята галочка (по умолчанию отмечены все)
  const isOn = item => !unselected.has(keyOf(item));
  let message = null;         // сообщение под полем промокода

  // корень страницы создаём один раз: обработчики вешаем на него, а внутри всё перерисовываем
  app.innerHTML = '<div class="cart-page"></div>';
  const root = app.firstElementChild;

  function render() {
    const count = lines.reduce((sum, { item }) => sum + item.qty, 0);
    const allSelected = lines.length > 0 && lines.every(({ item }) => isOn(item));
    const anySelected = lines.some(({ item }) => isOn(item));

    root.innerHTML = `
      <section class="page-head">
        <div class="container">
          <p class="breadcrumbs"><a href="#/">Главная</a> — Корзина</p>
          <div class="page-head__row">
            <h1 class="page-head__title">Корзина</h1>
            ${lines.length ? `<span class="page-head__count">${count} ${plural(count, ['товар', 'товара', 'товаров'])}</span>` : ''}
          </div>
        </div>
      </section>

      <section class="cart">
        <div class="container">
          ${lines.length ? `
            <div class="cart__layout">
              <div class="cart__list">
                <div class="cart__toolbar">
                  <label class="check">
                    <input type="checkbox" data-select-all ${allSelected ? 'checked' : ''}>
                    Выбрать все
                  </label>
                  <button class="cart__delete-selected" type="button" data-delete-selected ${anySelected ? '' : 'disabled'}>
                    Удалить выбранные
                  </button>
                </div>
                ${lines.map(line => itemHtml(line, isOn(line.item))).join('')}
                <div class="cart__promo">${promoHtml(promo, message)}</div>
                <div class="cart__footer">
                  <a class="cart__continue" href="#/catalog">← Продолжить покупки</a>
                  <span>Товары хранятся в корзине 30 дней</span>
                </div>
              </div>
              ${summaryHtml(lines, promo)}
            </div>
          ` : emptyHtml}
        </div>
      </section>

      <section class="cta">
        <div class="container cta__inner">
          <div>
            <h2 class="cta__title">Твой велосипед уже где-то рядом</h2>
            <p>Ответь на вопросы — мы сузим выбор до нескольких точных вариантов.</p>
          </div>
          <a class="btn btn--white btn--large" href="#/quiz">Пройти опрос →</a>
        </div>
      </section>
    `;
  }

  // находим строку, внутри которой кликнули
  const lineOf = element => {
    const key = element.closest('[data-key]')?.dataset.key;
    return lines.find(({ item }) => keyOf(item) === key);
  };

  root.addEventListener('click', event => {
    const target = event.target;

    if (target.closest('[data-qty]')) {
      const line = lineOf(target);
      line.item.qty = changeQty(line.item, Number(target.closest('[data-qty]').dataset.qty));
      if (line.item.qty === 0) {
        unselected.delete(keyOf(line.item));
        setUnselected(unselected);
        lines = lines.filter(entry => entry !== line);
      }
      render();
    } else if (target.closest('[data-remove]')) {
      const line = lineOf(target);
      removeItems([line.item]);
      unselected.delete(keyOf(line.item));
      setUnselected(unselected);
      lines = lines.filter(entry => entry !== line);
      render();
    } else if (target.closest('[data-delete-selected]')) {
      const picked = lines.filter(({ item }) => isOn(item));
      removeItems(picked.map(({ item }) => item));
      lines = lines.filter(line => !picked.includes(line));
      render();
    } else if (target.closest('.is-disabled')) {
      event.preventDefault(); // переход к оформлению закрыт, пока в корзине есть отсутствующие товары
    }
  });

  root.addEventListener('change', event => {
    if (event.target.matches('[data-select]')) {
      const key = keyOf(lineOf(event.target).item);
      if (event.target.checked) unselected.delete(key);
      else unselected.add(key);
      setUnselected(unselected);
      render();
    } else if (event.target.matches('[data-select-all]')) {
      unselected.clear();
      if (!event.target.checked) lines.forEach(({ item }) => unselected.add(keyOf(item)));
      setUnselected(unselected);
      render();
    }
  });

  root.addEventListener('submit', async event => {
    if (!event.target.matches('[data-promo-form]')) return;
    event.preventDefault();
    ({ promo, message } = await submitPromo(event.target, promo));
    render();
  });

  render();
}
