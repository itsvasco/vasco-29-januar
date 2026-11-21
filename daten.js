/* Datenzugriff (public/, Live-Gang A-291.14). Standard: echte Datenbank (daten-supabase.js, Kopie von assets/daten-supabase.js).
   Nur mit ?daten=lokal in der Adresse gilt localStorage dieses Browsers (Tests ohne Datenbank, nichts geht ins Netz).
   Beide Seiten haben denselben Vertrag (Dateikopf von assets/daten-supabase.js, Stand 2026-11-17):
     geraet()   UUID v4 dieses Geräts (kk9.geraet), nie angezeigt
     zusageSpeichern({geraet, name, begleitung:[vornamen], sprache?})  neu oder ersetzt die Zusage dieses Geräts; gibt die Zahl aller Personen zurück (A-291.8)
     zusageZurueckziehen({geraet, name})  die Zusage dieses Geräts zählt nicht mehr; gibt die neue Zahl zurück. Live drosselt die Datenbank (1 Änderung je 5 s, höchstens 50): «Das ging zu schnell …»
     punkteSpeichern({name, punkte})   name = Vorname, 0 bis MAX_RUNDE Punkte je Runde (Runde 20 s: 400; die Datenbank lässt noch 1000 zu, Teil 2 darf auf 400 senken)
     rangliste()      Top 10 einzelner Runden [{name, punkte}], beste zuerst, derselbe Name höchstens 3 Mal (Vasco 2026-11-18; gilt hier lokal,
                      die Datenbank baut Teil 2, die Oberfläche filtert zusätzlich)
     zusagenZaehlen() Zahl der Zusagen (Number)
     personenZaehlen() Zahl der Personen (Zusagen plus Begleiter, Number); nur diese Zahl zeigt die Seite
     Namen sind öffentlich nur in der Rangliste; die Zusagen liest Vasco in der Datenbank.
   Grenzen (wie die CHECKs der Datenbank): 1 Runde je Name pro 10 s, höchstens 30 Runden je Name, Name und Nachname 1 bis 40 Zeichen,
   Begleitung höchstens 30 Vornamen (Vasco 2026-11-17; die Datenbank wird von Teil 2 angepasst) zu 1 bis 30 Zeichen ohne «|», von 1 bis 40 Zeichen, keine Steuerzeichen,
   Handy 5 bis 20 Zeichen aus Ziffern, Leerzeichen, + ( ) / -. Fehler sind Exceptions mit deutscher Meldung.
   Zusätzlich nur auf dem Gerät: merkName (Vor- und Nachname), zugesagt (hat dieses Gerät schon zugesagt). */
(function () {
  'use strict';

  const GRENZEN = { MAX_RUNDE: 400, SPERRE_MS: 10000, MAX_RUNDEN: 30, NAME: 40, BEGLEITUNG: 30, BEGLEITER_NAME: 30, VON: 40, JE_NAME: 3 };
  const live = new URLSearchParams(location.search).get('daten') !== 'lokal';
  const norm = (n) => String(n || '').trim().toLocaleLowerCase('de-CH');
  const sauber = (w) => (typeof w === 'string' ? w.trim() : '');
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const K = { geraet: 'kk9.geraet', zusagen: 'kk9.zusagen', runden: 'kk9.runden', name: 'kk9.name', zugesagt: 'kk9.zugesagt' };
  const lies = (k, leer) => { try { return JSON.parse(localStorage.getItem(k)) || leer; } catch (_) { return leer; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* Speicher gesperrt */ } };

  /* ---------- lokal: gleicher Vertrag wie die Datenbank ---------- */
  const lokal = {
    /* Eine Zeile je Gerät (die neueste zählt): dasselbe Gerät ersetzt seine Zusage, es entsteht keine zweite. Gibt die Zahl aller Personen zurück.
       Lokal ohne Drosselung (nur die Datenbank drosselt: eine Änderung je 5 s, höchstens 50). */
    async zusageSpeichern({ geraet, name, nachname, begleitung = [], handy, von, sprache } = {}) {
      const g = sauber(geraet), n = sauber(name), nn = sauber(nachname), h = sauber(handy), v = sauber(von);
      const ungueltig = () => new Error('Die Eingabe ist ungültig (Name, Handy oder Begleitung prüfen).');
      const steuer = /[\u0000-\u001f\u007f]/;
      if (!UUID.test(g)) throw new Error('Gerätekennung fehlt oder ist ungültig.');
      if (!n || n.length > GRENZEN.NAME || steuer.test(n)) throw ungueltig();
      if (nn && (nn.length > GRENZEN.NAME || steuer.test(nn))) throw ungueltig();
      if (h && !/^\+?[0-9 ()/-]{5,20}$/.test(h)) throw ungueltig();
      if (v && (v.length > GRENZEN.VON || steuer.test(v))) throw ungueltig();
      const roh = (Array.isArray(begleitung) ? begleitung : []).map(sauber).filter(Boolean);
      if (roh.length > GRENZEN.BEGLEITUNG || roh.some((x) => x.length > GRENZEN.BEGLEITER_NAME || /[|]/.test(x) || steuer.test(x))) throw ungueltig();
      const alle = lies(K.zusagen, []);
      const i = alle.findIndex((z) => z.geraet === g);
      const jetzt = new Date().toISOString();
      const zeile = { id: g, geraet: g, name: n, nachname: nn, begleitung: roh, handy: h, von: v, sprache: sauber(sprache), am: i < 0 ? jetzt : alle[i].am };
      if (i < 0) alle.push(zeile); else { zeile.geaendert = jetzt; alle[i] = zeile; }
      schreib(K.zusagen, alle);
      return lokal.personenZaehlen();
    },
    /* Zurückziehen (Nei nach einer Zusage): die Zusage dieses Geräts zählt nicht mehr. Gibt die neue Zahl der Personen zurück. */
    async zusageZurueckziehen({ geraet, name } = {}) {
      const g = sauber(geraet);
      if (!UUID.test(g)) throw new Error('Gerätekennung fehlt oder ist ungültig.');
      schreib(K.zusagen, lies(K.zusagen, []).filter((z) => z.geraet !== g));
      return lokal.personenZaehlen();
    },
    async punkteSpeichern({ name, punkte } = {}) {
      const n = sauber(name), p = Math.round(Number(punkte));
      if (!n || n.length > GRENZEN.NAME || !(p >= 0 && p <= GRENZEN.MAX_RUNDE)) throw new Error('Die Eingabe ist ungültig (Name, Handy oder Begleitung prüfen).');
      const alle = lies(K.runden, []);
      const meine = alle.filter((r) => norm(r.name) === norm(n));
      if (meine.length >= GRENZEN.MAX_RUNDEN) throw new Error('Für diesen Namen sind schon genug Runden gespeichert.');
      const letzte = meine.reduce((m, r) => Math.max(m, r.t), 0);
      if (Date.now() - letzte < GRENZEN.SPERRE_MS) throw new Error('Das ging zu schnell. Bitte kurz warten und nochmals versuchen.');
      alle.push({ name: n, punkte: p, t: Date.now() });
      schreib(K.runden, alle);
    },
    async rangliste() {
      /* Beste zuerst; derselbe Name (ohne Beachtung von Gross und Klein) kommt höchstens GRENZEN.JE_NAME Mal vor. */
      const je = new Map();
      return lies(K.runden, []).slice().sort((a, b) => b.punkte - a.punkte || a.t - b.t)
        .filter((r) => { const k = norm(r.name), n = (je.get(k) || 0) + 1; je.set(k, n); return n <= GRENZEN.JE_NAME; })
        .slice(0, 10).map(({ name, punkte }) => ({ name, punkte }));
    },
    async zusagenZaehlen() { return lies(K.zusagen, []).length; },
    async personenZaehlen() { return lies(K.zusagen, []).reduce((s, z) => s + 1 + z.begleitung.length, 0); }
  };

  /* ---------- Gerät: Name und Zusage-Merker (nie in der Datenbank) ---------- */
  const merkName = {
    lesen() { return lies(K.name, { vorname: '', nachname: '' }); },
    setzen(vorname, nachname) { schreib(K.name, { vorname: sauber(vorname), nachname: sauber(nachname) }); }
  };
  const zugesagt = {
    lesen(vorname) { const z = lies(K.zugesagt, {})[norm(vorname)]; return z || null; },
    /* Die Zusage dieses Geräts, erkannt an der gespeicherten Id (nie am Vornamen): {vorname, personen, begleitung, id} oder null. */
    eigene() {
      const a = lies(K.zugesagt, {});
      const k = Object.keys(a).find((x) => a[x] && a[x].id);
      if (!k) return null;
      const z = a[k];
      return { vorname: z.vorname || k, personen: z.personen, begleitung: Array.isArray(z.begleitung) ? z.begleitung : [], id: z.id };
    },
    setzen(vorname, personen, begleitung, id) { const a = lies(K.zugesagt, {}); a[norm(vorname)] = { vorname, personen, begleitung, id: id || (a[norm(vorname)] || {}).id || null }; schreib(K.zugesagt, a); },
    entfernen(vorname) { const a = lies(K.zugesagt, {}); delete a[norm(vorname)]; schreib(K.zugesagt, a); }
  };

  /* randomUUID gibt es nur in sicherem Kontext (https, localhost); sonst UUID v4 aus getRandomValues (Version- und Variant-Bits gesetzt). */
  const neueUUID = () => {
    if (crypto.randomUUID) { try { return crypto.randomUUID(); } catch (_) { /* weiter mit getRandomValues */ } }
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };
  /* Gerätetoken (Vertrag A-291.8): UUID v4, einmal je Gerät mit crypto.randomUUID() erzeugt, lokal abgelegt, nie angezeigt. */
  let geraetSitzung = '';
  const geraet = () => {
    let g = geraetSitzung;
    if (!UUID.test(g)) try { g = localStorage.getItem(K.geraet) || ''; } catch (_) { g = ''; }
    if (!UUID.test(g)) { g = neueUUID(); try { localStorage.setItem(K.geraet, g); } catch (_) { /* dann gilt es nur für diese Sitzung */ } }
    geraetSitzung = g;
    return g;
  };
  const KK = { live, GRENZEN, merkName, zugesagt, geraet, bereit: false };
  const anbinden = (api) => {
    ['zusageSpeichern', 'zusageZurueckziehen', 'punkteSpeichern', 'rangliste', 'zusagenZaehlen', 'personenZaehlen'].forEach((f) => { KK[f] = api[f]; });
    KK.bereit = true;
  };
  window.KK = KK;
  window.KKBereit = live
    /* Fehlt das Modul oder die Verbindung, fällt die Seite sichtbar auf lokal zurück. */
    ? import('./daten-supabase.js').then((m) => { anbinden(m); return KK; })
        .catch(() => { anbinden(lokal); KK.live = false; return KK; })
    : Promise.resolve().then(() => { anbinden(lokal); return KK; });
})();
