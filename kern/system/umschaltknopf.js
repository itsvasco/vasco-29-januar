/**
 * umschaltknopf.js — der Knopf traegt seinen eigenen Zustand.
 *
 * Im echten Einsatz setzt die Anwendung aria-pressed, weil sie weiss, was der
 * Knopf bewirkt. Im Katalog gibt es keine Anwendung, und ein Knopf, der auf
 * einen Klick nichts tut, sieht aus wie ein Fehler (Vasco, 2026-09-24: „hier
 * habe ich keine Ahnung, was passiert, es veraendert sich nichts").
 *
 * Darum das Mindeste: umschalten und, wenn der Knopf in einer Gruppe steht,
 * die Geschwister ausschalten. Mehrfachwahl bleibt moeglich, dafuer traegt
 * die Gruppe data-mehrfach.
 */
(() => {
/* Auch Bausteine, die später in die Seite kommen (ein zugeklapptes Kapitel im Guide, das man
   öffnet), richtet das Ereignis inhalt-neu ein (tools/spaet-pruefen.mjs). */
const fertig = new WeakSet();
function einrichten(wurzel) {
  const treffer = [...(wurzel.matches?.('.umschaltknopf') ? [wurzel] : []), ...wurzel.querySelectorAll('.umschaltknopf')];
  for (const knopf of treffer) {
    if (fertig.has(knopf)) continue;
    fertig.add(knopf);
    knopf.addEventListener('click', () => {
    const an = knopf.getAttribute('aria-pressed') !== 'true';
    const gruppe = knopf.closest('.umschaltgruppe');

    if (gruppe && !('mehrfach' in gruppe.dataset)) {
      /* Eine Ansicht auf einmal. Ein bereits gewaehlter Knopf bleibt an:
         „aus" waere hier kein sinnvoller Zustand, es muss eine Ansicht geben. */
      gruppe.querySelectorAll('.umschaltknopf')
        .forEach((k) => k.setAttribute('aria-pressed', String(k === knopf)));
      return;
    }
    knopf.setAttribute('aria-pressed', String(an));
  });
  }
}
einrichten(document);
document.addEventListener('inhalt-neu', (e) => einrichten(e.target instanceof Element ? e.target : document));
})();
