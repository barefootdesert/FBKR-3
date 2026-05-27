/* ============================================================
   Service Worker — Vinyl Vault
   Практика №13 — кэширование, fetch-стратегии
   Практика №14 — кэшируем manifest и иконки
   Практика №15 — отдельный кэш для динамического контента (App Shell)
   Практика №16 — обработчик 'push'
   Практика №17 — обработчики 'notificationclick' (snooze)
   ============================================================ */

const STATIC_CACHE  = 'vv-static-v3';
const DYNAMIC_CACHE = 'vv-dynamic-v1';

// App Shell — статика, доступная офлайн
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/app.js',
    '/style.css',
    '/manifest.json',
    '/icons/favicon.svg',
    '/icons/icon-192.svg',
    '/icons/icon-512.svg',
    '/icons/icon-maskable.svg',
    '/content/catalog.html',
    '/content/cart.html',
    '/content/reminders.html',
    '/content/guide.html',
    '/content/login.html',
    '/content/register.html',
    '/content/about.html',
    '/content/offline.html'
];

/* ---------- install: кэшируем App Shell ---------- */
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then(cache => cache.addAll(STATIC_ASSETS).catch(err => {
                console.warn('[sw] не удалось добавить часть ассетов:', err);
            }))
            .then(() => self.skipWaiting())
    );
});

/* ---------- activate: чистим устаревшие кэши ---------- */
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.filter(k => k !== STATIC_CACHE && k !== DYNAMIC_CACHE)
                .map(k => caches.delete(k))
        )).then(() => self.clients.claim())
    );
});

/* ---------- fetch: гибридные стратегии ---------- */
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Socket.IO, API и auth — пропускаем без перехвата
    if (url.pathname.startsWith('/socket.io')
        || url.pathname.startsWith('/api/')
        || url.pathname.startsWith('/subscribe')
        || url.pathname.startsWith('/unsubscribe')
        || url.pathname.startsWith('/snooze')
        || url.pathname.startsWith('/vapid-public-key')) {
        return;
    }

    // Google Fonts и другие сторонние CDN — Stale While Revalidate
    if (url.hostname === 'fonts.googleapis.com'
        || url.hostname === 'fonts.gstatic.com'
        || url.hostname === 'cdn.socket.io') {
        event.respondWith(
            caches.open(DYNAMIC_CACHE).then(cache =>
                cache.match(request).then(cached => {
                    const network = fetch(request).then(res => {
                        if (res && res.status === 200) cache.put(request, res.clone());
                        return res;
                    }).catch(() => cached);
                    return cached || network;
                })
            )
        );
        return;
    }

    // Динамические страницы App Shell — Network First (Практика №15)
    if (url.pathname.startsWith('/content/')) {
        event.respondWith(
            fetch(request)
                .then(networkRes => {
                    const clone = networkRes.clone();
                    caches.open(DYNAMIC_CACHE).then(c => c.put(request, clone));
                    return networkRes;
                })
                .catch(() => caches.match(request).then(cached => cached || caches.match('/content/offline.html')))
        );
        return;
    }

    // Все остальное — Cache First (Практика №13)
    event.respondWith(
        caches.match(request).then(cached => {
            if (cached) return cached;
            return fetch(request).then(networkRes => {
                if (request.method === 'GET' && networkRes.ok && url.origin === self.location.origin) {
                    const clone = networkRes.clone();
                    caches.open(DYNAMIC_CACHE).then(c => c.put(request, clone));
                }
                return networkRes;
            }).catch(() => {
                if (request.mode === 'navigate') return caches.match('/index.html');
            });
        })
    );
});

/* ============================================================
   Push-уведомления (Практики №16-17)
   ============================================================ */
self.addEventListener('push', (event) => {
    let data = { title: 'Vinyl Vault', body: 'Новое уведомление', reminderId: null };
    if (event.data) {
        try { data = event.data.json(); }
        catch (_) { data.body = event.data.text(); }
    }

    const options = {
        body: data.body,
        icon: '/icons/icon-192.svg',
        badge: '/icons/icon-192.svg',
        vibrate: [200, 100, 200],
        data: {
            reminderId: data.reminderId || null,
            url: data.url || '/'
        }
    };

    // Если push связан с напоминанием — добавляем кнопку «Отложить» (Практика №17)
    if (data.reminderId) {
        options.actions = [
            { action: 'snooze', title: 'Отложить на 5 минут' },
            { action: 'open',   title: 'Открыть магазин' }
        ];
    }

    event.waitUntil(self.registration.showNotification(data.title, options));
});

/* ---------- Клик по уведомлению / экшну (Практика №17) ---------- */
self.addEventListener('notificationclick', (event) => {
    const notification = event.notification;
    const action       = event.action;
    const data         = notification.data || {};

    if (action === 'snooze' && data.reminderId) {
        event.waitUntil(
            fetch(`/snooze?reminderId=${data.reminderId}`, { method: 'POST' })
                .then(() => notification.close())
                .catch(err => console.error('[sw] snooze failed:', err))
        );
        return;
    }

    notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(allClients => {
            const target = allClients.find(c => c.url.includes(self.location.origin));
            if (target) return target.focus();
            return clients.openWindow(data.url || '/');
        })
    );
});

/* ---------- Сообщения от страницы (например, SKIP_WAITING) ---------- */
self.addEventListener('message', (event) => {
    if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
