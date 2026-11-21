/* K9 «Billett» (A-291.11). Zwei Dinge, beide ohne Daten zu verändern:
   1. Tiefe: die Karte neigt sich unter dem Zeiger (Maus: schwebend, Touch und Stift: solange er aufliegt). Ohne Zeiger steht sie still.
   2. Abriss: sobald die Zusage steht (Bild 8, Teil B), zeigt der Abriss Name und Zahl der Personen dieses Geräts (KK.zugesagt.eigene)
      und löst sich einmal von der Perforation. Bei prefers-reduced-motion steht er sofort da. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Tiefe ---------- */
  const flaeche = $('billett'), karte = $('karte');
  if (flaeche && karte) {
    const MAX = 9; /* Grad */
    let aktiv = false;
    const setze = (x, y) => { karte.style.setProperty('--kx', x.toFixed(2)); karte.style.setProperty('--ky', y.toFixed(2)); };
    const aus = () => { aktiv = false; karte.classList.remove('neigt'); setze(0, 0); };
    const neige = (e) => {
      if (ruhig()) return;
      if (e.pointerType !== 'mouse' && e.buttons === 0 && e.type !== 'pointerdown') return;
      const r = karte.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      aktiv = true; karte.classList.add('neigt');
      setze(nx * MAX, -ny * MAX);
    };
    flaeche.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') neige(e); });
    flaeche.addEventListener('pointermove', neige);
    flaeche.addEventListener('pointerdown', neige);
    flaeche.addEventListener('pointerleave', aus);
    flaeche.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') aus(); });
    flaeche.addEventListener('pointercancel', aus);
    window.addEventListener('blur', aus);
    window.__billett = { neigt: () => aktiv };
  }

  /* ---------- Teilnahme: das Billett füllt sich mit Name und Zahl der Personen (liest nur die Felder, schreibt nichts) ---------- */
  const live = $('billett-live');
  if (live && window.TEXTE) {
    const aktual = () => {
      const name = ($('vorname').value || '').trim();
      const n = 1 + Array.from(document.querySelectorAll('#begleiter input')).filter((i) => i.value.trim()).length;
      live.hidden = !name;
      $('live-name').textContent = name;
      $('live-zahl').textContent = n + ' ' + window.TEXTE.t(n === 1 ? 'tafel.eine' : 'tafel.viele');
    };
    document.addEventListener('input', aktual, true);
    new MutationObserver(aktual).observe($('begleiter'), { childList: true, subtree: true });
    new MutationObserver(aktual).observe($('s5'), { attributes: true, attributeFilter: ['hidden'] });
    document.querySelectorAll('#sprachwahl button').forEach((b) => b.addEventListener('click', () => setTimeout(aktual, 0)));
    aktual();
  }

  /* ---------- Schluss, Teil A: der Abschnitt vor dem Abreissen zeigt, wer mitkommt ---------- */
  const vorab = $('abschnitt-vorab'), liste = $('mitliste');
  if (vorab && liste && window.TEXTE) {
    const fuell = () => {
      const li = Array.from(liste.querySelectorAll('li')); if (!li.length) return;
      $('vorab-name').textContent = li[0].textContent;
      $('vorab-zahl').textContent = li.length + ' ' + window.TEXTE.t(li.length === 1 ? 'tafel.eine' : 'tafel.viele');
    };
    new MutationObserver(fuell).observe(liste, { childList: true }); fuell();
  }

  /* ---------- 2. Abriss ---------- */
  const abriss = $('abriss'), teil = $('schluss-b');
  if (abriss && teil && window.KK && window.TEXTE) {
    let sichtbarVorher = false;
    const fuelle = () => {
      const z = window.KK.zugesagt.eigene();
      if (!z) return;
      const n = 1 + (Array.isArray(z.begleitung) ? z.begleitung.length : 0);
      $('abriss-name').textContent = z.vorname;
      $('abriss-zahl').textContent = n + ' ' + window.TEXTE.t(n === 1 ? 'tafel.eine' : 'tafel.viele');
    };
    const pruefe = () => {
      const sichtbar = !teil.hidden;
      if (sichtbar) fuelle();
      if (sichtbar && !sichtbarVorher && !ruhig()) {
        abriss.classList.remove('reisst'); void abriss.offsetWidth; abriss.classList.add('reisst');
      }
      sichtbarVorher = sichtbar;
    };
    abriss.addEventListener('animationend', (e) => { if (e.animationName === 'abriss-stub') abriss.classList.remove('reisst'); });
    new MutationObserver(pruefe).observe(teil, { attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(() => { if (!teil.hidden) fuelle(); }).observe($('schluss-merci'), { childList: true, characterData: true, subtree: true });
    pruefe();
  }
})();
