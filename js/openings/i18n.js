/* ==========================================================================
 *  Переводы дебютного репертуара (исходные тексты — в data.js, на русском).
 *  names    — общие названия: русское название → перевод
 *  families — по id семейства: [название, идея, [[название линии, пояснение], ...]]
 *             линии идут в том же порядке, что и в data.js
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC;

  const en = {
    names: {
      'Дебют королевской пешки': "King's Pawn Opening",
      'Дебют ферзевой пешки': "Queen's Pawn Opening",
      'Английское начало': 'English Opening',
      'Начало Рети': 'Réti Opening',
      'Открытые дебюты': 'Open Games',
      'Королевский конь': "King's Knight Opening",
      'Открытая игра': 'Open Game',
      'Сицилианская защита': 'Sicilian Defense',
      'Сицилианская защита: открытый вариант': 'Sicilian Defense: Open',
      'Французская защита': 'French Defense',
      'Защита Каро-Канн': 'Caro-Kann Defense',
      'Скандинавская защита': 'Scandinavian Defense',
      'Защита Пирца—Уфимцева': 'Pirc Defense',
      'Современная защита': 'Modern Defense',
      'Защита Алехина': "Alekhine's Defense",
      'Закрытые дебюты': 'Closed Games',
      'Ферзевый гамбит': "Queen's Gambit",
      'Отказанный ферзевый гамбит': "Queen's Gambit Declined",
      'Принятый ферзевый гамбит': "Queen's Gambit Accepted",
      'Славянская защита': 'Slav Defense',
      'Индийские защиты': 'Indian Defenses',
      'Староиндийская защита': "King's Indian Defense",
      'Защита Грюнфельда': 'Grünfeld Defense',
      'Защита Грюнфельда: вариант с Bf4': 'Grünfeld Defense: Bf4 line',
      'Защита Нимцовича': 'Nimzo-Indian Defense',
      'Новоиндийская защита': "Queen's Indian Defense",
      'Защита Боголюбова': 'Bogo-Indian Defense',
      'Каталонское начало': 'Catalan Opening',
      'Защита Бенони': 'Benoni Defense',
      'Будапештский гамбит': 'Budapest Gambit',
      'Атака Тромповского': 'Trompowsky Attack',
      'Голландская защита': 'Dutch Defense',
      'Королевский гамбит': "King's Gambit",
      'Венская партия': 'Vienna Game',
      'Защита Филидора': 'Philidor Defense',
      'Русская партия (защита Петрова)': "Petrov's Defense (Russian Game)",
      'Итальянская партия': 'Italian Game',
      'Итальянская партия: Джуоко пиано': 'Italian Game: Giuoco Piano',
      'Защита двух коней': 'Two Knights Defense',
      'Испанская партия': 'Ruy Lopez',
      'Шотландская партия': 'Scotch Game',
      'Лондонская система': 'London System'
    },
    families: {
      italian: ['Italian Game',
        'White develops the knight and the bishop, aiming the bishop at the weak f7 square. Then comes c3 and d4 to take the center, or a quiet d3 with slow maneuvering.', [
          ['Giuoco Piano, quiet line', 'The modern approach: White is in no hurry to play d4 and prepares the maneuver Nbd2–f1–g3.'],
          ['Giuoco Piano, main line', 'White gets a pawn center, Black undermines it energetically with d5.'],
          ['Evans Gambit', 'A pawn sacrifice for quick development and a strong center.'],
          ['Trap: the Fried Liver Attack', 'After 5...Nxd5? White sacrifices the knight on f7 and drives the king into the center. The right move is 5...Na5!'],
          ['Hungarian Defense', 'Black chooses a solid but passive position.']]],
      twoknights: ['Two Knights Defense',
        'Instead of 3...Bc5, Black counterattacks the e4 pawn. A sharp opening: against 4.Ng5 you need to know the right answer 5...Na5!', [
          ['Main line 5...Na5', 'For the pawn, Black gets the initiative and gains tempi on the knight.'],
          ['Quiet 4.d3', 'A positional struggle similar to the Giuoco Piano.'],
          ['Modern Attack 4.d4', 'White gives up material for an attack along the e-file.']]],
      ruy: ['Ruy Lopez',
        'The bishop on b5 presses on the c6 knight, the defender of the e5 pawn. One of the deepest openings: lasting pressure, a fight for the center, the knight maneuver b1–d2–f1–g3.', [
          ['Closed Variation', 'The move h3 keeps the bishop off g4 and prepares d4.'],
          ['Berlin Defense', 'The “Berlin Wall”: an early queen trade; Black loses the right to castle but keeps the bishop pair.'],
          ['Exchange Variation', "White spoils the opponent's pawn structure and aims for the endgame."],
          ['Open Variation', 'Black takes the e4 pawn and gets active piece play.'],
          ['Marshall Attack', "Black's famous pawn sacrifice for an attack on the king."]]],
      scotch: ['Scotch Game',
        'White opens the center at once with 3.d4. Clear play with simple development, a favorite of Kasparov.', [
          ['Mieses Variation', 'White drives the knight away from f6 and gains space.'],
          ['Classical Variation 4...Bc5', 'Black presses on the d4 knight, White supports it with c3.']]],
      petrov: ["Petrov's Defense",
        "A reliable defense: instead of protecting the e5 pawn, Black attacks e4. Don't take the pawn right away: play 3...d6! first.", [
          ['Classical Variation', 'A symmetrical, very solid position.'],
          ['3.d4 Variation', 'Black trades in the center right away.']]],
      kingsgambit: ["King's Gambit",
        'A romantic opening: White gives up the f4 pawn to open the f-file and attack the king quickly.', [
          ['Accepted, 3...g5', 'Black holds on to the extra pawn, White undermines the chain with h4.'],
          ['Fischer Defense 3...d6', "Bobby Fischer's recommendation: d6 first, keeping the knight off e5."],
          ['Gambit declined', 'The bishop on c5 stops White from castling.']]],
      vienna: ['Vienna Game',
        "White develops the queen's knight first and keeps the option of f4.", [
          ['Vienna Gambit', 'Black strikes back in the center, the best remedy against the gambit.'],
          ['2...Nc6 3.Bc4', 'Calm development with the idea f4.']]],
      philidor: ['Philidor Defense',
        'Black defends e5 with the d6 pawn and builds a solid position.', [
          ['Hanham Variation', 'Black holds the e5 strong point.']]],
      sicilian: ['Sicilian Defense',
        "The most popular reply to 1.e4. Black fights for the center asymmetrically: trades the c-pawn for White's central d-pawn and gets a half-open c-file.", [
          ['Najdorf Variation', 'The flexible a6 controls b5; the “English Attack” comes with f3 and g4.'],
          ['Dragon Variation', 'Black fianchettoes the bishop; the “Yugoslav Attack” means opposite-side castling and a pawn storm.'],
          ['Sveshnikov Variation', 'Black accepts a weak d5 square for active play.'],
          ['Taimanov Variation', 'A flexible setup: queen on c7, pawns on a6 and e6.'],
          ['Scheveningen Variation', 'The “small center” d6–e6, a solid defense.'],
          ['Alapin Variation 2.c3', 'White prepares d4 so as to recapture with a pawn.'],
          ['Closed Sicilian', 'White avoids theoretical debates and prepares the f4–f5 attack.'],
          ['Rossolimo Attack', 'White is ready to trade the bishop for the c6 knight.']]],
      french: ['French Defense',
        'Black builds the e6–d5 chain and attacks the center. The main problems are the “bad” light-squared bishop and little space; the main assets are solidity and the counterstrikes c5 and f6.', [
          ['Winawer Variation', "Black damages White's pawns, White attacks g7."],
          ['Classical Variation', 'The Steinitz Variation: White reinforces the center with f4.'],
          ['Advance Variation', 'Black attacks the base of the chain, d4.'],
          ['Tarrasch Variation', 'The knight on d2 avoids the Bb4 pin.'],
          ['Rubinstein Variation', 'A solid exchange in the center.'],
          ['Exchange Variation', 'A symmetrical structure; Black has no problems.']]],
      carokann: ['Caro-Kann Defense',
        'Black prepares d5 with c6 and keeps the way open for the light-squared bishop. A very reliable opening with a healthy pawn structure.', [
          ['Classical Variation', 'The bishop comes out before e6; White chases it with the h-pawn.'],
          ['Advance Variation', 'The bishop gets out before the chain is closed.'],
          ['Exchange Variation', 'A “reversed Carlsbad” structure.'],
          ['Panov Attack', 'White gets an isolated pawn and active play.'],
          ['Two Knights Variation', 'White gets the bishop pair.']]],
      scandi: ['Scandinavian Defense',
        'Black attacks e4 at once. The queen comes out early, but the position is simple and reliable.', [
          ['Main line 3...Qa5', 'The queen on a5 is active and safe.'],
          ['3...Qd6 Variation', 'A modern placement of the queen.'],
          ['2...Nf6 Variation', 'Black recaptures the pawn with the knight, not the queen.']]],
      pirc: ['Pirc Defense',
        'Hypermodern: Black concedes the center in order to attack it later with pieces and the pawn strikes c5 or e5.', [
          ['Classical System', 'A calm setup for White.'],
          ['Austrian Attack', 'White builds a mighty center, Black undermines it at once.']]],
      alekhine: ["Alekhine's Defense",
        "A provocation: the black knight lures White's pawns forward in order to attack the overextended center later.", [
          ['Modern Variation', "White doesn't overdo it with the pawns."],
          ['Four Pawns Attack', 'The most principled answer: a huge white center.']]],
      qgd: ["Queen's Gambit",
        "White offers the c4 pawn to lure the d5 pawn away from the center. It isn't a real gambit: the pawn can almost always be won back.", [
          ['Declined, Orthodox Defense', "A classic: a solid black position under White's pressure."],
          ['Exchange Variation', 'The Carlsbad structure: the “minority attack” b4–b5.'],
          ["Queen's Gambit Accepted", 'Black gives up the center for a while but quickly strikes with c5.'],
          ['Tarrasch Defense', 'An isolated d5 pawn in exchange for free play.'],
          ['Albin Countergambit', "Black's sharp counter-sacrifice; the d4 wedge cramps White."]]],
      slav: ['Slav Defense',
        'Black defends d5 with the c6 pawn and keeps the diagonal open for the light-squared bishop.', [
          ['Main line', 'White wins the pawn back, Black has already developed the bishop.'],
          ['Semi-Slav, Meran', 'Black gains tempi on the bishop and prepares c5.'],
          ['Exchange Variation', "Symmetry; it's important not to fall behind in development."],
          ['Chebanenko System', 'The flexible a6 with the idea b5.']]],
      kid: ["King's Indian Defense",
        'Black concedes the center, puts the bishop on g7 and prepares the e5 strike. Usually the sides attack on opposite wings: White on the queenside, Black on the kingside (f5–f4–g5).', [
          ['Classical System', 'After d5 the race of attacks begins: Black plays f5.'],
          ['Sämisch System', 'White reinforces e4 and can start a g4–h4 attack.'],
          ['Four Pawns Attack', "White's maximal center against Black's counterstrikes."],
          ['Fianchetto Variation', 'A positional system for White.']]],
      nimzo: ['Nimzo-Indian Defense',
        "Black pins the c3 knight and fights for e4 with pieces. Black often takes on c3, doubling White's pawns.", [
          ['Rubinstein System 4.e3', 'White develops calmly and keeps a healthy structure.'],
          ['Classical System 4.Qc2', 'The queen recaptures on c3, avoiding doubled pawns.'],
          ['Sämisch Variation 4.a3', 'White gets the bishop pair but weak pawns.']]],
      grunfeld: ['Grünfeld Defense',
        'Black lets White build a big center and then attacks it with the g7 bishop and the c5 strike.', [
          ['Exchange Variation', "White's center is under fire from the g7 bishop and the c5 pawn."],
          ['Russian System', 'The queen presses on d5; White builds the e4–d4 center.']]],
      qid: ["Queen's Indian Defense",
        'Black fianchettoes the bishop on b7 and controls e4. A solid defense against 3.Nf3.', [
          ['4.g3 Ba6', 'The bishop on a6 presses on c4.'],
          ['Petrosian System 4.a3', 'The move a3 keeps the bishop off b4.']]],
      bogo: ['Bogo-Indian Defense',
        "The bishop check on b4 immediately questions White's development.", [
          ['4.Bd2 Qe7', 'Black defends the bishop with the queen and presses on e4.']]],
      catalan: ['Catalan Opening',
        'White fianchettoes the bishop on g2, where it presses on the queenside along the long diagonal.', [
          ['Open Catalan', 'White wins the pawn back and keeps the pressure of the g2 bishop.'],
          ['Closed Catalan', 'A slow positional struggle.']]],
      dutch: ['Dutch Defense',
        'The f5 pawn controls e4 and prepares a kingside attack. Risky, but unbalanced.', [
          ['Leningrad Variation', "A mix of Dutch and King's Indian ideas."],
          ['Stonewall', 'The pawns c6–d5–e6–f5 form a wall; the knight jumps to e4.'],
          ['Staunton Gambit', "White's sharp attempt to open the game at once."]]],
      benoni: ['Benoni and Benko Gambit',
        'Black plays c5 and allows d5, getting an unbalanced position with counterplay on the queenside.', [
          ['Modern Benoni', 'Black has the queenside pawn majority, White has the center.'],
          ['Benko Gambit (Volga Gambit)', 'For the pawn, Black gets pressure along the a- and b-files.']]],
      budapest: ['Budapest Gambit',
        'An unexpected pawn sacrifice: Black counts on winning it back with active play.', [
          ['4.Bf4 Variation', 'Black wins the pawn back on e5.']]],
      london: ['London System',
        'A universal setup: bishop on f4, pawns on e3–d4–c3, knight on f3. Little theory and a solid position.', [
          ['Against d5', 'The classic c3–d4–e3 pawn pyramid.'],
          ["Against a King's Indian setup", 'The move h3 saves the bishop from being traded by a knight on h5.']]],
      trompowsky: ['Trompowsky Attack',
        "White brings the bishop to g5 at once, threatening to take on f6 and spoil Black's pawns.", [
          ['2...Ne4 Variation', 'Black chases the bishop and attacks b2.'],
          ['2...e6 Variation', 'White gets the center in exchange for the bishop pair.']]],
      english: ['English Opening',
        'White controls d5 with the flank pawn c4. It is often “a Sicilian with an extra tempo”.', [
          ['Reversed Sicilian', 'White plays a Sicilian with an extra tempo.'],
          ['Symmetrical Variation', 'A maneuvering fight for d4.'],
          ['Mikenas Variation', 'A sharp line with an early e4.']]],
      reti: ['Réti Opening',
        'A flexible start: White develops the knight and the g2 bishop and postpones decisions about the central pawns.', [
          ['Against 1...d5: 2.c4', 'Pressure on d5 from the flank.'],
          ["King's Indian Attack", "White plays a King's Indian with an extra tempo."]]]
    }
  };

  const de = {
    names: {
      'Дебют королевской пешки': 'Königsbauernspiel',
      'Дебют ферзевой пешки': 'Damenbauernspiel',
      'Английское начало': 'Englische Eröffnung',
      'Начало Рети': 'Réti-Eröffnung',
      'Открытые дебюты': 'Offene Spiele',
      'Королевский конь': 'Königsspringerspiel',
      'Открытая игра': 'Offenes Spiel',
      'Сицилианская защита': 'Sizilianische Verteidigung',
      'Сицилианская защита: открытый вариант': 'Sizilianische Verteidigung: offene Variante',
      'Французская защита': 'Französische Verteidigung',
      'Защита Каро-Канн': 'Caro-Kann-Verteidigung',
      'Скандинавская защита': 'Skandinavische Verteidigung',
      'Защита Пирца—Уфимцева': 'Pirc-Verteidigung',
      'Современная защита': 'Moderne Verteidigung',
      'Защита Алехина': 'Aljechin-Verteidigung',
      'Закрытые дебюты': 'Geschlossene Spiele',
      'Ферзевый гамбит': 'Damengambit',
      'Отказанный ферзевый гамбит': 'Abgelehntes Damengambit',
      'Принятый ферзевый гамбит': 'Angenommenes Damengambit',
      'Славянская защита': 'Slawische Verteidigung',
      'Индийские защиты': 'Indische Verteidigungen',
      'Староиндийская защита': 'Königsindische Verteidigung',
      'Защита Грюнфельда': 'Grünfeld-Indische Verteidigung',
      'Защита Грюнфельда: вариант с Bf4': 'Grünfeld-Indische Verteidigung: Variante mit Bf4',
      'Защита Нимцовича': 'Nimzowitsch-Indische Verteidigung',
      'Новоиндийская защита': 'Damenindische Verteidigung',
      'Защита Боголюбова': 'Bogoljubow-Indische Verteidigung',
      'Каталонское начало': 'Katalanische Eröffnung',
      'Защита Бенони': 'Benoni-Verteidigung',
      'Будапештский гамбит': 'Budapester Gambit',
      'Атака Тромповского': 'Trompowsky-Eröffnung',
      'Голландская защита': 'Holländische Verteidigung',
      'Королевский гамбит': 'Königsgambit',
      'Венская партия': 'Wiener Partie',
      'Защита Филидора': 'Philidor-Verteidigung',
      'Русская партия (защита Петрова)': 'Russische Verteidigung (Petrow-Verteidigung)',
      'Итальянская партия': 'Italienische Partie',
      'Итальянская партия: Джуоко пиано': 'Italienische Partie: Giuoco Piano',
      'Защита двух коней': 'Zweispringerspiel im Nachzuge',
      'Испанская партия': 'Spanische Partie',
      'Шотландская партия': 'Schottische Partie',
      'Лондонская система': 'London-System'
    },
    families: {
      italian: ['Italienische Partie',
        'Weiß entwickelt Springer und Läufer und richtet den Läufer auf den schwachen Punkt f7. Danach folgen c3 und d4, um das Zentrum zu besetzen, oder ein ruhiges d3 mit langsamem Manövrieren.', [
          ['Giuoco Piano, ruhige Variante', 'Der moderne Ansatz: Weiß spielt nicht gleich d4 und bereitet das Manöver Nbd2–f1–g3 vor.'],
          ['Giuoco Piano, Hauptvariante', 'Weiß erhält ein Bauernzentrum, Schwarz untergräbt es energisch mit d5.'],
          ['Evans-Gambit', 'Ein Bauernopfer für schnelle Entwicklung und ein starkes Zentrum.'],
          ['Falle: Fegatello-Angriff', 'Nach 5...Nxd5? opfert Weiß den Springer auf f7 und treibt den König ins Zentrum. Richtig ist 5...Na5!'],
          ['Ungarische Verteidigung', 'Schwarz wählt eine solide, aber passive Stellung.']]],
      twoknights: ['Zweispringerspiel im Nachzuge',
        'Statt 3...Bc5 greift Schwarz den Bauern e4 an. Eine scharfe Eröffnung: Gegen 4.Ng5 muss man die richtige Antwort 5...Na5! kennen.', [
          ['Hauptvariante 5...Na5', 'Für den Bauern erhält Schwarz die Initiative und gewinnt Tempi gegen den Springer.'],
          ['Ruhiges 4.d3', 'Ein positioneller Kampf, ähnlich wie im Giuoco Piano.'],
          ['Moderner Angriff 4.d4', 'Weiß gibt Material für einen Angriff über die e-Linie.']]],
      ruy: ['Spanische Partie',
        'Der Läufer auf b5 setzt den Springer c6 unter Druck, den Verteidiger des Bauern e5. Eine der tiefsten Eröffnungen: anhaltender Druck, Kampf ums Zentrum, das Springermanöver b1–d2–f1–g3.', [
          ['Geschlossene Variante', 'Der Zug h3 hält den Läufer von g4 fern und bereitet d4 vor.'],
          ['Berliner Verteidigung', 'Die „Berliner Mauer“: früher Damentausch; Schwarz verliert das Rochaderecht, behält aber das Läuferpaar.'],
          ['Abtauschvariante', 'Weiß verdirbt die gegnerische Bauernstruktur und setzt auf das Endspiel.'],
          ['Offene Variante', 'Schwarz nimmt den Bauern e4 und erhält aktives Figurenspiel.'],
          ['Marshall-Angriff', 'Das berühmte Bauernopfer von Schwarz für einen Königsangriff.']]],
      scotch: ['Schottische Partie',
        'Weiß öffnet mit 3.d4 sofort das Zentrum. Klares Spiel mit einfacher Entwicklung, eine Lieblingseröffnung von Kasparow.', [
          ['Mieses-Variante', 'Weiß vertreibt den Springer von f6 und gewinnt Raum.'],
          ['Klassische Variante 4...Bc5', 'Schwarz setzt den Springer d4 unter Druck, Weiß stützt ihn mit c3.']]],
      petrov: ['Russische Verteidigung',
        'Eine zuverlässige Verteidigung: Statt e5 zu decken, greift Schwarz selbst e4 an. Den Bauern nicht sofort nehmen, zuerst kommt 3...d6!', [
          ['Klassische Variante', 'Eine symmetrische, sehr solide Stellung.'],
          ['Variante 3.d4', 'Schwarz tauscht sofort im Zentrum.']]],
      kingsgambit: ['Königsgambit',
        'Eine romantische Eröffnung: Weiß gibt den Bauern f4, um die f-Linie zu öffnen und den König schnell anzugreifen.', [
          ['Angenommen, 3...g5', 'Schwarz hält den Mehrbauern, Weiß untergräbt die Kette mit h4.'],
          ['Fischer-Verteidigung 3...d6', 'Bobby Fischers Empfehlung: zuerst d6, damit der Springer nicht nach e5 kommt.'],
          ['Abgelehntes Gambit', 'Der Läufer auf c5 verhindert die weiße Rochade.']]],
      vienna: ['Wiener Partie',
        'Weiß entwickelt zuerst den Damenspringer und behält die Möglichkeit f4.', [
          ['Wiener Gambit', 'Schwarz schlägt im Zentrum zurück, das beste Mittel gegen das Gambit.'],
          ['Variante 2...Nc6 3.Bc4', 'Ruhige Entwicklung mit der Idee f4.']]],
      philidor: ['Philidor-Verteidigung',
        'Schwarz deckt e5 mit dem Bauern d6 und baut eine feste Stellung auf.', [
          ['Hanham-Variante', 'Schwarz hält den Stützpunkt e5.']]],
      sicilian: ['Sizilianische Verteidigung',
        'Die beliebteste Antwort auf 1.e4. Schwarz kämpft asymmetrisch ums Zentrum: Er tauscht den c-Bauern gegen den zentralen d-Bauern und erhält die halboffene c-Linie.', [
          ['Najdorf-Variante', 'Der flexible Zug a6 kontrolliert b5; der „Englische Angriff“ folgt mit f3 und g4.'],
          ['Drachenvariante', 'Schwarz fianchettiert den Läufer; der „Jugoslawische Angriff“ bringt entgegengesetzte Rochaden und einen Bauernsturm.'],
          ['Sweschnikow-Variante', 'Schwarz nimmt die Schwäche d5 für aktives Spiel in Kauf.'],
          ['Taimanow-Variante', 'Eine flexible Aufstellung: Dame auf c7, Bauern auf a6 und e6.'],
          ['Scheveninger Variante', 'Das „kleine Zentrum“ d6–e6, eine feste Verteidigung.'],
          ['Alapin-Variante 2.c3', 'Weiß bereitet d4 vor, um mit einem Bauern zurückzuschlagen.'],
          ['Geschlossene Variante', 'Weiß meidet theoretische Streitfragen und bereitet den Angriff f4–f5 vor.'],
          ['Rossolimo-Angriff', 'Weiß ist bereit, den Läufer gegen den Springer c6 zu tauschen.']]],
      french: ['Französische Verteidigung',
        'Schwarz baut die Kette e6–d5 und greift das Zentrum an. Die Hauptprobleme sind der „schlechte“ weißfeldrige Läufer und wenig Raum; die Stärken sind Festigkeit und die Gegenstöße c5 und f6.', [
          ['Winawer-Variante', 'Schwarz verdirbt die weißen Bauern, Weiß greift g7 an.'],
          ['Klassische Variante', 'Die Steinitz-Variante: Weiß verstärkt das Zentrum mit f4.'],
          ['Vorstoßvariante', 'Schwarz greift die Basis der Kette an, den Bauern d4.'],
          ['Tarrasch-Variante', 'Der Springer auf d2 entgeht der Fesselung Bb4.'],
          ['Rubinstein-Variante', 'Ein solider Abtausch im Zentrum.'],
          ['Abtauschvariante', 'Eine symmetrische Struktur; Schwarz hat keine Probleme.']]],
      carokann: ['Caro-Kann-Verteidigung',
        'Schwarz bereitet d5 mit c6 vor und hält dem weißfeldrigen Läufer den Weg frei. Eine sehr zuverlässige Eröffnung mit gesunder Bauernstruktur.', [
          ['Klassische Variante', 'Der Läufer kommt vor e6 heraus; Weiß jagt ihn mit dem h-Bauern.'],
          ['Vorstoßvariante', 'Der Läufer kommt heraus, bevor die Kette geschlossen wird.'],
          ['Abtauschvariante', 'Eine „umgekehrte Karlsbader“ Struktur.'],
          ['Panow-Angriff', 'Weiß erhält einen isolierten Bauern und aktives Spiel.'],
          ['Zweispringervariante', 'Weiß erhält das Läuferpaar.']]],
      scandi: ['Skandinavische Verteidigung',
        'Schwarz greift sofort e4 an. Die Dame kommt früh ins Spiel, doch die Stellung ist einfach und zuverlässig.', [
          ['Hauptvariante 3...Qa5', 'Die Dame auf a5 ist aktiv und sicher.'],
          ['Variante 3...Qd6', 'Eine moderne Aufstellung der Dame.'],
          ['Variante 2...Nf6', 'Schwarz nimmt den Bauern mit dem Springer zurück, nicht mit der Dame.']]],
      pirc: ['Pirc-Verteidigung',
        'Hypermodern: Schwarz überlässt das Zentrum, um es später mit Figuren und den Bauernstößen c5 oder e5 anzugreifen.', [
          ['Klassisches System', 'Eine ruhige Aufstellung von Weiß.'],
          ['Österreichischer Angriff', 'Weiß baut ein mächtiges Zentrum, Schwarz untergräbt es sofort.']]],
      alekhine: ['Aljechin-Verteidigung',
        'Eine Provokation: Der schwarze Springer lockt die weißen Bauern nach vorn, um das überdehnte Zentrum später anzugreifen.', [
          ['Moderne Variante', 'Weiß übertreibt es nicht mit den Bauern.'],
          ['Vierbauernangriff', 'Die prinzipiellste Antwort: ein riesiges weißes Zentrum.']]],
      qgd: ['Damengambit',
        'Weiß bietet den Bauern c4 an, um den Bauern d5 aus dem Zentrum zu lenken. Kein echtes Gambit: Der Bauer lässt sich fast immer zurückgewinnen.', [
          ['Abgelehnt, Orthodoxe Verteidigung', 'Ein Klassiker: eine feste schwarze Stellung unter weißem Druck.'],
          ['Abtauschvariante', 'Die Karlsbader Struktur: der „Minoritätsangriff“ b4–b5.'],
          ['Angenommenes Damengambit', 'Schwarz gibt das Zentrum vorübergehend auf, schlägt aber schnell mit c5 zu.'],
          ['Tarrasch-Verteidigung', 'Ein isolierter Bauer d5 im Tausch für freies Spiel.'],
          ['Albins Gegengambit', 'Ein scharfes Gegenopfer von Schwarz; der Keil auf d4 engt Weiß ein.']]],
      slav: ['Slawische Verteidigung',
        'Schwarz deckt d5 mit dem Bauern c6 und hält die Diagonale für den weißfeldrigen Läufer frei.', [
          ['Hauptvariante', 'Weiß gewinnt den Bauern zurück, Schwarz hat den Läufer schon entwickelt.'],
          ['Halbslawisch, Meraner Variante', 'Schwarz gewinnt Tempi gegen den Läufer und bereitet c5 vor.'],
          ['Abtauschvariante', 'Symmetrie; wichtig ist, in der Entwicklung nicht zurückzubleiben.'],
          ['Tschebanenko-System', 'Der flexible Zug a6 mit der Idee b5.']]],
      kid: ['Königsindische Verteidigung',
        'Schwarz überlässt das Zentrum, stellt den Läufer nach g7 und bereitet den Stoß e5 vor. Meist greifen beide Seiten auf verschiedenen Flügeln an: Weiß am Damenflügel, Schwarz am Königsflügel (f5–f4–g5).', [
          ['Klassisches System', 'Nach d5 beginnt ein Wettlauf der Angriffe: Schwarz spielt f5.'],
          ['Sämisch-System', 'Weiß verstärkt e4 und kann einen Angriff mit g4–h4 beginnen.'],
          ['Vierbauernangriff', 'Ein maximales weißes Zentrum gegen schwarze Gegenstöße.'],
          ['Fianchetto-Variante', 'Ein positionelles System für Weiß.']]],
      nimzo: ['Nimzowitsch-Indische Verteidigung',
        'Schwarz fesselt den Springer c3 und kämpft mit Figuren um e4. Oft folgt der Tausch auf c3, der die weißen Bauern verdoppelt.', [
          ['Rubinstein-System 4.e3', 'Weiß entwickelt sich ruhig und behält eine gesunde Struktur.'],
          ['Klassisches System 4.Qc2', 'Die Dame schlägt auf c3 zurück und vermeidet Doppelbauern.'],
          ['Sämisch-Variante 4.a3', 'Weiß erhält das Läuferpaar, aber schwache Bauern.']]],
      grunfeld: ['Grünfeld-Indische Verteidigung',
        'Schwarz lässt Weiß ein großes Zentrum bauen und greift es dann mit dem Läufer g7 und dem Stoß c5 an.', [
          ['Abtauschvariante', 'Das weiße Zentrum steht unter Beschuss von Läufer g7 und Bauer c5.'],
          ['Russisches System', 'Die Dame drückt auf d5, Weiß baut das Zentrum e4–d4.']]],
      qid: ['Damenindische Verteidigung',
        'Schwarz fianchettiert den Läufer nach b7 und kontrolliert e4. Eine solide Verteidigung gegen 3.Nf3.', [
          ['Variante 4.g3 Ba6', 'Der Läufer auf a6 drückt auf c4.'],
          ['Petrosjan-System 4.a3', 'Der Zug a3 hält den Läufer von b4 fern.']]],
      bogo: ['Bogoljubow-Indische Verteidigung',
        'Das Läuferschach auf b4 stellt sofort die Frage nach der weißen Entwicklung.', [
          ['Variante 4.Bd2 Qe7', 'Schwarz deckt den Läufer mit der Dame und drückt auf e4.']]],
      catalan: ['Katalanische Eröffnung',
        'Weiß fianchettiert den Läufer nach g2, wo er über die lange Diagonale auf den Damenflügel drückt.', [
          ['Offene Variante', 'Weiß gewinnt den Bauern zurück und behält den Druck des Läufers g2.'],
          ['Geschlossene Variante', 'Ein langsamer positioneller Kampf.']]],
      dutch: ['Holländische Verteidigung',
        'Der Bauer f5 kontrolliert e4 und bereitet einen Angriff am Königsflügel vor. Riskant, aber unausgeglichen.', [
          ['Leningrader System', 'Eine Mischung aus holländischen und königsindischen Ideen.'],
          ['Stonewall', 'Die Bauern c6–d5–e6–f5 bilden eine Mauer, der Springer springt nach e4.'],
          ['Staunton-Gambit', 'Ein scharfer Versuch von Weiß, das Spiel sofort zu öffnen.']]],
      benoni: ['Benoni und Wolga-Gambit',
        'Schwarz spielt c5 und lässt d5 zu; es entsteht eine unausgeglichene Stellung mit Gegenspiel am Damenflügel.', [
          ['Modernes Benoni', 'Schwarz hat die Bauernmehrheit am Damenflügel, Weiß im Zentrum.'],
          ['Wolga-Gambit (Benkö-Gambit)', 'Für den Bauern erhält Schwarz Druck auf der a- und der b-Linie.']]],
      budapest: ['Budapester Gambit',
        'Ein überraschendes Bauernopfer: Schwarz will den Bauern mit aktivem Spiel zurückgewinnen.', [
          ['Variante 4.Bf4', 'Schwarz gewinnt den Bauern auf e5 zurück.']]],
      london: ['London-System',
        'Ein universelles Schema: Läufer auf f4, Bauern auf e3–d4–c3, Springer auf f3. Wenig Theorie und eine feste Stellung.', [
          ['Gegen d5', 'Die klassische Bauernpyramide c3–d4–e3.'],
          ['Gegen einen königsindischen Aufbau', 'Der Zug h3 bewahrt den Läufer vor dem Tausch durch einen Springer auf h5.']]],
      trompowsky: ['Trompowsky-Eröffnung',
        'Weiß bringt den Läufer sofort nach g5 und droht, auf f6 zu tauschen und die schwarzen Bauern zu verderben.', [
          ['Variante 2...Ne4', 'Schwarz jagt den Läufer und greift b2 an.'],
          ['Variante 2...e6', 'Weiß erhält das Zentrum im Tausch gegen das Läuferpaar.']]],
      english: ['Englische Eröffnung',
        'Weiß kontrolliert d5 mit dem Flügelbauern c4. Oft ist das „Sizilianisch mit einem Tempo mehr“.', [
          ['Sizilianisch im Anzug', 'Weiß spielt Sizilianisch mit einem Tempo mehr.'],
          ['Symmetrische Variante', 'Ein Manövrierkampf um d4.'],
          ['Mikenas-Variante', 'Eine scharfe Variante mit frühem e4.']]],
      reti: ['Réti-Eröffnung',
        'Ein flexibler Beginn: Weiß entwickelt den Springer und den Läufer g2 und verschiebt die Entscheidung über die Zentrumsbauern.', [
          ['Gegen 1...d5: 2.c4', 'Druck auf d5 vom Flügel aus.'],
          ['Königsindischer Angriff', 'Weiß spielt Königsindisch mit einem Tempo mehr.']]]
    }
  };

  LC.OpeningI18n = { en, de };
})(typeof window !== 'undefined' ? window : globalThis);
