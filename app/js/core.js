'use strict';
/* Общие помощники, хранилище и главный звуковой тракт. */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (a, n) => ((a % n) + n) % n;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pause = () => new Promise(r => setTimeout(r));
const $ = (s, r = document) => r.querySelector(s);

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k === 'tip') putAttr(e, 'data-tip', v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else putAttr(e, k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(x => x != null && x !== false).map(x => x instanceof Node ? x : textNode(x)));
  return e;
}

function fmtTime(s, tenths) {
  s = Math.max(0, s || 0);
  const m = Math.floor(s / 60), r = s - m * 60;
  return m + ':' + (tenths ? (Math.floor(r * 10) / 10).toFixed(1).padStart(4, '0') : String(Math.floor(r)).padStart(2, '0'));
}

/* ---------- Хранилище: IndexedDB, при сбое — память ---------- */
const Store = {
  db: null, mem: { tracks: new Map(), recs: new Map(), blobs: new Map(), kv: new Map() },
  async open() {
    try {
      this.db = await new Promise((ok, no) => {
        const r = indexedDB.open('djpro', 1);
        r.onupgradeneeded = () => {
          r.result.createObjectStore('tracks', { keyPath: 'id' });
          r.result.createObjectStore('recs', { keyPath: 'id' });
          r.result.createObjectStore('blobs');
          r.result.createObjectStore('kv');
        };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error);
      });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      return true;
    } catch (e) { console.error(e); return false; }
  },
  run(store, mode, fn) {
    return new Promise((ok, no) => {
      const tx = this.db.transaction(store, mode), rq = fn(tx.objectStore(store));
      tx.oncomplete = () => ok(rq.result);
      tx.onerror = tx.onabort = () => no(tx.error || rq.error);
    });
  },
  async all(s) { return this.db ? this.run(s, 'readonly', o => o.getAll()) : [...this.mem[s].values()]; },
  async get(s, k) { return this.db ? this.run(s, 'readonly', o => o.get(k)) : this.mem[s].get(k); },
  async put(s, v, k) {
    if (!this.db) { this.mem[s].set(k || v.id, v); return; }
    return this.run(s, 'readwrite', o => k ? o.put(v, k) : o.put(v));
  },
  async del(s, k) { return this.db ? this.run(s, 'readwrite', o => o.delete(k)) : void this.mem[s].delete(k); }
};

/* ---------- WAV ---------- */
function wavHeader(bytes, sr) {
  const b = new ArrayBuffer(44), v = new DataView(b);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, bytes, true);
  return b;
}
function bufferToWav(buf) {
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const out = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) {
    out[i * 2] = clamp(L[i], -1, 1) * 32767;
    out[i * 2 + 1] = clamp(R[i], -1, 1) * 32767;
  }
  return new Blob([wavHeader(out.byteLength, buf.sampleRate), out], { type: 'audio/wav' });
}
/* Android: файл уходит в папку Music/DJPro частями, чтобы длинная запись не съела память */
async function saveAndroid(blob, name) {
  const PART = 3 * 256 * 1024, check = e => { if (e) throw new Error(e); };
  toast('Сохраняю файл…');
  check(AndroidApp.saveBegin(name));
  for (let i = 0; i < blob.size; i += PART) {
    const url = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(blob.slice(i, i + PART)); });
    check(AndroidApp.saveChunk(url.slice(url.indexOf(',') + 1)));
  }
  check(AndroidApp.saveEnd());
  toast(L('Сохранено: {0}', 'Music/DJPro/' + name));
}
function saveFile(blob, name) {
  name = name.replace(/[\\/:*?"<>|]/g, '_');
  if (ANDROID) { busy(null, () => saveAndroid(blob, name)); return; }
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* ---------- Звуковой тракт ---------- */
const ctx = new AudioContext({ latencyHint: ANDROID ? 'balanced' : 'interactive' });
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (ctx.state !== 'running') ctx.resume(); }, true);

const smooth = (param, v, tc = 0.012) => param.setTargetAtTime(v, ctx.currentTime, tc);

const impulseCache = new Map();
function impulse(sr) {
  if (!impulseCache.has(sr)) {
    const n = Math.floor(sr * 2.2), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr });
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n;
        lp += (0.75 - 0.6 * x) * ((Math.random() * 2 - 1) - lp);
        d[i] = lp * Math.pow(1 - x, 3.2);
      }
    }
    impulseCache.set(sr, b);
  }
  return impulseCache.get(sr);
}

/* Эхо и реверберация: два входа, один выход. Работает и вживую, и при рендере. */
class FxUnit {
  constructor(ac, out) {
    this.echoIn = ac.createGain();
    this.delay = ac.createDelay(2);
    const fb = ac.createGain(), tone = ac.createBiquadFilter();
    fb.gain.value = 0.48; tone.type = 'lowpass'; tone.frequency.value = 4200;
    this.echoIn.connect(this.delay); this.delay.connect(tone); tone.connect(fb); fb.connect(this.delay); tone.connect(out);
    this.revIn = ac.createGain();
    const conv = ac.createConvolver(); conv.buffer = impulse(ac.sampleRate);
    this.revIn.connect(conv); conv.connect(out);
  }
  setBpm(bpm) { this.delay.delayTime.value = clamp(60 / bpm * 0.75, 0.05, 1.9); }
}

const Master = (() => {
  const input = ctx.createGain(), limiter = ctx.createDynamicsCompressor(), out = ctx.createGain(), meter = ctx.createAnalyser();
  limiter.threshold.value = -3; limiter.knee.value = 0; limiter.ratio.value = 20;
  limiter.attack.value = 0.002; limiter.release.value = 0.12;
  out.gain.value = 0.8; // компенсирует встроенный подъём громкости компрессора
  meter.fftSize = 1024;
  input.connect(limiter); limiter.connect(out); out.connect(meter); out.connect(ctx.destination);
  input.gain.value = 0.85;
  return { input, out, meter, setVolume: v => smooth(input.gain, v * v * 1.2) };
})();

const meterData = new Float32Array(1024);
function meterLevel(an) {
  an.getFloatTimeDomainData(meterData);
  let p = 0;
  for (let i = 0; i < meterData.length; i++) { const a = Math.abs(meterData[i]); if (a > p) p = a; }
  return clamp(1 + 20 * Math.log10(p + 1e-6) / 48, 0, 1);
}

/* Канал микшера: громкость входа → эквалайзер → фильтр → фейдер → кроссфейдер */
class Channel {
  constructor() {
    const g = () => ctx.createGain(), f = (type, freq) => {
      const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; return n;
    };
    this.input = g(); this.trim = g();
    this.low = f('lowshelf', 220); this.mid = f('peaking', 1100); this.mid.Q.value = 0.6; this.high = f('highshelf', 3600);
    this.lp = f('lowpass', 20000); this.hp = f('highpass', 10);
    this.fader = g(); this.xf = g(); this.meter = ctx.createAnalyser(); this.meter.fftSize = 1024;
    this.echoSend = g(); this.revSend = g(); this.echoSend.gain.value = this.revSend.gain.value = 0;
    this.fx = new FxUnit(ctx, Master.input);
    [this.input, this.trim, this.low, this.mid, this.high, this.lp, this.hp, this.fader, this.xf].reduce((a, b) => (a.connect(b), b));
    this.fader.connect(this.meter);
    this.xf.connect(Master.input);
    this.xf.connect(this.echoSend); this.echoSend.connect(this.fx.echoIn);
    this.xf.connect(this.revSend); this.revSend.connect(this.fx.revIn);
  }
  setTrim(v) { smooth(this.trim.gain, v); }
  setEq(band, v) { smooth(this[band].gain, v < 0 ? v * 34 : v * 7); }
  setFilter(v) {
    if (Math.abs(v) < 0.03) v = 0;
    smooth(this.lp.frequency, v < 0 ? 20000 * Math.pow(90 / 20000, -v) : 20000);
    smooth(this.hp.frequency, v > 0 ? 20 * Math.pow(7000 / 20, v) : 10);
    this.lp.Q.value = v < 0 ? 4 : 0; this.hp.Q.value = v > 0 ? 4 : 0;
  }
  setFader(v) { smooth(this.fader.gain, v * v); }
  setXf(v) { smooth(this.xf.gain, v); }
  setEcho(v) { smooth(this.echoSend.gain, v * 0.8); }
  setReverb(v) { smooth(this.revSend.gain, v * 0.9); }
}

/* ---------- Запись звука ---------- */
class Tap {
  constructor() { this.on = false; this.parts = []; this.pending = []; this.frames = 0; this.node = null; }
  /* Модуль записи загружается один раз на всех. Возвращает функцию, создающую узел, или null */
  static load() { return Tap.loading ||= Tap.loadModule(); }
  static async loadModule() {
    const code = `registerProcessor('tap', class extends AudioWorkletProcessor {
      constructor(){ super(); this.b=new Int16Array(16384); this.i=0; this.on=false;
        this.port.onmessage=e=>{ if(e.data==='start'){this.i=0;this.on=true;} else {this.on=false;this.flush();this.port.postMessage('end');} }; }
      flush(){ if(this.i) this.port.postMessage(this.b.slice(0,this.i)); this.i=0; }
      process(inp){ if(!this.on) return true; const c=inp[0], L=c[0], R=c[1]||L;
        for(let k=0;k<128;k++){ const l=L?L[k]:0, r=R?R[k]:0;
          this.b[this.i++]=Math.max(-1,Math.min(1,l))*32767; this.b[this.i++]=Math.max(-1,Math.min(1,r))*32767; }
        if(this.i>=this.b.length) this.flush(); return true; } });`;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    // Из файла (file://) браузер может не пустить blob-модуль: тогда data-адрес, а в крайнем случае старый ScriptProcessor
    for (const [mode, u] of [['blob', url], ['data', 'data:text/javascript,' + encodeURIComponent(code)]]) {
      try {
        await ctx.audioWorklet.addModule(u);
        const make = () => new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' });
        let first = make(); URL.revokeObjectURL(url);
        return () => { const n = first || make(); first = null; return n; };
      } catch (e) { console.warn('Модуль записи, способ ' + mode + ':', e.message); }
    }
    URL.revokeObjectURL(url);
    return null;
  }
  async init(source) {
    const make = await Tap.load();
    this.node = make ? make() : this.scriptTap();
    source.connect(this.node.input || this.node); this.node.connect(ctx.destination); // сам узел молчит, но так он гарантированно работает
    this.node.port.onmessage = e => {
      if (e.data === 'end') { this.done && this.done(); return; }
      this.pending.push(e.data); this.frames += e.data.length / 2;
      if (this.pending.length >= 64) { this.parts.push(new Blob(this.pending)); this.pending = []; }
    };
  }
  scriptTap() {
    const n = ctx.createScriptProcessor(4096, 2, 2), port = { onmessage: null, postMessage(m) { run = m === 'start'; if (!run) port.onmessage({ data: 'end' }); } };
    let run = false;
    n.onaudioprocess = e => {
      if (!run) return;
      const L = e.inputBuffer.getChannelData(0), R = e.inputBuffer.getChannelData(1), out = new Int16Array(L.length * 2);
      for (let i = 0; i < L.length; i++) { out[i * 2] = clamp(L[i], -1, 1) * 32767; out[i * 2 + 1] = clamp(R[i], -1, 1) * 32767; }
      port.onmessage({ data: out });
    };
    return { port, connect: d => n.connect(d), input: n };
  }
  start() {
    if (!this.node) throw new Error('Модуль записи не запустился');
    this.parts = []; this.pending = []; this.frames = 0; this.on = true;
    this.node.port.postMessage('start');
  }
  /* level: пик, до которого поднять громкость. Тихий голос иначе потеряется рядом с музыкой */
  async stop(level) {
    await new Promise(r => { this.done = r; this.node.port.postMessage('stop'); });
    this.on = false;
    const parts = [...this.parts, ...this.pending]; let peak = 0;
    if (level) {
      const each = async fn => { for (let i = 0; i < parts.length; i++) parts[i] = fn(new Int16Array(await new Blob([parts[i]]).arrayBuffer()), parts[i]); };
      await each((d, part) => { for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } return part; });
      peak /= 32768;
      const g = Math.min(12, level / (peak || 1));
      await each(d => { for (let i = 0; i < d.length; i++) d[i] *= g; return new Blob([d]); });
    }
    const blob = new Blob([wavHeader(this.frames * 4, ctx.sampleRate), ...parts], { type: 'audio/wav' });
    const dur = this.frames / ctx.sampleRate;
    this.parts = []; this.pending = [];
    return { blob, dur, peak };
  }
  get seconds() { return this.frames / ctx.sampleRate; }
}
const Recorder = new Tap(); // всё, что звучит

/* ---------- Микрофон ---------- */
/* Голос пишется отдельно от музыки и в колонки не идёт, иначе телефон засвистит */
const Mic = {
  tap: new Tap(), input: null, meter: null, stream: null, src: null, onend: () => {},
  get on() { return this.tap.on; },
  get seconds() { return this.tap.seconds; },
  async start() {
    if (!this.input) {
      const input = ctx.createGain(); await this.tap.init(input);
      this.meter = ctx.createAnalyser(); this.meter.fftSize = 1024; input.connect(this.meter); this.input = input;
    }
    // Обработка для звонков портит пение и приглушает музыку
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    try {
      await ctx.resume();
      this.src = ctx.createMediaStreamSource(this.stream); this.src.connect(this.input);
      this.stream.getAudioTracks()[0].onended = () => this.onend(); // микрофон отобрала система
      this.tap.start();
    } catch (e) { this.release(); throw e; }
  },
  async stop() { try { return await this.tap.stop(.9); } finally { this.release(); } },
  release() {
    if (this.src) this.src.disconnect();
    if (this.stream) for (const t of this.stream.getTracks()) { t.onended = null; t.stop(); }
    this.src = this.stream = null;
  }
};
