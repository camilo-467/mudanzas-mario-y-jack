// Interfaz de la calculadora. Todo el texto se inserta con textContent (nunca innerHTML).
import { CONFIG } from './config.js';
import { estimate, clampInt, volumeFromCm, MAX_QTY, MAX_FLOOR, MAX_KM } from './pricing.js';

const STORAGE_KEY = 'mudanzas-calc-v1';
const $ = (id) => document.getElementById(id);

const money = new Intl.NumberFormat(CONFIG.locale, { style: 'currency', currency: CONFIG.currency, maximumFractionDigits: 0 });
const num1 = new Intl.NumberFormat(CONFIG.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtM3 = (v) => `${num1.format(v)} m³`;
const fmtRange = (r) => `${money.format(r.min)} – ${money.format(r.max)}`;

// Índice de muebles por id para validar lo que venga de localStorage.
const ITEMS = new Map(CONFIG.rooms.flatMap((room) => room.items.map((it) => [it.id, { ...it, room: room.id }])));

/** Estado de la calculadora (sin datos personales salvo origen/destino/nota, que no se guardan). */
const state = {
  qty: {},
  custom: [],
  routeId: CONFIG.routes[0].id,
  km: '',
  origin: { floor: 0, lift: true },
  destination: { floor: 0, lift: true },
  date: '',
  extras: [],
};

// ---------- Utilidades ----------

/** Crea un elemento con atributos y texto de forma segura. */
function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class') node.className = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Limpia texto libre: quita caracteres de control y recorta a la longitud máxima. */
function cleanText(value, max) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function cleanMultiline(value, max) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}

function floorLabel(n) {
  if (n === 0) return 'Bajo';
  if (n >= MAX_FLOOR) return `${MAX_FLOOR}.ª o más`;
  return `${n}.ª`;
}

// ---------- Persistencia local (solo inventario y opciones, nunca direcciones ni notas) ----------

function save() {
  try {
    const data = { v: 1, qty: state.qty, custom: state.custom, routeId: state.routeId, km: state.km, origin: state.origin, destination: state.destination, date: state.date, extras: state.extras };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Sin almacenamiento disponible (modo privado o bloqueado): la calculadora sigue funcionando.
  }
}

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return;
  }
  if (!raw) return;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return;
  }
  if (!data || typeof data !== 'object' || data.v !== 1) return;

  // Se valida cada campo: lo guardado podría estar manipulado.
  if (data.qty && typeof data.qty === 'object') {
    for (const [id, q] of Object.entries(data.qty)) {
      if (ITEMS.has(id)) {
        const n = clampInt(q, 0, MAX_QTY);
        if (n > 0) state.qty[id] = n;
      }
    }
  }
  if (Array.isArray(data.custom)) {
    state.custom = data.custom.slice(0, 30).flatMap((c) => {
      const label = cleanText(c?.label, 40);
      const volume = Number(c?.volume);
      const qty = clampInt(c?.qty, 1, MAX_QTY);
      if (!label || !Number.isFinite(volume) || volume <= 0 || volume > 64) return [];
      return [{ id: `c${Math.random().toString(36).slice(2, 9)}`, label, volume, qty }];
    });
  }
  if (CONFIG.routes.some((r) => r.id === data.routeId)) state.routeId = data.routeId;
  const km = clampInt(data.km, 0, MAX_KM);
  state.km = km > 0 ? String(km) : '';
  for (const side of ['origin', 'destination']) {
    const s = data[side];
    if (s && typeof s === 'object') state[side] = { floor: clampInt(s.floor, 0, MAX_FLOOR), lift: s.lift !== false };
  }
  if (typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)) state.date = data.date;
  if (Array.isArray(data.extras)) {
    const ids = new Set(CONFIG.extras.map((e) => e.id));
    state.extras = data.extras.filter((id) => ids.has(id));
  }
}

// ---------- Construcción de la interfaz ----------

function bindBusiness() {
  const b = CONFIG.business;
  for (const node of document.querySelectorAll('[data-bind]')) {
    const key = node.dataset.bind;
    if (typeof b[key] === 'string' && b[key]) node.textContent = b[key];
  }
  const missing = !b.whatsapp && !b.phone && !b.email;
  $('demo-banner').hidden = !(CONFIG.demoMode || missing);

  if (b.phone) {
    $('btn-call').href = `tel:${b.phone.replace(/[^\d+]/g, '')}`;
    $('btn-call').hidden = false;
  }
  if (b.email) $('btn-email').hidden = false;

  // Contacto visible también como texto (por si el enlace no abre en ese dispositivo).
  const parts = [];
  if (b.phone) parts.push(`Teléfono ${b.phone}`);
  if (b.email) parts.push(`Correo ${b.email}`);
  $('contact-text').textContent = parts.join(' · ');

  const legal = [b.legalName, b.nif && `NIF ${b.nif}`, b.address].filter(Boolean).join(' · ');
  $('foot-legal').textContent = legal;

  if (b.reviewsUrl && /^https:\/\//.test(b.reviewsUrl)) {
    $('reviews-link').href = b.reviewsUrl;
    $('reviews').hidden = false;
  }
}

function renderPresets() {
  const list = $('preset-list');
  for (const preset of CONFIG.presets) {
    const volume = Object.entries(preset.items).reduce((acc, [id, q]) => acc + (ITEMS.get(id)?.volume ?? 0) * q, 0);
    const btn = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', dataset: { preset: preset.id } });
    btn.append(el('span', {}, preset.label), el('small', {}, `≈ ${Math.round(volume)} m³`));
    btn.addEventListener('click', () => applyPreset(preset));
    list.append(btn);
  }
}

function applyPreset(preset) {
  state.qty = {};
  for (const [id, q] of Object.entries(preset.items)) {
    if (ITEMS.has(id)) state.qty[id] = clampInt(q, 0, MAX_QTY);
  }
  for (const btn of document.querySelectorAll('[data-preset]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.preset === preset.id));
  }
  syncSteppers();
  update();
  $('rooms').querySelector('details')?.setAttribute('open', '');
}

function renderRooms() {
  const wrap = $('rooms');
  CONFIG.rooms.forEach((room, index) => {
    const details = el('details', { class: 'room', open: index === 0, dataset: { room: room.id } });
    const summary = el('summary');
    summary.append(el('span', {}, room.label), el('span', { class: 'badge', dataset: { count: room.id } }, ''));
    details.append(summary);
    const ul = el('ul', { class: 'items' });
    for (const item of room.items) ul.append(stepperRow(item));
    details.append(ul);
    wrap.append(details);
  });
}

function stepperRow(item) {
  const li = el('li', { class: 'item', dataset: { item: item.id, name: item.label.toLowerCase() } });
  const info = el('div', { class: 'item-info' });
  info.append(el('span', { class: 'item-name' }, item.label), el('small', {}, `${num1.format(item.volume)} m³ por unidad`));
  const controls = el('div', { class: 'stepper' });
  const minus = el('button', { type: 'button', class: 'step', 'aria-label': `Quitar ${item.label}` }, '−');
  const out = el('output', { class: 'qty', 'aria-label': `Cantidad de ${item.label}` }, '0');
  const plus = el('button', { type: 'button', class: 'step plus', 'aria-label': `Añadir ${item.label}` }, '+');
  minus.addEventListener('click', () => changeQty(item.id, -1));
  plus.addEventListener('click', () => changeQty(item.id, 1));
  controls.append(minus, out, plus);
  li.append(info, controls);
  return li;
}

function changeQty(id, delta) {
  const next = clampInt((state.qty[id] ?? 0) + delta, 0, MAX_QTY);
  if (next === 0) delete state.qty[id];
  else state.qty[id] = next;
  clearPresetSelection();
  syncSteppers();
  update();
}

function clearPresetSelection() {
  for (const btn of document.querySelectorAll('[data-preset]')) btn.setAttribute('aria-pressed', 'false');
}

function syncSteppers() {
  for (const li of document.querySelectorAll('.item')) {
    const q = state.qty[li.dataset.item] ?? 0;
    li.querySelector('.qty').textContent = String(q);
    li.querySelector('.step').disabled = q === 0;
    li.classList.toggle('on', q > 0);
  }
  for (const room of CONFIG.rooms) {
    const count = room.items.reduce((acc, it) => acc + (state.qty[it.id] ?? 0), 0);
    const badge = document.querySelector(`[data-count="${room.id}"]`);
    badge.textContent = count > 0 ? String(count) : '';
  }
}

function setupSearch() {
  $('item-search').addEventListener('input', (e) => {
    const term = cleanText(e.target.value, 40).toLowerCase();
    let visible = 0;
    for (const details of document.querySelectorAll('.room')) {
      let roomVisible = 0;
      for (const li of details.querySelectorAll('.item')) {
        const match = !term || li.dataset.name.includes(term);
        li.hidden = !match;
        if (match) roomVisible += 1;
      }
      details.hidden = roomVisible === 0;
      if (term && roomVisible > 0) details.open = true;
      visible += roomVisible;
    }
    $('search-empty').hidden = visible > 0;
  });
}

function renderCustom() {
  const list = $('custom-list');
  list.replaceChildren();
  for (const c of state.custom) {
    const li = el('li');
    li.append(el('span', {}, `${c.qty} × ${c.label} (${num1.format(c.volume)} m³/ud.)`));
    const del = el('button', { type: 'button', class: 'btn link', 'aria-label': `Quitar ${c.label}` }, 'Quitar');
    del.addEventListener('click', () => {
      state.custom = state.custom.filter((x) => x.id !== c.id);
      renderCustom();
      update();
    });
    li.append(del);
    list.append(li);
  }
}

function setupCustom() {
  $('c-add').addEventListener('click', () => {
    const error = $('c-error');
    const label = cleanText($('c-name').value, 40);
    const volume = volumeFromCm($('c-l').value, $('c-w').value, $('c-h').value);
    const qty = clampInt($('c-q').value, 1, MAX_QTY);
    let message = '';
    if (!label) message = 'Escribe el nombre del bulto.';
    else if (volume === null) message = 'Las medidas deben estar entre 1 y 400 cm.';
    else if (state.custom.length >= 30) message = 'Has llegado al máximo de 30 bultos personalizados.';
    if (message) {
      error.textContent = message;
      error.hidden = false;
      return;
    }
    error.hidden = true;
    state.custom.push({ id: `c${Date.now().toString(36)}`, label, volume: Math.max(volume, 0.01), qty });
    for (const id of ['c-name', 'c-l', 'c-w', 'c-h']) $(id).value = '';
    $('c-q').value = '1';
    renderCustom();
    update();
    $('c-name').focus();
  });
}

function renderRoutes() {
  const list = $('route-list');
  for (const r of CONFIG.routes) {
    const label = el('label', { class: 'option' });
    const input = el('input', { type: 'radio', name: 'route', value: r.id });
    input.addEventListener('change', () => {
      state.routeId = r.id;
      state.km = '';
      $('km').value = '';
      update();
    });
    const text = el('span');
    text.append(el('strong', {}, r.label), el('small', {}, `Hasta ${r.maxKm} km · ${r.rate.min}–${r.rate.max} €/m³`));
    label.append(input, text);
    list.append(label);
  }
}

function renderFloors() {
  for (const side of ['origin', 'destination']) {
    const select = $(`${side}-floor`);
    for (let i = 0; i <= MAX_FLOOR; i += 1) select.append(el('option', { value: i }, floorLabel(i)));
    select.addEventListener('change', () => {
      state[side].floor = clampInt(select.value, 0, MAX_FLOOR);
      update();
    });
    $(`${side}-lift`).addEventListener('change', (e) => {
      state[side].lift = e.target.checked;
      update();
    });
  }
}

function renderExtras() {
  const list = $('extra-list');
  for (const extra of CONFIG.extras) {
    const label = el('label', { class: 'extra' });
    const input = el('input', { type: 'checkbox', value: extra.id });
    input.addEventListener('change', () => {
      const set = new Set(state.extras);
      if (input.checked) set.add(extra.id);
      else set.delete(extra.id);
      state.extras = [...set];
      update();
    });
    const text = el('span');
    text.append(el('strong', {}, extra.label), el('small', {}, extra.hint));
    const price = el('span', { class: 'extra-price' }, extra.price ? `+${extra.price.min}–${extra.price.max} €` : 'A consultar');
    label.append(input, text, price);
    list.append(label);
  }
}

function setupInputs() {
  $('km').addEventListener('input', (e) => {
    const n = clampInt(e.target.value, 0, MAX_KM);
    state.km = n > 0 ? String(n) : '';
    update();
  });
  const dateInput = $('date');
  // Fecha mínima: hoy en hora local (no UTC).
  const now = new Date();
  dateInput.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  dateInput.addEventListener('change', () => {
    state.date = /^\d{4}-\d{2}-\d{2}$/.test(dateInput.value) ? dateInput.value : '';
    update();
  });
  for (const id of ['origin', 'destination']) {
    $(id).addEventListener('input', () => {
      $(`${id}-err`).hidden = true;
      $(id).removeAttribute('aria-invalid');
      updateMessage();
    });
  }
  $('note').addEventListener('input', updateMessage);
  $('reset').addEventListener('click', () => {
    state.qty = {};
    state.custom = [];
    state.extras = [];
    state.km = '';
    state.date = '';
    state.routeId = CONFIG.routes[0].id;
    state.origin = { floor: 0, lift: true };
    state.destination = { floor: 0, lift: true };
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nada que borrar.
    }
    clearPresetSelection();
    syncFormFromState();
    renderCustom();
    syncSteppers();
    update();
  });
}

/** Refleja el estado en los controles del formulario (al cargar o reiniciar). */
function syncFormFromState() {
  $('km').value = state.km;
  $('date').value = state.date;
  for (const side of ['origin', 'destination']) {
    $(`${side}-floor`).value = String(state[side].floor);
    $(`${side}-lift`).checked = state[side].lift;
  }
  for (const input of document.querySelectorAll('#extra-list input')) input.checked = state.extras.includes(input.value);
}

// ---------- Cálculo y resumen ----------

function currentLines() {
  const lines = Object.entries(state.qty).map(([id, qty]) => ({ id, label: ITEMS.get(id).label, volume: ITEMS.get(id).volume, qty }));
  return lines.concat(state.custom.map((c) => ({ id: c.id, label: c.label, volume: c.volume, qty: c.qty })));
}

let lastResult = null;
let liveTimer = 0;

function update() {
  const result = estimate({
    lines: currentLines(),
    km: state.km,
    routeId: state.routeId,
    origin: state.origin,
    destination: state.destination,
    date: state.date,
    extras: state.extras,
  }, CONFIG);
  lastResult = result;

  // Tipo de traslado marcado (automático si hay km).
  const activeRoute = result.route?.id ?? (state.km ? null : state.routeId);
  for (const input of document.querySelectorAll('input[name="route"]')) input.checked = input.value === activeRoute;
  $('route-out').hidden = !result.outOfRange;

  // Camión y cabecera.
  const vehicleText = result.trips > 1 ? `${result.vehicle.label} (${result.trips} viajes)` : result.vehicle.label;
  const fill = $('truck-fill');
  fill.setAttribute('width', String(Math.round(192 * (result.loadPct / 100))));
  $('truck-label').textContent = `${result.loadPct} %`;
  $('hero-volume').textContent = fmtM3(result.volume);
  $('hero-vehicle').textContent = vehicleText;

  // Resumen.
  const hasTotal = Boolean(result.total);
  $('sum-empty').hidden = !result.empty;
  $('sum-body').hidden = result.empty;
  $('sum-price').textContent = hasTotal ? fmtRange(result.total) : 'Precio a medida';
  $('sum-volume').textContent = `${fmtM3(result.volume)} · ${result.pieces} ${result.pieces === 1 ? 'bulto' : 'bultos'}`;
  $('sum-vehicle').textContent = `${vehicleText}, ${result.loadPct} % de carga`;
  $('sum-meter').style.width = `${result.loadPct}%`;

  const list = $('sum-breakdown');
  list.replaceChildren();
  for (const line of result.breakdown) {
    const li = el('li');
    li.append(el('span', {}, line.label), el('span', { class: 'amt' }, fmtRange({ min: Math.round(line.min), max: Math.round(line.max) })));
    list.append(li);
  }
  const consult = result.consultExtras;
  $('sum-consult').hidden = consult.length === 0;
  $('sum-consult').textContent = consult.length ? `A consultar aparte: ${consult.map((e) => e.label).join(', ')}.` : '';
  $('sum-vat').textContent = CONFIG.vatNote || 'Impuestos: la empresa confirmará si el IVA está incluido.';

  $('mbar-price').textContent = hasTotal ? fmtRange(result.total) : result.empty ? 'Añade muebles' : 'Precio a medida';
  $('mbar-volume').textContent = fmtM3(result.volume);

  updateMessage();
  save();

  // Anuncio para lectores de pantalla, con retardo para no saturar.
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => {
    $('live').textContent = result.empty
      ? 'Sin muebles seleccionados.'
      : `${fmtM3(result.volume)}, ${vehicleText}. ${hasTotal ? `Entre ${money.format(result.total.min)} y ${money.format(result.total.max)}.` : 'Precio a medida.'}`;
  }, 700);
}

function buildMessage() {
  const r = lastResult;
  if (!r) return '';
  const origin = cleanText($('origin').value, 80) || 'por indicar';
  const destination = cleanText($('destination').value, 80) || 'por indicar';
  const note = cleanMultiline($('note').value, 500);
  const access = (s) => `${floorLabel(s.floor)}${s.floor > 0 ? (s.lift ? ', con ascensor' : ', sin ascensor') : ''}`;
  const lines = currentLines();
  const out = [];
  out.push(`Hola, ${CONFIG.business.name}. Os envío mi ficha de mudanza desde la calculadora web:`);
  out.push('');
  out.push('RUTA');
  out.push(`- Origen: ${origin} (${access(state.origin)})`);
  out.push(`- Destino: ${destination} (${access(state.destination)})`);
  out.push(`- Traslado: ${r.route ? r.route.label : 'fuera de las rutas habituales'}${state.km ? ` (unos ${state.km} km)` : ''}`);
  out.push(`- Fecha: ${state.date ? new Intl.DateTimeFormat(CONFIG.locale, { dateStyle: 'full' }).format(new Date(`${state.date}T12:00:00`)) : 'por concretar'}`);
  out.push('');
  out.push(`INVENTARIO (${r.pieces} bultos, ${fmtM3(r.volume)})`);
  if (lines.length === 0) out.push('- Sin muebles indicados');
  for (const l of lines) out.push(`- ${l.qty} × ${l.label}`);
  out.push('');
  out.push('SERVICIOS EXTRA');
  const extras = CONFIG.extras.filter((e) => state.extras.includes(e.id));
  out.push(extras.length ? extras.map((e) => `- ${e.label}`).join('\n') : '- Ninguno');
  if (note) {
    out.push('');
    out.push(`NOTA: ${note}`);
  }
  out.push('');
  out.push(`Vehículo sugerido: ${r.vehicle.label}${r.trips > 1 ? ` (${r.trips} viajes)` : ''}`);
  out.push(`Horquilla orientativa: ${r.total ? fmtRange(r.total) : 'a medida'}`);
  out.push('');
  out.push('Quedo a la espera de vuestro precio cerrado. Gracias.');
  return out.join('\n');
}

function updateMessage() {
  const message = buildMessage();
  $('sum-message').textContent = message;
  const digits = CONFIG.business.whatsapp.replace(/\D/g, '');
  // Sin número configurado, WhatsApp deja elegir el chat (útil en la vista previa).
  $('btn-whatsapp').href = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  if (CONFIG.business.email) {
    const subject = encodeURIComponent('Solicitud de presupuesto de mudanza');
    $('btn-email').href = `mailto:${CONFIG.business.email}?subject=${subject}&body=${encodeURIComponent(message)}`;
  }
}

/** Antes de enviar: exige origen, destino y al menos un mueble. */
function validateForSend(event) {
  const errors = [];
  for (const id of ['origin', 'destination']) {
    const ok = cleanText($(id).value, 80).length >= 2;
    $(`${id}-err`).hidden = ok;
    if (ok) $(id).removeAttribute('aria-invalid');
    else {
      $(id).setAttribute('aria-invalid', 'true');
      errors.push(id);
    }
  }
  const empty = !lastResult || lastResult.empty;
  const box = $('send-error');
  if (errors.length || empty) {
    event.preventDefault();
    box.textContent = empty ? 'Añade al menos un mueble o elige tu vivienda antes de enviar.' : 'Falta indicar el origen y el destino.';
    box.hidden = false;
    if (errors.length) $(errors[0]).focus();
    return false;
  }
  box.hidden = true;
  return true;
}

function setupActions() {
  $('btn-whatsapp').addEventListener('click', validateForSend);
  $('btn-email').addEventListener('click', validateForSend);
  $('btn-copy').addEventListener('click', async () => {
    const status = $('copy-status');
    const text = buildMessage();
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Ficha copiada. Pégala donde quieras.';
    } catch {
      status.textContent = 'No se pudo copiar automáticamente. Abre «Ver el mensaje» y cópialo a mano.';
      $('sum-message').closest('details').open = true;
    }
  });
  // Al imprimir, se abre la vista del mensaje para que salga en el PDF.
  window.addEventListener('beforeprint', () => {
    $('sum-message').closest('details').open = true;
  });
  $('btn-print').addEventListener('click', () => {
    try {
      window.print();
    } catch {
      $('copy-status').textContent = 'Este navegador no permite imprimir desde aquí.';
    }
  });
}

// ---------- Arranque ----------

function init() {
  bindBusiness();
  load();
  renderPresets();
  renderRooms();
  renderCustom();
  renderRoutes();
  renderFloors();
  renderExtras();
  setupSearch();
  setupCustom();
  setupInputs();
  setupActions();
  syncFormFromState();
  syncSteppers();
  update();
}

init();
