/* K12 «Plakatserie» (A-291.16), Runde 3 (Vasco 2026-12-01): acht Bildschirme (Reihenfolge bei BILD). Herkunft K5 Version 4. Drei Sprachen (texte.js), Minispiel «Ballon-Platze».
   Reihenfolge: Start (S1), Käsekick, De Abig, Bisch debi (Kicker), Teilnahme (Vorname und E-Mail Pflicht, Begleiter freiwillig), Spiel (Einleitung mit «Abgmacht», dann die Runde),
   Rangliste, Schluss. Die Adresse steht auf De Abig.
   Die Zusage wird auf der Teilnahme gespeichert, bevor das Spiel beginnt. Nach «Zuesag abschicke» folgt immer die Einleitung des Spiels; sie lässt sich nicht überspringen,
   erst in der laufenden Runde gibt es «Überspringe». Gespeichert wird nur über daten.js (im Entwurf lokal).
   Die E-Mail geht nur an KK.zusageSpeichern: nie in die Adresse, nie in die Konsole, nie in merkName oder zugesagt.
   Navigation wie eine Präsentation: Wischen, Tipp auf den Rand (je 20 % der Breite), Pfeiltasten; nie auf dem Spiel (Einleitung und Runde) und nie in Feldern.
   Werte aus dem Speicher erscheinen nur über textContent. Bewegung: WAAPI und CSS auf transform und opacity. prefers-reduced-motion: kein Konfetti,
   keine fliegenden Teile, kein Gleiten zwischen den Bildschirmen, keine Laufschrift der Fotos, das Spiel bleibt spielbar. */
(async function () {
  'use strict';
  window.TEXTE.anwenden(); /* Sprache sofort, auch wenn die Datenbank noch lädt */
  await window.KKBereit;
  const KK = window.KK;
  const T = window.TEXTE, t = T.t;

  /* ---------- Einstellungen (Vascos Entscheide 2026-11-17) ---------- */
  /* Schluss: nur die Zahl der Personen (personenZaehlen), keine Namen (Vasco 2026-11-17). */
  /* Rangliste: einzelne Runden, beste zuerst, je Name nur die beste Runde (Vasco 2026-12-07; lokal in daten.js, hier zusätzlich). */
  const RANGLISTE_STELLEN = 10;
  const JE_NAME = KK.GRENZEN.JE_NAME || 1;

  const TERMIN = {
    get titel() { return t('ics.titel'); },
    beginn: '20270129T193000',
    ende: '20270130T000000',
    ort: 'TFCZ Clublokal, Landenbergstrasse 10, 8037 Zürich',
    get text() { return t('ics.text'); }
  };
  const ANZAHL_VERSUCHE = 2; /* Vasco 2026-12-02: «beim 3ten mal das Tor»: zwei Paraden mit den Sprüchen 1 und 2, der dritte Nei-Schuss geht ins Tor, dazu «Ich cha nümme» */
  /* Reihenfolge (Runde 2, Vasco 2026-11-30): Start (s1), Käsekick (s2), De Abig (sabend), Bisch debi (s4), Teilnahme (s5), Spiel (s6), Rangliste (s7), Schluss (s8).
     Die Absage hängt weiter an Bisch debi. */
  const BILD = { start: 0, kaese: 1, abend: 2, zusage: 3, teil: 4, spiel: 5, rang: 6, schluss: 7 };
  const ANZAHL_BILDER = 8;
  const EMAIL_MAX = KK.GRENZEN.EMAIL;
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
    SPAWN_MIN: 300, SPAWN_MAX: 520, GLEICHZEITIG: 16,
    NACHHOL_ABSTAND: 80 /* ms zwischen zwei Ballonen, die nach einem Hänger überfällig sind */
  };
  const MAX_BEGLEITUNG = KK.GRENZEN.BEGLEITUNG; /* die Datenbank nimmt höchstens 10 Begleiter je Zusage */

  /* vorname: der Name der Teilnahme (ein Feld), gilt auch für Spiel, Rangliste und Zusage. Der Nachname entfällt in der Oberfläche; die Datenbank speichert weiter `name`. */
  /* Die Datenbank meldet Hochdeutsch; die Seite zeigt es in der gewählten Sprache. */
  const FEHLER = {
    'Das ging zu schnell. Bitte kurz warten und nochmals versuchen.': 'fe.schnell',
    'Die Eingabe ist ungültig (Name, Handy oder Begleitung prüfen).': 'fe.eingabe',
    'Die Eingabe ist ungültig (Name oder Begleitung prüfen).': 'fe.eingabe',
    'Die Eingabe ist ungültig (Name, E-Mail oder Begleitung prüfen).': 'fe.eingabe',
    'Diese Zusage wurde zu oft geändert.': 'fe.zuoft',
    'Gerätekennung fehlt oder ist ungültig.': 'fe.geraet',
    'Dieser Name ist schon vergeben.': 'name.vergeben',
    'Dieses Gerät hat schon eine andere Zusage.': 'wieder.belegt',
    'Diese E-Mail ist schon angemeldet.': 'email.vergeben',
    'Keine Verbindung. Bitte Internet prüfen und nochmals versuchen.': 'fe.verbindung'
  };
  const mundart = (m) => FEHLER[m] ? t(FEHLER[m]) : (/^Das Speichern hat nicht geklappt/.test(m) ? t('fe.speichern') : m);
  /* gesendet: die Zusage, die dieses Gerät abgeschickt hat ({vorname, begleitung, id, emailFeld}). zugesagt heisst: der aktuelle Stand der Teilnahme ist genau diese Zusage.
     Wer nach dem Abschicken zurückgeht und etwas ändert, hat zugesagt = false, und «Zuesag abschicke» ersetzt dieselbe Zusage (Vasco 2026-11-20).
     emailFeld: was beim Abschicken im E-Mail-Feld stand, nur im Arbeitsspeicher dieser Sitzung (nach dem Neuladen leer: die Adresse liegt dann nur in der Zusage selbst). */
  const stand = { vorname: '', gespielt: false, letzte: null, zugesagt: false, gesendet: null, direkt: false, personen: 1, begleitung: [] };

  const $ = (id) => document.getElementById(id);
  const wahl = (e) => Math.floor(Math.random() * e);
  const zwischen = (a, b) => a + Math.random() * (b - a);
  const klemme = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduziert = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const warte = (ms) => new Promise((r) => setTimeout(r, reduziert() ? 0 : ms));
  const bilder = ['s1', 's2', 'sabend', 's4', 's5', 's6', 's7', 's8'].map($);
  const balken = Array.from(document.querySelectorAll('.story__balken progress'));
  const story = $('story');
  const schluessel = (n) => String(n || '').trim().toLocaleLowerCase('de-CH');
  let idx = 0, ja = false, neinTor = false;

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
        const dunkel = [farbe('--k12-creme') || '#F4EDE1', farbe('--k12-dunkel') || '#0E4D5C', farbe('--k12-mittel') || '#819D9E', farbe('--k12-akzent') || '#F28C28']; /* K12: nur die Plakatpalette */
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
      if (zaehlen) geplatzt += 1; /* nur noch für den Messhaken; die Kopfzeile zählt nicht mehr, dort steht das Datum (Vasco 2026-11-30) */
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
    if (reduziert() || idx === BILD.teil) return; /* nie über dem Teilnahme-Formular (A-291.16 Befund 2) */
    for (let i = 0; i < n; i++) {
      setTimeout(() => { if (idx !== BILD.spiel && idx !== BILD.teil) ballon({ auto: true, dauer: zwischen(0.8, 1.2), hoehe: zwischen(0.35, 0.8) }); }, i * 60);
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

  /* ---------------- Namen und E-Mail ---------------- */
  /* Der Name ist Pflicht, höchstens 40 Zeichen. Gibt den Fehlertext oder '' zurück. Leer: Anweisung, ungültig: Beschreibung (k06-anweisung-bei-leer-beschreibung-bei-ungueltig). */
  function pruefeName(v) {
    v = v.trim();
    if (!v) return t('name.fehlt');
    if (v.length > NAME_MAX) return t('name.lang', { max: NAME_MAX });
    return '';
  }
  /* Die E-Mail der ersten Person ist Pflicht. Hat dieses Gerät schon zugesagt, darf das Feld leer bleiben: die gespeicherte Adresse bleibt stehen (daten.js). */
  /* emailNoetig: die Datenbank kennt keine aktive Zusage mehr (auf einem verbundenen Gerät zurückgezogen, A-291.19), die Adresse ist dort gelöscht. */
  let emailNoetig = false;
  const emailFreiwillig = () => !!stand.gesendet && !emailNoetig;
  /* Befund 1 (A-685 Runde 1): «E-Mail schon angemeldet» bleibt stehen, solange das Feld dieselbe Adresse hat (wie beim Namen). */
  let emailVergeben = '';
  function pruefeEmail(v) {
    v = v.trim();
    if (!v) return emailFreiwillig() ? '' : t(emailNoetig ? 'email.nomal' : 'email.fehlt');
    if (v.length > EMAIL_MAX) return t('email.lang', { max: EMAIL_MAX });
    if (!KK.emailGueltig(v)) return t('email.falsch');
    return emailVergeben && schluessel(v) === emailVergeben ? t('email.vergeben') : '';
  }

  /* Frage 4 (Vasco 2026-12-02): ein vergebener Vorname bleibt gesperrt, bis er geändert ist (auch nach Sprachwechsel und Neuzeichnen). */
  let nameVergeben = '';
  const pruefeVorname = (v) => pruefeName(v) || (nameVergeben && schluessel(v) === nameVergeben ? t('name.vergeben') : '');

  /* ---------------- Bildschirme ---------------- */
  const nameGueltig = () => pruefeName($('vorname').value) === '';
  /* Fehler am Feld: Text mit Zeichen, doppelter Rahmen (aria-invalid), nie nur Farbe (k06-fehler-am-feld-mit-rahmen-symbol-und-text). */
  function feldFehler(feldId, fehlerId, text) {
    $(fehlerId).textContent = text;
    if (text) $(feldId).setAttribute('aria-invalid', 'true'); else $(feldId).removeAttribute('aria-invalid');
    wiederStand();
  }
  /* A-291.19: «Ich bi scho aagmäldet» steht auf dem Start im Fuss (an der Stelle von «Zrugg», das dort nichts tut) und auf der Teilnahme unter
     «Name vergeben» und «E-Mail vergeben». Auf dem Start nur ohne gespeicherte Zusage. Auf der Teilnahme auch mit:
     der Merker kann veraltet sein (auf einem anderen Gerät zurückgezogen und neu angemeldet); ob das Gerät belegt ist, entscheidet die Datenbank.
     Ohne die Funktion in daten.js fehlt der Knopf. */
  function wiederStand() {
    const kann = typeof KK.profilVerbinden === 'function';
    $('wieder').hidden = !(kann && !stand.gesendet && idx === BILD.start && $('absage').hidden);
    $('name-wieder').hidden = !(kann && nameVergeben && schluessel($('vorname').value) === nameVergeben);
    $('email-wieder').hidden = !(kann && emailVergeben && schluessel($('email').value) === emailVergeben);
  }
  /* Prüft die Teilnahme. zeigen = true (Knopf, Enter): Fehler erscheinen am Feld, der Fokus springt ins erste falsche Feld. zeigen = false (Wischen, Randtipp, Pfeiltaste): still. */
  function teilPruefen(zeigen) {
    const fn = pruefeVorname($('vorname').value), fe = pruefeEmail($('email').value), fb = begleiterFehler();
    if (zeigen) {
      feldFehler('vorname', 'name-fehler', fn); feldFehler('email', 'email-fehler', fe);
      if (fn) $('vorname').focus(); else if (fe) $('email').focus();
      /* Das falsche Feld leuchtet rot (plakat.css) und rüttelt einmal kurz; bei reduzierter Bewegung nur rot. */
      [['vorname', fn], ['email', fe]].forEach(([id, f]) => { if (f) neuStarten($(id).closest('.feld'), 'ruettelt'); });
      if (fn || fe) reserviere();
    }
    return !fn && !fe && !fb;
  }
  function weiterErlaubt() {
    if (idx >= ANZAHL_BILDER - 1) return false;
    if (idx === BILD.zusage) return ja || neinTor;
    if (idx === BILD.teil) return teilPruefen(false);
    if (idx === BILD.spiel) return false; /* Runde 3: die Einleitung lässt sich nicht überspringen («Abgmacht» startet die Runde); in der Runde gilt nur der Knopf «Überspringe» */
    return true;
  }
  /* Fuss: links Zrugg, rechts die eine Hauptaktion des Bildschirms, immer an derselben Stelle. Teilnahme: «Zuesag abschicke», solange der Stand
     nicht gespeichert ist, sonst Witer. Spiel (Runde 3): auf der Einleitung ist der Fuss leer, weder «Zrugg» noch «Überspringe» (beide gesperrt und unsichtbar, die Höhe bleibt);
     erst in der laufenden Runde steht rechts «Überspringe» als Textlink. Schluss: «Wiitersäge». */
  function fuss() {
    const absage = !$('absage').hidden, letzte = idx === BILD.schluss, spiel = idx === BILD.spiel, offen = idx === BILD.teil && !stand.zugesagt;
    /* Bisch debi (Runde 3, Punkt 16): «Witer» ist ganz weg (hidden, also weder sichtbar noch fokussierbar), bis «Ja, ich bi debi» getippt ist. */
    $('weiter').hidden = absage || letzte || spiel || offen || (ausser && idx === BILD.rang) || (idx === BILD.zusage && !(ja || neinTor));
    $('senden').hidden = absage || !offen;
    $('ueberspringen').hidden = absage || !spiel; $('ueberspringen').disabled = !lauf;
    $('wiitersaege').hidden = absage || !letzte;
    $('umentscheiden').hidden = !absage;
    wiederStand();
    $('zurueck').hidden = absage || !$('wieder').hidden;
  }
  function aktualisiereWeiter() {
    /* Auf der Teilnahme bleibt der Knopf frei: ein Tipp zeigt, was fehlt, statt stumm gesperrt zu sein (k08-deaktivierte-knoepfe-gov-uk-gegen-baymard). */
    const b = $('weiter'); b.disabled = idx !== BILD.teil && !weiterErlaubt();
    story.classList.toggle('ja-gewaehlt', ja);
    b.classList.toggle('ruft', !b.disabled && idx === BILD.zusage && (ja || neinTor));
  }
  function zeige(i, fokus, still) {
    const alt = idx, altesBild = !$('absage').hidden ? $('absage') : bilder[idx];
    if (idx === BILD.spiel && i !== BILD.spiel) spielAbbrechen();
    idx = Math.max(0, Math.min(ANZAHL_BILDER - 1, i));
    bilder.forEach((b, k) => { b.hidden = k !== idx; });
    $('absage').hidden = true;
    balken.forEach((p, k) => { p.value = k <= idx ? 1 : 0; });
    $('zurueck').disabled = idx === 0 || idx === BILD.spiel;
    story.classList.toggle('letztes', idx === ANZAHL_BILDER - 1);
    bilder[idx].scrollTop = 0;
    /* Gleiten wie in einer Präsentation: der neue Bildschirm kommt von der Seite, aus der man blättert (nur transform und opacity). Der Grund springt ohne Übergang. */
    if (bilder[idx] !== altesBild && !reduziert() && !still) {
      const b = bilder[idx]; b.classList.remove('gleitet-vor', 'gleitet-zurueck'); void b.offsetWidth; b.classList.add(idx < alt ? 'gleitet-zurueck' : 'gleitet-vor');
    }
    if (idx === BILD.teil) {
      if (!$('vorname').value) { $('vorname').value = stand.gesendet ? stand.gesendet.vorname : KK.merkName.lesen().vorname; }
      /* Frisch geladen mit gespeicherter Zusage: die Felder zeigen die Begleiter der Zusage (einmal, danach gilt, was die Person eingetragen hat). */
      if (stand.gesendet && !felder.length && stand.gesendet.begleitung.length && !stand.felderGefuellt) fuelleBegleitung(stand.gesendet.begleitung);
      stand.felderGefuellt = true;
      aktualisiereBegleitung(false); emailStand(); sperreTeilnahme();
    }
    if (idx === BILD.kaese && window.__marquee) window.__marquee.neu();
    if (idx === BILD.zusage) setzeBall();
    if (idx === BILD.spiel) { document.querySelectorAll('#ballone .ballon, #ballone-hinten .ballon').forEach((b) => { b.remove(); imFlug = Math.max(0, imFlug - 1); }); zeigeSpielStart(); }
    if (idx === BILD.rang) zeigeRangBild();
    if (idx === BILD.schluss) zeigeSchluss();
    aktualisiereWeiter();
    fuss();
    reserviere();
    document.documentElement.classList.remove('direkt'); /* Direktstart: ab jetzt gilt das Bild, nicht mehr die Schutzregel im Kopf der Seite */
    if (fokus !== false) {
      const kopf = bilder[idx].querySelector('h1, h2');
      if (kopf) { kopf.tabIndex = -1; kopf.classList.toggle('fokus-still', !!still); kopf.focus({ preventScroll: true }); }
    }
  }
  bilder.concat($('absage')).forEach((b) => b.addEventListener('animationend', (e) => { if (e.target === b) b.classList.remove('gleitet-vor', 'gleitet-zurueck'); }));
  let letzterZeiger = null, sendet = false, ziehtZurueck = false, vomSchluss = false;
  /* A-689 (Vasco 2026-12-08): Wer abgesagt und den Namen geschickt hat, spielt über «Zum Spiel» usser Konkurränz. Rangliste ohne Platz,
     kein Versprechen auf der Einleitung, von der Rangliste geht es nur zurück zur Absage (nie zum Billett). Ob eine Runde zählt, entscheidet die Datenbank (wertung). */
  let ausser = false;
  document.addEventListener('pointerdown', (e) => { letzterZeiger = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  /* Vorwärts. still = true kommt von Wischen, Randtipp und Pfeiltaste: dort geht es nur so weit, wie der Ablauf es zulässt, ohne Fehlermeldung, und nie über die Teilnahme. */
  async function weiter(still) {
    clearTimeout(jaWeiter);
    if (sendet || ziehtZurueck || !$('absage').hidden) return;
    const von = idx;
    if (von === BILD.teil) {
      /* Auf der Teilnahme führt vorwärts nur der Knopf (CEO-Entscheid 2026-11-30): Wischen, Randtipp und Pfeiltaste speichern nie und blättern dort nicht vor. */
      if (still === true) return;
      if (!teilPruefen(true)) return;
      nameUebernehmen();
      /* Runde 3 (Vasco 2026-12-01: «das Minispiel startet oft nicht»): Nach «Zuesag abschicke» folgt immer die Einleitung des Spiels, auch wenn dieses Gerät schon
         einmal zugesagt hatte (vorher ging es dann direkt zum Schluss; gemessen 0 von 10, pruefen/r3/spielstart-vorher-webkit.txt). Ohne Spiel zum Schluss kommt nur,
         wer nichts geändert hat und mit «Witer» weitergeht, und wer auf dem Schluss «Zuesag ändere» gewählt hat (vomSchluss): der kehrt nach dem Abschicken dorthin zurück. */
      const schonDa = stand.direkt, zumSchluss = vomSchluss; let abgeschickt = false; vomSchluss = false;
      if (!stand.zugesagt) {
        sendet = true; const gespeichert = await sende(); sendet = false;
        if (!gespeichert && idx === BILD.teil) vomSchluss = zumSchluss; /* nach einem Fehler führt der nächste Versuch weiter zum Billett zurück */
        if (!gespeichert || idx !== BILD.teil) return;
        abgeschickt = true;
        feiern('gross', letzterZeiger && performance.now() - letzterZeiger.t < 3000 ? letzterZeiger : $('senden'));
      }
      zeige(!zumSchluss && (abgeschickt || !schonDa) ? BILD.spiel : BILD.schluss);
      return;
    }
    if (ausser && von === BILD.rang) return; /* A-689: kein Weg zum Billett */
    if (!weiterErlaubt()) return;
    if (von === BILD.zusage && neinTor && !ja) { zeigeAbsage(); return; } /* Nei-Tor getroffen: «Witer» führt zur Absage */
    zeige(idx + 1);
    if (von === BILD.start || von === BILD.kaese || von === BILD.abend) {
      feiern('klein', letzterZeiger && performance.now() - letzterZeiger.t < 1500 ? letzterZeiger : $('weiter'));
      ballone(3);
    }
  }
  function zurueck() {
    if (sendet || ziehtZurueck) return;
    if (!$('absage').hidden) { ausser = false; zeige(BILD.zusage); spruch(t('zusage.offen')); return; }
    if (idx === BILD.teil && nameGueltig()) nameUebernehmen();
    if (idx <= 0 || idx === BILD.spiel) return; /* auf dem Spiel gibt es kein Zrugg (Runde 3) */
    if (idx === BILD.teil) vomSchluss = false;
    if (idx === BILD.rang && ausser) { zeige(BILD.zusage, false, true); zeigeAbsage(); return; } /* A-689: zurück zur Absage */
    if (idx === BILD.rang) { zeige(BILD.teil); return; } /* zurück von der Rangliste: an der Einleitung vorbei zur Teilnahme, sonst wäre dort Schluss (kein Zrugg auf dem Spiel) */
    zeige(idx - 1);
  }
  /* «Überspringe» gibt es nur in der laufenden Runde. Die bis dahin geholten Punkte zählen (spielAbbrechen speichert sie) und stehen auf der Rangliste. */
  $('ueberspringen').addEventListener('click', () => {
    if (idx !== BILD.spiel || !lauf) return;
    stand.gespielt = true; stand.letzte = lauf.punkte > 0 ? { grund: 'abbruch', punkte: lauf.punkte, fehler: '' } : null;
    zeige(BILD.rang);
  });
  $('weiter').addEventListener('click', () => weiter());
  $('senden').addEventListener('click', () => weiter());
  $('zurueck').addEventListener('click', zurueck);
  /* Navigation wie eine Präsentation (Vasco 2026-11-30), über dieselben Wege wie die Knöpfe (weiter(), zurueck()); die Knöpfe bleiben sichtbar
     (k04-gesten-brauchen-einzelzeiger-alternative, k04-gesten-auffindbar-und-ersetzbar).
     1. Wischen: nach links vor, nach rechts zurück. Touch-Ereignisse statt Zeiger-Ereignisse: Chrome bricht Zeiger-Ereignisse ab, sobald es ein Rollen beginnt.
        Waagrecht gilt ab 60 px und mehr als doppelt so weit wie senkrecht; wer dabei rollte, wischt nicht. Das Karussell der Fotos wischt nur die Fotos.
     2. Tipp auf den Rand: rechte 20 % der Breite vor, linke 20 % zurück. Nie auf Knöpfen, Links, Feldern, Aufklappzeilen, im Karussell, auf dem Tisch und in der Rangliste.
     3. Pfeiltasten rechts und links.
     Gesperrt: auf dem Spiel (Einleitung und Runde, Runde 3), in Eingabefeldern, im offenen Bildbetrachter. Vorwärts nur, wenn der Ablauf es zulässt (weiter(true)); auf der Teilnahme nur der Knopf. */
  const gesteGesperrt = () => idx === BILD.spiel || !!document.querySelector('dialog[open]');
  (function gesten() {
    const bahn = $('bahn'); let w = null, gewischt = 0;
    bahn.addEventListener('touchstart', (e) => {
      const ziel = e.target.closest ? e.target : e.target.parentElement;
      if (e.touches.length !== 1 || gesteGesperrt() || (ziel && ziel.closest('input, textarea, select, .feld, .bilderfolge, #spielfeld, .rangliste'))) { w = null; return; }
      const t0 = e.touches[0], b = !$('absage').hidden ? $('absage') : bilder[idx]; w = { x: t0.clientX, y: t0.clientY, st: b.scrollTop, b, idx };
    }, { passive: true });
    bahn.addEventListener('touchcancel', () => { w = null; }, { passive: true });
    bahn.addEventListener('touchend', (e) => {
      const s = w; w = null;
      if (!s || e.changedTouches.length !== 1 || s.idx !== idx || gesteGesperrt()) return;
      const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
      if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy) || s.b.scrollTop !== s.st) return;
      gewischt = performance.now();
      if (dx < 0) weiter(true); else zurueck();
    }, { passive: true });
    bahn.addEventListener('click', (e) => {
      /* detail 0: Klick von der Tastatur oder aus einem Skript, kein Tipp. Kurz nach einem Wisch zählt kein Tipp. */
      if (e.defaultPrevented || e.detail === 0 || gesteGesperrt() || performance.now() - gewischt < 400) return;
      const ziel = e.target.closest ? e.target : e.target.parentElement;
      if (!ziel || ziel.closest('button, a[href], input, textarea, select, label, summary, .feld, .bilderfolge, #spielfeld, .ballon, .rangliste, #tisch')) return;
      if (String(window.getSelection && window.getSelection()).trim()) return; /* wer Text markiert, blättert nicht */
      const r = story.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      if (x >= 0.8) weiter(true); else if (x <= 0.2) zurueck();
    });
  })();
  document.addEventListener('keydown', (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || gesteGesperrt()) return;
    if (ev.target.closest && ev.target.closest('input, select, textarea, summary, #spielfeld, .bilderfolge__bahn, dialog[open]')) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); weiter(true); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); zurueck(); }
  });

  const von = new URLSearchParams(location.search).get('von');
  const vonName = von && von.trim() ? von.trim().slice(0, 40) : '';
  if (vonName) $('von').hidden = false;

  /* ---------------- Bild 5: Teilnahme, erster Teil: Name und E-Mail ---------------- */
  const gleicheListe = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const emailFeld = () => $('email').value.trim().toLowerCase();
  const istGesendet = () => !!stand.gesendet && !stand.gesendet.unklar && !emailNoetig && stand.gesendet.vorname === stand.vorname && gleicheListe(stand.gesendet.begleitung, stand.begleitung) && (stand.gesendet.emailFeld || '') === emailFeld() && !!stand.gesendet.mitglied === $('mitglied').checked;
  /* Beim Start: Hat dieses Gerät schon zugesagt (gespeicherte Id), gilt diese Zusage. Name und Begleiter erscheinen in der Teilnahme (zeige).
     Die E-Mail wird nicht zurückgelesen: das Feld bleibt leer, die gespeicherte Adresse bleibt in der Zusage stehen. */
  function ladeEigene() {
    const z = KK.zugesagt.eigene();
    if (!z) return;
    stand.gesendet = { vorname: z.vorname, begleitung: z.begleitung.slice(), id: z.id, emailFeld: '', mitglied: z.mitglied === true, unklar: z.unklar === true };
    $('mitglied').checked = z.mitglied === true;
    stand.vorname = z.vorname; stand.personen = z.personen; stand.begleitung = z.begleitung.slice();
    stand.zugesagt = !z.unklar; stand.direkt = true; /* Ändern: von der Teilnahme geht es direkt zum Schluss, ohne Spiel */
  }
  ladeEigene();
  /* Vasco 2026-12-07: Wer über den TFCZ-Link (tfcz=1) kommt, sieht die Mitglied-Frage nicht; die Zusage gilt als Mitglied (kein Gutschein).
     Die Marke kommt nur aus der Adresse, nie aus dem Gerätespeicher; sie steht nach ladeEigene(), das «checked» sonst zurücksetzt. */
  const tfczLink = new URLSearchParams(location.search).get('tfcz') === '1';
  function tfczHaken() {
    if (!tfczLink) return;
    const haken = document.querySelector('.mitglied-haken');
    if (haken) haken.hidden = true;
    $('mitglied').checked = true;
  }
  tfczHaken();
  function nameUebernehmen() {
    const v = $('vorname').value.trim();
    stand.vorname = v; KK.merkName.setzen(v, ''); /* nur der Vorname; die E-Mail kommt nie in merkName */
    /* Die Zusage gehört zum Gerät und wird an ihrer gespeicherten Id erkannt (beim Start geladen, ladeEigene), nie am Vornamen:
       ein geänderter Name, auch der eigene, ersetzt dieselbe Zusage. */
    aktualisiereBegleitung(false);
  }
  /* Stand der Teilnahme aus den Feldern: bestimmt, ob im Fuss «Zuesag abschicke» oder «Witer» steht. */
  function teilStand() {
    stand.vorname = $('vorname').value.trim();
    stand.zugesagt = istGesendet();
    if (idx === BILD.teil) { aktualisiereWeiter(); fuss(); }
  }
  /* E-Mail-Feld: Pflicht bei einer neuen Zusage. Am Feld steht kein Hinweis zu Zweck, Löschung oder Datenverarbeitung (Vasco 2026-12-01).
     Nur wenn das Gerät schon zugesagt hat und das Feld leer ist, sagt eine Zeile, dass die Adresse schon da ist und das Feld leer bleiben darf. */
  function emailStand() {
    const frei = emailFreiwillig() && !$('email').value.trim();
    $('email').required = !emailFreiwillig();
    $('email-frei').hidden = !emailFreiwillig();
    const h = $('email-hinweis'); h.hidden = !frei || stand.gesendet.unklar; h.textContent = !h.hidden ? t('email.bekannt') : '';
  }
  /* Prüfung: beim Abschicken alle Felder; beim Verlassen eines ausgefüllten Felds dieses eine (k06-inline-validieren-beim-verlassen-des-felds);
     steht ein Fehler, wird bei jedem Tastenanschlag neu geprüft, bis er weg ist (k06-fehlerzustand-bei-jedem-tastenanschlag-neu-pruefen).
     Die Längenregel des Namens meldet sich sofort. Die Meldung nach dem Verlassen kommt 250 ms später: eine Änderung der Seite mitten im Tipp
     auf den nächsten Knopf verschob in WebKit die Seite, der Tipp ging verloren. */
  function feldHorchen(feldId, fehlerId, pruefe, sofort) {
    const f = $(feldId);
    f.addEventListener('input', () => {
      const fe = pruefe(f.value);
      if (f.hasAttribute('aria-invalid') || (sofort && sofort(f.value))) feldFehler(feldId, fehlerId, f.value.trim() || f.hasAttribute('aria-invalid') ? fe : '');
      if (feldId === 'email') emailStand();
      teilStand();
    });
    f.addEventListener('blur', () => { setTimeout(() => { if (idx === BILD.teil && f.value.trim() && document.activeElement !== f) feldFehler(feldId, fehlerId, pruefe(f.value)); }, 250); });
  }
  $('vorname').value = KK.merkName.lesen().vorname;
  feldHorchen('vorname', 'name-fehler', pruefeVorname, (v) => v.trim().length > NAME_MAX);
  feldHorchen('email', 'email-fehler', pruefeEmail);
  $('nameform').addEventListener('submit', (ev) => { ev.preventDefault(); weiter(); });
  /* Mitglied (Vasco 2026-12-02): ändert den Stand wie ein Feld; nach dem Abschicken erscheint wieder «Zuesag abschicke». */
  $('mitglied').addEventListener('change', () => { aktualisiereBegleitung(false); });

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
  function setzeBall() { neinTor = false; clearTimeout(jaWeiter); pos.wart = WART_NEIN.slice(); setze(wart, pos.wart); pos.ball = MITTE.slice(); setze(ball, MITTE); pos.wartJa = WART_JA.slice(); setze(wartJa, pos.wartJa); }
  setze(ball, MITTE); setze(wart, pos.wart); setze(wartJa, pos.wartJa);

  function spruch(text) {
    const s = $('spruch');
    s.textContent = text;
    s.classList.remove('zeigt'); void s.offsetWidth; s.classList.add('zeigt');
  }
  function zeile() { /* Die Seite nennt keine Zahl der Versuche (Vasco 2026-11-17). */ }

  var jaWeiter = 0;
  async function schiesse(ziel) {
    if (besetzt || ziehtZurueck) return;
    besetzt = true;
    if (ziel === 'nein' && aufgegeben && neinTor) { besetzt = false; zeigeAbsage(); return; } /* schon im Tor: Nei führt direkt zur Absage */
    if (ziel === 'nein' && aufgegeben) {
      /* Vasco 2026-12-02: nach drei Paraden gibt der Torwart auf, der Ball geht ins Nei-Tor. «Witer» führt zur Absage, ohne Tipp nach 3 s von selbst. */
      if (pos.ball[0] !== MITTE[0] || pos.ball[1] !== MITTE[1]) { await bewege(ball, 'ball', MITTE, 250, 'ease-in-out'); }
      dreh(-540, 420);
      bewege(wart, 'wart', [248, WART_NEIN[1]], 300, 'cubic-bezier(.3,.8,.4,1)');
      await bewege(ball, 'ball', [zwischen(138, 162), 14], 420, 'cubic-bezier(.25,.6,.4,1)');
      if (!reduziert()) $('tor-nein').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.7)' }, { transform: 'scaleY(1)' }], { duration: 420 }).finished.catch(() => {});
      ja = false; neinTor = true;
      spruch(t('nein.s5'));
      aktualisiereWeiter(); fuss(); reserviere();
      besetzt = false;
      clearTimeout(jaWeiter); const hier = idx; jaWeiter = setTimeout(() => { if (idx === hier && neinTor && !ja && $('absage').hidden && !document.querySelector('dialog[open]')) weiter(true); }, 3000);
      return;
    }
    if (ziel === 'ja') {
      if (pos.ball[0] !== MITTE[0] || pos.ball[1] !== MITTE[1]) { await bewege(ball, 'ball', MITTE, 250, 'ease-in-out'); }
      if (pos.wartJa[0] !== 150) { await bewege(wartJa, 'wartJa', WART_JA, 200, 'ease-in-out'); }
      const tx = zwischen(138, 162);
      dreh(540, 420);
      /* Der Torwart geht zur Seite, der Ball geht ins Tor (unten). */
      bewege(wartJa, 'wartJa', [52, WART_JA[1]], 300, 'cubic-bezier(.3,.8,.4,1)');
      await bewege(ball, 'ball', [tx, 346], 420, 'cubic-bezier(.25,.6,.4,1)');
      if (!reduziert()) $('tor-ja').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.7)' }, { transform: 'scaleY(1)' }], { duration: 420 }).finished.catch(() => {});
      ja = true; neinTor = false;
      spruch(t('zusage.tor'));
      aktualisiereWeiter(); fuss(); reserviere();
      feiern('gross', tisch); ballone(6);
      besetzt = false;
      /* Vasco 2026-12-02: nach dem Ja geht es nach 3 s von selbst weiter, wenn niemand selbst auf «Witer» tippt. */
      clearTimeout(jaWeiter); const hier = idx; jaWeiter = setTimeout(() => { if (idx === hier && ja && !document.querySelector('dialog[open]')) weiter(true); }, 3000);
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
  /* Der Knopf sagt, dass seine Anfrage läuft («Momänt …»). aria-disabled statt disabled: der Fokus bleibt auf ihm. */
  const beschaeftigt = (knopf) => knopf.getAttribute('aria-disabled') === 'true';
  function laeuft(knopf, an) {
    const e = knopf.querySelector('[data-t]') || knopf;
    if (an && !e.dataset.ruhe) { e.dataset.ruhe = e.dataset.t; e.dataset.t = 'laeuft'; }
    if (!an && e.dataset.ruhe) { e.dataset.t = e.dataset.ruhe; delete e.dataset.ruhe; }
    e.textContent = t(e.dataset.t);
    if (an) knopf.setAttribute('aria-disabled', 'true'); else knopf.removeAttribute('aria-disabled');
  }
  /* Gescheiterter Rückzug: Der Titel sagt, dass die Zusage noch gilt oder die Antwort unklar ist; die Meldung steht gleich unter dem Titel. '' stellt die Absage wieder her. */
  let absageFehler = '';
  function zeigeAbsageFehler(meldung) {
    absageFehler = meldung;
    const unklar = !!(stand.gesendet && stand.gesendet.unklar);
    $('absage-fehler').textContent = meldung ? t(unklar ? 'absage.fehler.unklar' : 'absage.fehler', { fehler: mundart(meldung) }) : ''; $('absage-fehler').hidden = !meldung;
    $('absage').classList.toggle('absage--offen', !!meldung);
    [['absage-ueber', 'absage.ueber'], ['ta', 'absage.titel']].forEach(([id, k]) => { $(id).dataset.t = !meldung ? k : k + (unklar && id === 'ta' ? '.unklar' : '.offen'); $(id).textContent = t($(id).dataset.t); });
  }
  /* Diese Meldungen kommen von der Datenbank selbst: der Rückzug ist sicher nicht gespeichert. Bei allem anderen (Netz weg, Zeitlimit, Fehler 5xx) kann er es sein.
     Dann gilt die Zusage als unklar: «Ja» führt zur Teilnahme und speichert neu (istGesendet), nach dem Neuladen erscheint kein Billett. */
  const sicherAbgelehnt = (m) => /^(Das ging zu schnell|Diese Zusage wurde zu oft|Gerätekennung fehlt|Die Eingabe ist ungültig)|\(Fehler 4\d\d\)/.test(m);
  const ANFRAGE_MS = 12000; /* so lange wartet die Seite auf Rückzug und Verbinden */
  /* Zieht die Zusage dieses Geräts zurück (lokal wie live über KK.zusageZurueckziehen({geraet, name})), die Tafel zählt sie nicht mehr. Gibt '' oder die Meldung
     zurück; dann bleibt die Zusage bestehen. Solange die Anfrage läuft (höchstens ANFRAGE_MS), blättert nichts: weiter(), zurueck() und schiesse() fragen
     ziehtZurueck. Sonst läge die Absage über dem Bild, zu dem man inzwischen gegangen ist. */
  async function zieheZurueck() {
    let fehler = '';
    const zu = (an) => { ziehtZurueck = an; ['zurueck', 'umentscheiden', 'ja', 'nein'].forEach((id) => { $(id).disabled = an; }); laeuft($('weiter'), an); };
    zu(true); $('weiter').classList.remove('ruft');
    const ruf = new AbortController(), uhr = setTimeout(() => ruf.abort(), ANFRAGE_MS);
    const g = stand.gesendet, schonUnklar = !!g.unklar;
    KK.zugesagt.merkeUnklar(g.vorname, true); /* schon vor der Anfrage: wer die Seite jetzt schliesst, kennt die Antwort auch nicht */
    try {
      await KK.zusageZurueckziehen({ geraet: KK.geraet(), name: stand.gesendet.vorname, signal: ruf.signal });
      KK.zugesagt.entfernen(stand.gesendet.vorname);
      stand.gesendet = null; stand.zugesagt = false; stand.direkt = false; emailNoetig = false;
    } catch (e) {
      fehler = e.message;
      g.unklar = schonUnklar || !sicherAbgelehnt(fehler); /* eine spätere Ablehnung klärt den ersten Versuch nicht */
      if (g.unklar) stand.zugesagt = false; else KK.zugesagt.merkeUnklar(g.vorname, false);
    }
    clearTimeout(uhr); zu(false);
    zeigeAbsageFehler(fehler);
    return fehler;
  }
  async function zeigeAbsage() {
    if (ziehtZurueck) return; /* Doppeltipp oder Selbstlauf, solange der Rückzug läuft: eine Anfrage genügt */
    /* Wer nach einer Zusage Nei wählt, zieht die Zusage zurück. Klappt es nicht (zum Beispiel zu schnell), sagt es die Absage-Seite freundlich. */
    if (stand.gesendet) await zieheZurueck(); else zeigeAbsageFehler('');
    if (!$('absage-name').value) $('absage-name').value = $('vorname').value.trim() || KK.merkName.lesen().vorname;
    absageStand(true); /* Vasco 2026-12-02: «hier muss ich gleich den Namen haben (ohne Mail)», auch nach einer zurückgezogenen Zusage */
    $('s4').hidden = true; $('absage').hidden = false; $('absage').scrollTop = 0;
    $('weiter').disabled = true; fuss(); reserviere();
    const h = $('ta'); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  /* Absage ohne vorherige Zusage (Runde 3, Punkt 15, Vasco 2026-12-01): wer mag, schickt sie mit dem Vornamen ab. Freiwillig, ohne E-Mail, nur über KK.absageSpeichern
     (im Entwurf lokal). Wer vorher zugesagt hatte, sieht das Feld nicht: dort zieht das Nei die Zusage zurück. Der Vorname erscheint nur über textContent. */
  let absageGesendet = KK.absage ? KK.absage.eigene() : '';
  function absageStand(zeigen) {
    const kann = typeof KK.absageSpeichern === 'function' && zeigen, fertig = !!absageGesendet && !stand.gesendet; /* mit einer Zusage gilt keine Absage */
    $('absageform').hidden = !kann || fertig;
    const d = $('absage-danke'); d.hidden = !(kann && fertig); d.textContent = absageGesendet ? t('absage.danke', { name: absageGesendet }) : '';
    $('absage-spiel').hidden = !(kann && fertig); /* A-689: spielen nur mit Namen */
  }
  $('absage-name').addEventListener('input', () => { if ($('absage-name').hasAttribute('aria-invalid')) feldFehler('absage-name', 'absage-name-fehler', pruefeName($('absage-name').value)); });
  $('absageform').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const v = $('absage-name').value.trim(), f = pruefeName(v);
    feldFehler('absage-name', 'absage-name-fehler', f);
    if (f) { $('absage-name').focus(); return; }
    const knopf = $('absage-senden'); if (beschaeftigt(knopf)) return; laeuft(knopf, true);
    /* Der Rückzug ist vorhin gescheitert: zuerst ihn nochmals versuchen. Sonst dankte die Seite, und die Zusage zählte weiter. Die Kennung für die Absage
       steht erst danach fest (kennungFuer). */
    if (stand.gesendet && await zieheZurueck()) { laeuft(knopf, false); reserviere(); $('absage').scrollTop = 0; neuStarten($('absage-fehler'), 'ruettelt'); return; }
    try { await KK.absageSpeichern({ geraet: KK.kennungFuer(v), name: v }); absageGesendet = v; absageStand(true); reserviere(); $('absage-spiel').scrollIntoView({ block: 'nearest', behavior: reduziert() ? 'auto' : 'smooth' }); } /* A-689: der Knopf zum Spiel kommt ins Bild */
    catch (e) { feldFehler('absage-name', 'absage-name-fehler', mundart(e.message)); }
    laeuft(knopf, false);
  });
  $('ja').addEventListener('click', () => schiesse('ja'));
  $('nein').addEventListener('click', () => schiesse('nein'));
  $('umentscheiden').addEventListener('click', zurueck);
  $('absage-spielen').addEventListener('click', () => { if (!absageGesendet) return; ausser = true; zeige(BILD.spiel); });

  /* ---------------- Bild 5: Teilnahme, zweiter Teil: Wen nimmsch mit ---------------- */
  /* Namen der Begleiter: Felder mit «+ no öpper», freiwillig, nur Vorname, nie eine E-Mail. Die Anzahl ergibt sich aus den ausgefüllten Vornamen. */
  const felder = [];
  const MAX = MAX_BEGLEITUNG;
  let feldNr = 0;
  const begleiterFehler = () => felder.some((f) => /[|]/.test(f.input.value)) ? t('beg.pipe') : '';
  function aktualisiereBegleitung() {
    stand.begleitung = felder.map((f) => f.input.value.trim()).filter(Boolean);
    stand.personen = 1 + stand.begleitung.length;
    $('begleiter-fehler').textContent = begleiterFehler();
    sperreTeilnahme();
    stand.zugesagt = istGesendet();
    if (idx === BILD.teil) { aktualisiereWeiter(); fuss(); }
  }
  /* Nach dem Abschicken bleibt die Teilnahme offen: Name ändern und Personen hinzufügen geht, «Zuesag abschicke» ersetzt dieselbe Zusage. */
  function sperreTeilnahme() {
    const zu = false; /* Ändern nach dem Abschicken gilt lokal und live (Vertrag A-291.8); die Sperre fällt weg */
    $('vorname').disabled = zu;
    felder.forEach((f) => { f.input.disabled = zu; f.zeile.querySelector('button').disabled = zu; });
    $('mehr').disabled = zu || felder.length >= MAX;
    $('teil-gesendet').hidden = !stand.gesendet || !!stand.gesendet.unklar;
  }
  function feldBauen(wert, fokus) {
    const i = ++feldNr;
    const z = document.createElement('div'); z.className = 'begleiter__zeile';
    z.innerHTML = '<div class="feld feld--breit"><span class="feld__eingabe"><input type="text" maxlength="30" autocomplete="off"><label></label></span></div><button class="btn btn--zwei btn--symbol" type="button" aria-label="' + t('beg.weg1@aria-label') + '"><svg class="symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>';
    const inp = z.querySelector('input'), lab = z.querySelector('label'), weg = z.querySelector('button');
    inp.id = 'beg-' + i; lab.setAttribute('for', inp.id); inp.value = wert || '';
    const rest = () => { const n = felder.findIndex((f) => f.zeile === z); lab.textContent = t('beg.feld', { n: n + 1 }) + ' '; const m = document.createElement('span'); m.className = 'feld__frei'; m.textContent = t('feld.freiwillig'); lab.appendChild(m); weg.setAttribute('aria-label', t('beg.weg', { n: n + 1 })); };
    /* Nur beim Tippen auswerten, nie erst beim Verlassen des Felds: Eine Änderung der Seite beim Blur verschob in WebKit die Seite mitten
       im Tipp auf «+ no öpper», der Tipp ging verloren. */
    inp.addEventListener('input', () => aktualisiereBegleitung());
    weg.addEventListener('click', () => { const n = felder.findIndex((f) => f.zeile === z); felder.splice(n, 1); z.remove(); felder.forEach((f) => f.rest()); aktualisiereBegleitung(false); $('mehr').focus({ preventScroll: true }); });
    felder.push({ zeile: z, input: inp, rest });
    $('begleiter').appendChild(z); felder.forEach((f) => f.rest());
    if (!reduziert()) z.animate([{ opacity: 0, transform: 'translateY(-.5rem) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' });
    if (fokus) {
      inp.focus({ preventScroll: true });
      /* Das neue Feld steht oberhalb von «+ no öpper» (Vasco 2026-11-30); Feld und Knopf rollen zusammen in die Sicht. */
      const knopf = $('mehr').closest('p') || $('mehr');
      (knopf.scrollIntoViewIfNeeded ? knopf.scrollIntoViewIfNeeded(false) : knopf.scrollIntoView({ block: 'nearest' }));
      z.scrollIntoView({ block: 'nearest' });
    }
    return inp;
  }
  function fuelleBegleitung(namen) {
    felder.splice(0).forEach((f) => f.zeile.remove());
    (namen || []).forEach((n) => feldBauen(n, false));
    aktualisiereBegleitung(false);
  }
  $('mehr').addEventListener('click', () => { if (felder.length >= MAX) return; feldBauen('', true); aktualisiereBegleitung(false); });
  $('begleitform').addEventListener('submit', (ev) => { ev.preventDefault(); weiter(); });

  /* Die Zusage speichern (auf der Teilnahme, vor dem Spiel). Ein Weg lokal und live: dasselbe Gerät ersetzt seine Zusage, es entsteht keine zweite.
     Die E-Mail geht nur in diesen Aufruf. Ist das Feld leer (Ändern nach dem Neuladen), bleibt die gespeicherte Adresse stehen. */
  async function sende() {
    const knopf = $('senden'); knopf.disabled = true; $('senden-fehler').textContent = '';
    const id = KK.kennungFuer(stand.vorname), mail = $('email').value.trim();
    /* Name oder E-Mail gehört schon zu einer anderen Zusage: Fehler am Feld, darunter der Weg zurück ins Profil (wiederStand). */
    const gesperrt = (feldId) => {
      knopf.disabled = false;
      if (feldId === 'vorname') nameVergeben = schluessel(stand.vorname); else emailVergeben = schluessel(mail);
      feldFehler(feldId, feldId === 'vorname' ? 'name-fehler' : 'email-fehler', t(feldId === 'vorname' ? 'name.vergeben' : 'email.vergeben'));
      $(feldId).focus(); neuStarten($(feldId).closest('.feld'), 'ruettelt'); reserviere(); return false;
    };
    /* Frage 4 (Vasco 2026-12-02): ein Vorname, den schon ein anderes Gerät zugesagt hat, ist gesperrt; der Hinweis steht rot am Feld. */
    try { if (KK.nameFrei && !(await KK.nameFrei({ geraet: id, name: stand.vorname }))) throw new Error('Dieser Name ist schon vergeben.'); } catch (e) { if (e.message === 'Dieser Name ist schon vergeben.') return gesperrt('vorname'); }
    try {
      await KK.zusageSpeichern({ geraet: id, name: stand.vorname, email: mail || undefined, begleitung: stand.begleitung, mitglied: $('mitglied').checked, sprache: T.sprache() });
    } catch (e) {
      if (e.message === 'Dieser Name ist schon vergeben.') return gesperrt('vorname');
      if (e.message === 'Diese E-Mail ist schon angemeldet.') return gesperrt('email');
      knopf.disabled = false;
      if (e.message === 'Die Zusage braucht eine E-Mail.') {
        emailNoetig = true; emailStand(); teilStand();
        feldFehler('email', 'email-fehler', pruefeEmail('')); $('email').focus(); neuStarten($('email').closest('.feld'), 'ruettelt'); reserviere(); return false;
      }
      $('senden-fehler').textContent = mundart(e.message); return false;
    }
    knopf.disabled = false; emailVergeben = ''; emailNoetig = false;
    if (stand.gesendet && stand.gesendet.vorname !== stand.vorname) KK.zugesagt.entfernen(stand.gesendet.vorname);
    stand.gesendet = { vorname: stand.vorname, begleitung: stand.begleitung.slice(), id, emailFeld: mail.toLowerCase(), mitglied: $('mitglied').checked };
    stand.direkt = true; stand.zugesagt = true; absageGesendet = ''; /* wer zusagt, hat nicht mehr abgesagt (daten.js löscht die Absage des Geräts) */
    KK.zugesagt.setzen(stand.vorname, stand.personen, stand.begleitung, id, $('mitglied').checked); /* Vorname, Zahl, Begleiter, Id, Mitglied; keine E-Mail */
    emailStand(); sperreTeilnahme();
    return true;
  }

  /* ---------------- Schon angemeldet: mit dem Vornamen zurück ins Profil (A-291.19, Vasco 2026-12-24) ----------------
     Ein Fenster für alle drei Einstiege (Start, «Name vergeben», «E-Mail vergeben»). Nach Erfolg gilt derselbe Stand wie nach dem Neuladen
     (ladeEigene), dann erscheint das Billett. Die Namen erscheinen nur über textContent und value. */
  const wiederFenster = $('wieder-fenster');
  let wiederFehler = '', wiederRuf = null; /* AbortController der laufenden Anfrage */
  const wiederAbbrechen = () => { const r = wiederRuf; wiederRuf = null; if (r) r.abort(); };
  wiederFenster.addEventListener('close', () => { if (!wiederFenster.open) wiederAbbrechen(); });
  function zeigeWiederFehler(schluesselText) {
    wiederFehler = schluesselText;
    feldFehler('wieder-name', 'wieder-fehler', schluesselText ? t(schluesselText, { max: NAME_MAX }) : '');
    $('wieder-neu').hidden = schluesselText !== 'wieder.unbekannt';
  }
  function oeffneWieder(knopf, name) {
    if (sendet) return;
    knopf.focus({ preventScroll: true }); /* Safari gibt einem angetippten Knopf keinen Fokus; so kehrt er beim Schliessen hierher zurück */
    wiederAbbrechen(); laeuft($('wieder-senden'), false);
    $('wieder-name').value = name || ''; zeigeWiederFehler('');
    wiederFenster.showModal(); $('wieder-name').focus();
  }
  function profilUebernehmen(z) {
    const alt = KK.zugesagt.eigene(); if (alt) KK.zugesagt.entfernen(alt.vorname);
    KK.zugesagt.setzen(z.vorname, 1 + z.begleitung.length, z.begleitung, KK.geraet(), z.mitglied);
    KK.merkName.setzen(z.vorname, '');
    nameVergeben = ''; emailVergeben = ''; emailNoetig = false; absageGesendet = ''; ausser = false; vomSchluss = false; neinTor = false;
    ladeEigene(); tfczHaken();
    /* Felder der Teilnahme: der Stand des Profils ersetzt, was hier schon getippt war. */
    $('vorname').value = z.vorname; $('email').value = ''; $('senden-fehler').textContent = '';
    fuelleBegleitung(z.begleitung); stand.felderGefuellt = true;
    feldFehler('vorname', 'name-fehler', ''); feldFehler('email', 'email-fehler', ''); emailStand();
  }
  $('wieder').addEventListener('click', (e) => oeffneWieder(e.currentTarget, ''));
  $('name-wieder').addEventListener('click', (e) => oeffneWieder(e.currentTarget, $('vorname').value.trim()));
  $('email-wieder').addEventListener('click', (e) => oeffneWieder(e.currentTarget, '')); /* der getippte Name ist hier frei, also sicher nicht der gesuchte */
  $('wieder-zu').addEventListener('click', () => wiederFenster.close());
  $('wieder-name').addEventListener('input', () => { if (wiederFehler) zeigeWiederFehler(''); });
  $('wieder-neu').addEventListener('click', () => {
    const name = $('wieder-name').value.trim();
    wiederFenster.close();
    if (idx === BILD.teil) return;
    if (!$('vorname').value) $('vorname').value = name;
    zeige(BILD.teil);
  });
  $('wieder-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const knopf = $('wieder-senden'), name = $('wieder-name').value.trim();
    if (beschaeftigt(knopf)) return;
    const melde = (f) => { zeigeWiederFehler(f); $('wieder-name').focus(); neuStarten($('wieder-name').closest('.feld'), 'ruettelt'); };
    if (!name) { melde('name.fehlt'); return; }
    if (name.length > NAME_MAX) { melde('name.lang'); return; }
    laeuft(knopf, true);
    /* Der Kandidat wird erst zur Kennung dieses Geräts, wenn die Antwort da und das Fenster noch offen ist. Sonst (Esc, Kreuz, Netz weg, 12 s ohne
       Antwort, neu geladen) verfällt er, auch wenn die Datenbank ihn schon verbunden hat: man bleibt, wo man war. */
    const ruf = wiederRuf = new AbortController(), kandidat = KK.neueKennung();
    const uhr = setTimeout(() => ruf.abort(), ANFRAGE_MS);
    let z = null, fehler = 'wieder.unbekannt';
    try { z = await KK.profilVerbinden({ geraet: kandidat, name, bisher: KK.kennungFuer(name), signal: ruf.signal }); }
    catch (e) { const f = FEHLER[e.message]; fehler = f === 'fe.schnell' ? 'wieder.zuviel' : f === 'fe.verbindung' || f === 'wieder.belegt' || f === 'fe.geraet' ? f : 'wieder.fehler'; }
    clearTimeout(uhr);
    if (ruf !== wiederRuf || !wiederFenster.open) return;
    wiederRuf = null;
    laeuft(knopf, false);
    if (!z) { melde(fehler); return; }
    KK.geraetUebernehmen(kandidat);
    profilUebernehmen(z);
    wiederFenster.close(); /* zuerst schliessen: close() gibt den Fokus an den Knopf zurück, zeige() setzt ihn danach auf den Titel */
    zeige(BILD.schluss, true, true); /* still wie beim Direktstart: kein Gleiten, kein Fokusrahmen am Titel */
  });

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
  function artWaehlen(zaehler, extra) { /* extra = Stufe: mehr Töggelibälle, je schneller es wird */
    if (zaehler < 3) return SPIEL.ARTEN[0];
    let r = Math.random() * (gewichtSumme + extra);
    for (const a of SPIEL.ARTEN) { r -= a.gewicht + (a.minus ? extra : 0); if (r < 0) return a; }
    return SPIEL.ARTEN[0];
  }
  /* Rundenplan (A-691, Vasco 2026-12-08: «Okay, Verteilung einbauen.»): Jede Runde steht beim Start fest (Zeit in ms und Ballonart).
     Fehlerlos (alle guten Ballone, kein roter) gibt jeder Plan 200 bis 300 Punkte her. Nach BIS kommt kein Ballon mehr, er wäre kaum noch zu treffen
     und zählte sonst über den Planwert hinaus. Starke Runden: Zielwert gleichmässig aus 250 bis 300; die guten Ballone eines gewürfelten Plans
     werden in der Art auf- oder abgestuft (Zeiten, Anzahl und rote Ballone bleiben). STARK_ANTEIL so gewählt, dass samt den natürlich starken
     Plänen etwa jeder 30. mindestens 250 hergibt; gemessen mit tests/verteilung.mjs. */
  const PLAN = { BIS: 19800, MIN: 200, MAX: 300, STARK: 250, STARK_ANTEIL: 0.019 };
  const LEITER = ['p1', 'p2', 'p3', 'p5', 'p8'];
  const planWert = (plan) => plan.reduce((s, e) => s + Math.max(0, artVon(e.typ).wert), 0);
  function wuerfeln() {
    const plan = SPIEL.VASCO_ZEITEN.map((s) => ({ t: s * 1000, typ: 'vasco' }));
    for (let ms = 0, n = 0; ms < PLAN.BIS; n += 1) {
      const s = Math.min(SPIEL.STUFE_MAX, Math.floor(ms / 1000 / SPIEL.STUFE_SEKUNDEN));
      plan.push({ t: ms, typ: artWaehlen(n, s).typ });
      ms += zwischen(SPIEL.SPAWN_MIN, SPIEL.SPAWN_MAX) / (1 + SPIEL.TEMPO_JE_STUFE * s);
    }
    return plan.sort((a, b) => a.t - b.t);
  }
  function starkerPlan() {
    const ziel = PLAN.STARK + wahl(PLAN.MAX - PLAN.STARK + 1);
    for (;;) {
      const plan = wuerfeln();
      const gute = plan.filter((e) => LEITER.includes(e.typ)).slice(3); /* die ersten drei bleiben p1 */
      for (let rest = ziel - planWert(plan); ;) {
        if (!rest) return plan;
        const richtung = Math.sign(rest);
        /* nur Schritte, die nicht über das Ziel hinausgehen */
        const passend = gute.map((e) => {
          const neu = LEITER[LEITER.indexOf(e.typ) + richtung];
          const d = neu ? artVon(neu).wert - artVon(e.typ).wert : 0;
          return { e, neu, d };
        }).filter((k) => k.neu && Math.abs(k.d) <= Math.abs(rest));
        if (!passend.length) break; /* Ziel mit diesem Plan nicht erreichbar: neu würfeln */
        const k = passend[wahl(passend.length)];
        k.e.typ = k.neu; rest -= k.d;
      }
    }
  }
  function planen() {
    if (Math.random() < PLAN.STARK_ANTEIL) return starkerPlan();
    for (;;) {
      const plan = wuerfeln(), w = planWert(plan);
      if (w >= PLAN.MIN && w <= PLAN.MAX) return plan;
    }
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
  function spielBallon(art) {
    /* Der Kopf-Ballon kommt immer; alle anderen nur, solange weniger als GLEICHZEITIG im Feld sind. false = kein Platz. */
    if (!lauf || (art.typ !== 'vasco' && feld.querySelectorAll('.ballon:not(.platzt)').length >= SPIEL.GLEICHZEITIG)) return false;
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
    return true;
  }
  /* Spawnt aus dem Plan, gemessen ab t0, höchstens ein Ballon je Aufruf. Überfällige (Hänger, Rückkehr in den Tab) folgen einzeln im
     NACHHOL_ABSTAND; bei vollem Feld wartet der Ballon, er fällt nicht weg (A-691). */
  function spielNaechster() {
    if (!lauf) return;
    const ms = performance.now() - lauf.t0;
    const e = lauf.plan[lauf.naechster];
    let warte = e.t - ms, spaet = false;
    if (warte <= 0) {
      if (spielBallon(artVon(e.typ))) {
        lauf.naechster++;
        if (lauf.naechster >= lauf.plan.length) return;
        spaet = -warte > 25; /* mehr als das übliche Timer-Zittern: noch am Nachholen */
        warte = lauf.plan[lauf.naechster].t - ms;
      } else warte = 0;
      if (warte <= 0 || spaet) warte = Math.max(warte, SPIEL.NACHHOL_ABSTAND);
    }
    lauf.spawn = setTimeout(spielNaechster, warte);
  }
  function spielStarten() {
    if (lauf) return;
    const plan = planen();
    lauf = { punkte: 0, rest: SPIEL.DAUER, geplatzt: 0, weggesprengt: 0, stufe: 0, plan, naechster: 0, t0: performance.now() };
    feld.classList.toggle('ruhig', reduziert());
    feld.textContent = '';
    $('spiel-intro').hidden = true; $('hud').hidden = false; feld.hidden = false; fuss(); reserviere();
    hudAktualisieren();
    feld.focus({ preventScroll: true });
    lauf.uhr = setInterval(() => {
      lauf.rest = SPIEL.DAUER - (performance.now() - lauf.t0) / 1000;
      hudAktualisieren();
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
    feld.textContent = ''; fuss();
    if (l.punkte > 0) KK.punkteSpeichern({ name: spielerName().vorname, punkte: l.punkte, geraet: KK.geraet() }).catch((e) => { abbruchFehler = t('erg.abbruch', { fehler: mundart(e.message) }); });
  }
  /* Kopf der Rangliste (Runde 3): ein Satz mit der Punktzahl in einer Schriftgrösse, die Zahl in der Signalfarbe. Kein Urteil mehr («Starki Rundi»). */
  function ergebnisTexte() {
    const letztes = stand.letzte;
    if (!letztes) return;
    const teile = t('erg.satz').split('{n}');
    $('erg-vor').textContent = teile[0]; $('erg-zahl').textContent = String(letztes.punkte); $('erg-nach').textContent = teile[1] || '';
  }
  async function spielEnde(grund) {
    if (!lauf) return;
    const l = lauf; lauf = null;
    clearInterval(l.uhr); clearTimeout(l.spawn);
    feld.querySelectorAll('.ballon').forEach((b) => b.remove());
    $('hud').hidden = true; feld.hidden = true;
    $('hud-balken').value = SPIEL.DAUER;
    let fehler = '';
    try { await KK.punkteSpeichern({ name: spielerName().vorname, punkte: l.punkte, geraet: KK.geraet() }); } catch (e) { fehler = mundart(e.message); }
    stand.gespielt = true;
    stand.letzte = { grund, punkte: l.punkte, fehler: [abbruchFehler, fehler ? t('erg.nichtGespeichert', { fehler }) : ''].filter(Boolean).join(' ') };
    abbruchFehler = '';
    /* Nach der Runde ist man fertig: weiter zur Rangliste. */
    if (idx === BILD.spiel) zeige(BILD.rang);
  }
  /* Rangliste: die besten 10 Gäste, die kommen (A-689: dazu usser Konkurränz ab den Punkten des 10.), beste zuerst, in einem festen Bereich
     (etwa 8 Einträge sichtbar, der Rest scrollt). Live und lokal gleich; lokal (nur ?daten=lokal) liefert daten.js erfundene Beispiele mit,
     jeder mit «Beispiel» markiert. A-690: wer nicht in der Liste steht, sieht unter «···» die eigene Zeile mit echtem Platz und bester Runde;
     unter der eigenen Zeile steht der Abstand zum Platz darüber (nicht bei Platz 1 und nicht usser Konkurränz). */
  const rangHinweis = () => { if ($('rang-hinweis').dataset.fehler) return; $('rang-hinweis').textContent = t('rang.hinweis'); };
  /* Eine Zeile der Rangliste; abstand = Punkte, die zum Platz darüber fehlen (oder null). */
  function rangZeile(ol, e, meiner, abstand) {
    const li = document.createElement('li'); if (meiner) li.className = 'ich';
    if (!e.wertung) li.classList.add('usser');
    li.innerHTML = '<span class="platz"></span><span class="name"><span class="n"></span></span><span class="pkt"></span>';
    li.querySelector('.platz').textContent = e.wertung ? String(e.platz) : '';
    li.querySelector('.n').textContent = e.name + (meiner ? ' ' + t('rang.du') : '');
    if (!e.wertung) { const b = document.createElement('span'); b.className = 'ausser'; b.textContent = t('rang.ausser'); li.querySelector('.name').appendChild(b); }
    if (e.beispiel) { const b = document.createElement('span'); b.className = 'beispiel'; b.textContent = t('rang.beispiel'); li.querySelector('.name').appendChild(b); }
    if (abstand !== null && abstand > 0) {
      li.classList.add('mit-abstand');
      const b = document.createElement('span'); b.className = 'abstand';
      b.textContent = t(abstand === 1 ? 'rang.abstand1' : 'rang.abstand', { n: abstand, p: e.platz - 1 });
      li.querySelector('.name').appendChild(b);
    }
    li.querySelector('.pkt').textContent = e.punkte + ' ' + t('erg.punkt');
    ol.appendChild(li);
    return li;
  }
  async function zeigeRang() {
    let liste = [];
    try { liste = await KK.rangliste(); } catch (e) { $('rang-hinweis').textContent = mundart(e.message); }
    /* A-689: wertung false heisst usser Konkurränz (Gerät ohne aktuelle Zusage). Fehlt das Feld (alte Antwort), zählt die Runde. */
    const roh = liste.map((e) => ({ name: String(e.name), punkte: Number(e.punkte), wertung: e.wertung !== false, beispiel: e.beispiel === true }));
    roh.sort((a, b) => b.punkte - a.punkte || (a.beispiel ? 1 : 0) - (b.beispiel ? 1 : 0));
    /* Derselbe Name nur einmal je Wertung (Vasco 2026-12-07, A-689); die Datenbank filtert auch. Ein Beispiel verdeckt keinen echten Namen. */
    const je = new Map();
    const alle = roh.filter((e) => { const k = schluessel(e.name) + '|' + e.wertung + '|' + e.beispiel, n = (je.get(k) || 0) + 1; je.set(k, n); return n <= JE_NAME; });
    const name = spielerName().vorname, ich = schluessel(name);
    const ol = $('rangliste'); ol.textContent = '';
    /* Plätze zählen nur gewertete Runden; usser Konkurränz steht ohne Nummer dazwischen. */
    let platz = 0;
    alle.forEach((e) => { e.platz = e.wertung ? ++platz : 0; });
    const punkteAuf = (p) => { const x = alle.find((e) => e.wertung && e.platz === p); return x ? x.punkte : null; };
    let eigeneDa = false;
    alle.filter((e) => !e.wertung || e.platz <= RANGLISTE_STELLEN).slice(0, 20).forEach((e) => {
      const meiner = !e.beispiel && schluessel(e.name) === ich && e.wertung === !ausser;
      if (meiner) eigeneDa = true;
      const ueber = meiner && e.wertung && e.platz > 1 ? punkteAuf(e.platz - 1) : null;
      rangZeile(ol, e, meiner, ueber === null ? null : ueber - e.punkte + 1);
    });
    /* A-690: steht die eigene beste Runde nicht in der Liste, kommt sie unter «···» dazu. Fällt die Abfrage aus, bleibt die Liste, wie sie ist. */
    if (!eigeneDa && ich && KK.eigenerPlatz) {
      let mein = null;
      try { mein = await KK.eigenerPlatz({ geraet: KK.geraet(), name }); } catch (_) { mein = null; }
      if (mein && mein.wertung === !ausser && !ol.querySelector('li.ich')) {
        if (ol.children.length) {
          const l = document.createElement('li'); l.className = 'luecke'; l.setAttribute('aria-hidden', 'true'); l.textContent = '···'; ol.appendChild(l);
        }
        const e = { name, punkte: mein.punkte, wertung: mein.wertung, platz: mein.platz || 0, beispiel: false };
        rangZeile(ol, e, true, mein.wertung && mein.platz > 1 && mein.darueber !== null ? mein.darueber - mein.punkte + 1 : null);
      }
    }
    if (!ol.children.length) { const li = document.createElement('li'); li.textContent = t('rang.leer'); ol.appendChild(li); }
    /* Platz 1 (Vasco 2026-12-02): nur gegen die echte Rangliste, nie gegen die Beispiele der Vorschau; nur für die eigene, gespeicherte Runde vor der Frist. */
    const l1 = stand.letzte, top = liste.find((e) => e.wertung !== false); /* A-689: Platz 1 nur unter Gästen, die kommen */
    $('erg-erster').hidden = !(!ausser && l1 && l1.punkte > 0 && !l1.fehler && !fristVorbei() && top && schluessel(String(top.name)) === ich && Number(top.punkte) === l1.punkte);
    rangHinweis();
    $('rang').hidden = false;
    /* Die eigene Runde steht sichtbar im Bereich, auch wenn sie weiter unten liegt. */
    const letztes = stand.letzte;
    const meine = letztes ? Array.from(ol.querySelectorAll('li.ich')).find((li) => li.querySelector('.pkt').textContent.startsWith(letztes.punkte + ' ')) || ol.querySelector('li.ich') : null;
    if (meine) ol.scrollTop = Math.max(0, meine.offsetTop - ol.clientHeight / 2 + meine.offsetHeight / 2);
  }
  /* Spielername: der Name der Teilnahme (nur Vorname, wie in der Datenbank). */
  const spielerName = () => ({ vorname: ausser ? absageGesendet : stand.vorname || $('vorname').value.trim() });
  /* Rangliste: Ergebnis der letzten Runde (falls gespielt) und die Liste. Die Zeilen stehen sofort da, die Liste füllt sich danach. */
  async function zeigeRangBild() {
    const l = stand.letzte;
    $('ergebnis').hidden = !l;
    ergebnisTexte(); fristTexte(); $('erg-fehler').textContent = l ? l.fehler || '' : '';
    $('rang').hidden = false; rangHinweis();
    await zeigeRang();
    if (idx !== BILD.rang) return;
    reserviere();
    bilder[BILD.rang].scrollTop = 0;
    if (l && l.punkte > 0 && !l.fehler && !l.gefeiert) { l.gefeiert = true; feiern(l.punkte >= 40 ? 'gross' : 'klein', $('ergebnis')); }
  }
  /* Frist des Preises (Runde 3, Punkt 14, Vasco 2026-12-01): Runden bis 28. Januar 2027, 23:59 zählen (KK.fristVorbei, bei jedem Aufruf gegen die Uhr geprüft).
     Die Frist steht klein auf der Einleitung und bei der Rangliste. Danach sagt dieselbe Zeile, dass die Rangliste zu ist, und das Versprechen verschwindet von der Einleitung;
     das Spiel bleibt spielbar, daten.js speichert die Runde nicht mehr. */
  const fristVorbei = () => !!(KK.fristVorbei && KK.fristVorbei());
  function fristTexte() {
    const zu = fristVorbei(), text = t(zu ? 'frist.vorbei' : 'frist.gilt');
    $('intro-frist').textContent = ausser && !zu ? t('ausser.intro') : text; /* A-689 */
    /* Vasco 2026-12-02: «dieser satz entfernen» (Frist bei der Rangliste); nach der Frist steht dort weiter, dass die Rangliste zu ist. */
    $('rang-frist').textContent = zu ? text : ''; $('rang-frist').hidden = !zu;
    document.querySelector('.intro__preis').hidden = zu || ausser;
    story.classList.toggle('frist-vorbei', zu);
  }
  /* Zuerst die Einleitung mit «Abgmacht» in der Mitte der Seite; die Runde startet erst auf diesen Knopf (Vasco 2026-11-30). Die Einleitung lässt sich nicht überspringen (Runde 3).
     «Nomal spiele» startet die Runde ohne die Einleitung. */
  function zeigeSpielStart() {
    spielAbbrechen();
    stand.letzte = null;
    feld.hidden = true; $('hud').hidden = true;
    fristTexte();
    $('spiel-intro').hidden = false;
  }
  $('abgmacht').addEventListener('click', () => { if (idx === BILD.spiel && !lauf) spielStarten(); });
  const nomal = () => { zeige(BILD.spiel); spielStarten(); };
  $('nochmal').addEventListener('click', nomal);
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
    SPIEL, UMKREIS, PLAN, planen, wuerfeln, planWert,
    plan: () => lauf && lauf.plan.map((e) => ({ t: e.t, typ: e.typ })),
    stand: () => lauf && { punkte: lauf.punkte, rest: lauf.rest, weggesprengt: lauf.weggesprengt },
    aufstellen(liste) {
      if (!lauf) return [];
      clearTimeout(lauf.spawn); feld.textContent = '';
      return liste.map((e) => {
        const b = ballonBauen(artVon(e.typ)), w = e.w || 60;
        b.style.setProperty('--w', w + 'px'); b.style.animation = 'none'; b.style.bottom = 'auto';
        b.style.marginBottom = '0'; b.style.left = (e.x - w / 2) + 'px'; b.style.top = (e.y - w * 0.7) + 'px';
        feld.appendChild(b); return b;
      });
    }
  };

  /* ---------------- Bild 8: Schluss ---------------- */
  /* Die Zusage ist schon gespeichert (Teilnahme). Der Schluss dankt, zeigt das Billett (plakat.js), den Kalender und die Zahl der Personen. */
  function zeigeSchluss() { schlussListe(); }
  $('aendern').addEventListener('click', () => { vomSchluss = true; zeige(BILD.teil); });
  /* Nur die Zahl der Personen (Zusagen plus Begleiter); Namen zeigt die Seite nicht. */
  let letztePersonen = null;
  /* «Danke, <Name>, für dini Aamäldig.» (Vasco 2026-12-01); ohne Namen derselbe Satz ohne Anrede. */
  function merci() { const n = (stand.gesendet && stand.gesendet.vorname) || stand.vorname; return n ? t('schluss.merci', { name: n }) : t('schluss.merci0'); }
  async function schlussListe() {
    $('schluss-merci').textContent = merci();
    let personen = 0, fehler = '';
    try { personen = await KK.personenZaehlen(); } catch (e) { fehler = mundart(e.message); }
    letztePersonen = personen; $('tafel-text').textContent = t(personen === 1 ? 'tafel.eine' : 'tafel.viele');
    $('tafel-hinweis').textContent = fehler;
    $('tafel-zahl').textContent = String(personen);
  }
  $('nomal-spiele').addEventListener('click', nomal);
  /* Wiitersäge: Link kopieren und WhatsApp mit Link und kurzer Nachricht öffnen. */
  $('wiitersaege').addEventListener('click', () => {
    const url = T.adresse();
    const text = t('wa.text', { url });
    try { navigator.clipboard.writeText(url).catch(() => {}); } catch (_) { /* Kopieren nicht möglich, WhatsApp öffnet trotzdem */ }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });

  /* ---------------- Käsekick: die Fotos laufen von selbst (Runde 11, neu gebaut) ----------------
     Vorher verschob eine WAAPI-Animation auf transform einen breiten Zug in der Bahn. WebKit am iPhone malte dann nur das erste Bild; alles rechts von etwa 1030 Gerätepixeln blieb leer
     (Vasco am echten iPhone, nachgestellt in Playwright WebKit). Jetzt gibt es kein transform und keine Kopien: die Bahn ist ein natürlicher waagrechter Scroll mit scroll-snap.
     Alle 3 s geht sie mit scrollTo({behavior:'smooth'}) ein Bild weiter, am Ende springt sie zum Anfang. Fasst jemand die Bahn an (Finger, Rad, Tastatur, Maus darüber),
     pausiert das Weiterblättern 5 s. Während ein Finger oder Schwung die Bahn bewegt, schreibt das Skript nie scrollLeft.
     Alle Bilder laden sofort (loading="eager", decoding="async"). Bei prefers-reduced-motion läuft nichts von selbst; Wischen und Antippen bleiben. */
  (function marquee() {
    const bahn = $('folge-bahn'), zug = $('folge-zug');
    if (!bahn || !zug) return;
    const PAUSE = 5000; /* ms Pause nach einer Berührung */
    const bilder = Array.from(zug.querySelectorAll('.bilderfolge__bild'));
    bilder.forEach((f) => {
      const im = f.querySelector('img'); if (!im) return;
      im.loading = 'eager'; im.decoding = 'async';
      if (!im.getAttribute('src') && im.dataset.src) im.src = im.dataset.src;
    });
    /* Vasco 2026-12-02: «gleichmässig durchlaufen in einer bestimmten Geschwindigkeit», kein Ruck alle 3 s. Die Bahn gleitet mit TEMPO px/s (requestAnimationFrame,
       Stand als Kommazahl, weil Safari scrollLeft auf ganze Pixel rundet); am Ende springt sie an den Anfang. Ohne scroll-snap, sonst zieht Safari am iPhone zurück. */
    const TEMPO = 28;
    let takt = 0, bis = 0, an = false, pos = 0, zuletzt = 0;
    const maxLinks = () => Math.max(0, bahn.scrollWidth - bahn.clientWidth);
    function schritt(t) {
      takt = 0;
      if (!an || idx !== BILD.kaese || reduziert() || document.querySelector('dialog[open]')) return;
      const dt = zuletzt ? Math.min(100, t - zuletzt) : 0; zuletzt = t;
      if (Date.now() >= bis) {
        if (Math.abs(bahn.scrollLeft - pos) > 2) pos = bahn.scrollLeft; /* jemand hat gewischt: dort weiterfahren */
        pos += TEMPO * dt / 1000;
        if (pos >= maxLinks() - 0.5) pos = 0;
        bahn.scrollLeft = pos;
      }
      takt = requestAnimationFrame(schritt);
    }
    const pause = () => { bis = Date.now() + PAUSE; };
    ['pointerdown', 'touchstart', 'touchmove', 'wheel', 'focusin', 'keydown'].forEach((e) => bahn.addEventListener(e, pause, { passive: true }));
    ['touchend', 'pointerup', 'pointercancel', 'touchcancel'].forEach((e) => bahn.addEventListener(e, pause, { passive: true }));
    bahn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pause(); });
    bahn.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pause(); }, { passive: true });
    bahn.dataset.marquee = '1';
    window.__marquee = {
      bahn,
      laeuft: () => an && !!takt,
      start() { an = true; pos = bahn.scrollLeft; zuletzt = 0; if (!reduziert() && !takt) takt = requestAnimationFrame(schritt); },
      stopp() { an = false; cancelAnimationFrame(takt); takt = 0; },
      neu() { bahn.scrollTo({ left: 0, behavior: 'auto' }); bis = 0; this.stopp(); this.start(); } /* Käsekick erscheint: von vorn */
    };
    if (idx === BILD.kaese) window.__marquee.start();
  })();

  /* «Meh Infos» (Runde 11, Vasco: «Wenn man auf mehr infos klickt, muss sich die seite nach unten scrollen»): nach dem Öffnen scrollt die Seite so weit, dass der ganze Inhalt sichtbar ist.
     Weich, mit reduzierter Bewegung ohne Gleiten. Beim Schliessen geschieht nichts. */
  /* Vasco 2026-12-02: «So gaht's und was dä Priis isch» scrollt beim Öffnen genauso nach unten. */
  ['meh', 'regeln'].forEach((id) => (function mehInfos() {
    const d = $(id); if (!d) return;
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      const liste = d.querySelector('.punkte') || d;
      requestAnimationFrame(() => requestAnimationFrame(() => liste.scrollIntoView({ block: 'nearest', behavior: reduziert() ? 'auto' : 'smooth' })));
    });
  })());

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
        /* Das zuletzt gesehene Bild steht in der Mitte der Bahn (die Bahn stand still, der Betrachter war offen). */
        ziel.focus({ preventScroll: true });
        if (fig) { const r = fig.getBoundingClientRect(), m = bahn.getBoundingClientRect(); bahn.scrollTo({ left: Math.max(0, bahn.scrollLeft + (r.left + r.width / 2) - (m.left + m.width / 2)), behavior: 'auto' }); }
        /* Mit Tastaturfokus oder bei reduzierter Bewegung bleibt die Bahn stehen, sonst blättert sie weiter. */
        if (window.__marquee) { if (reduziert() || ziel.matches(':focus-visible')) window.__marquee.stopp(); else window.__marquee.start(); }
      }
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

  /* Desktop: neben der Seite im Handyformat steht der QR-Code der aktuellen Adresse, lokal erzeugt (vendor/qrcode-generator). Die Adresse trägt nie Eingaben (kein Name, keine E-Mail). */
  const qrAdresse = () => new URL(T.adresse()).href;
  (function qr() {
    if (!document.documentElement.classList.contains('desktop')) return;
    const adresse = qrAdresse();
    const q = window.qrcode(0, 'M'); q.addData(adresse); q.make();
    const n = q.getModuleCount(), rand = 2; let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + rand) + ' ' + (r + rand) + 'h1v1h-1z';
    $('qr-bild').innerHTML = '<svg viewBox="0 0 ' + (n + 2 * rand) + ' ' + (n + 2 * rand) + '" shape-rendering="crispEdges" aria-hidden="true"><rect width="100%" height="100%" fill="' + (farbe('--k12-creme') || '#F4EDE1') + '"/><path d="' + d + '" fill="' + (farbe('--k12-tinte') || '#121212') + '"/></svg>'; /* QR in den Farben der Palette */
    $('qr-adresse').textContent = adresse;
  })();

  /* ---------------- Sprache ---------------- */
  /* Setzt alle Texte, auch die per Skript gesetzten, in der gewählten Sprache neu. */
  function sprachtexte() {
    T.anwenden(); googleLink(); fristTexte();
    if (absageFehler) zeigeAbsageFehler(absageFehler);
    if (absageGesendet) $('absage-danke').textContent = t('absage.danke', { name: absageGesendet });
    if (vonName) $('von').textContent = t('von', { name: vonName });
    $('nein-text').textContent = t(aufgegeben ? 'zusage.nein2' : 'zusage.nein');
    $('schluss-merci').textContent = merci();
    document.querySelectorAll('#sprachwahl button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sprache === T.sprache())));
    felder.forEach((f) => f.rest());
    const qa = $('qr-adresse'); if (qa.textContent) qa.textContent = qrAdresse();
    ergebnisTexte();
    if (letztePersonen !== null) $('tafel-text').textContent = t(letztePersonen === 1 ? 'tafel.eine' : 'tafel.viele');
    if (!$('rang').hidden) rangHinweis();
    if (idx === BILD.teil) { aktualisiereBegleitung(false); emailStand(); ['vorname', 'email'].forEach((f) => { if ($(f).hasAttribute('aria-invalid')) feldFehler(f, f === 'vorname' ? 'name-fehler' : 'email-fehler', (f === 'vorname' ? pruefeVorname : pruefeEmail)($(f).value)); }); }
    if (wiederFehler) zeigeWiederFehler(wiederFehler);
    if (window.__billett) window.__billett();
    passe();
  }
  /* Titel über die volle Breite (Vasco 2026-11-30: «der Titel geht von links bis ganz nach rechts»): jede Zeile .fit__zeile bekommt die Schriftgrösse,
     bei der sie die Breite ihres Titels genau füllt, höchstens --fit-max (rem). Läuft nach jedem Textwechsel, und ein ResizeObserver ruft es,
     sobald ein Titel sichtbar wird oder seine Breite ändert. */
  function passe(wurzel) {
    const schon = story.classList.contains('misst'); story.classList.add('misst');
    (wurzel ? [wurzel] : Array.from(document.querySelectorAll('.fit'))).forEach((f) => {
      const breite = f.clientWidth; if (!breite) return;
      const cs = getComputedStyle(f), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const max = (parseFloat(cs.getPropertyValue('--fit-max')) || 99) * rem, min = (parseFloat(cs.getPropertyValue('--fit-min')) || 1) * rem;
      if (f.classList.contains('fit--unter')) { /* Unterzeile: höchstens 60 % der Grösse, bei der der Anfang («Das isch es öffentlichs») die Breite füllt, und so klein, dass der ganze Satz in zwei Zeilen passt (Faktor 1.8 der Breite) */
        const z1 = f.querySelector('.fit__zeile'); f.style.whiteSpace = 'nowrap'; f.style.textWrap = 'nowrap'; f.style.fontSize = '100px'; const ein = Array.from(f.querySelectorAll('.fit__zeile, a')); ein.forEach((e) => { e.style.whiteSpace = 'nowrap'; });
        const w1 = z1.getBoundingClientRect().width;
        const ganz = Array.from(f.childNodes).reduce((a, n) => { const r = document.createRange(); r.selectNodeContents(n); return a + r.getBoundingClientRect().width; }, 0); f.style.whiteSpace = ''; f.style.textWrap = ''; ein.forEach((e) => { e.style.whiteSpace = ''; });
        f.style.fontSize = w1 ? (Math.floor(Math.max(min, Math.min(max, 100 * breite / w1 * 0.6, ganz ? 100 * breite * 1.8 / ganz : 99)) * 10) / 10) + 'px' : '';
        return;
      }
      f.querySelectorAll('.fit__zeile').forEach((z) => {
        z.style.fontSize = '100px';
        const w = z.getBoundingClientRect().width; if (!w) { z.style.fontSize = ''; return; }
        const gr = Math.max(min, Math.min(max, 100 * breite / w));
        z.style.fontSize = (Math.floor(gr * 10) / 10) + 'px';
        /* zweiter Schritt: die Breite wächst nicht ganz gleichmässig mit der Grösse, darum einmal nachstellen */
        const w2 = z.getBoundingClientRect().width;
        if (w2 && gr < max && gr > min && Math.abs(w2 - breite) > 1) z.style.fontSize = (Math.floor(Math.max(min, Math.min(max, gr * breite / w2)) * 10) / 10) + 'px';
        /* nie breiter als der Titel (Punkt 17: Bricolage Grotesque läuft bei 320 px sonst 1 bis 2 px über): bis zu drei Mal um das Verhältnis kleiner stellen */
        for (let n = 0; n < 3; n++) { const w3 = z.getBoundingClientRect().width, jetzt = parseFloat(z.style.fontSize); if (!w3 || w3 <= breite + 0.2 || jetzt <= min) break; z.style.fontSize = (Math.floor(Math.max(min, jetzt * breite / w3) * 10) / 10) + 'px'; }
      });
    });
    if (!schon) { void story.offsetHeight; story.classList.remove('misst'); }
  }
  /* Nur wenn sich die Breite geändert hat, und erst im nächsten Bild: so meldet der Browser keine «ResizeObserver loop» (die Höhe des Titels ändert sich durch das Anpassen selbst). */
  if (window.ResizeObserver) {
    const breiten = new WeakMap();
    const ro = new ResizeObserver((l) => l.forEach((e) => { const b = Math.round(e.contentRect.width); if (breiten.get(e.target) === b) return; breiten.set(e.target, b); requestAnimationFrame(() => passe(e.target)); }));
    document.querySelectorAll('.fit').forEach((f) => ro.observe(f));
  }
  window.__passe = passe;
  /* Gleiche Höhe in allen Sprachen: Jeder Textblock und jeder Knopf des sichtbaren Bildes (samt Kopf und Fuss) bekommt die
     grösste Höhe (Knöpfe auch die grösste Breite) der drei Sprachen als Mindestmass. Gemessen wird im selben Bild ohne
     Zwischenbild, darum sieht man nichts davon, und der Sprachwechsel verschiebt danach nichts mehr. */
  const MESS = 'h1, h2, h3, p, li, summary, .btn, label, .titel-start > span, .titel--wo > span, .szene__text > *';
  const BREIT = '.btn, summary'; /* diese Blöcke bekommen auch die grösste Breite der drei Sprachen als Mindestmass */
  function reserviere() {
    const bild = !$('absage').hidden ? $('absage') : bilder[idx];
    const wurzeln = [document.querySelector('.story__kopf'), bild, document.querySelector('.story__fuss')];
    const els = [];
    wurzeln.forEach((w) => w.querySelectorAll(MESS).forEach((e) => { if (!e.closest('svg, .spielfeld, .ballone, .tisch, [hidden], .rangliste, .punkte, .plan, .fit--unter') && getComputedStyle(e).display !== 'inline') els.push(e); })); /* .punkte («Meh Infos») und .plan (De Abig) bleiben aus: reservierte Höhen der längsten Sprache machten die Zeilenabstände ungleich (Vasco 2026-12-01) */
    els.forEach((e) => { e.style.minHeight = ''; if (e.matches(BREIT)) e.style.minWidth = ''; });
    const h = new Map(els.map((e) => [e, 0])), w = new Map(els.map((e) => [e, 0]));
    const aktuell = T.sprache(), nat = new Map();
    story.setAttribute('aria-busy', 'true'); /* Vorleseprogramme überspringen die Messung */
    story.classList.add('misst'); /* ohne Übergänge messen: bei reduzierter Bewegung setzt der Kern auf alles einen Übergang von 0.00001 s, und im selben Bild gälte noch die alte Höhe */
    void story.offsetHeight;
    T.SPRACHEN.forEach((l) => {
      T.probeweise(l); sprachtexte();
      els.forEach((e) => { const k = e.matches(BREIT); const r = e.getBoundingClientRect(); /* Knöpfe ohne Transform messen (Druck, Puls skalieren den Rahmen) */ const hh = k ? e.offsetHeight : r.height; if (l === 'gsw') nat.set(e, hh); h.set(e, Math.max(h.get(e), hh)); w.set(e, Math.max(w.get(e), k ? e.offsetWidth : r.width)); });
    });
    T.probeweise(aktuell); sprachtexte();
    story.classList.add('misst');
    story.removeAttribute('aria-busy');
    window.__leer = els.filter((e) => !e.matches(BREIT) && !e.closest('details:not([open])') && h.get(e) - nat.get(e) > 10).map((e) => ({ n: (e.id || e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 26), gsw: Math.round(nat.get(e)), max: Math.round(h.get(e)) }));
    els.forEach((e) => { e.style.minHeight = h.get(e) + 'px'; if (e.matches(BREIT)) e.style.minWidth = w.get(e) + 'px'; });
    void story.offsetHeight; story.classList.remove('misst');
  }
  window.__reserviere = reserviere;
  document.querySelectorAll('#sprachwahl button').forEach((b) => b.addEventListener('click', () => {
    T.waehlen(b.dataset.sprache); sprachtexte();
    $('spruch').textContent = '';
    if (idx === BILD.rang) zeigeRang();
  }));
  let resizeT = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(reserviere, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => reserviere());

  /* Beim Start: Knall mit Ballonen und Konfetti über der Startseite. */
  sprachtexte();
  /* Vasco 2026-12-07: «wenn die Leute dann wieder die Seite mal besuchen … sie müssen dann beim Ticket immer landen». Wer auf diesem Gerät eine Zusage gespeichert hat
     (ladeEigene, kk12.zugesagt mit Id), landet direkt auf dem Schluss mit dem Billett, am normalen und am TFCZ-Link (F4: die gespeicherte Zusage samt Gutschein).
     Ruhig (F1): kein Startknall, kein Gleiten, plakat.js druckt den Abriss nicht (window.__direktStart). Zrugg wie heute (F2), keine neue Datenbankabfrage (F3).
     Wer abgesagt hat, nichts gespeichert hat oder mit Nei zurückgezogen hat, hat keine Id und startet bei s1 mit Knall; ebenso nach einem Rückzug ohne klare Antwort (unklar). */
  if (stand.gesendet && stand.gesendet.id && !stand.gesendet.unklar) {
    window.__direktStart = true; /* steht schon im Kopf der Seite (index.html), weil plakat.js vor diesem Block läuft, sobald daten-supabase.js erst nach dem Laden bereit ist */
    zeige(BILD.schluss, true, true); /* still: kein Gleiten, kein Fokusrahmen am Titel (der Fokus bleibt für Vorleseprogramme, ohne Tipp wäre der Rahmen sonst immer da) */
  } else {
    zeige(0, false);
    startKnall();
  }
})();
