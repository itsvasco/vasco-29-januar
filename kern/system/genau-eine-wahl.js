/* genau-eine-wahl.js — in einer Gruppe ist immer genau einer gewählt.
 *
 * WARUM ES DAS GIBT: Seitenwahl, Werkzeugleiste und Umschaltgruppe sind
 * dasselbe Muster mit drei Namen. Jede hätte ihr eigenes kleines Skript
 * bekommen können; dreimal dieselbe Sache zu schreiben ist genau der
 * Fehler, der heute schon zweimal passiert ist (drei Flicken für eine
 * Ursache). Also eine Stelle.
 *
 * WARUM ÜBERHAUPT EIN SKRIPT: Im echten Einsatz führt die Anwendung diesen
 * Zustand, sie weiss ja, welche Seite geladen ist. Im Katalog gibt es keine
 * Anwendung, und ein Bedienelement, das auf einen Klick nichts tut, sieht
 * aus wie ein Fehler (Vasco, 2026-09-24: „hier habe ich keine Ahnung, was
 * passiert, es verändert sich nichts").
 *
 * Welches Attribut den Zustand trägt, sagt die Gruppe selbst:
 *   data-eine-wahl="aria-current"   Seitenwahl, Hauptmenü
 *   data-eine-wahl="aria-pressed"   Werkzeugleiste, Umschaltgruppe
 *
 * Knöpfe mit data-schritt sind Weiter und Zurück; sie wählen nicht selbst,
 * sondern verschieben die Wahl.
 *
 * LINKS NUR IN EINER VORFÜHRUNG. Eine Bodenleiste besteht aus Links: sie
 * führt zu fünf Orten, und ein Klick lädt dort eine Seite. Genau deshalb
 * darf dieses Skript sie im Ernstfall NICHT abfangen — es würde die
 * Navigation stilllegen. Im Katalog gibt es die fünf Orte nicht, der Link
 * zeigt auf #top, und ein Klick sprang an den Seitenanfang statt den
 * Bereich zu wechseln (Vasco, 2026-09-29: „ich will mich durch die Icons
 * klicken können").
 *
 * Darum entscheidet die Gruppe selbst, und nicht dieses Skript: nur wo
 * `data-vorfuehrung` steht, werden Links mitgewählt und ihr Sprung
 * unterdrückt. Eine Regel wie „fange ab, was auf # zeigt" wäre geraten und
 * bräche jede Anwendung mit einem Hash-Router.
 */
(() => {
/* Auch Bausteine, die später in die Seite kommen (ein zugeklapptes Kapitel im Guide, das man öffnet),
   richtet das Ereignis inhalt-neu ein (tools/spaet-pruefen.mjs). */
const fertig = new WeakSet();
function einrichten(wurzel) {
  const treffer = [...(wurzel.matches?.('[data-eine-wahl]') ? [wurzel] : []), ...wurzel.querySelectorAll('[data-eine-wahl]')];
  for (const gruppe of treffer) {
    if (fertig.has(gruppe)) continue;
    fertig.add(gruppe);
    const attribut = gruppe.dataset.eineWahl || 'aria-pressed';
    const mitLinks = gruppe.hasAttribute('data-vorfuehrung');
    /* „An" heisst bei aria-current nicht "true", sondern eine Rolle wie
       "page". Darum wird der vorhandene Wert gemerkt statt geraten. */
    const anWert = gruppe.querySelector(`[${attribut}]:not([${attribut}="false"])`)
      ?.getAttribute(attribut) ?? 'true';
    const ausWert = attribut === 'aria-current' ? null : 'false';

    const wahl = mitLinks ? 'button:not([data-schritt]), a[href]' : 'button:not([data-schritt])';
    const waehlbar = () => [...gruppe.querySelectorAll(wahl)];

    const setze = (ziel) => {
      for (const k of waehlbar()) {
        if (k === ziel) k.setAttribute(attribut, anWert);
        else if (ausWert === null) k.removeAttribute(attribut);
        else k.setAttribute(attribut, ausWert);
      }
    };

    gruppe.addEventListener('click', (e) => {
      const schritt = e.target.closest('[data-schritt]');
      if (schritt) {
        const liste = waehlbar();
        const jetzt = liste.findIndex((k) => k.getAttribute(attribut) === anWert);
        const naechster = liste[Math.min(liste.length - 1, Math.max(0, jetzt + Number(schritt.dataset.schritt)))];
        if (naechster) setze(naechster);
        return;
      }
      const knopf = e.target.closest(mitLinks ? 'button, a[href]' : 'button');
      if (!knopf || !waehlbar().includes(knopf)) return;
      /* Nur in der Vorführung: der Link führt nirgendwohin, und der Sprung
         an den Seitenanfang wäre das Gegenteil dessen, was der Klick sagt. */
      if (knopf.tagName === 'A') e.preventDefault();
      setze(knopf);
    });
  }
}
einrichten(document);
document.addEventListener('inhalt-neu', (e) => einrichten(e.target instanceof Element ? e.target : document));
})();
