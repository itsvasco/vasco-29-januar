/* Datenzugriff K12 live (public/, A-291.16). Standard: echte Datenbank (daten-supabase.js, Supabase BewerbKlick, Schema geburtstag).
   Nur mit ?daten=lokal in der Adresse gilt localStorage dieses Browsers (Tests ohne Datenbank, nichts geht ins Netz; die Rangliste zeigt dann Beispiele).
   Vertrag beider Seiten: Dateikopf von daten-supabase.js (Stand 2026-12-02). Zusätzlich nur auf dem Gerät: merkName, zugesagt, absage.eigene().
   Die Frist der Runden (28.01.2027 23:59, Zürich) prüft live die Datenbank mit ihrer eigenen Uhr; fristVorbei() steuert nur die Anzeige.
   Die E-Mail liegt nur in der Zusage (Datenbank), nie in merkName, zugesagt, der Adresse der Seite oder der Konsole. Löschung: Februar 2027. */
(function () {
  'use strict';

  const GRENZEN = { MAX_RUNDE: 400, SPERRE_MS: 10000, NAME: 40, BEGLEITUNG: 30, BEGLEITER_NAME: 30, VON: 40, JE_NAME: 1, EMAIL: 254 };
  /* E-Mail wie die geplante Datenbankregel: kein @, kein Leerraum und kein Steuerzeichen in den drei Teilen, ein Punkt nach dem @. */
  const EMAIL = /^[^@\s\u0000-\u001f\u007f]+@[^@\s\u0000-\u001f\u007f]+\.[^@\s\u0000-\u001f\u007f]+$/;
  const emailGueltig = (w) => typeof w === 'string' && w.trim().length <= GRENZEN.EMAIL && EMAIL.test(w.trim());
  const live = new URLSearchParams(location.search).get('daten') !== 'lokal';
  const norm = (n) => String(n || '').trim().toLocaleLowerCase('de-CH');
  const sauber = (w) => (typeof w === 'string' ? w.trim() : '');
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const K = { geraet: 'kk12.geraet', zusagen: 'kk12.zusagen', runden: 'kk12.runden', name: 'kk12.name', zugesagt: 'kk12.zugesagt', absagen: 'kk12.absagen' };
  /* Frist des Spielpreises: 28. Januar 2027, 23:59 in Zürich (im Januar UTC+1); die ganze Minute zählt noch. Bei jedem Aufruf neu gegen die Uhr geprüft. */
  const FRIST_MS = Date.parse('2027-01-28T23:59:59.999+01:00');
  const fristVorbei = () => Date.now() > FRIST_MS;
  const lies = (k, leer) => { try { return JSON.parse(localStorage.getItem(k)) || leer; } catch (_) { return leer; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* Speicher gesperrt */ } };

  /* ---------- lokal: gleicher Vertrag wie die Datenbank ---------- */
  const lokal = {
    /* Eine Zeile je Gerät (die neueste zählt): dasselbe Gerät ersetzt seine Zusage, es entsteht keine zweite. Gibt die Zahl aller Personen zurück.
       Lokal ohne Drosselung (nur die Datenbank drosselt: eine Änderung je 5 s, höchstens 50). */
    async zusageSpeichern({ geraet, name, nachname, email, begleitung = [], handy, von, sprache, mitglied } = {}) {
      const g = sauber(geraet), n = sauber(name), nn = sauber(nachname), h = sauber(handy), v = sauber(von);
      const ungueltig = () => new Error('Die Eingabe ist ungültig (Name, E-Mail oder Begleitung prüfen).');
      const steuer = /[\u0000-\u001f\u007f]/;
      if (!UUID.test(g)) throw new Error('Gerätekennung fehlt oder ist ungültig.');
      if (!n || n.length > GRENZEN.NAME || steuer.test(n)) throw ungueltig();
      if (nn && (nn.length > GRENZEN.NAME || steuer.test(nn))) throw ungueltig();
      if (h && !/^\+?[0-9 ()/-]{5,20}$/.test(h)) throw ungueltig();
      if (v && (v.length > GRENZEN.VON || steuer.test(v))) throw ungueltig();
      const roh = (Array.isArray(begleitung) ? begleitung : []).map(sauber).filter(Boolean);
      if (roh.length > GRENZEN.BEGLEITUNG || roh.some((x) => x.length > GRENZEN.BEGLEITER_NAME || /[|]/.test(x) || steuer.test(x))) throw ungueltig();
      const alle = lies(K.zusagen, []);
      if (alle.some((z) => z.geraet !== g && norm(z.name) === norm(n))) throw new Error('Dieser Name ist schon vergeben.');
      const i = alle.findIndex((z) => z.geraet === g);
      /* E-Mail: Pflicht bei einer neuen Zusage; beim Ersetzen ohne Angabe bleibt die gespeicherte. Immer in Kleinschrift. */
      const m = sauber(email).toLowerCase();
      if (m && !emailGueltig(m)) throw ungueltig();
      const mail = m || (i >= 0 ? alle[i].email || '' : '');
      if (!mail) throw ungueltig();
      if (alle.some((z) => z.geraet !== g && String(z.email || '').trim().toLowerCase() === mail)) throw new Error('Diese E-Mail ist schon angemeldet.'); /* A-685: eine Adresse nur bei einer Zusage */
      const jetzt = new Date().toISOString();
      const zeile = { id: g, geraet: g, name: n, nachname: nn, email: mail, begleitung: roh, mitglied: mitglied === true, handy: h, von: v, sprache: sauber(sprache), am: i < 0 ? jetzt : alle[i].am };
      if (i < 0) alle.push(zeile); else { zeile.geaendert = jetzt; alle[i] = zeile; }
      schreib(K.zusagen, alle);
      schreib(K.absagen, lies(K.absagen, []).filter((a) => a.geraet !== g)); /* wer zusagt, hat nicht mehr abgesagt */
      return lokal.personenZaehlen();
    },
    /* Zurückziehen (Nei nach einer Zusage): die Zusage dieses Geräts zählt nicht mehr. Gibt die neue Zahl der Personen zurück. */
    async zusageZurueckziehen({ geraet, name } = {}) {
      const g = sauber(geraet);
      if (!UUID.test(g)) throw new Error('Gerätekennung fehlt oder ist ungültig.');
      schreib(K.zusagen, lies(K.zusagen, []).filter((z) => z.geraet !== g));
      return lokal.personenZaehlen();
    },
    /* Eine Absage ohne vorherige Zusage: Vorname, keine E-Mail. Eine Zeile je Gerät, die neueste gilt. */
    async absageSpeichern({ geraet, name } = {}) {
      const g = sauber(geraet), n = sauber(name);
      if (!UUID.test(g)) throw new Error('Gerätekennung fehlt oder ist ungültig.');
      if (!n || n.length > GRENZEN.NAME || /[\u0000-\u001f\u007f]/.test(n)) throw new Error('Die Eingabe ist ungültig (Name oder Begleitung prüfen).');
      const alle = lies(K.absagen, []).filter((a) => a.geraet !== g);
      alle.push({ geraet: g, name: n, am: new Date().toISOString() });
      schreib(K.absagen, alle);
      return true;
    },
    async nameFrei({ geraet, name } = {}) { const g = sauber(geraet), n = norm(name); return !lies(K.zusagen, []).some((z) => z.geraet !== g && norm(z.name) === n); },
    async punkteSpeichern({ name, punkte, geraet } = {}) {
      const n = sauber(name), p = Math.round(Number(punkte)), g = UUID.test(sauber(geraet)) ? sauber(geraet) : '';
      if (!n || n.length > GRENZEN.NAME || !(p >= 0 && p <= GRENZEN.MAX_RUNDE)) throw new Error('Die Eingabe ist ungültig (Name, Handy oder Begleitung prüfen).');
      if (fristVorbei()) return { gezaehlt: false }; /* nach der Frist zählt die Rangliste keine neue Runde mehr */
      const alle = lies(K.runden, []);
      const meine = alle.filter((r) => norm(r.name) === norm(n));
      const letzte = meine.reduce((m, r) => Math.max(m, r.t), 0);
      if (Date.now() - letzte < GRENZEN.SPERRE_MS) throw new Error('Das ging zu schnell. Bitte kurz warten und nochmals versuchen.');
      alle.push({ name: n, punkte: p, t: Date.now(), geraet: g });
      schreib(K.runden, alle);
      return { gezaehlt: true };
    },
    async rangliste() {
      /* Beste zuerst; derselbe Name (ohne Beachtung von Gross und Klein) kommt höchstens GRENZEN.JE_NAME Mal (1, nur die beste Runde) vor. */
      /* A-689: wertung wie in der Datenbank, nur wenn das Gerät der Runde eine Zusage hat. */
      const je = new Map(), gaeste = new Set(lies(K.zusagen, []).map((z) => z.geraet));
      let gewertet = 0;
      return lies(K.runden, []).slice().sort((a, b) => b.punkte - a.punkte || a.t - b.t)
        .map((r) => ({ ...r, wertung: !!r.geraet && gaeste.has(r.geraet) }))
        .filter((r) => { const k = norm(r.name) + '|' + r.wertung, n = (je.get(k) || 0) + 1; je.set(k, n); return n <= GRENZEN.JE_NAME; })
        .map((r) => ({ ...r, rang: r.wertung ? ++gewertet : 0 }))
        .filter((r, _, alle) => {
          /* wie die Sicht: 10 gewertete; ungewertete nur ab den Punkten des 10. gewerteten (bei weniger als 10 alle), höchstens 10 */
          const zehnter = alle.find((x) => x.rang === 10);
          return r.wertung ? r.rang <= 10 : (!zehnter || r.punkte >= zehnter.punkte);
        })
        .filter((r, i, liste) => r.wertung || liste.slice(0, i + 1).filter((x) => !x.wertung).length <= 10)
        .map(({ name, punkte, wertung }) => ({ name, punkte, wertung }));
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
      return { vorname: z.vorname || k, personen: z.personen, begleitung: Array.isArray(z.begleitung) ? z.begleitung : [], id: z.id, mitglied: z.mitglied === true };
    },
    setzen(vorname, personen, begleitung, id, mitglied) { const a = lies(K.zugesagt, {}); a[norm(vorname)] = { vorname, personen, begleitung, id: id || (a[norm(vorname)] || {}).id || null, mitglied: mitglied === true }; schreib(K.zugesagt, a); },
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
  const absage = { eigene() { const g = geraet(); const a = lies(K.absagen, []).find((x) => x.geraet === g); return a ? String(a.name) : ''; } };
  const KK = { live, GRENZEN, emailGueltig, merkName, zugesagt, absage, geraet, FRIST_MS, fristVorbei, bereit: false };
  const anbinden = (api) => {
    ['zusageSpeichern', 'zusageZurueckziehen', 'punkteSpeichern', 'rangliste', 'zusagenZaehlen', 'personenZaehlen', 'absageSpeichern', 'nameFrei'].forEach((f) => { KK[f] = api[f]; }); /* fehlt eine Funktion, blendet die Seite das zugehörige Feld aus */
    KK.bereit = true;
  };
  window.KK = KK;
  window.KKBereit = live
    /* Live merkt sich das Gerät seine Absage zusätzlich lokal (nur Vorname, für absage.eigene() nach dem Neuladen); eine Zusage löscht den Merker. */
    ? import('./daten-supabase.js').then((m) => {
        const merkeAbsage = (g, n) => schreib(K.absagen, lies(K.absagen, []).filter((a) => a.geraet !== g).concat(n ? [{ geraet: g, name: n, am: new Date().toISOString() }] : []));
        anbinden({ ...m,
          async absageSpeichern(a = {}) { const r = await m.absageSpeichern(a); merkeAbsage(sauber(a.geraet), sauber(a.name)); return r; },
          async zusageSpeichern(a = {}) { const r = await m.zusageSpeichern(a); merkeAbsage(sauber(a.geraet), ''); return r; } });
        return KK; })
        /* Lädt das Modul nicht (zum Beispiel Funknetz weg), bleibt die Seite live: Speichern meldet «Keine Verbindung», nichts landet nur im Browser,
           die Rangliste bleibt leer (keine Beispiele). Prüfer-Befund 2 vom 2026-12-02. */
        .catch(() => {
          const weg = async () => { throw new Error('Keine Verbindung. Bitte Internet prüfen und nochmals versuchen.'); };
          anbinden({ zusageSpeichern: weg, zusageZurueckziehen: weg, punkteSpeichern: weg, absageSpeichern: weg, nameFrei: async () => true,
            rangliste: async () => [], zusagenZaehlen: async () => 0, personenZaehlen: async () => 0 });
          return KK; })
    : Promise.resolve().then(() => { anbinden(lokal); return KK; });
})();
