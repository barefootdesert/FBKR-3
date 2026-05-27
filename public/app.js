/* ============================================================
   Vinyl Vault — клиентская логика
   Объединяет наработки практических работ №13–17:
     №13 — Service Worker и работа с localStorage
     №14 — Web App Manifest (подключается в index.html)
     №15 — App Shell + динамическая навигация (fetch /content/*)
     №16 — Socket.IO + подписка на push-уведомления
     №17 — Напоминания с указанием даты/времени и кнопкой "Отложить"
   ============================================================ */

/* ---------- Каталог товаров (источник данных)
   Стилистика карточек заимствована у plastinka.com:
   country / label, genre, pressing (Оригинал/Переиздание + год пресса),
   condition (NM/EX+/SS — конверт/диск), скидки.
*/
const PRODUCTS = [
    {
        id: 1, type: 'vinyl', artist: 'Pink Floyd', title: 'The Dark Side of the Moon', year: 1973,
        country: 'Великобритания', label: 'Harvest', genre: 'Прог / Арт-рок',
        pressing: 'Оригинал', condition: 'NM/EX+',
        price: 6890, oldPrice: null, stock: 4,
        sleeve: '#0a0a0a', accent: '#e63946'
    },
    {
        id: 2, type: 'vinyl', artist: 'Led Zeppelin', title: 'Led Zeppelin IV', year: 1971,
        country: 'Германия', label: 'Atlantic', genre: 'Хард Рок',
        pressing: 'Переиздание', repressYear: '14', condition: 'SS/SS',
        price: 5290, oldPrice: 6590, stock: 3,
        sleeve: '#6b3410', accent: '#f4c542'
    },
    {
        id: 3, type: 'vinyl', artist: 'The Beatles', title: 'Abbey Road', year: 1969,
        country: 'Япония', label: 'Apple', genre: 'Рок',
        pressing: 'Переиздание', repressYear: '76', condition: 'EX+/EX+',
        price: 8490, oldPrice: null, stock: 0,
        sleeve: '#f5f1ea', accent: '#1a1a1a'
    },
    {
        id: 4, type: 'vinyl', artist: 'David Bowie', title: 'The Rise and Fall of Ziggy Stardust', year: 1972,
        country: 'Европа', label: 'RCA / Parlophone', genre: 'Гламрок',
        pressing: 'Переиздание', repressYear: '17', condition: 'SS/SS',
        price: 5890, oldPrice: null, stock: 5,
        sleeve: '#2a1a4a', accent: '#ff6b35'
    },
    {
        id: 5, type: 'vinyl', artist: 'Miles Davis', title: 'Kind of Blue', year: 1959,
        country: 'Европа', label: 'Columbia / Legacy', genre: 'Джаз',
        pressing: 'Переиздание', repressYear: '23', condition: 'SS/SS',
        price: 4390, oldPrice: 5490, stock: 6,
        sleeve: '#1a3a5c', accent: '#d4af37'
    },
    {
        id: 6, type: 'vinyl', artist: 'Joy Division', title: 'Unknown Pleasures', year: 1979,
        country: 'Великобритания', label: 'Factory', genre: 'Пост-панк',
        pressing: 'Переиздание', repressYear: '20', condition: 'NM/NM',
        price: 4990, oldPrice: null, stock: 2,
        sleeve: '#0a0a0a', accent: '#ffffff'
    },
    {
        id: 7, type: 'vinyl', artist: 'Виктор Цой и группа Кино', title: 'Группа Крови', year: 1988,
        country: 'СССР', label: 'Мелодия', genre: 'Русский рок',
        pressing: 'Переиздание', repressYear: '90', condition: 'EX+/EX+',
        price: 2890, oldPrice: null, stock: 7,
        sleeve: '#8b0000', accent: '#f4c542'
    },
    {
        id: 8, type: 'vinyl', artist: 'Daft Punk', title: 'Random Access Memories', year: 2013,
        country: 'Европа', label: 'Columbia / Daft Life', genre: 'Электроника',
        pressing: 'Оригинал', condition: 'SS/SS',
        price: 7590, oldPrice: 9490, stock: 4,
        sleeve: '#1a1a1a', accent: '#d4af37'
    },

    /* --- CD --- */
    {
        id: 9, type: 'cd', artist: 'Nirvana', title: 'Nevermind', year: 1991,
        country: 'Европа', label: 'DGC', genre: 'Гранж',
        pressing: 'Переиздание', repressYear: '11', condition: 'Запечатан',
        price: 1890, oldPrice: null, stock: 12,
        sleeve: '#1a73c4', accent: '#f4c542'
    },
    {
        id: 10, type: 'cd', artist: 'Radiohead', title: 'OK Computer', year: 1997,
        country: 'Европа', label: 'Parlophone', genre: 'Инди / Альтернатива',
        pressing: 'Оригинал', condition: 'EX/EX',
        price: 1490, oldPrice: 1890, stock: 8,
        sleeve: '#e8e8e8', accent: '#c84b31'
    },
    {
        id: 11, type: 'cd', artist: 'Tame Impala', title: 'Currents', year: 2015,
        country: 'Европа', label: 'Universal', genre: 'Психоделик',
        pressing: 'Оригинал', condition: 'Запечатан',
        price: 1690, oldPrice: null, stock: 9,
        sleeve: '#ff6b9d', accent: '#0a0a0a'
    },
    {
        id: 12, type: 'cd', artist: 'Arctic Monkeys', title: 'AM', year: 2013,
        country: 'Великобритания', label: 'Domino', genre: 'Инди / Альтернатива',
        pressing: 'Оригинал', condition: 'NM',
        price: 1390, oldPrice: null, stock: 5,
        sleeve: '#0a0a0a', accent: '#ffffff'
    },

    /* --- Кассеты --- */
    {
        id: 13, type: 'cassette', artist: 'The Cure', title: 'Disintegration', year: 1989,
        country: 'Великобритания', label: 'Fiction', genre: 'Готик-рок',
        pressing: 'Оригинал', condition: 'EX+/EX',
        price: 1690, oldPrice: null, stock: 0,
        sleeve: '#2a2a4a', accent: '#c084fc'
    },
    {
        id: 14, type: 'cassette', artist: 'Depeche Mode', title: 'Violator', year: 1990,
        country: 'Германия', label: 'Mute', genre: 'Синти-поп',
        pressing: 'Оригинал', condition: 'NM/EX+',
        price: 1990, oldPrice: null, stock: 3,
        sleeve: '#1a1a1a', accent: '#dc2626'
    },
    {
        id: 15, type: 'cassette', artist: 'Кино', title: 'Чёрный альбом', year: 1990,
        country: 'СССР', label: 'Мороз Рекордс', genre: 'Русский рок',
        pressing: 'Переиздание', repressYear: '92', condition: 'EX/EX',
        price: 890, oldPrice: 1290, stock: 2,
        sleeve: '#0a0a0a', accent: '#f4c542'
    },

    /* --- Книги о музыкантах --- */
    {
        id: 16, type: 'book', artist: 'Стивен Дэвис', title: 'Молот богов. Сага о Led Zeppelin', year: 1985,
        country: 'Россия', label: 'АСТ', genre: 'Биография',
        pressing: 'Издание', repressYear: '19', condition: 'Новая',
        price: 1290, oldPrice: null, stock: 6,
        sleeve: '#6b3410', accent: '#f4c542'
    },
    {
        id: 17, type: 'book', artist: 'Кит Ричардс', title: 'Жизнь', year: 2010,
        country: 'Россия', label: 'Corpus', genre: 'Автобиография',
        pressing: 'Издание', repressYear: '15', condition: 'Новая',
        price: 990, oldPrice: 1390, stock: 4,
        sleeve: '#2a1a1a', accent: '#dc2626'
    },
    {
        id: 18, type: 'book', artist: 'Марк Льюисон', title: 'Tune In: The Beatles. Все эти годы', year: 2013,
        country: 'Россия', label: 'Эксмо', genre: 'Биография',
        pressing: 'Издание', repressYear: '20', condition: 'Новая',
        price: 2490, oldPrice: null, stock: 5,
        sleeve: '#e8e8e8', accent: '#1a1a1a'
    },
    {
        id: 19, type: 'book', artist: 'Александр Кушнир', title: '100 магнитоальбомов советского рока', year: 1999,
        country: 'Россия', label: 'Крафт+', genre: 'История музыки',
        pressing: 'Переиздание', repressYear: '17', condition: 'Новая',
        price: 1690, oldPrice: null, stock: 3,
        sleeve: '#8b0000', accent: '#f4c542'
    },

    /* --- Аксессуары (как у plastinka) --- */
    {
        id: 20, type: 'accessory', artist: 'Goka', title: 'Щётка двойная (вельвет и карбон)', year: null,
        country: 'Япония', label: 'Goka', genre: 'Уход за винилом',
        pressing: '', condition: 'Новая',
        price: 1390, oldPrice: null, stock: 15,
        sleeve: '#c9c4b8', accent: '#1a1a1a'
    },
    {
        id: 21, type: 'accessory', artist: 'Внутренние конверты', title: 'Антистатические (25 шт.)', year: null,
        country: 'Россия', label: 'Vinyl Vault', genre: 'Хранение',
        pressing: '', condition: 'Новые',
        price: 290, oldPrice: null, stock: 50,
        sleeve: '#ebe4d6', accent: '#1a1a1a'
    },
    {
        id: 22, type: 'accessory', artist: 'Слипмат', title: 'Пингвин (фетр, 3 мм)', year: null,
        country: 'Россия', label: 'Vinyl Vault', genre: 'Аксессуар',
        pressing: '', condition: 'Новый',
        price: 1290, oldPrice: 1590, stock: 8,
        sleeve: '#1a1a1a', accent: '#ffffff'
    },
    {
        id: 23, type: 'accessory', artist: 'Пакеты внешние', title: 'Плотные 150 мкн (10 шт.)', year: null,
        country: 'Германия', label: 'Vinyl Vault', genre: 'Хранение',
        pressing: '', condition: 'Новые',
        price: 390, oldPrice: null, stock: 25,
        sleeve: '#ebe4d6', accent: '#8b8378'
    }
];

const TYPE_LABELS = {
    vinyl: 'LP / винил',
    cd: 'CD',
    cassette: 'Кассета',
    book: 'Книга',
    accessory: 'Аксессуар'
};

/* ---------- VAPID public key (Практика №16) ----------
   Загружается с сервера через /vapid-public-key. Заполняется в bootstrap().
*/
let VAPID_PUBLIC_KEY = '';

/* ---------- Состояние клиента ---------- */
const state = {
    cart: loadFromStorage('vv-cart', []),
    reminders: loadFromStorage('vv-reminders', []),
    auth: loadFromStorage('vv-auth', null),
    currentFilter: 'all',
    currentPage: 'catalog'
};

const contentDiv = document.getElementById('app-content');
const navButtons = document.querySelectorAll('.nav-btn');
const cartCounter = document.getElementById('cart-counter');
const onlineStatus = document.getElementById('online-status');
const authLoginBtn = document.getElementById('auth-login-btn');
const authRegisterBtn = document.getElementById('auth-register-btn');
const authLogoutBtn = document.getElementById('auth-logout-btn');
const userGreeting = document.getElementById('user-greeting');

/* ============================================================
   Утилиты для localStorage (Практика №13)
   ============================================================ */
function loadFromStorage(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch (_) {
        return fallback;
    }
}
function saveToStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

/* ============================================================
   App Shell — динамическая загрузка контента (Практика №15)
   ============================================================ */
async function loadContent(page) {
    state.currentPage = page;
    setActiveNav(page);

    try {
        const response = await fetch(`/content/${page}.html`);
        if (!response.ok) throw new Error('Сеть недоступна');
        contentDiv.innerHTML = await response.text();
    } catch (err) {
        console.warn('Не удалось загрузить страницу, использую офлайн-заглушку:', err);
        try {
            const fallback = await fetch('/content/offline.html');
            contentDiv.innerHTML = await fallback.text();
        } catch {
            contentDiv.innerHTML = '<p class="empty-state">Не удалось загрузить контент.</p>';
        }
        return;
    }

    if (page === 'catalog')   initCatalogPage();
    if (page === 'cart')      initCartPage();
    if (page === 'reminders') initRemindersPage();
    if (page === 'guide')     initGuidePage();
    if (page === 'login')     initLoginPage();
    if (page === 'register')  initRegisterPage();

    bindPageLinks();
}

function bindPageLinks() {
    document.querySelectorAll('[data-go-page]').forEach(btn => {
        btn.addEventListener('click', () => loadContent(btn.dataset.goPage));
    });
}

function initGuidePage() {
    document.querySelectorAll('.guide-toc a[href^="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = document.querySelector(link.getAttribute('href'));
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

function setActiveNav(page) {
    const authPages = ['login', 'register'];
    navButtons.forEach(btn => {
        btn.classList.toggle('is-active', !authPages.includes(page) && btn.dataset.page === page);
    });
}

navButtons.forEach(btn => {
    btn.addEventListener('click', () => loadContent(btn.dataset.page));
});

document.querySelectorAll('[data-foot-page]').forEach(a => {
    a.addEventListener('click', (e) => {
        e.preventDefault();
        loadContent(a.dataset.footPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
});

document.querySelectorAll('[data-go-page]').forEach(a => {
    a.addEventListener('click', (e) => {
        e.preventDefault();
        loadContent(a.dataset.goPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
});

/* ============================================================
   Каталог
   ============================================================ */
function initCatalogPage() {
    renderCatalog();
    document.querySelectorAll('#catalog-filters .filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            state.currentFilter = btn.dataset.filter;
            document.querySelectorAll('#catalog-filters .filter-btn')
                .forEach(b => b.classList.toggle('is-active', b === btn));
            renderCatalog();
        });
    });
}

function renderCatalog() {
    const main = document.getElementById('catalog-sections');
    if (!main) return;

    const filter = state.currentFilter;
    let items = filter === 'all' ? PRODUCTS : PRODUCTS.filter(p => p.type === filter);

    if (filter === 'all') {
        const newArrivals = items.filter(p => p.type !== 'accessory' && p.stock > 0).slice(0, 8);
        const onSale = items.filter(p => p.oldPrice && p.stock > 0);
        const accessories = items.filter(p => p.type === 'accessory');
        const rest = items.filter(p => p.type !== 'accessory' && !newArrivals.includes(p) && !onSale.includes(p));

        main.innerHTML = `
            ${renderSection('Новые поступления', `${newArrivals.length} шт. за 3 дня`, newArrivals)}
            ${onSale.length ? renderSection('Скидки недели', `${onSale.length} шт.`, onSale) : ''}
            ${rest.length ? renderSection('Из коллекции', `${rest.length} шт.`, rest) : ''}
            ${accessories.length ? renderSection('Аксессуары', `${accessories.length} шт.`, accessories) : ''}
        `;
    } else {
        const label = filterLabel(filter);
        main.innerHTML = renderSection(label, `${items.length} шт.`, items);
    }

    main.querySelectorAll('.btn-add').forEach(btn =>
        btn.addEventListener('click', () => addToCart(Number(btn.dataset.id))));
    main.querySelectorAll('.btn-remind').forEach(btn =>
        btn.addEventListener('click', () => quickRemindFromCatalog(Number(btn.dataset.remindId))));
}

function filterLabel(filter) {
    return {
        vinyl: 'Виниловые пластинки',
        cd: 'Компакт-диски',
        cassette: 'Аудиокассеты',
        book: 'Книги о музыке',
        accessory: 'Аксессуары'
    }[filter] || 'Каталог';
}

function renderSection(title, meta, items) {
    if (items.length === 0) return '';
    return `
        <section class="catalog-section">
            <h2 class="section-title">
                ${escapeHtml(title)}
                <span class="section-meta">| ${escapeHtml(meta)}</span>
                <span class="section-bar"></span>
            </h2>
            <div class="product-grid">
                ${items.map(renderProductCard).join('')}
            </div>
        </section>
    `;
}

function renderProductCard(p) {
    const cover = renderCoverSVG(p);
    const discount = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    const pressingText = p.pressing
        ? (p.repressYear ? `${p.pressing} '${p.repressYear}` : p.pressing)
        : '';
    const conditionText = p.condition ? p.condition : '';

    const titleHtml = p.type === 'accessory'
        ? `<div class="product-artist">${escapeHtml(p.artist)}</div>
           <p class="product-title">${escapeHtml(p.title)}</p>`
        : `<div class="product-artist">${escapeHtml(p.artist)}</div>
           <p class="product-title">${escapeHtml(p.title)}${p.year ? ` <span class="year">'${String(p.year).slice(-2)}</span>` : ''}</p>`;

    const action = p.stock > 0
        ? `<button class="btn-add" data-id="${p.id}">В корзину</button>`
        : `<button class="btn-remind" data-remind-id="${p.id}">Напомнить</button>`;

    const priceBlock = p.oldPrice
        ? `<div class="product-price-block">
              <span class="product-price-old">${formatPrice(p.oldPrice)}</span>
              <span class="product-price product-price--sale">${formatPrice(p.price)}</span>
           </div>`
        : `<div class="product-price-block">
              <span class="product-price">${formatPrice(p.price)}</span>
           </div>`;

    return `
        <article class="product-card">
            <div class="product-cover">
                ${cover}
                <span class="product-tag">${escapeHtml(TYPE_LABELS[p.type])}</span>
                ${discount ? `<span class="product-discount-badge">−${discount}%</span>` : ''}
                ${p.stock === 0 ? '<div class="product-oos-overlay">Sold out</div>' : ''}
            </div>
            <div class="product-info">
                ${titleHtml}
                <div class="product-meta">
                    <span class="meta-line"><span class="country">${escapeHtml(p.country)}</span> / <span class="label">${escapeHtml(p.label)}</span></span>
                    <span class="meta-line genre">${escapeHtml(p.genre)}</span>
                    ${pressingText ? `<span class="meta-line pressing">${escapeHtml(pressingText)}</span>` : ''}
                    ${conditionText ? `<span class="meta-line condition">${escapeHtml(conditionText)}</span>` : ''}
                </div>
                <div class="product-bottom">
                    ${priceBlock}
                    ${action}
                </div>
            </div>
        </article>
    `;
}

/* SVG-обложка для пластинки/CD/кассеты/книги/аксессуара. */
function renderCoverSVG(p) {
    const sleeve = p.sleeve || '#1a1a1a';
    const accent = p.accent || '#f4c542';
    const initials = (p.artist || '?')
        .split(/\s+/)
        .slice(0, 3)
        .map(w => w.charAt(0).toUpperCase())
        .join('');

    if (p.type === 'cd') {
        return `
            <svg class="vinyl-art" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <rect width="200" height="200" fill="${sleeve}"/>
                <text x="100" y="40" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="14" font-weight="700" letter-spacing="2">CD</text>
                <circle cx="100" cy="115" r="62" fill="#e8e8e8" stroke="${accent}" stroke-width="1.5"/>
                <circle cx="100" cy="115" r="56" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="0.5"/>
                <circle cx="100" cy="115" r="48" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="0.5"/>
                <circle cx="100" cy="115" r="40" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="0.5"/>
                <circle cx="100" cy="115" r="22" fill="${accent}"/>
                <circle cx="100" cy="115" r="6" fill="${sleeve}"/>
                <text x="100" y="190" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="13" font-weight="700">${escapeHtml(initials)}</text>
            </svg>
        `;
    }

    if (p.type === 'cassette') {
        return `
            <svg class="vinyl-art" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <rect width="200" height="200" fill="${sleeve}"/>
                <rect x="30" y="55" width="140" height="90" rx="6" fill="#1a1a1a" stroke="${accent}" stroke-width="1.5"/>
                <rect x="42" y="70" width="116" height="36" fill="${accent}"/>
                <text x="100" y="92" text-anchor="middle" fill="${sleeve}" font-family="Georgia, serif" font-size="12" font-weight="700">${escapeHtml(initials)}</text>
                <circle cx="68" cy="125" r="12" fill="#0a0a0a" stroke="${accent}" stroke-width="1"/>
                <circle cx="68" cy="125" r="4" fill="${accent}"/>
                <circle cx="132" cy="125" r="12" fill="#0a0a0a" stroke="${accent}" stroke-width="1"/>
                <circle cx="132" cy="125" r="4" fill="${accent}"/>
                <rect x="80" y="121" width="40" height="8" fill="#0a0a0a"/>
                <text x="100" y="170" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="10" letter-spacing="1.5">CASSETTE</text>
            </svg>
        `;
    }

    if (p.type === 'book') {
        return `
            <svg class="vinyl-art" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <rect width="200" height="200" fill="#ebe4d6"/>
                <rect x="36" y="22" width="128" height="156" fill="${sleeve}"/>
                <rect x="36" y="22" width="14" height="156" fill="rgba(0,0,0,0.18)"/>
                <line x1="60" y1="58" x2="156" y2="58" stroke="${accent}" stroke-width="0.8"/>
                <text x="108" y="80" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="16" font-weight="700" letter-spacing="1">${escapeHtml(initials)}</text>
                <line x1="60" y1="92" x2="156" y2="92" stroke="${accent}" stroke-width="0.5" opacity="0.6"/>
                <text x="108" y="120" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="9" letter-spacing="2" opacity="0.85">BIOGRAPHY</text>
                <line x1="60" y1="155" x2="156" y2="155" stroke="${accent}" stroke-width="0.5" opacity="0.6"/>
            </svg>
        `;
    }

    if (p.type === 'accessory') {
        return `
            <svg class="vinyl-art" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <rect width="200" height="200" fill="${sleeve}"/>
                <circle cx="100" cy="100" r="60" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="3 4" opacity="0.6"/>
                <text x="100" y="106" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="18" font-weight="700">${escapeHtml(initials)}</text>
                <text x="100" y="180" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="10" letter-spacing="2" opacity="0.8">ACCESSORY</text>
            </svg>
        `;
    }

    // Винил (по умолчанию)
    return `
        <svg class="vinyl-art" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="200" height="200" fill="${sleeve}"/>
            <circle cx="100" cy="100" r="80" fill="#0a0a0a"/>
            <circle cx="100" cy="100" r="78" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="0.5"/>
            <circle cx="100" cy="100" r="72" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="0.5"/>
            <circle cx="100" cy="100" r="64" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="0.5"/>
            <circle cx="100" cy="100" r="56" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="0.5"/>
            <circle cx="100" cy="100" r="48" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="0.5"/>
            <circle cx="100" cy="100" r="40" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="0.5"/>
            <circle cx="100" cy="100" r="28" fill="${accent}"/>
            <text x="100" y="104" text-anchor="middle" fill="${sleeve}" font-family="Georgia, serif" font-size="11" font-weight="700">${escapeHtml(initials)}</text>
            <circle cx="100" cy="100" r="4" fill="${sleeve}"/>
        </svg>
    `;
}

function formatPrice(v) {
    return v.toLocaleString('ru-RU') + ' ₽';
}

/* ============================================================
   Корзина (Практика №13 — localStorage, Практика №16 — WebSocket)
   ============================================================ */
function addToCart(productId) {
    const product = PRODUCTS.find(p => p.id === productId);
    if (!product) return;
    const existing = state.cart.find(item => item.id === productId);
    if (existing) {
        existing.qty += 1;
    } else {
        state.cart.push({
            id: product.id, artist: product.artist, title: product.title,
            type: product.type, price: product.price, qty: 1,
            sleeve: product.sleeve, accent: product.accent, year: product.year
        });
    }
    saveToStorage('vv-cart', state.cart);
    updateCartCounter();
    if (state.currentPage === 'cart') renderCart();

    socket?.emit('cartActivity', {
        artist: product.artist, title: product.title, type: TYPE_LABELS[product.type]
    });

    showToast('Добавлено в корзину', `${product.artist} — ${product.title}`, 'success');
}

function removeFromCart(productId) {
    state.cart = state.cart.filter(item => item.id !== productId);
    saveToStorage('vv-cart', state.cart);
    updateCartCounter();
    renderCart();
}

function changeQty(productId, delta) {
    const item = state.cart.find(i => i.id === productId);
    if (!item) return;
    item.qty = Math.max(1, item.qty + delta);
    saveToStorage('vv-cart', state.cart);
    renderCart();
}

function updateCartCounter() {
    const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
    cartCounter.textContent = count;
}

function initCartPage() { renderCart(); }

function renderCart() {
    const container = document.getElementById('cart-container');
    if (!container) return;

    if (state.cart.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="ico">∅</div>
                <p>В корзине пока пусто.</p>
                <p>Вы можете добавить позиции из <a href="#" id="back-to-catalog" style="color:var(--accent); text-decoration:underline;">каталога</a>.</p>
            </div>`;
        document.getElementById('back-to-catalog').addEventListener('click', (e) => {
            e.preventDefault();
            loadContent('catalog');
        });
        return;
    }

    const total = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const FREE_DELIVERY = 5000;
    const left = FREE_DELIVERY - total;
    const hint = left > 0
        ? `<div class="shipping-hint">Дополните корзину на <strong>${formatPrice(left)}</strong> и получите бесплатную доставку.</div>`
        : `<div class="shipping-hint shipping-hint--free">Ура! У вас бесплатная доставка по всей России.</div>`;

    container.innerHTML = `
        <ul class="cart-list">
            ${state.cart.map(item => {
                const product = PRODUCTS.find(p => p.id === item.id) || item;
                const cover = renderCoverSVG(product);
                return `
                    <li class="cart-item">
                        <div class="cart-item-cover">${cover}</div>
                        <div class="cart-item-meta">
                            <p class="cart-item-artist">${escapeHtml(item.artist)}</p>
                            <p class="cart-item-title">${escapeHtml(item.title)}${item.year ? ` '${String(item.year).slice(-2)}` : ''}</p>
                            <span class="cart-item-tag">${escapeHtml(TYPE_LABELS[item.type])}</span>
                        </div>
                        <div class="cart-qty">
                            <button data-qty-dec="${item.id}">−</button>
                            <span class="qty-value">${item.qty}</span>
                            <button data-qty-inc="${item.id}">+</button>
                        </div>
                        <span class="cart-line-price">${formatPrice(item.price * item.qty)}</span>
                        <button class="cart-remove" data-remove="${item.id}" title="Удалить">×</button>
                    </li>
                `;
            }).join('')}
        </ul>
        <div class="cart-summary">
            <div>
                <div class="cart-total-label">Итого к оплате</div>
                <div class="cart-total">${formatPrice(total)}</div>
                ${hint}
            </div>
            <button class="btn-checkout" id="checkout-btn">Оформить заказ</button>
        </div>
    `;

    container.querySelectorAll('[data-qty-dec]').forEach(b =>
        b.addEventListener('click', () => changeQty(Number(b.dataset.qtyDec), -1)));
    container.querySelectorAll('[data-qty-inc]').forEach(b =>
        b.addEventListener('click', () => changeQty(Number(b.dataset.qtyInc), +1)));
    container.querySelectorAll('[data-remove]').forEach(b =>
        b.addEventListener('click', () => removeFromCart(Number(b.dataset.remove))));

    document.getElementById('checkout-btn').addEventListener('click', () => {
        showToast('Заказ принят', `На сумму ${formatPrice(total)}. Спасибо!`, 'success');
        state.cart = [];
        saveToStorage('vv-cart', state.cart);
        updateCartCounter();
        renderCart();
    });
}

/* ============================================================
   Напоминания / Виниловый оракул (Практика №17)
   ============================================================ */
function initRemindersPage() {
    const select = document.getElementById('reminder-product');
    if (select) {
        select.innerHTML = '<option value="">— любая пластинка —</option>' +
            PRODUCTS.filter(p => p.type !== 'accessory')
                    .map(p => `<option value="${p.id}">${escapeHtml(p.artist)} — ${escapeHtml(p.title)}</option>`)
                    .join('');
    }

    const form = document.getElementById('reminder-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = document.getElementById('reminder-text').value.trim();
        const datetime = document.getElementById('reminder-time').value;
        const productId = Number(document.getElementById('reminder-product').value) || null;

        if (!text || !datetime) return;

        const timestamp = new Date(datetime).getTime();
        if (timestamp <= Date.now()) {
            showToast('Ошибка', 'Дата напоминания должна быть в будущем', 'alert');
            return;
        }

        const reminder = {
            id: Date.now(),
            text,
            productId,
            reminderTime: timestamp,
            status: 'scheduled'
        };
        state.reminders.push(reminder);
        saveToStorage('vv-reminders', state.reminders);

        socket?.emit('newReminder', { id: reminder.id, text: reminder.text, reminderTime: reminder.reminderTime });

        form.reset();
        renderReminders();
        showToast('Оракул запомнил', `«${reminder.text}» · ${new Date(timestamp).toLocaleString('ru-RU')}`, 'success');
    });

    renderReminders();
}

function quickRemindFromCatalog(productId) {
    const product = PRODUCTS.find(p => p.id === productId);
    if (!product) return;

    loadContent('reminders').then(() => {
        setTimeout(() => {
            const textInput = document.getElementById('reminder-text');
            const selectEl  = document.getElementById('reminder-product');
            if (textInput) textInput.value = `Поступление: ${product.artist} — ${product.title}`;
            if (selectEl)  selectEl.value = String(product.id);
        }, 50);
    });
}

function renderReminders() {
    const list = document.getElementById('reminders-list');
    if (!list) return;
    if (state.reminders.length === 0) {
        list.innerHTML = '<li class="empty-state"><div class="ico">∽</div><p>Оракул ещё не получил запросов.</p></li>';
        return;
    }
    state.reminders.sort((a, b) => a.reminderTime - b.reminderTime);
    list.innerHTML = state.reminders.map(r => {
        const date = new Date(r.reminderTime);
        const isPast = r.reminderTime <= Date.now();
        const status = isPast
            ? '<span class="item-status item-status--fired">Отправлено</span>'
            : '<span class="item-status">Запланировано</span>';
        return `
            <li class="reminder-item">
                <div>
                    <div class="item-text">${escapeHtml(r.text)}</div>
                    <div class="item-time">${date.toLocaleString('ru-RU')}</div>
                </div>
                ${status}
                <button class="cart-remove" data-del-reminder="${r.id}" title="Удалить">×</button>
            </li>`;
    }).join('');

    list.querySelectorAll('[data-del-reminder]').forEach(b => {
        b.addEventListener('click', () => {
            const id = Number(b.dataset.delReminder);
            state.reminders = state.reminders.filter(r => r.id !== id);
            saveToStorage('vv-reminders', state.reminders);
            renderReminders();
        });
    });
}

/* ============================================================
   Toast-уведомления (визуальное представление событий WebSocket)
   ============================================================ */
function showToast(title, body, variant = 'info') {
    const wrap = document.getElementById('toast-container');
    if (!wrap) return;
    const toast = document.createElement('div');
    toast.className = `toast toast--${variant}`;
    toast.innerHTML = `<div class="toast-title">${escapeHtml(title)}</div><div class="toast-body">${escapeHtml(body)}</div>`;
    wrap.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

/* ============================================================
   Socket.IO (Практика №16)
   ============================================================ */
let socket;
function initSocket() {
    socket = io({ transports: ['websocket', 'polling'] });

    socket.on('connect', () => console.log('[socket] connected:', socket.id));
    socket.on('disconnect', () => console.log('[socket] disconnected'));

    socket.on('cartActivity', (data) => {
        showToast('Кто-то добавил', `${data.artist} — ${data.title}`, 'info');
    });

    socket.on('newReminderAck', (data) => {
        console.log('[socket] reminder accepted by server:', data);
    });

    socket.on('restock', (data) => {
        showToast('Новое поступление', `${data.title}`, 'success');
    });
}

/* ============================================================
   Push-уведомления (Практики №16-17)
   ============================================================ */
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
}

async function subscribeToPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        alert('Push-уведомления не поддерживаются этим браузером.');
        return false;
    }
    if (!VAPID_PUBLIC_KEY) {
        alert('Серверный VAPID-ключ ещё не загружен. Подождите секунду и попробуйте снова.');
        return false;
    }
    try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        });
        await fetch('/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(subscription)
        });
        console.log('[push] subscribed');
        return true;
    } catch (err) {
        console.error('[push] subscribe error:', err);
        alert('Не удалось подписаться на уведомления: ' + err.message);
        return false;
    }
}

async function unsubscribeFromPush() {
    if (!('serviceWorker' in navigator)) return;
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
        await fetch('/unsubscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: subscription.endpoint })
        });
        await subscription.unsubscribe();
        console.log('[push] unsubscribed');
    }
}

function bindPushButtons(registration) {
    const enableBtn  = document.getElementById('enable-push');
    const disableBtn = document.getElementById('disable-push');
    if (!enableBtn || !disableBtn) return;

    registration.pushManager.getSubscription().then(sub => {
        if (sub) {
            enableBtn.style.display = 'none';
            disableBtn.style.display = 'inline-flex';
        }
    });

    enableBtn.addEventListener('click', async () => {
        if (Notification.permission === 'denied') {
            alert('Уведомления запрещены. Разрешите их в настройках браузера.');
            return;
        }
        if (Notification.permission === 'default') {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') return;
        }
        const ok = await subscribeToPush();
        if (ok) {
            enableBtn.style.display = 'none';
            disableBtn.style.display = 'inline-flex';
            showToast('Подписка оформлена', 'Будем присылать новости о пополнении каталога', 'success');
        }
    });

    disableBtn.addEventListener('click', async () => {
        await unsubscribeFromPush();
        disableBtn.style.display = 'none';
        enableBtn.style.display = 'inline-flex';
        showToast('Подписка отменена', 'Уведомления больше не приходят', 'info');
    });
}

/* ============================================================
   Service Worker (Практика №13)
   ============================================================ */
async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('[sw] registered:', registration.scope);
        bindPushButtons(registration);
    } catch (err) {
        console.error('[sw] registration failed:', err);
    }
}

/* ============================================================
   Аутентификация (вход / регистрация)
   ============================================================ */
function getAuthToken() {
    return state.auth?.token || null;
}

function setAuthSession(session) {
    state.auth = session;
    if (session) saveToStorage('vv-auth', session);
    else localStorage.removeItem('vv-auth');
    updateAuthUI();
}

async function authFetch(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }
    return fetch(url, { ...options, headers });
}

function updateAuthUI() {
    const user = state.auth?.user;
    const loggedIn = Boolean(user);

    if (authLoginBtn) authLoginBtn.style.display = loggedIn ? 'none' : 'inline-flex';
    if (authRegisterBtn) authRegisterBtn.style.display = loggedIn ? 'none' : 'inline-flex';
    if (authLogoutBtn) authLogoutBtn.style.display = loggedIn ? 'inline-flex' : 'none';
    if (userGreeting) {
        if (loggedIn) {
            userGreeting.textContent = `${user.firstName} ${user.lastName}`;
            userGreeting.style.display = 'inline';
        } else {
            userGreeting.style.display = 'none';
        }
    }
}

function bindAuthControls() {
    authLoginBtn?.addEventListener('click', () => loadContent('login'));
    authRegisterBtn?.addEventListener('click', () => loadContent('register'));
    authLogoutBtn?.addEventListener('click', logout);
}

async function restoreSession() {
    if (!state.auth?.token) {
        updateAuthUI();
        return;
    }
    updateAuthUI();
    if (!navigator.onLine) return;

    try {
        const res = await authFetch('/api/auth/me');
        if (!res.ok) throw new Error('session expired');
        const user = await res.json();
        setAuthSession({ token: state.auth.token, user });
    } catch (_) {
        setAuthSession(null);
    }
}

async function login(email, password) {
    const res = await authFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Ошибка входа');
    setAuthSession({ token: data.token, user: data.user });
    return data.user;
}

async function register(payload) {
    const res = await authFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Ошибка регистрации');
    setAuthSession({ token: data.token, user: data.user });
    return data.user;
}

async function logout() {
    try {
        if (getAuthToken()) {
            await authFetch('/api/auth/logout', { method: 'POST' });
        }
    } catch (_) { /* offline — просто чистим локально */ }
    setAuthSession(null);
    showToast('Вы вышли', 'До скорой встречи в Vinyl Vault', 'info');
    loadContent('catalog');
}

function initLoginPage() {
    const form = document.getElementById('login-form');
    const errorEl = document.getElementById('login-error');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorEl.style.display = 'none';
        const submitBtn = form.querySelector('.auth-submit');
        submitBtn.disabled = true;

        try {
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            const user = await login(email, password);
            showToast('Добро пожаловать', `${user.firstName}, вы вошли в аккаунт`, 'success');
            loadContent('catalog');
        } catch (err) {
            errorEl.textContent = err.message;
            errorEl.style.display = 'block';
        } finally {
            submitBtn.disabled = false;
        }
    });
}

function initRegisterPage() {
    const form = document.getElementById('register-form');
    const errorEl = document.getElementById('register-error');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorEl.style.display = 'none';

        const firstName = document.getElementById('register-first-name').value.trim();
        const lastName = document.getElementById('register-last-name').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;
        const passwordConfirm = document.getElementById('register-password-confirm').value;

        if (password !== passwordConfirm) {
            errorEl.textContent = 'Пароли не совпадают';
            errorEl.style.display = 'block';
            return;
        }

        const submitBtn = form.querySelector('.auth-submit');
        submitBtn.disabled = true;

        try {
            const user = await register({ email, password, firstName, lastName });
            showToast('Аккаунт создан', `Добро пожаловать, ${user.firstName}!`, 'success');
            loadContent('catalog');
        } catch (err) {
            errorEl.textContent = err.message;
            errorEl.style.display = 'block';
        } finally {
            submitBtn.disabled = false;
        }
    });
}

/* ============================================================
   Индикатор online/offline
   ============================================================ */
function updateOnlineStatus() {
    if (navigator.onLine) {
        onlineStatus.textContent = '● online';
        onlineStatus.classList.remove('status-pill--offline');
    } else {
        onlineStatus.textContent = '● offline';
        onlineStatus.classList.add('status-pill--offline');
    }
}

/* ============================================================
   Bootstrap
   ============================================================ */
async function bootstrap() {
    updateCartCounter();
    updateOnlineStatus();
    bindAuthControls();
    updateAuthUI();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    try {
        const res = await fetch('/vapid-public-key');
        if (res.ok) {
            const data = await res.json();
            VAPID_PUBLIC_KEY = data.publicKey || '';
        }
    } catch (err) {
        console.warn('[vapid] не удалось получить публичный ключ (offline?)', err);
    }

    await restoreSession();
    initSocket();
    registerServiceWorker();
    loadContent('catalog');
}

bootstrap();
