import { Router } from 'express';
import { db } from '../db/db.js';
import { variantPrices } from '../../frontend/js/utils.js';

const router = Router();
export const promoRouter = Router();

// промокоды: код → процент скидки на товары
const PROMOS = { VELO10: 10, WELCOME5: 5 };

const DELIVERY_METHODS = ['courier', 'pickup'];
const PAYMENT_METHODS = ['card', 'cash', 'sbp'];
const INTERVALS = ['10:00–14:00', '14:00–18:00', '18:00–22:00'];

// убираем пробелы по краям; пустое значение превращаем в пустую строку
const text = value => String(value ?? '').trim();

// GET /api/promo/VELO10 — проверка промокода: { code, percent } или 404
promoRouter.get('/:code', (req, res) => {
  const code = text(req.params.code).toUpperCase();
  if (!PROMOS[code]) {
    return res.status(404).json({ error: 'Такого промокода нет' });
  }
  res.json({ code, percent: PROMOS[code] });
});

// заготовки запросов: «?» — места для значений
const getBike = db.prepare('SELECT id, name, price, old_price FROM bikes WHERE id = ? AND archived = 0');
const getSize = db.prepare('SELECT in_stock, price, old_price FROM bike_sizes WHERE bike_id = ? AND frame_size = ?');
const getColor = db.prepare('SELECT 1 AS found FROM bike_colors WHERE bike_id = ? AND name = ?');
const insertOrder = db.prepare(`
  INSERT INTO orders (customer_name, phone, email, newsletter, delivery_method, address,
                      delivery_date, delivery_interval, courier_comment, payment_method,
                      recipient_name, recipient_phone, promo_code, subtotal, discount, total)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const insertItem = db.prepare(
  'INSERT INTO order_items (order_id, bike_id, frame_size, color, quantity, price) VALUES (?, ?, ?, ?, ?, ?)'
);

// POST /api/orders — создать заказ. Тело запроса:
// { items: [{ id, size, color, qty }], name, phone, email, newsletter,
//   deliveryMethod, city, street, house, building, apartment, entrance, comment, date, interval,
//   payment, recipientName, recipientPhone, promo }
router.post('/', (req, res) => {
  const b = req.body ?? {};
  const fail = message => res.status(400).json({ error: message });

  // 1. Проверяем данные покупателя
  const name = text(b.name);
  const phone = text(b.phone);
  const email = text(b.email);
  if (!/^[A-Za-zА-Яа-яЁё]{2,}([ '-][A-Za-zА-Яа-яЁё]+)*$/.test(name)) return fail('Укажите имя буквами');
  if (phone.replace(/\D/g, '').length !== 11) return fail('Укажите телефон полностью');
  if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) return fail('Укажите корректный email');

  if (text(b.recipientName) || text(b.recipientPhone)) {
    if (!/^[A-Za-zА-Яа-яЁё]{2,}([ '-][A-Za-zА-Яа-яЁё]+)*$/.test(text(b.recipientName))) return fail('Укажите имя получателя');
    if (text(b.recipientPhone).replace(/\D/g, '').length !== 11) return fail('Укажите телефон получателя полностью');
  }

  // 2. Получение: курьер или самовывоз
  const deliveryMethod = text(b.deliveryMethod);
  if (!DELIVERY_METHODS.includes(deliveryMethod)) return fail('Выберите способ получения');

  let address = null;
  let deliveryDate = null;
  let deliveryInterval = null;
  if (deliveryMethod === 'courier') {
    const city = text(b.city);
    const street = text(b.street);
    const house = text(b.house);
    if (!/^(?=.*[А-Яа-яЁё]{2})[А-Яа-яЁё .\-]+$/.test(city)) return fail('Укажите город буквами');
    if (!/^(?=.*[А-Яа-яЁё]{2})[А-Яа-яЁё0-9 .\-]+$/.test(street)) return fail('Укажите улицу');
    if (!/^\d{1,4}[А-Яа-я]?(\/\d{1,3})?$/.test(house)) return fail('Укажите номер дома');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text(b.date))) return fail('Выберите дату доставки');
    if (!INTERVALS.includes(text(b.interval))) return fail('Выберите интервал доставки');

    address = [
      `г. ${city}`, `ул. ${street}`, `д. ${house}`,
      text(b.building) && `корп. ${text(b.building)}`,
      text(b.apartment) && `кв. ${text(b.apartment)}`,
      text(b.entrance) && `подъезд ${text(b.entrance)}`,
    ].filter(Boolean).join(', ');
    deliveryDate = text(b.date);
    deliveryInterval = text(b.interval);
  }

  // 3. Оплата
  const payment = text(b.payment);
  if (!PAYMENT_METHODS.includes(payment)) return fail('Выберите способ оплаты');

  // 4. Товары. Цены берём из базы, а не из браузера: присланным ценам верить нельзя
  if (!Array.isArray(b.items) || b.items.length === 0 || b.items.length > 30) {
    return fail('Корзина пуста');
  }
  const lines = [];
  for (const item of b.items) {
    const bike = getBike.get(Number(item?.id));
    if (!bike) return fail('Один из товаров больше не продаётся');

    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) return fail('Количество должно быть от 1 до 10');

    const size = text(item.size);
    const sizeRow = size ? getSize.get(bike.id, size) : null;
    if (!sizeRow) return fail(`Выберите размер для «${bike.name}»`);
    if (!sizeRow.in_stock) return fail(`Размер ${size} у «${bike.name}» закончился`);

    const color = text(item.color) || null;
    if (color && !getColor.get(bike.id, color)) return fail(`Такого цвета у «${bike.name}» нет`);

    lines.push({ bike: { ...bike, ...variantPrices(bike, sizeRow) }, size, color, qty });
  }

  // 5. Считаем суммы
  // subtotal — «Товары» по старым ценам, discount — скидки на товарах и промокод, total — к оплате
  const promoCode = text(b.promo).toUpperCase();
  if (promoCode && !PROMOS[promoCode]) return fail('Такого промокода нет');

  const subtotal = lines.reduce((sum, l) => sum + Math.max(l.bike.old_price ?? 0, l.bike.price) * l.qty, 0);
  const pricesSum = lines.reduce((sum, l) => sum + l.bike.price * l.qty, 0);
  const promoDiscount = promoCode ? Math.round(pricesSum * PROMOS[promoCode] / 100) : 0;
  const discount = subtotal - pricesSum + promoDiscount;
  const total = subtotal - discount;

  // 6. Сохраняем заказ и его строки одной транзакцией: либо всё, либо ничего
  db.exec('BEGIN');
  try {
    const { lastInsertRowid: orderId } = insertOrder.run(
      name, phone, email, b.newsletter ? 1 : 0, deliveryMethod, address,
      deliveryDate, deliveryInterval, text(b.comment) || null, payment,
      text(b.recipientName) || null, text(b.recipientPhone) || null,
      promoCode || null, subtotal, discount, total
    );
    for (const l of lines) {
      insertItem.run(orderId, l.bike.id, l.size, l.color, l.qty, l.bike.price);
    }
    db.exec('COMMIT');
    res.status(201).json({ id: Number(orderId), total });
  } catch (error) {
    db.exec('ROLLBACK');
    console.error('Не удалось сохранить заказ:', error.message);
    res.status(500).json({ error: 'Не удалось оформить заказ, попробуйте ещё раз' });
  }
});

export default router;
