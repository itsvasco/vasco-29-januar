/* K5 Version 4, Runde B (Basis k5v2). Drei Sprachen (Texte in texte.js: Schweizerdeutsch, English, Português), 8 Bildschirme, Minispiel «Ballon-Platze».
   Reihenfolge (Vasco 2026-11-18): Start, Käsekick, Wo und wann, Bisch debi (Kicker), Teilnahme (eigener Name und Begleiter),
   Spiel (Überspringe statt Witer), Rangliste, Schluss (hier wird die Zusage gesendet). Die Namensseite entfällt.
   Runde C (A-291.7, Vasco 2026-11-19): viel weniger Text; Teilnahme mit einem Namensfeld; Spiel 20 s; Schluss mit Liste und Nachfrage.
   Gespeichert wird nur über daten.js: Datenbank, nur mit ?daten=lokal localStorage. Werte aus der Datenbank
   erscheinen nur über textContent. Bewegung: WAAPI und CSS auf transform und opacity. prefers-reduced-motion: kein Konfetti,
   keine fliegenden Teile, das Spiel bleibt spielbar. */
(async function () {
  'use strict';
  window.TEXTE.anwenden(); /* Sprache sofort, auch wenn die Datenbank noch lädt */
  await window.KKBereit;
  const KK = window.KK;
  const T = window.TEXTE, t = T.t;

  /* ---------- Einstellungen (Vascos Entscheide 2026-11-17) ---------- */
  /* Schluss: nur die Zahl der Personen (personenZaehlen), keine Namen (Vasco 2026-11-17). */
  /* Rangliste: einzelne Runden, beste zuerst, derselbe Name höchstens 3 Mal (Vasco 2026-11-18; lokal in daten.js, hier zusätzlich). */
  const RANGLISTE_STELLEN = 10;
  const JE_NAME = KK.GRENZEN.JE_NAME || 3;

  const TERMIN = {
    get titel() { return t('ics.titel'); },
    beginn: '20270129T193000',
    ende: '20270130T000000',
    ort: 'TFCZ Clublokal, Landenbergstrasse 10, 8037 Zürich',
    get text() { return t('ics.text'); }
  };
  const ANZAHL_VERSUCHE = 5;
  /* Reihenfolge (Vasco 2026-11-21): Die Käsekick-Seite (s2) kommt nach der Zusage im Tischfussball (s4). Auf dem Nein-Weg (Seite «absage») wird sie nie gezeigt. */
  const BILD = { start: 0, wo: 1, zusage: 2, kaese: 3, teil: 4, spiel: 5, rang: 6, schluss: 7 };
  const ANZAHL_BILDER = 8;
  const NAME_MAX = KK.GRENZEN.NAME;
  const spruchNein = (i) => t('nein.s' + (i + 1));
  /* Spiel: Farbe bestimmt die Punkte. Der Töggeliball zieht 5 Punkt ab und sprengt alle Ballone im Umkreis. */
  const UMKREIS = 30; /* px, gemessen vom Rand des Töggelibals bis zum Rand des Nachbarn */
  const SPIEL = {
    DAUER: 20,
    MAX_RUNDE: KK.GRENZEN.MAX_RUNDE,
    ARTEN: [
      { typ: 'p1', wert: 1, farbe: 1, gewicht: 24, tempo: 1 },
      { typ: 'p2', wert: 2, farbe: 2, gewicht: 20, tempo: 1.1 },
      { typ: 'p3', wert: 3, farbe: 3, gewicht: 14, tempo: 1.2 },
      { typ: 'p5', wert: 5, farbe: 4, gewicht: 8, tempo: 1.35 },
      { typ: 'p8', wert: 8, farbe: 5, gewicht: 4, tempo: 1.5 },
      { typ: 'minus1', wert: -1, farbe: 0, minus: true, blast: false, gewicht: 12, tempo: 1.25 },
      { typ: 'minus', wert: -5, farbe: 0, minus: true, blast: true, gewicht: 10, tempo: 1.15 },
      { typ: 'vasco', wert: 25, farbe: 0, gewicht: 0, tempo: 1.3 }
    ],
    VASCO_ZEITEN: [3, 13], /* genau ein Vasco-Ballon alle 10 s, höchstens 2 je Runde (20 s; bei 30 s waren es 3) */
    STUFE_SEKUNDEN: 4, STUFE_MAX: 4, TEMPO_JE_STUFE: 0.375, /* Runde A-291.7: 20 s statt 30 s, die Stufen rücken zusammen, das Endtempo bleibt 2,5-fach */
    INTRO_MS: 3200,
    SPAWN_MIN: 300, SPAWN_MAX: 520, GLEICHZEITIG: 16
  };
  const MAX_BEGLEITUNG = KK.GRENZEN.BEGLEITUNG; /* die Datenbank nimmt höchstens 10 Begleiter je Zusage */

  /* vorname: der Name der Teilnahme (ein Feld), gilt auch für Spiel, Rangliste und Zusage. Der Nachname entfällt in der Oberfläche; die Datenbank speichert weiter `name`. */
  /* Die Datenbank meldet Hochdeutsch; die Seite zeigt es in der gewählten Sprache. */
  const FEHLER = {
    'Das ging zu schnell. Bitte kurz warten und nochmals versuchen.': 'fe.schnell',
    'Für diesen Namen sind schon genug Runden gespeichert.': 'fe.runden',
    'Die Eingabe ist ungültig (Name, Handy oder Begleitung prüfen).': 'fe.eingabe',
    'Die Eingabe ist ungültig (Name oder Begleitung prüfen).': 'fe.eingabe',
    'Diese Zusage wurde zu oft geändert.': 'fe.zuoft',
    'Gerätekennung fehlt oder ist ungültig.': 'fe.geraet',
    'Keine Verbindung. Bitte Internet prüfen und nochmals versuchen.': 'fe.verbindung'
  };
  const mundart = (m) => FEHLER[m] ? t(FEHLER[m]) : (/^Das Speichern hat nicht geklappt/.test(m) ? t('fe.speichern') : m);
  /* gesendet: die Zusage, die dieses Gerät abgeschickt hat ({vorname, begleitung, id}). zugesagt heisst: der aktuelle Stand der Teilnahme ist genau diese Zusage.
     Wer nach dem Abschicken zurückgeht und etwas ändert, hat zugesagt = false, und «Zuesag abschicke» ersetzt dieselbe Zusage (Vasco 2026-11-20). */
  const stand = { vorname: '', gespielt: false, letzte: null, zugesagt: false, gesendet: null, direkt: false, personen: 1, begleitung: [] };

  const $ = (id) => document.getElementById(id);
  const wahl = (e) => Math.floor(Math.random() * e);
  const zwischen = (a, b) => a + Math.random() * (b - a);
  const klemme = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduziert = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const warte = (ms) => new Promise((r) => setTimeout(r, reduziert() ? 0 : ms));
  const bilder = ['s1', 's3', 's4', 's2', 's5', 's6', 's7', 's8'].map($);
  const balken = Array.from(document.querySelectorAll('.story__balken progress'));
  const story = $('story');
  const schluessel = (n) => String(n || '').trim().toLocaleLowerCase('de-CH');
  let idx = 0, ja = false;
  let zumSchluss = false; /* «Person hinzuefüege» vom Schluss: Witer führt nach dem Eintragen direkt zurück zum Schluss, ohne Spiel */

  /* ---------------- Konfetti (canvas-confetti 1.9.4, lokal) ---------------- */
  const farbe = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const bunt = () => ['--k5-ballon-1', '--k5-ballon-2', '--k5-ballon-3', '--k5-ballon-4', '--k5-ballon-5', '--k5-gold', '--ton-1'].map(farbe).filter(Boolean);
  let erzeuger = null, letzteKleine = 0;
  function konfetti() {
    return (erzeuger = erzeuger || import('./vendor/canvas-confetti-1.9.4.module.mjs').then((m) => m.create($('konfetti'), { resize: true, useWorker: false })).catch(() => null));
  }
  function ursprung(q) {
    const r = story.getBoundingClientRect();
    let x = r.left + r.width / 2, y = r.top + r.height * 0.55;
    if (q instanceof Element) { const b = q.getBoundingClientRect(); x = b.left + b.width / 2; y = b.top + b.height / 2; }
    else if (q && typeof q.x === 'number') { x = q.x; y = q.y; }
    return { x: klemme((x - r.left) / r.width, 0, 1), y: klemme((y - r.top) / r.height, 0, 1) };
  }
  function feiern(stufe, quelle, anteil) {
    const a = anteil || 1;
    if (reduziert()) return;
    const jetzt = performance.now();
    if (stufe === 'klein') { if (jetzt - letzteKleine < 500) return; letzteKleine = jetzt; }
    const o = ursprung(quelle), farben = bunt();
    konfetti().then((c) => {
      if (!c) return;
      if (stufe === 'gross') {
        /* ticks: Lebensdauer in Bildern (60 je Sekunde); das letzte Stück startet nach 0.5 s, alles ist nach 2.5 s weg (A-291.11) */
        c({ particleCount: Math.round(90 * a), spread: 100, startVelocity: 55, ticks: 90, origin: { x: o.x, y: o.y }, colors: farben, scalar: 1.1, disableForReducedMotion: true });
        setTimeout(() => c({ particleCount: Math.round(60 * a), angle: 60, spread: 70, startVelocity: 60, ticks: 90, origin: { x: 0, y: 0.75 }, colors: farben, disableForReducedMotion: true }), 180);
        setTimeout(() => c({ particleCount: Math.round(60 * a), angle: 120, spread: 70, startVelocity: 60, ticks: 90, origin: { x: 1, y: 0.75 }, colors: farben, disableForReducedMotion: true }), 320);
        setTimeout(() => c({ particleCount: Math.round(70 * a), spread: 160, startVelocity: 25, gravity: 0.6, ticks: 100, origin: { x: 0.5, y: 0.1 }, colors: farben, disableForReducedMotion: true }), 500);
      } else if (stufe === 'platz') {
        c({ particleCount: 26, spread: 80, startVelocity: 26, ticks: 70, origin: { x: o.x, y: o.y }, colors: farben, scalar: .8, disableForReducedMotion: true });
      } else if (stufe === 'spiel') {
        c({ particleCount: 12, spread: 70, startVelocity: 22, ticks: 60, origin: { x: o.x, y: o.y }, colors: farben, scalar: .7, disableForReducedMotion: true });
      } else if (stufe === 'boom') {
        const dunkel = [farbe('--k5-figur-nein') || '#d63b3b', '#1c2832', '#ffffff', farbe('--k5-gold') || '#f2b400'];
        c({ particleCount: 46, spread: 360, startVelocity: 34, gravity: 1.1, ticks: 70, origin: { x: o.x, y: o.y }, colors: dunkel, scalar: .9, shapes: ['square'], disableForReducedMotion: true });
      } else {
        c({ particleCount: 16, spread: 65, startVelocity: 24, ticks: 90, origin: { x: o.x, y: o.y }, colors: farben, disableForReducedMotion: true });
      }
    });
  }

  /* ---------------- Ballone (Dekor über der Story) ---------------- */
  let geplatzt = 0, imFlug = 0;
  const KOERPER = '<path class="ballon__schnur" d="M20 44c-4 4 4 6 0 12"/><path class="ballon__knoten" d="M17 44h6l-3-4z"/><ellipse class="ballon__koerper" cx="20" cy="20" rx="17" ry="20"/><ellipse class="ballon__glanz" cx="13" cy="12" rx="4" ry="7" transform="rotate(25 13 12)"/>';
  function ballonSVG(art) {
    if (art && art.minus) {
      return '<svg viewBox="0 0 40 56" aria-hidden="true"><path class="ballon__schnur" d="M20 42c-4 4 4 6 0 14"/><circle class="ballon__koerper" cx="20" cy="22" r="19"/><path class="b-fleck" d="M20 8l8 6-3 9h-10l-3-9z" opacity=".25"/><path class="b-naht" d="M20 8V3M28 14l5-3M25 23l4 5M15 23l-4 5M12 14l-5-3" opacity=".6"/><text class="ballon__wert" x="20" y="27" text-anchor="middle">' + (art.blast ? '−5' : '−1') + '</text></svg>';
    }
    if (art && art.typ === 'vasco') {
      return '<svg viewBox="0 0 40 56" aria-hidden="true"><path class="ballon__schnur" d="M20 42c-4 4 4 6 0 14"/><circle class="ballon__koerper" cx="20" cy="21" r="19.5"/><image href="fotos/vasco-kopf-tor.webp" x="3.5" y="4.5" width="33" height="33"/><rect class="ballon__bonus" x="8" y="33" width="24" height="11" rx="5.5"/><text class="ballon__bonus-text" x="20" y="41.4" text-anchor="middle">+25</text></svg>';
    }
    const wert = art ? String(art.wert) : '';
    return '<svg viewBox="0 0 40 56" aria-hidden="true">' + KOERPER + (wert ? '<text class="ballon__wert" x="20" y="25" text-anchor="middle">' + wert + '</text>' : '') + '</svg>';
  }
  /* Dekor-Ballon über der Story. opts: {dauer, hoehe, auto} für den Knall beim Laden (platzt von selbst). */
  function ballon(opts) {
    opts = opts || {};
    if (reduziert() || imFlug >= 22 || (idx === BILD.spiel && !opts.auto)) return;
    const ebene = $(opts.auto ? 'ballone' : 'ballone-hinten'), h = ebene.clientHeight || 600;
    const b = document.createElement('div');
    const w = Math.round(zwischen(44, 66));
    b.className = 'ballon';
    b.style.setProperty('--x', Math.round(zwischen(2, 84)) + '%');
    b.style.setProperty('--w', w + 'px');
    b.style.setProperty('--dauer', (opts.dauer || zwischen(5.5, 8.5)).toFixed(1) + 's');
    b.style.setProperty('--hoehe', Math.round(opts.hoehe ? opts.hoehe * h : h + w * 3) + 'px');
    b.style.setProperty('--drift', Math.round(zwischen(-40, 40)) + 'px');
    b.style.setProperty('--b', 'var(--k5-ballon-' + (1 + wahl(5)) + ')');
    b.innerHTML = ballonSVG(null);
    imFlug += 1;
    const weg = () => { if (b.isConnected) { b.remove(); imFlug -= 1; } };
    const platze = (zaehlen) => {
      if (b.classList.contains('platzt')) return;
      b.classList.add('platzt');
      const r = b.getBoundingClientRect();
      feiern('platz', { x: r.left + r.width / 2, y: r.top + r.height / 3 });
      if (zaehlen) {
        geplatzt += 1;
        const z = $('ballone-zaehler'); z.hidden = false; $('ballone-zahl').textContent = String(geplatzt);
        z.classList.remove('hebt'); void z.offsetWidth; z.classList.add('hebt');
      }
      setTimeout(weg, 170);
    };
    b.addEventListener('animationend', (e) => { if (e.animationName === 'steigt') { if (opts.auto) platze(false); else weg(); } });
    b.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (b.classList.contains('platzt')) { e.preventDefault(); return; }
      const unter = document.elementsFromPoint(e.clientX, e.clientY).find((x) => !x.closest('.ballon') && x.closest('button, a[href], input, label, summary, select, textarea'));
      platze(true);
      if (unter) { const ziel = unter.closest('button, a[href], input, label, summary, select, textarea'); e.preventDefault(); ziel.click(); if (/^(INPUT|TEXTAREA|SELECT)$/.test(ziel.tagName)) ziel.focus(); }
      else e.preventDefault();
    });
    b.addEventListener('click', (e) => e.stopPropagation());
    ebene.appendChild(b);
    return b;
  }
  /* Freudenballone (A-291.11): liegen über dem Inhalt, steigen kurz (0.8 bis 1.2 s) und platzen von selbst mit Konfetti.
     Ein Tipp auf einen Ballon lässt ihn platzen und löst den Knopf, das Feld oder den Link darunter aus (ballon(), pointerdown),
     so verdeckt nie einer etwas. Alle sind samt Konfetti nach höchstens 2.4 s weg. Im Spiel und bei reduzierter Bewegung gibt es keine. */
  function ballone(n) {
    if (reduziert()) return;
    for (let i = 0; i < n; i++) {
      setTimeout(() => { if (idx !== BILD.spiel) ballon({ auto: true, dauer: zwischen(0.8, 1.2), hoehe: zwischen(0.35, 0.8) }); }, i * 60);
    }
  }
  window.__ballone = () => ({ imFlug, geplatzt });

  /* Knall beim Laden (A-291.11): Konfetti und Ballone über dem Billett, alles nach 2.5 s weg; das Foto bleibt stehen, Witer ist sofort bedienbar. */
  function startKnall() {
    if (reduziert()) return;
    feiern('gross', null, 0.5);
    ballone(8);
  }

  /* ---------------- Zählen ---------------- */
  function zaehle(el, bis, ms, von) {
    const v0 = von == null ? 0 : von;
    if (reduziert() || bis === v0) { el.textContent = String(bis); return; }
    const t0 = performance.now();
    const schritt = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      el.textContent = String(Math.round(v0 + (bis - v0) * p));
      if (p < 1) requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }
  const neuStarten = (el, k) => { el.classList.remove(k); void el.offsetWidth; el.classList.add(k); };

  /* ---------------- Namen ---------------- */
  /* Der Name ist Pflicht, höchstens 40 Zeichen. Gibt den Fehlertext oder '' zurück. */
  function pruefeName(v) {
    v = v.trim();
    if (!v) return t('name.fehlt');
    if (v.length > NAME_MAX) return t('name.lang', { max: NAME_MAX });
    return '';
  }

  /* ---------------- Bildschirme ---------------- */
  const nameGueltig = () => pruefeName($('vorname').value) === '';
  function weiterErlaubt() {
    if (idx >= ANZAHL_BILDER - 1) return false;
    if (idx === BILD.zusage) return ja;
    if (idx === BILD.teil) return nameGueltig() && !begleiterFehler();
    if (idx === BILD.spiel) return false; /* auf dem Spiel gilt nur Überspringe */
    return true;
  }
  /* Fuss: links Zrugg, rechts die eine Hauptaktion des Bildschirms, immer an derselben Stelle. Auf dem Spiel steht an
     der Stelle von Witer der Knopf Überspringe. */
  function fuss() {
    const absage = !$('absage').hidden, letzte = idx === BILD.schluss, spiel = idx === BILD.spiel;
    $('weiter').hidden = absage || letzte || spiel;
    $('ueberspringen').hidden = absage || !spiel;
    $('senden').hidden = absage || !letzte || stand.zugesagt;
    $('nomal-spiele').hidden = absage || !letzte || !stand.zugesagt;
    $('umentscheiden').hidden = !absage;
    $('zurueck').hidden = absage;
  }
  function aktualisiereWeiter() {
    const b = $('weiter'); b.disabled = !weiterErlaubt();
    story.classList.toggle('ja-gewaehlt', ja);
    b.classList.toggle('ruft', !b.disabled && idx === BILD.zusage && ja);
  }
  function zeige(i, fokus) {
    if (i !== BILD.teil && i !== BILD.schluss) zumSchluss = false;
    if (idx === BILD.spiel && i !== BILD.spiel) spielAbbrechen();
    idx = Math.max(0, Math.min(ANZAHL_BILDER - 1, i));
    bilder.forEach((b, k) => { b.hidden = k !== idx; });
    $('absage').hidden = true;
    balken.forEach((p, k) => { p.value = k <= idx ? 1 : 0; });
    $('zurueck').disabled = idx === 0;
    story.classList.toggle('letztes', idx === ANZAHL_BILDER - 1);
    bilder[idx].scrollTop = 0;
    if (idx === BILD.teil) {
      if (!$('vorname').value) { $('vorname').value = stand.gesendet ? stand.gesendet.vorname : KK.merkName.lesen().vorname; }
      /* Frisch geladen mit gespeicherter Zusage: die Felder zeigen die Begleiter der Zusage (einmal, danach gilt, was die Person eingetragen hat). */
      if (stand.gesendet && !felder.length && stand.gesendet.begleitung.length && !stand.felderGefuellt) fuelleBegleitung(stand.gesendet.begleitung);
      stand.felderGefuellt = true;
      aktualisiereBegleitung(false); sperreTeilnahme();
    }
    if (idx === BILD.kaese && window.__marquee) window.__marquee.neu();
    if (idx === BILD.zusage) setzeBall();
    if (idx === BILD.wo) { bilder[BILD.wo].classList.remove('laeuft'); void bilder[BILD.wo].offsetWidth; bilder[BILD.wo].classList.add('laeuft'); }
    if (idx === BILD.spiel) { document.querySelectorAll('#ballone .ballon, #ballone-hinten .ballon').forEach((b) => { b.remove(); imFlug = Math.max(0, imFlug - 1); }); zeigeSpielStart(); }
    if (idx === BILD.rang) zeigeRangBild();
    if (idx === BILD.schluss) zeigeSchluss();
    aktualisiereWeiter();
    fuss();
    reserviere();
    if (fokus !== false) {
      const kopf = bilder[idx].querySelector('h1, h2');
      if (kopf) { kopf.tabIndex = -1; kopf.focus({ preventScroll: true }); }
    }
  }
  let letzterZeiger = null;
  document.addEventListener('pointerdown', (e) => { letzterZeiger = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  async function weiter() {
    if (!weiterErlaubt()) return;
    const von = idx;
    if (von === BILD.teil) { await nameUebernehmen(); }
    zeige(von === BILD.teil && (zumSchluss || stand.direkt) ? BILD.schluss : idx + 1); /* nach dem Abschicken in dieser Sitzung führt Witer von der Teilnahme direkt zum Schluss, das Spiel ist schon gespielt */
    if (von === BILD.start || von === BILD.kaese || von === BILD.wo || von === BILD.teil) {
      feiern('klein', letzterZeiger && performance.now() - letzterZeiger.t < 1500 ? letzterZeiger : $('weiter'));
      ballone(3);
    }
  }
  function zurueck() {
    if (idx === BILD.teil && nameGueltig()) nameUebernehmen();
    if (idx <= 0) return;
    /* Wer schon zugesagt hat (Ändern), geht von der Rangliste zurück direkt zur Teilnahme: das Spiel startet nirgends von selbst. */
    const nachTeil = !!stand.gesendet && idx === BILD.rang;
    zeige(nachTeil ? BILD.teil : idx - 1);
  }
  $('ueberspringen').addEventListener('click', () => { if (idx === BILD.spiel) zeige(BILD.rang); });
  $('weiter').addEventListener('click', weiter);
  $('zurueck').addEventListener('click', zurueck);
  /* Wischen (Vasco 2026-11-21): links vor, rechts zurück, über dieselben Wege wie die Knöpfe (weiter(), zurueck()). Es gilt nur, wo der Knopf sichtbar und frei ist.
     Kein Wischen im Tischfussball, im Punktespiel, im Bilderkarussell, in Feldern, im offenen Lichtkasten und auf der Absage. Touch-Ereignisse statt Zeiger-Ereignisse:
     Chrome bricht Zeiger-Ereignisse ab, sobald es ein Rollen beginnt. Waagrecht gilt ab 60 px und mehr als doppelt so weit wie senkrecht; wer dabei rollte, wischt nicht. */
  (function wischen() {
    const bahn = $('bahn'); let w = null;
    const frei = (k) => { const b = $(k); return !b.hidden && !b.disabled; };
    bahn.addEventListener('touchstart', (e) => {
      const ziel = e.target.closest ? e.target : e.target.parentElement;
      if (e.touches.length !== 1 || (ziel && ziel.closest('input, textarea, select, summary, .feld, .felder, .feld__leeren, .bilderfolge, #spielfeld, #tisch, .spiel__feld'))) { w = null; return; }
      const t0 = e.touches[0]; w = { x: t0.clientX, y: t0.clientY, st: bilder[idx].scrollTop, idx };
    }, { passive: true });
    bahn.addEventListener('touchcancel', () => { w = null; }, { passive: true });
    bahn.addEventListener('touchend', (e) => {
      const s = w; w = null;
      if (!s || e.changedTouches.length !== 1 || s.idx !== idx) return;
      if (idx === BILD.zusage || idx === BILD.spiel || !$('absage').hidden || document.querySelector('dialog[open]')) return;
      const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
      if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy) || bilder[idx].scrollTop !== s.st) return;
      if (dx < 0 && frei('weiter')) weiter();
      else if (dx > 0 && frei('zurueck')) zurueck();
    }, { passive: true });
  })();
  document.addEventListener('keydown', (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.target.closest && ev.target.closest('input, select, textarea, summary, #spielfeld, .bilderfolge__bahn, dialog[open]')) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); weiter(); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); zurueck(); }
  });

  const von = new URLSearchParams(location.search).get('von');
  const vonName = von && von.trim() ? von.trim().slice(0, 40) : '';
  if (vonName) $('von').hidden = false;

  /* ---------------- Bild 5: Teilnahme, erster Teil: Name ---------------- */
  const gleicheListe = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const istGesendet = () => !!stand.gesendet && stand.gesendet.vorname === stand.vorname && gleicheListe(stand.gesendet.begleitung, stand.begleitung);
  /* Beim Start: Hat dieses Gerät schon zugesagt (gespeicherte Id), gilt diese Zusage. Name und Begleiter erscheinen in der Teilnahme (zeige). */
  function ladeEigene() {
    const z = KK.zugesagt.eigene();
    if (!z) return;
    stand.gesendet = { vorname: z.vorname, begleitung: z.begleitung.slice(), id: z.id };
    stand.vorname = z.vorname; stand.personen = z.personen; stand.begleitung = z.begleitung.slice();
    stand.zugesagt = true; stand.direkt = true; /* Ändern: Witer von der Teilnahme geht direkt zum Schluss, ohne Spiel */
  }
  ladeEigene();
  async function nameUebernehmen() {
    const v = $('vorname').value.trim();
    stand.vorname = v; KK.merkName.setzen(v, '');
    /* Die Zusage gehört zum Gerät und wird an ihrer gespeicherten Id erkannt (beim Start geladen, ladeEigene), nie am Vornamen:
       ein geänderter Name, auch der eigene, ersetzt dieselbe Zusage. */
    aktualisiereBegleitung(false);
    stand.zugesagt = istGesendet();
  }
  function nameEingabe() {
    const f = pruefeName($('vorname').value);
    const leerVorname = !$('vorname').value.trim();
    /* «Name fehlt» zeigt die Seite erst nach dem Absenden, die Längenregel sofort. */
    $('name-fehler').textContent = f && !leerVorname ? f : '';
    $('vorname').toggleAttribute('aria-invalid', !!f && !leerVorname);
    if (idx === BILD.teil) aktualisiereWeiter();
  }
  $('vorname').value = KK.merkName.lesen().vorname;
  $('vorname').addEventListener('input', nameEingabe);
  $('nameform').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = pruefeName($('vorname').value);
    if (f) { $('name-fehler').textContent = f; $('vorname').setAttribute('aria-invalid', 'true'); $('vorname').focus(); return; }
    weiter();
  });

  /* ---------------- Bild 4: Kickertisch (Draufsicht, Torwart gegen Torwart; viewBox 300 x 360) ---------------- */
  const ball = $('ball'), wart = $('wart'), wartJa = $('wart-ja'), tisch = $('tisch');
  const MITTE = [150, 180];
  /* Nei oben, Ja unten (Vasco 2026-11-20): das Nei-Tor liegt oben, das Ja-Tor unten */
  const WART_NEIN = [150, 42], WART_JA = [150, 318];
  const pos = { ball: MITTE.slice(), wart: WART_NEIN.slice(), wartJa: WART_JA.slice() };
  let versuche = 0, gehalten = 0, aufgegeben = false, besetzt = false;
  window.__neinVersuche = () => versuche;

  /* Die Figuren (Torwart mit Vascos Gesicht, Trikot mit der 35) stehen fest im HTML. */

  function setze(el, p) { el.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)'; }
  function bewege(el, schluessel, nach, ms, ease) {
    const von = pos[schluessel].slice();
    pos[schluessel] = nach.slice();
    setze(el, nach);
    if (reduziert() || !ms) return Promise.resolve();
    const a = el.animate([{ transform: 'translate(' + von[0] + 'px,' + von[1] + 'px)' }, { transform: 'translate(' + nach[0] + 'px,' + nach[1] + 'px)' }], { duration: ms, easing: ease || 'ease-out' });
    return a.finished.catch(() => {});
  }
  function dreh(grad, ms) { if (!reduziert()) $('ball-dreh').animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + grad + 'deg)' }], { duration: ms, easing: 'linear' }); }
  function setzeBall() { pos.ball = MITTE.slice(); setze(ball, MITTE); pos.wartJa = WART_JA.slice(); setze(wartJa, pos.wartJa); }
  setze(ball, MITTE); setze(wart, pos.wart); setze(wartJa, pos.wartJa);

  function spruch(text) {
    const s = $('spruch');
    s.textContent = text;
    s.classList.remove('zeigt'); void s.offsetWidth; s.classList.add('zeigt');
  }
  function zeile() { /* Die Seite nennt keine Zahl der Versuche (Vasco 2026-11-17). */ }

  async function schiesse(ziel) {
    if (besetzt) return;
    if (ziel === 'nein' && aufgegeben) { zeigeAbsage(); return; }
    besetzt = true;
    if (ziel === 'ja') {
      if (pos.ball[0] !== MITTE[0] || pos.ball[1] !== MITTE[1]) { await bewege(ball, 'ball', MITTE, 250, 'ease-in-out'); }
      if (pos.wartJa[0] !== 150) { await bewege(wartJa, 'wartJa', WART_JA, 200, 'ease-in-out'); }
      const tx = zwischen(138, 162);
      dreh(540, 420);
      /* Der Torwart geht zur Seite, der Ball geht ins Tor (unten). */
      bewege(wartJa, 'wartJa', [52, WART_JA[1]], 300, 'cubic-bezier(.3,.8,.4,1)');
      await bewege(ball, 'ball', [tx, 346], 420, 'cubic-bezier(.25,.6,.4,1)');
      if (!reduziert()) $('tor-ja').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.7)' }, { transform: 'scaleY(1)' }], { duration: 420 }).finished.catch(() => {});
      ja = true;
      spruch(t('zusage.tor'));
      aktualisiereWeiter();
      feiern('gross', tisch); ballone(6);
      besetzt = false;
    } else {
      const tx = zwischen(112, 188);
      versuche += 1; zeile();
      const wx = klemme(tx + zwischen(-8, 8), 70, 230);
      dreh(420, 340);
      bewege(wart, 'wart', [wx, WART_NEIN[1]], 300, 'cubic-bezier(.2,.9,.3,1)');
      await bewege(ball, 'ball', [tx, 72], 340, 'cubic-bezier(.4,.1,.7,.6)');
      gehalten += 1; zeile();
      spruch(spruchNein(Math.min(versuche, ANZAHL_VERSUCHE) - 1));
      if (!reduziert()) wart.animate([{ transform: 'translate(' + wx + 'px,' + WART_NEIN[1] + 'px) scale(1)' }, { transform: 'translate(' + wx + 'px,' + (WART_NEIN[1] + 6) + 'px) scale(1.15)' }, { transform: 'translate(' + wx + 'px,' + WART_NEIN[1] + 'px) scale(1)' }], { duration: 320 });
      dreh(-360, 520);
      await bewege(ball, 'ball', [klemme(tx + zwischen(-80, 80), 40, 260), zwischen(120, 155)], 520, 'cubic-bezier(.1,.7,.3,1)');
      await bewege(ball, 'ball', MITTE, 300, 'ease-in-out');
      await warte(150);
      if (versuche >= ANZAHL_VERSUCHE) gibAuf();
      besetzt = false;
    }
  }
  function gibAuf() {
    aufgegeben = true;
    story.classList.add('wart-sinkt');
    $('nein-text').textContent = t('zusage.nein2');
  }
  async function zeigeAbsage() {
    /* Wer nach einer Zusage Nei wählt, zieht die Zusage zurück (lokal wie live über KK.zusageZurueckziehen({geraet, name})), die Tafel zählt sie nicht mehr.
       Klappt es nicht (zum Beispiel zu schnell), bleibt die Zusage bestehen und die Absage-Seite sagt es freundlich. */
    let fehler = '';
    if (stand.gesendet) {
      try {
        await KK.zusageZurueckziehen({ geraet: KK.geraet(), name: stand.gesendet.vorname });
        KK.zugesagt.entfernen(stand.gesendet.vorname);
        stand.gesendet = null; stand.zugesagt = false; stand.direkt = false; zumSchluss = false;
      } catch (e) { fehler = t('absage.fehler', { fehler: mundart(e.message) }); }
    }
    $('absage-fehler').textContent = fehler; $('absage-fehler').hidden = !fehler;
    $('s4').hidden = true; $('absage').hidden = false; $('absage').scrollTop = 0;
    $('weiter').disabled = true; fuss(); reserviere();
    const h = $('ta'); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  $('ja').addEventListener('click', () => schiesse('ja'));
  $('nein').addEventListener('click', () => schiesse('nein'));
  $('umentscheiden').addEventListener('click', () => { zeige(BILD.zusage); spruch(t('zusage.offen')); });

  /* ---------------- Bild 5: Teilnahme, zweiter Teil: Wen nimmsch mit ---------------- */
  /* Namen der Begleiter: Felder mit «+ no öpper». Die Anzahl ergibt sich aus den ausgefüllten Vornamen. Gesendet wird erst auf dem Schlussbild. */
  const felder = [];
  const MAX = MAX_BEGLEITUNG;
  let feldNr = 0;
  const begleiterFehler = () => felder.some((f) => /[|]/.test(f.input.value)) ? t('beg.pipe') : '';
  function aktualisiereBegleitung() {
    stand.begleitung = felder.map((f) => f.input.value.trim()).filter(Boolean);
    stand.personen = 1 + stand.begleitung.length;
    $('begleiter-fehler').textContent = begleiterFehler();
    sperreTeilnahme();
    if (idx === BILD.teil) aktualisiereWeiter();
  }
  /* Nach dem Abschicken bleibt die Teilnahme offen: Name ändern und Personen hinzufügen geht, «Zuesag abschicke» ersetzt dieselbe Zusage. */
  function sperreTeilnahme() {
    const zu = false; /* Ändern nach dem Abschicken gilt lokal und live (Vertrag A-291.8); die Sperre fällt weg */
    $('vorname').disabled = zu;
    felder.forEach((f) => { f.input.disabled = zu; f.zeile.querySelector('button').disabled = zu; });
    $('mehr').disabled = zu || felder.length >= MAX;
    $('teil-gesendet').hidden = !stand.gesendet;
    $('teil-gesendet').setAttribute('data-t', zu ? 'teil.gesperrt' : 'teil.gesendet');
    $('teil-gesendet').textContent = t(zu ? 'teil.gesperrt' : 'teil.gesendet');
  }
  function feldBauen(wert, fokus) {
    const i = ++feldNr;
    const z = document.createElement('div'); z.className = 'begleiter__zeile';
    z.innerHTML = '<div class="feld feld--breit"><span class="feld__eingabe"><input type="text" maxlength="30" autocomplete="off" placeholder="' + t('beg.vorname@placeholder') + '"><label></label></span></div><button class="btn btn--zwei btn--symbol" type="button" aria-label="' + t('beg.weg1@aria-label') + '"><svg class="symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>';
    const inp = z.querySelector('input'), lab = z.querySelector('label'), weg = z.querySelector('button');
    inp.id = 'beg-' + i; lab.setAttribute('for', inp.id); inp.value = wert || '';
    const rest = () => { const n = felder.findIndex((f) => f.zeile === z); lab.textContent = t('beg.feld', { n: n + 1 }); weg.setAttribute('aria-label', t('beg.weg', { n: n + 1 })); };
    /* Nur beim Tippen auswerten, nie erst beim Verlassen des Felds: Eine Änderung der Seite beim Blur verschob in WebKit die Seite mitten
       im Tipp auf «+ no öpper», der Tipp ging verloren. */
    inp.addEventListener('input', () => aktualisiereBegleitung());
    weg.addEventListener('click', () => { const n = felder.findIndex((f) => f.zeile === z); felder.splice(n, 1); z.remove(); felder.forEach((f) => f.rest()); aktualisiereBegleitung(false); $('mehr').focus({ preventScroll: true }); });
    felder.push({ zeile: z, input: inp, rest });
    $('begleiter').appendChild(z); felder.forEach((f) => f.rest());
    if (!reduziert()) z.animate([{ opacity: 0, transform: 'translateY(-.5rem) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' });
    if (fokus) inp.focus({ preventScroll: false });
    return inp;
  }
  function fuelleBegleitung(namen) {
    felder.splice(0).forEach((f) => f.zeile.remove());
    (namen || []).forEach((n) => feldBauen(n, false));
    aktualisiereBegleitung(false);
  }
  $('mehr').addEventListener('click', () => { if (felder.length >= MAX) return; feldBauen('', true); aktualisiereBegleitung(false); });
  $('begleitform').addEventListener('submit', (ev) => { ev.preventDefault(); if (weiterErlaubt()) weiter(); });

  /* ---------------- Termin (Kalender steht auf dem Schlussbild) ---------------- */
  function falte(zeile) {
    const teile = []; let rest = zeile; const enc = new TextEncoder();
    while (enc.encode(rest).length > 74) {
      let n = 74; while (enc.encode(rest.slice(0, n)).length > 74) n--;
      teile.push(rest.slice(0, n)); rest = ' ' + rest.slice(n);
    }
    teile.push(rest);
    return teile.join('\r\n');
  }
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  function ics() {
    const jetzt = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const z = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vasco//Geburtstag Kaesekick//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VTIMEZONE', 'TZID:Europe/Zurich',
      'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
      'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT', 'UID:kaesekick-20270129@geburtstag-kaesekick', 'DTSTAMP:' + jetzt,
      'DTSTART;TZID=Europe/Zurich:' + TERMIN.beginn, 'DTEND;TZID=Europe/Zurich:' + TERMIN.ende,
      'SUMMARY:' + esc(TERMIN.titel), 'LOCATION:' + esc(TERMIN.ort), 'DESCRIPTION:' + esc(TERMIN.text),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(t('ics.alarm')), 'TRIGGER:-P1D', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return z.map(falte).join('\r\n') + '\r\n';
  }
  window.__ics = ics;
  $('ics').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([ics()], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'kaesekick-2027-01-29.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
  const googleLink = () => { $('google').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + '&text=' + encodeURIComponent(TERMIN.titel) + '&dates=' + TERMIN.beginn + '/' + TERMIN.ende
    + '&ctz=Europe%2FZurich&location=' + encodeURIComponent(TERMIN.ort) + '&details=' + encodeURIComponent(TERMIN.text); };
  googleLink();

  /* ---------------- Bild 7: Minispiel «Ballon-Platze» ---------------- */
  let lauf = null, abbruchFehler = '';
  const feld = $('spielfeld');
  const gewichtSumme = SPIEL.ARTEN.reduce((s, a) => s + a.gewicht, 0);
  const artVon = (typ) => SPIEL.ARTEN.find((a) => a.typ === typ);
  function artWaehlen(zaehler) {
    if (zaehler < 3) return SPIEL.ARTEN[0];
    const extra = stufe(); /* mehr Töggelibälle, je schneller es wird */
    let r = Math.random() * (gewichtSumme + extra);
    for (const a of SPIEL.ARTEN) { r -= a.gewicht + (a.minus ? extra : 0); if (r < 0) return a; }
    return SPIEL.ARTEN[0];
  }
  /* Legende: Farbe und Punkte, aus derselben Liste wie das Spiel. */
  (function legende() {
    const ul = $('legende');
    SPIEL.ARTEN.forEach((a) => {
      const li = document.createElement('li');
      const p = document.createElement('span'); p.className = 'legende__punkt' + (a.minus ? ' legende__punkt--minus' : '');
      if (a.farbe) p.style.setProperty('--b', 'var(--k5-ballon-' + a.farbe + ')');
      if (a.typ === 'vasco') p.classList.add('legende__punkt--vasco');
      const b = document.createElement('b'); b.textContent = a.wert > 0 ? (a.typ === 'vasco' ? '+' : '') + a.wert : '−' + Math.abs(a.wert);
      li.append(p, b); ul.appendChild(li);
    });
  })();
  { const rt = document.querySelector('[data-t="regeln.text"]'); rt.dataset.sek = String(SPIEL.DAUER); rt.dataset.stufe = String(SPIEL.STUFE_SEKUNDEN); $('hud-balken').max = SPIEL.DAUER; }
  function hudAktualisieren() {
    $('hud-punkte').textContent = String(lauf ? lauf.punkte : 0);
    const rest = lauf ? Math.max(0, Math.ceil(lauf.rest)) : SPIEL.DAUER;
    $('hud-zeit').textContent = String(rest);
    $('hud-balken').value = lauf ? Math.max(0, lauf.rest) : SPIEL.DAUER;
    $('hud-tempo').textContent = String(lauf ? stufe() + 1 : 1);
  }
  /* Alle 4 Sekunden eine Stufe schneller (bei 20 s; früher alle 5 s bei 30 s): Ballone steigen schneller, kommen öfter und werden kleiner. */
  const stufe = () => lauf ? Math.min(SPIEL.STUFE_MAX, Math.floor((SPIEL.DAUER - lauf.rest) / SPIEL.STUFE_SEKUNDEN)) : 0;
  const tempoFaktor = () => 1 + SPIEL.TEMPO_JE_STUFE * stufe();
  function hinweis(text, x, y, minus, gross) {
    const h = document.createElement('div');
    h.className = 'punkt-hinweis' + (minus ? ' punkt-hinweis--minus' : '') + (gross ? ' punkt-hinweis--gross' : '');
    h.textContent = text; h.style.left = x + 'px'; h.style.top = y + 'px';
    feld.appendChild(h);
    if (reduziert()) { setTimeout(() => h.remove(), 700); return; }
    h.animate([{ transform: 'translate(-50%,0) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-.6rem) scale(1.1)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-2.4rem)', opacity: 0 }], { duration: gross ? 950 : 750, easing: 'ease-out' }).finished.then(() => h.remove()).catch(() => h.remove());
  }
  const mitteVon = (el) => { const fr = feld.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - fr.left + r.width / 2, y: r.top - fr.top + r.height * 0.4, r: Math.min(r.width, r.height * 0.7) / 2 }; };

  /* Der Töggeliball: Schockwelle im Umkreis, Feld wackelt, rote Flamme, Nachbarn sind einfach weg (ohne Punkte). */
  function sprengen(b) {
    const m = mitteVon(b);
    let weg = 0;
    feld.querySelectorAll('.ballon:not(.platzt)').forEach((n) => {
      if (n === b) return;
      const c = mitteVon(n);
      const abstand = Math.hypot(c.x - m.x, c.y - m.y) - m.r - c.r; /* Rand zu Rand */
      if (abstand <= UMKREIS) {
        n.classList.add('platzt', 'weggesprengt');
        setTimeout(() => n.remove(), reduziert() ? 120 : 360);
        weg += 1;
      }
    });
    lauf.weggesprengt += weg;
    if (!reduziert()) {
      const ring = document.createElement('div');
      ring.className = 'schock';
      const d = (m.r + UMKREIS) * 2;
      ring.style.cssText = 'left:' + m.x + 'px;top:' + m.y + 'px;width:' + d + 'px;height:' + d + 'px';
      feld.appendChild(ring);
      ring.animate([{ transform: 'translate(-50%,-50%) scale(.15)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: .9, offset: .55 }, { transform: 'translate(-50%,-50%) scale(1.12)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished.then(() => ring.remove()).catch(() => ring.remove());
      feld.animate([{ translate: '0 0' }, { translate: '-7px 4px' }, { translate: '6px -5px' }, { translate: '-5px -3px' }, { translate: '4px 3px' }, { translate: '0 0' }], { duration: 420, easing: 'ease-out' });
      const blitz = document.createElement('div'); blitz.className = 'blitz'; feld.appendChild(blitz);
      blitz.animate([{ opacity: .75 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' }).finished.then(() => blitz.remove()).catch(() => blitz.remove());
    }
    return { m, weg };
  }
  function platzen(b) {
    if (!lauf || b.classList.contains('platzt')) return;
    const art = artVon(b.dataset.typ);
    b.classList.add('platzt');
    const m = mitteVon(b), r = b.getBoundingClientRect();
    const vorher = lauf.punkte;
    lauf.punkte = klemme(lauf.punkte + art.wert, 0, SPIEL.MAX_RUNDE);
    lauf.geplatzt += 1;
    const diff = lauf.punkte - vorher;
    if (art.minus && !art.blast) {
      hinweis('−1', m.x, m.y, true);
    } else if (art.minus) {
      b.classList.add('boom');
      hinweis(diff === 0 ? '0' : '−' + Math.abs(diff), m.x, m.y, true, true);
      sprengen(b);
      feiern('boom', { x: r.left + r.width / 2, y: r.top + r.height / 3 });
    } else if (art.typ === 'vasco') {
      hinweis('+' + diff + ' ' + t('spiel.bonus'), m.x, m.y, false, true);
      feiern('gross', { x: r.left + r.width / 2, y: r.top + r.height / 3 });
    } else {
      hinweis('+' + diff, m.x, m.y, false);
      feiern('spiel', { x: r.left + r.width / 2, y: r.top + r.height / 3 });
    }
    hudAktualisieren();
    setTimeout(() => b.remove(), art.blast ? 420 : 170);
    if (lauf.punkte >= SPIEL.MAX_RUNDE) spielEnde('max');
  }
  function ballonBauen(art) {
    const b = document.createElement('div');
    b.className = 'ballon ballon--' + art.typ + (art.minus ? ' ballon--minus' : ''); b.dataset.typ = art.typ;
    b.style.setProperty('--b', art.farbe ? 'var(--k5-ballon-' + art.farbe + ')' : 'var(--k5-ball)');
    b.innerHTML = ballonSVG(art);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); platzen(b); });
    return b;
  }
  /* Strafballone erscheinen an zufälligen Orten: Spalten werden gemischt und der Reihe nach vergeben, nie zweimal dieselbe hintereinander. */
  let minusBeutel = [], minusLetzte = -1;
  function xFuer(art, br, w) {
    const frei = Math.max(0, br - w);
    if (!art.minus) return Math.round(zwischen(0, frei));
    if (!minusBeutel.length) { minusBeutel = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5); if (minusBeutel[minusBeutel.length - 1] === minusLetzte) minusBeutel.reverse(); }
    const k = minusBeutel.pop(); minusLetzte = k;
    return Math.round(klemme((k + Math.random()) / 5 * frei, 0, frei));
  }
  function spielBallon(vorgabe) {
    if (!lauf || (!vorgabe && feld.querySelectorAll('.ballon:not(.platzt)').length >= SPIEL.GLEICHZEITIG)) return;
    const art = vorgabe || artWaehlen(lauf.gespawnt); lauf.gespawnt += 1;
    const h = feld.clientHeight || 300, br = feld.clientWidth || 300;
    const w = Math.round(zwischen(52, 70) * Math.max(0.58, 1 - 0.07 * stufe()) * (art.typ === 'vasco' ? 1.1 : 1));
    const b = ballonBauen(art);
    b.style.setProperty('--w', w + 'px');
    b.style.left = xFuer(art, br, w) + 'px';
    if (reduziert()) {
      b.style.setProperty('--y', Math.round(zwischen(0, Math.max(0, h - w * 1.6))) + 'px');
      setTimeout(() => b.remove(), art.typ === 'p1' ? 1800 : 1300);
    } else {
      b.style.setProperty('--dauer', (zwischen(4.2, 5.6) / art.tempo / tempoFaktor()).toFixed(2) + 's');
      b.style.setProperty('--hoehe', Math.round(h + w * 3) + 'px');
      b.style.setProperty('--drift', Math.round(zwischen(-30, 30)) + 'px');
      b.addEventListener('animationend', (e) => { if (e.animationName === 'steigt') b.remove(); });
    }
    feld.appendChild(b);
  }
  function spielNaechster() {
    if (!lauf) return;
    spielBallon();
    lauf.spawn = setTimeout(spielNaechster, zwischen(SPIEL.SPAWN_MIN, SPIEL.SPAWN_MAX) / tempoFaktor());
  }
  function spielStarten() {
    if (lauf) return;
    lauf = { punkte: 0, rest: SPIEL.DAUER, gespawnt: 0, geplatzt: 0, weggesprengt: 0, vasco: 0, stufe: 0, t0: performance.now() };
    feld.classList.toggle('ruhig', reduziert());
    feld.textContent = '';
    $('spiel-intro').hidden = true; $('hud').hidden = false; feld.hidden = false;
    hudAktualisieren();
    feld.focus({ preventScroll: true });
    lauf.uhr = setInterval(() => {
      lauf.rest = SPIEL.DAUER - (performance.now() - lauf.t0) / 1000;
      hudAktualisieren();
      const vergangen = SPIEL.DAUER - lauf.rest;
      if (lauf.vasco < SPIEL.VASCO_ZEITEN.length && vergangen >= SPIEL.VASCO_ZEITEN[lauf.vasco]) { lauf.vasco += 1; spielBallon(artVon('vasco')); }
      if (stufe() > lauf.stufe) { lauf.stufe = stufe(); hinweis(t('spiel.schneller'), feld.clientWidth / 2, feld.clientHeight * 0.45, false, true); }
      if (lauf.rest <= 0) spielEnde('zeit');
    }, 100);
    spielNaechster();
  }
  /* Wer mitten in der Runde weitergeht, verliert die Punkte nicht: sie werden gespeichert. Ein Fehler (zum Beispiel
     «zu schnell») bleibt stehen und erscheint beim nächsten Besuch des Spiels. */
  function spielAbbrechen() {
    if (!lauf) return;
    const l = lauf; lauf = null;
    clearInterval(l.uhr); clearTimeout(l.spawn);
    feld.textContent = '';
    if (l.punkte > 0) KK.punkteSpeichern({ name: spielerName().vorname, punkte: l.punkte }).catch((e) => { abbruchFehler = t('erg.abbruch', { fehler: mundart(e.message) }); });
  }
  function ergebnisTexte() {
    const letztes = stand.letzte;
    if (!letztes) return;
    const { grund, punkte } = letztes;
    $('erg-text').textContent = grund === 'max' ? t('erg.max', { max: SPIEL.MAX_RUNDE })
      : punkte === 0 ? t('erg.null')
      : punkte >= 40 ? t('erg.stark') : t('erg.gut');
    $('ergebnis-titel').textContent = grund === 'max' ? t('erg.titelMax') : t('erg.titel');
  }
  async function spielEnde(grund) {
    if (!lauf) return;
    const l = lauf; lauf = null;
    clearInterval(l.uhr); clearTimeout(l.spawn);
    feld.querySelectorAll('.ballon').forEach((b) => b.remove());
    $('hud').hidden = true; feld.hidden = true;
    $('hud-balken').value = SPIEL.DAUER;
    let fehler = '';
    try { await KK.punkteSpeichern({ name: spielerName().vorname, punkte: l.punkte }); } catch (e) { fehler = mundart(e.message); }
    stand.gespielt = true;
    stand.letzte = { grund, punkte: l.punkte, fehler: [abbruchFehler, fehler ? t('erg.nichtGespeichert', { fehler }) : ''].filter(Boolean).join(' ') };
    abbruchFehler = '';
    /* Nach der Runde ist man fertig: weiter zur Rangliste. */
    if (idx === BILD.spiel) zeige(BILD.rang);
  }
  /* Rangliste: einzelne Runden, beste zuerst, in einem festen Bereich (etwa 8 Einträge sichtbar, der Rest scrollt).
     Nur in der lokalen Vorschau (nur mit ?daten=lokal) füllen erfundene Beispiele die Liste, jeder mit «Beispiel» markiert.
     Sie liegen nie im Speicher und nie in der Datenbank. */
  const BEISPIELE = [['Max', 214], ['Erika', 198], ['Hans', 186], ['Anna', 171], ['Muster', 160], ['Lena', 149], ['Tim', 138], ['Sara', 127], ['Noah', 116], ['Mia', 105], ['Leo', 94], ['Nora', 84], ['Finn', 74], ['Emma', 64], ['Ben', 54]];
  const rangHinweis = () => { if ($('rang-hinweis').dataset.fehler) return; $('rang-hinweis').textContent = t('rang.hinweis'); };
  async function zeigeRang() {
    let liste = [];
    try { liste = await KK.rangliste(); } catch (e) { $('rang-hinweis').textContent = mundart(e.message); }
    const roh = liste.map((e) => ({ name: String(e.name), punkte: Number(e.punkte), beispiel: false }));
    if (!KK.live) BEISPIELE.forEach(([name, punkte]) => roh.push({ name, punkte, beispiel: true }));
    roh.sort((a, b) => b.punkte - a.punkte || (a.beispiel ? 1 : 0) - (b.beispiel ? 1 : 0));
    /* Derselbe Name höchstens JE_NAME Mal (Vasco 2026-11-18). Die Datenbank filtert noch nicht, darum auch hier. */
    const je = new Map();
    const alle = roh.filter((e) => { const k = schluessel(e.name), n = (je.get(k) || 0) + 1; je.set(k, n); return n <= JE_NAME; });
    const ich = schluessel(spielerName().vorname);
    const ol = $('rangliste'); ol.textContent = '';
    alle.slice(0, KK.live ? RANGLISTE_STELLEN : 20).forEach((e, i) => {
      const li = document.createElement('li'); const meiner = !e.beispiel && schluessel(e.name) === ich; if (meiner) li.className = 'ich';
      li.innerHTML = '<span class="platz"></span><span class="name"><span class="n"></span></span><span class="pkt"></span>';
      li.querySelector('.platz').textContent = String(i + 1);
      li.querySelector('.n').textContent = e.name + (meiner ? ' ' + t('rang.du') : '');
      if (e.beispiel) { const b = document.createElement('span'); b.className = 'beispiel'; b.textContent = t('rang.beispiel'); li.querySelector('.name').appendChild(b); }
      li.querySelector('.pkt').textContent = e.punkte + ' ' + t('erg.punkt');
      ol.appendChild(li);
    });
    if (!alle.length) { const li = document.createElement('li'); li.textContent = t('rang.leer'); ol.appendChild(li); }
    rangHinweis();
    $('rang').hidden = false;
    /* Die eigene Runde steht sichtbar im Bereich, auch wenn sie weiter unten liegt. */
    const letztes = stand.letzte;
    const meine = letztes ? Array.from(ol.querySelectorAll('li.ich')).find((li) => li.querySelector('.pkt').textContent.startsWith(letztes.punkte + ' ')) || ol.querySelector('li.ich') : null;
    if (meine) ol.scrollTop = Math.max(0, meine.offsetTop - ol.clientHeight / 2 + meine.offsetHeight / 2);
  }
  /* Spielername: der Name der Teilnahme (nur Vorname, wie in der Datenbank). */
  const spielerName = () => ({ vorname: stand.vorname || $('vorname').value.trim() });
  /* Rangliste: Ergebnis der letzten Runde (falls gespielt) und die Liste. Die Zeilen stehen sofort da, die Liste füllt sich danach. */
  async function zeigeRangBild() {
    const l = stand.letzte;
    $('ergebnis').hidden = !l;
    if (l) { $('erg-zahl').textContent = '0'; zaehle($('erg-zahl'), l.punkte, 700); ergebnisTexte(); $('erg-fehler').textContent = l.fehler || ''; }
    $('rang').hidden = false; rangHinweis();
    await zeigeRang();
    if (idx !== BILD.rang) return;
    reserviere();
    bilder[BILD.rang].scrollTop = 0;
    if (l && l.punkte > 0 && !l.fehler && !l.gefeiert) { l.gefeiert = true; feiern(l.punkte >= 40 ? 'gross' : 'klein', $('ergebnis')); }
  }
  /* Das Spiel startet nach einem kurzen Intro von selbst; danach folgt die Rangliste. Wer überspringt, kommt direkt dorthin. */
  function zeigeSpielStart() {
    spielAbbrechen();
    stand.letzte = null;
    feld.hidden = true; $('hud').hidden = true; $('spiel-intro').hidden = true;
    $('spiel-intro').hidden = false;
    setTimeout(() => { if (idx === BILD.spiel && !lauf) spielStarten(); }, reduziert() ? 1500 : SPIEL.INTRO_MS);
  }
  $('nochmal').addEventListener('click', () => zeige(BILD.spiel));
  /* Tastatur: Enter oder Leertaste platzt den untersten Ballon. */
  feld.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    const bs = Array.from(feld.querySelectorAll('.ballon:not(.platzt)'));
    if (!bs.length) return;
    bs.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
    platzen(bs[0]);
  });
  /* Messhaken: stellt ruhende Ballone an feste Stellen (Mitte in Feldpixeln) und gibt sie zurück. */
  window.__spiel = {
    SPIEL, UMKREIS,
    stand: () => lauf && { punkte: lauf.punkte, rest: lauf.rest, weggesprengt: lauf.weggesprengt },
    aufstellen(liste) {
      if (!lauf) return [];
      clearTimeout(lauf.spawn); lauf.vasco = 99; feld.textContent = '';
      return liste.map((e) => {
        const b = ballonBauen(artVon(e.typ)), w = e.w || 60;
        b.style.setProperty('--w', w + 'px'); b.style.animation = 'none'; b.style.bottom = 'auto';
        b.style.marginBottom = '0'; b.style.left = (e.x - w / 2) + 'px'; b.style.top = (e.y - w * 0.7) + 'px';
        feld.appendChild(b); return b;
      });
    }
  };

  /* ---------------- Bild 8: Schluss ---------------- */
  /* Schluss: zuerst abschicken (A), danach Kalender und Zahl der Personen (B). Erst das Abschicken speichert die Zusage. */
  function schlussTexte() { /* auch bei Sprachwechsel und beim Messen aller Sprachen */
    /* Nur die Liste, wer mitkommt: zuerst der eigene Name, dann die eingetragenen Begleiter (textContent, nie innerHTML). */
    const ul = $('mitliste'); ul.textContent = '';
    [stand.vorname || t('schluss.du'), ...stand.begleitung].forEach((n, i) => { const li = document.createElement('li'); if (i === 0) li.className = 'mitliste__ich'; li.textContent = n; ul.appendChild(li); });
    $('niemand').hidden = stand.begleitung.length > 0; /* niemand eingetragen: Nachfrage mit «Person hinzuefüege» */
  }
  function zeigeSchluss() {
    const fertig = stand.zugesagt;
    $('schluss-a').hidden = fertig; $('schluss-b').hidden = !fertig;
    if (fertig) { schlussListe(); return; }
    schlussTexte();
    $('senden-fehler').textContent = '';
  }
  /* «Person hinzuefüege»: zurück zur Teilnahme, in das Feld für die nächste Person (ein leeres Feld, sonst ein neues). Alles im selben
     Klick, ohne Warten, damit der Fokus (und auf dem Handy die Tastatur) dem Tipp folgt. */
  $('person-dazu').addEventListener('click', () => {
    zeige(BILD.teil, false); zumSchluss = true;
    const leer = felder.find((f) => !f.input.value.trim());
    if (leer) leer.input.focus();
    else if (felder.length < MAX) feldBauen('', true);
    else $('mehr').focus();
  });
  $('senden').addEventListener('click', async () => {
    const knopf = $('senden'); knopf.disabled = true; $('senden-fehler').textContent = '';
    const id = KK.geraet();
    try {
      /* Ein Weg lokal und live: dasselbe Gerät ersetzt seine Zusage (neueste Zeile zählt), es entsteht keine zweite. */
      await KK.zusageSpeichern({ geraet: id, name: stand.vorname, begleitung: stand.begleitung, sprache: T.sprache() });
    } catch (e) { $('senden-fehler').textContent = mundart(e.message); knopf.disabled = false; return; }
    knopf.disabled = false;
    if (stand.gesendet && stand.gesendet.vorname !== stand.vorname) KK.zugesagt.entfernen(stand.gesendet.vorname);
    stand.gesendet = { vorname: stand.vorname, begleitung: stand.begleitung.slice(), id };
    stand.direkt = true; /* in dieser Sitzung abgeschickt: «Witer» von der Teilnahme geht danach direkt zum Schluss */
    stand.zugesagt = true; KK.zugesagt.setzen(stand.vorname, stand.personen, stand.begleitung, stand.gesendet.id);
    $('schluss-a').hidden = true; $('schluss-b').hidden = false; $('s8').scrollTop = 0;
    fuss(); reserviere();
    schlussListe(); $('t8b').focus({ preventScroll: true });
    feiern('gross', $('tafel-kopf')); ballone(8);
  });
  /* Nur die Zahl der Personen (Zusagen plus Begleiter); Namen zeigt die Seite nicht. */
  let letztePersonen = null;
  async function schlussListe() {
    $('schluss-merci').textContent = t('schluss.merci', { name: stand.vorname || t('schluss.du') });
    let personen = 0, fehler = '';
    try { personen = await KK.personenZaehlen(); } catch (e) { fehler = mundart(e.message); }
    letztePersonen = personen; $('tafel-text').textContent = t(personen === 1 ? 'tafel.eine' : 'tafel.viele');
    $('tafel-hinweis').textContent = fehler;
    zaehle($('tafel-zahl'), personen, 900);
  }
  $('nomal-spiele').addEventListener('click', () => zeige(BILD.spiel));
  /* Wiitersäge: Link kopieren und WhatsApp mit Link und kurzer Nachricht öffnen. */
  $('wiitersaege').addEventListener('click', () => {
    const url = T.adresse();
    const text = t('wa.text', { url });
    try { navigator.clipboard.writeText(url).catch(() => {}); } catch (_) { /* Kopieren nicht möglich, WhatsApp öffnet trotzdem */ }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });

  /* ---------------- Käsekick: Karussell läuft von selbst (Marquee) ---------------- */
  (function marquee() {
    const bahn = $('folge-bahn'), folge = $('folge');
    if (!bahn) return;
    const orig = Array.from(bahn.querySelectorAll('.bilderfolge__bild'));
    orig.slice(0, 3).forEach((f, i) => {
      const k = f.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.removeAttribute('data-aktiv'); k.dataset.klon = '1';
      const im = k.querySelector('img'); if (im) im.setAttribute('alt', '');
      /* Die Wiederholung am Ende ist kein eigenes Bild des Bildbetrachters: ein Tipp öffnet das Original. */
      const kb = k.querySelector('button'); if (kb) { kb.removeAttribute('data-bild'); kb.removeAttribute('data-ta-data-titel'); kb.tabIndex = -1; kb.addEventListener('click', () => f.querySelector('button').click()); }
      bahn.appendChild(k);
    });
    let pause = false, letzte = 0, lauf = false;
    const stopp = () => { pause = true; };
    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach((e) => bahn.addEventListener(e, stopp, { passive: true }));
    folge.querySelectorAll('.bilderfolge__steuer button').forEach((b) => b.addEventListener('click', stopp));
    bahn.addEventListener('pointerenter', stopp); /* Maus darüber: anhalten */
    bahn.addEventListener('pointerleave', () => { if (!bahn.contains(document.activeElement)) pause = false; });
    let pos = 0, bis = 0;
    function schritt(t) {
      if (!lauf) return;
      if (t < bis) { letzte = t; requestAnimationFrame(schritt); return; } /* erstes Bild bleibt kurz stehen */
      if (!pause && !reduziert() && idx === BILD.kaese && letzte) {
        const breite = orig.reduce((s, f) => s + f.offsetWidth, 0) + orig.length * parseFloat(getComputedStyle(bahn).columnGap || 0);
        if (Math.abs(bahn.scrollLeft - pos) > 2) pos = bahn.scrollLeft; /* Wisch von Hand: von dort weiter */
        pos += (t - letzte) * 0.075; /* Kommastellen merken, weil manche Browser scrollLeft ganzzahlig runden */
        if (breite && pos >= breite) pos -= breite;
        bahn.scrollLeft = pos;
      }
      letzte = t; requestAnimationFrame(schritt);
    }
    bahn.dataset.marquee = '1';
    window.__marquee = { start() { lauf = true; letzte = 0; pause = false; requestAnimationFrame(schritt); }, stopp() { lauf = false; }, neu() { pos = 0; bahn.scrollLeft = 0; letzte = 0; pause = false; bis = performance.now() + 2600; }, bahn };
    window.__marquee.start();
  })();

  /* ---------------- Bildbetrachter (Lichtkasten aus dem Brand System, Skript kern/system/fenster-lichtkasten.js) ----------------
     Das Skript des Systems blättert mit Pfeilen und Pfeiltasten, schliesst mit X, Esc und Tipp daneben (closedby="any") und hält den Fokus
     im Dialog. Dazu kommen hier: Wischen links und rechts blättert, Wischen nach unten schliesst, der Zähler und der Titel sind übersetzt,
     das Auto-Karussell steht still, solange der Betrachter offen ist, und nach dem Schliessen steht das zuletzt gesehene Bild im Karussell. */
  (function betrachter() {
    const kasten = $('folge-kasten'); if (!kasten) return;
    let ausloeser = null;
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#folge [data-bild]'); if (b) ausloeser = b; }, true);
    const zaehler = kasten.querySelector('.lichtkasten__zaehler');
    const uebersetzen = () => {
      const m = /^(\d+) von (\d+)$/.exec(zaehler.textContent); if (!m) return;
      zaehler.textContent = t('kasten.zaehler', { i: m[1], n: m[2] });
    };
    new MutationObserver(uebersetzen).observe(zaehler, { childList: true, characterData: true, subtree: true });
    const offenSetzen = () => { if (window.__marquee) window.__marquee.stopp(); };
    new MutationObserver(() => { if (kasten.open) offenSetzen(); }).observe(kasten, { attributes: true, attributeFilter: ['open'] });
    kasten.addEventListener('close', () => {
      const ziel = ausloeser || document.querySelector('#folge [data-bild]');
      if (ziel) {
        const fig = ziel.closest('.bilderfolge__bild'), bahn = $('folge-bahn');
        if (fig) { bahn.style.scrollBehavior = 'auto'; bahn.scrollLeft = Math.max(0, fig.offsetLeft - bahn.offsetLeft - 12); bahn.style.scrollBehavior = ''; }
        ziel.focus({ preventScroll: true });
      }
      if (window.__marquee) { window.__marquee.start(); }
    });
    /* Wischen: waagrecht blättert, nach unten schliesst. touch-action steht in story.css auf none, damit kein Zoom und kein Rollen dazwischenfunkt. */
    const buehne = kasten.querySelector('.lichtkasten__buehne');
    let start = null;
    buehne.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; start = { x: e.clientX, y: e.clientY }; });
    buehne.addEventListener('pointerup', (e) => {
      if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y; start = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) kasten.querySelector(dx < 0 ? '.lichtkasten__pfeil--weiter' : '.lichtkasten__pfeil--zurueck').click();
      else if (dy > 80 && dy > Math.abs(dx) * 1.2) kasten.close();
    });
    buehne.addEventListener('pointercancel', () => { start = null; });
  })();

  /* Desktop: nur der QR-Code der aktuellen Adresse, lokal erzeugt (vendor/qrcode-generator). */
  (function qr() {
    if (!document.documentElement.classList.contains('desktop')) return;
    const adresse = T.adresse();
    const q = window.qrcode(0, 'M'); q.addData(adresse); q.make();
    const n = q.getModuleCount(), rand = 2; let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + rand) + ' ' + (r + rand) + 'h1v1h-1z';
    $('qr-bild').innerHTML = '<svg viewBox="0 0 ' + (n + 2 * rand) + ' ' + (n + 2 * rand) + '" shape-rendering="crispEdges" aria-hidden="true"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#1c2832"/></svg>';
    $('qr-adresse').textContent = adresse;
  })();

  /* ---------------- Sprache ---------------- */
  /* Setzt alle Texte, auch die per Skript gesetzten, in der gewählten Sprache neu. */
  function sprachtexte() {
    T.anwenden(); googleLink();
    if (vonName) $('von').textContent = t('von', { name: vonName });
    $('nein-text').textContent = t(aufgegeben ? 'zusage.nein2' : 'zusage.nein');
    $('schluss-merci').textContent = t('schluss.merci', { name: stand.vorname || t('schluss.du') });
    document.querySelectorAll('#sprachwahl button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sprache === T.sprache())));
    felder.forEach((f) => f.rest());
    if (idx === BILD.schluss && !stand.zugesagt) schlussTexte();
    const qa = $('qr-adresse'); if (qa.textContent) qa.textContent = T.adresse();
    ergebnisTexte();
    if (letztePersonen !== null) $('tafel-text').textContent = t(letztePersonen === 1 ? 'tafel.eine' : 'tafel.viele');
    if (!$('rang').hidden) rangHinweis();
    if (idx === BILD.teil) aktualisiereBegleitung(false);
  }
  /* Gleiche Höhe in allen Sprachen: Jeder Textblock und jeder Knopf des sichtbaren Bildes (samt Kopf und Fuss) bekommt die
     grösste Höhe (Knöpfe auch die grösste Breite) der drei Sprachen als Mindestmass. Gemessen wird im selben Bild ohne
     Zwischenbild, darum sieht man nichts davon, und der Sprachwechsel verschiebt danach nichts mehr. */
  const MESS = 'h1, h2, h3, p, li, summary, .btn, label, .titel-start > span, .titel--wo > span, .szene__text > *';
  const BREIT = '.btn, summary, .ergebnis__zahl'; /* diese Blöcke bekommen auch die grösste Breite der drei Sprachen als Mindestmass */
  function reserviere() {
    const bild = !$('absage').hidden ? $('absage') : bilder[idx];
    const wurzeln = [document.querySelector('.story__kopf'), bild, document.querySelector('.story__fuss')];
    const els = [];
    wurzeln.forEach((w) => w.querySelectorAll(MESS).forEach((e) => { if (!e.closest('svg, .spielfeld, .ballone, .tisch, [hidden], .rangliste') && getComputedStyle(e).display !== 'inline') els.push(e); }));
    els.forEach((e) => { e.style.minHeight = ''; if (e.matches(BREIT)) e.style.minWidth = ''; });
    const h = new Map(els.map((e) => [e, 0])), w = new Map(els.map((e) => [e, 0]));
    const aktuell = T.sprache(), nat = new Map();
    story.setAttribute('aria-busy', 'true'); /* Vorleseprogramme überspringen die Messung */
    T.SPRACHEN.forEach((l) => {
      T.probeweise(l); sprachtexte();
      els.forEach((e) => { const k = e.matches(BREIT); const r = e.getBoundingClientRect(); /* Knöpfe ohne Transform messen (Druck, Puls skalieren den Rahmen) */ const hh = k ? e.offsetHeight : r.height; if (l === 'gsw') nat.set(e, hh); h.set(e, Math.max(h.get(e), hh)); w.set(e, Math.max(w.get(e), k ? e.offsetWidth : r.width)); });
    });
    T.probeweise(aktuell); sprachtexte();
    story.removeAttribute('aria-busy');
    window.__leer = els.filter((e) => !e.matches(BREIT) && !e.closest('details:not([open])') && h.get(e) - nat.get(e) > 10).map((e) => ({ n: (e.id || e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 26), gsw: Math.round(nat.get(e)), max: Math.round(h.get(e)) }));
    els.forEach((e) => { e.style.minHeight = h.get(e) + 'px'; if (e.matches(BREIT)) e.style.minWidth = w.get(e) + 'px'; });
  }
  window.__reserviere = reserviere;
  document.querySelectorAll('#sprachwahl button').forEach((b) => b.addEventListener('click', () => {
    T.waehlen(b.dataset.sprache); sprachtexte();
    $('spruch').textContent = '';
    if (idx === BILD.schluss && !stand.zugesagt) zeigeSchluss();
    if (idx === BILD.rang) zeigeRang();
  }));
  let resizeT = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(reserviere, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => reserviere());

  /* Beim Start: Knall mit Ballonen und Konfetti, dann erscheint das Foto. */
  sprachtexte();
  zeige(0, false);
  startKnall();
  /* Der Start ist ein Umschlag (umschlag-k5.js); nach dem Öffnen feiert die Seite dezent: wenig Konfetti von den Seiten, drei Ballone. */
  window.__startFeier = () => {
    if (reduziert()) return;
    konfetti().then((c) => {
      if (!c) return;
      const farben = bunt();
      c({ particleCount: 30, angle: 60, spread: 55, startVelocity: 40, origin: { x: 0, y: 0.75 }, colors: farben, scalar: .8, disableForReducedMotion: true });
      c({ particleCount: 30, angle: 120, spread: 55, startVelocity: 40, origin: { x: 1, y: 0.75 }, colors: farben, scalar: .8, disableForReducedMotion: true });
    });
    for (let i = 0; i < 3; i++) setTimeout(() => ballon({ auto: true, dauer: zwischen(1.6, 2.2), hoehe: zwischen(0.5, 0.8) }), i * 260);
  };
})();
