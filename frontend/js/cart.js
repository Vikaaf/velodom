// Корзина хранится в браузере (localStorage), пока пользователь не оформит заказ.
// Формат: [{ id: 1, size: 'M', color: 'чёрный', qty: 2 }, ...]
// size и color могут быть null, если товар добавили из каталога без выбора:
// на странице корзины им подставляются первый размер в наличии и первый цвет.

import { getBike } from './api.js';
import { variantPrices } from './utils.js';

const KEY = 'velodom-cart';
const SAVED_KEY = 'velodom-cart-saved'; // когда корзину меняли в последний раз
const PROMO_KEY = 'velodom-promo';
const MAX_AGE = 30 * 24 * 60 * 60 * 1000; // «Товары хранятся в корзине 30 дней»
export const MAX_QTY = 10;

export function getCart() {
  const savedAt = Number(localStorage.getItem(SAVED_KEY));
  if (savedAt && Date.now() - savedAt > MAX_AGE) {
    localStorage.removeItem(KEY);
  }
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return []; // в хранилище оказался мусор
  }
}

function saveCart(cart) {
  localStorage.setItem(KEY, JSON.stringify(cart));
  localStorage.setItem(SAVED_KEY, String(Date.now()));
  updateCartCount();
}

// одна и та же строка корзины: тот же велосипед, размер и цвет
const same = (a, b) => a.id === b.id && a.size === b.size && a.color === b.color;

// один и тот же велосипед разного размера или цвета — это разные строки корзины
export function addToCart(id, { size = null, color = null, qty = 1 } = {}) {
  const cart = getCart();
  const item = cart.find(entry => same(entry, { id, size, color }));
  if (item) {
    item.qty = Math.min(item.qty + qty, MAX_QTY);
  } else {
    cart.push({ id, size, color, qty });
  }
  saveCart(cart);
}

// заменяет всю корзину; одинаковые строки склеиваются
export function setCart(items) {
  const merged = [];
  for (const item of items) {
    const found = merged.find(entry => same(entry, item));
    if (found) {
      found.qty = Math.min(found.qty + item.qty, MAX_QTY);
    } else {
      merged.push({ ...item });
    }
  }
  saveCart(merged);
}

// меняет количество на delta (+1 или −1) и возвращает новое значение
export function changeQty(item, delta) {
  const cart = getCart();
  const entry = cart.find(e => same(e, item));
  if (!entry) return item.qty;
  entry.qty = Math.min(Math.max(entry.qty + delta, 0), MAX_QTY);
  if (entry.qty === 0) {
    saveCart(cart.filter(line => line !== entry));
    return 0;
  }
  saveCart(cart);
  return entry.qty;
}

export function removeItems(items) {
  saveCart(getCart().filter(entry => !items.some(item => same(entry, item))));
}

// какие строки корзины снял покупатель (по умолчанию отмечены все)
const UNSELECTED_KEY = 'velodom-cart-unselected';
export const lineKey = item => `${item.id}|${item.size}|${item.color}`;

export function getUnselected() {
  try {
    return new Set(JSON.parse(localStorage.getItem(UNSELECTED_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

export function setUnselected(keys) {
  localStorage.setItem(UNSELECTED_KEY, JSON.stringify([...keys]));
}

// строки, которые пойдут в заказ
export function selectedLines(lines) {
  const unselected = getUnselected();
  return lines.filter(({ item }) => !unselected.has(lineKey(item)));
}

export function clearCart() {
  localStorage.removeItem(UNSELECTED_KEY);
  localStorage.removeItem(KEY);
  localStorage.removeItem(SAVED_KEY);
  updateCartCount();
}

// число на кнопке «Корзина · N» в шапке
export function updateCartCount() {
  const count = getCart().reduce((sum, entry) => sum + entry.qty, 0);
  document.getElementById('cart-count').textContent = count;
}

// промокод хранится отдельно, чтобы он дошёл от корзины до оформления
export function getPromoCode() {
  return localStorage.getItem(PROMO_KEY);
}

export function setPromoCode(code) {
  if (code) localStorage.setItem(PROMO_KEY, code);
  else localStorage.removeItem(PROMO_KEY);
}

// Подгружает с сервера данные велосипедов из корзины и возвращает список
// [{ item: { id, size, color, qty }, bike: { ...данные из базы } }].
// Велосипеды, которых больше нет в базе (404), убираются из корзины.
export async function loadLines() {
  const cart = getCart();
  const bikes = new Map();
  await Promise.all([...new Set(cart.map(entry => entry.id))].map(async id => {
    try {
      bikes.set(id, await getBike(id));
    } catch (error) {
      if (error.status !== 404) throw error;
    }
  }));

  const items = cart.filter(entry => bikes.has(entry.id)).map(entry => {
    const bike = bikes.get(entry.id);
    const firstSize = bike.sizes.find(size => size.in_stock) ?? bike.sizes[0];
    return {
      ...entry,
      size: entry.size ?? firstSize?.frame_size ?? null,
      color: entry.color ?? bike.colors[0]?.name ?? null,
    };
  });

  if (JSON.stringify(items) !== JSON.stringify(cart)) {
    setCart(items);
  }
  return getCart().map(item => {
    const bike = bikes.get(item.id);
    const size = bike.sizes.find(row => row.frame_size === item.size);
    return { item, bike: { ...bike, ...variantPrices(bike, size) } };
  });
}

// Суммы заказа. Те же правила считает сервер, потому что ценам из браузера он не верит.
// subtotal — «Товары» по старым ценам, discount — скидки на товарах и промокод, total — к оплате.
export function calcTotals(lines, percent = 0) {
  const subtotal = lines.reduce((sum, { item, bike }) => sum + Math.max(bike.old_price ?? 0, bike.price) * item.qty, 0);
  const pricesSum = lines.reduce((sum, { item, bike }) => sum + bike.price * item.qty, 0);
  const discount = subtotal - pricesSum + Math.round(pricesSum * percent / 100);
  const count = lines.reduce((sum, { item }) => sum + item.qty, 0);
  return { count, subtotal, discount, total: subtotal - discount };
}
