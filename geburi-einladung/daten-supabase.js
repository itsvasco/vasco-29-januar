// Datenzugriff Geburtstagseinladung: Supabase (BewerbKlick, Schema geburtstag) über die REST-Sichten und RPC (geb_absage_speichern, geb_name_frei, geb_eigener_platz).
// Der Schlüssel ist der öffentliche Publishable Key (für Browser vorgesehen, kein Geheimnis).
// Gleiche Signaturen wie das localStorage-Gegenstück in daten.js. Fehler sind Exceptions mit deutscher Meldung.
// Vertrag (Stand 2026-12-02, K12 live, Migration supabase/migrations/20261202_k12_live.sql):
//   geraet = geheimes Gerätetoken, UUID v4, einmal je Gerät erzeugt und lokal abgelegt, nie angezeigt.
//     Die Datenbank speichert nur seinen SHA-256. Es zählt die neueste Zeile je Gerät.
//   zusageSpeichern({geraet, name, email?, begleitung, mitglied?, sprache?, nachname?}) → Personen gesamt (Zahl)
//     email Pflicht bei einer neuen Zusage; ohne Angabe übernimmt die Datenbank die Adresse der bisherigen Zusage
//     desselben Geräts. mitglied gilt für die ganze Zusage. Wirft «Dieser Name ist schon vergeben.», wenn ein anderes
//     Gerät mit demselben Vornamen zugesagt hat (Gross und Klein egal).
//     Wirft «Diese E-Mail ist schon angemeldet.» (email_vergeben), wenn ein anderes Gerät mit aktiver Zusage dieselbe
//     Adresse trägt (Gross und Klein, Leerzeichen am Rand egal); dasselbe Gerät darf sie behalten (A-685).
//   zusageZurueckziehen({geraet, name}) → Personen gesamt (Zahl); die Datenbank leert dabei die E-Mail.
//   Pro Gerät eine Änderung pro 5 Sekunden (sonst «zu schnell»), höchstens 50 Änderungen.
//   absageSpeichern({geraet, name}) → true; Absage ohne Zusage mit Vorname, eine Zeile je Gerät, Drosselung wie oben.
//   nameFrei({geraet, name}) → true oder false
//   punkteSpeichern({name, punkte, geraet?}) → {gezaehlt: true|false}; false nach der Frist 28.01.2027 23:59
//     (Uhr der Datenbank). Danach stösst das Modul die Edge Function platz1-mail an (ohne Inhalt): sie sendet
//     offene Mails an Personen, die Platz 1 verloren haben.
//   rangliste()      Top 10 gewerteter Namen [{name, punkte, wertung}], je Name und Wertung die beste Runde; dazu Runden
//                    usser Konkurränz (wertung false: Gerät ohne aktuelle Zusage), A-689
//   eigenerPlatz({geraet, name}) → {platz, punkte, darueber, wertung} oder null (A-690, RPC geb_eigener_platz): eigener Platz
//                    (null usser Konkurränz), eigene beste Runde, Punkte des Platzes direkt darüber (null bei Platz 1 und usser
//                    Konkurränz). null, wenn die beste Runde dieses Namens nicht von diesem Gerät stammt. Nie ein fremder Name.
//   zusagenZaehlen() Zahl der Zusagen;  personenZaehlen() Zahl der Personen (Zusagen plus Begleiter)
//   Namen sind öffentlich nur in der Rangliste. Zusagen und Absagen liest Vasco im Supabase-Dashboard
//   (geburtstag.uebersicht, geburtstag.absagen_uebersicht).
const BASIS = 'https://bigitiioldqkvjrqkuvg.supabase.co';
const URL_REST = BASIS + '/rest/v1';
const URL_MAIL = BASIS + '/functions/v1/platz1-mail';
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
  if (/frist_vorbei/.test(text)) { const f = new Error('frist_vorbei'); f.frist = true; throw f; }
  if (/email_vergeben/.test(text)) throw new Error('Diese E-Mail ist schon angemeldet.');
  if (/name_vergeben/.test(text)) throw new Error('Dieser Name ist schon vergeben.');
  if (/zu_schnell/.test(text)) throw new Error('Das ging zu schnell. Bitte kurz warten und nochmals versuchen.');
  if (/zu_viele.*Geraet/.test(text)) throw new Error('Diese Zusage wurde zu oft geändert.');
  if (/geraet_ungueltig/.test(text)) throw new Error('Gerätekennung fehlt oder ist ungültig.');
  if (/email_fehlt|zusagen_email/.test(text)) throw new Error('Die Eingabe ist ungültig (Name, E-Mail oder Begleitung prüfen).');
  if (/check constraint|23514|eingabe_ungueltig/.test(text)) throw new Error('Die Eingabe ist ungültig (Name oder Begleitung prüfen).');
  throw new Error('Das Speichern hat nicht geklappt (Fehler ' + antwort.status + '). Bitte später nochmals versuchen.');
}

function sauber(wert) { return typeof wert === 'string' ? wert.trim() : ''; }
const json = { 'Content-Type': 'application/json' };

async function zusageEintragen(koerper) {
  await anfrage('/geb_zusage', { method: 'POST', headers: { ...json, Prefer: 'return=minimal' }, body: JSON.stringify(koerper) });
  return personenZaehlen();
}

export async function zusageSpeichern({ geraet, name, email, begleitung = [], mitglied, sprache, nachname } = {}) {
  const koerper = {
    geraet: sauber(geraet),
    name: sauber(name),
    begleitung: (Array.isArray(begleitung) ? begleitung : []).map(sauber).filter(Boolean),
    zusage: true,
    mitglied: mitglied === true,
  };
  if (sauber(email)) koerper.email = sauber(email).toLowerCase();
  if (sauber(sprache)) koerper.sprache = sauber(sprache);
  if (sauber(nachname)) koerper.nachname = sauber(nachname);
  return zusageEintragen(koerper);
}

export async function zusageZurueckziehen({ geraet, name } = {}) {
  return zusageEintragen({ geraet: sauber(geraet), name: sauber(name), begleitung: [], zusage: false });
}

export async function absageSpeichern({ geraet, name } = {}) {
  await anfrage('/rpc/geb_absage_speichern', { method: 'POST', headers: json, body: JSON.stringify({ geraet: sauber(geraet), name: sauber(name) }) });
  return true;
}

export async function nameFrei({ geraet, name } = {}) {
  const antwort = await anfrage('/rpc/geb_name_frei', { method: 'POST', headers: json, body: JSON.stringify({ geraet: sauber(geraet), name: sauber(name) }) });
  return (await antwort.json()) === true;
}

/* Stösst den Versand an. Ohne Kopfzeilen und ohne Inhalt (einfache Anfrage, kein CORS-Vorlauf); die Antwort zählt nicht. */
function mailAnstossen() {
  try { fetch(URL_MAIL, { method: 'POST', mode: 'no-cors', keepalive: true }).catch(() => {}); } catch { /* egal */ }
}

export async function punkteSpeichern({ name, punkte, geraet } = {}) {
  const koerper = { name: sauber(name), punkte: Math.round(Number(punkte)) };
  if (sauber(geraet)) koerper.geraet = sauber(geraet);
  try {
    await anfrage('/geb_runde', { method: 'POST', headers: { ...json, Prefer: 'return=minimal' }, body: JSON.stringify(koerper) });
  } catch (e) {
    if (e.frist) return { gezaehlt: false };
    throw e;
  }
  mailAnstossen();
  return { gezaehlt: true };
}

export async function rangliste() {
  const antwort = await anfrage('/geb_rangliste?select=name,punkte,wertung');
  return (await antwort.json()).map(({ name, punkte, wertung }) => ({ name, punkte, wertung: wertung !== false }));
}

export async function eigenerPlatz({ geraet, name } = {}) {
  const antwort = await anfrage('/rpc/geb_eigener_platz', { method: 'POST', headers: json, body: JSON.stringify({ geraet: sauber(geraet), name: sauber(name) }) });
  const [z] = await antwort.json();
  if (!z) return null;
  const zahl = (w) => (w === null || w === undefined ? null : Number(w));
  return { platz: zahl(z.platz), punkte: Number(z.punkte), darueber: zahl(z.punkte_darueber), wertung: z.wertung !== false };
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
