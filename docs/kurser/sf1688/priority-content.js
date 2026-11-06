'use strict';

const LEVELS = {
  first: ['Viktigast', 'Börja här', 'level-first'],
  high: ['Viktigt', 'Träna tidigt', 'level-high'],
  medium: ['Ganska viktigt', 'Träna efter kärnan', 'level-medium'],
  low: ['Lägre prioritet', 'Ta när grunden sitter', 'level-low'],
  excluded: ['Utanför HT26', 'Lämna åt sidan för HT26', 'level-low']
};

const PRIORITIES = [
  {
    id: 'grafer',
    levels: ['first', 'first', 'first'],
    skill: 'Räkna valenssumman, använd trädsambandet och Eulers formel med rätt hypoteser. Ge en konstruktion när du påstår att en graf finns.',
    p2: 'Träna bevis med valenser och färgning. Bygg sedan upp Hall, alternerande stigar och planär dualitet.',
    drills: [['Valenser och regioner', 'okt24', '5'], ['Valenser och cykler', 'dec25', '9'], ['Hall och konstruktion', 'okt24', '11']],
    details: [
      ['first', 'Valenser, träd och Eulers formel', 'Öva att gå från grader och antal regioner till okända nod- och kantantal.'],
      ['high', 'Nodfärgning och kromatiska polynom', 'Visa både en nedre färggräns och en faktisk färgning. Öva borttagning och kontraktion.'],
      ['medium', 'Euler- och Hamiltonbegreppen, isomorfi', 'Lär definitionerna för T och träna ett kort exempel på varje skillnad.'],
      ['medium', 'Hall, matchningar och alternerande stigar', 'Lär Halls villkor för T. Höj till viktigt inför C om du väljer grafproblem på P2.'],
      ['low', 'Vandringar, kantfärgning, latinska kvadrater och dualer', 'Ta en kort begreppsrunda. Lägg längre konstruktionsbevis efter kärnmetoderna.']
    ]
  },
  {
    id: 'permutationer',
    levels: ['first', 'high', 'first'],
    skill: 'Gå mellan tabell och cykler. Räkna produkt, invers, ordning och paritet. Motivera konjugering med cykeltypen.',
    p2: 'Konstruera en konjugerande permutation och räkna permutationer med föreskriven cykelstruktur.',
    drills: [['Produkt och ordning', 'dec23', '6'], ['Konjugering med givna bilder', 'dec25', '6'], ['Konjugering och kommutatorer', 'okt23', '9']],
    details: [
      ['first', 'Cykler, produkt, invers, ordning och paritet', 'Följ den högra faktorn först och kontrollera med några explicita avbildningar.'],
      ['high', 'Konjugering', 'Jämför cykeltyp inklusive fixpunkter. Öva att konstruera omnamningen.'],
      ['low', 'Kommutatorer och räkning med cykeltyper', 'Spara som fördjupning när du klarar vanliga permutationsproblem.']
    ]
  },
  {
    id: 'grupper',
    levels: ['first', 'first', 'first'],
    skill: 'Formulera gruppaxiomen. Bestäm generatorer, delgrupper, sidoklasser, banor och stabilisatorer.',
    p2: 'Räkna fixpunkter och använd Burnside. Öva också strukturbevis med sidoklasser, normalitet och gruppaxiom.',
    drills: [['Generator och sidoklasser', 'okt23', '6'], ['Bana och stabilisator', 'okt24', '6'], ['Burnside', 'okt23', '11'], ['Bevis från ensidiga axiom', 'dec25', '12']],
    details: [
      ['first', 'Gruppaxiom, ordning, delgrupper och Lagrange', 'Använd gruppens faktiska operation. Räkna både höger- och vänstersidoklasser.'],
      ['high', 'Gruppverkan, banor och stabilisatorer', 'Skriv ut vilken mängd gruppen verkar på och vad varje grupp­element fixerar.'],
      ['medium', 'Burnside som räkneverktyg', 'Lär satsen för T. Praktisk fixpunktsräkning är viktig inför C och högre.'],
      ['low', 'Normalitet och bevis från modifierade axiom', 'Öva systematiskt efter att grunduppgifterna sitter, särskilt inför B/A.']
    ]
  },
  {
    id: 'kroppar',
    levels: ['first', 'first', 'first'],
    skill: 'Gör polynomdivision och gcd över rätt kropp. Testa irreducibilitet, reducera produkter och motivera kvotkroppens storlek.',
    p2: 'Öva polynominvers via Bézout och skilj enheter från nolldelare. Ta sedan faktorisering i en utvidgningskropp.',
    drills: [['Polynom-gcd och faktorer', 'dec25', '7'], ['Irreducibilitet och restklasser', 'okt24', '7'], ['Polynominvers', 'okt23', '10'], ['Faktorisering i utvidgning', 'dec23', '10']],
    details: [
      ['first', 'Polynomdivision, gcd, rottest och faktorisering', 'Använd inversen till ledande koefficient. Rotfrihet visar irreducibilitet i grad 2 och 3.'],
      ['first', 'Restklasser och villkor för kropp', 'Reducera koefficienter och polynom var för sig. Knyt antalet element till graden.'],
      ['high', 'Elementordning, primitiva element och enheter', 'Börja med ett ordningstest och ett exempel med nolldelare. Bygg på med polynominvers inför C.'],
      ['low', 'Faktorisering i utvidgningskroppar', 'Lägg djupet här när du kan arbeta säkert med kvotringar och inverser.']
    ]
  },
  {
    id: 'koder',
    levels: ['high', 'high', 'medium'],
    skill: 'Räkna syndrom, rätta en bit, kontrollera rang och antal ord. Konstruera H med olika nollskilda kolonner.',
    p2: 'Enfelskorrigering och minsta avstånd ger bra resonemangsträning. Spara allmänna kodgränser till efter de återkommande P2-spåren.',
    drills: [['Syndrom och felrättning', 'okt24', '8'], ['Kontrollmatris med villkor', 'dec25', '8'], ['Kodgräns och konstruktion', 'egen', '2']],
    details: [
      ['high', 'Kontrollmatris, syndrom, rang och dimension', 'Öva att avgöra om syndromet är noll, motsvarar en kolonn eller kräver fler än ett fel.'],
      ['high', 'Val av parametrar i H', 'Gå igenom kolonnerna och bevisa att inga krockar eller nollkolonner återstår.'],
      ['low', 'Kodgränser och allmän konstruktion', 'Välj senare som övning i att kombinera dimension, avstånd och räknande.']
    ]
  },
  {
    id: 'modular',
    levels: ['high', 'first', 'first'],
    skill: 'Beräkna gcd och invers med Euklides, lös CRT och kontrollera när Eulers sats eller Fermat får användas.',
    p2: 'Börja med Fermatreduktion och uppdelning modulo primtal. Bygg sedan mot omvända φ-problem, enhetsordning och Möbius.',
    drills: [['CRT med tre moduler', 'dec24', '7'], ['Fermatreduktion', 'dec23', '9'], ['Ordning via CRT', 'dec23', '13'], ['Alla lösningar till φ(n)=16', 'dec25', '13']],
    details: [
      ['high', 'Euklides, Bézout, invers och CRT', 'Hitta en lösning, kontrollera insättning och ange alla lösningar modulo rätt tal.'],
      ['high', 'Euler, Fermat och φ', 'Träna potensreduktion och kontrollera relativ primalitet. För alla heltal, behandla nollfallet separat.'],
      ['medium', 'Möbiusfunktionen', 'Lär definitionen och räkna några små värden. Ta delarsummor som P2-fördjupning.']
    ]
  },
  {
    id: 'rsa',
    levels: ['high', 'medium', 'medium'],
    skill: 'Räkna n, φ(n), en giltig exponent och inversen d. Träna att skilja modulen för nycklar från modulen för meddelanden.',
    p2: 'Visa korrekthet modulo p och q, även när meddelandet är delbart med ett av primtalen.',
    drills: [['Nyckelexponent med Bézout', 'dec24', '8'], ['RSA som potensproblem', 'dec23', '8'], ['Bevisa RSA för alla meddelanden', 'egen', '1']],
    details: [
      ['high', 'RSA-nycklar och exponentberäkning', 'Skriv alla villkor, välj e och räkna d med utökade Euklides algoritm.'],
      ['medium', 'Snabb exponentiering och korrekthet', 'Använd modulär kvadrering och räkna separat modulo p och q i beviset.'],
      ['low', 'Primalitetstest i detalj', 'Känn igen vad ett Fermatvittne bevisar och vad ett godkänt test säger. Lägg längre varianter efter RSA-rutinen.']
    ]
  },
  {
    id: 'sprak',
    levels: ['medium', 'high', 'high'],
    skill: 'Formulera definitioner och satser med villkor. Träna notation inom uppgifterna där den används.',
    p2: 'Skriv ut antagandena, välj en tydlig bevisidé och kontrollera varje logiskt steg. Använd motexempel för falska påståenden.',
    drills: [],
    details: [
      ['high', 'Hypoteser, slutsatser och motexempel', 'Träna i T-frågorna från alla huvudområden.'],
      ['low', 'Fristående omläsning av notationskapitel', 'Slå upp en symbol när den stoppar dig och använd den direkt i en uppgift.']
    ]
  },
  {
    id: 'rekursion',
    title: 'Rekursion och mästarsatsen',
    levels: ['excluded', 'excluded', 'excluded'],
    skill: 'Det sparade kursrummet anger att rekursion inte ingår HT26. Hoppa över de äldre rekursionsfrågorna om du skriver enligt den avgränsningen.',
    p2: 'Följ kursrummets avgränsning för ditt examinationstillfälle.',
    drills: [],
    details: []
  }
];
