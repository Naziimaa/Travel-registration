/* ALA-TOO — админ-панель */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (n) => Math.round(n || 0).toLocaleString('ru-RU');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 46"><rect width="64" height="46" fill="#12285A"/><path d="M0 46 20 18l10 14 8-10 26 24Z" fill="#fff"/></svg>');
const DIFFS = ['Лёгкая', 'Средняя', 'Сложная', 'Экстрим'];
const ST = { new: 'Новая', confirmed: 'Подтверждена', done: 'Завершена', cancelled: 'Отменена' };
const TYPE = { tour: 'Тур', custom: 'Свой маршрут', car: 'Авто' };
let token = localStorage.getItem('alatoo_token'), me = null, view = 'dash', cache = {};

async function api(path, opts = {}) {
  const r = await fetch(path, { method: opts.method || 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || 'Ошибка ' + r.status); e.status = r.status; throw e; }
  return d;
}
function toast(m, bad) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = m; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3000); }
document.addEventListener('click', (e) => { if (e.target.matches('[data-close]') || e.target.classList.contains('modal')) $('#editModal').classList.remove('open'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#editModal').classList.remove('open'); });
const thumb = (src) => `<img src="${esc(src)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK}'">`;

/* ---------- Вход ---------- */
async function boot() {
  if (token) { try { me = (await api('/api/auth/me')).user; } catch { me = null; } }
  if (!me || me.role !== 'admin') return loginScreen(me && me.role !== 'admin' ? 'У этого аккаунта нет прав администратора.' : '');
  shell(); go(view);
}
function loginScreen(msg) {
  $('#root').innerHTML = `<div class="login"><div class="sheet sm"><div class="auth">
    <div class="eyebrow" style="margin-bottom:12px">ALA-TOO · Admin</div>
    <h2>Админ-панель</h2><p class="sub">По умолчанию: <b>admin@alatoo.kg</b> / <b>admin123</b></p>
    <form id="lf" style="display:grid;gap:10px">
      <input class="inp" name="email" type="email" placeholder="Email" value="admin@alatoo.kg" required>
      <input class="inp" name="password" type="password" placeholder="Пароль" required>
      <div class="err" id="le">${esc(msg)}</div>
      <button class="btn btn-navy btn-block">Войти</button>
    </form>
    <p style="text-align:center;margin-top:16px"><a class="link" href="/">← на сайт</a></p>
  </div></div></div>`;
  $('#lf').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await api('/api/auth/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      if (r.user.role !== 'admin') { $('#le').textContent = 'У этого аккаунта нет прав администратора.'; return; }
      token = r.token; localStorage.setItem('alatoo_token', token); me = r.user; shell(); go('dash');
    } catch (err) { $('#le').textContent = err.message; }
  };
}
function shell() {
  const I = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${d}</svg>`;
  $('#root').innerHTML = `<div class="adm">
    <aside class="side">
      <a class="logo" href="/"><svg viewBox="0 0 32 32" fill="none" width="28"><path d="M2 26 11 10l5 8 4-6 10 14H2Z" fill="#fff"/></svg>ALA-TOO</a>
      <nav>
        <button data-v="dash">${I('<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>')}Обзор</button>
        <button data-v="bookings">${I('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>')}Бронирования<span class="cnt" id="newCnt" style="display:none"></span></button>
        <button data-v="tours">${I('<path d="m3 20 6-11 4 6 3-4 5 9z"/>')}Туры</button>
        <button data-v="locations">${I('<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>')}Локации</button>
        <button data-v="cars">${I('<path d="M3 17h18M5 17l2-6h10l2 6"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/>')}Машины</button>
        <button data-v="mail">${I('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>')}Почта<span class="cnt" id="mailWarn" style="display:none;background:#e11d48">!</span></button>
        <button data-v="users">${I('<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/>')}Пользователи</button>
      </nav>
      <div class="bottom">
        <a href="/api-docs" target="_blank"><span class="method m-get" style="min-width:44px;height:22px;font-size:10px;margin-right:8px">GET</span>Swagger API</a>
        <a href="/">← Открыть сайт</a>
        <button id="out">Выйти (${esc(me.email)})</button>
      </div>
    </aside>
    <main id="main"></main></div>`;
  $$('.side nav button').forEach((b) => b.onclick = () => go(b.dataset.v));
  $('#out').onclick = () => { localStorage.removeItem('alatoo_token'); token = null; me = null; loginScreen(''); };
}
function go(v) {
  view = v; $$('.side nav button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  ({ dash, bookings, users, mail, tours: () => list('tours'), locations: () => list('locations'), cars: () => list('cars') })[v]();
  api('/api/admin/mail').then((m) => { const w = $('#mailWarn'); if (w) w.style.display = m.mode === 'smtp' || m.mode === 'env' ? 'none' : ''; }).catch(() => {});
  api('/api/admin/stats').then((s) => { const c = $('#newCnt'); if (c) { c.textContent = s.newBookings; c.style.display = s.newBookings ? '' : 'none'; } }).catch(() => {});
}
const head = (eb, title, right = '') => `<div class="top"><div><div class="eyebrow">${eb}</div><h1>${title}</h1></div><div>${right}</div></div>`;

/* ---------- Обзор ---------- */
async function dash() {
  const [s, b] = await Promise.all([api('/api/admin/stats'), api('/api/admin/bookings')]);
  const max = Math.max(1, ...s.byType.map((x) => x.count));
  $('#main').innerHTML = head('Сводка', 'Обзор') + `
    <div class="cards">
      <div class="kpi dark"><span>Выручка (активные)</span><b>${fmt(s.revenue)} с</b></div>
      <div class="kpi"><span>Бронирований</span><b>${s.bookings}</b></div>
      <div class="kpi"><span>Новых заявок</span><b>${s.newBookings}</b></div>
      <div class="kpi"><span>Пользователей</span><b>${s.users}</b></div>
    </div>
    <div class="grid2">
      <div class="panel"><table><thead><tr><th>Последние заявки</th><th>Сумма</th><th>Статус</th></tr></thead><tbody>
        ${b.slice(0, 7).map((x) => `<tr><td><b>${esc(x.title)}</b><small>${esc(x.userName)} · ${esc(x.date)}</small></td><td><b>${fmt(x.total)}</b></td><td><span class="st st-${x.status}">${ST[x.status]}</span></td></tr>`).join('') || '<tr><td colspan="3"><small>Заявок пока нет — забронируйте что-нибудь на сайте.</small></td></tr>'}
      </tbody></table></div>
      <div class="kpi"><span>По типам</span>
        ${s.byType.map((x) => `<div class="bar"><span style="width:110px">${TYPE[x.type]}</span><div class="tr"><i style="width:${(x.count / max) * 100}%"></i></div><b style="font:800 14px var(--display);width:30px;text-align:right">${x.count}</b></div>`).join('')}
        <div style="margin-top:24px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center">
          <div class="kpi" style="background:var(--paper);padding:14px"><span>Туры</span><b style="font-size:24px">${s.tours}</b></div>
          <div class="kpi" style="background:var(--paper);padding:14px"><span>Места</span><b style="font-size:24px">${s.locations}</b></div>
          <div class="kpi" style="background:var(--paper);padding:14px"><span>Авто</span><b style="font-size:24px">${s.cars}</b></div>
        </div>
      </div>
    </div>`;
}

/* ---------- Бронирования ---------- */
let bFilter = '';
async function bookings() {
  const all = await api('/api/admin/bookings');
  const listB = all.filter((x) => !bFilter || x.status === bFilter);
  $('#main').innerHTML = head('Заявки клиентов', 'Бронирования', `<div class="chips" id="bf">${[['', 'Все'], ...Object.entries(ST)].map(([k, v]) => `<button class="chip ${k === bFilter ? 'active' : ''}" data-k="${k}">${v}</button>`).join('')}</div>`) + `
    <div class="panel"><table><thead><tr><th>Клиент</th><th>Что</th><th>Тип</th><th>Дата</th><th>Чел.</th><th>Сумма</th><th>Статус</th><th></th></tr></thead><tbody>
    ${listB.map((x) => `<tr>
      <td><b>${esc(x.userName)}</b><small>${esc(x.userEmail)}${x.phone ? '<br>' + esc(x.phone) : ''}</small></td>
      <td style="max-width:300px"><b>${esc(x.title)}</b><small>${new Date(x.createdAt).toLocaleString('ru-RU')}</small></td>
      <td>${TYPE[x.type]}</td><td>${esc(x.date)}${x.endDate ? '<br><small>до ' + esc(x.endDate) + '</small>' : ''}</td><td>${x.people}</td>
      <td><b>${fmt(x.total)}</b></td>
      <td><select class="sel" data-st="${x.id}">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${k === x.status ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td><div class="acts"><button class="ib del" data-del="${x.id}" title="Удалить">✕</button></div></td></tr>`).join('') || '<tr><td colspan="8"><small>Нет бронирований.</small></td></tr>'}
    </tbody></table></div>`;
  $$('#bf .chip').forEach((c) => c.onclick = () => { bFilter = c.dataset.k; bookings(); });
  $$('[data-st]').forEach((s) => s.onchange = async () => { await api('/api/admin/bookings/' + s.dataset.st, { method: 'PATCH', body: { status: s.value } }); toast('Статус обновлён'); go('bookings'); });
  $$('[data-del]').forEach((b) => b.onclick = async () => { if (!confirm('Удалить бронирование навсегда?')) return; await api('/api/admin/bookings/' + b.dataset.del, { method: 'DELETE' }); toast('Удалено'); bookings(); });
}

/* ---------- Почта ---------- */
async function mail() {
  const m = await api('/api/admin/mail');
  const on = m.mode === 'smtp' || m.mode === 'env';
  $('#main').innerHTML = head('Настройки', 'Почта') + `
    <div class="grid2">
      <div class="kpi">
        <span>Отправка кодов подтверждения</span>
        <div style="margin:14px 0 20px">${on ? '<span class="st st-confirmed">Подключена — письма уходят на реальные адреса</span>' : '<span class="st st-cancelled">Не подключена — коды не доходят до почты</span>'}</div>
        <form id="mf" class="frm">
          <div class="field full"><label>Gmail, с которого отправлять</label><input class="inp" name="user" type="email" placeholder="you@gmail.com" value="${esc(m.user)}"></div>
          <div class="field full"><label>Пароль приложения (16 букв)</label><input class="inp" name="pass" type="password" placeholder="${m.hasPassword ? '•••••••••••••••• (сохранён)' : 'abcd efgh ijkl mnop'}" autocomplete="new-password"></div>
          <div class="err full" id="me"></div>
          <div class="full" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-navy">Сохранить и проверить</button>${on ? '<button type="button" class="btn btn-line" id="mt">Отправить тестовое письмо мне</button>' : ''}</div>
        </form>
      </div>
      <div class="kpi" style="font-size:14px;line-height:1.7">
        <span>Как получить пароль приложения</span>
        <ol style="margin:14px 0 0 18px;display:grid;gap:8px">
          <li>Откройте <a class="link" href="https://myaccount.google.com/signinoptions/twosv" target="_blank">двухэтапную аутентификацию</a> и включите её (если ещё не включена).</li>
          <li>Откройте <a class="link" href="https://myaccount.google.com/apppasswords" target="_blank">Пароли приложений</a>.</li>
          <li>Название: <strong>ALA-TOO</strong> → «Создать».</li>
          <li>Скопируйте 16 букв из жёлтого окна и вставьте слева.</li>
        </ol>
        <p style="margin-top:14px;color:var(--muted-ink)">Это не пароль от почты — это отдельный ключ только для отправки писем. Хранится только на вашем компьютере, в <code>data/db.json</code>.</p>
      </div>
    </div>`;
  $('#mf').onsubmit = async (e) => {
    e.preventDefault(); $('#me').textContent = '';
    const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Проверяю…';
    try { await api('/api/admin/mail', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) }); toast('Почта подключена ✓'); go('mail'); }
    catch (err) { $('#me').textContent = err.message; b.disabled = false; b.textContent = 'Сохранить и проверить'; }
  };
  const mt = $('#mt'); if (mt) mt.onclick = async () => { try { const r = await api('/api/admin/mail/test', { method: 'POST', body: {} }); toast('Письмо отправлено на ' + r.to); } catch (e) { toast(e.message, true); } };
}

/* ---------- Пользователи ---------- */
async function users() {
  const u = await api('/api/admin/users');
  $('#main').innerHTML = head('Аккаунты', 'Пользователи') + `
    <div class="panel"><table><thead><tr><th>Имя</th><th>Email</th><th>Вход</th><th>Почта</th><th>Регистрация</th><th>Роль</th></tr></thead><tbody>
    ${u.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.email)}</td><td>${x.provider === 'google' ? 'Google' : 'Email'}</td>
      <td>${x.verified ? '<span class="st st-confirmed">Подтверждена</span>' : '<span class="st st-new">Ждёт кода</span>'}</td>
      <td><small>${new Date(x.createdAt).toLocaleDateString('ru-RU')}</small></td>
      <td><select class="sel" data-role="${x.id}"><option value="user" ${x.role === 'user' ? 'selected' : ''}>Пользователь</option><option value="admin" ${x.role === 'admin' ? 'selected' : ''}>Администратор</option></select></td></tr>`).join('')}
    </tbody></table></div>`;
  $$('[data-role]').forEach((s) => s.onchange = async () => { try { await api('/api/admin/users/' + s.dataset.role, { method: 'PATCH', body: { role: s.value } }); toast('Роль изменена'); } catch (e) { toast(e.message, true); users(); } });
}

/* ---------- Каталог (туры / локации / машины) ---------- */
const CFG = {
  tours: {
    title: 'Туры', one: 'тур', src: '/api/tours',
    cols: (x) => `<td class="th">${thumb(x.image)}</td><td><b>${esc(x.title)}</b><small>${esc(x.subtitle || '')}</small></td><td>${x.days} дн.</td><td>${esc(x.difficulty)}</td><td><small>${(x.locationIds || []).length} мест</small></td><td><b>${fmt(x.price)}</b></td>`,
    th: ['', 'Название', 'Дни', 'Сложность', 'Маршрут', 'Цена'],
    fields: [['title', 'Название', 'text', 1], ['subtitle', 'Подзаголовок', 'text'], ['price', 'Цена за человека, сом', 'number'], ['days', 'Дней', 'number'], ['difficulty', 'Сложность', 'diff'], ['featured', 'Показывать первым', 'bool'], ['image', 'Фото (URL)', 'url', 1], ['locationIds', 'Локации маршрута', 'locs', 1], ['description', 'Описание', 'textarea', 1], ['includes', 'Что включено (по строке)', 'list', 1]]
  },
  locations: {
    title: 'Локации', one: 'локацию', src: '/api/locations',
    cols: (x) => `<td class="th">${thumb(x.image)}</td><td><b>${esc(x.name)}</b><small>${esc(x.region || '')}</small></td><td>${esc(x.difficulty)}</td><td>${fmt(x.altitude)} м</td><td><small>${x.lat}, ${x.lng}</small></td><td><b>${fmt(x.price)}</b></td>`,
    th: ['', 'Название', 'Сложность', 'Высота', 'Координаты', 'Цена/чел'],
    fields: [['name', 'Название', 'text'], ['region', 'Область', 'text'], ['price', 'Цена за человека, сом', 'number'], ['days', 'Дней', 'number'], ['difficulty', 'Сложность', 'diff'], ['altitude', 'Высота, м', 'number'], ['lat', 'Широта', 'number'], ['lng', 'Долгота', 'number'], ['image', 'Фото (URL)', 'url', 1], ['short', 'Коротко', 'text', 1], ['description', 'Описание', 'textarea', 1], ['gallery', 'Галерея (URL по строке)', 'list', 1]]
  },
  cars: {
    title: 'Машины', one: 'машину', src: '/api/cars',
    cols: (x) => `<td class="th">${thumb(x.image)}</td><td><b>${esc(x.name)}</b><small>${esc(x.type || '')}</small></td><td>${x.seats} мест</td><td>${esc(x.transmission || '')}</td><td>${x.driverOnly ? 'только с водителем' : '+' + fmt(x.driverPerDay)}</td><td><b>${fmt(x.pricePerDay)}</b></td>`,
    th: ['', 'Модель', 'Мест', 'КПП', 'Водитель', 'Цена/день'],
    fields: [['name', 'Модель', 'text'], ['type', 'Тип', 'text'], ['seats', 'Мест', 'number'], ['pricePerDay', 'Цена за день', 'number'], ['driverPerDay', 'Водитель за день', 'number'], ['transmission', 'КПП', 'text'], ['fuel', 'Топливо', 'text'], ['drive', 'Привод', 'text'], ['driverOnly', 'Только с водителем', 'bool'], ['image', 'Фото (URL)', 'url', 1], ['description', 'Описание', 'textarea', 1], ['features', 'Особенности (по строке)', 'list', 1]]
  }
};
async function list(kind) {
  const c = CFG[kind];
  const items = await api(c.src); cache[kind] = items;
  if (kind === 'tours') cache.locations = await api('/api/locations');
  $('#main').innerHTML = head('Каталог', c.title, `<button class="btn btn-navy" id="add">+ Добавить ${c.one}</button>`) + `
    <div class="panel"><table><thead><tr>${c.th.map((t) => `<th>${t}</th>`).join('')}<th></th></tr></thead><tbody>
    ${items.map((x) => `<tr>${c.cols(x)}<td><div class="acts"><button class="ib" data-ed="${esc(x.id)}" title="Изменить">✎</button><button class="ib del" data-rm="${esc(x.id)}" title="Удалить">✕</button></div></td></tr>`).join('')}
    </tbody></table></div>`;
  $('#add').onclick = () => edit(kind, null);
  $$('[data-ed]').forEach((b) => b.onclick = () => edit(kind, items.find((x) => x.id === b.dataset.ed)));
  $$('[data-rm]').forEach((b) => b.onclick = async () => {
    if (!confirm('Удалить? Это действие нельзя отменить.')) return;
    await api(`/api/admin/${kind}/${b.dataset.rm}`, { method: 'DELETE' }); toast('Удалено'); list(kind);
  });
}
function edit(kind, item) {
  const c = CFG[kind], v = item || {};
  const f = c.fields.map(([k, label, type, full]) => {
    const val = v[k];
    let inp;
    if (type === 'textarea') inp = `<textarea class="inp" name="${k}">${esc(val)}</textarea>`;
    else if (type === 'list') inp = `<textarea class="inp" name="${k}">${esc((val || []).join('\n'))}</textarea>`;
    else if (type === 'diff') inp = `<select class="inp" name="${k}">${DIFFS.map((d) => `<option ${d === val ? 'selected' : ''}>${d}</option>`).join('')}</select>`;
    else if (type === 'bool') inp = `<label class="switch" style="margin-top:8px"><input type="checkbox" name="${k}" ${val ? 'checked' : ''}><i></i></label>`;
    else if (type === 'locs') inp = `<div class="ms">${(cache.locations || []).map((l) => `<label><input type="checkbox" name="locationIds" value="${esc(l.id)}" ${(val || []).includes(l.id) ? 'checked' : ''}>${esc(l.name)}</label>`).join('')}</div>`;
    else inp = `<input class="inp" name="${k}" type="${type === 'number' ? 'number' : 'text'}" step="any" value="${esc(val)}">`;
    return `<div class="field ${full ? 'full' : ''}"><label>${label}</label>${inp}</div>`;
  }).join('');
  $('#editBody').innerHTML = `<h2>${item ? 'Изменить' : 'Новая запись'}</h2><p class="sub">${c.title}${item ? ' · ' + esc(item.id) : ''}</p>
    <form id="ef" class="frm">${f}<div class="err full" id="ee"></div><div class="full" style="display:flex;gap:10px"><button class="btn btn-navy">Сохранить</button><button type="button" class="btn btn-line" data-close>Отмена</button></div></form>`;
  $('#editModal').classList.add('open');
  $('#ef').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target), body = {};
    for (const [k, , type] of c.fields) {
      if (type === 'bool') body[k] = !!e.target.elements[k].checked;
      else if (type === 'locs') body[k] = fd.getAll('locationIds');
      else body[k] = fd.get(k);
    }
    try {
      await api(item ? `/api/admin/${kind}/${item.id}` : `/api/admin/${kind}`, { method: item ? 'PUT' : 'POST', body });
      $('#editModal').classList.remove('open'); toast('Сохранено'); list(kind);
    } catch (err) { $('#ee').textContent = err.message; }
  };
}
boot();
