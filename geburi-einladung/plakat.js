/* K12 «Plakatserie» (A-291.16), Runde 3: das Billett. Liest nur, schreibt keine Daten und kennt die E-Mail nicht.
   1. Teilnahme: das Billett zeigt Vorname, Datum und Zahl der Personen, während man tippt (Felder der Seite).
   2. Schluss: das Billett dieses Geräts (Name und Zahl aus KK.zugesagt.eigene) wird einmal gedruckt, wenn der Schluss erscheint.
      Bei prefers-reduced-motion steht es sofort da.
      Runde 3 (Vasco 2026-12-01): im Billett steht je Person ein Gutschein «1 Raclette und 1 Welcome-Getränk», mit dem Vornamen der Person (nur über textContent). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.TEXTE) return;
  const t = window.TEXTE.t;
  const einheit = (n) => t(n === 1 ? 'ticket.eine' : 'ticket.viele');

  /* ---------- 1. Teilnahme ---------- */
  const live = $('billett-live');
  const aktual = () => {
    if (!live) return;
    const name = ($('vorname').value || '').trim();
    const n = 1 + Array.from(document.querySelectorAll('#begleiter input')).filter((i) => i.value.trim()).length;
    live.hidden = !name;
    $('live-name').textContent = name;
    $('live-zahl').textContent = String(n);
    $('live-einheit').textContent = einheit(n);
  };
  if (live) {
    document.addEventListener('input', aktual, true);
    new MutationObserver(aktual).observe($('begleiter'), { childList: true, subtree: true });
    new MutationObserver(aktual).observe($('s5'), { attributes: true, attributeFilter: ['hidden'] });
  }

  /* ---------- 2. Schluss ---------- */
  const abriss = $('abriss'), schluss = $('s8');
  const fuelle = () => {
    const z = window.KK && window.KK.zugesagt.eigene();
    if (!z || !abriss) return;
    const n = 1 + (Array.isArray(z.begleitung) ? z.begleitung.length : 0);
    $('abriss-name').textContent = z.vorname;
    $('abriss-zahl').textContent = String(n);
    $('abriss-einheit').textContent = einheit(n);
    const liste = $('scheine');
    if (liste) {
      liste.textContent = '';
      liste.hidden = z.mitglied === true; /* Mitglied TFCZ (Vasco 2026-12-02): kein Gutschein, auch nicht für die Begleitung */
      if (liste.hidden) return;
      [z.vorname].concat(Array.isArray(z.begleitung) ? z.begleitung : []).forEach((name) => {
        const li = document.createElement('li'), wer = document.createElement('span'), was = document.createElement('span');
        li.className = 'schein'; wer.className = 'schein__wer'; was.className = 'schein__was';
        wer.textContent = t('schein.fuer', { name }); was.textContent = t('schein.was');
        li.append(wer, was); liste.appendChild(li);
      });
    }
  };
  if (abriss && schluss) {
    /* Direktstart (Vasco 2026-12-07): spiel.js hat die Seite gleich auf den Schluss gestellt, dann steht das Billett ohne Druck-Animation da. */
    let sichtbarVorher = !!window.__direktStart;
    const pruefe = () => {
      const sichtbar = !schluss.hidden;
      if (sichtbar) fuelle();
      if (sichtbar && !sichtbarVorher && !ruhig()) { abriss.classList.remove('reisst'); void abriss.offsetWidth; abriss.classList.add('reisst'); }
      sichtbarVorher = sichtbar;
    };
    abriss.addEventListener('animationend', (e) => { if (e.animationName === 'plakat-druck') abriss.classList.remove('reisst'); });
    new MutationObserver(pruefe).observe(schluss, { attributes: true, attributeFilter: ['hidden'] });
    pruefe();
  }
  /* Sprachwechsel: spiel.js ruft das nach jedem Textwechsel. */
  window.__billett = () => { aktual(); if (schluss && !schluss.hidden) fuelle(); };
  window.__billett();
})();

/* Fotos Käsekick im Hintergrund vorladen und dekodieren, sobald der Start offen ist (Vasco 2026-12-01:
   «du musst sie halt im Hintergrund laden, wenn der erste Screen schon aufgeht»). Safari malte Bilder in der
   beim Laden versteckten Seite nicht; decode() vorab und ein frisches src beim Anzeigen erzwingen das Malen. */
(function () {
  const bilder = () => Array.from(document.querySelectorAll('#folge-bahn img'));
  const vorladen = () => bilder().forEach((img) => {
    img.decoding = 'sync'; img.loading = 'eager';
    const v = new Image(); v.src = img.currentSrc || img.src;
    if (v.decode) v.decode().catch(() => {});
  });
  const neuMalen = () => bilder().forEach((img) => {
    const s = img.getAttribute('src'); if (!s) return;
    if (img.decode) img.decode().catch(() => {});
    img.style.transform = 'translateZ(0)'; void img.offsetWidth; img.style.transform = '';
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vorladen); else vorladen();
  const seite = document.getElementById('s2');
  /* Nur beim Wechsel von versteckt zu sichtbar, einmal; sonst liefe neuMalen bei jeder Klassen- oder Stiländerung. */
  let sichtbar = seite ? !seite.hidden : false;
  if (seite) new MutationObserver(() => {
    const jetzt = !seite.hidden;
    if (jetzt && !sichtbar) requestAnimationFrame(neuMalen);
    sichtbar = jetzt;
  }).observe(seite, { attributes: true, attributeFilter: ['hidden'] });
})();
