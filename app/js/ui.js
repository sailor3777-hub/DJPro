'use strict';
/* Детали интерфейса: карбон, шурупы, кнопки, ручки, окна. */

const LED = '#19F0D8', DECK_COLORS = { A: '#19F0D8', B: '#86B4FF' };
const MEL_COLORS = ['#19F0D8', '#86B4FF', '#FFB020', '#FF7AC6', '#9CFF6A', '#C59BFF', '#FF8A5C', '#F5F27A'];
const melColor = m => MEL_COLORS[Math.max(0, Studio.melodies.indexOf(m)) % MEL_COLORS.length];

(function carbon() {
  const c = h('canvas', { width: 24, height: 24 }), g = c.getContext('2d');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const hor = (i + j) % 4 < 2, x = i * 6, y = j * 6;
    const gr = hor ? g.createLinearGradient(0, y, 0, y + 6) : g.createLinearGradient(x, 0, x + 6, 0);
    gr.addColorStop(0, '#0A0B0C'); gr.addColorStop(.5, hor ? '#2A2E32' : '#202327'); gr.addColorStop(1, '#0A0B0C');
    g.fillStyle = gr; g.fillRect(x, y, 6, 6);
  }
  document.documentElement.style.setProperty('--carbon', `url(${c.toDataURL()})`);
})();

function screws(plate) {
  const star = []; for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, r = 3.5 * (.8 + .2 * Math.cos(6 * t)); star.push((6 + r * Math.cos(t)).toFixed(2) + ',' + (6 + r * Math.sin(t)).toFixed(2)); }
  const box = document.createDocumentFragment();
  for (let i = 0; i < 4; i++) {
    const t = document.createElement('template');
    t.innerHTML = `<svg class="screw" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5.7" fill="#17191b" stroke="#000" stroke-width=".6"/><path d="M1.4 4A5.2 5.2 0 0 1 10.6 4" fill="none" stroke="#8d949b" stroke-width=".7"/><polygon points="${star.join(' ')}" fill="#000" stroke="#33383c" stroke-width=".3" transform="rotate(${Math.floor(Math.random() * 60)} 6 6)"/></svg>`;
    box.append(t.content);
  }
  plate.prepend(box); return plate;
}
const plate = (cls, ...kids) => screws(h('section', { class: 'plate ' + cls }, ...kids));

const btn = (text, tip, fn, cls = '') => h('button', { class: cls, tip, type: 'button', onclick: fn }, text);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 180);
  if (e.detail) b.blur(); // после мыши пробел и буквы снова управляют программой
}, true);

/* Двойной щелчок мышью или двойное касание */
function onDouble(el, fn) {
  el.addEventListener('dblclick', fn);
  let last = 0, x = 0, y = 0;
  el.addEventListener('pointerdown', e => { x = e.clientX; y = e.clientY; });
  el.addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch') return;
    if (Math.hypot(e.clientX - x, e.clientY - y) > 10) { last = 0; return; }
    if (e.timeStamp - last < 330) { last = 0; setTimeout(fn); } else last = e.timeStamp;
  });
}

/* Телефон: подержать палец на кнопке или ручке, чтобы увидеть подсказку */
if (PHONE) {
  let timer = 0, x = 0, y = 0, shown = false;
  addEventListener('pointerdown', e => {
    shown = false; clearTimeout(timer); x = e.clientX; y = e.clientY;
    const t = e.target.closest && e.target.closest('button[data-tip],.knob[data-tip]'); if (!t) return;
    timer = setTimeout(() => {
      shown = true;
      if (t.classList.contains('hot') && t.classList.contains('on')) t.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      else toast(t.dataset.tip);
    }, 550);
  }, true);
  addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) clearTimeout(timer); }, true);
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => clearTimeout(timer), true);
  addEventListener('click', e => { if (shown) { shown = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
}

/* Ручка: тянуть вверх-вниз, колесо, стрелки, двойной щелчок — сброс */
function knob(label, tip, { min = 0, max = 1, val = 0, def = val }, fn) {
  const cap = h('div', { class: 'cap' }), ring = h('div', { class: 'ring' }, cap);
  const el = h('div', { class: 'knob', role: 'slider', tabindex: 0, 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max, tip }, ring, h('span', {}, label));
  let v = val;
  const draw = () => {
    const a = (v - min) / (max - min) * 270, z = min < 0 ? 135 : 0;
    el.style.setProperty('--a', a - 135 + 'deg'); el.style.setProperty('--s', Math.min(a, z) + 'deg'); el.style.setProperty('--e', Math.max(a, z) + 'deg');
    el.setAttribute('aria-valuenow', v.toFixed(2));
  };
  el.set = (x, silent) => { v = clamp(x, min, max); draw(); if (!silent) fn(v); };
  el.get = () => v;
  el.addEventListener('pointerdown', e => {
    if (e.button) return; el.setPointerCapture(e.pointerId); let y = e.clientY;
    const mv = e => { const k = e.shiftKey ? 600 : 150; el.set(v + (y - e.clientY) / k * (max - min)); y = e.clientY; };
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
  onDouble(el, () => el.set(def));
  el.addEventListener('wheel', e => { e.preventDefault(); el.set(v - Math.sign(e.deltaY) * (max - min) / 40); }, { passive: false });
  el.addEventListener('keydown', e => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); el.set(v + d * (max - min) / 40); }
  });
  draw(); return el;
}

function fader(cls, tip, { min = 0, max = 1, val, def = val }, fn) {
  const r = h('input', { type: 'range', class: cls, min, max, step: 'any', tip, 'aria-label': tip });
  r.value = val;
  r.addEventListener('input', () => fn(+r.value));
  onDouble(r, () => { r.value = def; fn(def); });
  r.addEventListener('pointerup', () => r.blur());
  r.set = x => { r.value = x; };
  return r;
}

/* Холст под размер элемента и плотность экрана */
const dpr = () => PHONE ? Math.min(devicePixelRatio, 2) : devicePixelRatio || 1; // на телефоне плотнее 2 глаз не видит, а батарея замечает
function fit(c) {
  const r = dpr(), w = Math.round(c.clientWidth * r), hh = Math.round(c.clientHeight * r);
  if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
  const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, c.clientWidth, c.clientHeight);
  return [g, c.clientWidth, c.clientHeight];
}

function drawMeter(c, v) {
  const [g, w, hh] = fit(c), n = Math.floor(hh / 5);
  for (let i = 0; i < n; i++) {
    const f = i / n, on = f < v;
    g.fillStyle = f > .93 ? (on ? '#FF2A2A' : '#2a0c0c') : f > .8 ? (on ? '#FFB020' : '#2a200c') : (on ? LED : '#0d2b24');
    g.fillRect(1, hh - i * 5 - 4, w - 2, 3.5);
  }
}

function toast(text, bad) {
  const t = h('div', { class: 'screen' + (bad ? ' bad' : '') }, text);
  if (PHONE) $('#toasts').replaceChildren(); // на маленьком экране одно сообщение за раз
  $('#toasts').append(t);
  setTimeout(() => t.remove(), bad ? 7000 : 3800);
}

function dialog(title, body, buttons) {
  return new Promise(done => {
    const d = h('dialog', { class: 'plate', 'aria-label': title }, h('h2', {}, title), body,
      h('div', { class: 'row', style: 'justify-content:flex-end;margin-top:16px' }, buttons.map(([t, v, c]) => btn(t, null, () => { d.result = typeof v === 'function' ? v() : v; d.close(); }, c))));
    screws(d); document.body.append(d);
    d.addEventListener('close', () => { d.remove(); done(d.result); });
    d.showModal();
  });
}
const confirmBox = (title, text) => dialog(title, h('p', {}, text), [['Отмена', false, 'quiet'], ['Удалить', true, 'rec']]);
function askName(title, value) {
  const i = h('input', { style: 'width:360px;max-width:100%;margin-top:14px', maxlength: 80, 'aria-label': title }); const shown = i.value = T(value);
  const result = () => { const v = i.value.trim(); return v && v !== shown ? v : null; }; // не изменили имя: не закрепляем перевод
  const p = dialog(title, i, [['Отмена', null, 'quiet'], ['Готово', () => result()]]);
  i.addEventListener('keydown', e => { if (e.key === 'Enter') { const d = i.closest('dialog'); d.result = result(); d.close(); } });
  i.select(); return p;
}

/* Что написано на клавише: на немецкой клавиатуре Z и Y переставлены. Для кириллицы показываем латинскую букву */
let keyLayout = null;
function keyLabel(ch) {
  const s = keyLayout && keyLayout.get(ch === ';' ? 'Semicolon' : 'Key' + ch);
  return s && /^[a-zäöüß;]$/i.test(s) ? s.toUpperCase() : ch;
}

/* Строка подсказок внизу окна */
const HINT = 'Наведи мышку на любую кнопку или ручку, и здесь появится объяснение, что она делает.';
document.addEventListener('pointerover', e => { const t = e.target.closest && e.target.closest('[data-tip]'); $('#hint').textContent = t ? t.dataset.tip : T(HINT); });

/* Запуск долгой операции: кнопка блокируется, ошибка показывается */
async function busy(b, fn) {
  if (b) b.disabled = true;
  try { return await fn(); } catch (e) { console.error(e); toast(L('Не получилось: {0}', e.message), true); }
  finally { if (b) b.disabled = false; }
}
