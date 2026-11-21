/* Lichtkasten — die Fotostrecke gross.
 *
 * WARUM HIER JAVASCRIPT NÖTIG IST — drei Dinge, die CSS nicht kann:
 *
 *   1. showModal() aufrufen. Nur so gibt es die Fokusfalle, den inerten
 *      Hintergrund und Escape. Ein reiner CSS-Lichtkasten über :target
 *      ist möglich, aber dort läuft die Tastatur aus dem offenen Bild
 *      heraus in die Seite dahinter — das ist der Grund, warum diese
 *      Bauweise hier nicht in Frage kommt.
 *   2. Merken, WELCHES Bild angeklickt wurde. CSS kennt keinen Zustand,
 *      der einen Klick überdauert.
 *   3. Vor und zurück. Das ist eine Zählung, kein Aussehen.
 *
 * Alles andere ist CSS: die Lage, der Schleier, die Markierung am
 * aktuellen Vorschaubild, das Rollen der Leiste, die Kante beim Zeigen.
 * Dieses Skript setzt keine einzige Stilangabe.
 *
 * OHNE DIESES SKRIPT bleibt die Strecke eine Strecke: jedes Vorschaubild
 * ist ein Knopf, der nichts tut, und die Bilder stehen in ihrer
 * Galeriegrösse auf der Seite. Kein Inhalt hängt am Lichtkasten — er
 * zeigt nur grösser, was schon da ist.
 *
 * KEINE BEWEGUNG: kein Auftritt, kein Überblenden zwischen zwei Bildern.
 * Ein Bild soll sofort stehen. Darum gibt es hier nichts, was
 * prefers-reduced-motion abschalten müsste.
 *
 * EINBAUEN
 *   <div data-lichtkasten="foto-kasten"> … Knöpfe mit data-bild … </div>
 *   <dialog class="lichtkasten" id="foto-kasten" closedby="any"> … </dialog>
 *
 * Jeder Knopf mit data-bild trägt seine Beschriftung in data-titel und
 * — sobald es Bilder gibt — die grosse Fassung in data-quelle. Fehlt
 * data-quelle, zeigt der Lichtkasten den leeren Rahmen und die
 * Beschriftung; so weit ist die Bildauswahl noch nicht.
 */
(() => {
const GRUPPE = '[data-lichtkasten]';

/* Welcher Lichtkasten ist gerade offen, und bei welchem Bild. */
let offen = null;
let stelle = 0;

function bilder(gruppe) {
  return [...gruppe.querySelectorAll('[data-bild]')];
}

function kastenVon(gruppe) {
  return document.getElementById(gruppe.getAttribute('data-lichtkasten'));
}

/* Ein Bild anzeigen. Läuft im Kreis: hinter dem letzten kommt das erste.
   Das ist Absicht — bei einer Strecke ist das Ende keine Sackgasse. */
function zeige(nr) {
  if (!offen) return;
  const liste = bilder(offen.gruppe);
  if (!liste.length) return;

  stelle = (nr % liste.length + liste.length) % liste.length;
  const quelle = liste[stelle];

  const titel = quelle.getAttribute('data-titel') || '';
  const adresse = quelle.getAttribute('data-quelle') || '';
  const bild = offen.kasten.querySelector('.lichtkasten__bild > img');

  if (bild) {
    /* Kein Bild in der Auswahl: das <img> bleibt weg, der Rahmen steht.
       Ein <img> mit leerem src lädt in manchen Browsern die Seite selbst
       noch einmal — deshalb das Attribut wirklich entfernen. */
    if (adresse) { bild.src = adresse; bild.alt = titel; bild.hidden = false; }
    else { bild.removeAttribute('src'); bild.hidden = true; }
  }

  const titelEl = offen.kasten.querySelector('.lichtkasten__titel');
  if (titelEl) titelEl.textContent = titel;

  const zaehler = offen.kasten.querySelector('.lichtkasten__zaehler');
  if (zaehler) zaehler.textContent = `${stelle + 1} von ${liste.length}`;

  /* Die Markierung in der Vorschauleiste. aria-current, damit der Zustand
     nicht allein an der Kante hängt — genau die Regel aus docs/brand.md. */
  const vorschauen = [...offen.kasten.querySelectorAll('.lichtkasten__vorschau')];
  vorschauen.forEach((v, i) => {
    if (i === stelle) v.setAttribute('aria-current', 'true');
    else v.removeAttribute('aria-current');
  });

  /* Das aktuelle Vorschaubild in die Mitte rollen. scroll-behavior steht
     in base.css auf smooth und ist dort in der Media-Abfrage für
     prefers-reduced-motion abgedeckt — hier ist nichts nachzuholen. */
  vorschauen[stelle]?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

/* Öffnen. Die Vorschauleiste im Kasten wird aus der Gruppe gespiegelt —
   das ist die einzige Stelle, an der dieses Skript Markup schreibt, und
   sie ist unvermeidbar: welche Bilder in der Strecke stehen, weiss erst
   die Seite. */
function oeffne(gruppe, nr) {
  const kasten = kastenVon(gruppe);
  if (!kasten || typeof kasten.showModal !== 'function') return;

  const leiste = kasten.querySelector('.lichtkasten__leiste');
  if (leiste) {
    leiste.replaceChildren(...bilder(gruppe).map((b, i) => {
      const knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'lichtkasten__vorschau';
      knopf.dataset.zuBild = String(i);
      /* Nur das Bild selbst, nicht die Beschriftung darunter: ein
         Vorschaubild mit Text darin wäre kein Vorschaubild mehr. Den
         Namen bekommt der Knopf gleich darunter, für Vorleseprogramme. */
      const bild = b.querySelector('img, .verhaeltnis');
      if (bild) knopf.append(bild.cloneNode(true));
      const name = document.createElement('span');
      name.className = 'visually-hidden';
      name.textContent = b.getAttribute('data-titel') || `Bild ${i + 1}`;
      knopf.append(name);
      return knopf;
    }));
  }

  offen = { gruppe, kasten };
  zeige(nr);
  kasten.showModal();
}

/* ---------------------------------------------------------- Bedienung */

document.addEventListener('click', (e) => {
  const ziel = e.target;

  /* Ein Bild der Strecke öffnet den Lichtkasten bei genau diesem Bild. */
  const quelle = ziel.closest?.('[data-bild]');
  if (quelle) {
    const gruppe = quelle.closest(GRUPPE);
    if (gruppe) { oeffne(gruppe, bilder(gruppe).indexOf(quelle)); return; }
  }

  if (!offen) return;

  const vorschau = ziel.closest?.('[data-zu-bild]');
  if (vorschau) { zeige(Number(vorschau.dataset.zuBild)); return; }

  const pfeil = ziel.closest?.('[data-lichtkasten-schritt]');
  if (pfeil) zeige(stelle + Number(pfeil.dataset.lichtkastenSchritt));
});

/* Pfeiltasten blättern. Escape schliesst — das macht <dialog> selbst. */
document.addEventListener('keydown', (e) => {
  if (!offen || !offen.kasten.open) return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); zeige(stelle - 1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); zeige(stelle + 1); }
});

/* Aufräumen, sobald der Kasten zu ist — egal wodurch: X, Escape oder
   Klick daneben. Sonst blättern die Pfeiltasten in einem Kasten weiter,
   den niemand mehr sieht. */
document.addEventListener('close', (e) => {
  if (offen && e.target === offen.kasten) offen = null;
}, true);
})();
