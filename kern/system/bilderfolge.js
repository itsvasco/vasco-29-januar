/* bilderfolge.js — blättern, ohne die Seite zu bewegen.
 *
 * WARUM SKRIPT, obwohl es vorher ohne ging: die Marken waren echte
 * Sprungmarken (`<a href="#foto-3">`). Das ist nativ und funktionierte,
 * zog aber die ganze SEITE mit nach unten, weil eine Sprungmarke immer
 * auch den Seitenlauf bewegt (Vasco, 2026-09-25: „wenn ich auf eine Zahl
 * klicke, scrollt die Seite nach unten. Darf nicht sein").
 *
 * scrollIntoView kennt dasselbe Problem. Darum wird hier direkt
 * scrollLeft der Bahn gesetzt: das bewegt genau einen Kasten und sonst
 * nichts.
 *
 * DIE SCHLEIFE gilt für die Pfeile: hinter dem letzten Bild kommt wieder
 * das erste. Beim Ziehen mit dem Finger oder dem Rad läuft die Bahn nicht
 * endlos weiter — das ginge nur, indem man Bilder verdoppelt, und ein
 * verdoppeltes Bild ist im Vorleseprogramm ein zweites Bild.
 *
 * OHNE dieses Skript stehen die Bilder nebeneinander in einer Bahn, die
 * sich von Hand scrollen lässt. Nur die Knöpfe tun dann nichts.
 */
(() => {
/* Auch Bausteine, die später in die Seite kommen (ein zugeklapptes Kapitel im Guide, das man öffnet),
   richtet das Ereignis inhalt-neu ein (tools/spaet-pruefen.mjs). */
const fertig = new WeakSet();
function einrichten(wurzel) {
  const treffer = [...(wurzel.matches?.('.bilderfolge') ? [wurzel] : []), ...wurzel.querySelectorAll('.bilderfolge')];
  for (const folge of treffer) {
    if (fertig.has(folge)) continue;
    fertig.add(folge);
    const bahn = folge.querySelector('.bilderfolge__bahn');
    const bilder = [...folge.querySelectorAll('.bilderfolge__bild')];
    const punkte = [...folge.querySelectorAll('.bilderfolge__punkt')];
    if (!bahn || !bilder.length) continue;

    let jetzt = 0;

    function markieren(i) {
      jetzt = i;
      bilder.forEach((b, k) => b.toggleAttribute('data-aktiv', k === i));
      punkte.forEach((p, k) => {
        if (k === i) p.setAttribute('aria-current', 'true');
        else p.removeAttribute('aria-current');
      });
    }

    function zeigen(i) {
      const ziel = bilder[i];
      if (!ziel) return;
      /* Mitte des Bildes auf die Mitte der Bahn legen, statt scrollIntoView
         zu rufen: das hier bewegt ausschliesslich die Bahn.

         scrollLeft hart setzen, NICHT scrollTo mit behavior smooth: das
         arbeitet gegen scroll-snap und die Bahn rastet mitten in der
         Animation wieder auf den alten Punkt zurueck. Die weiche Bewegung
         macht scroll-behavior in CSS. */
      bahn.scrollLeft = ziel.offsetLeft - (bahn.clientWidth - ziel.offsetWidth) / 2;
      markieren(i);
    }

    punkte.forEach((p, i) => p.addEventListener('click', () => zeigen(i)));

    for (const knopf of folge.querySelectorAll('[data-schritt]')) {
      knopf.addEventListener('click', () => {
        const schritt = Number(knopf.dataset.schritt);
        /* Im Kreis: der Rest von (i + n) durch n fängt beide Enden ab. */
        zeigen((jetzt + schritt + bilder.length) % bilder.length);
      });
    }

    /* Wer von Hand scrollt, soll trotzdem den richtigen Punkt sehen. */
    const auge = new IntersectionObserver((eintraege) => {
      for (const e of eintraege) {
        if (e.isIntersecting && e.intersectionRatio > 0.6) {
          markieren(bilder.indexOf(e.target));
        }
      }
    }, { root: bahn, threshold: [0.61] });
    bilder.forEach((b) => auge.observe(b));

    markieren(0);
  }
}
einrichten(document);
document.addEventListener('inhalt-neu', (e) => einrichten(e.target instanceof Element ? e.target : document));
})();
