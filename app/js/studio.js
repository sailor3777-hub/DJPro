'use strict';
/* Страницы «Синтезатор», «Сведение» и «Записи». */

const touched = () => { saveStudio(); if (Player.mode) Player.refresh(); };

/* Темп, тональность и лад текущего сведения — общие для обеих страниц */
function songControls(onChange) {
  const bpm = h('input', { type: 'number', min: 60, max: 200, class: 'num', style: 'width:68px', 'aria-label': 'Темп', tip: 'Темп в ударах в минуту. Хаус около 124, хип-хоп 90, драм-н-бейс 174.' });
  const key = h('select', { 'aria-label': 'Тональность', tip: 'Нота, от которой строится всё. Меняй смело: все мелодии сдвинутся вместе.' }, KEYS.map((k, i) => h('option', { value: i }, k)));
  const scale = h('select', { 'aria-label': 'Лад', tip: 'Какие ноты показывать. В пентатонике почти невозможно сыграть плохо.' }, Object.entries(SCALES).map(([k, v]) => h('option', { value: k }, v[0])));
  bpm.addEventListener('change', () => { mix().bpm = clamp(Math.round(+bpm.value) || 120, 60, 200); bpm.value = mix().bpm; touched(); });
  key.addEventListener('change', () => { mix().key = +key.value; touched(); onChange(); key.blur(); });
  scale.addEventListener('change', () => { mix().scale = scale.value; touched(); onChange(); scale.blur(); });
  return { el: h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'Темп'), bpm, key, scale), sync() { bpm.value = mix().bpm; key.value = mix().key; scale.value = mix().scale; } };
}

async function toDeck(b, deck, name, render, loopAll) {
  await busy(b, async () => {
    const bpm = mix().bpm, buf = await render();
    if (!buf) return toast('Здесь пока пусто, нечего отправлять');
    const t = await addTrack(name, bufferToWav(buf), { bpm, offset: 0, dur: buf.duration, loopAll });
    await loadDeck(deck, t); toast(L('«{0}» на деке {1} и в фонотеке', name, deck.id));
  });
}

/* ---------- Синтезатор ---------- */
function synthPage() {
  const list = h('div', { class: 'list screen' }), roll = h('canvas', { class: 'screen', tip: 'Щёлкни по клетке, чтобы поставить ноту, потяни вправо, чтобы сделать её длиннее. Щелчок по ноте стирает её.' });
  const play = btn('▶ Слушать', 'Играть мелодию по кругу. Клавиша: пробел', () => Player.toggle('melody'), 'big');
  const arm = btn('● Записать с клавиш', 'Включи и играй на клавишах: ноты сами попадут в мелодию и встанут ровно в ритм.', () => { armed = !armed; arm.classList.toggle('on', armed); if (armed && Player.mode !== 'melody') Player.start('melody'); }, 'rec');
  const lens = [16, 32, 64].map(n => btn(L(n > 16 ? '{0} такта' : '{0} такт', n / 16), 'Длина мелодии. Короткая чаще повторяется.', () => { const m = curMelody(); if (n > m.steps) { const c = m.notes.slice(), s0 = m.steps; for (let o = s0; o < n; o += s0) for (const x of c) m.notes.push({ ...x, s: x.s + o }); } else m.notes = m.notes.filter(x => x.s < n).map(x => ({ ...x, l: Math.min(x.l, n - x.s) })); m.steps = n; touched(); sync(); }, 'small'));
  const song = songControls(() => sync()), title = h('h2', { style: 'font-size:17px;color:#d5dade' });
  const presets = h('div', { class: 'row wrap' }), knobs = h('div', { class: 'row knobrow', style: 'gap:4px' }), piano = h('div', { class: 'piano' });
  let armed = false, dirty = true; const held = new Map();
  const left = () => !PHONE ? 78 : curMelody().type === 'drums' ? 64 : 42;
  // Телефон: ноты видны по одному такту, а снизу либо клавиши, либо звук, либо ничего
  let bar = PHONE ? 0 : null, panel = 'keys';
  const from = () => bar == null || bar * 16 >= curMelody().steps ? 0 : bar * 16, span = () => bar == null ? curMelody().steps : 16;
  const bars = h('div', { class: 'row', style: 'gap:4px' });
  const panels = !PHONE ? [] : [['keys', 'Клавиши', 'Показать или спрятать клавиши. Без них ноты крупнее.'], ['sound', 'Звук', 'Показать или спрятать настройки звука.']].map(([id, t, tip]) => { const b = btn(t, tip, () => { releaseAll(); panel = panel === id ? '' : id; sync(); }, 'small'); b.panel = id; return b; });

  const rows = () => {
    const m = curMelody(); if (m.type === 'drums') return DRUMS.map((_, i) => i).reverse();
    const sc = SCALES[mix().scale][1], set = new Set(m.notes.map(n => n.n));
    for (let i = 0; i <= NOTE_SPAN; i++) if (sc.includes(i % 12)) set.add(i);
    return [...set].sort((a, b) => b - a);
  };
  const add = (type) => { const n = Studio.melodies.filter(m => m.type === type).length + 1, m = newMelody(type, T(type === 'drums' ? 'Мой бит {0}' : 'Моя мелодия {0}', n)); Studio.melodies.push(m); select(m); saveStudio(); };
  const select = m => { if (Player.mode === 'melody') Player.stop(); releaseAll(); Studio.curMel = m.id; saveStudio(); sync(); };

  /* Игра вживую */
  const press = (id, n) => {
    if (held.has(id)) return; const m = curMelody(), t = ctx.currentTime + .004;
    if (Player.mode !== 'melody') Player.refresh();
    const bus = Player.bus('solo'); bus.set(1, 0, m.inst);
    const rec = { n, m, off: null, step: null };
    if (m.type === 'drums') playDrum(ctx, bus.in, n, t, m.inst.vol); else rec.off = playVoice(ctx, bus.in, m.inst, rootMidi(mix()) + n, t, null);
    if (armed && Player.mode === 'melody') {
      rec.step = Math.round(Player.playhead()) % m.steps; rec.t = t;
      m.notes = m.notes.filter(x => !(x.s === rec.step && x.n === n));
      if (m.type === 'drums') { m.notes.push({ s: rec.step, n, l: 1 }); touched(); }
    }
    held.set(id, rec); light(); dirty = true;
  };
  const release = id => {
    const r = held.get(id); if (!r) return; held.delete(id);
    if (r.off) r.off(Math.max(ctx.currentTime, 0) + .005);
    if (r.step != null && r.m.type !== 'drums') { r.m.notes.push({ s: r.step, n: r.n, l: clamp(Math.round((ctx.currentTime - r.t) / Player.sd), 1, r.m.steps - r.step) }); touched(); }
    light(); dirty = true;
  };
  const releaseAll = () => { for (const k of [...held.keys()]) release(k); };
  const light = () => { const on = new Set([...held.values()].map(r => r.n)); for (const k of piano.children) k.classList.toggle('down', on.has(+k.dataset.n)); };
  // Средний ряд букв это белые клавиши, верхний ряд чёрные, как на пианино; раскладка зависит от тональности
  let keymap = {};

  const buildPiano = () => {
    const m = curMelody(), kids = []; keymap = {};
    const bind = (n, ch) => { if (!ch) return ''; keymap[ch === ';' ? 'Semicolon' : 'Key' + ch] = n; return PHONE ? '' : keyLabel(ch); };
    if (m.type === 'drums') DRUMS.forEach((d, i) => kids.push(h('div', { class: 'w', 'data-n': i }, [T(d), bind(i, 'ASDFGHJK'[i])].filter(Boolean).join(' · '))));
    else {
      const root = mix().key, whites = []; for (let n = 0; n <= NOTE_SPAN; n++) if (![1, 3, 6, 8, 10].includes((root + n) % 12)) whites.push(n);
      let w = 0; const cw = 100 / whites.length;
      for (let n = 0; n <= NOTE_SPAN; n++) {
        const white = whites.includes(n), cap = bind(n, white ? 'ASDFGHJKL;'[w] : w ? 'WERTYUIOP'[w - 1] : '');
        if (white) { kids.push(h('div', { class: 'w', 'data-n': n }, cap)); w++; }
        else kids.push(h('div', { class: 'b', 'data-n': n, style: `left:${clamp(w * cw - 1.8, 0, 96.4)}%` }, cap));
      }
    }
    piano.replaceChildren(...kids); light();
  };
  const keyAt = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.parentNode === piano ? +t.dataset.n : null; };
  // У каждого пальца своя нота, поэтому можно брать аккорды
  piano.addEventListener('pointerdown', e => { piano.setPointerCapture(e.pointerId); const n = keyAt(e); if (n != null) press('p' + e.pointerId, n); });
  piano.addEventListener('pointermove', e => { const id = 'p' + e.pointerId, r = held.get(id); if (!r) return; const n = keyAt(e); if (n != null && n !== r.n) { release(id); press(id, n); } });
  for (const ev of ['pointerup', 'pointercancel']) piano.addEventListener(ev, e => release('p' + e.pointerId));
  putAttr(piano, 'data-tip', 'Играй мышкой или буквами на клавиатуре компьютера.');

  /* Сетка нот */
  const cell = e => { const r = rows(), x = e.offsetX - left(); return { s: x < 0 ? -1 : Math.min(from() + span() - 1, from() + Math.floor(x / (roll.clientWidth - left()) * span())), n: r[clamp(Math.floor(e.offsetY / roll.clientHeight * r.length), 0, r.length - 1)] }; };
  roll.addEventListener('pointerdown', e => {
    if (e.button) return; const m = curMelody(), c = cell(e);
    const tick = (n = c.n) => { if (!Player.mode) { Player.refresh(); const b = Player.bus('solo').in, t = ctx.currentTime + .005; m.type === 'drums' ? playDrum(ctx, b, n, t, m.inst.vol) : playVoice(ctx, b, m.inst, rootMidi(mix()) + n, t, .18); } };
    if (c.s < 0) return tick();
    const hit = m.notes.find(x => x.n === c.n && c.s >= x.s && c.s < x.s + x.l);
    roll.setPointerCapture(e.pointerId); let mv, paint = null, axis = ''; const x0 = e.clientX, y0 = e.clientY;
    if (hit) { m.notes.splice(m.notes.indexOf(hit), 1); mv = e => { const q = cell(e), i = m.notes.findIndex(x => x.n === q.n && q.s >= x.s && q.s < x.s + x.l); if (i >= 0) { m.notes.splice(i, 1); dirty = true; } }; }
    else {
      paint = { s: c.s, n: c.n, l: 1 }; m.notes.push(paint); tick();
      mv = m.type === 'drums' ? e => { const q = cell(e); if (q.s >= 0 && q.s < m.steps && q.n === c.n && !m.notes.some(x => x.n === q.n && x.s === q.s)) { m.notes.push({ s: q.s, n: q.n, l: 1 }); dirty = true; } }
        : e => {
          // Палец закрывает клетку: вверх-вниз подбираем высоту на слух, вправо тянем длину
          if (e.pointerType === 'touch') {
            const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0);
            if (!axis && Math.max(dx, dy) > 9) axis = dx > dy ? 'len' : 'pitch';
            if (axis !== 'len') { const n = cell(e).n; if (axis && n !== paint.n && !m.notes.some(x => x !== paint && x.n === n && x.s < paint.s + paint.l && paint.s < x.s + x.l)) { paint.n = n; tick(n); dirty = true; } return; }
          }
          const next = Math.min(m.steps, ...m.notes.filter(x => x !== paint && x.n === paint.n && x.s > c.s).map(x => x.s)); paint.l = clamp(cell(e).s - c.s + 1, 1, next - c.s); dirty = true; };
    }
    const up = () => { roll.removeEventListener('pointermove', mv); roll.removeEventListener('pointerup', up); roll.removeEventListener('pointercancel', up); touched(); };
    roll.addEventListener('pointermove', mv); roll.addEventListener('pointerup', up); roll.addEventListener('pointercancel', up); dirty = true;
  });

  let lastHead = -1;
  const draw = () => {
    const ph = Player.mode === 'melody' ? Player.playhead() : -1;
    if (!dirty && ph === lastHead && roll.width === Math.round(roll.clientWidth * dpr()) && roll.height === Math.round(roll.clientHeight * dpr())) return;
    dirty = false; lastHead = ph;
    const [g, w, hh] = fit(roll), m = curMelody(), r = rows(), rh = hh / r.length, LEFT = left(), s0 = from(), sn = span(), X = s => LEFT + (s - s0) * cw, cw = (w - LEFT) / sn, col = melColor(m), drums = m.type === 'drums', key = mix().key;
    g.font = `${clamp(rh * .7, 9, 13)}px Bahnschrift,sans-serif`; g.textBaseline = 'middle';
    r.forEach((n, i) => {
      const root = !drums && n % 12 === 0; g.fillStyle = root ? '#0f3326' : i % 2 ? '#081a12' : '#06120D'; g.fillRect(LEFT, i * rh, w - LEFT, rh);
      g.fillStyle = root ? '#8DFFC4' : '#6fbf99'; g.fillText(T(drums ? DRUMS[n] : KEYS[(key + n) % 12]), PHONE ? 5 : 10, (i + .5) * rh);
    });
    for (let s = s0; s <= s0 + sn; s++) { g.fillStyle = s % 16 === 0 ? '#3d8a69' : s % 4 === 0 ? '#1f5540' : '#103022'; g.fillRect(X(s), 0, 1, hh); }
    g.save(); g.beginPath(); g.rect(LEFT, 0, w - LEFT, hh); g.clip();
    for (const n of m.notes) {
      const i = r.indexOf(n.n); if (i < 0) continue; const on = ph >= n.s && ph < n.s + n.l;
      g.fillStyle = on ? '#fff' : col; g.shadowColor = col; g.shadowBlur = on ? 14 : 5; g.beginPath(); g.roundRect(X(n.s) + 1.5, i * rh + 1.5, n.l * cw - 2.5, rh - 3, 3); g.fill();
    }
    g.shadowBlur = 0;
    if (ph >= 0) { g.fillStyle = '#FF2A2A'; g.fillRect(X(ph) - 1, 0, 2, hh); }
    g.restore();
  };

  const sync = () => {
    const m = curMelody(); dirty = true; song.sync(); putText(title, m.name);
    list.replaceChildren(...Studio.melodies.map(x => h('div', { class: 'item mel' + (x === m ? ' sel' : ''), onclick: () => x !== curMelody() && select(x) }, h('i', { style: `background:${melColor(x)}` }), h('div', { class: 'name' }, x.name, h('small', {}, x.type === 'drums' ? 'Ударные' : x.preset || 'Свой звук')))));
    lens.forEach((b, i) => b.classList.toggle('on', m.steps === [16, 32, 64][i]));
    if (PHONE) {
      if (bar * 16 >= m.steps) bar = 0;
      bars.replaceChildren(...(m.steps === 16 ? [] : [...Array(m.steps / 16).keys(), null]).map(k => { const b = btn(k == null ? 'Всё' : k + 1, 'Какой такт показать крупно.', () => { bar = k; sync(); }, 'small'); b.classList.toggle('on', bar === k); return b; }));
      main.dataset.panel = panel; for (const b of panels) b.classList.toggle('on', b.panel === panel);
    }
    putText(play, Player.mode === 'melody' ? '■ Стоп' : '▶ Слушать'); play.classList.toggle('on', Player.mode === 'melody');
    if (Player.mode !== 'melody' && armed) { armed = false; arm.classList.remove('on'); }
    const drums = m.type === 'drums', p = m.inst;
    presets.replaceChildren(...(drums ? [] : Object.keys(PRESETS).map(k => { const b = btn(k, 'Готовый звук. Выбери и подкрути ручками ниже.', () => { m.preset = k; m.inst = { ...PRESETS[k] }; touched(); sync(); }, 'small'); b.classList.toggle('on', m.preset === k); return b; })));
    const K = (n, tip, f) => knob(n, tip, { val: p[f] }, v => { p[f] = v; touched(); });
    const wave = h('select', { 'aria-label': 'Форма волны', tip: 'Форма волны, основа звука: пила яркая, квадрат гудит как старая приставка, треугольник мягкий, синус чистый.' }, [['sawtooth', 'Пила'], ['square', 'Квадрат'], ['triangle', 'Треугольник'], ['sine', 'Синус']].map(([v, t]) => h('option', { value: v }, t)));
    wave.value = p.wave; wave.addEventListener('change', () => { p.wave = wave.value; touched(); wave.blur(); });
    const oct = h('select', { 'aria-label': 'Октава', tip: 'Насколько высоко звучит инструмент.' }, [[-1, 'Низко'], [0, 'Средне'], [1, 'Высоко'], [2, 'Очень высоко']].map(([v, t]) => h('option', { value: v }, t)));
    oct.value = p.oct; oct.addEventListener('change', () => { p.oct = +oct.value; touched(); oct.blur(); });
    knobs.replaceChildren(...(drums ? [K('Громк.', 'Громкость ударных.', 'vol'), K('Эхо', 'Повторы в такт.', 'echo'), K('Зал', 'Эффект большого помещения.', 'rev')]
      : [h('div', { class: 'col' }, wave, oct), K('Яркость', 'Влево глухо, вправо звонко.', 'cut'), K('Резонанс', 'Добавляет «кислотный» свист на границе яркости.', 'res'), K('Удар', 'Насколько ярко вспыхивает начало ноты.', 'env'),
        K('Нараст.', 'Как плавно нота появляется.', 'att'), K('Спад', 'Как быстро нота затихает после удара.', 'dec'), K('Держать', 'Громкость, пока клавиша нажата.', 'sus'), K('Хвост', 'Сколько нота звучит после отпускания.', 'rel'),
        K('Ширина', 'Делает звук толще и шире.', 'wide'), K('Низ', 'Добавляет бас на октаву ниже.', 'sub'), K('Эхо', 'Повторы в такт.', 'echo'), K('Зал', 'Эффект большого помещения.', 'rev'), K('Громк.', 'Громкость инструмента.', 'vol')]));
    buildPiano();
  };

  const bA = btn('В деку A', 'Превратить мелодию в петлю и загрузить на деку A.', () => toDeck(bA, deckA, curMelody().name, () => renderMelody(curMelody(), mix()), true), 'small');
  const bB = btn('В деку B', 'Превратить мелодию в петлю и загрузить на деку B.', () => toDeck(bB, deckB, curMelody().name, () => renderMelody(curMelody(), mix()), true), 'small');
  const main = plate('synth');
  const el = h('div', { class: 'page' }, h('div', { class: 'studio' },
    plate('', h('h2', {}, 'Мои мелодии'), list,
      h('div', { class: 'row' }, btn('+ Мелодия', 'Новая пустая мелодия для синтезатора.', () => add('synth'), 'small grow'), btn('+ Бит', 'Новый пустой рисунок для ударных.', () => add('drums'), 'small grow')),
      h('div', { class: 'row' },
        btn('Имя', 'Переименовать выбранную мелодию.', async () => { const m = curMelody(), n = await askName('Название мелодии', m.name); if (n) { m.name = n; saveStudio(); sync(); } }, 'small quiet grow'),
        btn('Копия', 'Сделать копию, чтобы менять её, не трогая оригинал.', () => { const m = structuredClone(curMelody()); m.id = uid(); m.name = T('{0} копия', m.name); Studio.melodies.push(m); select(m); }, 'small quiet grow'),
        btn('✕', 'Удалить мелодию.', async () => {
          const m = curMelody(); if (Studio.melodies.length < 2) return toast('Последнюю мелодию удалить нельзя');
          if (!await confirmBox('Удалить мелодию?', L('«{0}» исчезнет и из всех сведений, где используется.', m.name))) return;
          Player.stop(); Studio.melodies = Studio.melodies.filter(x => x !== m); for (const x of Studio.mixes) x.lanes = x.lanes.filter(l => l.mel !== m.id);
          Studio.curMel = Studio.melodies[0].id; saveStudio(); sync();
        }, 'small quiet'))),
    main));
  main.append(h('div', { class: 'row wrap' }, play, arm,
        btn('Придумай сам', 'Программа сочинит новую мелодию вместо текущей. Жми, пока не понравится.', async () => { const m = curMelody(); if (m.notes.length && !m.invented && !await dialog('Заменить ноты?', h('p', {}, L('Ноты в «{0}» будут заменены новыми.', m.name)), [['Отмена', false, 'quiet'], ['Заменить', true]])) return; inventMelody(m, mix().scale); m.invented = true; touched(); sync(); if (!Player.mode) Player.start('melody'); }),
        btn('Очистить', 'Стереть все ноты.', async () => { const m = curMelody(); if (!m.notes.length || !await confirmBox('Стереть ноты?', L('Все ноты в «{0}» будут удалены.', m.name))) return; m.notes = []; touched(); sync(); }, 'quiet'),
        h('span', { class: 'grow' }), PHONE ? [bars, panels] : lens),
      h('div', { class: 'row wrap' }, title, PHONE ? lens : null, h('span', { class: 'grow' }), song.el, bA, bB),
      h('div', { class: 'rollbox' }, roll), h('div', { class: 'row wrap presets' }, presets), knobs, piano);

  return { el, draw, sync, leave: releaseAll,
    key(e, down) {
      const n = keymap[e.code];
      if (!down) return release(e.code);
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) Player.toggle('melody'); }
      else if (n != null && !e.repeat) press(e.code, n);
    } };
}

/* ---------- Сведение мелодий ---------- */
function mixPage() {
  const list = h('div', { class: 'list screen' }), lanes = h('div', { class: 'lanes screen' }), sel = h('select', { 'aria-label': 'Сведение', style: 'width:210px', tip: 'Какое сведение открыто. Их может быть сколько угодно.' });
  const play = btn('▶ Играть', 'Играть всё вместе. Клавиша: пробел', () => Player.toggle('mix'), 'big');
  const bars = [8, 16, 32, 64].map(n => btn(n, L('Длина: {0} тактов', n), () => { mix().bars = n; touched(); sync(); }, 'small'));
  const song = songControls(() => sync()); let cvs = [], dirty = true, last = -1;
  sel.addEventListener('change', () => { Player.stop(); Studio.curMix = sel.value; saveStudio(); sync(); sel.blur(); });
  const addLane = m => { const l = newLane(m.id); for (let b = 0; b < mix().bars; b++) l.blocks[b] = false; mix().lanes.push(l); touched(); sync(); lanes.scrollTop = 1e6; };

  const laneView = l => {
    const m = mel(l.mel), mx = mix(), c = h('canvas', { tip: 'Закрась такты, где эта мелодия должна звучать. Щелчок или протяжка: включить и выключить.' });
    let mode = null, prev = 0; const at = e => clamp(Math.floor(e.offsetX / c.clientWidth * mx.bars), 0, mx.bars - 1);
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); prev = at(e); mode = !l.blocks[prev]; l.blocks[prev] = mode; dirty = true; });
    c.addEventListener('pointermove', e => { if (mode === null) return; const b = at(e); for (let i = Math.min(b, prev); i <= Math.max(b, prev); i++) l.blocks[i] = mode; prev = b; dirty = true; });
    for (const ev of ['pointerup', 'pointercancel']) c.addEventListener(ev, () => { mode = null; touched(); });
    const tog = (t, f, tip) => { const b = btn(t, tip, () => { l[f] = !l[f]; b.classList.toggle('on', l[f]); touched(); dirty = true; }, 'small'); b.classList.toggle('on', l[f]); return b; };
    cvs.push({ c, l, m });
    return h('div', { class: 'lane' }, h('div', { class: 'row', style: 'gap:6px' }, h('div', { class: 'name', style: `color:${melColor(m)}` }, m.name),
      tog('М', 'mute', 'Выключить эту дорожку'), tog('С', 'solo', 'Слушать только эту дорожку'),
      fader('', 'Громкость дорожки', { val: l.vol, def: .8 }, v => { l.vol = v; touched(); }), knob('Л · П', 'Сдвинуть звук влево или вправо', { min: -1, max: 1, val: l.pan, def: 0 }, v => { l.pan = v; touched(); }),
      btn('✕', 'Убрать дорожку. Сама мелодия останется в библиотеке.', () => { mx.lanes.splice(mx.lanes.indexOf(l), 1); touched(); sync(); }, 'small quiet')), c);
  };
  const sync = () => {
    const mx = mix(); song.sync(); cvs = []; dirty = true;
    sel.replaceChildren(...Studio.mixes.map(x => h('option', { value: x.id }, x.name))); sel.value = mx.id;
    bars.forEach((b, i) => b.classList.toggle('on', mx.bars === [8, 16, 32, 64][i]));
    putText(play, Player.mode === 'mix' ? '■ Стоп' : '▶ Играть'); play.classList.toggle('on', Player.mode === 'mix');
    list.replaceChildren(...Studio.melodies.map(m => h('div', { class: 'item mel' }, h('i', { style: `background:${melColor(m)}` }), h('div', { class: 'name' }, m.name), btn('+', L('Добавить «{0}» отдельной дорожкой', m.name), () => addLane(m), 'small'))));
    const ruler = h('canvas', { style: 'height:20px', tip: 'Номера тактов. Щёлкни, чтобы играть с этого места.' });
    ruler.addEventListener('pointerdown', e => Player.start('mix', Math.floor(e.offsetX / ruler.clientWidth * mx.bars) * 16)); cvs.push({ c: ruler });
    lanes.replaceChildren(h('div', { class: 'lane ruler' }, h('span', { class: 'lbl' }, 'Дорожки'), ruler), ...mx.lanes.filter(l => mel(l.mel)).map(laneView));
    if (!mx.lanes.length) lanes.append(h('div', { class: 'empty' }, 'Нажми «+» рядом с мелодией слева, а потом закрась такты, где она звучит.'));
  };
  const draw = () => {
    const ph = Player.mode === 'mix' ? Player.playhead() : -1, r0 = cvs[0] && cvs[0].c;
    if (!dirty && ph === last && r0 && r0.width === Math.round(r0.clientWidth * dpr())) return;
    dirty = false; last = ph; const n = mix().bars;
    for (const { c, l, m } of cvs) {
      const [g, w, hh] = fit(c), bw = w / n;
      if (!l) { g.fillStyle = '#8DFFC4'; g.font = '12px Consolas,monospace'; for (let b = 0; b < n; b += n > 32 ? 8 : 4) g.fillText(b + 1, b * bw + 3, 14); }
      else for (let b = 0; b < n; b++) {
        g.fillStyle = b % 4 ? '#0a2018' : '#0f2d21'; g.fillRect(b * bw + 1, 1, bw - 2, hh - 2);
        if (!l.blocks[b]) continue;
        const silent = !laneGain(mix(), l); g.globalAlpha = silent ? .25 : .85; g.fillStyle = melColor(m); g.fillRect(b * bw + 1, 1, bw - 2, hh - 2);
        g.globalAlpha = 1; g.fillStyle = '#04100b'; const st = laneStep(l, m, b, 0), span = m.type === 'drums' ? 7 : NOTE_SPAN;
        for (const x of m.notes) if (x.s >= st && x.s < st + 16) g.fillRect(b * bw + 2 + (x.s - st) / 16 * (bw - 4), 4 + (1 - x.n / span) * (hh - 11), Math.max(1.5, Math.min(x.l, 16 - x.s + st) / 16 * (bw - 4) - .7), 2.5);
      }
      if (ph >= 0) { g.fillStyle = '#FF2A2A'; g.fillRect(ph / 16 * bw - 1, 0, 2, hh); }
    }
  };
  const bA = btn('В деку A', 'Собрать всё в трек и загрузить на деку A.', () => toDeck(bA, deckA, mix().name, () => renderMix(mix()), false));
  const bB = btn('В деку B', 'Собрать всё в трек и загрузить на деку B.', () => toDeck(bB, deckB, mix().name, () => renderMix(mix()), false));
  const wav = btn('Сохранить WAV', 'Собрать всё в трек и сохранить файлом на диск.', () => busy(wav, async () => { const b = await renderMix(mix()); b ? saveFile(bufferToWav(b), T(mix().name) + '.wav') : toast('Сначала закрась хотя бы один такт'); }), 'quiet');
  const el = h('div', { class: 'page' }, h('div', { class: 'studio' }, plate('', h('h2', {}, 'Мои мелодии'), list),
    plate('', h('div', { class: 'row wrap' }, play, sel,
        btn('+ Новое', 'Начать новое пустое сведение.', () => { Player.stop(); const x = newMix(T('Моё сведение {0}', Studio.mixes.length + 1), mix().bpm); x.key = mix().key; x.scale = mix().scale; Studio.mixes.push(x); Studio.curMix = x.id; saveStudio(); sync(); }, 'small'),
        btn('Имя', 'Переименовать сведение.', async () => { const x = mix(), n = await askName('Название сведения', x.name); if (n) { x.name = n; saveStudio(); sync(); } }, 'small quiet'),
        btn('✕', 'Удалить это сведение.', async () => { const x = mix(); if (Studio.mixes.length < 2) return toast('Последнее сведение удалить нельзя'); if (!await confirmBox('Удалить сведение?', L('«{0}» будет удалено. Мелодии останутся.', x.name))) return; Player.stop(); Studio.mixes = Studio.mixes.filter(y => y !== x); Studio.curMix = Studio.mixes[0].id; saveStudio(); sync(); }, 'small quiet'),
        h('span', { class: 'grow' }), h('span', { class: 'lbl' }, 'Тактов'), bars),
      h('div', { class: 'row wrap' }, song.el, h('span', { class: 'grow' }), bA, bB, wav), lanes)));
  return { el, draw, sync, key(e, down) { if (down && e.code === 'Space') { e.preventDefault(); if (!e.repeat) Player.toggle('mix'); } } };
}

/* ---------- Записи ---------- */
const Recs = { items: [], audio: new Audio(), playing: null };
function recsPage() {
  const list = h('div', { class: 'list screen' });
  const stop = () => { Recs.audio.pause(); if (Recs.url) URL.revokeObjectURL(Recs.url); Recs.url = Recs.playing = null; };
  Recs.audio.onended = () => { stop(); sync(); };
  const sync = () => {
    list.replaceChildren(...Recs.items.map(r => {
      const load = d => { const b = btn(L('В деку {0}', d.id), L('Загрузить запись на деку {0}', d.id), () => busy(b, async () => loadDeck(d, await addTrack(r.name, await Store.get('blobs', r.id), r.voice ? { bpm: 120, sure: false, dur: r.dur } : {}))), 'small quiet'); return b; };
      const p = btn(Recs.playing === r.id ? '■ Стоп' : '▶ Слушать', 'Послушать запись.', async () => {
        const was = Recs.playing; stop(); if (was !== r.id) { Recs.playing = r.id; Recs.url = URL.createObjectURL(await Store.get('blobs', r.id)); Recs.audio.src = Recs.url; Recs.audio.play(); } sync();
      }, 'small'); p.classList.toggle('on', Recs.playing === r.id);
      return h('div', { class: 'item rec-item' }, h('div', { class: 'name' }, r.name), h('div', { class: 'num' }, new Date(r.date).toLocaleString(lang, { dateStyle: 'short', timeStyle: 'short' })), h('div', { class: 'num' }, fmtTime(r.dur)),
        h('div', { class: 'row' }, p, btn('Сохранить WAV', 'Сохранить запись файлом на диск.', async () => saveFile(await Store.get('blobs', r.id), r.name + '.wav'), 'small'), load(deckA), load(deckB),
          btn('Имя', 'Переименовать запись.', async () => { const n = await askName('Название записи', r.name); if (n) { r.name = n; await Store.put('recs', r); sync(); } }, 'small quiet'),
          btn('✕', 'Удалить запись.', async () => { if (!await confirmBox('Удалить запись?', L('«{0}» будет удалена насовсем.', r.name))) return; if (Recs.playing === r.id) stop(); await Store.del('recs', r.id); await Store.del('blobs', r.id); Recs.items = Recs.items.filter(x => x !== r); sync(); }, 'small quiet')));
    }));
    if (!Recs.items.length) list.append(h('div', { class: 'empty' }, ANDROID ? 'Пока пусто. Нажми «Напеть», чтобы записать голос, или «REC» вверху справа, чтобы записать музыку.' : 'Пока пусто. Нажми «Запись» вверху справа, поиграй и нажми ещё раз: всё, что звучало, окажется здесь.'));
  };
  if (!ANDROID) return { el: h('div', { class: 'page' }, plate('lib', h('h2', {}, 'Мои записи'), list)), draw() {}, sync };
  const mic = btn('● Напеть', 'Записать голос с микрофона. Музыка при этом может играть: надень наушники, чтобы она не попала в запись. Ещё раз: остановить и сохранить.', () => toggleMic(mic), 'rec');
  const level = h('canvas', { class: 'screen miclevel' });
  Mic.onend = window.stopMic = () => { if (Mic.on && !mic.disabled) toggleMic(mic); };
  return { el: h('div', { class: 'page' }, plate('lib', h('div', { class: 'row' }, h('h2', {}, 'Мои записи'), h('span', { class: 'grow' }), level, mic), list)), draw() {
    const [g, w, hh] = fit(level), n = Math.floor(w / 5), v = Mic.on ? meterLevel(Mic.meter) : 0;
    for (let i = 0; i < n; i++) { const f = i / n, on = f < v; g.fillStyle = f > .93 ? (on ? '#FF2A2A' : '#2a0c0c') : f > .8 ? (on ? '#FFB020' : '#2a200c') : on ? LED : '#0d2b24'; g.fillRect(i * 5 + 1, 2, 3.5, hh - 4); }
  }, sync };
}
async function saveRec(blob, name, dur, extra) {
  const r = { id: uid(), name, date: Date.now(), dur, ...extra };
  try { await Store.put('blobs', blob, r.id); await Store.put('recs', r); Recs.items.unshift(r); pages.recs.sync(); toast('Запись сохранена во вкладке «Записи»'); }
  catch (e) { console.error(e); saveFile(blob, r.name + '.wav'); toast('В хранилище не хватило места, сохраняю запись файлом', true); }
}
async function toggleMic(b) {
  await busy(b, async () => {
    if (!Mic.on) {
      try { await Mic.start(); b.classList.add('on'); putText(b, '■ Остановить'); }
      catch (e) {
        console.error(e);
        toast(e.name === 'NotAllowedError' ? 'Нет доступа к микрофону. Разреши его в настройках телефона: Приложения, DJPro, Разрешения.' : L('Запись не началась: {0}', e.message), true);
      }
      return;
    }
    const { blob, dur, peak } = await Mic.stop().finally(() => { b.classList.remove('on'); putText(b, '● Напеть'); });
    if (peak < .001) return toast('Микрофон ничего не услышал. Проверь, не выключен ли он в шторке телефона.', true);
    await saveRec(blob, T('Голос {0}', Recs.items.filter(r => r.voice).length + 1), dur, { voice: true });
  });
}
async function toggleRecord(b) {
  if (!Recorder.on) { try { await ctx.resume(); Recorder.start(); b.classList.add('on'); if (!PHONE) putText(b, '■ Остановить'); } catch (e) { toast(L('Запись не началась: {0}', e.message), true); } return; }
  await busy(b, async () => {
    const { blob, dur } = await Recorder.stop(); b.classList.remove('on'); if (!PHONE) putText(b, '● Запись');
    await saveRec(blob, T('Запись {0}', Recs.items.length + 1), dur);
  });
}
