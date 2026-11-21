/* einblenden.js: Baustein .einblenden. Löst den Auftritt einmal aus, sobald ein Teil ins Bild
   kommt (wie useInView mit einmalig und Rand 50 px). Das Skript setzt .ist-bereit an den
   Baustein selbst und .ist-da an jeden Teil. Ohne Skript und bei prefers-reduced-motion:
   reduce bekommt der Baustein kein .ist-bereit, und alles steht sofort da. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  var io = new IntersectionObserver(function (liste) {
    liste.forEach(function (eintrag) {
      if (!eintrag.isIntersecting) return;
      eintrag.target.classList.add('ist-da');
      io.unobserve(eintrag.target);
    });
  }, { rootMargin: '0px 0px -50px 0px' });

  /* Auch Bausteine, die später in die Seite kommen (ein zugeklapptes Kapitel im Guide, das man
     öffnet), richtet das Ereignis inhalt-neu ein (tools/spaet-pruefen.mjs). */
  var fertig = new WeakSet();
  function einrichten(wurzel) {
    var treffer = (wurzel.matches && wurzel.matches('.einblenden') ? [wurzel] : []).concat(Array.prototype.slice.call(wurzel.querySelectorAll('.einblenden')));
    treffer.forEach(function (w) {
      if (fertig.has(w)) return;
      fertig.add(w);
      w.classList.add('ist-bereit');
      Array.prototype.forEach.call(w.querySelectorAll('.einblenden__teil'), function (t) { io.observe(t); });
    });
  }
  einrichten(document);
  document.addEventListener('inhalt-neu', function (e) { einrichten(e.target instanceof Element ? e.target : document); });
})();
