'use strict';
/* Языки. Ключ словаря это русская фраза, значения: [немецкий, английский]. {0}, {1} это подстановки. */

const LANGS = { ru: 'Русский', de: 'Deutsch', en: 'English' };
const DICT = {
  // Шапка и общее
  'Пульт': ['Mischpult', 'Decks'], 'Синтезатор': ['Synthesizer', 'Synth'], 'Сведение': ['Arrangement', 'Arrange'], 'Записи': ['Aufnahmen', 'Recordings'],
  'Две деки и микшер: играть и сводить треки.': ['Zwei Decks und ein Mixer: Tracks abspielen und mixen.', 'Two decks and a mixer: play and blend tracks.'],
  'Придумывать собственные мелодии и биты.': ['Eigene Melodien und Beats erfinden.', 'Create your own melodies and beats.'],
  'Складывать свои мелодии в целый трек.': ['Eigene Melodien zu einem ganzen Track zusammensetzen.', 'Combine your melodies into a full track.'],
  'Всё, что ты записал.': ['Alles, was du aufgenommen hast.', 'Everything you have recorded.'],
  '● Запись': ['● Aufnahme', '● Record'], '■ Остановить': ['■ Beenden', '■ Finish'], '■ Тишина': ['■ Stille', '■ Silence'],
  'Записать всё, что сейчас звучит. Ещё раз: остановить и сохранить.': ['Alles aufnehmen, was gerade klingt. Nochmal klicken: beenden und speichern.', 'Record everything that is playing. Click again to stop and save.'],
  'Остановить сразу всё: деки, мелодии и прослушивание записи.': ['Alles auf einmal stoppen: Decks, Melodien und Aufnahmen.', 'Stop everything at once: decks, melodies and recordings.'],
  'Короткая инструкция.': ['Kurze Anleitung.', 'Quick guide.'],
  'Язык': ['Sprache', 'Language'], 'Язык программы. Музыка при переключении не прерывается.': ['Sprache des Programms. Die Musik läuft beim Umschalten weiter.', 'Program language. Music keeps playing when you switch.'],
  'Наведи мышку на любую кнопку или ручку, и здесь появится объяснение, что она делает.': ['Fahr mit der Maus über einen Knopf oder Regler, und hier steht, was er macht.', 'Point at any button or knob, and this line explains what it does.'],
  'Отмена': ['Abbrechen', 'Cancel'], 'Удалить': ['Löschen', 'Delete'], 'Готово': ['Fertig', 'Done'], 'Понятно': ['Alles klar', 'Got it'], 'Заменить': ['Ersetzen', 'Replace'],
  'Имя': ['Name', 'Name'], 'Копия': ['Kopie', 'Copy'], '■ Стоп': ['■ Stopp', '■ Stop'], '▶ Играть': ['▶ Abspielen', '▶ Play'], '▶ Слушать': ['▶ Anhören', '▶ Listen'], '❚❚ Пауза': ['❚❚ Pause', '❚❚ Pause'],
  'Сохранить WAV': ['Als WAV speichern', 'Save WAV'],

  // Инструкция
  'Как этим пользоваться': ['So funktioniert es', 'How to use it'],
  'Свести два трека': ['Zwei Tracks mixen', 'Mix two tracks'],
  'Перетащи MP3 на деку A и на деку B.': ['Zieh je eine MP3 auf Deck A und Deck B.', 'Drag one MP3 onto deck A and another onto deck B.'],
  'Нажми «Играть» на деке A.': ['Klick auf Deck A auf „Abspielen“.', 'Press “Play” on deck A.'],
  'Нажми «Автопереход»: программа сама перейдёт на вторую деку в такт. Или вручную: «Синхро» и «Играть» на деке B, потом двигай кроссфейдер.': ['Klick auf „Auto-Übergang“: Das Programm wechselt im Takt auf das zweite Deck. Oder von Hand: „Sync“ und „Abspielen“ auf Deck B, dann den Crossfader schieben.', 'Press “Auto transition” and the program moves to the second deck on the beat. Or do it by hand: “Sync” and “Play” on deck B, then move the crossfader.'],
  'Сочинить своё': ['Eigenes komponieren', 'Make your own music'],
  'Во вкладке «Синтезатор» создай мелодию: щёлкай по клеткам, играй на клавишах или нажми «Придумай сам».': ['Erstelle unter „Synthesizer“ eine Melodie: Klick auf die Felder, spiel auf den Tasten oder drück „Überrasch mich“.', 'Create a melody on the “Synth” tab: click the cells, play the keys or press “Surprise me”.'],
  'Во вкладке «Сведение» добавь мелодии дорожками и закрась, где какая звучит.': ['Füge unter „Arrangement“ Melodien als Spuren hinzu und male an, wo sie klingen.', 'On the “Arrange” tab, add melodies as lanes and paint where each one plays.'],
  'Кнопка «В деку A» отправит результат на пульт, там его можно смешать с MP3.': ['Der Knopf „Auf Deck A“ schickt das Ergebnis ans Mischpult. Dort kannst du es mit MP3s mixen.', 'The “To deck A” button sends the result to the decks, where you can mix it with MP3s.'],
  'Записать': ['Aufnehmen', 'Record'],
  'Нажми «Запись» вверху справа. Пишется всё, что ты слышишь из дек и студии. Готовое лежит в «Записях», оттуда сохраняется файлом WAV.': ['Klick oben rechts auf „Aufnahme“. Aufgenommen wird alles, was du aus Decks und Studio hörst. Das Ergebnis liegt unter „Aufnahmen“ und lässt sich als WAV speichern.', 'Press “Record” at the top right. It captures everything you hear from the decks and the studio. Find the result under “Recordings” and save it as a WAV file.'],
  'Клавиши: ': ['Tasten: ', 'Keys: '], ' и ': [' und ', ' and '], ' запускают деки A и B, ': [' starten Deck A und B, ', ' start decks A and B, '], 'пробел': ['Leertaste', 'Space'],
  ' запускает мелодию или сведение, буквы ': [' startet Melodie oder Arrangement, die Buchstaben ', ' starts the melody or arrangement, letters '],
  ' играют на синтезаторе. Двойной щелчок по ручке возвращает её в исходное положение.': [' spielen den Synthesizer. Ein Doppelklick setzt einen Regler zurück.', ' play the synth. Double-click a knob to reset it.'],

  // Деки
  'Дека {0}': ['Deck {0}', 'Deck {0}'], 'Дека пустая': ['Deck ist leer', 'Deck is empty'], 'Загружаю: {0}': ['Lade: {0}', 'Loading: {0}'],
  'Перетащи сюда MP3 или нажми «Играть»': ['MP3 hierher ziehen oder „Abspielen“ klicken', 'Drop an MP3 here or press “Play”'],
  'Идёт в такт с декой {0}': ['Läuft im Takt mit Deck {0}', 'In time with deck {0}'], 'Своя мелодия, играет по кругу': ['Eigene Melodie in Schleife', 'Your own melody, looping'],
  'Исходный темп {0}': ['Originaltempo {0}', 'Original tempo {0}'], 'Темп не распознан, настучи его вручную': ['Tempo nicht erkannt, bitte eintippen', 'Tempo not detected, tap it in'],
  'Волна трека. Вертикальные линии это удары. Когда обе деки звучат в такт, линии стоят друг под другом. Потяни, чтобы перемотать.': ['Wellenform des Tracks. Die senkrechten Linien sind die Schläge. Laufen beide Decks im Takt, bewegen sich ihre Linien gleich. Ziehen zum Spulen.', 'Track waveform. Vertical lines are beats. When both decks are in time, their lines move together. Drag to wind.'],
  'Весь трек целиком. Щёлкни, чтобы перейти в это место.': ['Der ganze Track. Klicken, um an diese Stelle zu springen.', 'The whole track. Click to jump to that spot.'],
  'Пластинка. Трек играет: чуть ускоряет или притормаживает его. Трек стоит: плавно перематывает.': ['Plattenteller. Läuft der Track, wird er etwas schneller oder langsamer. Steht er, wird sanft gespult.', 'Platter. While playing, it nudges the track faster or slower. While stopped, it winds smoothly.'],
  'Запустить или остановить деку {0}. Клавиша {1}': ['Deck {0} starten oder anhalten. Taste {1}', 'Start or pause deck {0}. Key {1}'],
  'Метка': ['Cue', 'Cue'], 'Трек играет: вернуться к метке и остановиться. Трек стоит: поставить метку здесь.': ['Track läuft: zur Marke zurück und anhalten. Track steht: Marke hier setzen.', 'While playing: return to the cue point and stop. While stopped: set the cue point here.'],
  'Синхро': ['Sync', 'Sync'], 'Подогнать темп и удары под другую деку. Главная кнопка, чтобы треки звучали в такт.': ['Tempo und Schläge an das andere Deck anpassen. Der wichtigste Knopf, damit Tracks im Takt laufen.', 'Match tempo and beats to the other deck. The main button for keeping tracks in time.'],
  'Для синхронизации нужен трек на обеих деках': ['Zum Synchronisieren braucht jedes Deck einen Track', 'Sync needs a track on both decks'],
  'Петля': ['Loop', 'Loop'], 'Всё': ['All', 'All'], 'Точки': ['Cues', 'Cues'], 'Темп': ['Tempo', 'Tempo'], 'Сетка': ['Raster', 'Grid'], 'Скорость': ['Tempo', 'Speed'],
  'Повторять весь трек по кругу. Ещё раз: выключить.': ['Den ganzen Track wiederholen. Nochmal klicken: aus.', 'Loop the whole track. Click again to turn off.'],
  'Повторять по кругу {0} уд. с этого места. Ещё раз: выйти из петли.': ['Ab hier in Schleife spielen, Länge in Schlägen: {0}. Nochmal klicken: Schleife verlassen.', 'Loop from here, length in beats: {0}. Click again to leave the loop.'],
  'Горячая точка: первый щелчок запоминает место, следующие прыгают туда. Правая кнопка мыши стирает.': ['Hot Cue: Der erste Klick merkt sich die Stelle, weitere Klicks springen dorthin. Rechtsklick löscht.', 'Hot cue: the first click stores the spot, further clicks jump to it. Right-click clears it.'],
  'Скорость трека: вверх быстрее, вниз медленнее. Двойной щелчок возвращает исходную.': ['Tempo des Tracks: oben schneller, unten langsamer. Doppelklick setzt zurück.', 'Track speed: up is faster, down is slower. Double-click to reset.'],
  'Программа посчитала темп вдвое быстрее, чем на самом деле? Уменьшить вдвое.': ['Tempo doppelt so schnell erkannt, wie es ist? Halbieren.', 'Tempo detected twice as fast as it really is? Halve it.'],
  'Программа посчитала темп вдвое медленнее? Удвоить.': ['Tempo nur halb so schnell erkannt? Verdoppeln.', 'Tempo detected at half speed? Double it.'],
  'Настучать': ['Tippen', 'Tap'], 'Щёлкай по этой кнопке в ритм музыки минимум 4 раза, и темп определится по твоим ударам.': ['Klick mindestens 4-mal im Rhythmus der Musik, und das Tempo wird daraus bestimmt.', 'Click in time with the music at least 4 times to set the tempo.'],
  'Удар здесь': ['Schlag hier', 'Beat here'], 'Линии сетки не попадают в удары? Поставь трек точно на удар и нажми: сетка сдвинется сюда.': ['Die Linien treffen die Schläge nicht? Stell den Track genau auf einen Schlag und klick: Das Raster rückt hierher.', 'Grid lines miss the beats? Place the track exactly on a beat and click: the grid moves here.'],

  // Микшер
  'Вход': ['Pegel', 'Gain'], 'Фильтр': ['Filter', 'Filter'], 'Верх': ['Höhen', 'High'], 'Эхо': ['Echo', 'Echo'], 'Середина': ['Mitten', 'Mid'], 'Зал': ['Hall', 'Reverb'], 'Бас': ['Bass', 'Bass'], 'Студия': ['Studio', 'Studio'], '▶ Студия': ['▶ Studio', '▶ Studio'], 'Общая': ['Master', 'Master'],
  'Громкость самого трека. Программа уже выровняла её, крути, если один трек всё равно громче.': ['Lautstärke des Tracks selbst. Sie ist schon angeglichen. Dreh nur, wenn ein Track trotzdem lauter ist.', 'Volume of the track itself. It is already levelled, so adjust only if one track is still louder.'],
  'Влево: звук как из-под воды. Вправо: остаётся только шипящий верх. Середина: выключен. Двойной щелчок сбрасывает.': ['Links: klingt wie unter Wasser. Rechts: nur die zischenden Höhen bleiben. Mitte: aus. Doppelklick setzt zurück.', 'Left: sounds like underwater. Right: only the hissing highs remain. Centre: off. Double-click to reset.'],
  'Высокие частоты: тарелки, звон, шипение.': ['Hohe Frequenzen: Becken, Klirren, Zischen.', 'High frequencies: cymbals, sparkle, hiss.'],
  'Повторы звука в такт музыке.': ['Wiederholt den Klang im Takt der Musik.', 'Repeats the sound in time with the music.'],
  'Средние частоты: голос и основные инструменты.': ['Mittlere Frequenzen: Stimme und Hauptinstrumente.', 'Middle frequencies: vocals and main instruments.'],
  'Эффект большого помещения.': ['Klingt wie in einem großen Raum.', 'Sounds like a large room.'],
  'Низкие частоты. При сведении убирай бас у одного из треков, иначе будет каша.': ['Tiefe Frequenzen. Nimm beim Mixen bei einem der Tracks den Bass raus, sonst wird es matschig.', 'Low frequencies. When mixing, cut the bass on one track or it gets muddy.'],
  'Громкость деки {0}': ['Lautstärke von Deck {0}', 'Deck {0} volume'],
  'Кроссфейдер: плавно переводит звук с деки A на деку B. Студия от него не зависит.': ['Crossfader: blendet von Deck A zu Deck B. Das Studio bleibt davon unberührt.', 'Crossfader: blends from deck A to deck B. The studio is not affected.'],
  'Автопереход': ['Auto-Übergang', 'Auto transition'], 'Программа сама сведёт треки: запустит вторую деку в такт, поменяет бас и за 32 удара перейдёт на неё.': ['Das Programm mixt selbst: startet das zweite Deck im Takt, tauscht den Bass und wechselt in 32 Schlägen hinüber.', 'The program mixes for you: starts the second deck in time, swaps the bass and moves over within 32 beats.'],
  'Запустить твоё сведение из вкладки «Сведение» прямо поверх дек.': ['Dein Arrangement direkt zu den Decks dazuspielen.', 'Play your arrangement right on top of the decks.'],
  'Фильтр для мелодий из студии.': ['Filter für die Melodien aus dem Studio.', 'Filter for the studio melodies.'],
  'Громкость синтезатора и твоих мелодий': ['Lautstärke von Synthesizer und eigenen Melodien', 'Volume of the synth and your melodies'],
  'Общая громкость. Влияет и на запись.': ['Gesamtlautstärke. Wirkt auch auf die Aufnahme.', 'Overall volume. Also affects the recording.'],
  'Уровень студии': ['Studiopegel', 'Studio level'], 'Общий уровень. Если часто горит красным, убавь «Общую».': ['Gesamtpegel. Leuchtet er oft rot, dreh „Master“ zurück.', 'Overall level. If it is often red, turn “Master” down.'],
  'Автопереход остановлен, дальше сводишь сам': ['Auto-Übergang gestoppt, ab jetzt mixt du selbst', 'Auto transition stopped, you take over'], 'Дальше сводишь сам': ['Ab jetzt mixt du selbst', 'You take over'],
  'Сначала запусти трек, с которого уходим': ['Starte zuerst den Track, von dem aus gewechselt wird', 'First play the track to move away from'], 'Загрузи следующий трек на деку {0}': ['Lade den nächsten Track auf Deck {0}', 'Load the next track onto deck {0}'],
  'Темпы слишком разные, перехожу без синхронизации': ['Tempi zu verschieden, Übergang ohne Sync', 'Tempos are too different, moving over without sync'], 'Переход готов': ['Übergang fertig', 'Transition complete'],

  // Фонотека
  'Фонотека': ['Musiksammlung', 'Library'], '+ Добавить MP3': ['+ MP3 hinzufügen', '+ Add MP3'], 'Найти трек': ['Track suchen', 'Find a track'],
  'Выбрать файлы с диска. Подходят MP3, WAV, FLAC, OGG, M4A, можно сразу несколько.': ['Dateien auswählen. MP3, WAV, FLAC, OGG und M4A gehen, auch mehrere auf einmal.', 'Choose files from disk. MP3, WAV, FLAC, OGG and M4A work, several at once too.'],
  'Слушаю трек и считаю темп…': ['Track wird analysiert, Tempo wird bestimmt…', 'Analysing the track and its tempo…'], '{0} уд/м': ['{0} BPM', '{0} BPM'],
  'Перетащи трек на деку или нажми «В деку A» / «В деку B».': ['Zieh den Track auf ein Deck oder klick „Auf Deck A“ / „Auf Deck B“.', 'Drag the track onto a deck or press “To deck A” / “To deck B”.'],
  'В деку {0}': ['Auf Deck {0}', 'To deck {0}'], 'В деку A': ['Auf Deck A', 'To deck A'], 'В деку B': ['Auf Deck B', 'To deck B'], 'Загрузить на левую деку': ['Auf das linke Deck laden', 'Load onto the left deck'], 'Загрузить на правую деку': ['Auf das rechte Deck laden', 'Load onto the right deck'],
  'Убрать трек из фонотеки. Исходный файл на диске останется.': ['Track aus der Sammlung entfernen. Die Originaldatei bleibt erhalten.', 'Remove the track from the library. The original file stays on disk.'],
  'Убрать трек?': ['Track entfernen?', 'Remove track?'], '«{0}» исчезнет из фонотеки. Исходный файл на диске не тронем.': ['„{0}“ verschwindet aus der Sammlung. Die Originaldatei bleibt unberührt.', '“{0}” will leave the library. The original file is not touched.'],
  'Ничего не нашлось.': ['Nichts gefunden.', 'Nothing found.'], 'Здесь появятся твои треки. Перетащи MP3 в окно или нажми «Добавить MP3».': ['Hier erscheinen deine Tracks. Zieh MP3s ins Fenster oder klick „MP3 hinzufügen“.', 'Your tracks will appear here. Drag MP3s into the window or press “Add MP3”.'],
  'Трек добавлен, темп определён': ['Track hinzugefügt, Tempo bestimmt', 'Track added, tempo detected'], 'Добавлено треков: {0}': ['Hinzugefügte Tracks: {0}', 'Tracks added: {0}'],
  '«{0}» не открылся: это не музыка или файл повреждён': ['„{0}“ lässt sich nicht öffnen: keine Musik oder beschädigte Datei', '“{0}” did not open: not music, or the file is damaged'],
  'Файл трека не найден в хранилище': ['Die Trackdatei fehlt im Speicher', 'The track file is missing from storage'],

  // Синтезатор
  'Мои мелодии': ['Meine Melodien', 'My melodies'], '+ Мелодия': ['+ Melodie', '+ Melody'], '+ Бит': ['+ Beat', '+ Beat'],
  'Новая пустая мелодия для синтезатора.': ['Neue leere Melodie für den Synthesizer.', 'New empty melody for the synth.'], 'Новый пустой рисунок для ударных.': ['Neuer leerer Schlagzeug-Beat.', 'New empty drum pattern.'],
  'Переименовать выбранную мелодию.': ['Ausgewählte Melodie umbenennen.', 'Rename the selected melody.'], 'Название мелодии': ['Name der Melodie', 'Melody name'],
  'Сделать копию, чтобы менять её, не трогая оригинал.': ['Kopie anlegen und ändern, ohne das Original anzufassen.', 'Make a copy to edit without touching the original.'], 'Удалить мелодию.': ['Melodie löschen.', 'Delete the melody.'],
  'Последнюю мелодию удалить нельзя': ['Die letzte Melodie kann nicht gelöscht werden', 'The last melody cannot be deleted'], 'Удалить мелодию?': ['Melodie löschen?', 'Delete melody?'],
  '«{0}» исчезнет и из всех сведений, где используется.': ['„{0}“ verschwindet auch aus allen Arrangements, die sie verwenden.', '“{0}” will also disappear from every arrangement that uses it.'],
  'Моя мелодия {0}': ['Meine Melodie {0}', 'My melody {0}'], 'Мой бит {0}': ['Mein Beat {0}', 'My beat {0}'], '{0} копия': ['{0} Kopie', '{0} copy'],
  'Играть мелодию по кругу. Клавиша: пробел': ['Melodie in Schleife spielen. Taste: Leertaste', 'Loop the melody. Key: Space'],
  '● Записать с клавиш': ['● Tasten aufnehmen', '● Record keys'], 'Включи и играй на клавишах: ноты сами попадут в мелодию и встанут ровно в ритм.': ['Einschalten und auf den Tasten spielen: Die Noten landen genau im Rhythmus in der Melodie.', 'Turn on and play the keys: notes go into the melody, snapped to the rhythm.'],
  'Придумай сам': ['Überrasch mich', 'Surprise me'], 'Программа сочинит новую мелодию вместо текущей. Жми, пока не понравится.': ['Das Programm erfindet eine neue Melodie anstelle der aktuellen. Klick, bis sie dir gefällt.', 'The program invents a new melody in place of this one. Keep clicking until you like it.'],
  'Заменить ноты?': ['Noten ersetzen?', 'Replace notes?'], 'Ноты в «{0}» будут заменены новыми.': ['Die Noten in „{0}“ werden durch neue ersetzt.', 'The notes in “{0}” will be replaced with new ones.'],
  'Очистить': ['Leeren', 'Clear'], 'Стереть все ноты.': ['Alle Noten löschen.', 'Erase all notes.'], 'Стереть ноты?': ['Noten löschen?', 'Erase notes?'], 'Все ноты в «{0}» будут удалены.': ['Alle Noten in „{0}“ werden gelöscht.', 'All notes in “{0}” will be deleted.'],
  '{0} такт': ['{0} Takt', '{0} bar'], '{0} такта': ['{0} Takte', '{0} bars'], 'Длина мелодии. Короткая чаще повторяется.': ['Länge der Melodie. Kurze wiederholen sich öfter.', 'Melody length. Short ones repeat more often.'],
  'Щёлкни по клетке, чтобы поставить ноту, потяни вправо, чтобы сделать её длиннее. Щелчок по ноте стирает её.': ['Klick auf ein Feld setzt eine Note, nach rechts ziehen macht sie länger. Klick auf eine Note löscht sie.', 'Click a cell to place a note, drag right to make it longer. Click a note to erase it.'],
  'Играй мышкой или буквами на клавиатуре компьютера.': ['Spiel mit der Maus oder den Buchstaben der Computertastatur.', 'Play with the mouse or the letters on your keyboard.'],
  'Превратить мелодию в петлю и загрузить на деку A.': ['Melodie als Schleife auf Deck A laden.', 'Turn the melody into a loop and load it onto deck A.'], 'Превратить мелодию в петлю и загрузить на деку B.': ['Melodie als Schleife auf Deck B laden.', 'Turn the melody into a loop and load it onto deck B.'],
  'Здесь пока пусто, нечего отправлять': ['Hier ist noch nichts zum Senden', 'Nothing here to send yet'], '«{0}» на деке {1} и в фонотеке': ['„{0}“ liegt auf Deck {1} und in der Sammlung', '“{0}” is on deck {1} and in the library'],
  'Темп в ударах в минуту. Хаус около 124, хип-хоп 90, драм-н-бейс 174.': ['Tempo in Schlägen pro Minute. House etwa 124, Hip-Hop 90, Drum and Bass 174.', 'Tempo in beats per minute. House is about 124, hip-hop 90, drum and bass 174.'],
  'Тональность': ['Tonart', 'Key'], 'Нота, от которой строится всё. Меняй смело: все мелодии сдвинутся вместе.': ['Der Grundton von allem. Ändere ihn ruhig: Alle Melodien wandern gemeinsam mit.', 'The note everything is built on. Change it freely: all melodies move together.'],
  'Лад': ['Tonleiter', 'Scale'], 'Какие ноты показывать. В пентатонике почти невозможно сыграть плохо.': ['Welche Noten gezeigt werden. Mit Pentatonik klingt fast nichts falsch.', 'Which notes to show. In pentatonic it is hard to play anything bad.'],
  'Минор (грустнее)': ['Moll (trauriger)', 'Minor (sadder)'], 'Мажор (веселее)': ['Dur (fröhlicher)', 'Major (happier)'], 'Пентатоника (без промахов)': ['Pentatonik (klingt immer)', 'Pentatonic (no wrong notes)'], 'Все ноты': ['Alle Noten', 'All notes'],
  'До': ['C', 'C'], 'До♯': ['C♯', 'C♯'], 'Ре': ['D', 'D'], 'Ре♯': ['D♯', 'D♯'], 'Ми': ['E', 'E'], 'Фа': ['F', 'F'], 'Фа♯': ['F♯', 'F♯'], 'Соль': ['G', 'G'], 'Соль♯': ['G♯', 'G♯'], 'Ля': ['A', 'A'], 'Ля♯': ['A♯', 'A♯'], 'Си': ['H', 'B'],
  'Бочка': ['Bassdrum', 'Kick'], 'Малый': ['Snare', 'Snare'], 'Хлопок': ['Clap', 'Clap'], 'Хэт закр.': ['Hi-Hat zu', 'Closed hat'], 'Хэт откр.': ['Hi-Hat auf', 'Open hat'], 'Том': ['Tom', 'Tom'], 'Клик': ['Klick', 'Click'], 'Тарелка': ['Becken', 'Cymbal'],
  'Ударные': ['Schlagzeug', 'Drums'], 'Свой звук': ['Eigener Klang', 'Custom sound'], 'Лид': ['Lead', 'Lead'], 'Плак': ['Pluck', 'Pluck'], 'Пэд': ['Pad', 'Pad'], 'Клавиши': ['Keys', 'Keys'], 'Колокол': ['Glocke', 'Bell'],
  'Готовый звук. Выбери и подкрути ручками ниже.': ['Fertiger Klang. Auswählen und unten mit den Reglern anpassen.', 'Ready-made sound. Pick one and tweak it with the knobs below.'],
  'Форма волны': ['Wellenform', 'Waveform'], 'Форма волны, основа звука: пила яркая, квадрат гудит как старая приставка, треугольник мягкий, синус чистый.': ['Wellenform, die Basis des Klangs: Sägezahn ist hell, Rechteck klingt nach alter Spielkonsole, Dreieck weich, Sinus rein.', 'Waveform, the basis of the sound: saw is bright, square buzzes like an old console, triangle is soft, sine is pure.'],
  'Пила': ['Sägezahn', 'Saw'], 'Квадрат': ['Rechteck', 'Square'], 'Треугольник': ['Dreieck', 'Triangle'], 'Синус': ['Sinus', 'Sine'],
  'Октава': ['Oktave', 'Octave'], 'Насколько высоко звучит инструмент.': ['Wie hoch das Instrument klingt.', 'How high the instrument sounds.'], 'Низко': ['Tief', 'Low'], 'Средне': ['Mittel', 'Medium'], 'Высоко': ['Hoch', 'High'], 'Очень высоко': ['Sehr hoch', 'Very high'],
  'Громк.': ['Lautst.', 'Volume'], 'Громкость ударных.': ['Lautstärke des Schlagzeugs.', 'Drum volume.'], 'Повторы в такт.': ['Wiederholungen im Takt.', 'Repeats in time.'],
  'Яркость': ['Helligk.', 'Bright'], 'Влево глухо, вправо звонко.': ['Links dumpf, rechts hell.', 'Left is dull, right is bright.'], 'Резонанс': ['Resonanz', 'Reso'], 'Добавляет «кислотный» свист на границе яркости.': ['Fügt ein „Acid“-Pfeifen hinzu.', 'Adds an acid-style whistle.'],
  'Удар': ['Anschlag', 'Punch'], 'Насколько ярко вспыхивает начало ноты.': ['Wie hell der Anfang der Note aufblitzt.', 'How brightly the start of the note flashes.'], 'Нараст.': ['Attack', 'Attack'], 'Как плавно нота появляется.': ['Wie sanft die Note einsetzt.', 'How gently the note fades in.'],
  'Спад': ['Decay', 'Decay'], 'Как быстро нота затихает после удара.': ['Wie schnell die Note nach dem Anschlag abklingt.', 'How quickly the note drops after the hit.'], 'Держать': ['Sustain', 'Sustain'], 'Громкость, пока клавиша нажата.': ['Lautstärke, solange die Taste gedrückt ist.', 'Volume while the key is held.'],
  'Хвост': ['Release', 'Release'], 'Сколько нота звучит после отпускания.': ['Wie lange die Note nach dem Loslassen nachklingt.', 'How long the note rings after release.'], 'Ширина': ['Breite', 'Width'], 'Делает звук толще и шире.': ['Macht den Klang dicker und breiter.', 'Makes the sound thicker and wider.'],
  'Низ': ['Subbass', 'Sub'], 'Добавляет бас на октаву ниже.': ['Fügt Bass eine Oktave tiefer hinzu.', 'Adds bass one octave below.'], 'Громкость инструмента.': ['Lautstärke des Instruments.', 'Instrument volume.'],

  // Сведение мелодий
  'Какое сведение открыто. Их может быть сколько угодно.': ['Welches Arrangement offen ist. Es können beliebig viele sein.', 'Which arrangement is open. You can have as many as you like.'],
  'Играть всё вместе. Клавиша: пробел': ['Alles zusammen abspielen. Taste: Leertaste', 'Play everything together. Key: Space'], 'Длина: {0} тактов': ['Länge: {0} Takte', 'Length: {0} bars'], 'Тактов': ['Takte', 'Bars'], 'Дорожки': ['Spuren', 'Lanes'],
  'Закрась такты, где эта мелодия должна звучать. Щелчок или протяжка: включить и выключить.': ['Male die Takte an, in denen diese Melodie klingen soll. Klicken oder ziehen: ein und aus.', 'Paint the bars where this melody should play. Click or drag to turn on and off.'],
  'М': ['M', 'M'], 'С': ['S', 'S'], 'Л · П': ['L · R', 'L · R'], 'Выключить эту дорожку': ['Diese Spur stummschalten', 'Mute this lane'], 'Слушать только эту дорожку': ['Nur diese Spur hören', 'Hear only this lane'], 'Громкость дорожки': ['Lautstärke der Spur', 'Lane volume'], 'Сдвинуть звук влево или вправо': ['Klang nach links oder rechts schieben', 'Move the sound left or right'],
  'Убрать дорожку. Сама мелодия останется в библиотеке.': ['Spur entfernen. Die Melodie selbst bleibt erhalten.', 'Remove the lane. The melody itself is kept.'], 'Добавить «{0}» отдельной дорожкой': ['„{0}“ als eigene Spur hinzufügen', 'Add “{0}” as its own lane'],
  'Номера тактов. Щёлкни, чтобы играть с этого места.': ['Taktnummern. Klicken, um ab hier zu spielen.', 'Bar numbers. Click to play from there.'], 'Нажми «+» рядом с мелодией слева, а потом закрась такты, где она звучит.': ['Klick links neben einer Melodie auf „+“ und male dann die Takte an, in denen sie klingt.', 'Press “+” next to a melody on the left, then paint the bars where it plays.'],
  'Собрать всё в трек и загрузить на деку A.': ['Alles zu einem Track zusammenfügen und auf Deck A laden.', 'Build a track from everything and load it onto deck A.'], 'Собрать всё в трек и загрузить на деку B.': ['Alles zu einem Track zusammenfügen und auf Deck B laden.', 'Build a track from everything and load it onto deck B.'],
  'Собрать всё в трек и сохранить файлом на диск.': ['Alles zu einem Track zusammenfügen und als Datei speichern.', 'Build a track from everything and save it as a file.'], 'Сначала закрась хотя бы один такт': ['Male zuerst mindestens einen Takt an', 'Paint at least one bar first'],
  '+ Новое': ['+ Neu', '+ New'], 'Начать новое пустое сведение.': ['Neues leeres Arrangement beginnen.', 'Start a new empty arrangement.'], 'Моё сведение {0}': ['Mein Arrangement {0}', 'My arrangement {0}'], 'Переименовать сведение.': ['Arrangement umbenennen.', 'Rename the arrangement.'], 'Название сведения': ['Name des Arrangements', 'Arrangement name'],
  'Удалить это сведение.': ['Dieses Arrangement löschen.', 'Delete this arrangement.'], 'Последнее сведение удалить нельзя': ['Das letzte Arrangement kann nicht gelöscht werden', 'The last arrangement cannot be deleted'], 'Удалить сведение?': ['Arrangement löschen?', 'Delete arrangement?'], '«{0}» будет удалено. Мелодии останутся.': ['„{0}“ wird gelöscht. Die Melodien bleiben.', '“{0}” will be deleted. The melodies are kept.'],

  // Записи
  'Мои записи': ['Meine Aufnahmen', 'My recordings'], 'Запись {0}': ['Aufnahme {0}', 'Recording {0}'], 'Послушать запись.': ['Aufnahme anhören.', 'Play the recording.'], 'Загрузить запись на деку {0}': ['Aufnahme auf Deck {0} laden', 'Load the recording onto deck {0}'], 'Сохранить запись файлом на диск.': ['Aufnahme als Datei speichern.', 'Save the recording as a file.'],
  'Переименовать запись.': ['Aufnahme umbenennen.', 'Rename the recording.'], 'Название записи': ['Name der Aufnahme', 'Recording name'], 'Удалить запись.': ['Aufnahme löschen.', 'Delete the recording.'], 'Удалить запись?': ['Aufnahme löschen?', 'Delete recording?'], '«{0}» будет удалена насовсем.': ['„{0}“ wird endgültig gelöscht.', '“{0}” will be permanently deleted.'],
  'Пока пусто. Нажми «Запись» вверху справа, поиграй и нажми ещё раз: всё, что звучало, окажется здесь.': ['Noch leer. Klick oben rechts auf „Aufnahme“, spiel etwas und klick auf „Beenden“: Alles, was zu hören war, landet hier.', 'Nothing yet. Press “Record” at the top right, play something, then press “Finish”: everything you heard ends up here.'],
  'Запись сохранена во вкладке «Записи»': ['Aufnahme unter „Aufnahmen“ gespeichert', 'Recording saved under “Recordings”'], 'В хранилище не хватило места, сохраняю запись файлом': ['Speicher voll, die Aufnahme wird als Datei gesichert', 'Storage is full, saving the recording as a file'],

  // Сбои
  'Не получилось: {0}': ['Hat nicht geklappt: {0}', 'That did not work: {0}'], 'Трек не загрузился: {0}': ['Track wurde nicht geladen: {0}', 'Track did not load: {0}'], 'Не удалось сохранить трек: {0}': ['Track konnte nicht gespeichert werden: {0}', 'Could not save the track: {0}'], 'Не удалось сохранить мелодии: {0}': ['Melodien konnten nicht gespeichert werden: {0}', 'Could not save the melodies: {0}'],
  'Запись не началась: {0}': ['Aufnahme startet nicht: {0}', 'Recording did not start: {0}'], 'Запись недоступна: {0}': ['Aufnahme nicht verfügbar: {0}', 'Recording is unavailable: {0}'], 'Программа не запустилась: {0}': ['Programm startet nicht: {0}', 'The program did not start: {0}'], 'Модуль записи не запустился': ['Aufnahmemodul startet nicht', 'The recording module did not start'],
  'Хранилище недоступно: мелодии и записи пропадут после закрытия. Сохраняй их файлами.': ['Speicher nicht verfügbar: Melodien und Aufnahmen gehen beim Schließen verloren. Sichere sie als Dateien.', 'Storage is unavailable: melodies and recordings will be lost on closing. Save them as files.'],
  'Первый запуск: собираю два демо-трека': ['Erster Start: Zwei Demo-Tracks werden erstellt', 'First run: building two demo tracks'],

  // Телефон
  'Нажми «Играть» и выбери MP3': ['„Abspielen“ antippen und MP3 wählen', 'Tap “Play” and pick an MP3'], 'Запустить или остановить деку {0}.': ['Deck {0} starten oder anhalten.', 'Start or pause deck {0}.'],
  'Горячая точка: первое касание запоминает место, следующие прыгают туда. Долгое нажатие стирает.': ['Hot Cue: Das erste Antippen merkt sich die Stelle, weiteres Antippen springt dorthin. Langes Drücken löscht.', 'Hot cue: the first tap stores the spot, further taps jump to it. Long press clears it.'],
  'Скорость трека: вправо быстрее, влево медленнее. Двойное касание возвращает исходную.': ['Tempo des Tracks: rechts schneller, links langsamer. Doppeltippen setzt zurück.', 'Track speed: right is faster, left is slower. Double-tap to reset.'],
  'Здесь появятся твои треки. Нажми «Добавить MP3».': ['Hier erscheinen deine Tracks. Tippe auf „MP3 hinzufügen“.', 'Your tracks will appear here. Tap “Add MP3”.'],
  'Твои треки: загрузить на деку или добавить новые.': ['Deine Tracks: auf ein Deck laden oder neue hinzufügen.', 'Your tracks: load one onto a deck or add new ones.'],
  'Звук': ['Klang', 'Sound'], 'Показать или спрятать клавиши. Без них ноты крупнее.': ['Tasten zeigen oder verbergen. Ohne sie sind die Noten größer.', 'Show or hide the keys. Without them the notes are larger.'], 'Показать или спрятать настройки звука.': ['Klangeinstellungen zeigen oder verbergen.', 'Show or hide the sound settings.'], 'Какой такт показать крупно.': ['Welcher Takt groß gezeigt wird.', 'Which bar to show enlarged.'],
  'Сохраняю файл…': ['Datei wird gespeichert…', 'Saving the file…'], 'Сохранено: {0}': ['Gespeichert: {0}', 'Saved: {0}'],
  'Открой «Фонотеку» и загрузи треки кнопками «В деку A» и «В деку B».': ['Öffne die „Musiksammlung“ und lade Tracks mit „Auf Deck A“ und „Auf Deck B“.', 'Open the “Library” and load tracks with “To deck A” and “To deck B”.'],
  'Нажми «REC» вверху справа. Пишется всё, что ты слышишь из дек и студии. Готовое лежит в «Записях», а файлы WAV сохраняются в папку Music/DJPro.': ['Tippe oben rechts auf „REC“. Aufgenommen wird alles, was du aus Decks und Studio hörst. Das Ergebnis liegt unter „Aufnahmen“, WAV-Dateien landen im Ordner Music/DJPro.', 'Tap “REC” at the top right. It captures everything you hear from the decks and the studio. Find the result under “Recordings”; WAV files are saved to the Music/DJPro folder.'],
  'Не знаешь, что делает кнопка или ручка? Подержи на ней палец. Двойное касание возвращает ручку в исходное положение.': ['Du weißt nicht, was ein Knopf oder Regler macht? Halte den Finger darauf. Doppeltippen setzt einen Regler zurück.', 'Not sure what a button or knob does? Hold your finger on it. Double-tap a knob to reset it.'],

  // Микрофон
  '● Напеть': ['● Einsingen', '● Sing'], 'Голос {0}': ['Stimme {0}', 'Voice {0}'],
  'Записать голос с микрофона. Музыка при этом может играть: надень наушники, чтобы она не попала в запись. Ещё раз: остановить и сохранить.': ['Stimme mit dem Mikrofon aufnehmen. Die Musik darf dabei laufen: Setz Kopfhörer auf, damit sie nicht mit aufgenommen wird. Nochmal tippen: beenden und speichern.', 'Record your voice with the microphone. Music can keep playing: wear headphones so it does not get recorded. Tap again to stop and save.'],
  'Пока пусто. Нажми «Напеть», чтобы записать голос, или «REC» вверху справа, чтобы записать музыку.': ['Noch leer. Tippe auf „Einsingen“, um deine Stimme aufzunehmen, oder oben rechts auf „REC“ für die Musik.', 'Nothing yet. Tap “Sing” to record your voice, or “REC” at the top right to record the music.'],
  'Нет доступа к микрофону. Разреши его в настройках телефона: Приложения, DJPro, Разрешения.': ['Kein Zugriff auf das Mikrofon. Erlaube ihn in den Einstellungen: Apps, DJPro, Berechtigungen.', 'No access to the microphone. Allow it in the phone settings: Apps, DJPro, Permissions.'],
  'Микрофон ничего не услышал. Проверь, не выключен ли он в шторке телефона.': ['Das Mikrofon hat nichts gehört. Prüfe, ob es in den Schnelleinstellungen ausgeschaltet ist.', 'The microphone heard nothing. Check that it is not turned off in the quick settings.'],
  'Чтобы напеть, открой «Записи» и нажми «Напеть». Надень наушники, если поёшь под музыку. Готовый голос можно загрузить на деку и смешать с музыкой.': ['Zum Einsingen öffne „Aufnahmen“ und tippe auf „Einsingen“. Setz Kopfhörer auf, wenn du zur Musik singst. Die fertige Stimme kannst du auf ein Deck laden und mit Musik mixen.', 'To sing, open “Recordings” and tap “Sing”. Wear headphones if you sing along to music. You can then load the voice onto a deck and mix it with music.'],

  // Названия из стартового набора
  'Хаус-бит': ['House-Beat', 'House beat'], 'Брейкбит': ['Breakbeat', 'Breakbeat'], 'Бас между ударами': ['Offbeat-Bass', 'Offbeat bass'], 'Бас с пружиной': ['Federnder Bass', 'Bouncy bass'], 'Мягкие аккорды': ['Sanfte Akkorde', 'Soft chords'], 'Арпеджио': ['Arpeggio', 'Arpeggio'], 'Ночной лид': ['Nacht-Lead', 'Night lead'],
  'Ночной хаус': ['Nacht-House', 'Night House'], 'Городской брейк': ['Stadt-Break', 'City Break'], 'Ночной хаус (демо)': ['Nacht-House (Demo)', 'Night House (demo)'], 'Городской брейк (демо)': ['Stadt-Break (Demo)', 'City Break (demo)']
};

const ANDROID = !!window.AndroidApp, PHONE = document.documentElement.classList.contains('phone');
let lang = 'ru';
if (ANDROID) { const s = navigator.language.slice(0, 2); lang = s in LANGS ? s : 'en'; } // на телефоне сначала берём язык системы
try { const s = localStorage.getItem('lang'); if (s in LANGS) lang = s; } catch (e) { /* без сохранения языка программа тоже работает */ }
document.documentElement.lang = lang;

/* Переводимая фраза: помнит ключ и подстановки, поэтому её можно перевести заново */
class Phrase {
  constructor(key, args) { this.key = key; this.args = args; }
  toString() {
    const d = Object.hasOwn(DICT, this.key) && DICT[this.key], s = d && lang !== 'ru' ? d[lang === 'de' ? 0 : 1] : this.key;
    return s.replace(/\{(\d)\}/g, (_, i) => String(phrase(this.args[i])));
  }
}
const L = (key, ...args) => new Phrase(key, args);
const phrase = x => typeof x === 'string' && Object.hasOwn(DICT, x) ? L(x) : x;
const T = (x, ...args) => String(args.length ? L(x, ...args) : phrase(x));

/* Текст и атрибуты, созданные этими функциями, меняются вместе с языком */
function textNode(x) { x = phrase(x); const n = document.createTextNode(String(x)); if (x instanceof Phrase) n.phrase = x; return n; }
function putText(el, x) { el.replaceChildren(textNode(x)); }
function putAttr(el, name, x) { x = phrase(x); el.setAttribute(name, String(x)); if (x instanceof Phrase) (el.phrases ||= {})[name] = x; else if (el.phrases) delete el.phrases[name]; }

function setLang(id) {
  lang = id; document.documentElement.lang = id;
  try { localStorage.setItem('lang', id); } catch (e) { console.warn(e); }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (w.nextNode()) {
    const n = w.currentNode;
    if (n.phrase) n.data = String(n.phrase);
    if (n.phrases) for (const [k, p] of Object.entries(n.phrases)) n.setAttribute(k, String(p));
  }
}
