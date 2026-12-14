/* ALA-TOO — фронтенд */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (n) => Math.round(n || 0).toLocaleString('ru-RU');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, a, b, c) => { n = Math.abs(n) % 100; const m = n % 10; return n > 10 && n < 20 ? c : m > 1 && m < 5 ? b : m === 1 ? a : c; };
const days = (n) => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
const FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B3878"/><stop offset="1" stop-color="#07122A"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><path d="M0 300 120 120l60 90 50-70 170 160Z" fill="#fff" opacity=".9"/><path d="m120 120 28 42-28-14-26 16Z" fill="#07122A"/></svg>');
const imgTag = (src, alt = '', cls = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK}'">`;
const DIFFS = ['Лёгкая', 'Средняя', 'Сложная', 'Экстрим'];
const DCOL = { 'Лёгкая': '#4ADE80', 'Средняя': '#FBBF24', 'Сложная': '#FB7185', 'Экстрим': '#C084FC' };
const diffPill = (d) => `<span class="diff d-${d}">${d}</span>`;
const bars = (d) => { const i = DIFFS.indexOf(d) + 1; return `<span class="bars" style="--c:${DCOL[d]}">${[1, 2, 3, 4].map((k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span>`; };
const tomorrow = () => { const d = new Date(Date.now() + 86400000); return d.toISOString().slice(0, 10); };

const S = {
  token: localStorage.getItem('alatoo_token'), user: null, config: {},
  locations: [], tours: [], cars: [],
  picked: [], people: 2, guide: false, carId: '', withDriver: false,
  tourFilter: '', locFilter: '', mapFilter: '', pending: null, verifyEmail: ''
};

async function api(path, opts = {}) {
  const r = await fetch(path, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: 'Bearer ' + S.token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(data.error || 'Ошибка ' + r.status); e.status = r.status; e.data = data; throw e; }
  return data;
}
function toast(msg, bad) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.innerHTML = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, 3200);
}
function openModal(id) { $('#' + id).classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeModal(id) { $('#' + id).classList.remove('open'); if (!$$('.modal.open').length) document.body.style.overflow = ''; }
document.addEventListener('click', (e) => {
  if (e.target.matches('[data-close]')) closeModal(e.target.closest('.modal').id);
  else if (e.target.classList.contains('modal')) closeModal(e.target.id);
  if (e.target.closest('[data-open-auth]')) openAuth();
  if (!e.target.closest('#userMenu') && !e.target.closest('.user-btn')) $('#userMenu').classList.remove('open');
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.modal.open').forEach((m) => closeModal(m.id)); });

/* ================= Загрузка ================= */
async function init() {
  const heroSrc = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent('Mountains in the National Park Ala Archa 01.jpg') + '?width=2400';
  const im = new Image();
  im.onload = () => { $('#heroBg').style.backgroundImage = `url("${heroSrc}")`; };
  im.src = heroSrc;

  try {
    [S.config, S.locations, S.tours, S.cars] = await Promise.all([api('/api/config'), api('/api/locations'), api('/api/tours'), api('/api/cars')]);
  } catch (e) { toast('Сервер недоступен: ' + e.message, true); return; }
  if (S.token) { try { S.user = (await api('/api/auth/me')).user; } catch { S.token = null; localStorage.removeItem('alatoo_token'); } }

  $('#marquee').innerHTML = [0, 1].map(() => `<span>${S.locations.map((l) => esc(l.name)).join('</span><span>')}</span>`).join('');
  $('#statLoc').dataset.count = S.locations.length;
  renderAuth(); renderFilters(); renderTours(); renderLocs(); initBuilder(); initMap(); renderCars(); renderApi(); setupGoogle();
  counters(); reveal();
}

/* ================= Шапка ================= */
addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', scrollY > 40), { passive: true });
function renderAuth() {
  const slot = $('#authSlot'), menu = $('#userMenu');
  if (!S.user) { slot.innerHTML = '<button class="btn btn-white btn-sm" data-open-auth>Войти</button>'; menu.innerHTML = ''; return; }
  const u = S.user;
  const av = u.avatar ? `<img src="${esc(u.avatar)}" referrerpolicy="no-referrer">` : esc(u.name[0] || '?').toUpperCase();
  slot.innerHTML = `<button class="user-btn"><span class="avatar">${av}</span><span style="font-weight:700;font-size:14px;padding-right:8px">${esc(u.name.split(' ')[0])}</span></button>`;
  menu.innerHTML = `<div class="who"><b>${esc(u.name)}</b><span>${esc(u.email)}</span></div>
    <button data-act="my">Мои брони</button>
    ${u.role === 'admin' ? '<a href="/admin">Админ-панель</a>' : ''}
    <a href="/api-docs" target="_blank">Swagger API</a>
    <button data-act="logout" style="color:#BE123C">Выйти</button>`;
  slot.querySelector('.user-btn').onclick = () => menu.classList.toggle('open');
  menu.querySelector('[data-act=my]').onclick = () => { menu.classList.remove('open'); openMy(); };
  menu.querySelector('[data-act=logout]').onclick = () => { S.user = null; S.token = null; localStorage.removeItem('alatoo_token'); renderAuth(); toast('Вы вышли из аккаунта'); };
}

/* ================= Фильтры ================= */
function chips(el, current, onPick) {
  const opts = [['', 'Все'], ...DIFFS.map((d) => [d, d])];
  el.innerHTML = opts.map(([v, t]) => `<button class="chip ${v === current ? 'active' : ''}" data-v="${v}">${v ? `<span class="dot" style="background:${DCOL[v]}"></span>` : ''}${t}</button>`).join('');
  el.onclick = (e) => { const b = e.target.closest('.chip'); if (b) onPick(b.dataset.v); };
}
function renderFilters() {
  chips($('#tourFilter'), S.tourFilter, (v) => { S.tourFilter = v; renderFilters(); renderTours(); });
  chips($('#locFilter'), S.locFilter, (v) => { S.locFilter = v; renderFilters(); renderLocs(); });
  chips($('#mapFilter'), S.mapFilter, (v) => { S.mapFilter = v; renderFilters(); drawMarkers(); });
}

/* ================= Туры ================= */
const locName = (id) => S.locations.find((l) => l.id === id)?.name || id;
function renderTours() {
  const list = S.tours.filter((t) => !S.tourFilter || t.difficulty === S.tourFilter);
  $('#tourCount').textContent = String(list.length).padStart(2, '0');
  $('#toursGrid').innerHTML = list.map((t) => `
    <article class="tour" data-id="${esc(t.id)}">
      <div class="tour-img">${imgTag(t.image, t.title)}${diffPill(t.difficulty)}<span class="days">${days(t.days)}</span></div>
      <div class="tour-body">
        <h3>${esc(t.title)}</h3>
        <div class="sub">${esc(t.subtitle || '')}</div>
        <div class="route">${(t.locationIds || []).map((id) => `<b>${esc(locName(id))}</b>`).join('<i>→</i>')}</div>
        <div class="tour-foot"><div class="price">${fmt(t.price)}<small>сом / чел</small></div><span class="round">→</span></div>
      </div>
    </article>`).join('') || '<p style="color:var(--muted-ink)">Нет туров такой сложности.</p>';
  $$('#toursGrid .tour').forEach((c) => c.onclick = () => openTour(c.dataset.id));
}

function openTour(id) {
  const t = S.tours.find((x) => x.id === id); if (!t) return;
  const locs = (t.locationIds || []).map((i) => S.locations.find((l) => l.id === i)).filter(Boolean);
  let people = 2;
  $('#detailBody').innerHTML = `
    <div class="detail">
      <div class="detail-img">
        <img id="dImg" src="${esc(t.image)}" alt="" onerror="this.onerror=null;this.src='${FALLBACK}'">
        <div class="over">${diffPill(t.difficulty)}
          <h2 class="display">${esc(t.title)}</h2>
          <div style="opacity:.8">${esc(t.subtitle || '')}</div>
          <div class="thumbs">${[{ image: t.image, name: t.title }, ...locs].map((l, i) => `<button class="${i ? '' : 'on'}" data-src="${esc(l.image)}" title="${esc(l.name)}">${imgTag(l.image, l.name)}</button>`).join('')}</div>
        </div>
      </div>
      <div class="detail-body">
        <div class="eyebrow">Тур · ${esc(t.id)}</div>
        <div class="facts">
          <div><b>${t.days}</b><span>${plural(t.days, 'день', 'дня', 'дней')}</span></div>
          <div><b>${bars(t.difficulty)}</b><span>${t.difficulty}</span></div>
          <div><b>${locs.length}</b><span>${plural(locs.length, 'место', 'места', 'мест')}</span></div>
        </div>
        <p>${esc(t.description || '')}</p>
        <h5 class="lbl">Маршрут</h5>
        <div class="route" style="margin-bottom:6px">${locs.map((l) => `<b>${esc(l.name)}</b>`).join('<i>→</i>')}</div>
        ${t.includes?.length ? `<h5 class="lbl">Включено</h5><ul class="incl">${t.includes.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
        <div class="form-grid">
          <div class="field"><label>Дата начала</label><input type="date" class="inp" id="tDate" min="${tomorrow()}" value="${tomorrow()}"></div>
          <div class="field"><label>Человек</label><div class="stepper" style="height:48px;justify-content:space-between"><button data-s="-1">−</button><span id="tPpl">2</span><button data-s="1">+</button></div></div>
        </div>
        <div class="field" style="margin-bottom:6px"><label>Телефон / WhatsApp</label><input class="inp" id="tPhone" placeholder="+996 555 000 000"></div>
        <div class="total"><span>${fmt(t.price)} сом × <span id="tPpl2">2</span></span><b><span id="tTotal">${fmt(t.price * 2)}</span><small>сом</small></b></div>
        <button class="btn btn-navy btn-block" id="tBook">Забронировать тур <span class="arrow">→</span></button>
      </div>
    </div>`;
  const body = $('#detailBody');
  body.querySelectorAll('.thumbs button').forEach((b) => b.onclick = () => { $('#dImg').src = b.dataset.src; body.querySelectorAll('.thumbs button').forEach((x) => x.classList.toggle('on', x === b)); });
  body.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => {
    people = Math.max(1, Math.min(30, people + Number(b.dataset.s)));
    $('#tPpl').textContent = $('#tPpl2').textContent = people;
    animateNum($('#tTotal'), t.price * people);
  });
  $('#tBook').onclick = () => requireAuth(async () => {
    try {
      const b = await api('/api/bookings', { method: 'POST', body: { type: 'tour', tourId: t.id, date: $('#tDate').value, people, phone: $('#tPhone').value } });
      closeModal('detailModal'); booked(b);
    } catch (e) { toast(e.message, true); }
  });
  openModal('detailModal');
}

/* ================= Конструктор ================= */
function renderLocs() {
  const list = S.locations.filter((l) => !S.locFilter || l.difficulty === S.locFilter);
  $('#locGrid').innerHTML = list.map((l) => `
    <div class="loc ${S.picked.includes(l.id) ? 'on' : ''}" data-id="${esc(l.id)}" title="${esc(l.short || '')}">
      ${imgTag(l.image, l.name)}${diffPill(l.difficulty)}
      <button class="add" aria-label="Добавить">${S.picked.includes(l.id) ? '✓' : '+'}</button>
      <div class="loc-in"><h4>${esc(l.name)}</h4>
        <div class="meta"><span>${fmt(l.price)} сом</span><span>${days(l.days || 1)}</span><span>${fmt(l.altitude)} м</span></div></div>
    </div>`).join('');
  $$('#locGrid .loc').forEach((c) => c.onclick = () => togglePick(c.dataset.id));
}
function togglePick(id, fromMap) {
  const i = S.picked.indexOf(id);
  if (i >= 0) S.picked.splice(i, 1); else S.picked.push(id);
  renderLocs(); renderSummary(); drawMarkers();
  if (fromMap) toast(i >= 0 ? `«${esc(locName(id))}» убрано из маршрута` : `«${esc(locName(id))}» добавлено в маршрут ✓`);
}
function calc() {
  const locs = S.picked.map((id) => S.locations.find((l) => l.id === id)).filter(Boolean);
  const d = Math.max(1, locs.reduce((s, l) => s + (l.days || 1), 0));
  const locSum = locs.reduce((s, l) => s + l.price, 0) * S.people;
  const car = S.cars.find((c) => c.id === S.carId);
  const drv = car && (S.withDriver || car.driverOnly);
  const carSum = car ? d * (car.pricePerDay + (drv ? car.driverPerDay : 0)) : 0;
  const guideSum = S.guide ? d * (S.config.guidePerDay || 3000) : 0;
  return { locs, days: locs.length ? d : 0, locSum, car, drv, carSum, guideSum, total: locs.length ? locSum + carSum + guideSum : 0 };
}
function initBuilder() {
  $('#carSel').innerHTML += S.cars.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} · ${fmt(c.pricePerDay)}/день</option>`).join('');
  $('#guideHint').textContent = fmt(S.config.guidePerDay || 3000) + ' сом / день';
  $('#pkDate').min = tomorrow(); $('#pkDate').value = tomorrow();
  $$('#summary [data-step]').forEach((b) => b.onclick = () => { S.people = Math.max(1, Math.min(30, S.people + Number(b.dataset.step))); renderSummary(); });
  $('#guide').onchange = (e) => { S.guide = e.target.checked; renderSummary(); };
  $('#driver').onchange = (e) => { S.withDriver = e.target.checked; renderSummary(); };
  $('#carSel').onchange = (e) => { S.carId = e.target.value; renderSummary(); };
  $('#pkBook').onclick = () => requireAuth(async () => {
    try {
      const b = await api('/api/bookings', { method: 'POST', body: { type: 'custom', locationIds: S.picked, people: S.people, guide: S.guide, carId: S.carId || undefined, withDriver: S.withDriver, date: $('#pkDate').value } });
      booked(b); S.picked = []; renderLocs(); renderSummary(); drawMarkers();
    } catch (e) { toast(e.message, true); }
  });
  renderSummary();
}
function renderSummary() {
  const q = calc();
  $('#picked').innerHTML = q.locs.map((l, i) => `
    <div class="pick"><span class="num">${i + 1}</span>${imgTag(l.image, l.name)}
      <div class="n"><b>${esc(l.name)}</b><span>${fmt(l.price)} сом × ${S.people} · ${days(l.days || 1)}</span></div>
      <button class="x" data-rm="${esc(l.id)}" title="Убрать">×</button></div>`).join('');
  $$('#picked [data-rm]').forEach((b) => b.onclick = () => togglePick(b.dataset.rm));
  $('#people').textContent = S.people;
  $('#pkCount').textContent = `${q.locs.length} ${plural(q.locs.length, 'место', 'места', 'мест')}`;
  $('#pkDays').textContent = q.days ? days(q.days) : 'Маршрут пуст';
  const car = S.cars.find((c) => c.id === S.carId);
  $('#driverRow').style.display = car ? '' : 'none';
  if (car) {
    $('#driver').checked = !!(S.withDriver || car.driverOnly); $('#driver').disabled = !!car.driverOnly;
    $('#driverHint').textContent = car.driverOnly ? 'для этой машины обязательно' : '+' + fmt(car.driverPerDay) + ' сом / день';
  }
  $('#breakdown').innerHTML = q.locs.length ? [
    `Локации: ${fmt(q.locSum)} сом`,
    q.car ? `${esc(q.car.name)}${q.drv ? ' с водителем' : ''}: ${fmt(q.carSum)} сом` : '',
    S.guide ? `Гид: ${fmt(q.guideSum)} сом` : ''
  ].filter(Boolean).join(' · ') : '';
  animateNum($('#pkTotal'), q.total);
  $('#pkBook').disabled = !q.locs.length;
}
function animateNum(el, to) {
  const from = Number(el.dataset.v || 0); el.dataset.v = to;
  const t0 = performance.now(), dur = 450;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ================= Карта ================= */
let map, layer;
function initMap() {
  if (!window.L) { $('#map').innerHTML = '<p style="padding:40px">Карта не загрузилась — проверьте интернет.</p>'; return; }
  map = L.map('map', { zoomControl: false, scrollWheelZoom: false, minZoom: 6, maxBounds: [[37.5, 67], [44.5, 82]] }).setView([41.35, 74.9], 7);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>', subdomains: 'abcd', maxZoom: 18
  }).addTo(map);
  L.control.zoom({ position: 'topright' }).addTo(map);
  const syncZoom = () => $('#map').classList.toggle('zoomed', map.getZoom() >= 8);
  map.on('zoomend', syncZoom); syncZoom();
  // подписи у близко стоящих точек показываем только при приближении
  S.locations.forEach((l, i) => { l._crowded = S.locations.slice(0, i).some((o) => Math.hypot(o.lat - l.lat, o.lng - l.lng) < 0.45); });
  map.on('click', () => map.scrollWheelZoom.enable());
  map.on('mouseout', () => map.scrollWheelZoom.disable());
  layer = L.layerGroup().addTo(map);
  drawMarkers();
}
function tipHtml(l) {
  const g = (l.gallery || []).slice(1, 3);
  return `<div class="tip">
    <div class="tip-img">${imgTag(l.image, l.name)}${diffPill(l.difficulty)}<div class="tip-thumbs">${g.map((s) => imgTag(s)).join('')}</div></div>
    <div class="tip-body"><h4>${esc(l.name)}</h4><div class="reg">${esc(l.region)}</div>
      <p>${esc(l.description || l.short || '')}</p>
      <div class="tip-facts"><div><b>${fmt(l.altitude)}</b><span>метров</span></div><div><b>${days(l.days || 1)}</b><span>в пути</span></div><div><b>${fmt(l.price)}</b><span>сом/чел</span></div></div>
      <div class="tip-cta">${S.picked.includes(l.id) ? '✓ В маршруте · клик — убрать' : '+ Клик — добавить в маршрут'}</div>
    </div></div>`;
}
function drawMarkers() {
  if (!layer) return;
  layer.clearLayers();
  S.locations.filter((l) => !S.mapFilter || l.difficulty === S.mapFilter).forEach((l) => {
    const on = S.picked.includes(l.id);
    const icon = L.divIcon({ className: '', iconSize: [22, 22], iconAnchor: [11, 11],
      html: `<div class="pin-wrap" style="position:relative"><div class="pin ${on ? 'sel' : ''}" style="--c:${DCOL[l.difficulty] || '#fff'};position:relative"></div><div class="pin-label ${l._crowded ? 'crowded' : ''}">${esc(l.name)}</div></div>` });
    let tip = null;
    const show = () => {
      const p = map.latLngToContainerPoint([l.lat, l.lng]), sz = map.getSize();
      const need = 400;
      let dir = p.y >= need ? 'top' : sz.y - p.y >= need ? 'bottom' : p.x < sz.x / 2 ? 'right' : 'left';
      if ((dir === 'top' || dir === 'bottom') && (p.x < 160 || p.x > sz.x - 160)) dir = p.x < sz.x / 2 ? 'right' : 'left';
      const off = { top: [0, -14], bottom: [0, 14], left: [-14, 0], right: [14, 0] }[dir];
      tip = L.tooltip({ direction: dir, offset: off, className: 'card-tip', opacity: 1 }).setLatLng([l.lat, l.lng]).setContent(tipHtml(l));
      map.openTooltip(tip);
    };
    const hide = () => { if (tip) { map.closeTooltip(tip); tip = null; } };
    L.marker([l.lat, l.lng], { icon, riseOnHover: true })
      .on('mouseover', show).on('mouseout', hide)
      .on('click', () => { hide(); togglePick(l.id, true); })
      .addTo(layer);
  });
}

/* ================= Авто ================= */
const IC = {
  seat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v8M12 8v8M18 8v4H6"/></svg>',
  drive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 17h18M5 17l2-6h10l2 6"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/></svg>',
  fuel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18M3 22h12M7 7h4M15 9h2a2 2 0 0 1 2 2v6a2 2 0 0 0 4 0V8l-3-3"/></svg>'
};
function renderCars() {
  $('#carsGrid').innerHTML = S.cars.map((c) => `
    <article class="car reveal">
      <div class="car-img">${imgTag(c.image, c.name)}<span class="tag">${esc(c.type)}</span></div>
      <div class="car-body">
        <h3>${esc(c.name)}</h3>
        <p>${esc(c.description || '')}</p>
        <div class="specs">
          <div>${IC.seat}${c.seats} мест</div><div>${IC.gear}${esc(c.transmission)}</div>
          <div>${IC.drive}${esc(c.drive || '')}</div><div>${IC.fuel}${esc(c.fuel)}</div>
        </div>
        <div class="tour-foot"><div class="price">${fmt(c.pricePerDay)}<small>сом / день</small></div>
          <button class="btn btn-navy btn-sm" data-car="${esc(c.id)}">Арендовать</button></div>
      </div>
    </article>`).join('');
  $$('[data-car]').forEach((b) => b.onclick = () => openCar(b.dataset.car));
}
function openCar(id) {
  const c = S.cars.find((x) => x.id === id); if (!c) return;
  const end = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  $('#detailBody').innerHTML = `
    <div class="detail">
      <div class="detail-img">${imgTag(c.image, c.name)}<div class="over"><span class="diff" style="--c:#fff">${esc(c.type)}</span><h2 class="display">${esc(c.name)}</h2></div></div>
      <div class="detail-body">
        <div class="eyebrow">Аренда авто</div>
        <div class="facts"><div><b>${c.seats}</b><span>мест</span></div><div><b>${esc(c.drive || '—')}</b><span>привод</span></div><div><b>${fmt(c.pricePerDay)}</b><span>сом/день</span></div></div>
        <p>${esc(c.description || '')}</p>
        ${c.features?.length ? `<h5 class="lbl">Особенности</h5><ul class="incl">${c.features.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
        <div class="form-grid">
          <div class="field"><label>С</label><input type="date" class="inp" id="cFrom" min="${tomorrow()}" value="${tomorrow()}"></div>
          <div class="field"><label>По</label><input type="date" class="inp" id="cTo" min="${tomorrow()}" value="${end}"></div>
        </div>
        <div class="opt" style="border:0"><div>С водителем<small>${c.driverOnly ? 'обязательно для этой машины' : '+' + fmt(c.driverPerDay) + ' сом / день'}</small></div>
          <label class="switch"><input type="checkbox" id="cDrv" ${c.driverOnly ? 'checked disabled' : ''}><i></i></label></div>
        <div class="field" style="margin-bottom:6px"><label>Телефон</label><input class="inp" id="cPhone" placeholder="+996 555 000 000"></div>
        <div class="total"><span id="cDays"></span><b><span id="cTotal">0</span><small>сом</small></b></div>
        <button class="btn btn-navy btn-block" id="cBook">Забронировать машину <span class="arrow">→</span></button>
      </div>
    </div>`;
  const upd = () => {
    const a = new Date($('#cFrom').value), b = new Date($('#cTo').value);
    const d = isNaN(a) || isNaN(b) || b < a ? 0 : Math.round((b - a) / 86400000) + 1;
    const drv = $('#cDrv').checked;
    $('#cDays').textContent = d ? days(d) + (drv ? ' · с водителем' : '') : 'Проверьте даты';
    animateNum($('#cTotal'), d * (c.pricePerDay + (drv ? c.driverPerDay : 0)));
    $('#cBook').disabled = !d;
  };
  ['cFrom', 'cTo', 'cDrv'].forEach((i) => $('#' + i).onchange = upd); upd();
  $('#cBook').onclick = () => requireAuth(async () => {
    try {
      const b = await api('/api/bookings', { method: 'POST', body: { type: 'car', carId: c.id, startDate: $('#cFrom').value, endDate: $('#cTo').value, withDriver: $('#cDrv').checked, phone: $('#cPhone').value } });
      closeModal('detailModal'); booked(b);
    } catch (e) { toast(e.message, true); }
  });
  openModal('detailModal');
}

/* ================= API-блок ================= */
function renderApi() {
  const lock = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1"/></svg>';
  const star = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>';
  const rows = [
    ['post', '/api/auth/register', 'Регистрация с кодом на почту'],
    ['post', '/api/auth/google', 'Вход через Google аккаунт'],
    ['get', '/api/tours', 'Список готовых туров'],
    ['get', '/api/locations/findByRegion', 'Найти локации по области', 0, 1],
    ['get', '/api/locations/{id}', 'Локация по ID'],
    ['post', '/api/quote', 'Посчитать стоимость маршрута'],
    ['post', '/api/bookings', 'Забронировать тур или авто', 1],
    ['put', '/api/admin/tours/{id}', 'Изменить тур', 1],
    ['delete', '/api/admin/cars/{id}', 'Удалить машину', 1]
  ];
  $('#apiList').innerHTML = rows.map(([m, p, d, sec, dep]) => `
    <a class="api-row ${dep ? 'deprecated' : ''}" href="/api-docs" target="_blank">
      <span class="method m-${m}">${m.toUpperCase()}</span>
      <div class="p"><b>${p}</b><span>${d}</span></div>
      <div class="ic">${sec ? lock : ''}${dep ? '<span class="dep">deprecated</span>' : ''}${star}<span>›</span></div>
    </a>`).join('');
}

/* ================= Авторизация ================= */
function openAuth(title, sub) {
  $('#authMain').style.display = ''; $('#authVerify').style.display = 'none';
  $('#authTitle').textContent = title || 'Добро пожаловать';
  $('#authSub').textContent = sub || 'Войдите, чтобы бронировать туры и машины.';
  $('#loginErr').textContent = $('#regErr').textContent = '';
  openModal('authModal');
}
function requireAuth(fn) {
  if (S.user) return fn();
  S.pending = fn;
  openAuth('Почти готово', 'Войдите или зарегистрируйтесь — и бронирование оформится сразу.');
}
function loggedIn(r) {
  S.token = r.token; S.user = r.user; localStorage.setItem('alatoo_token', r.token);
  renderAuth(); closeModal('authModal');
  toast(`Салам, ${esc(r.user.name.split(' ')[0])}! Вы вошли ✓`);
  const p = S.pending; S.pending = null; if (p) p();
}
$$('.tabs button').forEach((b) => b.onclick = () => {
  $$('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
  $('#loginForm').style.display = b.dataset.tab === 'login' ? '' : 'none';
  $('#regForm').style.display = b.dataset.tab === 'register' ? '' : 'none';
});
$('#loginForm').onsubmit = async (e) => {
  e.preventDefault(); const f = new FormData(e.target); $('#loginErr').textContent = '';
  try { loggedIn(await api('/api/auth/login', { method: 'POST', body: Object.fromEntries(f) })); }
  catch (err) {
    if (err.data?.needVerification) {
      try { showVerify(await api('/api/auth/resend', { method: 'POST', body: { email: err.data.email } })); } catch (e2) { $('#loginErr').textContent = e2.message; }
    } else $('#loginErr').textContent = err.message;
  }
};
$('#regForm').onsubmit = async (e) => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); $('#regErr').textContent = '';
  if (f.password !== f.password2) { $('#regErr').textContent = 'Пароли не совпадают'; return; }
  const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Отправляем письмо…';
  try { showVerify(await api('/api/auth/register', { method: 'POST', body: f })); }
  catch (err) { $('#regErr').textContent = err.message; }
  finally { btn.disabled = false; btn.textContent = 'Получить код на почту'; }
};
function showVerify(r) {
  S.verifyEmail = r.email;
  $('#authMain').style.display = 'none'; $('#authVerify').style.display = '';
  $('#vEmail').textContent = r.email; $('#vErr').textContent = '';
  const note = $('#vNote');
  if (r.delivery === 'ethereal' && r.previewUrl) { note.style.display = ''; note.innerHTML = `Свой почтовый сервер ещё не подключён, поэтому письмо ушло в тестовый ящик. <a href="${esc(r.previewUrl)}" target="_blank">Открыть письмо с кодом ↗</a><br><span style="opacity:.7">Чтобы письма приходили на настоящую почту — заполните SMTP в файле .env (см. README).</span>`; }
  else if (r.delivery === 'console') { note.style.display = ''; note.innerHTML = 'Почта для отправки кодов ещё не подключена. Администратору: откройте <a href="/admin" target="_blank">Админ-панель → Почта</a> и подключите Gmail. Пока код показан в окне Терминала.'; }
  else note.style.display = 'none';
  const box = $('#codebox');
  box.innerHTML = Array.from({ length: 6 }, () => '<input inputmode="numeric" maxlength="1" autocomplete="one-time-code">').join('');
  const ins = $$('input', box);
  ins.forEach((inp, i) => {
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, ''); if (inp.value && ins[i + 1]) ins[i + 1].focus(); if (ins.every((x) => x.value)) $('#verifyForm').requestSubmit(); };
    inp.onkeydown = (e) => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); };
    inp.onpaste = (e) => { const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (d.length) { e.preventDefault(); d.split('').forEach((c, k) => ins[k] && (ins[k].value = c)); ins[Math.min(d.length, 5)].focus(); if (d.length === 6) $('#verifyForm').requestSubmit(); } };
  });
  setTimeout(() => ins[0].focus(), 50);
}
$('#verifyForm').onsubmit = async (e) => {
  e.preventDefault();
  const code = $$('#codebox input').map((i) => i.value).join('');
  if (code.length < 6) { $('#vErr').textContent = 'Введите все 6 цифр'; return; }
  try { loggedIn(await api('/api/auth/verify', { method: 'POST', body: { email: S.verifyEmail, code } })); }
  catch (err) { $('#vErr').textContent = err.message; $$('#codebox input').forEach((i) => i.value = ''); $('#codebox input').focus(); }
};
$('#resend').onclick = async () => { try { showVerify(await api('/api/auth/resend', { method: 'POST', body: { email: S.verifyEmail } })); toast('Новый код отправлен'); } catch (e) { $('#vErr').textContent = e.message; } };
$('#vBack').onclick = () => { $('#authMain').style.display = ''; $('#authVerify').style.display = 'none'; };

function setupGoogle() {
  const slot = $('#gsiBtn');
  const fallback = () => {
    slot.innerHTML = `<button class="gbtn" type="button"><svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Продолжить с Google</button>`;
    slot.querySelector('button').onclick = () => {
      const msg = S.config.googleClientId ? 'Не удалось загрузить Google — проверьте интернет' : 'Вход через Google нужно включить: добавьте GOOGLE_CLIENT_ID в файл .env (инструкция в README.md)';
      ($('#loginForm').style.display !== 'none' ? $('#loginErr') : $('#regErr')).textContent = msg;
    };
  };
  if (!S.config.googleClientId) return fallback();
  let tries = 0;
  const t = setInterval(() => {
    if (window.google?.accounts?.id) {
      clearInterval(t);
      google.accounts.id.initialize({
        client_id: S.config.googleClientId,
        callback: async (resp) => { try { loggedIn(await api('/api/auth/google', { method: 'POST', body: { credential: resp.credential } })); } catch (e) { $('#loginErr').textContent = e.message; } }
      });
      slot.innerHTML = '';
      google.accounts.id.renderButton(slot, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 380, locale: 'ru' });
    } else if (++tries > 40) { clearInterval(t); fallback(); }
  }, 150);
}

/* ================= Мои брони ================= */
const ST = { new: 'Новая', confirmed: 'Подтверждена', done: 'Завершена', cancelled: 'Отменена' };
async function openMy() {
  openModal('myModal'); $('#myList').innerHTML = '<p class="sub">Загрузка…</p>';
  try {
    const list = await api('/api/bookings/my');
    $('#myList').innerHTML = list.length ? list.map((b) => `
      <div class="bk"><div class="t"><b>${esc(b.title)}</b><span>${esc(b.date)}${b.endDate ? ' — ' + esc(b.endDate) : ''} · ${b.people} чел. · ${fmt(b.total)} сом</span></div>
      <span class="st st-${b.status}">${ST[b.status]}</span>
      ${b.status === 'new' ? `<button class="link" data-cancel="${b.id}">Отменить</button>` : ''}</div>`).join('')
      : '<p class="sub">Пока нет бронирований. Выберите тур или соберите свой маршрут!</p>';
    $$('[data-cancel]').forEach((x) => x.onclick = async () => { await api('/api/bookings/' + x.dataset.cancel, { method: 'DELETE' }); toast('Бронирование отменено'); openMy(); });
  } catch (e) { $('#myList').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}
function booked(b) { toast(`Готово! «${esc(b.title)}» · ${fmt(b.total)} сом`); setTimeout(openMy, 600); }

/* ================= Анимации ================= */
function counters() {
  $$('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count), t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 1600), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
    setTimeout(() => requestAnimationFrame(step), 400);
  });
}
function reveal() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.reveal').forEach((el) => io.observe(el));
}
init();
