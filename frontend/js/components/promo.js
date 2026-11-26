// Поле промокода: одно и то же в корзине и на странице оформления.
import { getPromo } from '../api.js';
import { getPromoCode, setPromoCode } from '../cart.js';
import { escapeHtml } from '../utils.js';

// промокод, сохранённый раньше, проверяем на сервере ещё раз: { code, percent } или null
export async function loadPromo() {
  const code = getPromoCode();
  if (!code) return null;
  try {
    return await getPromo(code);
  } catch (error) {
    if (error.status === 404) setPromoCode(null);
    return null;
  }
}

// promo — применённый промокод (или null), message — { text, ok } под полем.
// inForm = true, если поле лежит внутри другой формы (форма в форме не бывает),
// тогда вместо отдельной формы рисуем обычный блок, а кнопка не отправляет форму.
export function promoHtml(promo, message, inForm = false) {
  const tag = inForm ? 'div' : 'form';
  return `
    <${tag} class="promo" data-promo-form>
      <div class="promo__row">
        <input class="promo__input" name="code" type="text" placeholder="Введите промокод"
               value="${promo ? escapeHtml(promo.code) : ''}" ${promo ? 'readonly' : ''} autocomplete="off">
        <button class="btn btn--outline promo__btn" type="${inForm ? 'button' : 'submit'}" data-promo-apply>
          ${promo ? 'Убрать' : 'Применить'}
        </button>
      </div>
      ${message?.text ? `<p class="promo__message ${message.ok ? 'is-ok' : 'is-error'}">${escapeHtml(message.text)}</p>` : ''}
    </${tag}>
  `;
}

// обработка промокода (block — форма или блок с полем); возвращает новое состояние { promo, message }
export async function submitPromo(block, promo) {
  if (promo) {
    setPromoCode(null);
    return { promo: null, message: null };
  }
  const code = block.querySelector('[name="code"]').value.trim().toUpperCase();
  if (!code) {
    return { promo: null, message: { text: 'Введите промокод', ok: false } };
  }
  try {
    const found = await getPromo(code);
    setPromoCode(found.code);
    return { promo: found, message: { text: `Промокод применён: скидка ${found.percent}%`, ok: true } };
  } catch (error) {
    const text = error.status === 404 ? 'Такого промокода нет' : 'Не удалось проверить промокод, попробуйте ещё раз';
    return { promo: null, message: { text, ok: false } };
  }
}
