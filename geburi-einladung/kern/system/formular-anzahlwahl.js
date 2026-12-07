/* Anzahlwahl — der Stapel Köpfe zeigt, was im Zahlenfeld steht.
 *
 * Warum Skript: aus der Zahl 3 drei Elemente zu machen kann CSS nicht.
 *
 * Plus und Minus sind wieder da — aber anders als bei TFCZ. Dort waren es zwei
 * Knöpfe OHNE beschriftetes Feld dahinter. Hier steht darunter ein echtes
 * `<input type="number" min max>` mit Beschriftung: Tippen, Pfeiltasten und
 * die Zifferntastatur des Telefons zählen unverändert weiter.
 *
 * Warum überhaupt wieder eigene Knöpfe: die Stellpfeile des Browsers zeichnet
 * das Betriebssystem. Sie lassen sich weder färben noch in der Grösse ändern
 * und stehen als einziges Stück Fremdmarke mitten im System. base.css schaltet
 * sie darum überall ab — und dann braucht ein Zahlenfeld, das man klicken
 * können soll, eigene Knöpfe (Vasco, 2026-09-24).
 *
 * Die Namen für die Kürzel stehen im Markup:
 *   data-namen='["Lia Muster","Tim Muster", …]'
 * Reichen sie nicht, zählt der Stapel mit Ziffern weiter.
 */
(() => {
/* Auch Bausteine, die später in die Seite kommen (ein zugeklapptes Kapitel im Guide, das man
   öffnet), richtet das Ereignis inhalt-neu ein (tools/spaet-pruefen.mjs). Die WeakSet verhindert
   doppeltes Einrichten, ohne dass ein Zeichen im DOM stehen muss. */
const fertig = new WeakSet();
function einrichten(ort) {
  const treffer = [...(ort.matches?.('.anzahlwahl') ? [ort] : []), ...ort.querySelectorAll('.anzahlwahl')];
  for (const wahl of treffer) {
    if (fertig.has(wahl)) continue;
    fertig.add(wahl);
  const feld = wahl.querySelector('input[type="number"]');
  const stapel = wahl.querySelector('.anzahlwahl__stapel');
  const zahl = wahl.querySelector('.anzahlwahl__zahl');
  if (!feld || !stapel) continue;

  let namen = [];
  try { namen = JSON.parse(wahl.dataset.namen || '[]'); } catch { namen = []; }

  const kuerzel = (i) => {
    const name = namen[i];
    if (!name) return String(i + 1);
    return name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  };

  /* Die Zahl rollt. Gebaut wie der Baustein Rollzahl: je Stelle ein Fenster
     von einer Zeile, darin ein Band mit 0 bis 9, verschoben über `data-d`.
     Das Band liegt über dem Zahlenfeld und ist nur Bild; die Auskunft bleibt
     das Feld (Vasco, 2026-09-29: „kann es eine Rollzahl-Animation haben?"). */
  const roll = document.createElement('span');
  roll.className = 'rollzahl anzahlwahl__roll';
  roll.setAttribute('aria-hidden', 'true');
  const neueStelle = () => {
    const stelle = document.createElement('span');
    stelle.className = 'rollzahl__stelle';
    const band = document.createElement('span');
    band.className = 'rollzahl__band';
    for (let z = 0; z <= 9; z++) {
      const ziffer = document.createElement('span');
      ziffer.textContent = String(z);
      band.append(ziffer);
    }
    stelle.append(band);
    return stelle;
  };
  const rolle = (wert) => {
    const text = String(wert);
    while (roll.children.length < text.length) roll.prepend(neueStelle());
    while (roll.children.length > text.length) roll.firstElementChild.remove();
    [...text].forEach((z, i) => { roll.children[i].dataset.d = z; });
  };

  const zeichne = () => {
    /* Auf die Grenzen des Feldes zurechtbiegen: eine getippte 99 soll nicht
       neunundneunzig Köpfe erzeugen. */
    const min = Number(feld.min || 1);
    const max = Number(feld.max || 6);
    const wert = Math.min(max, Math.max(min, Number(feld.value) || min));

    stapel.replaceChildren();
    for (let i = 0; i < wert; i++) {
      const kopf = document.createElement('span');
      kopf.className = 'anzahlwahl__kopf';
      kopf.textContent = kuerzel(i);
      /* Der Stapel ist ein Bild des Zählerstands, keine zweite Auskunft —
         darum für Vorleseprogramme unsichtbar. Gelesen wird die Zahl. */
      if (namen[i]) kopf.title = namen[i];
      stapel.append(kopf);
    }
    stapel.setAttribute('aria-hidden', 'true');
    rolle(wert);
    /* Die Lesezeile traegt die Beschriftung, weil das Feld daneben keine
       sichtbare mehr hat: bei Feldern steht kein Titel daneben, und in ein
       drei Zeichen breites Zahlenfeld passt keiner hinein. Der Text kommt
       aus data-was, damit er nicht im Skript festklebt. */
    const was = wahl.dataset.was || '';
    if (zahl) zahl.textContent = (wert === 1 ? '1 Person' : `${wert} Personen`) + (was ? ' ' + was : '');
  };

  /* Die beiden Knöpfe werden hier erzeugt und nicht ins Markup geschrieben:
     ohne Skript wären sie zwei tote Knöpfe, und ein toter Knopf ist
     schlimmer als keiner. Ohne Skript bleibt das Zahlenfeld für sich —
     tippbar, mit Pfeiltasten bedienbar, vollständig. */
  const bau = (richtung, zeichen, wort) => {
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'btn btn--symbol btn--zwei anzahlwahl__schritt';
    knopf.setAttribute('aria-label', wort);
    /* Das Feld ist die Auskunft, nicht der Knopf — sonst liest ein
       Vorleseprogramm nach jedem Klick zweimal dasselbe. */
    knopf.innerHTML = `<svg class="symbol symbol--klein" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="2.5" stroke-linecap="round"
      stroke-linejoin="round" aria-hidden="true">${zeichen}</svg>`;
    knopf.addEventListener('click', () => {
      richtung > 0 ? feld.stepUp() : feld.stepDown();
      feld.dispatchEvent(new Event('input', { bubbles: true }));
      grenzen();
    });
    return knopf;
  };

  const weniger = bau(-1, '<path d="M5 12h14"/>', 'Einer weniger');
  const mehr    = bau(+1, '<path d="M12 5v14"/><path d="M5 12h14"/>', 'Einer mehr');
  feld.insertAdjacentElement('beforebegin', weniger);
  feld.insertAdjacentElement('afterend', mehr);
  feld.insertAdjacentElement('afterend', roll);
  /* Das Skript läuft: ab jetzt steht die rollende Zahl über dem Feld. Ohne
     Skript bleibt das Feld mit seiner eigenen Ziffer sichtbar. */
  wahl.dataset.rollt = '';

  /* An der Grenze wird gesperrt, nicht versteckt: ein Knopf, der verschwindet,
     verschiebt seine Nachbarn — und das ist im System verboten. */
  const grenzen = () => {
    const min = Number(feld.min || 1);
    const max = Number(feld.max || 6);
    const wert = Number(feld.value) || min;
    weniger.disabled = wert <= min;
    mehr.disabled = wert >= max;
  };

  feld.addEventListener('input', () => { zeichne(); grenzen(); });
  zeichne();
  grenzen();
}
}
einrichten(document);
document.addEventListener('inhalt-neu', (e) => einrichten(e.target instanceof Element ? e.target : document));
})();
