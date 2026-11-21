/**
 * feld-leeren.js — der Knopf, der ein Feld in einem Griff leert.
 *
 * WARUM UEBERHAUPT EIN SKRIPT: CSS kann den Knopf zeigen und verstecken
 * (`:has(:not(:placeholder-shown))`), aber es kann keinen Wert loeschen.
 * Ein `<button type="reset">` koennte es, wuerde dabei aber das ganze
 * Formular leeren statt dieses eine Feld.
 *
 * WARUM EIN EINZIGER HORCHER AM DOKUMENT: die Knoepfe stehen in Demos, im
 * Katalog und spaeter in der Website, und sie kommen und gehen. Ein
 * Horcher je Knopf muesste bei jedem neuen Stueck Markup nachgezogen
 * werden; dieser hier greift auch fuer alles, was spaeter dazukommt.
 *
 * `input` und danach `change` werden von Hand ausgeloest, weil ein Wert, den ein Skript setzt,
 * von sich aus kein Ereignis wirft. Ohne `input` merkt ein Zeichenzaehler
 * oder ein Filter neben dem Feld nichts von der Leerung, ohne `change` speichert
 * eine Seite, die erst darauf hoert, den alten Wert (A-116).
 */
/* ─────────────────── Der Knopf kommt von selbst ──────────────────────
 * Bis zum 2026-09-28 musste jedes Feld die Fassung `--leerbar` und den
 * Knopf im Markup mitbringen. Folge: die meisten Felder hatten ihn nicht,
 * und keiner wusste warum. Vasco: „nicht alle Formulare haben das X um den
 * Text zu löschen. Warum denn nicht? Ist das nicht eine globale Klasse die
 * automatisch hinzugefügt wird?" Jetzt ist sie es.
 *
 * WER IHN NICHT BEKOMMT, und warum:
 *   — Felder, die schon einen Knopf im Feld tragen (Passwort mit seinem
 *     Auge, Datum mit seinem Kalender). Zwei Knöpfe an derselben Stelle
 *     sind kein Angebot, sondern eine Verwechslung.
 *   — Zahl, Bereich, Farbe, Kästchen und Auswahlknöpfe. Dort gibt es
 *     nichts zu tippen, also auch nichts wegzuwischen.
 *   — alles mit `data-ohne-leeren`, für den Fall, den ich hier nicht
 *     vorhersehe.
 *
 * Der Knopf braucht `placeholder` am Feld, sonst greift die CSS-Regel
 * `:not(:placeholder-shown)` nie und er stünde immer da. Fehlt er, bleibt
 * das Feld ohne Knopf — lieber keiner als einer, der nicht verschwindet.
 */
(() => {
const OHNE = new Set(['password', 'date', 'time', 'datetime-local', 'month', 'week',
  'number', 'range', 'color', 'checkbox', 'radio', 'file', 'submit', 'button', 'hidden']);
const KREUZ = '<svg class="symbol symbol--klein" viewBox="0 0 24 24" fill="none" '
  + 'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" '
  + 'aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

function ruesteAus(wickel) {
  /* Eine Eingabegruppe (Zeichen, Feld, Knopf) trägt immer schon ihren Knopf zum Absenden. Sie bekam
     darum bis zum 2026-10-19 nie ein Kreuz (Vasco, Mailfeld in 7.7.5: «es gibt keinen X-Button»).
     Dort steht das Kreuz in der Reihe zwischen Feld und Knopf, nicht schwebend im Feld. */
  const gruppe = wickel.matches('.eingabegruppe');
  if (gruppe ? wickel.querySelector('.feld__leeren') : wickel.querySelector('button')) return;
  /* Das Datumsfeld trägt seinen Kalenderknopf NEBEN dem Wickel, weil das
     Blatt am ganzen Feld hängt. Die Abfrage oben sah ihn darum nicht, und
     sobald ein Datum drinstand, lag das Kreuz auf dem Kalender (Vasco,
     2026-09-29). Mit Kalender gibt es nichts zu leeren, was der Kalender
     nicht ersetzt. */
  if (wickel.closest('.datumsfeld')) return;
  const eingabe = wickel.querySelector('input, textarea');
  if (!eingabe || eingabe.dataset.ohneLeeren !== undefined) return;
  if (eingabe.tagName === 'INPUT' && OHNE.has(eingabe.type)) return;
  if (!eingabe.hasAttribute('placeholder')) return;
  const knopf = document.createElement('button');
  knopf.type = 'button';
  knopf.className = 'feld__leeren';
  /* Der Name nennt das Feld, damit eine Liste von Knöpfen nicht zehnmal
     „Feld leeren" sagt. */
  const wie = wickel.querySelector('label')?.textContent.trim()
    || eingabe.getAttribute('aria-label');
  knopf.setAttribute('aria-label', wie ? `${wie} leeren` : 'Feld leeren');
  /* Nicht in der Tab-Folge (Vasco, 2026-10-08, G21: «Shift sollte nicht zum X wechseln, sondern
     direkt zum nächsten Feld. Das X mache ich einfach mit der Maus»). Mit der Tastatur leert man
     ein Feld ohnehin schneller mit Cmd+A und Löschen. */
  knopf.tabIndex = -1;
  knopf.innerHTML = KREUZ;
  if (gruppe) { eingabe.after(knopf); return; }
  wickel.append(knopf);
  /* Im mehrzeiligen Feld steht das Kreuz oben rechts, auf der ersten Zeile (Vasco, 2026-10-08 Nacht,
     H8: «es muss oben sein»). Unten angebunden stand es am Ende eines langen Textes, weit weg von
     dort, wo man liest. CSS kennt die Höhe der Beschriftung darüber nicht, darum misst das Skript
     den Abstand zur Oberkante des Feldes, auch wenn die Beschriftung umbricht. */
  if (eingabe.tagName === 'TEXTAREA') {
    knopf.classList.add('feld__leeren--oben');
    const setze = () => { knopf.style.top = `${eingabe.offsetTop + eingabe.clientTop}px`; };
    setze();
    new ResizeObserver(setze).observe(wickel);
  }
  wickel.closest('.feld')?.classList.add('feld--leerbar');
}

/* `data-leerbar` ist der zweite Weg hinein, für Felder, die keinen
   `.feld__eingabe`-Wickel haben. Die Suche in der Kopfleiste des Guides ist
   so eine: sie trägt ihr eigenes Layout, und ihr `.feld__eingabe` zu geben
   hiesse, ihr eine Spalte aufzuzwingen, die sie nicht braucht. Seit das
   native Kreuz des Suchfeldes abgeschaltet ist, hätte sie sonst gar keines
   mehr. */
const WICKEL = '.feld__eingabe, [data-leerbar], .eingabegruppe';
/* Auch Bausteine, die später in die Seite kommen (ein zugeklapptes Kapitel im Guide, das man öffnet),
   richtet das Ereignis inhalt-neu ein (tools/spaet-pruefen.mjs). */
const fertig = new WeakSet();
function einrichten(wurzel) {
  const treffer = [...(wurzel.matches?.(WICKEL) ? [wurzel] : []), ...wurzel.querySelectorAll(WICKEL)];
  for (const w of treffer) {
    if (fertig.has(w)) continue;
    fertig.add(w);
    ruesteAus(w);
  }
}
einrichten(document);
document.addEventListener('inhalt-neu', (e) => einrichten(e.target instanceof Element ? e.target : document));
/* Für alles, was später ins Dokument kommt — der Katalog baut seine Demos
   erst nach dem Laden zusammen. */
document.addEventListener('focusin', (e) => {
  const w = e.target.closest?.(WICKEL);
  if (w) ruesteAus(w);
});

/* Der Fokus bleibt im Feld, auch während des Klicks. Ohne das nimmt ihn der
   Knopf für einen Wimpernschlag an sich, und ein Feld, dessen Breite am
   Fokus hängt — die Suche in der Kopfleiste ist so eines — klappt in dieser
   Zeit zu und gleich wieder auf. Vasco am 2026-09-28: „wenn ich aufs X
   drücke in der Suchbar oben, klappt sich diese immer für einen kurzen
   komisch zusammen."

   `pointerdown` ist der richtige Zeitpunkt: dort entscheidet der Browser,
   wer den Fokus bekommt. Beim `click` ist er längst gewandert. */
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.feld__leeren')) e.preventDefault();
});

document.addEventListener('click', (e) => {
  const knopf = e.target.closest('.feld__leeren');
  if (!knopf) return;

  const eingabe = knopf.closest(WICKEL)?.querySelector('input, textarea');
  /* Zweite Sicherung neben der CSS-Regel, die das Kreuz an gesperrten
     Feldern versteckt: ein Klick per Skript kommt auch an einem
     unsichtbaren Knopf an. */
  if (!eingabe || eingabe.disabled || eingabe.readOnly) return;

  eingabe.value = '';
  eingabe.dispatchEvent(new Event('input', { bubbles: true }));
  /* Auch `change`: ein Skript, das den Wert setzt, loest keines der beiden von selbst aus, und Seiten, die erst
     auf `change` speichern (Cockpit-Blatt), behielten sonst den alten Wert (A-116, A-93). Ein getipptes
     Leeren wirft `change` beim Verlassen des Feldes; hier bleibt der Fokus im Feld, also kommt es nie. */
  eingabe.dispatchEvent(new Event('change', { bubbles: true }));
  /* Zurueck ins Feld: wer geleert hat, will in aller Regel neu tippen.
     Ausserdem verschwindet der Knopf in derselben Bildwiederholung unter
     dem Zeiger, und ohne diesen Sprung stuende der Fokus danach nirgends. */
  eingabe.focus();
});
})();
