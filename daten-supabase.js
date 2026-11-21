// Datenzugriff Geburtstagseinladung: Supabase (BewerbKlick, Schema geburtstag) über die REST-Sichten.
// Der Schlüssel ist der öffentliche Publishable Key (für Browser vorgesehen, kein Geheimnis).
// Gleiche Signaturen wie das localStorage-Gegenstück. Fehler sind Exceptions mit deutscher Meldung.
// Vertrag (Stand 2026-11-20, A-291.8: Zusage ändern und zurückziehen):
//   geraet = geheimes Gerätetoken, UUID v4, einmal je Gerät erzeugt (crypto.randomUUID()) und lokal abgelegt,
//     nie angezeigt. Die Datenbank speichert nur seinen SHA-256. Es zählt die neueste Zeile je Gerät.
//   zusageSpeichern({geraet, name, begleitung, sprache?, nachname?}) → Personen gesamt (Zahl)
//     neu oder überschreibt die Zusage dieses Geräts; name = Vorname (Pflicht, 1 bis 40 Zeichen),
//     begleitung höchstens 30 Vornamen zu je 30 Zeichen, sprache 'gsw' | 'en' | 'pt'
//   zusageZurueckziehen({geraet, name}) → Personen gesamt (Zahl); die Zusage dieses Geräts zählt nicht mehr
//   Pro Gerät eine Änderung pro 5 Sekunden (sonst Fehler «zu schnell»), höchstens 50 Änderungen.
//   punkteSpeichern({name, punkte})   name = Vorname, öffentlich in der Rangliste; 0 bis 400 Punkte je Runde
//   rangliste()      Top 10 einzelner Runden [{name, punkte}], derselbe Name höchstens 3 Mal (seine 3 besten Runden)
//   zusagenZaehlen() Zahl der Zusagen
//   personenZaehlen() Zahl der Personen (Zusagen plus Begleiter)
//   Namen sind öffentlich nur in der Rangliste. Die Zusagen liest Vasco im Supabase-Dashboard
//   (geburtstag.uebersicht), Vasco 2026-11-17: «zeige nur Die Anzahl an Personen».
const URL_REST = 'https://bigitiioldqkvjrqkuvg.supabase.co/rest/v1';
const SCHLUESSEL = 'sb_publishable_k5J8LOA6I0qxgy2S5dFiMQ_kmxc9URp';

async function anfrage(pfad, optionen = {}) {
  let antwort;
  try {
    antwort = await fetch(URL_REST + pfad, {
      ...optionen,
      headers: { apikey: SCHLUESSEL, Authorization: 'Bearer ' + SCHLUESSEL, ...(optionen.headers || {}) },
    });
  } catch {
    throw new Error('Keine Verbindung. Bitte Internet prüfen und nochmals versuchen.');
  }
  if (antwort.ok) return antwort;
  let text = '';
  try { text = await antwort.text(); } catch { /* leer */ }
  if (/zu_schnell/.test(text)) throw new Error('Das ging zu schnell. Bitte kurz warten und nochmals versuchen.');
  if (/zu_viele.*Geraet/.test(text)) throw new Error('Diese Zusage wurde zu oft geändert.');
  if (/zu_viele/.test(text)) throw new Error('Für diesen Namen sind schon genug Runden gespeichert.');
  if (/geraet_ungueltig/.test(text)) throw new Error('Gerätekennung fehlt oder ist ungültig.');
  if (/check constraint|23514/.test(text)) throw new Error('Die Eingabe ist ungültig (Name oder Begleitung prüfen).');
  throw new Error('Das Speichern hat nicht geklappt (Fehler ' + antwort.status + '). Bitte später nochmals versuchen.');
}

function sauber(wert) { return typeof wert === 'string' ? wert.trim() : ''; }

async function zusageEintragen(koerper) {
  await anfrage('/geb_zusage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(koerper),
  });
  return personenZaehlen();
}

export async function zusageSpeichern({ geraet, name, begleitung = [], sprache, nachname } = {}) {
  const koerper = {
    geraet: sauber(geraet),
    name: sauber(name),
    begleitung: (Array.isArray(begleitung) ? begleitung : []).map(sauber).filter(Boolean),
    zusage: true,
  };
  if (sauber(sprache)) koerper.sprache = sauber(sprache);
  if (sauber(nachname)) koerper.nachname = sauber(nachname);
  return zusageEintragen(koerper);
}

export async function zusageZurueckziehen({ geraet, name } = {}) {
  return zusageEintragen({ geraet: sauber(geraet), name: sauber(name), begleitung: [], zusage: false });
}

export async function punkteSpeichern({ name, punkte } = {}) {
  await anfrage('/geb_runde', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ name: sauber(name), punkte: Math.round(Number(punkte)) }),
  });
}

export async function rangliste() {
  const antwort = await anfrage('/geb_rangliste?select=name,punkte');
  return (await antwort.json()).map(({ name, punkte }) => ({ name, punkte }));
}

export async function zusagenZaehlen() {
  const antwort = await anfrage('/geb_zusagen_zahl?select=zahl');
  const zeilen = await antwort.json();
  return Number(zeilen[0] ? zeilen[0].zahl : 0);
}

export async function personenZaehlen() {
  const antwort = await anfrage('/geb_zusagen_zahl?select=personen');
  const zeilen = await antwort.json();
  return Number(zeilen[0] ? zeilen[0].personen : 0);
}
