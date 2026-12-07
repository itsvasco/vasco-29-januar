/* modusschalter.js — hell oder dunkel.
 *
 * Setzt data-mode auf dem Wurzelelement; das Theme hängt daran. Mehr tut
 * das Skript nicht, die ganze Darstellung liegt in CSS an aria-checked.
 * Danach geht das Ereignis `modus` mit detail.dunkel an das Dokument und
 * steigt bis zum Fenster auf.
 *
 * Warum überhaupt ein Skript: ein Modus ist ein Zustand der ganzen Seite,
 * und CSS kann kein Attribut auf einem Vorfahren setzen.
 *
 * WARUM DAS EREIGNIS EINEN BILDAUFBAU WARTET. Vasco am 2026-09-28: „die
 * Animation startet sehr spät. Es wirkt laggy." Gemessen, und die Kurve war
 * es nicht — der Klick selbst blockierte 476 ms, während die Bewegung im
 * Schalter 240 ms dauert. Sie war vorbei, bevor das nächste Bild stand.
 *
 * Aufgeteilt ergab die Messung: das Attribut zu setzen kostet 43 ms, das
 * Ereignis 481. Die Last liegt bei den Zuhörern — im Guide zeichnen sie
 * jede Farbkarte und jedes Diagramm neu. Wer synchron im Klick hängt, hält
 * die ganze Seite an.
 *
 * Darum geht das Attribut sofort und das Ereignis erst nach dem nächsten
 * Bildaufbau. Der Schalter bewegt sich dann, während die Zuhörer arbeiten.
 * Eine Sperre für alle Übergänge stand hier kurz und ist wieder weg: sie
 * hat gemessen nichts gebracht, und totes CSS bleibt nicht stehen.
 *
 * Die Wahl wird NICHT gespeichert. Das gehört in die Anwendung, die weiss,
 * ob sie Einstellungen ablegen darf; ein Design-System legt nichts ab.
 *
 * DER ZUSTAND STEHT AN EINER STELLE (2026-10-08, QA vom 8. Oktober, K11).
 * Vorher trug jeder Schalter seinen eigenen Zustand in aria-checked. Mit
 * zwei Schaltern auf einer Seite liefen sie auseinander: der eine stand
 * auf dunkel, der andere zeigte weiter hell, und sein nächster Klick
 * schaltete auf „dunkel", das schon galt, also scheinbar gar nicht. Jetzt
 * ist data-mode am Wurzelelement die einzige Wahrheit, und jeder Schalter
 * liest sie ab. Ein Beobachter hält sie auch dann gleich, wenn eine
 * Anwendung data-mode selbst setzt, etwa aus einer gespeicherten Wahl.
 */
(() => {
const wurzel = document.documentElement;
const alleSchalter = () => document.querySelectorAll('.modusschalter');
/* Mit data-mode gilt das Attribut. Ohne data-mode gilt, was die Seite dem Browser als color-scheme
   meldet: im Kern «dark» (base.css, G17 vom 2026-10-08), in einem Paket mit Modus «auto» der Modus
   des Geräts (das Paket setzt color-scheme im Block prefers-color-scheme). Bis zum 2026-11-16 hiess
   es hier «ohne data-mode ist die Seite dunkel»: auf einem hellen Gerät stand der Schalter einer
   Marke mit «auto» dann auf dunkel, und der erste Klick setzte «light», das schon galt (Wendig,
   Landingpage). Hell gilt nur, wenn die Seite allein «light» meldet. Nennt sie beide Schemata
   oder keines, sagt color-scheme nichts über die Farben, und es bleibt beim Kern: dunkel. Am
   2026-11-16 entschied hier kurz das Gerät; eine Seite im Kern mit «light dark» war dann dunkel,
   der Schalter stand auf hell, und der erste Klick tat nichts (Abnahme, Befund 1). */
const geraetDunkel = matchMedia('(prefers-color-scheme: dark)');
const istDunkel = () => {
  const modus = wurzel.getAttribute('data-mode');
  if (modus === 'light') return false;
  if (modus === 'dark') return true;
  const schema = getComputedStyle(wurzel).colorScheme.split(/\s+/);
  return !(schema.includes('light') && !schema.includes('dark'));
};

/* Der Name bleibt fest „Dunkler Modus", nur aria-checked wechselt. Ein
   role="switch" wird als Name plus Zustand vorgelesen: „Dunkler Modus, an".
   Bis zum 8. Oktober wechselte hier auch der Name auf „Heller Modus", und
   im dunklen Modus hiess es dann „Heller Modus, an", also das Gegenteil
   dessen, was galt (QA vom 8. Oktober, K11). Der Name aus dem Markup wird
   nicht angefasst, damit eine Seite ihn übersetzen kann. */
const abgleichen = () => {
  const dunkel = String(istDunkel());
  for (const s of alleSchalter()) {
    if (s.getAttribute('aria-checked') !== dunkel) s.setAttribute('aria-checked', dunkel);
    /* Ab jetzt zählt aria-checked; vorher zeigt die CSS den Modus der Seite (knoepfe.css). */
    if (!s.hasAttribute('data-abgeglichen')) s.setAttribute('data-abgeglichen', '');
  }
};
abgleichen();
new MutationObserver(abgleichen).observe(wurzel, { attributes: true, attributeFilter: ['data-mode'] });
/* Ohne data-mode folgt eine Marke mit «auto» dem Gerät: wechselt das Gerät den Modus, wechselt der
   Schalter mit. Und ein Stylesheet, das erst nach dem Skript ankommt, ändert color-scheme, ohne
   dass ein Attribut wechselt; darum einmal nach dem Laden nachsehen. */
geraetDunkel.addEventListener('change', abgleichen);
addEventListener('load', abgleichen);
/* Ein Schalter, der später gezeichnet wird (eine Seitenleiste, die neu entsteht), bekommt den
   Zustand sofort. Vorher stand er bis zum nächsten Wechsel auf «aus» (Cockpit, 2026-10-08). */
new MutationObserver((liste) => {
  if (liste.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches('.modusschalter') || n.querySelector?.('.modusschalter'))))) abgleichen();
}).observe(wurzel, { childList: true, subtree: true });

/* Ein Zuhörer am Dokument statt einer je Schalter: auch ein später
   eingefügter Schalter schaltet, und keiner schaltet doppelt. */
document.addEventListener('click', async (e) => {
  const schalter = e.target.closest?.('.modusschalter');
  if (!schalter) return;
  const dunkel = !istDunkel();
  /* Erst fahren die Zeichen, dann wechselt die Seite (Vasco, 2026-10-09, J19: «der wirkt nicht
     animiert»). Das Umfärben einer langen Seite blockiert den Browser für ein paar hundert
     Millisekunden; geschah es im selben Bild, stand die Bewegung im Schalter still und sprang
     ans Ende. Jetzt zeigt jeder Schalter sofort den neuen Stand, und data-mode folgt, sobald die
     Bewegung (--t-base) vorbei ist. Bei weniger Bewegung gibt es nichts abzuwarten. */
  for (const s of alleSchalter()) s.setAttribute('aria-checked', String(dunkel));
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dauer = ruhig ? 0 : (parseFloat(getComputedStyle(wurzel).getPropertyValue('--t-base')) || 0);
  await new Promise((fertig) => setTimeout(fertig, dauer));
  wurzel.setAttribute('data-mode', dunkel ? 'dark' : 'light');
  abgleichen();
  /* Damit eine Seite mitbekommt, dass sich der Modus geändert hat, aber
     erst, wenn der Wechsel auf dem Schirm steht. Siehe oben: synchron
     gesendet kostet dieses Ereignis gemessen 481 ms, und so lange bewegt
     sich nichts.

     bubbles, weil nicht jeder Zuhörer am Dokument hängt. Der
     Schwerkraftwirbel hört am Fenster mit, und ein Ereignis, das am
     Dokument stehen bleibt, erreicht das Fenster nie; der Wirbel blieb in
     der alten Farbe (QA vom 8. Oktober, K11). Name und detail bleiben, wie
     sie waren, damit kein Projekt bricht. */
  requestAnimationFrame(() => {
    document.dispatchEvent(new CustomEvent('modus', { bubbles: true, detail: { dunkel } }));
  });
});
})();
