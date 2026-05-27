/* ============================================================
   Vinyl Vault — Express + Socket.IO + Web Push
   Объединяет наработки практик №13–17:
     №13 — раздача статики App Shell для офлайн-кэширования
     №14 — отдача manifest.json и иконок
     №15 — поддержка HTTPS (опционально, через certs/) и App Shell
     №16 — Socket.IO + push-уведомления (VAPID) + /subscribe, /unsubscribe
     №17 — /snooze, планирование напоминаний через setTimeout
   ============================================================ */

const fs           = require('fs');
const path         = require('path');
const http         = require('http');
const https        = require('https');
const crypto       = require('crypto');
const express      = require('express');
const bodyParser   = require('body-parser');
const cors         = require('cors');
const { Server }   = require('socket.io');
const webpush      = require('web-push');

/* ---------- VAPID ---------- */
const VAPID_FILE = path.join(__dirname, 'vapid.json');
let vapidKeys;
if (fs.existsSync(VAPID_FILE)) {
    vapidKeys = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8'));
} else {
    vapidKeys = webpush.generateVAPIDKeys();
    fs.writeFileSync(VAPID_FILE, JSON.stringify(vapidKeys, null, 2));
    console.log('[vapid] Сгенерированы новые VAPID-ключи, сохранены в vapid.json');
}

webpush.setVapidDetails(
    'mailto:hello@vinyl-vault.local',
    vapidKeys.publicKey,
    vapidKeys.privateKey
);

/* ---------- App ---------- */
const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

let subscriptions = [];
const reminders   = new Map();

/* ---------- Аутентификация (вход / регистрация) ---------- */
const sessions = new Map();
const users = [
    {
        id: 1,
        email: 'demo@vinyl-vault.local',
        passwordHash: hashPassword('demo123'),
        firstName: 'Демо',
        lastName: 'Пользователь',
        createdAt: Date.now()
    }
];

function hashPassword(password) {
    return crypto.createHash('sha256').update(`${password}:vv-salt`).digest('hex');
}

function createToken() {
    return crypto.randomBytes(32).toString('hex');
}

function sanitizeUser(user) {
    return {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
    };
}

function getUserFromRequest(req) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return null;
    const session = sessions.get(token);
    if (!session || session.expiresAt <= Date.now()) {
        sessions.delete(token);
        return null;
    }
    return users.find(u => u.id === session.userId) || null;
}

app.post('/api/auth/register', (req, res) => {
    const { email, password, firstName, lastName } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || !password || !firstName || !lastName) {
        return res.status(400).json({ error: 'Заполните все поля' });
    }
    if (password.length < 6) {
        return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });
    }
    if (users.some(u => u.email === normalizedEmail)) {
        return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
    }

    const user = {
        id: Date.now(),
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        firstName: String(firstName).trim(),
        lastName: String(lastName).trim(),
        createdAt: Date.now()
    };
    users.push(user);

    const token = createToken();
    sessions.set(token, {
        userId: user.id,
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = users.find(u => u.email === normalizedEmail);

    if (!user || user.passwordHash !== hashPassword(String(password || ''))) {
        return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const token = createToken();
    sessions.set(token, {
        userId: user.id,
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
    });

    res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (token) sessions.delete(token);
    res.json({ message: 'Вы вышли из аккаунта' });
});

app.get('/api/auth/me', (req, res) => {
    const user = getUserFromRequest(req);
    if (!user) return res.status(401).json({ error: 'Не авторизован' });
    res.json(sanitizeUser(user));
});

/* ---------- Эндпоинты push (Практика №16) ---------- */
app.get('/vapid-public-key', (_req, res) => {
    res.json({ publicKey: vapidKeys.publicKey });
});

app.post('/subscribe', (req, res) => {
    const sub = req.body;
    if (!sub || !sub.endpoint) return res.status(400).json({ error: 'invalid subscription' });
    if (!subscriptions.find(s => s.endpoint === sub.endpoint)) {
        subscriptions.push(sub);
    }
    res.status(201).json({ message: 'Подписка сохранена', total: subscriptions.length });
});

app.post('/unsubscribe', (req, res) => {
    const { endpoint } = req.body || {};
    subscriptions = subscriptions.filter(s => s.endpoint !== endpoint);
    res.status(200).json({ message: 'Подписка удалена', total: subscriptions.length });
});

/* ---------- Snooze (Практика №17) ---------- */
app.post('/snooze', (req, res) => {
    const reminderId = parseInt(req.query.reminderId, 10);
    if (!reminderId || !reminders.has(reminderId)) {
        return res.status(404).json({ error: 'Reminder not found' });
    }
    const reminder = reminders.get(reminderId);
    clearTimeout(reminder.timeoutId);

    const newDelay = 5 * 60 * 1000;
    const newTimeoutId = setTimeout(() => {
        sendPushToAll({
            title: '🔔 Напоминание (отложенное)',
            body: reminder.text,
            reminderId
        });
        reminders.delete(reminderId);
    }, newDelay);

    reminders.set(reminderId, {
        timeoutId: newTimeoutId,
        text: reminder.text,
        reminderTime: Date.now() + newDelay
    });

    console.log(`[snooze] Напоминание #${reminderId} отложено на 5 минут`);
    res.status(200).json({ message: 'Reminder snoozed for 5 minutes' });
});

/* ---------- Health-check ---------- */
app.get('/health', (_req, res) => {
    res.json({
        status: 'ok',
        subscribers: subscriptions.length,
        activeReminders: reminders.size,
        uptime: process.uptime()
    });
});

/* ---------- HTTP(S) server (Практика №15) ---------- */
const CERT_DIR = path.join(__dirname, 'certs');
let server;
let usingHttps = false;
const PORT = process.env.PORT || 3001;

if (fs.existsSync(path.join(CERT_DIR, 'localhost.pem')) && fs.existsSync(path.join(CERT_DIR, 'localhost-key.pem'))) {
    const options = {
        cert: fs.readFileSync(path.join(CERT_DIR, 'localhost.pem')),
        key:  fs.readFileSync(path.join(CERT_DIR, 'localhost-key.pem'))
    };
    server = https.createServer(options, app);
    usingHttps = true;
} else {
    server = http.createServer(app);
}

/* ---------- Socket.IO (Практика №16) ---------- */
const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
});

io.on('connection', (socket) => {
    console.log('[socket] клиент подключён:', socket.id);

    socket.on('cartActivity', (data) => {
        socket.broadcast.emit('cartActivity', data);
    });

    socket.on('newReminder', (reminder) => {
        const { id, text, reminderTime } = reminder;
        const delay = reminderTime - Date.now();
        if (delay <= 0) return;

        const timeoutId = setTimeout(() => {
            sendPushToAll({
                title: '🔔 Напоминание',
                body: text,
                reminderId: id
            });
            reminders.delete(id);
        }, delay);

        reminders.set(id, { timeoutId, text, reminderTime });
        socket.emit('newReminderAck', { id, status: 'scheduled' });
        console.log(`[reminder] Запланировано #${id} через ${(delay/1000).toFixed(0)} сек: "${text}"`);
    });

    socket.on('disconnect', () => {
        console.log('[socket] клиент отключён:', socket.id);
    });
});

/* ---------- Push helper ---------- */
function sendPushToAll(payload) {
    const data = JSON.stringify(payload);
    if (subscriptions.length === 0) {
        console.log('[push] нет подписчиков, пропускаем');
        return;
    }
    subscriptions.forEach((sub, idx) => {
        webpush.sendNotification(sub, data).catch(err => {
            console.error('[push] ошибка отправки:', err.statusCode || err.message);
            if (err.statusCode === 410 || err.statusCode === 404) {
                subscriptions[idx] = null;
            }
        });
    });
    subscriptions = subscriptions.filter(Boolean);
}

/* ---------- Демо: имитация поступления новинки каждые N минут ---------- */
const RESTOCK_DEMO_INTERVAL_MIN = 0;
if (RESTOCK_DEMO_INTERVAL_MIN > 0) {
    setInterval(() => {
        io.emit('restock', { title: 'Новое поступление винила!' });
    }, RESTOCK_DEMO_INTERVAL_MIN * 60 * 1000);
}

/* ---------- Старт ---------- */
server.listen(PORT, () => {
    const proto = usingHttps ? 'https' : 'http';
    console.log('============================================');
    console.log(`  Vinyl Vault сервер запущен`);
    console.log(`  ${proto}://localhost:${PORT}`);
    console.log(`  HTTPS: ${usingHttps ? 'включён (certs/)' : 'выключен — поместите сертификаты в certs/ для HTTPS'}`);
    console.log('============================================');
});
