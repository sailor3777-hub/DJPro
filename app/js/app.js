'use strict';
/* Сборка программы: вкладки, клавиши, запись, первый запуск. */

const pages = {}; let current = null;

function helpBox() {
  const li = (...x) => h('li', {}, ...x), k = t => h('kbd', {}, t);
  return dialog('Как этим пользоваться', h('div', {},
    h('p', {}, h('b', {}, 'Свести два трека')),
    h('ol', {}, li(PHONE ? 'Открой «Фонотеку» и загрузи треки кнопками «В деку A» и «В деку B».' : 'Перетащи MP3 на деку A и на деку B.'), li('Нажми «Играть» на деке A.'), li('Нажми «Автопереход»: программа сама перейдёт на вторую деку в такт. Или вручную: «Синхро» и «Играть» на деке B, потом двигай кроссфейдер.')),
    h('p', {}, h('b', {}, 'Сочинить своё')),
    h('ol', {}, li('Во вкладке «Синтезатор» создай мелодию: щёлкай по клеткам, играй на клавишах или нажми «Придумай сам».'), li('Во вкладке «Сведение» добавь мелодии дорожками и закрась, где какая звучит.'), li('Кнопка «В деку A» отправит результат на пульт, там его можно смешать с MP3.')),
    h('p', {}, h('b', {}, 'Записать')),
    h('ol', {}, li(PHONE ? 'Нажми «REC» вверху справа. Пишется всё, что ты слышишь из дек и студии. Готовое лежит в «Записях», а файлы WAV сохраняются в папку Music/DJPro.' : 'Нажми «Запись» вверху справа. Пишется всё, что ты слышишь из дек и студии. Готовое лежит в «Записях», оттуда сохраняется файлом WAV.'), ANDROID && li('Чтобы напеть, открой «Записи» и нажми «Напеть». Надень наушники, если поёшь под музыку. Готовый голос можно загрузить на деку и смешать с музыкой.')),
    PHONE ? h('p', {}, 'Не знаешь, что делает кнопка или ручка? Подержи на ней палец. Двойное касание возвращает ручку в исходное положение.') : h('p', {}, 'Клавиши: ', k(keyLabel('Z')), ' и ', k(keyLabel('M')), ' запускают деки A и B, ', k('пробел'), ' запускает мелодию или сведение, буквы ', k('A'), '…', k('K'), ' играют на синтезаторе. Двойной щелчок по ручке возвращает её в исходное положение.')),
  [['Понятно', true]]);
}

function show(id) {
  if (current === id) return;
  if (current && pages[current].leave) pages[current].leave();
  current = id;
  for (const [k, p] of Object.entries(pages)) { p.el.hidden = k !== id; p.tab.classList.toggle('on', k === id); }
  if (pages[id].sync) pages[id].sync();
}

/* В APK демо-треки лежат готовыми: собирать их на телефоне слишком долго */
async function bundledDemos() {
  for (const [file, name, bpm] of [['house', 'Ночной хаус (демо)', 124], ['break', 'Городской брейк (демо)', 116]]) {
    if (Library.tracks.some(t => t.name === name)) continue;
    const r = await fetch('demo/' + file + '.flac'); if (!r.ok) throw new Error(file + ': ' + r.status);
    await addTrack(name, await r.blob(), { bpm, offset: 0, dur: 32 * 240 / bpm + 2 });
  }
}

async function firstRun() {
  if (ANDROID) await bundledDemos().catch(e => console.error(e)); // не вышло: соберём сами, как на компьютере
  if (Library.tracks.length < 2)
  toast('Первый запуск: собираю два демо-трека');
  for (const mx of Studio.mixes) {
    if (Library.tracks.some(t => t.name === mx.name + ' (демо)')) continue; // прошлый первый запуск прервали
    const buf = await renderMix(mx); if (buf) await addTrack(mx.name + ' (демо)', bufferToWav(buf), { bpm: mx.bpm, offset: 0, dur: buf.duration });
  }
  const [b, a] = Library.tracks; if (a) await loadDeck(deckA, a); if (b) await loadDeck(deckB, b);
  await Store.put('kv', 1, 'seeded');
}

async function main() {
  if (navigator.keyboard && navigator.keyboard.getLayoutMap) keyLayout = await navigator.keyboard.getLayoutMap().catch(() => null);
  const persistent = await Store.open();
  const saved = await Store.get('kv', 'studio');
  Object.assign(Studio, saved ? JSON.parse(saved) : factoryStudio());
  Library.tracks = (await Store.all('tracks')).sort((a, b) => b.added - a.added);
  Recs.items = (await Store.all('recs')).sort((a, b) => b.date - a.date);

  Object.assign(pages, { console: consolePage(), ...(PHONE && { lib: null }), synth: synthPage(), mix: mixPage(), recs: recsPage() });
  if (PHONE) pages.lib = { el: h('div', { class: 'page' }, pages.console.lib), draw() {} };
  const names = { console: 'Пульт', lib: 'Фонотека', synth: 'Синтезатор', mix: 'Сведение', recs: 'Записи' };
  const tips = { lib: 'Твои треки: загрузить на деку или добавить новые.', console: 'Две деки и микшер: играть и сводить треки.', synth: 'Придумывать собственные мелодии и биты.', mix: 'Складывать свои мелодии в целый трек.', recs: 'Всё, что ты записал.' };
  for (const [k, p] of Object.entries(pages)) { p.tab = btn(names[k], tips[k], () => show(k)); p.el.hidden = true; $('#pages').append(p.el); }
  const rec = btn(PHONE ? '● REC' : '● Запись', 'Записать всё, что сейчас звучит. Ещё раз: остановить и сохранить.', () => toggleRecord(rec), 'rec');
  const time = h('div', { id: 'rectime', class: 'screen num' }, '0:00');
  const langs = h('select', { 'aria-label': 'Язык', tip: 'Язык программы. Музыка при переключении не прерывается.' }, Object.entries(LANGS).map(([k, v]) => h('option', { value: k }, v)));
  langs.value = lang;
  langs.addEventListener('change', () => {
    setLang(langs.value); langs.blur(); $('#hint').textContent = T(HINT);
    renderLibrary(); if (pages[current].sync) pages[current].sync();
  });
  const top = $('#top'); top.className = 'plate';
  top.append(h('div', { class: 'logo' }, 'DJ', h('b', {}, 'PRO')), h('nav', { class: 'tabs' }, Object.values(pages).map(p => p.tab)), h('span', { class: 'grow' }),
    btn(PHONE ? '■' : '■ Тишина', 'Остановить сразу всё: деки, мелодии и прослушивание записи.', () => { stopAuto(); deckA.stop(); deckB.stop(); Player.stop(); Recs.audio.pause(); Recs.playing = null; if (current === 'recs') pages.recs.sync(); }, 'quiet'), time, rec, langs, btn('?', 'Короткая инструкция.', helpBox));
  screws(top); $('#hint').textContent = T(HINT);
  Player.onchange = () => { pages.console.sync(); if (current === 'synth' || current === 'mix') pages[current].sync(); };
  show('console'); window.appReady = true;

  const typing = e => e.target.closest && e.target.closest('input:not([type=range]),select,dialog');
  addEventListener('keydown', e => {
    if (typing(e) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === 'Space' && e.target.tagName === 'BUTTON') return;
    if (current === 'console') { if (!e.repeat && e.code === 'KeyZ') deckA.toggle(); if (!e.repeat && e.code === 'KeyM') deckB.toggle(); }
    else if (pages[current].key) pages[current].key(e, true);
  });
  addEventListener('keyup', e => { if (pages[current].key) pages[current].key(e, false); });
  addEventListener('blur', () => pages.synth.leave());
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files, null); });
  addEventListener('beforeunload', e => { flushStudio(); if (Recorder.on || Mic.on) e.preventDefault(); });

  if (ANDROID) {
    // Кнопка «Назад»: закрыть окошко, потом вернуться на пульт. false: приложение свернётся
    window.androidBack = () => {
      const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) { d.close(); return true; }
      if (current !== 'console') { show('console'); return true; }
      return false;
    };
    let was = false;
    setInterval(() => { const on = deckA.playing || deckB.playing || !!Player.mode || Recorder.on || !!Recs.playing; if (on !== was) AndroidApp.active(was = on); }, 400);
  }

  let drawFailed = false;
  (function frame() {
    requestAnimationFrame(frame);
    try { pages[current].draw(); } catch (e) { if (!drawFailed) console.error(e); drawFailed = true; } // сбой картинки не должен останавливать звук
    const t = fmtTime(Recorder.on ? Recorder.seconds : Mic.on ? Mic.seconds : 0); if (time.textContent !== t) time.textContent = t;
  })();

  if (!persistent) toast('Хранилище недоступно: мелодии и записи пропадут после закрытия. Сохраняй их файлами.', true);
  await Recorder.init(Master.out).catch(e => { console.error(e); toast(L('Запись недоступна: {0}', e.message), true); });
  if (!await Store.get('kv', 'seeded')) await busy(null, firstRun);
}
main().catch(e => { console.error(e); toast(L('Программа не запустилась: {0}', e.message), true); });
