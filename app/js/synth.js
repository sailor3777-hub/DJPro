'use strict';
/* Синтезатор, ударные, плеер мелодий и рендер в трек. */

const KEYS = ['До', 'До♯', 'Ре', 'Ре♯', 'Ми', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Ля♯', 'Си'];
const SCALES = {
  minor: ['Минор (грустнее)', [0, 2, 3, 5, 7, 8, 10]],
  major: ['Мажор (веселее)', [0, 2, 4, 5, 7, 9, 11]],
  penta: ['Пентатоника (без промахов)', [0, 3, 5, 7, 10]],
  all: ['Все ноты', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]
};
const NOTE_SPAN = 24;
const DRUMS = ['Бочка', 'Малый', 'Хлопок', 'Хэт закр.', 'Хэт откр.', 'Том', 'Клик', 'Тарелка'];

const PRESETS = {
  'Бас':     { wave: 'sawtooth', oct: -1, cut: .34, res: .3,  env: .45, att: 0,   dec: .35, sus: .5, rel: .12, wide: .1,  sub: .7, echo: 0,   rev: 0,   vol: .85 },
  'Лид':     { wave: 'sawtooth', oct: 1,  cut: .68, res: .25, env: .3,  att: .03, dec: .4,  sus: .6, rel: .25, wide: .45, sub: 0,  echo: .35, rev: .2,  vol: .5 },
  'Плак':    { wave: 'square',   oct: 1,  cut: .42, res: .35, env: .6,  att: 0,   dec: .22, sus: 0,  rel: .25, wide: .25, sub: 0,  echo: .4,  rev: .25, vol: .55 },
  'Пэд':     { wave: 'sawtooth', oct: 0,  cut: .5,  res: .1,  env: .1,  att: .55, dec: .6,  sus: .8, rel: .6,  wide: .7,  sub: .2, echo: 0,   rev: .55, vol: .42 },
  'Клавиши': { wave: 'triangle', oct: 0,  cut: .72, res: .05, env: .3,  att: 0,   dec: .55, sus: .25, rel: .3, wide: .15, sub: .2, echo: .1,  rev: .25, vol: .8 },
  'Колокол': { wave: 'sine',     oct: 2,  cut: .95, res: 0,   env: 0,   att: 0,   dec: .6,  sus: 0,  rel: .6,  wide: .2,  sub: 0,  echo: .35, rev: .5,  vol: .6 }
};

const noiseCache = new Map();
function noise(sr) {
  if (!noiseCache.has(sr)) {
    const b = new AudioBuffer({ length: sr * 2, numberOfChannels: 1, sampleRate: sr }), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseCache.set(sr, b);
  }
  return noiseCache.get(sr);
}

/* Один голос. Возвращает off(t) — отпустить клавишу. */
function playVoice(ac, out, p, midi, t, dur) {
  const f = 440 * Math.pow(2, (midi + p.oct * 12 - 69) / 12);
  const amp = ac.createGain(), flt = ac.createBiquadFilter(), srcs = [];
  const add = (type, freq, det, gain, pan) => {
    const o = ac.createOscillator(), g = ac.createGain(), pn = ac.createStereoPanner();
    o.type = type; o.frequency.value = freq; o.detune.value = det; g.gain.value = gain; pn.pan.value = pan;
    o.connect(g); g.connect(pn); pn.connect(flt); o.start(t); srcs.push(o);
  };
  add(p.wave, f, -p.wide * 22, .26, -p.wide * .8);
  add(p.wave, f, p.wide * 22, .26, p.wide * .8);
  if (p.sub > 0) add('sine', f / 2, 0, p.sub * .5, 0);
  const hz = c => Math.min(19000, 70 * Math.pow(2, clamp(c, 0, 1) * 8));
  let att = .004 + p.att * p.att * 2.5; const dec = .03 + p.dec * p.dec * 1.6, rel = .02 + p.rel * p.rel * 2.5;
  if (dur != null) att = Math.min(att, dur * .8);
  flt.type = 'lowpass'; flt.Q.value = p.res * 16;
  flt.frequency.setValueAtTime(hz(p.cut + p.env * .6), t);
  flt.frequency.setTargetAtTime(hz(p.cut), t + att, dec * .6);
  amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(p.vol, t + att);
  amp.gain.setTargetAtTime(p.vol * p.sus, t + att, dec);
  flt.connect(amp); amp.connect(out);
  srcs[0].onended = () => amp.disconnect();
  const off = (at, live) => {
    if (live) amp.gain.cancelAndHoldAtTime(at);
    amp.gain.setTargetAtTime(0, at, rel / 3);
    for (const o of srcs) o.stop(at + rel * 2 + .05);
  };
  if (dur != null) off(t + dur);
  return at => off(at, true);
}

function playDrum(ac, out, i, t, vol = .9) {
  const env = (peak, len, at = t) => {
    const g = ac.createGain(); g.gain.setValueAtTime(peak * vol, at); g.gain.exponentialRampToValueAtTime(.0008, at + len); g.connect(out); return g;
  };
  const tone = (type, f0, f1, sweep, peak, len) => {
    const o = ac.createOscillator(), g = env(peak, len); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sweep);
    o.connect(g); o.start(t); o.stop(t + len + .02); o.onended = () => g.disconnect();
  };
  const hiss = (type, freq, q, peak, len, at = t) => {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = env(peak, len, at);
    s.buffer = noise(ac.sampleRate); f.type = type; f.frequency.value = freq; f.Q.value = q;
    s.connect(f); f.connect(g); s.start(at, Math.random()); s.stop(at + len + .02); s.onended = () => g.disconnect();
  };
  switch (i) {
    case 0: tone('sine', 165, 46, .09, 1, .42); hiss('lowpass', 3000, 0, .25, .012); break;
    case 1: tone('triangle', 240, 160, .08, .5, .16); hiss('highpass', 1600, 0, .5, .2); break;
    case 2: for (const d of [0, .011, .024]) hiss('bandpass', 1500, 1.1, .8, d === .024 ? .2 : .02, t + d); break;
    case 3: hiss('highpass', 8000, 1, .32, .05); break;
    case 4: hiss('highpass', 7200, 1, .3, .26); break;
    case 5: tone('sine', 210, 95, .16, .8, .32); break;
    case 6: tone('square', 1750, 1500, .02, .22, .035); break;
    case 7: hiss('highpass', 5200, 0, .38, 1.5); break;
  }
}

/* ---------- Данные студии ---------- */
const Studio = { melodies: [], mixes: [], curMel: null, curMix: null };
const mel = id => Studio.melodies.find(m => m.id === id);
const mix = () => Studio.mixes.find(m => m.id === Studio.curMix) || Studio.mixes[0];
const curMelody = () => mel(Studio.curMel) || Studio.melodies[0];
const rootMidi = mx => 48 + (mx.key > 6 ? mx.key - 12 : mx.key);

let saveTimer = 0;
function saveStudio() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushStudio, 400);
}
function flushStudio() {
  clearTimeout(saveTimer);
  return Store.put('kv', JSON.stringify(Studio), 'studio').catch(e => toast(L('Не удалось сохранить мелодии: {0}', e.message), true));
}

function newMelody(type, name) {
  return { id: uid(), name, type, steps: 16, notes: [], preset: type === 'drums' ? null : 'Плак',
    inst: type === 'drums' ? { vol: .9, echo: 0, rev: 0 } : { ...PRESETS['Плак'] } };
}
function newMix(name, bpm = 124) { return { id: uid(), name, bpm, key: 9, scale: 'minor', bars: 16, lanes: [] }; }
function newLane(melId) { return { id: uid(), mel: melId, vol: .8, pan: 0, mute: false, solo: false, blocks: [] }; }

/* Шина одной дорожки: громкость, панорама, посылы на эффекты */
class LaneBus {
  constructor(ac, out, fx) {
    this.ac = ac; this.in = ac.createGain(); this.pan = ac.createStereoPanner(); this.e = ac.createGain(); this.r = ac.createGain();
    this.in.connect(this.pan); this.pan.connect(out); this.pan.connect(this.e); this.pan.connect(this.r);
    this.e.connect(fx.echoIn); this.r.connect(fx.revIn);
  }
  set(vol, pan, inst) {
    const put = (p, v) => this.ac === ctx ? smooth(p, v) : (p.value = v);
    put(this.in.gain, vol); put(this.pan.pan, pan); put(this.e.gain, inst.echo * .7); put(this.r.gain, inst.rev * .8);
  }
  kill() { const t = ctx.currentTime; this.in.gain.cancelScheduledValues(t); this.in.gain.setTargetAtTime(0, t, .02); setTimeout(() => this.pan.disconnect(), 3000); }
}
const laneGain = (mx, l) => l.mute || (mx.lanes.some(x => x.solo) && !l.solo) ? 0 : l.vol * l.vol * 1.2;

function playNotes(ac, bus, m, root, step, t, sd) {
  for (const n of m.notes) {
    if (n.s !== step) continue;
    if (m.type === 'drums') playDrum(ac, bus, n.n, t, m.inst.vol);
    else playVoice(ac, bus, m.inst, root + n.n, t, n.l * sd * .96);
  }
}
/* Номер шага мелодии в такте bar: серия соседних блоков играет мелодию подряд */
function laneStep(l, m, bar, s) {
  if (!l.blocks[bar]) return -1;
  let a = bar; while (a > 0 && l.blocks[a - 1]) a--;
  return ((bar - a) * 16 + s) % m.steps;
}

/* ---------- Живое воспроизведение ---------- */
const Player = {
  mode: null, step: 0, next: 0, timer: 0, buses: new Map(), fx: new FxUnit(ctx, studioCh.input), onchange: () => {},
  get sd() { return 60 / mix().bpm / 4; },
  get total() { return this.mode === 'mix' ? mix().bars * 16 : curMelody().steps; },
  bus(id) { if (!this.buses.has(id)) this.buses.set(id, new LaneBus(ctx, studioCh.input, this.fx)); return this.buses.get(id); },
  refresh() {
    const mx = mix(), m = curMelody(); this.fx.setBpm(mx.bpm);
    if (m) this.bus('solo').set(1, 0, m.inst);
    for (const l of mx.lanes) { const q = mel(l.mel); if (q) this.bus(l.id).set(laneGain(mx, l), l.pan, q.inst); }
  },
  start(mode, from = 0) {
    this.stop(true); this.refresh();
    this.mode = mode; this.step = from; this.next = ctx.currentTime + .06;
    this.timer = setInterval(() => this.tick(), 25); this.tick(); this.onchange();
  },
  stop(quiet) {
    if (!this.mode) return;
    clearInterval(this.timer); this.mode = null;
    for (const b of this.buses.values()) b.kill();
    this.buses.clear(); if (!quiet) this.onchange();
  },
  toggle(mode) { this.mode === mode ? this.stop() : this.start(mode); },
  tick() {
    const mx = mix(), root = rootMidi(mx);
    if (this.next < ctx.currentTime - .2) this.next = ctx.currentTime + .03;
    while (this.mode && this.next < ctx.currentTime + .18) {
      if (this.step >= this.total) this.step = 0;
      if (this.mode === 'melody') playNotes(ctx, this.bus('solo').in, curMelody(), root, this.step, this.next, this.sd);
      else {
        const bar = Math.floor(this.step / 16), s = this.step % 16;
        for (const l of mx.lanes) {
          const m = mel(l.mel); if (!m) continue;
          const k = laneStep(l, m, bar, s);
          if (k >= 0) playNotes(ctx, this.bus(l.id).in, m, root, k, this.next, this.sd);
        }
      }
      this.next += this.sd; this.step++;
    }
  },
  /* Дробный шаг, который слышен прямо сейчас */
  playhead() { return this.mode ? mod(this.step - (this.next - ctx.currentTime) / this.sd, this.total) : -1; }
};

/* ---------- Рендер в аудио ---------- */
/* Ноты подаются порциями по ходу рендера: если создать все голоса сразу, он идёт в десятки раз дольше */
async function renderStudio(setup, steps, sd, seconds, bpm, skip = 0) {
  const sr = ctx.sampleRate, ac = new OfflineAudioContext(2, Math.ceil((seconds + skip) * sr), sr);
  const out = ac.createGain(), fx = new FxUnit(ac, out); fx.setBpm(bpm); out.connect(ac.destination);
  const playStep = setup(ac, out, fx), PART = 16;
  const feed = from => { for (let i = from; i < Math.min(steps, from + PART); i++) playStep(i, i * sd); };
  feed(0);
  for (let i = PART; i < steps; i += PART) ac.suspend(i * sd - .05).then(() => { feed(i); ac.resume(); });
  const full = await ac.startRendering();
  const from = Math.round(skip * sr), n = Math.round(seconds * sr);
  const res = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }); let pk = 0;
  for (let c = 0; c < 2; c++) {
    const d = full.getChannelData(c).subarray(from, from + n);
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
    res.copyToChannel(d, c);
  }
  if (pk < 1e-4) return null;
  for (let c = 0; c < 2; c++) { const d = res.getChannelData(c), g = .9 / pk; for (let i = 0; i < n; i++) d[i] *= g; }
  return res;
}
function renderMix(mx) {
  let last = 0; for (const l of mx.lanes) for (let b = 0; b < mx.bars; b++) if (l.blocks[b]) last = Math.max(last, b + 1);
  if (!last) return Promise.resolve(null);
  const sd = 60 / mx.bpm / 4, root = rootMidi(mx);
  return renderStudio((ac, out, fx) => {
    const ls = [];
    for (const l of mx.lanes) {
      const m = mel(l.mel), g = laneGain(mx, l); if (!m || !g) continue;
      const bus = new LaneBus(ac, out, fx); bus.set(g, l.pan, m.inst); ls.push([l, m, bus.in]);
    }
    return (i, t) => { for (const [l, m, bus] of ls) { const k = laneStep(l, m, Math.floor(i / 16), i % 16); if (k >= 0) playNotes(ac, bus, m, root, k, t, sd); } };
  }, last * 16, sd, last * 16 * sd + 2, mx.bpm);
}
/* Мелодия рендерится бесшовной петлёй: хвосты эффектов уже «внутри» */
function renderMelody(m, mx) {
  if (!m.notes.length) return Promise.resolve(null);
  const sd = 60 / mx.bpm / 4, root = rootMidi(mx), pre = 64, len = 128;
  return renderStudio((ac, out, fx) => {
    const bus = new LaneBus(ac, out, fx); bus.set(1, 0, m.inst);
    return (i, t) => playNotes(ac, bus.in, m, root, i % m.steps, t, sd);
  }, pre + len, sd, len * sd, mx.bpm, pre * sd);
}

/* ---------- «Придумай за меня» ---------- */
function inventMelody(m, scaleId) {
  const R = Math.random; m.notes = [];
  if (m.type === 'drums') {
    const breakbeat = R() < .4, kicks = breakbeat ? [0, 10] : [0, 4, 8, 12], hat = 1 + Math.floor(R() * 2);
    for (let b = 0; b < m.steps; b += 16) {
      for (const k of kicks) m.notes.push({ s: b + k, n: 0, l: 1 });
      if (R() < .5) m.notes.push({ s: b + (breakbeat ? 7 : 14), n: 0, l: 1 });
      const sn = R() < .5 ? 1 : 2; for (const k of [4, 12]) m.notes.push({ s: b + k, n: sn, l: 1 });
      for (let i = 0; i < 16; i += hat) if (i % 4 !== 2 && R() < .85) m.notes.push({ s: b + i, n: 3, l: 1 });
      for (let i = 2; i < 16; i += 4) if (R() < .8) m.notes.push({ s: b + i, n: 4, l: 1 });
      if (R() < .6) m.notes.push({ s: b + [3, 6, 11, 13][Math.floor(R() * 4)], n: R() < .5 ? 5 : 6, l: 1 });
    }
    return;
  }
  const sc = SCALES[scaleId === 'all' ? 'minor' : scaleId][1], tones = [];
  for (let o = 0; o <= NOTE_SPAN; o += 12) for (const s of sc) if (o + s <= NOTE_SPAN) tones.push(o + s);
  // Ритм и мотив одного такта повторяются, последний такт слегка меняется — поэтому звучит как мелодия, а не как шум
  const shapes = [[0, 3, 6, 8, 11, 14], [0, 2, 4, 7, 8, 10, 12, 15], [0, 4, 6, 10, 12], [0, 3, 6, 9, 12, 14], [0, 2, 3, 6, 8, 10, 11, 14]];
  const rhythm = shapes[Math.floor(R() * shapes.length)], slow = m.preset === 'Пэд';
  let i = Math.floor(R() * 4) + (R() < .5 ? sc.length : 0);
  const motif = rhythm.map((s, k) => { if (k) i = clamp(i + [-2, -1, -1, 1, 1, 2, 3, 0][Math.floor(R() * 8)], 0, tones.length - 1); return i; });
  motif[0] = R() < .6 ? 0 : sc.length;
  for (let b = 0; b < m.steps; b += 16) {
    if (slow) {
      const d = [0, 5, 2, 6][(b / 16) % 4] % sc.length;
      for (const k of [0, 2, 4]) if (d + k < tones.length) m.notes.push({ s: b, n: tones[d + k], l: 16 });
      continue;
    }
    const end = b && b + 16 >= m.steps;
    rhythm.forEach((s, k) => {
      const next = k + 1 < rhythm.length ? rhythm[k + 1] : 16;
      const t = end && k > rhythm.length / 2 ? clamp(motif[k] + (R() < .5 ? 1 : -1), 0, tones.length - 1) : motif[k];
      m.notes.push({ s: b + s, n: tones[t], l: Math.max(1, Math.min(next - s, 1 + Math.floor(R() * 3))) });
    });
  }
}

/* ---------- Стартовый набор ---------- */
function factoryStudio() {
  const mk = (name, type, steps, preset, notes) => {
    const m = newMelody(type, name); m.steps = steps; m.notes = notes.map(([s, n, l = 1]) => ({ s, n, l }));
    if (preset) { m.preset = preset; m.inst = { ...PRESETS[preset] }; } return m;
  };
  const chords = [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], roots = [0, 8, 3, 10];
  const each = f => [0, 1, 2, 3].flatMap(b => f(b).map(([s, n, l]) => [b * 16 + s, n, l]));
  const house = [0, 4, 8, 12].map(s => [s, 0]).concat([4, 12].map(s => [s, 2]), [2, 6, 10, 14].map(s => [s, 4]), [0, 3, 4, 7, 8, 11, 12, 15].map(s => [s, 3]));
  const brk = [[0, 0], [7, 0], [10, 0], [4, 1], [12, 1], [15, 6], [14, 4]].concat([0, 2, 4, 6, 8, 10, 12].map(s => [s, 3]));
  const ms = [
    mk('Хаус-бит', 'drums', 16, null, house),
    mk('Брейкбит', 'drums', 16, null, brk),
    mk('Бас между ударами', 'synth', 64, 'Бас', each(b => [2, 6, 10, 14].map(s => [s, roots[b], 2]).concat([[15, roots[b], 1]]))),
    mk('Бас с пружиной', 'synth', 64, 'Бас', each(b => [[0, roots[b], 3], [3, roots[b], 2], [6, roots[b], 2], [10, roots[b], 2], [13, roots[b], 2]])),
    mk('Мягкие аккорды', 'synth', 64, 'Пэд', each(b => chords[b].map(n => [0, n, 16]))),
    mk('Арпеджио', 'synth', 64, 'Плак', each(b => [0, 1, 2, 1, 0, 2, 1, 2].map((k, i) => [i * 2, chords[b][k], 1]))),
    mk('Ночной лид', 'synth', 64, 'Лид', [[0, 12, 4], [6, 10, 2], [8, 7, 6], [16, 8, 4], [22, 10, 2], [24, 12, 6], [32, 15, 4], [38, 14, 2], [40, 12, 4], [44, 10, 3], [48, 14, 6], [56, 10, 6]])
  ];
  const [hs, br, b1, b2, pad, arp, lead] = ms;
  const build = (name, bpm, bars, rows) => {
    const mx = newMix(name, bpm); mx.bars = bars;
    mx.lanes = rows.map(([m, vol, pan, ...runs]) => { const l = newLane(m.id); l.vol = vol; l.pan = pan; for (let b = 0; b < bars; b++) l.blocks[b] = runs.some(([a, z]) => b >= a && b < z); return l; });
    return mx;
  };
  const mixes = [
    build('Ночной хаус', 124, 32, [[hs, .85, 0, [0, 16], [20, 32]], [b1, .75, 0, [4, 16], [20, 30]], [pad, .65, 0, [8, 28]], [arp, .6, .25, [4, 12], [16, 32]], [lead, .6, -.15, [12, 16], [20, 28]]]),
    build('Городской брейк', 116, 32, [[br, .85, 0, [0, 12], [16, 32]], [b2, .75, 0, [4, 28]], [arp, .6, -.25, [0, 8], [16, 24]], [pad, .6, 0, [8, 32]], [lead, .55, .15, [16, 24]]])
  ];
  return { melodies: ms, mixes, curMel: arp.id, curMix: mixes[0].id };
}
