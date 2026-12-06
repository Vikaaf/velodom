import { formatPrice, escapeHtml, plural } from '../utils.js';

export const TYPE_NAMES = {
  city: 'Городской',
  mountain: 'Горный',
  road: 'Шоссейный',
  kids: 'Детский',
  hybrid: 'Гибрид',
};

function badgeHtml(bike) {
  const label = { hit: 'Хит', new: 'Новинка' }[bike.badge];
  const percent = bike.old_price > bike.price ? Math.round((1 - bike.price / bike.old_price) * 100) : 0;
  if (!label && !percent) return '';
  return `<div class="bike-card__badges">
    ${label ? `<span class="bike-card__badge">${label}</span>` : ''}
    ${percent ? `<span class="bike-card__badge bike-card__badge--sale">−${percent}%</span>` : ''}
  </div>`;
}

// Карточка велосипеда из макета: фото, бренд и рейтинг, название, характеристики, цена, кнопка
export function bikeCard(bike, extra = '') {
  const specs = [
    TYPE_NAMES[bike.type],
    bike.frame_sizes ? `рама ${bike.frame_sizes}` : '',
    `${bike.speeds} ${plural(bike.speeds, ['скорость', 'скорости', 'скоростей'])}`,
    `${bike.wheel_size}″`,
  ].filter(Boolean).join(' · ');

  return `
    <article class="bike-card">
      <a class="bike-card__photo" href="#/bike/${bike.id}">
        <img src="${escapeHtml(bike.image)}" alt="${escapeHtml(bike.name)}" loading="lazy">
        ${badgeHtml(bike)}
      </a>
      <div class="bike-card__info">
        <div class="bike-card__meta">
          <span class="bike-card__brand">${escapeHtml(bike.brand)}</span>
        </div>
        <a class="bike-card__name" href="#/bike/${bike.id}">${escapeHtml(bike.name)}</a>
        <p class="bike-card__specs">${escapeHtml(specs)}</p>
        <p class="bike-card__price">
          ${formatPrice(bike.price)}
          ${bike.old_price ? `<s>${formatPrice(bike.old_price)}</s>` : ''}
        </p>
        ${extra}
      </div>
      <button class="btn btn--primary bike-card__btn" type="button" data-add-to-cart="${bike.id}">
        Добавить в корзину
      </button>
    </article>
  `;
}
