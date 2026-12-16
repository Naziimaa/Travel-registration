/* ALA-TOO — бэкенд: Express + JSON-база + JWT + почта + Google + Swagger */
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const swaggerUi = require('swagger-ui-express');
const seed = require('./seed');
const { spec, swaggerCss } = require('./swagger');

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SECRET_FILE = path.join(DATA_DIR, '.secret');
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@alatoo.kg').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '151128396838-f2ah5lhst5s0b22jf90fsaov9cu53ks0.apps.googleusercontent.com';

/* ---------------- База данных (JSON-файл) ---------------- */
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (process.argv.includes('--reset') && fs.existsSync(DB_FILE)) {
  fs.unlinkSync(DB_FILE);
  console.log('База сброшена до начальных данных.');
}

function freshDb() {
  return {
    users: [{
      id: 'u_admin', name: 'Администратор', email: ADMIN_EMAIL,
      passwordHash: bcrypt.hashSync(ADMIN_PASSWORD, 10), verified: true,
      role: 'admin', provider: 'local', createdAt: new Date().toISOString()
    }],
    codes: {},
    locations: seed.locations,
    tours: seed.tours,
    cars: seed.cars,
    bookings: []
  };
}
let db;
try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
catch { db = freshDb(); }
function save() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}
save();

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  if (!fs.existsSync(SECRET_FILE)) fs.writeFileSync(SECRET_FILE, crypto.randomBytes(48).toString('hex'));
  JWT_SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim();
}

const uid = (p) => p + '_' + crypto.randomBytes(5).toString('hex');
const slug = (s) => String(s || '').toLowerCase()
  .replace(/[^a-zа-яё0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 40) || uid('x');
const publicUser = (u) => u && ({ id: u.id, name: u.name, email: u.email, role: u.role, provider: u.provider, verified: u.verified, avatar: u.avatar || null, createdAt: u.createdAt });
const sign = (u) => jwt.sign({ sub: u.id, role: u.role }, JWT_SECRET, { expiresIn: '7d' });

/* ---------------- Почта ---------------- */
let transporterPromise = null;
function getTransporter() {
  if (transporterPromise) return transporterPromise;
  transporterPromise = (async () => {
    const st = db.settings?.smtp;
    if (st?.user && st?.pass) {
      return {
        kind: 'smtp',
        t: nodemailer.createTransport({
          host: st.host || 'smtp.gmail.com', port: Number(st.port) || 465, secure: (Number(st.port) || 465) === 465,
          auth: { user: st.user, pass: String(st.pass).replace(/\s+/g, '') }
        }),
        from: `"ALA-TOO Travel" <${st.user}>`
      };
    }
    if (process.env.SMTP_HOST) {
      return {
        kind: 'smtp',
        t: nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 465,
          secure: String(process.env.SMTP_SECURE ?? 'true') === 'true',
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        })
      };
    }
    // Нет своего SMTP — используем тестовый ящик Ethereal (письмо видно по ссылке)
    const acc = await nodemailer.createTestAccount();
    return {
      kind: 'ethereal',
      t: nodemailer.createTransport({ host: acc.smtp.host, port: acc.smtp.port, secure: acc.smtp.secure, auth: { user: acc.user, pass: acc.pass } })
    };
  })().catch((e) => { transporterPromise = null; throw e; });
  return transporterPromise;
}

function emailHtml(name, code) {
  return `<div style="background:#07122A;padding:40px 0;font-family:Arial,sans-serif">
  <div style="max-width:480px;margin:0 auto;background:#0E2148;border-radius:20px;padding:40px;color:#fff">
    <div style="font-weight:900;letter-spacing:4px;font-size:14px;opacity:.7">ALA-TOO</div>
    <h1 style="font-size:26px;margin:24px 0 8px">Подтвердите почту</h1>
    <p style="opacity:.75;line-height:1.6">${name ? 'Салам, ' + name + '! ' : ''}Ваш код для завершения регистрации:</p>
    <div style="font-size:40px;font-weight:900;letter-spacing:12px;background:#fff;color:#07122A;border-radius:14px;padding:18px;text-align:center;margin:24px 0">${code}</div>
    <p style="opacity:.55;font-size:13px">Код действует 15 минут. Если вы не регистрировались — просто проигнорируйте письмо.</p>
  </div></div>`;
}

async function sendCode(email, name) {
  const code = String(crypto.randomInt(100000, 1000000));
  db.codes[email] = { hash: bcrypt.hashSync(code, 8), expires: Date.now() + 15 * 60 * 1000, attempts: 0 };
  save();
  console.log(`\n  ✉  Код подтверждения для ${email}: ${code}\n`);
  try {
    const { kind, t, from } = await getTransporter();
    const info = await t.sendMail({
      from: from || process.env.MAIL_FROM || (process.env.SMTP_USER ? `"ALA-TOO Travel" <${process.env.SMTP_USER}>` : '"ALA-TOO Travel" <no-reply@alatoo.kg>'),
      to: email,
      subject: `Код подтверждения: ${code}`,
      text: `Ваш код подтверждения ALA-TOO: ${code}. Действует 15 минут.`,
      html: emailHtml(name, code)
    });
    const previewUrl = kind === 'ethereal' ? nodemailer.getTestMessageUrl(info) : null;
    if (previewUrl) console.log('  Тестовое письмо: ' + previewUrl + '\n');
    return { delivery: kind, previewUrl };
  } catch (e) {
    console.warn('  Не удалось отправить письмо (' + e.message + '). Код выведен выше в терминале.');
    return { delivery: 'console', previewUrl: null };
  }
}

/* ---------------- Расчёт стоимости ---------------- */
const GUIDE_PER_DAY = 3000;
function quote({ locationIds = [], people = 1, carId, carDays = 0, withDriver = false, guide = false }) {
  people = Math.max(1, Math.min(30, Number(people) || 1));
  const locs = locationIds.map((id) => db.locations.find((l) => l.id === id)).filter(Boolean);
  const locationsSum = locs.reduce((s, l) => s + l.price, 0) * people;
  const days = Math.max(1, locs.reduce((s, l) => s + (l.days || 1), 0));
  const car = carId ? db.cars.find((c) => c.id === carId) : null;
  const cd = car ? Math.max(1, Number(carDays) || days) : 0;
  const driver = car && (withDriver || car.driverOnly);
  const carSum = car ? cd * (car.pricePerDay + (driver ? car.driverPerDay : 0)) : 0;
  const guideSum = guide ? days * GUIDE_PER_DAY : 0;
  return {
    people, days,
    items: locs.map((l) => ({ id: l.id, name: l.name, price: l.price, days: l.days })),
    locationsSum,
    car: car ? { id: car.id, name: car.name, days: cd, withDriver: !!driver, sum: carSum } : null,
    guideSum,
    total: locationsSum + carSum + guideSum,
    currency: 'KGS'
  };
}

/* ---------------- Приложение ---------------- */
const app = express();
app.use(express.json({ limit: '1mb' }));
// CORS — чтобы чужой фронтенд (другой адрес/порт) мог обращаться к этому API
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

function auth(required = true) {
  return (req, res, next) => {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return required ? res.status(401).json({ error: 'Нужно войти в аккаунт' }) : next();
    try {
      const p = jwt.verify(token, JWT_SECRET);
      req.user = db.users.find((u) => u.id === p.sub);
      if (!req.user) throw new Error();
      next();
    } catch { return res.status(401).json({ error: 'Сессия истекла, войдите снова' }); }
  };
}
const admin = (req, res, next) => req.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Только для администратора' });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/* ---- Конфиг ---- */
app.get('/api/config', (req, res) => res.json({ googleClientId: GOOGLE_CLIENT_ID || null, guidePerDay: GUIDE_PER_DAY, currency: 'KGS' }));

/* ---- Auth ---- */
app.post('/api/auth/register', wrap(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Укажите имя и корректный email' });
  if (password.length < 6) return res.status(400).json({ error: 'Пароль — минимум 6 символов' });
  let user = db.users.find((u) => u.email === email);
  if (user && user.verified) return res.status(409).json({ error: 'Такой email уже зарегистрирован — войдите' });
  if (!user) {
    user = { id: uid('u'), name, email, role: 'user', provider: 'local', verified: false, createdAt: new Date().toISOString() };
    db.users.push(user);
  }
  user.name = name;
  user.passwordHash = bcrypt.hashSync(password, 10);
  save();
  const r = await sendCode(email, name);
  res.status(201).json({ ok: true, email, needVerification: true, ...r });
}));

app.post('/api/auth/resend', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = db.users.find((u) => u.email === email);
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
  if (user.verified) return res.status(400).json({ error: 'Почта уже подтверждена' });
  res.json({ ok: true, email, ...(await sendCode(email, user.name)) });
}));

app.post('/api/auth/verify', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();
  const rec = db.codes[email];
  const user = db.users.find((u) => u.email === email);
  if (!rec || !user) return res.status(400).json({ error: 'Код не найден — запросите новый' });
  if (Date.now() > rec.expires) return res.status(400).json({ error: 'Срок действия кода истёк' });
  if (rec.attempts >= 5) return res.status(429).json({ error: 'Слишком много попыток — запросите новый код' });
  if (!bcrypt.compareSync(code, rec.hash)) {
    rec.attempts++; save();
    return res.status(400).json({ error: `Неверный код (осталось попыток: ${5 - rec.attempts})` });
  }
  delete db.codes[email];
  user.verified = true; save();
  res.json({ token: sign(user), user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = db.users.find((u) => u.email === email);
  if (!user || !user.passwordHash || !bcrypt.compareSync(String(req.body.password || ''), user.passwordHash))
    return res.status(401).json({ error: 'Неверный email или пароль' });
  if (!user.verified) return res.status(403).json({ error: 'Подтвердите почту', needVerification: true, email });
  res.json({ token: sign(user), user: publicUser(user) });
});

app.post('/api/auth/google', wrap(async (req, res) => {
  if (!GOOGLE_CLIENT_ID) return res.status(501).json({ error: 'Вход через Google не настроен: укажите GOOGLE_CLIENT_ID в файле .env' });
  const credential = String(req.body.credential || '');
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
  const info = await r.json();
  if (!r.ok || info.aud !== GOOGLE_CLIENT_ID || String(info.email_verified) !== 'true')
    return res.status(401).json({ error: 'Google не подтвердил вход' });
  const email = info.email.toLowerCase();
  let user = db.users.find((u) => u.email === email);
  if (!user) {
    user = { id: uid('u'), name: info.name || email.split('@')[0], email, role: 'user', provider: 'google', verified: true, createdAt: new Date().toISOString() };
    db.users.push(user);
  }
  user.verified = true; user.googleId = info.sub; user.avatar = info.picture || user.avatar;
  save();
  res.json({ token: sign(user), user: publicUser(user) });
}));

app.get('/api/auth/me', auth(), (req, res) => res.json({ user: publicUser(req.user) }));

/* ---- Каталог ---- */
app.get('/api/locations', (req, res) => {
  const { difficulty, region } = req.query;
  res.json(db.locations.filter((l) => (!difficulty || l.difficulty === difficulty) && (!region || l.region === region)));
});
app.get('/api/locations/findByRegion', (req, res) => res.json(db.locations.filter((l) => !req.query.region || l.region === req.query.region)));
app.get('/api/locations/:id', (req, res) => {
  const l = db.locations.find((x) => x.id === req.params.id);
  l ? res.json(l) : res.status(404).json({ error: 'Локация не найдена' });
});
app.get('/api/tours', (req, res) => {
  const { difficulty } = req.query;
  res.json(db.tours.filter((t) => !difficulty || t.difficulty === difficulty).map((t) => ({ ...t, locations: t.locationIds.map((id) => db.locations.find((l) => l.id === id)).filter(Boolean).map((l) => ({ id: l.id, name: l.name })) })));
});
app.get('/api/tours/:id', (req, res) => {
  const t = db.tours.find((x) => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: 'Тур не найден' });
  res.json({ ...t, locations: t.locationIds.map((id) => db.locations.find((l) => l.id === id)).filter(Boolean) });
});
app.get('/api/cars', (req, res) => res.json(db.cars));
app.get('/api/cars/:id', (req, res) => {
  const c = db.cars.find((x) => x.id === req.params.id);
  c ? res.json(c) : res.status(404).json({ error: 'Машина не найдена' });
});
app.post('/api/quote', (req, res) => res.json(quote(req.body || {})));

/* ---- Бронирования ---- */
const daysBetween = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / 86400000) + 1);

app.post('/api/bookings', auth(), (req, res) => {
  const b = req.body || {};
  const people = Math.max(1, Math.min(30, Number(b.people) || 1));
  let booking = {
    id: uid('b'), userId: req.user.id, userName: req.user.name, userEmail: req.user.email,
    phone: String(b.phone || '').slice(0, 30), comment: String(b.comment || '').slice(0, 500),
    status: 'new', createdAt: new Date().toISOString()
  };
  if (b.type === 'tour') {
    const t = db.tours.find((x) => x.id === b.tourId);
    if (!t) return res.status(400).json({ error: 'Тур не найден' });
    if (!b.date) return res.status(400).json({ error: 'Выберите дату начала' });
    Object.assign(booking, { type: 'tour', title: t.title, tourId: t.id, date: b.date, people, total: t.price * people, details: { days: t.days, pricePerPerson: t.price } });
  } else if (b.type === 'custom') {
    const q = quote({ ...b, people });
    if (!q.items.length) return res.status(400).json({ error: 'Добавьте хотя бы одну локацию' });
    if (!b.date) return res.status(400).json({ error: 'Выберите дату начала' });
    Object.assign(booking, { type: 'custom', title: 'Свой маршрут: ' + q.items.map((i) => i.name).join(' → '), date: b.date, people, total: q.total, details: q });
  } else if (b.type === 'car') {
    const c = db.cars.find((x) => x.id === b.carId);
    if (!c) return res.status(400).json({ error: 'Машина не найдена' });
    if (!b.startDate || !b.endDate || new Date(b.endDate) < new Date(b.startDate)) return res.status(400).json({ error: 'Проверьте даты аренды' });
    const d = daysBetween(b.startDate, b.endDate);
    const driver = !!(b.withDriver || c.driverOnly);
    Object.assign(booking, { type: 'car', title: 'Аренда: ' + c.name, carId: c.id, date: b.startDate, endDate: b.endDate, people: 1, total: d * (c.pricePerDay + (driver ? c.driverPerDay : 0)), details: { days: d, withDriver: driver } });
  } else return res.status(400).json({ error: 'type должен быть tour, custom или car' });
  db.bookings.unshift(booking); save();
  res.status(201).json(booking);
});
app.get('/api/bookings/my', auth(), (req, res) => res.json(db.bookings.filter((b) => b.userId === req.user.id)));
app.delete('/api/bookings/:id', auth(), (req, res) => {
  const b = db.bookings.find((x) => x.id === req.params.id && (x.userId === req.user.id || req.user.role === 'admin'));
  if (!b) return res.status(404).json({ error: 'Бронирование не найдено' });
  b.status = 'cancelled'; save();
  res.json(b);
});

/* ---- Админ ---- */
const A = express.Router();
A.use(auth(), admin);
A.get('/mail', (req, res) => {
  const st = db.settings?.smtp || {};
  res.json({ user: st.user || '', host: st.host || 'smtp.gmail.com', port: st.port || 465, hasPassword: !!st.pass, mode: st.user && st.pass ? 'smtp' : process.env.SMTP_HOST ? 'env' : 'test' });
});
A.put('/mail', wrap(async (req, res) => {
  const user = String(req.body.user || '').trim();
  const pass = String(req.body.pass || '').replace(/\s+/g, '');
  const host = String(req.body.host || 'smtp.gmail.com').trim();
  const port = Number(req.body.port) || 465;
  db.settings = db.settings || {};
  const prev = db.settings.smtp || {};
  if (!user) { db.settings.smtp = {}; save(); transporterPromise = null; return res.json({ ok: true, mode: 'test' }); }
  const cfg = { user, host, port, pass: pass || prev.pass };
  if (!cfg.pass) return res.status(400).json({ error: 'Введите пароль приложения' });
  const t = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass: cfg.pass } });
  try { await t.verify(); }
  catch (e) { return res.status(400).json({ error: 'Gmail не принял логин/пароль: ' + e.message + '. Нужен именно «пароль приложения» (16 букв), а не обычный пароль от почты.' }); }
  db.settings.smtp = cfg; save(); transporterPromise = null;
  res.json({ ok: true, mode: 'smtp' });
}));
A.post('/mail/test', wrap(async (req, res) => {
  const to = String(req.body.to || req.user.email);
  const { kind, t, from } = await getTransporter();
  await t.sendMail({ from: from || '"ALA-TOO Travel" <no-reply@alatoo.kg>', to, subject: 'ALA-TOO: тестовое письмо', html: emailHtml(req.user.name, '000000'), text: 'Тестовое письмо ALA-TOO' });
  res.json({ ok: true, delivery: kind, to });
}));
A.get('/stats', (req, res) => {
  const active = db.bookings.filter((b) => b.status !== 'cancelled');
  res.json({
    users: db.users.length, bookings: db.bookings.length,
    newBookings: db.bookings.filter((b) => b.status === 'new').length,
    revenue: active.reduce((s, b) => s + (b.total || 0), 0),
    tours: db.tours.length, locations: db.locations.length, cars: db.cars.length,
    byType: ['tour', 'custom', 'car'].map((t) => ({ type: t, count: db.bookings.filter((b) => b.type === t).length }))
  });
});
A.get('/bookings', (req, res) => res.json(db.bookings));
A.patch('/bookings/:id', (req, res) => {
  const b = db.bookings.find((x) => x.id === req.params.id);
  if (!b) return res.status(404).json({ error: 'Не найдено' });
  if (!['new', 'confirmed', 'done', 'cancelled'].includes(req.body.status)) return res.status(400).json({ error: 'Неверный статус' });
  b.status = req.body.status; save(); res.json(b);
});
A.delete('/bookings/:id', (req, res) => {
  const i = db.bookings.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Не найдено' });
  db.bookings.splice(i, 1); save(); res.json({ ok: true });
});
A.get('/users', (req, res) => res.json(db.users.map(publicUser)));
A.patch('/users/:id', (req, res) => {
  const u = db.users.find((x) => x.id === req.params.id);
  if (!u) return res.status(404).json({ error: 'Не найдено' });
  if (req.body.role && ['user', 'admin'].includes(req.body.role)) {
    if (u.id === req.user.id && req.body.role !== 'admin') return res.status(400).json({ error: 'Нельзя снять права с самого себя' });
    u.role = req.body.role;
  }
  save(); res.json(publicUser(u));
});

const NUM = { tours: ['price', 'days'], locations: ['price', 'days', 'altitude', 'lat', 'lng'], cars: ['seats', 'pricePerDay', 'driverPerDay'] };
const ARR = { tours: ['locationIds', 'includes'], locations: ['gallery'], cars: ['features'] };
function clean(kind, body) {
  const o = { ...body };
  delete o.locations;
  for (const k of NUM[kind]) if (o[k] !== undefined && o[k] !== '') o[k] = Number(o[k]);
  for (const k of ARR[kind]) if (typeof o[k] === 'string') o[k] = o[k].split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  return o;
}
for (const kind of ['tours', 'locations', 'cars']) {
  A.post('/' + kind, (req, res) => {
    const o = clean(kind, req.body);
    const label = o.title || o.name;
    if (!label) return res.status(400).json({ error: 'Укажите название' });
    o.id = o.id ? slug(o.id) : slug(label);
    if (db[kind].some((x) => x.id === o.id)) o.id += '-' + crypto.randomBytes(2).toString('hex');
    db[kind].push(o); save(); res.status(201).json(o);
  });
  A.put('/' + kind + '/:id', (req, res) => {
    const i = db[kind].findIndex((x) => x.id === req.params.id);
    if (i < 0) return res.status(404).json({ error: 'Не найдено' });
    db[kind][i] = { ...db[kind][i], ...clean(kind, req.body), id: req.params.id }; save();
    res.json(db[kind][i]);
  });
  A.delete('/' + kind + '/:id', (req, res) => {
    const i = db[kind].findIndex((x) => x.id === req.params.id);
    if (i < 0) return res.status(404).json({ error: 'Не найдено' });
    db[kind].splice(i, 1);
    if (kind === 'locations') db.tours.forEach((t) => { t.locationIds = t.locationIds.filter((id) => id !== req.params.id); });
    save(); res.json({ ok: true });
  });
}
app.use('/api/admin', A);

/* ---- Swagger ---- */
app.get('/api-docs.json', (req, res) => res.json(spec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec, {
  customCss: swaggerCss,
  customSiteTitle: 'ALA-TOO API · Swagger',
  customfavIcon: '/favicon.svg',
  customJsStr: "setInterval(function(){var a=document.querySelector('.topbar-wrapper a');if(a&&a.getAttribute('href')!=='/'){a.setAttribute('href','/');a.removeAttribute('target');}},400);",
  swaggerOptions: { persistAuthorization: true, docExpansion: 'list', filter: true, tryItOutEnabled: true, displayRequestDuration: true }
}));

/* ---- Статика ---- */
app.use('/vendor/leaflet', express.static(path.join(__dirname, 'node_modules', 'leaflet', 'dist')));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Нет такого метода API' }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Ошибка сервера: ' + err.message }); });

function start(port, triesLeft = 10) {
  const server = app.listen(port, () => {
    const url = `http://localhost:${port}`;
    console.log(`
  ┌──────────────────────────────────────────────┐
     ALA-TOO запущен
     Сайт:        ${url}
     Админка:     ${url}/admin
     Swagger:     ${url}/api-docs
     Админ:       ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}
     Google вход: ${GOOGLE_CLIENT_ID ? 'включён' : 'не настроен (см. README)'}
     Почта:       ${db.settings?.smtp?.user ? 'Gmail ' + db.settings.smtp.user : process.env.SMTP_HOST ? 'SMTP ' + process.env.SMTP_HOST : 'не подключена — Админка → Почта'}
  └──────────────────────────────────────────────┘
  Остановить: Ctrl + C
`);
    if (process.env.OPEN_BROWSER === '1' && process.platform === 'darwin') require('child_process').exec('open ' + url);
  });
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE' && triesLeft > 0) { console.log(`Порт ${port} занят, пробую ${port + 1}…`); start(port + 1, triesLeft - 1); }
    else throw e;
  });
}
start(PORT);
