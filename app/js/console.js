'use strict';
/* Страница «Пульт»: две деки, микшер, фонотека, автопереход. */

const Library = { tracks: [], importing: 0 };

async function addTrack(name, blob, extra = {}) {
  let info = extra;
  if (!extra.bpm) {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    info = { ...await analyzeBpm(buf), dur: buf.duration, ...extra };
  }
  const t = { id: uid(), name, bpm: info.bpm, offset: info.offset || 0, dur: info.dur, loopAll: !!info.loopAll, sure: info.sure !== false, hot: [], added: Date.now() };
  await Store.put('blobs', blob, t.id);
  await Store.put('tracks', t);
  Library.tracks.unshift(t); renderLibrary();
  return t;
}
const saveTrack = t => Store.put('tracks', t).catch(e => toast(L('Не удалось сохранить трек: {0}', e.message), true));

async function importFiles(files, deck) {
  files = [...files]; let ok = 0, first = true;
  for (const f of files) {
    Library.importing++; renderLibrary();
    try {
      const t = await addTrack(f.name.replace(/\.[^.]+$/, ''), f); ok++;
      if (deck && first) { first = false; await loadDeck(deck, t); }
    } catch (e) { console.error(e); toast(L('«{0}» не открылся: это не музыка или файл повреждён', f.name), true); }
    Library.importing--; renderLibrary();
  }
  if (ok) toast(ok === 1 ? 'Трек добавлен, темп определён' : L('Добавлено треков: {0}', ok));
}

async function loadDeck(deck, t) {
  const blob = await Store.get('blobs', t.id);
  if (!blob) { toast('Файл трека не найден в хранилище', true); return; }
  deck.loadingName = t.name; deck.onchange();
  try { await deck.load(t, blob); }
  catch (e) { console.error(e); toast(L('Трек не загрузился: {0}', e.message), true); }
  finally { deck.loadingName = null; deck.onchange(); }
}

const picker = h('input', { type: 'file', accept: 'audio/*,.mp3,.wav,.ogg,.flac,.m4a', multiple: true, hidden: true });
let pickFor = null;
picker.addEventListener('change', () => { if (picker.files.length) importFiles(picker.files, pickFor); picker.value = ''; });
const pick = deck => { pickFor = deck; picker.click(); };

/* ---------- Дека ---------- */
function deckView(d) {
  const color = DECK_COLORS[d.id];
  const name = h('div', { class: 'name' }), sub = h('small'), time = h('div', { class: 'big num' }), bpm = h('div', { class: 'big num' });
  const zoom = h('canvas', { class: 'screen zoom', style: 'cursor:ew-resize', tip: 'Волна трека. Вертикальные линии это удары. Когда обе деки звучат в такт, линии стоят друг под другом. Потяни, чтобы перемотать.' });
  const over = h('canvas', { class: 'screen', style: 'height:34px;cursor:pointer', tip: 'Весь трек целиком. Щёлкни, чтобы перейти в это место.' });
  const jog = h('canvas', { class: 'jog', tip: 'Пластинка. Трек играет: чуть ускоряет или притормаживает его. Трек стоит: плавно перематывает.' });
  const play = btn('▶ Играть', PHONE ? L('Запустить или остановить деку {0}.', d.id) : L('Запустить или остановить деку {0}. Клавиша {1}', d.id, keyLabel(d.id === 'A' ? 'Z' : 'M')), () => d.buffer ? d.toggle() : pick(d), 'big grow');
  const cue = btn('Метка', 'Трек играет: вернуться к метке и остановиться. Трек стоит: поставить метку здесь.', () => d.cuePress(), 'big');
  const sync = btn('Синхро', 'Подогнать темп и удары под другую деку. Главная кнопка, чтобы треки звучали в такт.', () => { if (!d.setSync(!d.synced)) toast('Для синхронизации нужен трек на обеих деках'); }, 'big');
  const loops = [[1, '1'], [2, '2'], [4, '4'], [8, '8'], [16, '16'], ['all', 'Всё']].map(([n, t]) => [n, btn(t, n === 'all' ? 'Повторять весь трек по кругу. Ещё раз: выключить.' : L('Повторять по кругу {0} уд. с этого места. Ещё раз: выйти из петли.', n), () => d.setLoop(n), 'small grow')]);
  const hots = [0, 1, 2, 3].map(i => {
    const b = btn('', PHONE ? 'Горячая точка: первое касание запоминает место, следующие прыгают туда. Долгое нажатие стирает.' : 'Горячая точка: первый щелчок запоминает место, следующие прыгают туда. Правая кнопка мыши стирает.', () => {
      if (!d.track) return; const hot = d.track.hot;
      if (hot[i] == null) {
        const q = d.beat, p = d.position(); hot[i] = Math.max(0, d.track.offset + Math.round((p - d.track.offset) / q) * q); saveTrack(d.track); d.onchange();
      } else d.seek(hot[i]);
    }, 'small grow hot');
    b.addEventListener('contextmenu', e => { e.preventDefault(); if (d.track && d.track.hot[i] != null) { d.track.hot[i] = null; saveTrack(d.track); d.onchange(); } });
    return b;
  });
  let range = .1;
  const tempo = fader(PHONE ? 'grow' : 'vert', PHONE ? 'Скорость трека: вправо быстрее, влево медленнее. Двойное касание возвращает исходную.' : 'Скорость трека: вверх быстрее, вниз медленнее. Двойной щелчок возвращает исходную.', { min: -range, max: range, val: 0 }, v => {
    if (d.synced) d.synced = false;
    d.setRate(1 + v); d.onchange();
  });
  const pct = h('div', { class: 'num' });
  const setBpm = v => { if (!d.track || !(v >= 40 && v <= 260)) return; d.track.bpm = Math.round(v * 100) / 100; saveTrack(d.track); if (d.loopBeats !== 'all') d.setLoop(0); d.synced ? d.matchTempo() : d.setRate(d.tempo); d.onchange(); renderLibrary(); };
  let taps = [];
  const grid = h('div', { class: 'row', style: 'gap:5px' }, h('span', { class: 'lbl', style: 'width:44px' }, 'Темп'),
    btn('÷2', 'Программа посчитала темп вдвое быстрее, чем на самом деле? Уменьшить вдвое.', () => setBpm(d.bpm / 2), 'small quiet'),
    btn('×2', 'Программа посчитала темп вдвое медленнее? Удвоить.', () => setBpm(d.bpm * 2), 'small quiet'),
    btn('Настучать', 'Щёлкай по этой кнопке в ритм музыки минимум 4 раза, и темп определится по твоим ударам.', () => {
      const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 2000) taps = []; taps.push(t);
      if (taps.length >= 4) setBpm(60000 / ((t - taps[0]) / (taps.length - 1)) / d.tempo);
    }, 'small quiet grow'));
  const gridRow = h('div', { class: 'row', style: 'gap:5px' }, h('span', { class: 'lbl', style: 'width:44px' }, 'Сетка'), btn('Удар здесь', 'Линии сетки не попадают в удары? Поставь трек точно на удар и нажми: сетка сдвинется сюда.', () => { if (d.track) { d.track.offset = mod(d.position(), d.beat); saveTrack(d.track); d.onchange(); } }, 'small quiet grow'));

  const el = plate('deck',
    h('div', { class: 'screen info', style: `--c:${color}` }, h('div', { class: 'id' }, d.id), h('div', { style: 'min-width:0' }, name, sub), time, bpm),
    zoom, over,
    h('div', { class: 'row' }, play, cue, sync),
    PHONE ? [h('div', { class: 'row pads4' }, loops.map(x => x[1])), h('div', { class: 'row pads4' }, hots),
      h('div', { class: 'mid' }, jog, h('div', { class: 'col grow' }, h('div', { class: 'row' }, tempo, pct), grid, gridRow))]
    : h('div', { class: 'mid' }, jog,
      h('div', { class: 'col grow', style: 'justify-content:space-between;gap:6px' },
        h('div', { class: 'row', style: 'gap:5px' }, h('span', { class: 'lbl', style: 'width:44px' }, 'Петля'), loops.map(x => x[1])),
        h('div', { class: 'row', style: 'gap:5px' }, h('span', { class: 'lbl', style: 'width:44px' }, 'Точки'), hots), grid, gridRow),
      h('div', { class: 'tempo' }, h('span', { class: 'lbl' }, 'Скорость'), tempo, pct)));

  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drop'); });
  el.addEventListener('dragleave', () => el.classList.remove('drop'));
  el.addEventListener('drop', e => {
    e.preventDefault(); e.stopPropagation(); el.classList.remove('drop');
    if (e.dataTransfer.files.length) return importFiles(e.dataTransfer.files, d);
    const t = Library.tracks.find(t => t.id === e.dataTransfer.getData('text/plain')); if (t) loadDeck(d, t);
  });

  over.addEventListener('pointerdown', e => d.buffer && d.seek(e.offsetX / over.clientWidth * d.duration));
  const drag = (node, move, end) => node.addEventListener('pointerdown', e => {
    if (!d.buffer) return; node.setPointerCapture(e.pointerId); let last = e;
    const mv = e => { move(e, last); last = e; }, up = () => { node.removeEventListener('pointermove', mv); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up); end && end(); };
    node.addEventListener('pointermove', mv); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  });
  drag(zoom, (e, l) => d.seek(d.position() - (e.clientX - l.clientX) / 110 * d.tempo, false), () => d.playing && d.realign());
  let bendAt = 0;
  drag(jog, (e, l) => {
    const r = jog.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    let a = Math.atan2(e.clientY - y, e.clientX - x) - Math.atan2(l.clientY - y, l.clientX - x);
    if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
    if (d.playing) { d.setBend(clamp(a * 1.5, -.35, .35)); bendAt = performance.now(); }
    else d.seek(d.pos + a / (2 * Math.PI) * 1.8);
  }, () => d.setBend(0));

  d.onchange = () => {
    const t = d.track;
    putText(name, d.loadingName ? L('Загружаю: {0}', d.loadingName) : t ? t.name : 'Дека пустая');
    putText(sub, t ? (d.synced ? L('Идёт в такт с декой {0}', d.other.id) : t.loopAll ? 'Своя мелодия, играет по кругу' : t.sure ? L('Исходный темп {0}', t.bpm) : 'Темп не распознан, настучи его вручную') : PHONE ? 'Нажми «Играть» и выбери MP3' : 'Перетащи сюда MP3 или нажми «Играть»');
    bpm.textContent = t ? (t.bpm * d.tempo).toFixed(1) : '---.-';
    putText(play, d.playing ? '❚❚ Пауза' : '▶ Играть'); play.classList.toggle('on', d.playing);
    sync.classList.toggle('on', d.synced);
    for (const [n, b] of loops) b.classList.toggle('on', d.loopBeats === n);
    hots.forEach((b, i) => { const p = t && t.hot[i]; putText(b, p != null ? fmtTime(p) : i + 1); b.classList.toggle('on', p != null); });
    const dv = d.tempo - 1; range = Math.abs(dv) <= .1001 ? .1 : .5;
    tempo.min = -range; tempo.max = range; tempo.set(dv);
    pct.textContent = (dv >= 0 ? '+' : '−') + Math.abs(dv * 100).toFixed(1) + '%';
  };
  d.onchange();

  const draw = () => {
    if (d.bend && performance.now() - bendAt > 90) d.setBend(0);
    const p = d.position(); time.textContent = d.buffer ? '-' + fmtTime((d.duration - p) / d.tempo, true) : '-:--.-';
    drawZoom(zoom, d, p, color); drawOverview(over, d, p, color); drawJog(jog, d, p, color);
  };
  return { el, draw };
}

function drawZoom(c, d, p, color) {
  const [g, w, hh] = fit(c), mid = w / 2, cy = hh / 2;
  if (d.peaks) {
    const pps = 110 / d.tempo, { amp, low, gain } = d.peaks, t0 = p - mid / pps, t1 = p + mid / pps;
    if (d.loop) { g.fillStyle = 'rgba(255,176,32,.17)'; g.fillRect((d.loop.start - t0) * pps, 0, (d.loop.end - d.loop.start) * pps, hh); }
    const step = Math.max(2, pps / PEAK_RATE), hgt = cy * .62 * Math.min(1.6, gain);
    for (let pass = 0; pass < 2; pass++) {
      const arr = pass ? low : amp; g.fillStyle = pass ? '#eafffb' : color; g.globalAlpha = pass ? .8 : .75; g.beginPath();
      for (let i0 = Math.floor(t0 * pps / step), i = i0; i * step < t1 * pps; i++) {
        const a = Math.floor(i * step / pps * PEAK_RATE), b = Math.max(a + 1, Math.floor((i + 1) * step / pps * PEAK_RATE)); let m = 0;
        for (let k = Math.max(0, a); k < b && k < arr.length; k++) if (arr[k] > m) m = arr[k];
        if (m) { const v = Math.min(cy - 2, m * hgt * 1.3); g.rect(i * step - t0 * pps, cy - v, step - .6, v * 2); }
      }
      g.fill();
    }
    g.globalAlpha = 1;
    const bt = d.beat, o = d.track.offset;
    for (let k = Math.ceil((Math.max(0, t0) - o) / bt); o + k * bt < Math.min(t1, d.duration); k++) {
      const bar = mod(k, 4) === 0; g.fillStyle = bar ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.28)'; g.fillRect((o + k * bt - t0) * pps, 0, bar ? 1.5 : 1, hh);
    }
    const mark = (t, col) => { const x = (t - t0) * pps; if (x < -9 || x > w + 9) return; g.fillStyle = col; g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x, 9); g.fill(); };
    mark(d.cue, '#FFB020'); for (const t of d.track.hot) if (t != null) mark(t, '#FF7AC6');
  }
  g.fillStyle = '#FF2A2A'; g.shadowColor = '#FF2A2A'; g.shadowBlur = 8; g.fillRect(mid - 1, 0, 2, hh); g.shadowBlur = 0;
}

const overCache = new WeakMap();
function drawOverview(c, d, p, color) {
  const [g, w, hh] = fit(c); if (!d.peaks) return;
  let im = overCache.get(c);
  if (!im || im.src !== d.peaks || im.w !== w) {
    const o = h('canvas', { width: Math.max(1, Math.round(w)), height: hh }), q = o.getContext('2d'), a = d.peaks.amp, n = a.length; q.fillStyle = color;
    for (let x = 0; x < w; x++) { let m = 0; for (let i = Math.floor(x / w * n); i < Math.floor((x + 1) / w * n); i++) if (a[i] > m) m = a[i]; const v = Math.max(1, m * hh * .9); q.fillRect(x, hh - v, 1, v); }
    im = { src: d.peaks, w, o }; overCache.set(c, im);
  }
  const X = t => t / d.duration * w;
  g.drawImage(im.o, 0, 0, w, hh);
  g.fillStyle = 'rgba(2,10,7,.62)'; g.fillRect(0, 0, X(p), hh);
  if (d.loop) { g.fillStyle = 'rgba(255,176,32,.28)'; g.fillRect(X(d.loop.start), 0, Math.max(2, X(d.loop.end) - X(d.loop.start)), hh); }
  g.fillStyle = '#FFB020'; g.fillRect(X(d.cue), 0, 2, 9);
  g.fillStyle = '#FF7AC6'; for (const t of d.track.hot) if (t != null) g.fillRect(X(t), 0, 2, 9);
  g.fillStyle = '#FF2A2A'; g.fillRect(X(p) - 1, 0, 2, hh);
}

function drawJog(c, d, p, color) {
  const [g, w] = fit(c), r = w / 2; if (r < 25) return; // окно ещё не разложено
  g.translate(r, r);
  const disc = (rad, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill(); };
  const rim = g.createLinearGradient(0, -r, 0, r); rim.addColorStop(0, '#AEB5BC'); rim.addColorStop(.3, '#5E646A'); rim.addColorStop(1, '#1b1e20');
  disc(r - 1, rim); disc(r - 7, '#08090a');
  g.lineWidth = 3; g.strokeStyle = color; g.globalAlpha = d.playing ? 1 : .3; g.shadowColor = color; g.shadowBlur = d.playing ? 12 : 0;
  g.beginPath(); g.arc(0, 0, r - 11, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * (d.duration ? p / d.duration : 0)); g.stroke(); g.globalAlpha = 1; g.shadowBlur = 0;
  g.lineWidth = 1; for (let i = 0; i < 9 && r - 17 - i * 4 > r * .3; i++) { g.strokeStyle = i % 2 ? '#1c1f22' : '#141618'; g.beginPath(); g.arc(0, 0, r - 17 - i * 4, 0, 7); g.stroke(); }
  g.save(); g.rotate(p / 1.8 * 2 * Math.PI);
  g.fillStyle = '#fff2'; for (const s of [0, Math.PI]) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r - 15, s - .25, s + .25); g.fill(); }
  disc(r * .3, color); g.fillStyle = '#06120D'; g.font = '700 22px Bahnschrift,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.id, 0, 1);
  g.fillStyle = '#FF2A2A'; g.fillRect(-2, -r + 15, 4, 17); g.restore();
}

/* ---------- Микшер ---------- */
const Mixer = { x: .5, strips: {} };
function setCross(x, fromUi) {
  Mixer.x = x; deckA.ch.setXf(Math.cos(x * Math.PI / 2)); deckB.ch.setXf(Math.sin(x * Math.PI / 2));
  if (!fromUi) Mixer.fader.set(x);
}
function deckStrip(d) {
  const ch = d.ch, K = (n, tip, o, f) => knob(n, tip, o, f), eq = { min: -1, max: 1, val: 0 };
  const s = {
    trim: K('Вход', 'Громкость самого трека. Программа уже выровняла её, крути, если один трек всё равно громче.', { min: 0, max: 1.6, val: 1 }, v => d.setTrimKnob(v)),
    filter: K('Фильтр', 'Влево: звук как из-под воды. Вправо: остаётся только шипящий верх. Середина: выключен. Двойной щелчок сбрасывает.', eq, v => ch.setFilter(v)),
    high: K('Верх', 'Высокие частоты: тарелки, звон, шипение.', eq, v => ch.setEq('high', v)),
    echo: K('Эхо', 'Повторы звука в такт музыке.', { val: 0 }, v => ch.setEcho(v)),
    mid: K('Середина', 'Средние частоты: голос и основные инструменты.', eq, v => ch.setEq('mid', v)),
    rev: K('Зал', 'Эффект большого помещения.', { val: 0 }, v => ch.setReverb(v)),
    low: K('Бас', 'Низкие частоты. При сведении убирай бас у одного из треков, иначе будет каша.', eq, v => ch.setEq('low', v))
  };
  Mixer.strips[d.id] = s;
  const m = h('canvas');
  s.meter = m;
  return h('div', { class: 'strip' }, h('h2', { style: `color:${DECK_COLORS[d.id]}` }, L('Дека {0}', d.id)),
    h('div', { class: 'knobs' }, s.trim, s.filter, s.high, s.echo, s.mid, s.rev, s.low),
    h('div', { class: 'fade' }, fader('vert', L('Громкость деки {0}', d.id), { val: .85 }, v => ch.setFader(v)), m));
}

/* Автопереход: запускает вторую деку в такт, меняет бас и ведёт кроссфейдер */
const Auto = { run: null };
function autoTransition() {
  if (Auto.run) return stopAuto('Автопереход остановлен, дальше сводишь сам');
  const from = deckA.playing && (!deckB.playing || Mixer.x <= .5) ? deckA : deckB.playing ? deckB : null;
  if (!from) return toast('Сначала запусти трек, с которого уходим');
  const to = from.other; if (!to.buffer) return toast(L('Загрузи следующий трек на деку {0}', to.id));
  const S = Mixer.strips[to.id], F = Mixer.strips[from.id], x0 = to.id === 'B' ? 0 : 1;
  const r = Math.abs(to.matchRatio().r - 1);
  if (r < .16) to.setSync(true); else toast('Темпы слишком разные, перехожу без синхронизации');
  Auto.run = { from, to, start: ctx.currentTime, len: 32 * 60 / (from.bpm * from.tempo), x: Mixer.x, x0, lowF: F.low.get(), lowT: S.low.get(), swapped: false, timer: 0 };
  S.low.set(-1);
  if (!to.playing) to.play();
  Auto.run.timer = setInterval(() => {
    const a = Auto.run, k = clamp((ctx.currentTime - a.start) / a.len, 0, 1);
    setCross(a.x + ((1 - a.x0) - a.x) * k);
    if (!a.swapped && (k >= .5 || !a.from.playing)) { a.swapped = true; S.low.set(a.lowT); F.low.set(-1); }
    if (k >= 1) { a.to.setSync(false); a.from.stop(); stopAuto('Переход готов'); }
  }, 30);
  Mixer.autoBtn.classList.add('on');
}
function stopAuto(msg) {
  const a = Auto.run; if (!a) return; clearInterval(a.timer); Auto.run = null;
  Mixer.strips[a.from.id].low.set(a.lowF); Mixer.strips[a.to.id].low.set(a.lowT);
  Mixer.autoBtn.classList.remove('on'); if (msg) toast(msg);
}

function mixerView() {
  for (const c of [deckA.ch, deckB.ch, studioCh]) c.setFader(.85);
  const sm = h('canvas', { tip: 'Уровень студии' }), mm = h('canvas', { tip: 'Общий уровень. Если часто горит красным, убавь «Общую».' });
  Mixer.fader = fader('', 'Кроссфейдер: плавно переводит звук с деки A на деку B. Студия от него не зависит.', { min: 0, max: 1, val: .5 }, v => { if (Auto.run) stopAuto('Дальше сводишь сам'); setCross(v, true); });
  setCross(.5);
  Mixer.autoBtn = btn('Автопереход', 'Программа сама сведёт треки: запустит вторую деку в такт, поменяет бас и за 32 удара перейдёт на неё.', autoTransition, 'grow');
  const sPlay = btn('▶ Студия', 'Запустить твоё сведение из вкладки «Сведение» прямо поверх дек.', () => Player.toggle('mix'), 'small');
  const el = plate('mixer', deckStrip(deckA),
    h('div', { class: 'strip' }, h('h2', {}, 'Студия'), sPlay,
      knob('Фильтр', 'Фильтр для мелодий из студии.', { min: -1, max: 1, val: 0 }, v => studioCh.setFilter(v)),
      h('div', { class: 'fade' }, fader('vert', 'Громкость синтезатора и твоих мелодий', { val: .85 }, v => studioCh.setFader(v)), sm, mm),
      knob('Общая', 'Общая громкость. Влияет и на запись.', { val: .84 }, v => Master.setVolume(v))),
    deckStrip(deckB),
    h('div', { class: 'xf' }, h('b', { style: `color:${DECK_COLORS.A}` }, 'A'), Mixer.fader, h('b', { style: `color:${DECK_COLORS.B}` }, 'B')),
    h('div', { class: 'xf' }, Mixer.autoBtn));
  return { el, draw() {
    drawMeter(Mixer.strips.A.meter, meterLevel(deckA.ch.meter)); drawMeter(Mixer.strips.B.meter, meterLevel(deckB.ch.meter));
    drawMeter(sm, meterLevel(studioCh.meter)); drawMeter(mm, meterLevel(Master.meter));
  }, sync() { putText(sPlay, Player.mode === 'mix' ? '■ Стоп' : '▶ Студия'); sPlay.classList.toggle('on', Player.mode === 'mix'); } };
}

/* ---------- Фонотека ---------- */
const libList = h('div', { class: 'list screen' }), libSearch = h('input', { placeholder: 'Найти трек', 'aria-label': 'Найти трек' }), libCount = h('span', { class: 'lbl' });
libSearch.addEventListener('input', () => renderLibrary());
const fromLibrary = (deck, t) => { if (PHONE) show('console'); return loadDeck(deck, t); };
function renderLibrary() {
  const q = libSearch.value.trim().toLowerCase(), ts = Library.tracks.filter(t => T(t.name).toLowerCase().includes(q));
  putText(libCount, Library.importing ? 'Слушаю трек и считаю темп…' : '');
  libList.replaceChildren(...ts.map(t => h('div', { class: 'item track', draggable: PHONE ? null : 'true', tip: PHONE ? null : 'Перетащи трек на деку или нажми «В деку A» / «В деку B».', ondragstart: e => e.dataTransfer.setData('text/plain', t.id) },
    h('div', { class: 'name' }, t.name), h('div', { class: 'num' }, L('{0} уд/м', t.bpm.toFixed(1))), h('div', { class: 'num' }, fmtTime(t.dur)),
    h('div', { class: 'row' }, btn('В деку A', 'Загрузить на левую деку', () => fromLibrary(deckA, t), 'small'), btn('В деку B', 'Загрузить на правую деку', () => fromLibrary(deckB, t), 'small'),
      btn('✕', 'Убрать трек из фонотеки. Исходный файл на диске останется.', async () => {
        if (!await confirmBox('Убрать трек?', L('«{0}» исчезнет из фонотеки. Исходный файл на диске не тронем.', t.name))) return;
        await Store.del('tracks', t.id); await Store.del('blobs', t.id); Library.tracks = Library.tracks.filter(x => x !== t); renderLibrary();
      }, 'small quiet')))));
  if (!ts.length) libList.append(h('div', { class: 'empty' }, Library.tracks.length ? 'Ничего не нашлось.' : PHONE ? 'Здесь появятся твои треки. Нажми «Добавить MP3».' : 'Здесь появятся твои треки. Перетащи MP3 в окно или нажми «Добавить MP3».'));
}

function consolePage() {
  const a = deckView(deckA), b = deckView(deckB), m = mixerView();
  const lib = plate('lib', h('div', { class: 'row' }, h('h2', {}, 'Фонотека'), btn('+ Добавить MP3', 'Выбрать файлы с диска. Подходят MP3, WAV, FLAC, OGG, M4A, можно сразу несколько.', () => pick(null)), libSearch, libCount), libList);
  // На телефоне фонотека живёт на своей вкладке
  const el = h('div', { class: 'page' }, h('div', { class: 'console' }, a.el, m.el, b.el), PHONE ? null : lib, picker);
  renderLibrary();
  return { lib, el, draw() { a.draw(); b.draw(); m.draw(); }, sync: m.sync };
}
