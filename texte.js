/* Gemeinsamer Textsatz K7 bis K11 (A-291.9 bis A-291.13), abgeleitet von k5v4: alle Texte der Seite, je Sprache (gsw = Schweizerdeutsch, Standard; en = Englisch; pt = europäisches Portugiesisch).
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
  k('titel', `De Vasco wird 35`, `Vasco turns 35`, `O Vasco faz 35 anos`);
  k('beschreibung', `Ich fiire am 29. Januar 2027 min 35. Geburtstag. Chumm doch verbi.`, `I'm celebrating my 35th birthday on 29 January 2027. Come along.`, `Festejo os meus 35 anos a 29 de janeiro de 2027. Aparece.`);
  k('ballone', `Ballön platzt:`, `Balloons popped:`, `Balões rebentados:`);
  k('zurueck', `Zrugg`, `Back`, `Voltar`);
  k('weiter', `Witer`, `Next`, `Seguinte`);
  k('qr.text', `Mach d'Siite uf em Handy uf.`, `Open this page on your phone.`, `Abre a página no telemóvel.`);
  k('qr.bild@aria-label', `QR-Code mit der Adresse dieser Seite`, `QR code with the address of this page`, `Código QR com o endereço desta página`);

  /* ---------- 1 Start ---------- */
  k('umschlag.fuer', `Für dich`, `For you`, `Para ti`);
  k('umschlag.fuer.name', `Für {name}`, `For {name}`, `Para {name}`);
  k('umschlag.tipp', `Tipp zum Uufmache`, `Tap to open`, `Toca para abrir`);
  k('umschlag.oeffnen', `Umschlag uufmache`, `Open the envelope`, `Abrir o envelope`);
  k('start.l1', `*Vasco* wird *35*.`, `*Vasco* turns *35*.`, `O *Vasco* faz *35*.`);
  k('start.l2', `*Iiladig* zur Geburtstagsfiir am 29. Januar`, `*Invitation* to the party on 29 January`, `*Convite* para a festa a 29 de janeiro`);
  k('start.foto@alt', `Vasco lacht in d'Kamera, mit Sunnebrille und emene bunte Fächer vor ere schwarze Wand voller Herze.`, `Vasco laughs at the camera, wearing sunglasses and holding a colourful fan in front of a black wall full of hearts.`, `O Vasco a rir para a câmara, de óculos de sol e com um leque colorido, à frente de uma parede preta cheia de corações.`);
  k('von', `{name} het dir d'Iiladig witergleitet.`, `{name} passed this invitation on to you.`, `{name} passou-te este convite.`);
  k('sprache.legende', `Sprach`, `Language`, `Língua`);

  /* ---------- 5 Teilnahme: eigener Name ---------- */
  k('teil.titel', `Chunnsch allei oder bringsch no 10 Lüüt mit?`, `Coming alone, or bringing 10 people?`, `Vens só ou trazes mais 10 pessoas?`);
  k('teil.gesperrt', `Dini Zuesag isch gschickt.`, `Your reply has been sent.`, `A tua resposta já foi enviada.`);
  k('teil.gesendet', `Dini Zuesag isch gschickt. Name und Lüüt chasch no ändere.`, `Your reply has been sent. You can still change name and guests.`, `A tua resposta já foi enviada. Ainda podes alterar o nome e os convidados.`);
  k('name.vorname', `Din Vorname`, `Your first name`, `O teu nome próprio`);
  k('name.fehlt', `Ohni Vorname weiss ich nöd, wer da spielt.`, `Without a first name I won't know who's playing.`, `Sem nome próprio não sei quem está a jogar.`);
  k('name.lang', `Din Name dörf höchstens {max} Zeiche ha.`, `Your name can have {max} characters at most.`, `O teu nome pode ter no máximo {max} carateres.`);

  /* ---------- 3 Käsekick ---------- */
  k('kaese.titel', `Vom *Käsekick* im TFCZ han ich dir sicher scho verzellt.`, `I'm sure I told you about the *Käsekick* at the TFCZ.`, `Com certeza já te falei do *Käsekick* no TFCZ.`);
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
  k('kaese.p1@aria-label', `Bild 1`, `Photo 1`, `Foto 1`);
  k('kaese.p2@aria-label', `Bild 2`, `Photo 2`, `Foto 2`);
  k('kaese.p3@aria-label', `Bild 3`, `Photo 3`, `Foto 3`);
  k('kaese.p4@aria-label', `Bild 4`, `Photo 4`, `Foto 4`);
  k('kaese.p5@aria-label', `Bild 5`, `Photo 5`, `Foto 5`);
  k('kaese.p6@aria-label', `Bild 6`, `Photo 6`, `Foto 6`);
  k('kaese.p7@aria-label', `Bild 7`, `Photo 7`, `Foto 7`);
  k('kaese.p8@aria-label', `Bild 8`, `Photo 8`, `Foto 8`);
  k('kaese.p9@aria-label', `Bild 9`, `Photo 9`, `Foto 9`);
  k('kaese.p10@aria-label', `Bild 10`, `Photo 10`, `Foto 10`);
  k('kasten.label', `Bildstrecke, gross`, `Photo strip, large`, `Faixa de imagens, em grande`);
  k('kasten.zu', `Schliesse`, `Close`, `Fechar`);
  k('kasten.zaehler', `{i} vo {n}`, `{i} of {n}`, `{i} de {n}`);
  k('kaese.vor@aria-label', `Vorheriges Bild`, `Previous photo`, `Foto anterior`);
  k('kaese.nach@aria-label', `Nächstes Bild`, `Next photo`, `Foto seguinte`);
  k('kaese.punkte@aria-label', `Bild wählen`, `Choose a photo`, `Escolher uma foto`);
  k('kaese.hervor', `Zuefällig isch es *am gliiche Tag* wie min Geburtstag.`, `By chance, it's *on the same day* as my birthday.`, `Por acaso, é *no mesmo dia* do meu aniversário.`);
  k('kaese.summary', `Meh Infos`, `More info`, `Mais informação`);
  k('kaese.l1', `Plauschturnier für Aafänger und Amateur. Alli sind willkomme.`, `A fun tournament for beginners and amateurs. Everyone is welcome.`, `Torneio de diversão para principiantes e amadores. Todos são bem-vindos.`);
  k('kaese.l2', `*5 Franke* mit Walliser *Raclette*.`, `*CHF 5*, with Valais *raclette*.`, `*CHF 5*, com *raclette* do Valais.`);
  k('kaese.l3', `*Getränk* git's au.`, `There are *drinks* too.`, `Também há *bebidas*.`);
  k('kaese.l4', `*Chumm und gang, wänn's dir passt.*`, `*Come and go whenever it suits you.*`, `*Chega e sai quando te der jeito.*`);
  k('kaese.l5', `Din Partner wird dir immer zueglost.`, `Your partner is always drawn for you.`, `O teu parceiro é sempre sorteado.`);
  k('kaese.l6', `Allei cho gaht. Alli mitbringe au.`, `Come alone, or bring everyone.`, `Vem sozinho ou traz toda a gente.`);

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
  k('nein.s4', `Mini Grosi schiesst herter.`, `My grandma shoots harder.`, `A minha avó remata com mais força.`);
  k('nein.s5', `Ich cha nümme. Du dörfsch absäge.`, `I can't go on. You may say no.`, `Já não consigo. Podes dizer que não.`);

  /* ---------- Absage ---------- */
  k('absage.ueber', `Abpfiff`, `Full time`, `Apito final`);
  k('absage.titel', `Schad, ich bi truurig.`, `Oh no, I'm really sad.`, `Que pena, fico triste.`);
  k('absage.foto@alt', `Vasco neigt de Chopf und luegt truurig, mit emene schwarze Plüschvogel um de Hals.`, `Vasco tilts his head and looks sad, with a black plush bird around his neck.`, `O Vasco inclina a cabeça e olha triste, com um pássaro de peluche preto ao pescoço.`);
  k('absage.lead', `Ich hät dich so gern debi gha.`, `I wish you were there.`, `Queria que estivesses lá.`);
  k('absage.knopf', `Ich han mer's anders überleit`, `I've changed my mind`, `Mudei de ideias`);

  /* ---------- 5 Wo und wann ---------- */
  k('wo.ueber', `Fritig, 29.01.2027`, `Friday, 29.01.2027`, `Sexta-feira, 29.01.2027`);
  k('wo.titel', `Chumm wänn d'chasch`, `Come when you can`, `Vem quando puderes`);
  k('wo.titel2', `und mit wem d'wotsch`, `and bring who you like`, `e com quem quiseres`);
  k('wo.ende', `Und gang wänn's dir passt.`, `Go whenever you like.`, `E vai quando te der jeito.`);
  k('wo.uhr@aria-label', `Es Zifferblatt. De Zeiger staht uf 19:30 Uhr.`, `A clock face. The hands show 19:30.`, `Um mostrador de relógio. Os ponteiros marcam as 19:30.`);
  k('wo.uhr1', `Ab 19:30`, `From 19:30`, `A partir das 19:30`);
  k('wo.uhr2', `Um 21:30 Uhr isch Aamäldeschluss fürs Turnier.`, `Registration for the tournament closes at 21:30.`, `As inscrições para o torneio fecham às 21:30.`);
  k('wo.zug@aria-label', `Es Züügli fahrt is Bahnhöfli Wipkingen ii. Am vordere Fenschter luegt de Vasco als Lokführer use.`, `A little train rolls into Wipkingen station. Vasco looks out of the front window as the driver.`, `Um comboiozinho entra na estação de Wipkingen. Na janela da frente, o Vasco espreita como maquinista.`);
  k('wo.zug1', `Vor Mitternacht isch meischtens Schluss`, `Usually over before midnight`, `Costuma acabar antes da meia-noite`);
  k('wo.park1', `Parkiere`, `Parking`, `Estacionamento`);
  k('wo.park2', `Kei Parkplatz. Blaui Zone und Parkhüüser i de Nöchi.`, `No parking of our own. Blue zone and car parks nearby.`, `Sem estacionamento próprio. Zona azul e parques perto.`);
  k('wo.karte@aria-label', `Chli Charte. Vom Bahnhof Wipkingen gahsch zwei Minute zu Fuess zum TFCZ-Clublokal a de Landenbergstrasse.`, `A small map. From Wipkingen station it's a two-minute walk to the TFCZ club on Landenbergstrasse.`, `Um mapa pequeno. Da estação de Wipkingen são dois minutos a pé até ao clube do TFCZ, na Landenbergstrasse.`);
  k('wo.bhf', `Bhf Wipkingen`, `Wipkingen stn.`, `Est. Wipkingen`);
  k('wo.min', `2 Min. zu Fuess`, `2 min. on foot`, `2 min. a pé`);
  k('wo.adr1', `Adresse`, `Address`, `Morada`);
  k('wo.adr2', `Landenbergstrasse 10, 8037 Zürich`, `Landenbergstrasse 10, 8037 Zürich`, `Landenbergstrasse 10, 8037 Zurique`);
  k('wo.adr3', `2 Minute vom Bahnhof Wipkinge`, `2 minutes from Wipkingen station`, `A 2 minutos da estação de Wipkingen`);

  /* ---------- 5 Teilnahme: Begleitung ---------- */
  k('beg.mehr', `+ no öpper`, `+ add someone`, `+ mais alguém`);
  k('beg.vorname@placeholder', `Vorname`, `First name`, `Nome próprio`);
  k('beg.feld', `Vorname vo Begleitig {n}`, `First name of guest {n}`, `Nome próprio do acompanhante {n}`);
  k('beg.weg', `Begleitig {n} wägnäh`, `Remove guest {n}`, `Remover acompanhante {n}`);
  k('beg.weg1@aria-label', `Wägnäh`, `Remove`, `Remover`);
  k('beg.pipe', `Im Vorname isch kei «|» erlaubt.`, `A «|» isn't allowed in a first name.`, `Não é permitido «|» no nome próprio.`);

  /* ---------- 7 Spiel ---------- */
  k('spiel.titel', `Ballon-Platze`, `Balloon Pop`, `Rebenta Balões`);
  k('spiel.intro1', `Chlises Minispiel mit eme Priis.`, `A mini-game with a prize.`, `Um minijogo com prémio.`);
  k('spiel.intro2', `Platz so vill Ballön wie d'chasch.`, `Pop as many balloons as you can.`, `Rebenta quantos balões puderes.`);
  k('spiel.ueberspringen', `Überspringe`, `Skip`, `Saltar`);
  k('hud.zeit', `Zit`, `Time`, `Tempo`);
  k('hud.tempo', `Tempo`, `Speed`, `Velocidade`);
  k('hud.punkte', `Punkt`, `points`, `pontos`);
  k('spiel.feld@aria-label', `Spielfeld. Mit Enter oder Leertaste platzt de nöchscht Ballon.`, `Playing field. Press Enter or Space to pop the next balloon.`, `Campo de jogo. Com Enter ou Espaço rebentas o balão seguinte.`);
  k('spiel.schneller', `Schnäller!`, `Faster!`, `Mais depressa!`);
  k('spiel.bonus', `Bonus`, `bonus`, `bónus`);
  k('erg.titel', `Rundi verbi`, `Round over`, `Fim da ronda`);
  k('erg.titelMax', `Alles platzt!`, `Everything pops!`, `Tudo rebenta!`);
  k('erg.punkt', `Punkt`, `points`, `pontos`);
  k('erg.max', `Maximum. Meh als {max} Punkt git's nöd.`, `Maximum. There are no more than {max} points.`, `Máximo. Não há mais de {max} pontos.`);
  k('erg.null', `Null Punkt. Probier's nomal.`, `Zero points. Try again.`, `Zero pontos. Tenta outra vez.`);
  k('erg.stark', `Starki Rundi.`, `Great round.`, `Grande ronda.`);
  k('erg.gut', `Ganz guet.`, `Pretty good.`, `Nada mal.`);
  k('erg.nichtGespeichert', `Die Punkt sind nöd gspeicheret: {fehler}`, `The points were not saved: {fehler}`, `Os pontos não foram guardados: {fehler}`);
  k('erg.abbruch', `Die Punkt vo dä abbroche Rundi sind nöd gspeicheret: {fehler}`, `The points of the interrupted round were not saved: {fehler}`, `Os pontos da ronda interrompida não foram guardados: {fehler}`);
  k('erg.nochmal', `Nomal spiele`, `Play again`, `Jogar outra vez`);
  k('rang.titel', `Rangliste`, `Leaderboard`, `Classificação`);
  k('rang.leer', `No kei Rundi gspillt. Sei de Erscht.`, `No round played yet. Be the first.`, `Ainda ninguém jogou. Sê o primeiro.`);
  k('rang.hinweis', `Jede Name stoht höchstens 3 Mal.`, `Each name appears at most 3 times.`, `Cada nome aparece no máximo 3 vezes.`);
  k('rang.du', `(du)`, `(you)`, `(tu)`);
  k('rang.liste@aria-label', `Rangliste`, `Leaderboard`, `Classificação`);
  k('rang.beispiel', `Beispiel`, `Example`, `Exemplo`);
  k('regeln.summary', `So gaht's und was dä Priis isch`, `How it works and what the prize is`, `Como funciona e qual é o prémio`);
  k('regeln.text', `{sek} Sekunde Ballön platze, alli {stufe} Sekunde schnäller. Jedi Farb git anderi Punkt, mi Chopf en Bonus. De Töggeliball (−5) sprengt d'Ballön i sinere Nöchi, de chli Ball (−1) ziet en Punkt ab.`, `Pop balloons for {sek} seconds, faster every {stufe} seconds. Each colour scores differently, my head gives a bonus. The foosball bomb (−5) wipes out nearby balloons, the small ball (−1) costs a point.`, `{sek} segundos a rebentar balões, cada {stufe} segundos mais depressa. Cada cor vale pontos diferentes, a minha cabeça dá bónus. A bola de matraquilhos (−5) faz explodir os balões ao lado, a pequena (−1) tira um ponto.`);
  k('regeln.legende@aria-label', `Punkt je Farb`, `Points per colour`, `Pontos por cor`);
  k('regeln.preis', `Dä Erscht uf de Rangliste überchunnt vor Ort en Priis vo mir. Vorname und Punkt sind öffentlich.`, `Whoever is first on the leaderboard gets a prize from me on the night. First names and points are public.`, `Quem ficar em primeiro na classificação recebe um prémio meu na noite. Os nomes próprios e os pontos são públicos.`);

  /* ---------- 8 Schluss ---------- */
  k('schluss.titel', `Zuesag abschicke`, `Send your reply`, `Enviar a resposta`);
  k('schluss.liste@aria-label', `Wer mitchunnt`, `Who is coming`, `Quem vem`);
  k('schluss.niemand', `Bisch sicher, dass du niemer mitnäh wotsch?`, `Are you sure you don't want to bring anyone?`, `Tens a certeza de que não queres levar ninguém?`);
  k('schluss.dazu', `Person hinzuefüege`, `Add a person`, `Adicionar pessoa`);
  k('schluss.du', `du`, `you`, `tu`);
  k('schluss.senden', `Zuesag abschicke`, `Send reply`, `Enviar resposta`);
  k('schluss.titel2', `Mir gsehnd üs am 29. Januar.`, `See you on 29 January.`, `Vemo-nos a 29 de janeiro.`);
  k('schluss.merci', `Merci, {name}!`, `Thanks, {name}!`, `Obrigado, {name}!`);
  k('schluss.ics', `Im Apple-Kalender iitrage`, `Add to Apple Calendar`, `Pôr no Calendário Apple`);
  k('schluss.google', `Im Google-Kalender iitrage`, `Add to Google Calendar`, `Pôr no Google Agenda`);
  k('tafel.titel', `So vill Aamäldige sind bestätigt`, `Confirmed registrations`, `Inscrições confirmadas`);
  k('tafel.eine', `Person`, `person`, `pessoa`);
  k('tafel.viele', `Lüüt`, `people`, `pessoas`);
    k('schluss.nochmal', `Nomal spiele`, `Play again`, `Jogar outra vez`);
  k('schluss.teilen', `Wiitersäge`, `Spread the word`, `Passar a palavra`);

  /* ---------- Fehlermeldungen der Datenbank (kommen hochdeutsch) ---------- */
  k('fe.schnell', `Z'schnäll gange. Wart churz und probier's nomal.`, `Too fast. Wait a moment and try again.`, `Demasiado depressa. Espera um pouco e tenta outra vez.`);
  k('fe.runden', `Für dä Name sind scho gnueg Rundine gspeicheret.`, `Enough rounds are saved for this name.`, `Já há rondas suficientes para este nome.`);
  k('fe.eingabe', `D'Iigab stimmt nöd. Prüef Name und Begleitig.`, `The entry isn't valid. Check name and guests.`, `A entrada não é válida. Verifica o nome e os acompanhantes.`);
  k('fe.verbindung', `Kei Verbindig. Probier's nomal.`, `No connection. Try again.`, `Sem ligação. Tenta outra vez.`);
  k('fe.zuoft', `Du hesch d'Zuesag scho z'oft gänderet.`, `You've changed your reply too many times.`, `Já alteraste a resposta demasiadas vezes.`);
  k('fe.geraet', `Dis Gerät chan nöd erkänt werde. Lad d'Site nomal.`, `This device wasn't recognised. Reload the page.`, `Não foi possível reconhecer este dispositivo. Recarrega a página.`);
  k('absage.fehler', `Dini Absag isch no nöd aacho: {fehler}`, `Your "no" hasn't gone through yet: {fehler}`, `O teu "não" ainda não foi registado: {fehler}`);
  k('fe.speichern', `S'Speichere het nöd klappet. Probier's spöter nomal.`, `Saving failed. Try again later.`, `Não foi possível guardar. Tenta mais tarde.`);

  /* ---------- Kalender (.ics, Google), WhatsApp ---------- */
  k('ics.titel', `De Vasco fiirt: Käsekick im TFCZ`, `Vasco's birthday: Käsekick at the TFCZ`, `Festa do Vasco: Käsekick no TFCZ`);
  k('ics.text', `Käsekick, s'Plauschturnier vom Tischfussball Club Züri, mit Walliser Raclette. Ab 19:30 Uhr, Aamäldeschluss fürs Turnier 21:30 Uhr. S'Finale isch vor Mitternacht.`, `Käsekick, the fun tournament of the Tischfussball Club Zürich, with Valais raclette. From 19:30, registration for the tournament closes at 21:30. The final is before midnight.`, `Käsekick, o torneio de diversão do Tischfussball Club Zürich, com raclette do Valais. A partir das 19:30, inscrições para o torneio até às 21:30. A final é antes da meia-noite.`);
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
