'use strict';
/* Анализ трека (темп, сетка долей, волна) и проигрыватель-дека. */

const PEAK_RATE = 150; // столбиков волны на секунду

async function analyzeBpm(buf) {
  const sr = buf.sampleRate, hop = Math.round(sr / 200), fps = sr / hop;
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const n = Math.floor(Math.min(buf.length, sr * 360) / hop);
  const fallback = { bpm: 120, offset: 0, sure: false };
  if (n < fps * 4) return fallback;
  const on = new Float32Array(n), kick = new Float32Array(n), a = 1 - Math.exp(-2 * Math.PI * 150 / sr);
  let l1 = 0, l2 = 0, prev = 0, pl = 0, ph = 0, pk = 0, total = 0;
  for (let i = 0, k = 0; i < n; i++) {
    let el = 0, eh = 0;
    for (let j = 0; j < hop; j++, k++) {
      const x = (L[k] + R[k]) * 0.5;
      l1 += a * (x - l1); l2 += a * (l1 - l2);
      el += l2 * l2; eh += (x - prev) * (x - prev); prev = x;
    }
    const lo = Math.log1p(60 * Math.sqrt(el / hop)), hi = Math.log1p(60 * Math.sqrt(eh / hop));
    on[i] = i ? Math.max(0, lo - pl) + 0.4 * Math.max(0, hi - ph) : 0;
    const rl = Math.sqrt(el / hop); kick[i] = i ? Math.max(0, rl - pk) : 0; pk = rl;
    total += on[i]; pl = lo; ph = hi;
    if (i % 12000 === 11999) await pause();
  }
  if (total / n < 1e-4) return fallback;
  const mean = total / n, env = new Float32Array(n);
  for (let i = 1; i < n - 1; i++) env[i] = (on[i - 1] + 2 * on[i] + on[i + 1]) / 4 - mean;

  // Грубый темп: автокорреляция
  const maxLag = Math.ceil(fps * 60 / 70 * 4) + 2, ac = new Float32Array(maxLag + 1), lim = Math.min(n, Math.floor(fps * 150));
  for (let lag = 20; lag <= maxLag; lag++) {
    let s = 0; for (let i = 0; i + lag < lim; i++) s += env[i] * env[i + lag];
    ac[lag] = s / (lim - lag);
  }
  await pause();
  const at = x => { const i = Math.floor(x), f = x - i; return i + 1 <= maxLag ? ac[i] * (1 - f) + ac[i + 1] * f : 0; };
  let best = 120, bs = -Infinity;
  for (let b = 70; b <= 180; b += 0.25) {
    const lag = fps * 60 / b, oct = Math.log2(b / 122);
    const s = (at(lag) + 0.6 * at(lag * 2) + 0.2 * at(lag / 2) + 1.2 * at(lag * 4)) * Math.exp(-oct * oct / 0.8);
    if (s > bs) { bs = s; best = b; }
  }
  // Ломаный ритм легко спутать с темпом в 4/3 или 3/2 раза: верен тот, при котором повторяется целый такт
  const bar = b => { let m = -Infinity; for (let k = 0.99; k <= 1.01; k += 0.002) m = Math.max(m, at(fps * 240 / (b * k))); return m; };
  const base = best; let bb = bar(base) * 1.3;
  for (const f of [3 / 4, 4 / 3, 2 / 3, 3 / 2]) { const b = base * f; if (b >= 70 && b <= 180 && bar(b) > bb) { bb = bar(b); best = b; } }

  // Точный темп: складываем весь трек в одну долю и ищем самый острый удар
  const BINS = 50;
  const fold = (bpm, len) => {
    const hist = new Float32Array(BINS), per = fps * 60 / bpm;
    for (let i = 0; i < len; i++) { const p = i / per; hist[Math.floor((p - Math.floor(p)) * BINS) % BINS] += env[i]; }
    let m = -Infinity, mi = 0;
    for (let i = 0; i < BINS; i++) {
      const v = hist[mod(i - 1, BINS)] * 0.5 + hist[i] + hist[(i + 1) % BINS] * 0.5;
      if (v > m) { m = v; mi = i; }
    }
    return { s: m, phase: (mi + 0.5) / BINS };
  };
  const scan = (c, w, st, len) => {
    let r = { s: -Infinity, bpm: c };
    for (let b = c - w; b <= c + w + 1e-9; b += st) { const f = fold(b, len); if (f.s > r.s) r = { s: f.s, bpm: b, phase: f.phase }; }
    return r;
  };
  let r = scan(best, 2.5, 0.05, Math.min(n, Math.floor(fps * 45)));
  await pause();
  r = scan(r.bpm, 0.12, 0.01, n);
  const whole = Math.round(r.bpm);
  if (Math.abs(whole - r.bpm) < 0.06) { const f = fold(whole, n); if (f.s > r.s * 0.85) r = { s: f.s, bpm: whole, phase: f.phase }; }

  // Первая доля: первый удар сетки, где действительно есть звук
  const beat = 60 / r.bpm;
  // Сетка могла встать между ударами (бас и хэты часто играют «в слабую»). Решают бочка и самый первый звук трека
  const peak = on.reduce((m, v) => Math.max(m, v), 0), first = on.findIndex(v => v > peak * 0.35) / fps / beat;
  const near = (x, y) => { const d = mod(x - y, 1); return Math.min(d, 1 - d); };
  const weigh = ph => {
    let k = 0, all = 0;
    for (let i = 0; i < n; i++) { all += kick[i]; if (near(i / fps / beat, ph) < 0.07) k += kick[i]; }
    return (all ? k / all : 0) + (near(first, ph) < 0.08 ? 0.25 : 0);
  };
  const half = mod(r.phase + 0.5, 1);
  if (weigh(half) > weigh(r.phase)) {
    let m = -1, c = 0, w = 0; const sum = new Float32Array(BINS);
    for (let i = 0; i < n; i++) sum[Math.floor(mod(i / fps / beat, 1) * BINS) % BINS] += env[i];
    for (let b = 0; b < BINS; b++) if (near((b + 0.5) / BINS, half) < 0.08 && sum[b] > w) { w = sum[b]; m = b; }
    r.phase = m < 0 ? half : (m + 0.5) / BINS;
  }
  let off = r.phase * beat;
  if (beat - off < 0.03) off = 0;
  const strong = Math.max(0, r.s / (n / (fps * beat))) * 0.4;
  for (let k = 0; k < 64; k++) {
    const c = Math.round((off + k * beat) * fps); let m = 0;
    for (let i = Math.max(0, c - 4); i < Math.min(n, c + 5); i++) m += Math.max(0, env[i]);
    if (m > strong) { off += k * beat; break; }
  }
  return { bpm: Math.round(r.bpm * 100) / 100, offset: off, sure: true };
}

async function computePeaks(buf) {
  const sr = buf.sampleRate, L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const n = Math.ceil(buf.duration * PEAK_RATE), amp = new Float32Array(n), low = new Float32Array(n);
  const a = 1 - Math.exp(-2 * Math.PI * 180 / sr); let lp = 0, sum = 0;
  for (let i = 0, k = 0; i < n; i++) {
    const end = Math.min(buf.length, Math.floor((i + 1) * sr / PEAK_RATE)); let m = 0, ml = 0;
    for (; k < end; k++) {
      const x = (L[k] + R[k]) * 0.5; lp += a * (x - lp); sum += x * x;
      const ax = x < 0 ? -x : x, al = lp < 0 ? -lp : lp;
      if (ax > m) m = ax; if (al > ml) ml = al;
    }
    amp[i] = m; low[i] = ml;
    if (i % 9000 === 8999) await pause();
  }
  const rms = Math.sqrt(sum / buf.length) || 0.2;
  return { amp, low, gain: clamp(0.2 / rms, 0.4, 2.2) };
}

class Deck {
  constructor(id) {
    this.id = id; this.ch = new Channel();
    this.track = null; this.buffer = null; this.peaks = null;
    this.playing = false; this.pos = 0; this.t0 = 0;
    this.tempo = 1; this.bend = 0; this.synced = false; this.loop = null; this.loopBeats = 0;
    this.cue = 0; this.src = null; this.other = null; this.token = 0; this.trimKnob = 1;
    this.onchange = () => {};
  }
  get rate() { return Math.max(0.05, this.tempo * (1 + this.bend)); }
  get bpm() { return this.track ? this.track.bpm : 0; }
  get beat() { return 60 / this.bpm; }
  get duration() { return this.buffer ? this.buffer.duration : 0; }

  position(t = ctx.currentTime) {
    if (!this.playing) return this.pos;
    let p = this.pos + Math.max(0, t - this.t0) * this.rate;
    const l = this.loop;
    if (l && p >= l.end) p = l.start + mod(p - l.start, l.end - l.start);
    return Math.min(p, this.duration);
  }
  rebase() { const t = ctx.currentTime; if (this.playing && t > this.t0) { this.pos = this.position(t); this.t0 = t; } }

  async load(track, blob) {
    const tok = ++this.token;
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    const peaks = await computePeaks(buffer);
    if (tok !== this.token) return false;
    this.stop();
    Object.assign(this, { track, buffer, peaks, pos: 0, bend: 0, loop: null, loopBeats: 0 });
    this.cue = this.pos = track.loopAll ? 0 : Math.min(track.offset, buffer.duration);
    if (track.loopAll) { this.loop = { start: 0, end: buffer.duration }; this.loopBeats = 'all'; }
    this.setTrimKnob(this.trimKnob);
    if (this.synced) this.matchTempo(); else this.setRate(1);
    this.follow(); this.onchange();
    return true;
  }
  eject() { this.token++; this.stop(); this.track = this.buffer = this.peaks = null; this.pos = 0; this.synced = false; this.loop = null; this.loopBeats = 0; this.onchange(); }

  setTrimKnob(v) { this.trimKnob = v; this.ch.setTrim(v * v * (this.peaks ? this.peaks.gain : 1)); }

  startSrc(pos) {
    const t = ctx.currentTime + 0.006;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = this.buffer; src.playbackRate.value = this.rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.004);
    src.connect(g); g.connect(this.ch.input);
    this.src = src; this.gain = g; this.pos = pos; this.t0 = t; this.playing = true;
    this.applyLoop();
    src.onended = () => { if (this.src === src) { this.src = null; this.playing = false; this.pos = this.cue; this.onchange(); } };
    src.start(t, pos);
  }
  killSrc() {
    if (!this.src) return;
    const t = ctx.currentTime, s = this.src, g = this.gain; this.src = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + 0.008);
    s.stop(t + 0.01);
  }
  play() {
    if (!this.buffer || this.playing) return;
    let p = this.pos >= this.duration - 0.05 ? 0 : this.pos;
    if (this.synced) p = this.aligned(p);
    this.startSrc(p); this.follow(); this.onchange();
  }
  stop() {
    if (!this.playing) return;
    const p = this.position(); this.killSrc(); this.playing = false; this.pos = p; this.onchange();
  }
  toggle() { this.playing ? this.stop() : this.play(); }

  seek(p, align = true) {
    if (!this.buffer) return;
    p = clamp(p, 0, this.duration - 0.02);
    if (this.loop && this.loopBeats !== 'all' && (p < this.loop.start || p >= this.loop.end)) { this.loop = null; this.loopBeats = 0; }
    if (this.playing) {
      if (align && this.synced) p = this.aligned(p);
      this.killSrc(); this.startSrc(p);
      if (align && this.other.synced) this.other.realign();
    } else this.pos = p;
    this.onchange();
  }
  cuePress() {
    if (!this.buffer) return;
    if (this.playing) { this.stop(); this.pos = this.cue; }
    else if (Math.abs(this.pos - this.cue) > 0.01) this.cue = this.pos;
    this.onchange();
  }

  applyLoop() {
    const s = this.src; if (!s) return;
    if (this.loop) { s.loopStart = this.loop.start; s.loopEnd = this.loop.end; s.loop = true; } else s.loop = false;
  }
  setLoop(beats) {
    if (!this.buffer) return;
    this.rebase();
    if (beats === this.loopBeats || !beats) { this.loop = null; this.loopBeats = 0; }
    else if (beats === 'all') { this.loop = { start: 0, end: this.duration }; this.loopBeats = 'all'; }
    else {
      const q = this.beat * Math.min(1, beats), o = this.track.offset;
      const start = Math.max(0, o + Math.floor((this.position() - o) / q + 1e-4) * q), end = start + beats * this.beat;
      if (end > this.duration + 0.01) return;
      this.loop = { start, end: Math.min(end, this.duration) }; this.loopBeats = beats;
    }
    this.applyLoop(); this.onchange();
  }

  setRate(v) {
    this.rebase(); this.tempo = v;
    if (this.src) this.src.playbackRate.value = this.rate;
    this.ch.fx.setBpm((this.bpm || 120) * v);
    if (this.other && this.other.synced) this.other.matchTempo();
  }
  setBend(v) { if (v === this.bend) return; this.rebase(); this.bend = v; if (this.src) this.src.playbackRate.value = this.rate; }

  /* --- Синхронизация: темп подстраивается под другую деку, удары совпадают --- */
  matchRatio() {
    const o = this.other; let r = o.bpm * o.tempo / this.bpm, k = 1;
    while (r > 1.42) { r /= 2; k /= 2; }
    while (r < 0.71) { r *= 2; k *= 2; }
    return { r, k };
  }
  matchTempo() {
    if (!this.track || !this.other.track) return;
    this.rebase(); this.tempo = this.matchRatio().r;
    if (this.src) this.src.playbackRate.value = this.rate;
    this.ch.fx.setBpm(this.bpm * this.tempo); this.onchange();
  }
  aligned(p) {
    const o = this.other; if (!o.playing || !o.track) return p;
    const { k } = this.matchRatio(), t = ctx.currentTime + 0.006;
    const want = (o.position(t) - o.track.offset) / o.beat * k, have = (p - this.track.offset) / this.beat;
    let d = mod(want - have, 1); if (d > 0.5) d -= 1;
    let r = p + d * this.beat; if (r < 0) r += this.beat;
    return Math.min(r, this.duration - 0.02);
  }
  realign() { if (this.playing && this.synced) { const p = this.aligned(this.position(ctx.currentTime + 0.006)); this.killSrc(); this.startSrc(p); } }
  follow() { if (this.other && this.other.synced) { this.other.matchTempo(); this.other.realign(); } }
  setSync(on) {
    if (on && (!this.track || !this.other.track)) return false;
    this.synced = on;
    if (on) { this.other.synced = false; this.other.onchange(); this.matchTempo(); this.realign(); }
    this.onchange(); return true;
  }
}

const deckA = new Deck('A'), deckB = new Deck('B');
deckA.other = deckB; deckB.other = deckA;
const studioCh = new Channel();
