// Тестовые данные каталога «Велодом».
// Фото взяты из макета: 4 снимка на разные типы велосипедов, лежат в frontend/images/bikes.
// Названия моделей и цены частично взяты из макета, остальное придумано для проверки фильтров и опроса.

// Типовые размеры рам взрослых велосипедов и рост, которому они подходят
const XS = { frame_size: 'XS', min_height: 135, max_height: 152 };
const S = { frame_size: 'S', min_height: 150, max_height: 163 };
const M = { frame_size: 'M', min_height: 160, max_height: 175 };
const L = { frame_size: 'L', min_height: 172, max_height: 186 };
const XL = { frame_size: 'XL', min_height: 183, max_height: 200 };

// Цвета для образцов на странице товара и для вопроса опроса о цвете
const black = { name: 'чёрный', color_group: 'black', hex: '#1E1E1E' };
const white = { name: 'белый', color_group: 'white', hex: '#F2F2F2' };
const graphite = { name: 'графит', color_group: 'gray', hex: '#4A4D52' };
const darkGreen = { name: 'тёмно-зелёный', color_group: 'green', hex: '#2F4A3A' };
const blue = { name: 'синий', color_group: 'blue', hex: '#2456A6' };
const red = { name: 'красный', color_group: 'red', hex: '#C62F2F' };
const yellow = { name: 'жёлтый', color_group: 'yellow', hex: '#F2C230' };
const orange = { name: 'оранжевый', color_group: 'orange', hex: '#E9752B' };
const pink = { name: 'розовый', color_group: 'pink', hex: '#E58BB0' };
const mint = { name: 'мятный', color_group: 'green', hex: '#8FD3B6' };
const cream = { name: 'кремовый', color_group: 'white', hex: '#EFE6D2' };

const catalog = [
  {
    sku: 'ALP-2932-26', name: 'Alpine 29 3.2', brand: 'Alpine', type: 'mountain',
    description: 'Лёгкий горный найнер для быстрых городских маршрутов, лесных троп и первых серьёзных трейлов. Воздушная вилка, 24 скорости и уверенные гидравлические тормоза.',
    price: 56490, old_price: 62900, wheel_size: 29, speeds: 24, gender: 'unisex', age_group: 'adult',
    model_year: 2026, weight: 13.6, rating: 4.8, badge: 'hit', popularity: 98,
    sizes: [{ ...S, in_stock: 1 }, { ...M, min_height: 168, max_height: 178, in_stock: 1 }, { ...L, in_stock: 1 }, { ...XL, in_stock: 0 }],
    colors: [darkGreen, graphite, black],
    images: ['/images/bikes/mtb-green.jpg'],
    specs: [
      ['Общие', 'Тип', 'Горный велосипед'],
      ['Общие', 'Назначение', 'Трейл, кросс-кантри'],
      ['Общие', 'Модельный год', '2026'],
      ['Общие', 'Вес', '13,6 кг'],
      ['Рама и амортизация', 'Материал рамы', 'Алюминий 6061'],
      ['Рама и амортизация', 'Геометрия', 'Трейл, умеренно спортивная посадка'],
      ['Рама и амортизация', 'Вилка', 'Воздушная, настраивается под вес'],
      ['Рама и амортизация', 'Ход вилки', '100 мм, блокировка'],
      ['Трансмиссия', 'Количество скоростей', '24'],
      ['Трансмиссия', 'Задний переключатель', 'Shimano Altus'],
      ['Трансмиссия', 'Передний переключатель', 'Shimano Tourney'],
      ['Трансмиссия', 'Кассета', '8 звёзд, 11–32T'],
      ['Тормоза', 'Тип', 'Дисковые гидравлические'],
      ['Тормоза', 'Модель', 'Tektro HD-M275'],
      ['Колеса', 'Диаметр', '29″'],
      ['Колеса', 'Обода', 'Weinmann U28, двойные'],
      ['Колеса', 'Покрышки', '29 × 2,25″'],
      ['Компоненты', 'Руль', 'Алюминий, 720 мм'],
      ['Компоненты', 'Вынос', 'Алюминий, 70 мм'],
      ['Компоненты', 'Педали', 'Платформенные, композит'],
      ['Габариты и комплектация', 'Максимальная нагрузка', '120 кг'],
      ['Габариты и комплектация', 'Комплектация', 'Велосипед, педали, инструкция, отражатели'],
    ],
  },
  {
    sku: 'STL-NAV500-26', name: 'Stels Navigator 500', brand: 'Stels', type: 'mountain',
    description: 'Надёжный горный хардтейл для первых поездок за город: 21 скорость, пружинная вилка и простая комплектация, которую легко обслуживать.',
    price: 29990, old_price: 34500, wheel_size: 27.5, speeds: 21, gender: 'unisex', age_group: 'adult',
    model_year: 2025, weight: 15.2, rating: 4.6, badge: 'hit', popularity: 95,
    sizes: [{ ...S, in_stock: 1 }, { ...M, in_stock: 1 }, { ...L, in_stock: 1 }],
    colors: [black, blue, red],
    images: ['/images/bikes/mtb-graphite.jpg'],
    specs: [
      ['Общие', 'Назначение', 'Прогулки, лёгкое бездорожье'],
      ['Общие', 'Вес', '15,2 кг'],
      ['Рама и амортизация', 'Материал рамы', 'Сталь'],
      ['Рама и амортизация', 'Вилка', 'Пружинная, 80 мм'],
      ['Трансмиссия', 'Количество скоростей', '21'],
      ['Тормоза', 'Тип', 'Дисковые механические'],
      ['Колеса', 'Диаметр', '27,5″'],
    ],
  },
  {
    sku: 'FWD-APA29-26', name: 'Forward Apache 29 3.2', brand: 'Forward', type: 'mountain',
    description: 'Горный велосипед на 29-дюймовых колёсах с широким диапазоном передач для подъёмов и затяжных спусков.',
    price: 48700, old_price: null, wheel_size: 29, speeds: 24, gender: 'male', age_group: 'adult',
    model_year: 2026, weight: 14.1, rating: 4.7, badge: 'new', popularity: 80,
    sizes: [{ ...M, in_stock: 1 }, { ...L, in_stock: 1 }, { ...XL, in_stock: 1 }],
    colors: [graphite, orange],
    images: ['/images/bikes/mtb-green.jpg'],
    specs: [
      ['Общие', 'Назначение', 'Трейл'],
      ['Общие', 'Вес', '14,1 кг'],
      ['Рама и амортизация', 'Материал рамы', 'Алюминий'],
      ['Рама и амортизация', 'Вилка', 'Пружинно-масляная, 100 мм'],
      ['Трансмиссия', 'Количество скоростей', '24'],
      ['Тормоза', 'Тип', 'Дисковые гидравлические'],
      ['Колеса', 'Диаметр', '29″'],
    ],
  },
  {
    sku: 'FWD-SPT29-26', name: 'Forward Sport Trail 29', brand: 'Forward', type: 'mountain',
    description: 'Доступный горный велосипед для активных прогулок по лесу и парку.',
    price: 42990, old_price: 48700, wheel_size: 29, speeds: 18, gender: 'unisex', age_group: 'adult',
    model_year: 2025, weight: 14.8, rating: 4.4, badge: null, popularity: 60,
    sizes: [{ ...M, in_stock: 1 }, { ...L, in_stock: 0 }],
    colors: [blue, black],
    images: ['/images/bikes/mtb-graphite.jpg'],
    specs: [
      ['Общие', 'Вес', '14,8 кг'],
      ['Рама и амортизация', 'Материал рамы', 'Алюминий'],
      ['Трансмиссия', 'Количество скоростей', '18'],
      ['Тормоза', 'Тип', 'Дисковые механические'],
      ['Колеса', 'Диаметр', '29″'],
    ],
  },
  {
    sku: 'MER-CRW20-26', name: 'Merida Crossway 20', brand: 'Merida', type: 'hybrid',
    description: 'Гибрид для города и загородных дорог: прямая посадка, 24 скорости, амортизационная вилка с блокировкой.',
    price: 54900, old_price: null, wheel_size: 28, speeds: 24, gender: 'unisex', age_group: 'adult',
    model_year: 2026, weight: 13.9, rating: 4.9, badge: 'new', popularity: 85,
    sizes: [{ ...S, in_stock: 1 }, { ...M, in_stock: 1 }, { ...L, in_stock: 1 }],
    colors: [graphite, white],
    images: ['/images/bikes/hybrid-silver.jpg'],
    specs: [
      ['Общие', 'Назначение', 'Город, загородные дороги'],
      ['Общие', 'Вес', '13,9 кг'],
      ['Рама и амортизация', 'Материал рамы', 'Алюминий'],
      ['Рама и амортизация', 'Вилка', 'Пружинная, 63 мм, блокировка'],
      ['Трансмиссия', 'Количество скоростей', '24'],
      ['Тормоза', 'Тип', 'Дисковые гидравлические'],
      ['Колеса', 'Диаметр', '28″'],
    ],
  },
  {
    sku: 'MER-CRW20W-26', name: 'Merida Crossway 20 Lady', brand: 'Merida', type: 'hybrid',
    description: 'Женская версия гибрида с заниженной рамой, широким седлом и рулём меньшей ширины.',
    price: 54900, old_price: 56490, wheel_size: 28, speeds: 24, gender: 'female', age_group: 'adult',
    model_year: 2026, weight: 13.7, rating: 4.8, badge: null, popularity: 70,
    sizes: [{ ...XS, in_stock: 1 }, { ...S, in_stock: 1 }, { ...M, in_stock: 1 }],
    colors: [mint, white],
    images: ['/images/bikes/hybrid-silver.jpg'],
    specs: [
      ['Общие', 'Вес', '13,7 кг'],
      ['Рама и амортизация', 'Материал рамы', 'Алюминий, заниженная'],
      ['Трансмиссия', 'Количество скоростей', '24'],
      ['Тормоза', 'Тип', 'Дисковые гидравлические'],
      ['Колеса', 'Диаметр', '28″'],
      ['Компоненты', 'Седло', 'Женское, широкое'],
    ],
  },
  {
    sku: 'FWD-A94-26', name: 'Forward A9.4', brand: 'Forward', type: 'hybrid',
    description: 'Универсальный гибрид для смешанных маршрутов: город, дача и лёгкое бездорожье.',
    price: 34500, old_price: null, wheel_size: 28, speeds: 21, gender: 'unisex', age_group: 'adult',
    model_year: 2025, weight: 14.5, rating: 4.5, badge: null, popularity: 55,
    sizes: [{ ...M, in_stock: 1 }, { ...L, in_stock: 1 }],
    colors: [black, darkGreen],
    images: ['/images/bikes/hybrid-silver.jpg'],
    specs: [
      ['Общие', 'Вес', '14,5 кг'],
      ['Трансмиссия', 'Количество скоростей', '21'],
      ['Тормоза', 'Тип', 'Ободные V-brake'],
      ['Колеса', 'Диаметр', '28″'],
    ],
  },
  {
    sku: 'SHZ-GOAV-26', name: 'Shulz Goa V', brand: 'Shulz', type: 'city',
    description: 'Компактный складной городской велосипед: помещается в багажник и лифт, 7 скоростей для ежедневных поездок.',
    price: 29990, old_price: null, wheel_size: 20, speeds: 7, gender: 'unisex', age_group: 'adult',
    model_year: 2026, weight: 12.4, rating: 4.7, badge: 'hit', popularity: 90,
    sizes: [{ frame_size: 'S', min_height: 150, max_height: 190, in_stock: 1 }],
    colors: [cream, black, yellow],
    images: ['/images/bikes/folding-cream.jpg'],
    specs: [
      ['Общие', 'Назначение', 'Город, складной'],
      ['Общие', 'Вес', '12,4 кг'],
      ['Рама и амортизация', 'Материал рамы', 'Алюминий, складная'],
      ['Трансмиссия', 'Количество скоростей', '7'],
      ['Тормоза', 'Тип', 'Ободные V-brake'],
      ['Колеса', 'Диаметр', '20″'],
    ],
  },
  {
    sku: 'STL-NAV300-26', name: 'Stels Navigator 300 Lady', brand: 'Stels', type: 'city',
    description: 'Городской велосипед с низкой рамой, корзиной и крыльями. Удобно садиться в юбке и возить покупки.',
    price: 20000, old_price: 23900, wheel_size: 28, speeds: 3, gender: 'female', age_group: 'adult',
    model_year: 2025, weight: 16.0, rating: 4.5, badge: null, popularity: 65,
    sizes: [{ ...S, in_stock: 1 }, { ...M, in_stock: 1 }],
    colors: [pink, white, mint],
    images: ['/images/bikes/folding-cream.jpg'],
    specs: [
      ['Общие', 'Вес', '16 кг'],
      ['Трансмиссия', 'Количество скоростей', '3, планетарная втулка'],
      ['Тормоза', 'Тип', 'Ободной + ножной'],
      ['Колеса', 'Диаметр', '28″'],
      ['Габариты и комплектация', 'Комплектация', 'Корзина, крылья, багажник'],
    ],
  },
  {
    sku: 'ALT-CITY7-26', name: 'Altair City 28 7', brand: 'Altair', type: 'city',
    description: 'Простой городской велосипед с прямой посадкой и семью скоростями.',
    price: 22500, old_price: null, wheel_size: 28, speeds: 7, gender: 'male', age_group: 'adult',
    model_year: 2025, weight: 15.5, rating: 4.3, badge: null, popularity: 40,
    sizes: [{ ...M, in_stock: 1 }, { ...L, in_stock: 1 }, { ...XL, in_stock: 1 }],
    colors: [black, blue],
    images: ['/images/bikes/hybrid-silver.jpg'],
    specs: [
      ['Общие', 'Вес', '15,5 кг'],
      ['Трансмиссия', 'Количество скоростей', '7'],
      ['Тормоза', 'Тип', 'Ободные V-brake'],
      ['Колеса', 'Диаметр', '28″'],
    ],
  },
  {
    sku: 'GNT-CAR4-26', name: 'Giant Contend AR 4', brand: 'Giant', type: 'road',
    description: 'Шоссейный велосипед с выносливой геометрией для длинных дистанций и ровного асфальта.',
    price: 96900, old_price: 106390, wheel_size: 28, speeds: 16, gender: 'unisex', age_group: 'adult',
    model_year: 2026, weight: 10.2, rating: 4.9, badge: 'new', popularity: 75,
    sizes: [{ ...M, in_stock: 1 }, { ...L, in_stock: 1 }],
    colors: [graphite, red],
    images: ['/images/bikes/hybrid-silver.jpg'],
    specs: [
      ['Общие', 'Назначение', 'Шоссе, дальние поездки'],
      ['Общие', 'Вес', '10,2 кг'],
      ['Рама и амортизация', 'Материал рамы', 'Алюминий ALUXX'],
      ['Рама и амортизация', 'Вилка', 'Карбон, жёсткая'],
      ['Трансмиссия', 'Количество скоростей', '16'],
      ['Тормоза', 'Тип', 'Дисковые механические'],
      ['Колеса', 'Диаметр', '28″ (700c)'],
    ],
  },
  {
    sku: 'STL-ROAD16-26', name: 'Stels Road 16', brand: 'Stels', type: 'road',
    description: 'Недорогой шоссейный велосипед для тех, кто хочет попробовать скоростное катание.',
    price: 49900, old_price: null, wheel_size: 28, speeds: 16, gender: 'unisex', age_group: 'adult',
    model_year: 2025, weight: 11.3, rating: 4.4, badge: null, popularity: 35,
    sizes: [{ ...S, in_stock: 1 }, { ...M, in_stock: 1 }, { ...L, in_stock: 1 }],
    colors: [white, black],
    images: ['/images/bikes/hybrid-silver.jpg'],
    specs: [
      ['Общие', 'Вес', '11,3 кг'],
      ['Трансмиссия', 'Количество скоростей', '16'],
      ['Тормоза', 'Тип', 'Ободные клещевые'],
      ['Колеса', 'Диаметр', '28″ (700c)'],
    ],
  },
  {
    sku: 'FWD-TEEN24-26', name: 'Forward Twister 24', brand: 'Forward', type: 'mountain',
    description: 'Подростковый горный велосипед на 24-дюймовых колёсах с облегчённой рамой.',
    price: 20000, old_price: 22500, wheel_size: 24, speeds: 18, gender: 'unisex', age_group: 'teen',
    model_year: 2026, weight: 13.0, rating: 4.6, badge: null, popularity: 50,
    sizes: [{ frame_size: '13″', min_height: 130, max_height: 155, in_stock: 1 }],
    colors: [blue, orange, black],
    images: ['/images/bikes/mtb-graphite.jpg'],
    specs: [
      ['Общие', 'Вес', '13 кг'],
      ['Трансмиссия', 'Количество скоростей', '18'],
      ['Тормоза', 'Тип', 'Ободные V-brake'],
      ['Колеса', 'Диаметр', '24″'],
    ],
  },
  {
    sku: 'STL-PIL24G-26', name: 'Stels Pilot 24 Girl', brand: 'Stels', type: 'city',
    description: 'Лёгкий велосипед для девочек-подростков, с крыльями и подножкой.',
    price: 17900, old_price: null, wheel_size: 24, speeds: 6, gender: 'female', age_group: 'teen',
    model_year: 2025, weight: 13.4, rating: 4.5, badge: null, popularity: 38,
    sizes: [{ frame_size: '12″', min_height: 125, max_height: 150, in_stock: 1 }],
    colors: [pink, mint],
    images: ['/images/bikes/folding-cream.jpg'],
    specs: [
      ['Общие', 'Вес', '13,4 кг'],
      ['Трансмиссия', 'Количество скоростей', '6'],
      ['Колеса', 'Диаметр', '24″'],
    ],
  },
  {
    sku: 'KID-1412-26', name: 'Kids 1412', brand: 'Stels', type: 'kids',
    description: 'Первый велосипед для ребёнка 4–6 лет: одна скорость, ножной тормоз и съёмные боковые колёса.',
    price: 7400, old_price: null, wheel_size: 16, speeds: 1, gender: 'unisex', age_group: 'kids',
    model_year: 2026, weight: 8.5, rating: 4.8, badge: 'hit', popularity: 88,
    sizes: [{ frame_size: '14″', min_height: 100, max_height: 125, in_stock: 1 }],
    colors: [red, blue, pink, yellow],
    images: ['/images/bikes/folding-cream.jpg'],
    specs: [
      ['Общие', 'Возраст', '4–6 лет'],
      ['Общие', 'Вес', '8,5 кг'],
      ['Трансмиссия', 'Количество скоростей', '1'],
      ['Тормоза', 'Тип', 'Ножной + ручной задний'],
      ['Колеса', 'Диаметр', '16″'],
      ['Габариты и комплектация', 'Комплектация', 'Боковые колёса, звонок'],
    ],
  },
  {
    sku: 'KID-2006-26', name: 'Kids Junior 20', brand: 'Forward', type: 'kids',
    description: 'Детский велосипед на 20-дюймовых колёсах с 6 скоростями для детей 7–10 лет.',
    price: 11410, old_price: 12900, wheel_size: 20, speeds: 6, gender: 'unisex', age_group: 'kids',
    model_year: 2026, weight: 10.6, rating: 4.7, badge: null, popularity: 62,
    sizes: [{ frame_size: '11″', min_height: 115, max_height: 140, in_stock: 1 }],
    colors: [orange, mint, black],
    images: ['/images/bikes/mtb-graphite.jpg'],
    specs: [
      ['Общие', 'Возраст', '7–10 лет'],
      ['Общие', 'Вес', '10,6 кг'],
      ['Трансмиссия', 'Количество скоростей', '6'],
      ['Колеса', 'Диаметр', '20″'],
    ],
  },
];

export const bikes = catalog.map(bike => {
  const step = bike.price < 25000 ? 400 : bike.price < 40000 ? 700 : bike.price < 70000 ? 1000 : 1500;
  return {
    ...bike,
    sizes: bike.sizes.map((size, index) => {
      const adjustment = index * step;
      return {
        ...size,
        price: adjustment,
      };
    }),
  };
});
