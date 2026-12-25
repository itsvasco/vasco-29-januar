/* Textsatz K12, Runde 3 (A-291.16, Vasco 2026-12-01), abgeleitet vom gemeinsamen Textsatz K7 bis K11: alle Texte der Seite, je Sprache (gsw = Schweizerdeutsch, Standard; en = Englisch; pt = europäisches Portugiesisch).
   Aufbau: k(schluessel, gsw, en, pt). Ein Schlüssel mit «@attribut» ist der Wert eines Attributs (alt, aria-label, placeholder),
   sonst der Text des Elements mit data-t="schluessel". {name} und ähnliche Platzhalter füllt spiel.js.
   Die Sprache steht in der Adresse (?lang=en|pt) und im Speicher des Browsers. Ohne Angabe gilt Schweizerdeutsch. */
(function () {
  'use strict';
  const SPRACHEN = ['gsw', 'en', 'pt'];
  const LANG_TAG = { gsw: 'gsw-CH', en: 'en', pt: 'pt-PT' };
  /* Speicherschlüssel je Variante: kkN.sprache, N aus dem Ordner (…/k7/…); window.KK_SPRACHE übersteuert. */
  const ordner = (location.pathname.match(/\/k(\d+)\//) || [])[1];
  const SPEICHER = window.KK_SPRACHE || ('kk' + (ordner || 'texte') + '.sprache');
  const D = { gsw: {}, en: {}, pt: {} };
  const k = (s, g, e, p) => { D.gsw[s] = g; D.en[s] = e; D.pt[s] = p; };

  /* ---------- Seite, Kopf, Fuss ---------- */
  k('titel', `Einladung: Vasco wird 35`, `Vasco turns 35`, `O Vasco faz 35 anos`);
  k('beschreibung', `Bring dini Fründe mit! Vasco fiirt sin Geburtstag mit emene Töggeli-Turnier am legendäre Käsekick im TFCZ. Fritig, 29. Januar.`, `I'm celebrating my 35th birthday on 29 January 2027. Come along.`, `Festejo os meus 35 anos a 29 de janeiro de 2027. Aparece.`);
  k('laeuft', `Momänt …`, `Hold on …`, `Espera …`); /* auf dem Knopf, solange seine Anfrage läuft */
  k('zurueck', `Zrugg`, `Back`, `Voltar`);
  k('weiter', `Witer`, `Next`, `Seguinte`);
  k('kopf.datum', `29. Januar`, `29 January`, `29 de janeiro`);
  k('qr.text', `Mach d'Siite uf em Handy uf.`, `Open this page on your phone.`, `Abre a página no telemóvel.`);
  k('qr.bild@aria-label', `QR-Code mit der Adresse dieser Seite`, `QR code with the address of this page`, `Código QR com o endereço desta página`);

  /* ---------- 1 Start ---------- */
  k('start.l1', `*Vasco* wird *35*.`, `*Vasco* turns *35*.`, `O *Vasco* faz *35*.`);
  k('start.l2', `*Iiladig* zur Geburtstagsfiir
am 29. Januar in Züri`, `*Invitation* to the party
on 29 January in Zurich`, `*Convite* para a festa
a 29 de janeiro em Zurique`); /* «in Züri» Vasco 2026-12-02 */ /* fester Umbruch (Runde 11); white-space: pre-line in plakat.css */
  k('start.foto@alt', `Vasco lacht in d'Kamera, mit Sunnebrille und emene bunte Fächer i de Hand.`, `Vasco laughs at the camera, wearing sunglasses and holding a colourful fan.`, `O Vasco a rir para a câmara, de óculos de sol e com um leque colorido na mão.`);
  k('von', `{name} het dir d'Iiladig witergleitet.`, `{name} passed this invitation on to you.`, `{name} passou-te este convite.`);
  k('sprache.legende', `Sprach`, `Language`, `Língua`);

  /* ---------- 3 De Abig (Runde 3, Vasco 2026-12-01): drei Schritte. Ankommen mit Adresse und Google Maps, das Käsekick-Turnier, Kommen und Gehen (ersetzt das kalte «Gang, wänn's dir passt») ---------- */
  k('abend.titel', `De Abig`, `The evening`, `A noite`);
  k('abend.k1', `Ab *19:30* iitreffe`, `Arrive from *19:30*`, `Chegada a partir das *19:30*`);
  k('abend.t1', `Landenbergstrasse 10, 8037 Zürich`, `Landenbergstrasse 10, 8037 Zürich`, `Landenbergstrasse 10, 8037 Zurique`);
  k('abend.k2', `Käsekick-Turnier`, `Käsekick tournament`, `Torneio Käsekick`);
  k('abend.t2', `Plauschturnier bis ca. *23:30*. Kei Partner nötig, er wird *zueglost*.`, `Fun tournament until about *23:30*. No partner needed, one is *drawn* for you.`, `Torneio amigável até cerca das *23:30*. Não precisas de parceiro, é *sorteado*.`);
  k('abend.k4', `Ässe und Trinke`, `Food and drinks`, `Comer e beber`);
  k('abend.t4', `De ganz Abig git's *Walliser Raclette*, *Glüehwii* und anderi Getränk a de Clubbar.`, `All evening there's *Valais raclette*, *mulled wine* and other drinks at the club bar.`, `Durante toda a noite há *raclette do Valais*, *vinho quente* e outras bebidas no bar do clube.`);
  k('abend.k3', `Chumm und gang, wie's dir passt.`, `Come and go as you like.`, `Chega e sai como te der jeito.`);
  k('abend.t3', `Bus und Zug fahred au spat no.`, `Buses and trains still run late.`, `Há autocarros e comboios até tarde.`);
  k('abend.maps@aria-label', `Adresse uf Google Maps öffne, neus Fänschter`, `Open the address on Google Maps, new window`, `Abrir a morada no Google Maps, nova janela`);

  /* ---------- 6 Teilnahme: eigener Name ---------- */
  k('teil.titel', `Chunnsch allei oder *bringsch* no *10 Lüüt* mit?`, `Coming alone, or bringing *10 people*?`, `Vens só ou trazes mais *10 pessoas*?`);
  k('teil.gesendet', `Dini Zuesag isch gschickt. Name und Lüüt chasch no ändere.`, `Your reply has been sent. You can still change name and guests.`, `A tua resposta já foi enviada. Ainda podes alterar o nome e os convidados.`);
  k('name.vorname', `Din Vorname`, `Your first name`, `O teu nome próprio`);
  k('name.fehlt', `Gib din Vorname ii.`, `Enter your first name.`, `Indica o teu nome próprio.`);
  k('name.vergeben', `De Name git's scho. Bisch nöd du das? Dänn schriib no din Nachname oder es Initial dezue, zum Bispiil Sara M.`, `This name is already taken. Not you? Then add your surname or an initial, for example Sara M.`, `Este nome já existe. Não és tu? Então junta o teu apelido ou uma inicial, por exemplo Sara M.`); /* Vasco 2026-12-02 */
  k('name.lang', `Din Name dörf höchstens {max} Zeiche ha.`, `Your name can have {max} characters at most.`, `O teu nome pode ter no máximo {max} carateres.`);
  k('email.label', `Dini E-Mail`, `Your email`, `O teu e-mail`);
  k('email.bekannt', `Dini E-Mail han ich scho. Füll s'Fäld nume us, wänn du sie ändere wotsch.`, `I already have your email. Only fill this in if you want to change it.`, `Já tenho o teu e-mail. Preenche só se o quiseres mudar.`);
  k('email.fehlt', `Gib dini E-Mail-Adrässe ii.`, `Enter your email address.`, `Indica o teu e-mail.`);
  k('email.nomal', `Dini Zuesag isch nüme aktiv. Gib dini E-Mail nomal ii.`, `Your sign-up is no longer active. Enter your email again.`, `A tua inscrição já não está ativa. Escreve outra vez o teu e-mail.`); /* A-291.19: auf einem anderen Gerät zurückgezogen */
  k('email.falsch', `Die E-Mail-Adrässe isch nöd komplett. Es Bispiil: erika@example.com`, `This email address isn't complete. Example: erika@example.com`, `Este e-mail não está completo. Exemplo: erika@example.com`);
  k('email.vergeben', `Die E-Mail isch scho aagmäldet.`, `This email is already signed up.`, `Este e-mail já está inscrito.`);
  k('email.lang', `D'E-Mail-Adrässe dörf höchstens {max} Zeiche ha.`, `The email address can have {max} characters at most.`, `O e-mail pode ter no máximo {max} carateres.`);
  /* A-291.19 (Vasco 2026-12-24): mit dem Vornamen zurück ins Profil, vom Start und von «Name vergeben» und «E-Mail vergeben» */
  k('wieder.knopf', `Ich bi scho aagmäldet`, `I'm already signed up`, `Já me inscrevi`);
  k('wieder.kurz', `Bi aagmäldet`, `I'm signed up`, `Já me inscrevi`); /* Start unter 375 px: Platz neben «Witer» */
  k('wieder.titel', `Zrugg zu dim Billett`, `Back to your ticket`, `Voltar ao teu bilhete`);
  k('wieder.text', `Gib de Vorname ii, wo du bi de Aamäldig gschribe hesch.`, `Enter the first name you signed up with.`, `Escreve o nome com que te inscreveste.`);
  k('wieder.senden', `Billett zeige`, `Show my ticket`, `Mostrar o bilhete`);
  k('wieder.unbekannt', `Under dem Name isch niemert aagmäldet. Hesch no en Nachname oder es Initial gschribe?`, `Nobody is signed up under this name. Did you add a surname or an initial?`, `Ninguém está inscrito com este nome. Juntaste o apelido ou uma inicial?`);
  k('wieder.neu', `Jetzt aamälde`, `Sign up now`, `Inscrever-me agora`);
  k('wieder.belegt', `Uf dem Gerät isch scho öpper anders aagmäldet. Gib dä Name ii.`, `Someone else is already signed up on this device. Enter that name.`, `Já há outra pessoa inscrita neste dispositivo. Escreve esse nome.`);
  k('wieder.zuviel', `Z'vill Versüech. Probier's i 10 Minute nomal.`, `Too many attempts. Try again in 10 minutes.`, `Demasiadas tentativas. Tenta outra vez daqui a 10 minutos.`);
  k('wieder.fehler', `Das het nöd klappet. Probier's spöter nomal.`, `That didn't work. Try again later.`, `Não funcionou. Tenta mais tarde.`);
  /* Mitglied TFCZ (Vasco 2026-12-02): einmal je Zusage, gilt für die ganze Gruppe */
  k('mitglied.label', `Ich bi Mitglied im TFCZ`, `I'm a TFCZ member`, `Sou sócio do TFCZ`);
  k('ticket.datum', `29. Januar 2027`, `29 January 2027`, `29 de janeiro de 2027`);
  k('ticket.ort', `Käsekick, Landenbergstrasse 10`, `Käsekick, Landenbergstrasse 10`, `Käsekick, Landenbergstrasse 10`);
  k('ticket.eine', `Person`, `person`, `pessoa`);
  k('ticket.viele', `Persone`, `people`, `pessoas`);

  /* ---------- 2 Käsekick (Runde 3: Titel in zwei Zeilen über die volle Breite; kein Satz zum Geld und kein Wort zum Minispiel; «Meh Infos» mit Raclette und Glühwein) ---------- */
  k('kaese.t1', `Ich fiire min Geburtstag`, `I'm celebrating my birthday`, `Festejo o meu aniversário`);
  k('kaese.t2', `am *Käsekick*.`, `at the *Käsekick*.`, `no *Käsekick*.`);
  k('kaese.h1', `Das isch es öffentlichs`, `It's a public fun`, `É um torneio de diversão`);
  k('kaese.h2', `Plauschturnier im`, `tournament at the`, `público no`);
  k('kaese.tfcz', `TFCZ`, `TFCZ`, `TFCZ`);
  k('kaese.tfcz@aria-label', `TFCZ, Website öffnet in neuem Tab`, `TFCZ, website opens in a new tab`, `TFCZ, o site abre num novo separador`);
  k('kaese.bahn@aria-label', `Bildstrecke, 10 Bilder vom Käsekick, vom Clublokal und vom Vasco, läuft vo elei witer`, `Picture strip, 10 photos of the Käsekick, the club and Vasco, keeps scrolling by itself`, `Faixa de imagens, 10 fotos do Käsekick, do clube e do Vasco, avança sozinha`);
  k('kaese.b1@alt', `Sächs Lüt vom TFCZ in blaue Trikots stönd nebenenand, de Vasco i de Mitti, alli mit emene Medaillebändel um de Hals und lached.`, `Six TFCZ members in blue jerseys stand side by side, Vasco in the middle. All wear medals and smile.`, `Seis membros do TFCZ de camisola azul lado a lado, o Vasco ao meio, todos com medalhas ao pescoço e a sorrir.`);
  k('kaese.b2@alt', `Mit emene Messer wird gschmolzene Raclette-Chäs uf Härdöpfel abgschabt, derzue Cornichons und Zwiible.`, `Melted raclette cheese is scraped with a knife onto potatoes, served with gherkins and pickled onions.`, `Queijo raclette derretido a ser raspado com uma faca para cima de batatas, com pepinos e cebolinhas em conserva.`);
  k('kaese.b3@alt', `Es Frau staht vor em Chüelschrank mit Bier und Getränk, drüber d'Getränkekarte uf em Bildschirm, links s'Schild «Zahlung bitte mit Karte».`, `A woman stands at the fridge full of beer and drinks, the drinks menu on a screen above and a «Zahlung bitte mit Karte» sign on the left.`, `Uma mulher junto ao frigorífico com cervejas e bebidas, por cima o menu das bebidas num ecrã e à esquerda o aviso «Zahlung bitte mit Karte».`);
  k('kaese.b4@alt', `Zwei Spieler i dunkelblaue Shirts vom Tischfussballclub Zürich stönd vo hinde am Kickertisch, links sitzed Zuschauer.`, `Two players in navy shirts of the Tischfussballclub Zürich stand at a foosball table, seen from behind, spectators sitting on the left.`, `Dois jogadores de t-shirt azul-marinho do Tischfussballclub Zürich, vistos de costas, numa mesa de matraquilhos, com espectadores sentados à esquerda.`);
  k('kaese.b5@alt', `Grosses Gruppebild vom TFCZ-Team i blaue Trikots vor de «Gold Finals»-Wand, vorne en Kickertisch.`, `Large group photo of the TFCZ team in blue jerseys in front of the «Gold Finals» wall, a foosball table in front.`, `Grande foto de grupo da equipa do TFCZ de camisola azul diante do painel «Gold Finals», com uma mesa de matraquilhos à frente.`);
  k('kaese.b6@alt', `En Maa mit Kappe luegt lächelnd uf en alte, bunte Kickertisch am Wasser, dehinter Schilf und Berge.`, `A man in a flat cap smiles down at an old, colourful foosball table by the water, reeds and mountains behind.`, `Um homem de boné sorri para uma mesa de matraquilhos antiga e colorida junto à água, com juncos e montanhas ao fundo.`);
  k('kaese.b7@alt', `Es volls Clublokal mit vilne Kickertische, a jedem spieled Lüt.`, `A packed club with many foosball tables, people playing at every one.`, `Um clube cheio de mesas de matraquilhos, com gente a jogar em todas.`);
  k('kaese.b8@alt', `De Vasco lächlet i d'Kamera und staht hinter emene chline Kickertisch «Gigi Riva» am Flughafe, nebedra en Koffer.`, `Vasco smiles at the camera behind a small «Gigi Riva» foosball table at an airport, a suitcase beside him.`, `O Vasco sorri para a câmara atrás de uma pequena mesa de matraquilhos «Gigi Riva» num aeroporto, com uma mala ao lado.`);
  k('kaese.b9@alt', `De Vasco im blaue TFCZ-Trikot spielt konzentriert a emene Kickertisch mit de Nummere 12 i ere Halle.`, `Vasco in a blue TFCZ jersey plays focused at foosball table number 12 in a sports hall.`, `O Vasco de camisola azul do TFCZ joga concentrado na mesa de matraquilhos número 12, num pavilhão.`);
  k('kaese.b10@alt', `De Vasco lacht im wiisse Shirt und stützt sich uf de Kickertisch.`, `Vasco laughs in a white shirt, leaning on the foosball table.`, `O Vasco ri, de t-shirt branca, apoiado na mesa de matraquilhos.`);
  k('kaese.b11@alt', `D'Halle vom TFCZ mit vielne Töggelikäschte i Reih und Glied.`, `The TFCZ hall with rows of foosball tables.`, `O pavilhão do TFCZ com filas de mesas de matraquilhos.`);
  k('kasten.label', `Bildstrecke, gross`, `Photo strip, large`, `Faixa de imagens, em grande`);
  k('kasten.zu', `Schliesse`, `Close`, `Fechar`);
  k('kasten.zaehler', `{i} vo {n}`, `{i} of {n}`, `{i} de {n}`);
  k('kaese.vor@aria-label', `Vorheriges Bild`, `Previous photo`, `Foto anterior`);
  k('kaese.nach@aria-label', `Nächstes Bild`, `Next photo`, `Foto seguinte`);
  k('kaese.summary', `Meh Infos`, `More info`, `Mais informação`);
  k('kaese.l1', `Es git *Raclette* und *Glüehwii*.`, `There's *raclette* and *mulled wine*.`, `Há *raclette* e *vinho quente*.`);
  k('kaese.l2', `Es Plausch-Töggeliturnier, würkli für de Spass. Profis sind nöd erwünscht.`, `A fun foosball tournament, truly just for fun. Pros aren't wanted.`, `Um torneio de matraquilhos a brincar, mesmo só por diversão. Profissionais não são desejados.`);
  k('kaese.l3', `Mir erwarted 50 bis 60 Lüüt insgesamt.`, `We expect 50 to 60 people in total.`, `Esperamos 50 a 60 pessoas no total.`);
  k('kaese.l4', `Es isch en öffentliche Alass. Es chömed au Lüüt, wo nöd im Club sind.`, `It's a public event. People from outside the club come too.`, `É um evento público. Também vem gente de fora do clube.`);

  /* ---------- 4 Kicker ---------- */
  k('zusage.titel', `Bisch debi?`, `Are you in?`, `Vens?`);
  k('zusage.ja', `Ja, ich bi debi`, `Yes, I'm in`, `Sim, eu vou`);
  k('zusage.nein', `Nei, ich cha nöd`, `No, I can't`, `Não, não posso`);
  k('zusage.nein2', `Nei, ich cha würkli nöd`, `No, I really can't`, `Não, mesmo não posso`);
  k('zusage.tisch@aria-label', `Kickertisch vo obe, en Torwart gäge en Torwart. Obe s'Nei-Tor, une s'Ja-Tor, i jedem staht de Vasco als Torwart. I de Mitti liit de Ball.`, `Foosball table from above, goalkeeper against goalkeeper. The no goal is at the top, the yes goal at the bottom, and Vasco stands in each as the goalkeeper. The ball lies in the middle.`, `Mesa de matraquilhos vista de cima, guarda-redes contra guarda-redes. Em cima a baliza do não, em baixo a do sim, e em cada uma está o Vasco como guarda-redes. A bola está ao meio.`);
  k('zusage.tor', `Tor! Ich fröi mich mega.`, `Goal! I'm so happy.`, `Golo! Fico mesmo contente.`);
  k('zusage.offen', `S'Ja-Tor isch offe.`, `The yes goal is open.`, `A baliza do sim está aberta.`);
  k('nein.s1', `Ghalte! Probier's nomal.`, `Saved! Try again.`, `Defendido! Tenta outra vez.`);
  k('nein.s2', `Nöd bi mir. Do chunnt nume Chäs dure.`, `Not on my watch. Only cheese gets through here.`, `Comigo não. Aqui só passa queijo.`);
  k('nein.s3', `Hahaha, das isch no härzig gsi.`, `Hahaha, that was cute.`, `Hahaha, que querido.`);
  k('nein.s4', `Mis Grosi schiesst herter.`, `My grandma shoots harder.`, `A minha avó remata com mais força.`);
  k('nein.s5', `Ich cha nümme. Du dörfsch absäge.`, `I can't go on. You may say no.`, `Já não consigo. Podes dizer que não.`);

  /* ---------- Absage ---------- */
  k('absage.ueber', `Abpfiff`, `Full time`, `Apito final`);
  k('absage.titel', `Schad. Ich bi am Bode.`, `Ouch. I'm devastated.`, `Que pena. Estou de rastos.`);
  /* A-291.19: Der Rückzug ist gescheitert, die Zusage gilt noch. Der Titel darf dann nicht nach angekommener Absage klingen. */
  k('absage.ueber.offen', `Nachspielziit`, `Stoppage time`, `Tempo de compensação`);
  k('absage.titel.offen', `Du bisch no aagmäldet.`, `You're still signed up.`, `A tua inscrição continua ativa.`);
  /* Ohne klare Antwort (Netz weg, Zeitlimit) kann der Rückzug gespeichert sein: weder Zusage noch Absage behaupten. */
  k('absage.titel.unklar', `Kei klari Antwort.`, `No clear answer.`, `Sem resposta clara.`);
  k('absage.fehler.unklar', `Ich weiss nöd, öb dini Absag aacho isch: {fehler}`, `I can't tell if your "no" went through: {fehler}`, `Não sei se o teu "não" chegou: {fehler}`);
  k('absage.foto@alt', `Vasco neigt de Chopf und luegt truurig, mit emene schwarze Plüschvogel um de Hals.`, `Vasco tilts his head and looks sad, with a black plush bird around his neck.`, `O Vasco inclina a cabeça e olha triste, com um pássaro de peluche preto ao pescoço.`);
  k('absage.lead', `Ich hät dich so gern debi gha. Schriib din Name ane, dänn weiss ich, wer mich im Stich laht.`, `I really wanted you there. Leave your name so I know who's abandoning me.`, `Queria mesmo que estivesses lá. Deixa o teu nome para eu saber quem me abandona.`);
  k('absage.knopf', `Ich han mer's anders überleit`, `I've changed my mind`, `Mudei de ideias`);
  /* Absage ohne vorherige Zusage: Vorname Pflicht (Vasco 2026-12-02), ohne E-Mail. «freiwillig» brauchen noch E-Mail und Begleiter. */
  k('feld.freiwillig', `freiwillig`, `optional`, `opcional`);
  k('absage.senden', `Absag abschicke`, `Send my reply`, `Enviar resposta`);
  k('absage.spiel', `Für die, wo chömed, gits es Minispiel. Du chasch es trotzdem spiele, eifach ohni Gwünn.`, `There's a mini game for everyone who's coming. You can still play, just without a prize.`, `Para quem vem, há um minijogo. Podes jogar na mesma, só que sem prémio.`);
  k('absage.spielen', `Zum Spiel`, `Play the game`, `Jogar`);
  k('absage.danke', `Danke, {name}. Ich weiss Bscheid.`, `Thanks, {name}. Good to know.`, `Obrigado, {name}. Fico a saber.`);

  /* ---------- Zeit und Adresse (Billett, De Abig); «Wo und wann» entfällt in Runde 2 ---------- */
  k('wo.uhr1', `Ab 19:30`, `From 19:30`, `A partir das 19:30`);

  /* ---------- 5 Teilnahme: Begleitung ---------- */
  k('beg.mehr', `+ no öpper`, `+ add someone`, `+ mais alguém`);
  k('beg.feld', `Vorname vo Begleitig {n}`, `First name of guest {n}`, `Nome próprio do acompanhante {n}`);
  k('beg.weg', `Begleitig {n} wägnäh`, `Remove guest {n}`, `Remover acompanhante {n}`);
  k('beg.weg1@aria-label', `Wägnäh`, `Remove`, `Remover`);
  k('beg.pipe', `Im Vorname isch kei «|» erlaubt.`, `A «|» isn't allowed in a first name.`, `Não é permitido «|» no nome próprio.`);

  /* ---------- 7 Spiel ---------- */
  k('spiel.titel', `Gwünnspiel`, `Prize game`, `Jogo com prémio`);
  k('spiel.intro1', `Platz so vill Ballön wie d'chasch.`, `Pop as many balloons as you can.`, `Rebenta quantos balões conseguires.`);
  k('spiel.intro2', `Wer *Erschte* wird, dem zahl ich de *ganz Abig*.`, `Whoever *wins* gets the *whole evening* on me.`, `Quem *ganhar* tem a *noite toda* paga por mim.`);
  /* Frist des Preises (Vasco 2026-12-01): Runden bis 28. Januar 2027, 23:59. Danach zählt die Rangliste keine neue Runde mehr, das Spiel bleibt spielbar. */
  k('frist.gilt', `Gilt für Rundine bis am 28. Januar 2027, 23:59.`, `Counts for rounds until 28 January 2027, 23:59.`, `Vale para rondas até 28 de janeiro de 2027, 23:59.`);
  k('frist.vorbei', `D'Rangliste isch sit em 28. Januar 2027, 23:59 zue. Spiele chasch wiiterhin, neui Rundine zelled nümme.`, `The leaderboard closed on 28 January 2027 at 23:59. You can still play, new rounds no longer count.`, `A classificação fechou a 28 de janeiro de 2027 às 23:59. Podes continuar a jogar, as novas rondas já não contam.`);
  k('spiel.abgmacht', `Abgmacht`, `Deal`, `Combinado`);
  k('spiel.ueberspringen', `Überspringe`, `Skip`, `Saltar`);
  k('hud.zeit', `Zit`, `Time`, `Tempo`);
  k('hud.tempo', `Tempo`, `Speed`, `Velocidade`);
  k('hud.punkte', `Punkt`, `points`, `pontos`);
  k('spiel.feld@aria-label', `Spielfeld. Mit Enter oder Leertaste platzt de nöchscht Ballon.`, `Playing field. Press Enter or Space to pop the next balloon.`, `Campo de jogo. Com Enter ou Espaço rebentas o balão seguinte.`);
  k('spiel.schneller', `Schnäller!`, `Faster!`, `Mais depressa!`);
  k('spiel.bonus', `Bonus`, `bonus`, `bónus`);
  k('erg.satz', `Du häsch {n} Punkt gholt.`, `You scored {n} points.`, `Fizeste {n} pontos.`);
  k('erg.punkt', `Punkt`, `points`, `pontos`);
  k('erg.nichtGespeichert', `Die Punkt sind nöd gspeicheret: {fehler}`, `The points were not saved: {fehler}`, `Os pontos não foram guardados: {fehler}`);
  k('erg.abbruch', `Die Punkt vo dä abbroche Rundi sind nöd gspeicheret: {fehler}`, `The points of the interrupted round were not saved: {fehler}`, `Os pontos da ronda interrompida não foram guardados: {fehler}`);
  k('erg.nochmal', `Nomal spiele`, `Play again`, `Jogar outra vez`);
  k('rang.titel', `Rangliste`, `Leaderboard`, `Classificação`);
  k('rang.leer', `No kei Rundi gspillt. Sei de Erscht.`, `No round played yet. Be the first.`, `Ainda ninguém jogou. Sê o primeiro.`);
  /* Vasco 2026-12-02: wer mit der eigenen Runde zuoberst steht, kriegt den Preis angekündigt (gilt erst, wenn es am 28. Januar so bleibt) */
  k('rang.erster', `*Platz 1!* Gratuliere, du bisch Erschte. Bliibsch det bis am 28. Januar um 23:59, zahl ich dir de *ganz Abig*. Jetzt heisst's: verteidige. Überholt dich öpper, schick ich dir es Mail.`, `*Number 1!* Congrats, you're in first place. Stay there until 28 January at 23:59 and the *whole evening* is on me. Now defend it. If someone overtakes you, I'll send you an email.`, `*Número 1!* Parabéns, estás em primeiro. Se ficares aí até 28 de janeiro às 23:59, pago-te a *noite toda*. Agora defende o lugar. Se alguém te ultrapassar, mando-te um e-mail.`);
  k('rang.hinweis', `Jede Name staht nume eimal, mit sinere beschte Rundi.`, `Each name appears once, with its best round.`, `Cada nome aparece uma vez, com a sua melhor ronda.`);
  k('rang.ausser', `usser Konkurränz`, `just for fun`, `fora de concurso`);
  k('ausser.intro', `Du spielsch usser Konkurränz, ohni Gwünn.`, `You're playing just for fun, without a prize.`, `Jogas fora de concurso, sem prémio.`);
  /* A-690: Abstand zum Platz darüber unter der eigenen Zeile (Punkte darüber minus eigene beste Runde plus 1; bei Gleichstand bleibt die frühere Runde vorne) */
  k('rang.abstand', `No {n} Punkt bis Platz {p}`, `{n} more points to reach place {p}`, `Faltam {n} pontos para o {p}.º lugar`);
  k('rang.abstand1', `No 1 Punkt bis Platz {p}`, `1 more point to reach place {p}`, `Falta 1 ponto para o {p}.º lugar`);
  k('rang.du', `(du)`, `(you)`, `(tu)`);
  k('rang.liste@aria-label', `Rangliste`, `Leaderboard`, `Classificação`);
  k('rang.beispiel', `Beispiel`, `Example`, `Exemplo`);
  k('regeln.summary', `So gaht's und was dä Priis isch`, `How it works and what the prize is`, `Como funciona e qual é o prémio`);
  k('regeln.text', `{sek} Sekunde Ballön platze, alli {stufe} Sekunde schnäller. Jedi Farb git anderi Punkt, mi Chopf en Bonus. De Töggeliball (−5) sprengt d'Ballön i sinere Nöchi, de chli Ball (−1) ziet en Punkt ab.`, `Pop balloons for {sek} seconds, faster every {stufe} seconds. Each colour scores differently, my head gives a bonus. The foosball bomb (−5) wipes out nearby balloons, the small ball (−1) costs a point.`, `{sek} segundos a rebentar balões, cada {stufe} segundos mais depressa. Cada cor vale pontos diferentes, a minha cabeça dá bónus. A bola de matraquilhos (−5) faz explodir os balões ao lado, a pequena (−1) tira um ponto.`);
  k('regeln.legende@aria-label', `Punkt je Farb`, `Points per colour`, `Pontos por cor`);
  k('regeln.preis', `Wer bis am 28. Januar 2027 um 23:59 Erschte uf de Rangliste isch, dem zahl ich de ganz Abig. Vorname und Punkt sind öffentlich.`, `Whoever is first on the leaderboard by 28 January 2027 at 23:59 gets the whole evening on me. First names and points are public.`, `Quem estiver em primeiro na classificação até 28 de janeiro de 2027 às 23:59 tem a noite toda paga por mim. Os nomes próprios e os pontos são públicos.`);

  /* ---------- 8 Schluss ---------- */
  k('schluss.merci0', `Danke für dini Aamäldig.`, `Thanks for signing up.`, `Obrigado pela inscrição.`);
  k('schluss.senden', `Zuesag abschicke`, `Send reply`, `Enviar resposta`);
  k('schluss.merci', `Danke, {name}, für dini Aamäldig.`, `Thanks for signing up, {name}.`, `Obrigado pela inscrição, {name}.`);
  k('schluss.gilt', `Mir gsehnd üs am 29. Januar ab 19:30.`, `See you on 29 January from 19:30.`, `Vemo-nos a 29 de janeiro, a partir das 19:30.`);
  /* Billett: je Person ein Gutschein (Vasco 2026-12-01). Vasco 2026-12-07: alle Gäste, nur Raclette */
  k('schein.fuer', `Guetschii für {name}`, `Voucher for {name}`, `Vale para {name}`);
  k('schein.was', `1 Raclette`, `1 raclette`, `1 raclette`);
  k('schein.liste@aria-label', `Guetschii, eine pro Person`, `Vouchers, one per person`, `Vales, um por pessoa`);
  k('schluss.kal', `Trag's i din Kaländer ii.`, `Add it to your calendar.`, `Põe na tua agenda.`);
  k('schluss.ics@aria-label', `Kaländer-Datei abelade, für Apple und anderi`, `Download the calendar file, for Apple and others`, `Descarregar o ficheiro de calendário, para Apple e outros`);
  k('schluss.google@aria-label', `Im Google-Kaländer iitrage, gaht i neuem Fänschter uf`, `Add to Google Calendar, opens in a new window`, `Pôr no Google Agenda, abre numa nova janela`);
  k('schluss.aendern', `Zuesag ändere`, `Change my reply`, `Alterar a resposta`);
  k('tafel.eine', `Person isch bis jetzt aagmäldet.`, `person has signed up so far.`, `pessoa inscrita até agora.`);
  k('tafel.viele', `Lüüt sind bis jetzt aagmäldet.`, `people have signed up so far.`, `pessoas inscritas até agora.`);
  k('schluss.nochmal', `Nomal spiele`, `Play again`, `Jogar outra vez`);
  k('schluss.teilen', `Wiitersäge`, `Spread the word`, `Passar a palavra`);

  /* ---------- Fehlermeldungen der Datenbank (kommen hochdeutsch) ---------- */
  k('fe.schnell', `Z'schnäll gange. Wart churz und probier's nomal.`, `Too fast. Wait a moment and try again.`, `Demasiado depressa. Espera um pouco e tenta outra vez.`);
  k('fe.eingabe', `D'Iigab stimmt nöd. Prüef Name, E-Mail und Begleitig.`, `The entry isn't valid. Check name, email and guests.`, `A entrada não é válida. Verifica o nome, o e-mail e os acompanhantes.`);
  k('fe.verbindung', `Kei Verbindig. Probier's nomal.`, `No connection. Try again.`, `Sem ligação. Tenta outra vez.`);
  k('fe.zuoft', `Du hesch d'Zuesag scho z'oft gänderet.`, `You've changed your reply too many times.`, `Já alteraste a resposta demasiadas vezes.`);
  k('fe.geraet', `Dis Gerät chan nöd erkänt werde. Lad d'Site nomal.`, `This device wasn't recognised. Reload the page.`, `Não foi possível reconhecer este dispositivo. Recarrega a página.`);
  k('absage.fehler', `Dini Absag isch no nöd aacho: {fehler}`, `Your "no" hasn't gone through yet: {fehler}`, `O teu "não" ainda não foi registado: {fehler}`);
  k('fe.speichern', `S'Speichere het nöd klappet. Probier's spöter nomal.`, `Saving failed. Try again later.`, `Não foi possível guardar. Tenta mais tarde.`);

  /* ---------- Kalender (.ics, Google), WhatsApp ---------- */
  k('ics.titel', `De Vasco fiirt: Käsekick im TFCZ`, `Vasco's birthday: Käsekick at the TFCZ`, `Festa do Vasco: Käsekick no TFCZ`);
  k('ics.text', `Käsekick, s'Plauschturnier vom Tischfussball Club Züri. Ab 19:30 Uhr, Aamäldeschluss fürs Turnier 21:30 Uhr. S'Finale isch meischtens vor Mitternacht.`, `Käsekick, the fun tournament of the Tischfussball Club Zürich. From 19:30, registration for the tournament closes at 21:30. The final is usually before midnight.`, `Käsekick, o torneio de diversão do Tischfussball Club Zürich. A partir das 19:30, inscrições para o torneio até às 21:30. A final costuma ser antes da meia-noite.`);
  k('ics.alarm', `Morn isch Käsekick`, `Käsekick is tomorrow`, `O Käsekick é amanhã`);
  k('wa.text', `Hey, de Vasco wird 35 und fiiret am Käsekick. Chumm doch au. {url}`, `Hey, Vasco turns 35 and is celebrating at the Käsekick. Come along. {url}`, `Olá, o Vasco faz 35 anos e festeja no Käsekick. Vem também. {url}`);

  /* ---------- Werkzeug ---------- */
  const q = new URLSearchParams(location.search).get('lang');
  let gespeichert = null;
  try { gespeichert = localStorage.getItem(SPEICHER); } catch (_) { /* Speicher gesperrt */ }
  let sprache = SPRACHEN.includes(q) ? q : SPRACHEN.includes(gespeichert) ? gespeichert : 'gsw';
  const t = (schluessel, w) => {
    let s = D[sprache][schluessel];
    if (s === undefined) s = D.gsw[schluessel];
    if (s === undefined) return schluessel;
    return w ? s.replace(/\{(\w+)\}/g, (m, n) => (w[n] === undefined ? m : String(w[n]))) : s;
  };
  /* Setzt alle Texte und Attribute der Seite in der gewählten Sprache. */
  function anwenden() {
    document.documentElement.lang = LANG_TAG[sprache];
    document.title = t('titel');
    const m = document.querySelector('meta[name="description"]'); if (m) m.setAttribute('content', t('beschreibung'));
    document.querySelectorAll('[data-t]').forEach((e) => {
      const text = t(e.getAttribute('data-t'), e.dataset);
      if (!e.dataset.stern) { e.textContent = text; return; }
      /* *Wort* wird zu <span class="…"> (Klasse aus data-stern), ohne innerHTML. */
      e.textContent = '';
      text.split('*').forEach((teil, i) => {
        if (!teil) return;
        if (i % 2) { const sp = document.createElement('span'); sp.className = e.dataset.stern; sp.textContent = teil; e.appendChild(sp); }
        else e.appendChild(document.createTextNode(teil));
      });
    });
    document.querySelectorAll('*').forEach((e) => {
      for (const a of Array.from(e.attributes)) {
        if (a.name.indexOf('data-ta-') === 0) e.setAttribute(a.name.slice(8), t(a.value));
      }
    });
  }
  function waehlen(neu) {
    if (!SPRACHEN.includes(neu)) return;
    sprache = neu;
    try { localStorage.setItem(SPEICHER, neu); } catch (_) { /* Speicher gesperrt */ }
    const u = new URL(location.href);
    if (neu === 'gsw') u.searchParams.delete('lang'); else u.searchParams.set('lang', neu);
    history.replaceState(null, '', u);
    anwenden();
  }
  /* Adresse dieser Seite ohne Suchteil, in der gewählten Sprache (für QR-Bild und WhatsApp). */
  const adresse = () => location.origin + location.pathname + (sprache === 'gsw' ? '' : '?lang=' + sprache);
  /* Vorübergehend eine andere Sprache setzen (ohne Speichern und ohne Adresse), um Texthöhen in allen Sprachen zu messen. */
  const probeweise = (neu) => { if (SPRACHEN.includes(neu)) sprache = neu; };
  window.TEXTE = { D, SPRACHEN, LANG_TAG, t, anwenden, waehlen, probeweise, adresse, sprache: () => sprache };
})();
