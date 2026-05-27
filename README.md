# Vinyl Vault — Музыкальный магазин (PWA)

Итоговый проект по **Практическим работам №13–17** по дисциплине
«Фронтенд и бэкенд разработка (Часть 2 из 2)».

Vinyl Vault — это веб-приложение музыкального магазина (винил, CD, кассеты,
книги о музыкантах) с офлайн-режимом, поддержкой установки как нативного
приложения, реал-тайм событиями через WebSocket и push-уведомлениями
с возможностью отложить (snooze) прямо из системного уведомления.

Дополнительно есть **гид для новичков** со шкалой состояния пластинок
(SS / NM / EX+ / VG …) и правилами ухода за виниловой коллекцией.

---

## Соответствие технологий и практических работ

Ниже расписано, **какая технология из какой практической работы** использована.

### Практическая работа №13 — Service Worker

Использованы:

- **Регистрация Service Worker** через `navigator.serviceWorker.register('/sw.js')`
  — [`public/app.js`](public/app.js) (функция `registerServiceWorker`).
- **Событие `install`** + предварительное кэширование App Shell (HTML, CSS, JS,
  Chota CDN, иконки, страницы `/content/*.html`) — [`public/sw.js`](public/sw.js).
- **Событие `activate`** + очистка устаревших кэшей по версии (`vv-static-v1`).
- **Событие `fetch`** с гибридной стратегией:
  - Cache First для статики;
  - Network First для динамического контента (`/content/*`);
  - офлайн-fallback на `/content/offline.html` и `/index.html` при `navigate`.
- **Сохранение данных в `localStorage`** — корзина (`vv-cart`) и список
  напоминаний (`vv-reminders`) полностью офлайн-доступны.

### Практическая работа №14 — Web App Manifest

Использованы:

- Файл **[`public/manifest.json`](public/manifest.json)** с обязательными полями:
  `name`, `short_name`, `start_url`, `scope`, `display: standalone`,
  `background_color`, `theme_color`, `description`, `orientation`, `icons`.
- **Подключение манифеста** в `<head>` через `<link rel="manifest">` —
  [`public/index.html`](public/index.html).
- **Мета-теги для мобильных платформ**:
  `mobile-web-app-capable`, `apple-mobile-web-app-capable`,
  `apple-mobile-web-app-status-bar-style`, `theme-color`, `apple-touch-icon`.
- **Иконки нескольких размеров** в формате SVG (`192×192`, `512×512`) и
  отдельная **maskable**-иконка — [`public/icons/`](public/icons/).
- **PWA-shortcuts** для быстрого перехода в Каталог и Корзину
  (поле `shortcuts` в манифесте).
- Service Worker **кэширует** manifest и иконки, чтобы установка работала офлайн.

### Практическая работа №15 — HTTPS + App Shell

Использованы:

- **App Shell-архитектура**: статический каркас (шапка, навигация, футер) в
  [`public/index.html`](public/index.html), а контент страниц подгружается
  динамически через `fetch('/content/<page>.html')` — функция `loadContent` в
  [`public/app.js`](public/app.js).
- **Отдельные HTML-фрагменты** для страниц:
  [`catalog.html`](public/content/catalog.html),
  [`cart.html`](public/content/cart.html),
  [`reminders.html`](public/content/reminders.html),
  [`about.html`](public/content/about.html),
  [`offline.html`](public/content/offline.html).
- **Кэш-стратегии в SW**:
  - статика — Cache First (`vv-static-v1`);
  - `/content/*` — Network First с фолбеком в кэш (`vv-dynamic-v1`);
- **Поддержка HTTPS** в сервере: если в папке `certs/` лежат
  `localhost.pem` и `localhost-key.pem`, сервер автоматически поднимается
  через `https.createServer` — см. [`server.js`](server.js). Сертификаты
  можно сгенерировать через `mkcert` (см. ниже).
- **Skeleton-loading** показывается в App Shell, пока загружается контент.

### Практическая работа №16 — WebSocket + Push

Использованы:

- **Socket.IO** (сервер: [`server.js`](server.js), клиент: подключается через
  CDN в [`public/index.html`](public/index.html)).
  - Клиент эмитит `cartActivity` при добавлении товара в корзину;
  - сервер ретранслирует событие остальным клиентам — в правом верхнем углу
    появляется toast «Кто-то добавил товар».
- **VAPID-ключи** генерируются автоматически при первом запуске сервера и
  сохраняются в `vapid.json`. Можно перегенерировать через `npm run vapid`.
- **Подписка/отписка на push** через `pushManager.subscribe` и
  кнопки «Включить уведомления» / «Отключить уведомления» в шапке —
  функции `subscribeToPush` / `unsubscribeFromPush` в
  [`public/app.js`](public/app.js).
- **Эндпоинты сервера** `/subscribe`, `/unsubscribe`, `/vapid-public-key` —
  [`server.js`](server.js).
- **Обработчик `push`** в [`public/sw.js`](public/sw.js) с показом системного
  уведомления через `self.registration.showNotification`.
- **CORS** и `body-parser` для приёма JSON-подписок.

### Практическая работа №17 — Детализация Push (snooze)

Использованы:

- **Форма создания напоминаний** с полями текст + `datetime-local` + связанный
  товар — [`public/content/reminders.html`](public/content/reminders.html).
- **Уникальный `id` и поле `reminder` (timestamp)** в структуре напоминаний,
  сохраняются в `localStorage` под ключом `vv-reminders` — `app.js`.
- **Планирование push на сервере** через `setTimeout` и хранилище
  `const reminders = new Map()` — обработчик события `newReminder` в
  [`server.js`](server.js).
- **Действие «Отложить на 5 минут»** в системном уведомлении:
  - в `sw.js` для push с `reminderId` подключаются `options.actions`;
  - обработчик `notificationclick` ловит `event.action === 'snooze'` и шлёт
    `POST /snooze?reminderId=...` на сервер;
  - сервер сбрасывает `clearTimeout` и устанавливает новый таймер на
    +5 минут — эндпоинт `/snooze` в [`server.js`](server.js).
- **Очистка завершённых напоминаний** из `Map` после отправки.
- **Действие «Открыть магазин»** во втором button уведомления, открывает
  существующее окно через `clients.matchAll` или создаёт новое.

---

## Структура проекта

```
music-store/
├── server.js                  # Express + Socket.IO + web-push
├── package.json
├── README.md
├── vapid.json                 # генерируется автоматически (в .gitignore)
├── certs/                     # сертификаты mkcert (опционально, в .gitignore)
└── public/
    ├── index.html             # App Shell
    ├── app.js                 # клиентская логика
    ├── style.css              # стили
    ├── sw.js                  # Service Worker
    ├── manifest.json          # Web App Manifest
    ├── icons/
    │   ├── favicon.svg
    │   ├── icon-192.svg
    │   ├── icon-512.svg
    │   └── icon-maskable.svg
    └── content/
        ├── catalog.html       # каталог товаров
        ├── cart.html          # корзина
        ├── reminders.html     # напоминания о поступлениях («Виниловый оракул»)
        ├── guide.html         # гид для новичков (классификация SS/NM/EX+ и уход)
        ├── about.html         # о магазине
        └── offline.html       # офлайн-заглушка
```

---

## Запуск

### 1. Установка зависимостей

```bash
cd music-store
npm install
```

### 2. Запуск сервера

```bash
npm start
```

Сервер поднимется на <http://localhost:3001>. При первом запуске
автоматически сгенерируются и сохранятся VAPID-ключи в `vapid.json`.

### 3. (Опционально) HTTPS через mkcert

Для полноценной работы Service Worker и Push-уведомлений на не-localhost
адресах нужен HTTPS:

```bash
# установить mkcert (Linux)
sudo apt install libnss3-tools
curl -JLO "https://dl.filippo.io/mkcert/latest?for=linux/amd64"
chmod +x mkcert-v*-linux-amd64
sudo mv mkcert-v*-linux-amd64 /usr/local/bin/mkcert
mkcert -install

# сгенерировать сертификат для localhost
mkdir -p certs && cd certs
mkcert localhost 127.0.0.1 ::1
mv localhost+2.pem      localhost.pem
mv localhost+2-key.pem  localhost-key.pem
```

После этого `npm start` автоматически поднимет сервер на
`https://localhost:3001`.

### 4. Проверка PWA-возможностей

1. Откройте <http://localhost:3001> в Chrome / Edge.
2. **DevTools → Application → Service Workers** — SW должен быть `activated`.
3. **DevTools → Application → Manifest** — манифест должен быть распознан.
4. **DevTools → Application → Cache Storage** — два кэша: `vv-static-v1` и
   `vv-dynamic-v1`.
5. В адресной строке появится кнопка **«Установить»** — приложение откроется
   в отдельном окне.
6. **DevTools → Network → Offline** — обновите страницу, всё должно работать.

### 5. Проверка WebSocket и Push

1. Откройте магазин в **двух вкладках**.
2. В одной нажмите **«Включить уведомления»**, разрешите push в браузере.
3. В другой вкладке добавьте товар в корзину — в первой появится toast
   «Кто-то добавил товар».
4. Перейдите на вкладку **«Напоминания»**, создайте напоминание с временем
   через 1 минуту. Закройте вкладку.
5. Через минуту придёт системное push-уведомление с кнопками
   **«Отложить на 5 минут»** и **«Открыть магазин»**.
6. Нажав «Отложить», вы получите такое же уведомление ещё через 5 минут.

---

## Скрипты npm

| Скрипт        | Действие                                           |
| ------------- | -------------------------------------------------- |
| `npm start`   | Запускает Express + Socket.IO сервер на 3001       |
| `npm run vapid` | Генерирует новую пару VAPID-ключей (CLI web-push) |

---

## Использованные библиотеки

| Пакет        | Назначение                                  | Откуда (практика) |
| ------------ | ------------------------------------------- | ----------------- |
| `express`    | HTTP-сервер, раздача статики                | №15, №16          |
| `socket.io`  | Двусторонняя связь клиент ↔ сервер          | №16               |
| `web-push`   | Отправка push-уведомлений по протоколу VAPID | №16, №17          |
| `body-parser` | Парсинг JSON в `POST`-запросах             | №16               |
| `cors`       | Кросс-доменные запросы                      | №16               |
| `chota` (CDN) | Минималистичный CSS-фреймворк              | №13, №15          |

---

## Краткая «шпаргалка» по соответствию

| Практика | Технология                                                      | Где в коде                                       |
| -------- | --------------------------------------------------------------- | ------------------------------------------------ |
| **№13**  | Service Worker (`install` / `activate` / `fetch`) + localStorage | `public/sw.js`, `public/app.js`                  |
| **№14**  | Web App Manifest + мета-теги + иконки                            | `public/manifest.json`, `public/index.html`, `public/icons/` |
| **№15**  | HTTPS (mkcert) + App Shell + динамический контент                | `server.js` (https), `public/index.html`, `public/content/*` |
| **№16**  | Socket.IO + Web Push + VAPID + кнопки подписки                   | `server.js`, `public/app.js`, `public/sw.js`     |
| **№17**  | Напоминания с `datetime-local` + `setTimeout` + snooze-action     | `public/content/reminders.html`, `server.js` (`/snooze`), `public/sw.js` (`notificationclick`) |

---

## Автор

Студент группы FBKR3 · 4 семестр 2025/2026 уч. года.
