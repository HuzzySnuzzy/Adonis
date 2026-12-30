'use strict';
/**
 * Wat is er nieuw: alle versies van ADONIS, nieuwste eerst. Getoond bij Instellingen → Wat is er nieuw.
 * Bij elke nieuwe versie hier bovenaan een regel toevoegen (in gewone taal, voor de gebruikers).
 */
module.exports = [
  { version: '1.98.0', date: '2026-12-30', title: 'Afdrukken hersteld en PDF downloaden', items: [
    'De knop Afdrukken deed niets bij de APK-punten, de historie van de auto en het dagblad. Dat is opgelost.',
    'Nieuw: PDF downloaden bij de APK-punten, de historie, het dagblad en de werkopdracht zelf. Op de telefoon kunt u de PDF meteen delen, bewaren of afdrukken.',
    'Op de PDF van de werkopdracht staat alleen wat is ingevuld, ook als het nog niet is opgeslagen.',
    'Afdrukken vanaf de telefoon: het papieren formulier blijft nu staan tot u zelf teruggaat.',
  ] },
  { version: '1.97.0', date: '2026-12-30', title: 'APK-punten in RDW-tekst', items: [
    'Nieuwe knop RDW-tekst bij Aantekeningen / APK-advies: zet korte punten zoals "remleiding ra roest" in de bewoording van de keuringseisen van de RDW, met het oordeel en een link naar de bron. U kiest zelf wat u overneemt.',
    'ADONIS onthoudt elke tekst. Komt hetzelfde punt terug, ook bij een andere auto of aan de andere kant, dan gaat er niets naar Claude.',
    'Tijdens het typen van een punt ziet u bewaarde RDW-teksten als suggestie.',
    'De bewaarde teksten staan bij APK-vraag. Een beheerder kan ze aanpassen of verwijderen.',
    'Lange punten zijn op het klassieke formulier nu helemaal leesbaar: de letters worden kleiner als het niet past.',
  ] },
  {
    version: '1.96.0', date: '2026-12-30', title: 'Papiertje met klachten en afspraken, en APK-punten als foutcodelijst',
    items: [
      'APK-punten (Delen op de achterkant) zijn nu één eenvoudige, genummerde lijst, zoals VCDS foutcodes laat zien. Dat geldt voor het scherm, de afdruk, de afbeelding en WhatsApp.',
      'Nieuw bovenaan de werkopdracht: het papiertje Klachten en afspraken, met wat de klant meldt en wat er moet gebeuren. Het staat ook op het dagblad. Bij afdrukken komt het op een eigen blad, alleen als er iets op staat.',
      'Leenauto: nieuw vakje Leenauto mee, Ja of Nee.',
      'Achterkant: nieuw blok Motorgegevens met motorcode, brandstof, cilinderinhoud, vermogen, versnellingsbak en distributie. De RDW vult brandstof, inhoud en vermogen in. De motorcode vult u één keer in; bij de volgende werkopdracht van dezelfde auto staat die er vanzelf.',
    ],
  },
  {
    version: '1.95.1', date: '2026-12-29', title: 'Rondjes weer leeg te maken',
    items: [
      'Opgelost: garantie, noodzaak, geen noodzaak en Ja / Nee op de werkopdracht waren niet meer leeg te maken. Tik nog een keer op het gekozen rondje en het is weer leeg.',
    ],
  },
  {
    version: '1.95.0', date: '2026-12-29', title: 'APK-punten delen of printen',
    items: [
      'Nieuw bij Aantekeningen / APK-advies de knop "Delen" (ook onder Meer). De punten staan netjes op een rij voor de klant, met kenteken, uitslag en prijzen.',
      'WhatsApp opent met het mobiele nummer van de klant en de tekst al ingevuld. U kunt de punten ook als afbeelding delen, afdrukken of als PDF opslaan.',
      'U kiest zelf welke punten erop staan en of de prijzen mee gaan. Regels die op een interne notitie lijken ("klant bellen"), staan standaard uit.',
    ],
  },
  {
    version: '1.94.1', date: '2026-12-28', title: 'Geen APK gedaan',
    items: [
      'Klaar melden: bij de APK-uitslag kunt u nu ook "Geen APK gedaan" kiezen, bijvoorbeeld als de klant alleen nog een afspraak voor de APK gaat maken.',
      'De werkopdracht kan dan gewoon klaar, en in de lijsten staat niet meer "APK nog afmelden". Via de knop bovenaan kunt u de keuze nog wijzigen zolang de werkopdracht open is.',
    ],
  },
  {
    version: '1.94.0', date: '2026-12-28', title: 'Autokennis openbaar',
    items: [
      'Nieuw bij Systeem → Autokennis openbaar: laat iedereen Autokennis lezen, zonder in te loggen. Het staat uit tot de ADONIS-beheerder het aanzet.',
      'Bezoekers zien goedgekeurde oplossingen, vloeistoffen en maten, en welke motorolie u vaker gebruikt. Wie het schreef staat er niet bij.',
      'Klanten, kentekens, werkopdrachten en aantallen auto\'s blijven binnen. Staat er toch een naam, kenteken of telefoonnummer in een oplossing, dan maakt ADONIS daar "…" van.',
    ],
  },
  {
    version: '1.93.0', date: '2026-12-28', title: 'Websites boven de werkopdracht en buitenlandse kentekens',
    items: [
      'Portaal: nieuw vinkje per website, "Tonen als snelkoppeling boven de werkopdracht". De website staat dan altijd boven elke werkopdracht en op de klantpagina.',
      'Klikt u op zo\'n snelkoppeling, dan staat het kenteken meteen op het klembord: plakken met Ctrl+V. Dat werkt ook bij de websites onder "Opzoeken met".',
      'Buitenlands kenteken: klik op de klantpagina onder de plaat op "Land kiezen" en kies de juiste plaat. Alle EU-landen staan erbij, en ook onder andere Zwitserland, Noorwegen en het Verenigd Koninkrijk.',
      'De gekozen plaat ziet u daarna overal: in de lijsten, op de werkopdracht en in het bandenhotel. Bij buitenlandse kentekens zoekt ADONIS niet meer bij de RDW.',
      'Jaaroverzicht van de uren: "1 dag" in plaats van "1 dagen", en maart heet op de telefoon nu "Mrt".',
    ],
  },
  {
    version: '1.92.0', date: '2026-12-24', title: 'Uren per jaar en vrije dagen',
    items: [
      'Kloktijden: elke dag gaat er 1 uur pauze af, als iemand langer dan 5,5 uur aanwezig was. Wie voor de pauze uitklokt en weer inklokt, krijgt geen dubbele aftrek.',
      'Nieuw: Mijn uren en vrije dagen (tik op de klok bovenin). Hoeveel u dit jaar heeft gewerkt, hoeveel vakantie u nog over heeft, en wanneer u vrij of ziek was, met een overzicht per maand.',
      'Het aantal vakantie-uren volgt de cao voor garages: 192 uur per jaar bij 38 uur per week. Een beheerder past het per persoon aan en vult in wat er van vorig jaar is meegenomen.',
      'Beheerders voeren vakantie, vrij, bijzonder verlof en ziek in bij Kloktijden → Jaar, voor één dag of een hele periode. Zondagen en feestdagen worden overgeslagen.',
      'Op een vrije dag of feestdag klokt ADONIS niemand vanzelf in.',
    ],
  },
  {
    version: '1.91.0', date: '2026-12-24', title: 'Uw eigen formulier onthouden, en in- en uitklokken',
    items: [
      'Werkopdracht: wisselt u onder Meer naar de papieren of de moderne weergave, dan blijft dat zo. ADONIS onthoudt het per persoon, apart voor de telefoon en de pc. Monteurs hebben de wisselknop weer terug.',
      'Nieuw: in- en uitklokken. Standaard uit; aan te zetten per persoon bij Gebruikers, of zelf bij Instellingen.',
      'Inklokken met één tik op de klok bovenin, afgerond op een kwartier. Vergeten? Wie tussen 7:45 en 8:45 iets doet in ADONIS, wordt vanzelf ingeklokt (maandag t/m zaterdag).',
      'Uitklokken met dezelfde knop, of vanzelf om 18:30. Dat laatste is te zien in het overzicht en met één klik op sluitingstijd te zetten (17:00, zaterdag 16:00).',
      'Kloktijden: per week de uren per persoon, met totalen. Beheerders zien en verbeteren alles, anderen alleen hun eigen tijden.',
    ],
  },
  {
    version: '1.90.0', date: '2026-12-24', title: 'Autokennis: naslag per auto',
    items: [
      'Nieuw onder Hulpmiddelen (monteurs: Meer): Autokennis. Een index per merk en model die zichzelf vult uit uw eigen werkopdrachten: welke olie en hoeveel liter, veelgebruikte onderdelen, wat er vaak gedaan is en wat er eerder is gevonden.',
      'Schrijf zelf oplossingen op: het probleem, foutcodes, klachten, mogelijke oorzaken en wat hielp. Collega\'s vinden het terug op foutcode, klacht, kenteken of model, ook via de hulp rechtsonder.',
      'Op de werkopdracht en bij de klant staat één regel met de olie en het aantal oplossingen voor precies die auto, met "+ Tip" om er meteen een toe te voegen.',
      'Claude kan per motor vloeistoffen, maten en bekende problemen opzoeken, alleen met bron. Dat blijft een voorstel tot iemand op "Klopt" drukt; tot dan staat het niet op de werkopdracht.',
      'Autokennis is uit te zetten bij Systeem → Onderdelen.',
    ],
  },
  {
    version: '1.89.0', date: '2026-12-24', title: 'Rustiger voor monteurs en een nieuwe garagestijl',
    items: [
      'Monteurs komen na het inloggen meteen bij de werkopdrachten van vandaag, ook die van collega\'s, zodat ze werk van elkaar kunnen overnemen.',
      'Kort menu voor monteurs: Werkopdrachten, Klanten, APK en Bandenhotel. Al het andere staat onder Meer. Kantoor en beheerders houden alles.',
      'Werkopdracht op de telefoon: bovenaan kenteken, auto en Klaar melden, daaronder meteen het werk, de onderdelen en het advies. Klant, planning, uren en de rest zijn ingeklapt.',
      'Eén vaste keuze voor iedereen: modern op de telefoon, klassiek op de pc, tablet en op papier. De ADONIS-beheerder kan dit wijzigen bij Systeem → Werkopdracht.',
      'Werkopdrachten op de telefoon: het kenteken staat nu vooraan, met daaronder auto, klant, werk en monteur. Is er nog geen monteur, dan staat dat erbij.',
      'Nieuwe stijl bij de thema\'s Systeem, Licht en Donker: betongrijs, grafiet en het geel van de kentekenplaat, met strakke lijnen en soepele menu\'s. Uw eigen logo en kleuren blijven gelden.',
    ],
  },
  {
    version: '1.88.0', date: '2026-12-24', title: 'Klantnummers vanzelf en minder oude vakken',
    items: [
      'Elke klant krijgt vanzelf een uniek klantnummer. Nummers die er al waren, blijven. Heeft iemand meer auto\'s (zelfde naam met hetzelfde telefoonnummer of adres), dan krijgen die hetzelfde nummer.',
      'Het nummer komt ook op de lopende en nieuwe werkopdrachten te staan. Een nummer dat al van een andere klant is, kunt u bij een klant niet meer invullen.',
      'Klassieke werkopdracht: ATF-olie, testapparatuur, milieutoeslag, de roet- en viergasmeting, het huurtarief en de handtekening van de leenauto zijn weg. Is er op een oude werkopdracht iets ingevuld, dan staat dat vak daar nog gewoon.',
    ],
  },
  {
    version: '1.87.0', date: '2026-12-24', title: 'Nieuwe afspraak, lijntjes en een rustiger formulier',
    items: [
      'Nieuw bij Klaar melden: "Nieuwe afspraak maken". De werkopdracht blijft open, en wie later een nieuwe werkopdracht op dat kenteken maakt, wordt eerst naar de eerdere verwezen.',
      'Datum gereed is alleen nog de planning. Een auto is pas klaar als u hem klaar meldt: tot die tijd blijft hij in de daglijst staan, ook als Datum gereed al voorbij is.',
      '"Bekeken" en "nog niet bekeken" zijn weg; dat werd niet gebruikt.',
      'Uren: de vakken Van en Tot zijn weg en de andere vakken zijn breder. "2 1/2" wordt nu goed gelezen als 2,5 uur.',
      'APK-advies: de vakken uitvoeren, niet uitvoeren en nieuwe afspraak zijn weg. Wat er bij oude werkopdrachten was ingevuld, blijft klein zichtbaar.',
      'Gekleurde lijntjes links in de lijsten laten zien wat er speelt. Het rode lijntje (geen kenteken) knippert.',
      'De onderste regel van de onderdelen is voor het olietype, met suggesties. In het moderne formulier staat het bij Motorolie.',
      'Een prijs per stuk met een a ("2 × a12,40") laat klein het bedrag van de regel zien. Op de telefoon kunt u de a nu ook typen.',
    ],
  },
  {
    version: '1.86.0', date: '2026-12-24', title: 'Klaar melden, kleuren en drie pennen',
    items: [
      'Klaar melden vraagt bij een APK eerst de uitslag: goedgekeurd en afgemeld, of afgekeurd. Zonder uitslag kan de werkopdracht niet klaar.',
      'Daarna kunt u de gewerkte uren invullen: datum, monteur, van, tot en uren (van en tot rekenen de uren zelf uit). Niet verplicht; overslaan mag.',
      'Een werkopdracht die eerder begon en vandaag klaar is, staat nu ook op vandaag, onder "Van eerdere dagen, vandaag klaar".',
      'De knoppen bovenaan de werkopdracht zijn opgeruimd: opslaan en klaar melden rechtsboven, de rest onder Meer. De APK heeft een eigen gekleurde knop.',
      'Meer kleur: APK-datum en Datum gereed worden oranje (bijna) of rood (voorbij), een leenauto die nog niet terug is oranje. In de lijsten staat "APK verlopen", "APK nog 12 dagen", "Vandaag gereed" of "Te laat".',
      'Schrijf in blauw, rood en zwart door elkaar, ook in dezelfde regel. Tekst selecteren en een pen kiezen kleurt alleen dat stuk. Alt+R is rood, Alt+Z is zwart.',
      'Op de telefoon past het papieren formulier nu netjes op het scherm (alleen het formulier zelf schuift opzij).',
    ],
  },
  {
    version: '1.85.0', date: '2026-12-22', title: 'Hulp rechtsonder',
    items: [
      'Nieuw: rechtsonder staat een klein rond knopje (het schuift mee als u scrolt). Klik erop en typ een vraag of iets om op te zoeken.',
      'Opzoeken gaat direct en zonder Claude: typ een kenteken, een werkopdrachtnummer, een naam, "klant Jansen", "document factuur" of een pagina ("bandenhotel", "systeem"). Is er één resultaat, dan gaat ADONIS er meteen naartoe; anders kiest u uit een lijstje.',
      'Vragen over motoren, storingen, foutcodes en onderhoud beantwoordt Claude, kort en praktisch. Claude weet welke werkopdracht of klant u open heeft, en kan ook voor u zoeken en een pagina openen (maar niets veranderen).',
      'De eerste vraag per tabblad vraagt even of het naar Claude mag. Alleen met AI-toegang; zonder AI-toegang werkt het opzoeken wel.',
      'De ADONIS-beheerder stelt de inspanning in bij Systeem → Claude → "Hulp rechtsonder" (standaard: Snel).',
    ],
  },
  {
    version: '1.84.0', date: '2026-12-15', title: 'Moderne werkopdracht',
    items: [
      'Nieuw: een moderne weergave van de werkopdracht, gemaakt voor het scherm. Alles wat de werkplaats nodig heeft in overzichtelijke blokken: voertuig en klant (met een geel kenteken), werkzaamheden met afvinkrondjes en voortgang, onderdelen met regeltotalen, bevindingen en advies, banden en keuring, vloeistoffen, diversen, uren en leenauto. Rechts staan planning, afspraken met de klant en de kosten.',
      'De ADONIS-beheerder kiest bij Systeem → Werkopdracht of werkopdrachten "Klassiek" (het papieren formulier) of "Modern" openen. Dat geldt voor iedereen.',
      'Op elke werkopdracht kunt u met "Papieren weergave" / "Moderne weergave" even wisselen. Er gaat niets verloren: het zijn dezelfde gegevens.',
      'Afdrukken vanuit de moderne weergave drukt het vertrouwde papieren formulier af.',
      'Vervolgbladen ziet en bewerkt u in de klassieke weergave; in de moderne weergave blijven ze gewoon bewaard.',
      'Samen bewerken, automatisch opslaan, suggesties, sjablonen, de rode en blauwe pen en de rekenhulp werken in beide weergaven.',
      'Op de telefoon: knoppen van de werkbalk lopen niet meer buiten het scherm.',
    ],
  },
  {
    version: '1.83.1', date: '2026-12-15', title: 'Bewegende statuskleuren',
    items: [
      'Het kleurverloop op de rijen en kaarten beweegt nu: bij het openen van een lijst schuift de kleur van links naar binnen, daarna golft hij heel langzaam heen en weer (elke rij net iets later, als een golf).',
      'Bij "Rustig" (thema-menu), "minder beweging" op het apparaat en de thema\'s Windows 98 en VCDS staan de kleuren gewoon stil.',
    ],
  },
  {
    version: '1.83.0', date: '2026-12-15', title: 'Vloeiender werken',
    items: [
      'Verandert een collega iets aan een werkopdracht die u in de lijst of in de werkopdracht zelf ziet, dan licht dat even geel op.',
      'Wisselt een werkopdracht van status, dan schuift de rij naar zijn nieuwe plek (bijv. van Open naar Klaar) en loopt de kleur rustig over in de nieuwe statuskleur. Het statuslabel op de werkopdracht springt even op.',
      'Knoppen geven mee als u erop drukt, en tonen een draaiend rondje zolang ADONIS bezig is.',
      'Naar de vorige of volgende dag bladeren gaat zonder de pagina te herladen: de dag schuift opzij. Op de telefoon kunt u ook naar links of rechts vegen.',
      'Op de computer: blijf even met de muis op een werkopdracht in de lijst staan en u ziet eronder het werk, de onderdelen en de aantekeningen.',
      'Staat "minder beweging" aan op uw apparaat, of gebruikt u het thema Windows 98 of VCDS, dan beweegt er niets.',
    ],
  },
  {
    version: '1.82.1', date: '2026-12-15', title: 'Monteursnamen voorstellen',
    items: [
      'Klikt u op het vak Monteur van een werkopdracht, dan ziet u meteen de gebruikers van ADONIS. Typ een paar letters om te zoeken en kies met de pijltjes en Enter, of klik een naam aan.',
      'Dat werkt ook bij de naam in de urenlijst op de achterkant.',
    ],
  },
  {
    version: '1.82.0', date: '2026-12-15', title: 'APK afgemeld en statuskleuren',
    items: [
      'Bovenaan elke werkopdracht staat nu een knop "Markeren als APK afgemeld". Daarna ziet u wie de APK wanneer heeft afgemeld; nog eens klikken zet het terug. Het komt ook in de geschiedenis van de werkopdracht.',
      'In de lijsten staat "✓ APK afgemeld" bij de werkopdracht. Is een werkopdracht met APK klaar of gefactureerd maar nog niet afgemeld, dan ziet u in het oranje "APK nog afmelden".',
      'Rijen en kaarten hebben een zacht kleurverloop per status: blauw voor open, paars voor wacht op onderdelen, geel voor klaar, groen voor gefactureerd en blauwgroen als de APK is afgemeld.',
    ],
  },
  {
    version: '1.81.2', date: '2026-12-15', title: 'Snelle notities: meldcode',
    items: [
      'Het getal na het kenteken in een notitie (bijv. 26nzl6 3500 170895) is de meldcode: de laatste 4 tekens van het chassisnummer. Claude ziet het niet langer aan voor een werkopdrachtnummer.',
      'Op het controlescherm staat de meldcode in een eigen vak. Kent ADONIS het chassisnummer van de auto, dan ziet u "Meldcode klopt", of een waarschuwing als hij niet past (dan is het kenteken misschien verkeerd gelezen).',
      'Een werkopdrachtnummer wordt alleen nog overgenomen als de monteur het er echt bij zet (bijv. "wo 6923").',
      'Op de telefoon lopen lange regels nu door over meerdere regels in plaats van af te breken.',
    ],
  },
  {
    version: '1.81.1', date: '2026-12-15', title: 'Snelle notities: auto staat al open',
    items: [
      'Komt er een notitie binnen over een auto die al een open werkopdracht heeft (bijv. eerder deze week binnengekomen), dan komen de regels op die werkopdracht in plaats van een tweede. Op het controlescherm staat nu "Al open" met het nummer en de datum.',
      'Noemt de monteur een nummer dat nog niet bestaat terwijl de auto al open staat, dan kiest ADONIS de open werkopdracht en zegt dat erbij: is het toch een nieuwe klus, kies dan Nieuwe werkopdracht.',
      'Is die open werkopdracht ouder dan twee weken, of heeft de auto er meerdere open, dan krijgt u een waarschuwing om te controleren of het de goede is.',
      'Twee notities over dezelfde nieuwe auto die u tegelijk verwerkt, komen samen op één nieuwe werkopdracht.',
    ],
  },
  {
    version: '1.81.0', date: '2026-12-15', title: 'Claude: alleen nog bevestigen',
    items: [
      'Voordat iets naar Claude gaat, ziet u alleen nog: "U staat op het punt dit naar Claude te sturen", met Annuleren of Versturen. Geen bedragen en geen keuze meer tussen Snel, Normaal en Grondig.',
      'De ADONIS-beheerder stelt bij Systeem → Claude per plek in hoeveel moeite Claude doet: bijv. banden-foto\'s op Grondig en snelle notities op Snel. Die keuze geldt voor iedereen en blijft staan.',
      'Bedragen staan ook niet meer bij de resultaten (foto-import, notities, lijsten, APK-vraag). Alleen bij Systeem → Claude ziet de ADONIS-beheerder een schatting van de kosten deze maand.',
    ],
  },
  {
    version: '1.80.0', date: '2026-12-15', title: 'Snelle notities',
    items: [
      'Nieuw: Werkopdrachten → Snelle notities (ook via + Nieuw → Notitie). Monteurs schrijven daar kort op wat ze aan een auto zien, net als in een WhatsApp-bericht: "57ljbp 6184 113239 ruitenwisser voor gescheurd, band lv AC profiel 175/65r14 …". Een foto erbij (bijv. van het smeerkaartje) mag ook. WhatsApp-berichten plakken kan ook, meerdere tegelijk.',
      'Met AI-toegang zet u alle notities in één keer op de werkopdrachten: Claude haalt er het kenteken, het werkopdrachtnummer, de km-stand en de losse bevindingen uit, verbetert de spelling, schrijft afkortingen uit (la = linksachter) en leest het smeerkaartje op de foto.',
      'U controleert alles op één scherm. ADONIS kiest zelf de werkopdracht: het genoemde nummer, anders de open werkopdracht van die auto, anders een nieuwe (met dat nummer). Hoort het nummer bij een andere auto, dan ziet u een waarschuwing.',
      'Bevindingen komen bij de aantekeningen op de achterkant, werk bij de werkzaamheden (per regel te kiezen). De km-stand wordt ingevuld als die nog leeg was, en de foto gaat mee naar de werkopdracht. Collega\'s die de werkopdracht open hebben, zien het meteen.',
    ],
  },
  {
    version: '1.79.0', date: '2026-12-15', title: 'Documenten bij werkopdrachten',
    items: [
      'Onder de foto\'s van een werkopdracht staat nu Documenten. Voeg er een PDF of ander bestand aan toe met Bestand toevoegen, of sleep het erheen: een factuur van de leverancier, diagnoserapport, offerte, e-mail, Word- of Excel-bestand, zip en meer (maximaal 25 MB per bestand).',
      'Een PDF of foto opent in de browser; andere bestanden worden gedownload. Bij elk document staat wie het toevoegde en wanneer, en collega\'s die de werkopdracht open hebben zien het meteen.',
      'Verwijderen kan zolang de werkopdracht open is. Is hij klaar of gefactureerd, dan alleen door wie het document toevoegde of een beheerder. Programma\'s (.exe en dergelijke) worden niet aangenomen.',
      'Documenten gaan mee in de backup en verdwijnen pas als de werkopdracht definitief uit de prullenbak wordt verwijderd.',
    ],
  },
  {
    version: '1.78.0', date: '2026-12-11', title: 'Foto-import voor de overige opslag',
    items: [
      'Bandenhotel → Overige opslag heeft nu ook Foto-import. Daar staan geen klantlabels op, dus Claude leest de band zelf: maat (bijv. 155/65R14 75T), merk en model, seizoen, aantal, DOT, velg en een eventueel labelnummer.',
      'Staat de set al in de opslag? ADONIS herkent hem aan het labelnummer, of aan maat en merk als er precies één zo\'n set is (dan staat er "controleer het" bij). Net als bij de klantbanden kunt u bovenaan een nieuwe locatie invullen: sets die er al staan, worden dan in één keer verplaatst. Nieuwe sets worden toegevoegd met de foto erbij.',
      'Bij een set die er al lijkt te staan kunt u nu ook kiezen voor Toch toevoegen als nieuwe set (ook bij de klantbanden).',
    ],
  },
  {
    version: '1.77.0', date: '2026-12-10', title: 'Werkzaamheden opschonen met AI',
    items: [
      'Werkopdrachten → Lijst → Werkzaamheden opschonen: Claude kijkt alle verschillende regels uit "Omschrijving werkzaamheden" van alle werkopdrachten na. Spel- en typefouten worden verbeterd en dezelfde klus krijgt overal dezelfde naam (bijv. "remblokke v.v. vervangd" en "Remblokken voor vervangen" → "Remblokken voor vervangen"). Daarbij kiest Claude de schrijfwijze die u het vaakst gebruikt.',
      'U ziet vooraf wat het ongeveer kost. Er verandert niets vanzelf: per regel ziet u oud → nieuw en op hoeveel werkopdrachten hij staat; u vinkt aan wat u wilt doorvoeren. Dan wordt de regel in alle werkopdrachten aangepast; het streepje ervoor blijft staan, en in de geschiedenis van de werkopdracht staat dat hij is opgeschoond.',
      'Getallen, maten, onderdeelnummers, foutcodes, olie (5W30) en prijzen blijven precies zoals ze zijn. Ook de suggesties tijdens het typen worden er beter van, want die komen uit eerdere werkopdrachten.',
    ],
  },
  {
    version: '1.76.0', date: '2026-12-10', title: 'Nieuwe klant, dagblad, historie en waarschuwingen',
    items: [
      'Nieuwe klant: met + Nieuwe klant (bij Klanten) of + Nieuw → Klant voegt u een klant toe zonder meteen een werkopdracht te maken. Alleen het kenteken is verplicht; de RDW-gegevens worden vanzelf opgehaald.',
      'Dagblad: in de dagweergave van Werkopdrachten drukt Dagblad afdrukken het werk van die dag af op één liggend A4: tijd, kenteken, auto en klant, werkzaamheden, monteur, een vakje om af te vinken en ruimte voor aantekeningen. Auto\'s van eerdere dagen die nog niet klaar zijn, staan er ook op.',
      'Historie van de auto: op de klantpagina geeft Historie afdrukken / PDF een net overzicht van alles wat er aan de auto is gedaan: datum, km-stand, werkzaamheden en onderdelen, zonder prijzen. Kies bij Afdrukken voor Opslaan als PDF om het te mailen, bijv. als de klant de auto verkoopt.',
      'Dubbele werkopdracht: staat er al een open werkopdracht (of een die wacht op onderdelen) voor dezelfde auto, dan ziet u dat bovenaan de werkopdracht, met een link ernaar.',
      'Km-stand: is de km-stand lager dan vorige keer, of ruim 100.000 km hoger (een cijfer te veel?), dan wordt het km-vak zelf rood, naast de waarschuwing bovenaan.',
    ],
  },
  {
    version: '1.75.2', date: '2026-12-09', title: 'Duidelijkere tabtitels',
    items: [
      'De titel van het tabblad laat nu zien waar het over gaat: kenteken en naam vooraan, bijv. "41-NLX-2 · R. Bohm · Werkopdracht 6896". Zo vindt u tussen veel open tabbladen (of in het tabbladoverzicht op de telefoon) snel de goede auto terug.',
      'Ook bij klanten ("41-NLX-2 · R. Bohm"), bandensets ("41-NLX-2 · R. Bohm · Banden") en Werkopdrachten (de dag of de maand, bijv. "Werkopdrachten · vandaag").',
      'Op de werkopdracht past de titel zich meteen aan als u het kenteken of de naam invult of verandert. Zonder kenteken staat er "Geen kenteken".',
    ],
  },
  {
    version: '1.75.1', date: '2026-12-09', title: 'Aandachtspunten standaard dicht',
    items: [
      'De vakken APK-aandachtspunten en Aandachtspunten beginnen nu altijd dicht, op de werkopdracht en bij de klant. Ze onthouden niet meer dat u ze eerder hebt opengeklapt, zodat de werkopdracht zelf direct in beeld is. Klik op de titel om ze open te klappen.',
    ],
  },
  {
    version: '1.75.0', date: '2026-12-08', title: 'Foto-import: banden in één keer verplaatsen',
    items: [
      'Banden verhuisd? Maak foto\'s van de stapels op de nieuwe plek en gebruik Bandenhotel → Foto-import. Sets die al in het bandenhotel staan, kunt u nu in één keer verplaatsen: vul bovenaan de nieuwe locatie in (bijv. "Container Rood Voor") en alle sets die er al staan, gaan standaard mee naar die locatie. Per set kunt u ook kiezen voor Overslaan. Nieuwe sets worden zoals altijd toegevoegd, met die locatie.',
      'Na afloop ziet u wat er is gebeurd, bijv. "3 sets toegevoegd; 12 sets verplaatst naar Container Rood Voor; 2 stonden al in Container Rood Voor".',
    ],
  },
  {
    version: '1.74.0', date: '2026-12-07', title: 'Bekeken, en laatst bezig bovenaan',
    items: [
      'Op een werkopdracht staat bovenaan de knop "Markeren als bekeken": klik erop als u de auto hebt bekeken of eraan bent begonnen. Er komt bij wie en wanneer (bijv. "Bekeken door Jan · 08:14"); nog een keer klikken zet het terug. In de lijsten staat bij elke werkopdracht een oogje met de tijd, of in het oranje "nog niet bekeken" bij werk dat nog open is. Zo ziet u meteen aan welke auto\'s nog niemand is begonnen.',
      'De dag staat nu standaard op "Laatst bezig": wat het laatst is gewijzigd, bekeken of geopend staat bovenaan (ook bij "Van eerdere dagen, nog niet klaar"). Liever op tijd van de afspraak? Kies boven de lijst "Tijd"; ADONIS onthoudt uw keuze.',
    ],
  },
  {
    version: '1.73.1', date: '2026-12-07', title: 'Geen oude achterstand bij "nog niet klaar"',
    items: [
      'Werkopdrachten van vóór 7 december 2026 zonder Datum gereed komen niet meer bij "Van eerdere dagen, nog niet klaar" te staan; zo staat de oude achterstand er niet elke dag. Werkopdrachten vanaf 7 december blijven wel op de dag staan tot ze klaar zijn. Oude werkopdrachten mét een Datum gereed tellen gewoon mee voor de dagen ertussen.',
    ],
  },
  {
    version: '1.73.0', date: '2026-12-07', title: 'Auto\'s die er nog staan, blijven op de dag',
    items: [
      'Een werkopdracht die nog niet klaar is (geen Datum gereed, status Open of Wacht op onderdelen) staat nu elke dag in de dagweergave, vanaf de begindatum tot hij klaar is: onderaan bij "Van eerdere dagen, nog niet klaar", op begindatum. Zo ziet u elke ochtend ook de auto\'s van gisteren of vorige week die er nog staan. Kijkt u naar een dag in het verleden, dan ziet u wat er die dag nog stond.',
      'Klaar melden (Klaar voor facturatie of Gefactureerd) vult Datum gereed nu vanzelf in met de datum van vandaag, tenzij die al was ingevuld. Daarmee verdwijnt de werkopdracht ook uit "nog niet klaar".',
      'Het oranje getal "open" naast de pijltjes staat er alleen nog bij dagen in de toekomst; voor vandaag en eerder staan die werkopdrachten nu gewoon in de lijst.',
    ],
  },
  {
    version: '1.72.2', date: '2026-12-04', title: 'Menu\'s bovenaan werken ook na het scrollen',
    items: [
      'Op de telefoon (en in een smal venster op de computer) openden de menu\'s in de bovenbalk (Nieuw, meldingen, uw account, Meer, Beheer) na het naar beneden scrollen buiten beeld, waardoor het leek alsof er niets gebeurde. Ze openen nu altijd netjes onder de balk.',
    ],
  },
  {
    version: '1.72.1', date: '2026-12-04', title: 'Werkopdrachten onthoudt uw weergave',
    items: [
      'Werkopdrachten opent nu in de weergave die u het laatst koos: Dag, Kalender of Lijst. Werkt u liever met de lijst, dan springt hij dus niet meer steeds terug naar de dag. Dit geldt per gebruiker, ook op een ander apparaat. Zoeken of een statustab (zoals Klaar voor facturatie) verandert uw keuze niet.',
    ],
  },
  {
    version: '1.72.0', date: '2026-11-28', title: 'Banden importeren met foto\'s van de labels',
    items: [
      'Bandenhotel → Foto-import: maak foto\'s van de stapels banden (of kies ze uit de fotomap), tot 40 tegelijk. Claude leest de labels: naam, kenteken en auto. Een foto mag meerdere labels hebben; hetzelfde label op twee foto\'s telt één keer. Vooraf ziet u wat het ongeveer kost.',
      'Daarna ziet u per set de foto en wat er gelezen is, en wat ADONIS al weet: Bekende klant (gevonden op kenteken, of op naam als er geen kenteken op staat), Nieuwe klant (wordt aan Klanten toegevoegd), of Staat al in het bandenhotel. Sets die er al staan en labels waar Claude aan twijfelt, staan niet aangevinkt. Pas aan wat nodig is, kies eventueel een locatie voor alle sets en klik op Toevoegen. De foto van het label komt bij de set.',
    ],
  },
  {
    version: '1.71.0', date: '2026-11-25', title: 'Alle banden op één plek: Bandenhotel → Overige opslag',
    items: [
      'Banden op voorraad staan nu in het Bandenhotel bij Overige opslag, samen met de noodbanden en losse sets. Zo zoekt u een maat op één plek. De banden die in Voorraad stonden, zijn er automatisch heen verplaatst, met hun foto\'s: maat (met index), merk en type, aantal, profiel, seizoen en locatie gaan mee; artikelnummer, prijs en opmerking staan bij Opmerkingen. Vooraf is een kopie van de database gemaakt in de datamap (voor-banden-verplaatsen-….db).',
      'Voorraad is nu alleen nog voor onderdelen. Oude links naar Voorraad → Banden en "Band toevoegen" gaan vanzelf naar Overige opslag. Bij een Excel-import komen bandenlijsten ook bij Overige opslag.',
    ],
  },
  {
    version: '1.70.1', date: '2026-11-25', title: 'Geen onnodige "niet opgeslagen"-meldingen meer',
    items: [
      'Werkopdrachten worden automatisch opgeslagen, dus ADONIS vraagt niet meer "Pagina verlaten? Wijzigingen zijn mogelijk niet opgeslagen" en toont niet meer steeds de balk "Er is een niet-opgeslagen versie…". Gaat u weg terwijl er nog net iets wordt opgeslagen, dan gebeurt dat meteen. Alleen als opslaan echt niet lukt (geen verbinding, uitgelogd), krijgt u nog een waarschuwing en bewaart ADONIS een kopie op dit apparaat om terug te zetten. Ook bij het sluiten van een venster op het bureaublad.',
      'Wie een werkopdracht heeft aangemaakt, kan hem nu zelf verwijderen (zolang hij nog niet klaar voor facturatie of gefactureerd is). Hij gaat naar de prullenbak, waar een beheerder hem 30 dagen kan terugzetten. Beheerders kunnen zoals altijd elke werkopdracht verwijderen.',
    ],
  },
  {
    version: '1.70.0', date: '2026-11-25', title: 'Werkopdracht zonder kenteken, en schrijven in rood of blauw',
    items: [
      'Een werkopdracht kan nu ook zonder kenteken worden opgeslagen (bijv. als het kenteken nog niet bekend is). Het kentekenvak is dan rood ("nog invullen"), en in de lijsten, op de dag en in de kalender staat "Geen kenteken" in het rood als herinnering. Vult u het kenteken later in, dan komt de werkopdracht vanzelf bij de juiste klant.',
      'Schrijven in blauw of rood, zoals op papier: bovenaan de werkopdracht staan twee pennen. Kies de rode pen (of druk op Alt+R om te wisselen) en wat u daarna in een vak typt, staat in het rood, voor iedereen en ook op de afdruk. Met de blauwe pen (standaard) wordt een vak weer blauw. Dit apparaat onthoudt welke pen u het laatst gebruikte.',
    ],
  },
  {
    version: '1.69.0', date: '2026-11-19', title: 'Tijd van de afspraak en "Wacht op onderdelen"',
    items: [
      'Werkopdrachten hebben nu een tijd (optioneel), naast de datum bovenaan de werkopdracht: typ bijv. 0830 of 8.30 en het wordt 08:30. De dag bij Werkopdrachten staat op volgorde van tijd (zonder tijd achteraan), en de tijd staat in de lijst en in de kalender bij het kenteken. Zo leest de dag als de agenda op de zaak.',
      'Nieuwe status "Wacht op onderdelen", tussen Open en Klaar. Op de werkopdracht: knop Wacht op onderdelen, en als ze binnen zijn Onderdelen binnen (dan staat hij weer bij het open werk). Wie wacht kan gewoon nog worden aangepast.',
      'De dag toont nu drie blokken: Open, Wacht op onderdelen en Klaar. Het oranje getal "open" bij Vorige dag telt alleen werk waar nu aan kan worden gewerkt; wat wacht staat apart onderaan in die lijst. In de kalender en de lijst (eigen tabblad) ziet u ook hoeveel er wachten.',
    ],
  },
  {
    version: '1.68.1', date: '2026-11-19', title: 'Rustigere dagbalk bij Werkopdrachten',
    items: [
      'De dagbalk is nu één nette regel: pijltjes links en rechts, de datum in het midden (tik erop om een andere datum te kiezen) en "Naar vandaag" eronder. Op de telefoon staat de datum kort, bijv. "Do 19 nov".',
      'De losse blauwe links onder de knoppen zijn weg. Het aantal "open" (nog niet klaar van eerder) en "later" (afspraken die nog komen) staan als kleine labels naast de pijltjes; tik erop voor de lijst.',
      'De knop "Aandachtspunten voor alle klanten" staat alleen nog bij Lijst, niet meer boven de dag.',
    ],
  },
  {
    version: '1.68.0', date: '2026-11-19', title: 'Werkopdrachten als agenda',
    items: [
      'Werkopdrachten opent nu op vandaag, als een dag in de agenda: de werkopdrachten die nog open zijn staan bovenaan, wat klaar is (klaar voor facturatie of gefactureerd) eronder. Zo ziet u in één oogopslag wat er nog moet gebeuren.',
      'Met Vorige dag en Volgende dag (of de pijltjestoetsen ← en →) bladert u door de dagen, of kies een datum. Op Vorige dag staat hoeveel werkopdrachten van eerdere dagen nog open staan; op Volgende dag hoeveel afspraken er nog komen. Klik op de tekst eronder voor de lijst daarvan.',
      'Kalender: de hele maand in één overzicht, met per dag hoeveel er open en klaar zijn en de kentekens. Dagen in het verleden met nog open werk hebben een oranje rand. Klik op een dag om hem te openen. De oude lijst met zoeken en filteren op status staat onder Lijst.',
      'Een nieuwe werkopdracht kan nu direct op een andere datum, bijvoorbeeld een afspraak uit de agenda: kies de dag en klik op "+ Werkopdracht op deze dag", of pas de datum aan op de werkopdracht zelf.',
    ],
  },
  {
    version: '1.67.1', date: '2026-11-18', title: 'APK-vraag met kenteken',
    items: [
      'Bij een APK-vraag vult u nu ook het kenteken in (verplicht). ADONIS haalt de gegevens van de auto op bij de RDW (merk/type, datum eerste toelating, voertuigcategorie zoals M1 of N1, brandstof, gewicht, emissieklasse) en geeft die aan Claude. Zo houdt het antwoord rekening met eisen die pas vanaf een bepaalde bouwdatum, of alleen voor een bepaalde soort voertuig of brandstof gelden. Het soort voertuig hoeft u niet meer te kiezen.',
      'Na het invullen van het kenteken ziet u meteen welke auto het is. Op de klantpagina (RDW-gegevens) staat een link APK-vraag die het kenteken al invult. Eerdere vragen zoekt u ook op kenteken of auto.',
    ],
  },
  {
    version: '1.67.0', date: '2026-11-18', title: 'APK-vraag: is dit afkeur?',
    items: [
      'Nieuw: APK-vraag (menu Hulpmiddelen, en een knop op de APK-lijst). Typ een vraag zoals "Zijn stabilisatorstangetjes met speling afkeur, of mag dat door de APK?". Claude zoekt het antwoord op in de keuringseisen van de RDW (het online APK-handboek op rdw.nl) en geeft een oordeel (Afkeur, Geen afkeur maar wel advies, Mag door, of Hangt ervan af), de uitleg, de eis zelf als citaat, wanneer wel en niet, een tip voor het controleren en de link naar de bron.',
      'Claude mag voor dit antwoord alleen websites van de RDW doorzoeken en lezen. Een bron die hij niet echt heeft geopend, wordt niet getoond; zonder bron van de RDW is het oordeel "Niet zeker".',
      'Vooraf ziet u wat het ongeveer kost (zoals bij de andere Claude-functies). Eerder gestelde vragen en antwoorden kan iedereen gratis teruglezen en doorzoeken; een nieuwe vraag stellen kan wie AI-toegang heeft.',
    ],
  },
  {
    version: '1.66.0', date: '2026-11-16', title: 'Drukte: jaarkalender en verwachting',
    items: [
      'Nieuw voor beheerders: Drukte (menu Beheer). Een jaarkalender waarin elke dag kleurt naar hoeveel werkopdrachten er binnenkwamen: licht is rustig, donker is druk. Wijs een dag aan (of tik erop) voor de details: aantal werkopdrachten, hoeveel APK, en bandensets in/uit. Met de pijltjes bladert u door de jaren.',
      'Verwachting: dagen na vandaag zijn gestreept gekleurd naar hoe druk het rond die datum in eerdere jaren was (dezelfde weekdag). Een stipje betekent dat er die dag APK\'s verlopen bij actieve klanten. De tabel Komende weken zet de verwachting voor de komende 8 weken naast vorig jaar en de APK\'s die verlopen.',
      'Verder: gemiddeld per weekdag, per maand naast vorig jaar, de drukste dag en de drukste maand. Hoe langer ADONIS in gebruik is, hoe beter de verwachting.',
    ],
  },
  {
    version: '1.65.1', date: '2026-11-16', title: 'Uitlaatgastest niet meer automatisch aangevinkt',
    items: [
      'Roetmeting en viergastest (achterkant, Keuringen) worden niet meer automatisch aangevinkt op basis van de RDW. De monteur vinkt zelf aan welke test is gedaan. Merk/type, APK-datum en datum deel I worden nog wel ingevuld.',
    ],
  },
  {
    version: '1.65.0', date: '2026-11-13', title: 'Kleur van de auto aanpassen',
    items: [
      'Klopt de kleur van een auto niet (bijv. overgespoten of gewrapt)? Op de klantpagina klikt iedereen, ook een monteur, bij RDW-gegevens → Kleur op Aanpassen en kiest de echte kleur. Die kleur staat daarna overal: de gekleurde stip in de lijsten (met "aangepast" erbij), de klantpagina en het RDW-venster op de werkopdracht. Bij de RDW verandert er niets; met "Volgens de RDW" gaat het terug.',
      'Zilver en goud hebben nu een eigen stip (eerder grijs en geel).',
    ],
  },
  {
    version: '1.64.1', date: '2026-11-13', title: 'Barcode scannen ook op de iPhone',
    items: [
      'Barcode scannen met de camera werkt nu ook op de iPhone en in de ADONIS-app op Windows: ADONIS heeft een eigen barcodelezer erbij (gratis, werkt zonder internet). Waar de browser het zelf kan (Chrome op Android), gebruikt ADONIS nog steeds die.',
      'Live scannen (camerabeeld) vraagt een beveiligde verbinding (https, bijv. via Cloudflare). Op het gewone adres in de werkplaats kiest u "Foto van de barcode maken"; dat werkt overal.',
    ],
  },
  {
    version: '1.64.0', date: '2026-11-13', title: 'Barcode scannen, privacy (AVG) en veiligere backups',
    items: [
      'Onderdelen scannen: bij Voorraad en in de werkopdracht (streepjescode-icoon naast Onderdeelnummer) scant u de barcode op de verpakking met de camera van de telefoon of met een USB-barcodescanner. In de werkopdracht worden nummer, omschrijving en prijs uit de voorraad ingevuld; hetzelfde onderdeel nog eens scannen maakt het aantal 2. Bij een onderdeel kunt u de barcode (EAN) opslaan; dozen met het artikelnummer als barcode werken meteen. Een onbekende code? Dan kunt u meteen een nieuw onderdeel met die barcode toevoegen.',
      'Systeem → Privacy (AVG), voor de ADONIS-beheerder: klanten bij wie al meer dan 7 jaar niets is gebeurd (de bewaartermijn van de administratie) en die geen banden meer in het bandenhotel hebben. Anonimiseren (naam, adres, telefoon en alarmcode weg, ook op de werkopdrachten; kenteken en werkgeschiedenis van de auto blijven) of definitief verwijderen, na uw wachtwoord. Komt een geanonimiseerde auto terug, dan is hij gewoon weer een actieve klant.',
      'Backups: staan ze allemaal op dezelfde schijf als ADONIS, dan waarschuwt Systeem → Backups (en het startscherm van de ADONIS-beheerder) daarvoor. Een map van OneDrive, Google Drive of Dropbox telt als veilig.',
      'Huisstijl: de banner en achtergrond worden nu ook als JPEG XL bewaard als dat kleiner is (de banner zonder kwaliteitsverlies, doorzichtigheid blijft). Bestaande zet de knop bij Foto\'s (JPEG XL) om. Het logo blijft zoals het is, omdat het ook het pictogram van het tabblad is.',
    ],
  },
  {
    version: '1.63.0', date: '2026-11-12', title: 'Foto\'s als JPEG XL',
    items: [
      'Nieuwe foto\'s worden als JPEG XL bewaard in plaats van JPEG: dezelfde kwaliteit, maar ongeveer een derde kleiner. Dat scheelt schijfruimte en maakt backups kleiner. Het omzetten gebeurt in de browser, in een aparte thread, dus de pagina blijft gewoon werken.',
      'Systeem → Foto\'s (JPEG XL), voor de ADONIS-beheerder: zet bestaande foto\'s met één knop om. U ziet hoeveel er nog moeten en hoeveel ruimte het bespaart, en u kunt altijd stoppen en later verdergaan. Een foto die er niet kleiner van wordt, blijft zoals hij is.',
      'Toont een browser zelf geen JPEG XL, dan zet ADONIS de foto bij het bekijken om, zodat u hem toch ziet (miniaturen, Verkenner en groot bekijken).',
      'U kunt nu ook zelf .jxl-bestanden als foto toevoegen. Een gedownloade foto krijgt de juiste extensie (.jxl).',
    ],
  },
  {
    version: '1.62.1', date: '2026-11-12', title: 'Bouwjaar in de lijst met werkopdrachten',
    items: [
      'In de kolom Auto staat achter merk en model nu het bouwjaar (datum deel I, anders de eerste toelating volgens de RDW) in plaats van de kleur, bijv. "● Ford Fiesta · 2012". De kleur blijft te zien aan de stip; wijs hem aan voor de naam van de kleur.',
      'Een zwarte stip is in het donkere thema nu ook zichtbaar (met een lichte rand).',
    ],
  },
  {
    version: '1.62.0', date: '2026-11-12', title: 'Eigen kleuren en rustig oplichten van nieuwe regels',
    items: [
      'Huisstijl (Systeem → Huisstijl): kies naast naam en logo nu ook een eigen hoofdkleur (knoppen, links, menu) en tweede kleur (accenten), in plaats van ADONIS-blauw en -goud. U ziet het meteen op de pagina; na Opslaan voor iedereen. Bij een lichte hoofdkleur (zoals geel) wordt de tekst op knoppen vanzelf donker. Net als de achtergrond alleen bij de thema\'s Systeem, Licht en Donker.',
      'Komt er live iets nieuws in een lijst (bijv. een collega maakt een werkopdracht), dan licht die regel rustig op met een zachtere versie van de kleurveeg van automatisch invullen, zodat u ziet wat er nieuw is.',
    ],
  },
  {
    version: '1.61.2', date: '2026-11-12', title: 'Telefoon: alles op elke kaart op dezelfde plek',
    items: [
      'Op de telefoon (lijsten als kaarten) stond bijvoorbeeld Monteur niet op elke kaart op dezelfde plek, omdat lege vakken werden weggelaten. Nu blijft elk vak op zijn vaste plek en staat er een licht streepje (—) als het leeg is. Zo vindt u alles op gevoel terug. Geldt voor alle lijsten: werkopdrachten, klanten, bandenhotel, voorraad enz.',
    ],
  },
  {
    version: '1.61.1', date: '2026-11-12', title: 'Zakelijkere namen voor de klantstatus',
    items: [
      'De klantstatus heeft nu neutrale, zakelijke namen (klanten kunnen het scherm ook zien): Actief, Inactief (geen klant meer; gegevens en historie blijven bewaard) en Geen herinneringen (blijft klant, maar niet op de APK-lijst of wissellijst). Het label is grijs en onopvallend.',
      'Op de klantpagina heet de knop nu "Op inactief zetten", en staat er niet meer bij wie de status heeft gewijzigd.',
    ],
  },
  {
    version: '1.61.0', date: '2026-11-12', title: 'Klant op "niet meer bij ons" of "negeren" zetten',
    items: [
      'Bij Klanten staat achter elke klant een ⋯-menu: Actief, Komt niet meer bij ons of Negeren. Zo\'n klant komt niet meer op de APK-lijst, niet in de herinneringen (bel) en niet op de wissellijst van het bandenhotel. Werkopdrachten, banden en gegevens blijven gewoon bewaard en vindbaar.',
      'Bovenaan de klantenlijst staan tabbladen Actief, Niet meer bij ons, Genegeerd en Alle. Zoeken vindt altijd alle klanten; een klant die niet meer komt staat dan wat lichter met een label.',
      'Op de pagina van de klant ziet u het ook (sinds wanneer en door wie), met de knop "Komt niet meer bij ons" of "Weer actief maken".',
    ],
  },
  {
    version: '1.60.0', date: '2026-11-12', title: 'Merk, model en kleur in de lijst met werkopdrachten',
    items: [
      'De lijst met werkopdrachten (en Werkopdrachten van vandaag op het startscherm) heeft nu een kolom Auto: merk en model van de werkopdracht (of van de klant / de RDW als het daar leeg is), met de kleur volgens de RDW en een gekleurde stip, bijv. "● Volkswagen Golf · blauw". Ook op de telefoon.',
      'Namen van de RDW in hoofdletters worden netjes geschreven (VOLKSWAGEN GOLF → Volkswagen Golf; afkortingen als BMW en GTI blijven).',
    ],
  },
  {
    version: '1.59.1', date: '2026-11-12', title: 'Werkopdracht verspringt niet meer',
    items: [
      'De werkopdracht kon op en neer springen terwijl u ernaar keek: de werkbalk bovenaan werd even hoger of lager als de status veranderde ("Opslaan…", "Bijgewerkt door …", "Ook open: …") of als de stip op Opslaan verscheen. De werkbalk blijft nu altijd even hoog; lange tekst wordt netjes afgekapt (wijs hem aan om alles te zien).',
      '"Ook open" verdwijnt en verschijnt niet meer steeds als een collega de werkopdracht in een ander (verborgen) tabblad open heeft.',
    ],
  },
  {
    version: '1.59.0', date: '2026-11-12', title: 'Bestaande klant kiezen bij Naam',
    items: [
      'Werkopdracht: typt u bij Naam een paar letters, dan verschijnen bestaande klanten (met kenteken, auto en plaats; recente klanten eerst). Kies er een met de muis of met ↓ en Enter, en adres, plaats, klantnummer en telefoonnummers worden in één keer ingevuld (alleen lege vakken), met de kleurveeg van automatisch invullen.',
      'Staat er nog geen kenteken, dan komen ook het kenteken, merk/type, chassisnummer en alarmcode van die klant mee; daarna worden de RDW-gegevens en de vorige werkopdracht vanzelf opgezocht.',
    ],
  },
  {
    version: '1.58.1', date: '2026-11-12', title: 'Zoeken-in als uitklapknop',
    items: [
      'De keuze waarin u zoekt op het startscherm is nu één knop links van het zoekveld (bijv. "Klanten +2"). Klik erop om Klanten, Werkopdrachten, Banden en Onderdelen aan of uit te vinken; klikken ernaast of Esc sluit het menu. Rustiger, en op de telefoon past alles op één regel.',
    ],
  },
  {
    version: '1.58.0', date: '2026-11-12', title: 'Zoeken op het startscherm: kies waarin',
    items: [
      'Links van het zoekveld op het startscherm kiest u nu waarin u zoekt: Klanten, Werkopdrachten, Banden (bandenhotel, overige opslag en voorraadbanden) en Onderdelen. Vink er één of meer aan; de resultaten verschijnen terwijl u typt, per soort, met een link naar de volledige lijst.',
      'Uw keuze wordt op dit apparaat onthouden. Enter opent een zoekpagina met dezelfde resultaten; met alleen Klanten aan en een precies kenteken gaat u meteen naar die klant.',
    ],
  },
  {
    version: '1.57.0', date: '2026-11-12', title: 'Klanten opschonen met AI',
    items: [
      'Ook de klantenlijst kan nu worden opgeschoond: klik bij Klanten op "Opschonen met AI". Claude kijkt naar de schrijfwijze van namen, adressen en plaatsen (zevenaar → Zevenaar, s-heerenberg → \'s-Heerenberg), telefoonnummers (06-12345678) en merk/type (vw golf → Volkswagen Golf), en wijst mogelijk dubbele klanten aan. Kentekens, klantnummers en chassisnummers blijven altijd zoals ze zijn.',
      'Doorgevoerde wijzigingen tellen als "Gegevens wijzigen": ze gaan voor op wat er in oudere werkopdrachten staat.',
    ],
  },
  {
    version: '1.56.1', date: '2026-11-11', title: 'Lijsten opschonen makkelijker te vinden',
    items: [
      'Lijsten opschonen staat nu ook in het menu (Hulpmiddelen / Meer → Lijsten opschonen), en de knop in het Bandenhotel en de Voorraad heet nu "Opschonen met AI".',
    ],
  },
  {
    version: '1.56.0', date: '2026-11-11', title: 'Lijsten opschonen met AI',
    items: [
      'Nieuw: lijsten laten opschonen door Claude. Klik in het Bandenhotel, bij Overige bandenopslag (o.a. noodbanden) of in de Voorraad (banden of onderdelen) op Opschonen. Claude kijkt naar schrijfwijze (namen, merken, auto\'s), bandenmaten, seizoen (uit het bandenmodel), velgen, telefoonnummers en de soort onderdeel, en wijst mogelijk dubbele regels aan.',
      'Er verandert niets vanzelf: u ziet per regel oud → nieuw met de reden, vinkt aan wat u wilt en klikt op Aangevinkte doorvoeren. Vooraf ziet u wat het ongeveer kost; het resultaat blijft bewaard, dus later bekijken kost niets (alleen wie AI-toegang heeft kan opnieuw laten controleren).',
      'De voorstellen verschijnen met dezelfde kleurveeg als automatisch invullen, en na het doorvoeren lichten de bijgewerkte regels in de lijst zo op.',
    ],
  },
  {
    version: '1.55.1', date: '2026-11-11', title: 'Mooier automatisch invullen en de uitlaatgastest van de RDW',
    items: [
      'Wat ADONIS automatisch invult (RDW, bekende klant, suggestie, sjabloon) licht nu op met een zachte kleurveeg die daarna rustig wegvloeit, zodat u meteen ziet wat er is ingevuld. Met Effecten Rustig of "minder beweging" alleen een korte gloed.',
      'Bij een kenteken vinkt ADONIS op de achterkant (Keuringen) nu ook de juiste uitlaatgastest aan, op basis van de brandstof bij de RDW: diesel = Roetmeting, benzine, LPG of aardgas (ook hybride) = Viergastest. Volledig elektrisch: geen van beide. Alleen als er nog niets is aangevinkt.',
    ],
  },
  {
    version: '1.55.0', date: '2026-11-11', title: 'Automatisch invullen instellen en links openen naar keuze',
    items: [
      'Systeem → Automatisch invullen (ADONIS-beheerder): zet per hulpje aan of uit wat ADONIS invult of voorstelt: RDW-gegevens bij het kenteken, klantgegevens van een bekende auto, suggesties tijdens het typen, hints en waarschuwingen, de monteur, het uurtarief van de vorige werkopdracht en het voorrekenen van uren en begroting.',
      'Eigen suggesties: zet vaste werkzaamheden en onderdelen (met prijs en onderdeelnummer) in een lijst; ze komen bovenaan in de suggesties tijdens het typen. Ook vaste waarden voor elke nieuwe werkopdracht: uurtarief, contact bij extra kosten boven €, en Alle noodzakelijke reparaties uitvoeren.',
      'Instellingen → Links naar andere websites (ADONIS-app): kies of links (Portaal, Opzoeken met …, rdw.nl) in ADONIS openen of in uw eigen browser. Shift + klik of klikken met het scrollwiel doet het andersom.',
      'Opgelost: "Opslaan als sjabloon…" deed niets in de ADONIS-app (de app kent het standaard vraagvenster van de browser niet). Er verschijnt nu een eigen venster om de naam in te vullen. Hetzelfde voor het kiezen van een map bij het importeren van snelkoppelingen in het Portaal.',
    ],
  },
  {
    version: '1.54.3', date: '2026-11-11', title: 'Altijd afdrukken op A4',
    items: [
      'Afdrukken gebeurt nu altijd op A4, ook als de printer of browser op een ander formaat (zoals Letter) staat: de werkopdracht op A4 liggend, andere pagina\'s op A4 staand. Ook het gewone afdrukscherm van de ADONIS-app staat op A4.',
    ],
  },
  {
    version: '1.54.2', date: '2026-11-11', title: 'Afdrukken weer als het papieren formulier',
    items: [
      'Bij afdrukken stonden de klant en de werkzaamheden links en de onderdelen rechts (de volgorde voor de telefoon). Nu staat de voorkant weer zoals op papier: onderdelen links, klant en werkzaamheden rechts. Ook op de achterkant staan Banden en Keuringen weer naast elkaar.',
    ],
  },
  {
    version: '1.54.1', date: '2026-11-11', title: 'Werkopdrachtnummers met vier cijfers',
    items: [
      'Werkopdrachtnummers onder de 1000 staan nu overal met voorloopnullen, net als op het papieren formulier: 0001, 0050, 0100. Zoeken werkt met en zonder nullen (0100 en 100 vinden dezelfde werkopdracht).',
      'Na 9999 gaat de nummering gewoon door met 10000, 10001 enzovoort. Er wordt nooit opnieuw bij 0001 begonnen, zodat elk nummer uniek blijft.',
    ],
  },
  {
    version: '1.54.0', date: '2026-11-11', title: 'Profielfoto, Beheer in het gebruikersmenu en eigenaar overdragen',
    items: [
      'Profiel (Instellingen → Profiel): kies hoe u eruitziet. Een pictogram (moersleutel, auto, band, accu, toerenteller…) met een achtergrondkleur, of een eigen foto (wordt vanzelf vierkant bijgesneden). Uw keuze staat in het menu, in de lijst met gebruikers en bij "Ook open" als u samen een werkopdracht bewerkt.',
      'Gebruikersmenu: bovenaan uw profielfoto. In de eenvoudige weergave staan Importeren, Gebruikers, Prullenbak, Zoekwoorden en Systeem nu in het gebruikersmenu, onder het kopje Beheer.',
      'De ADONIS-beheerder (eigenaar) kan de rol overdragen aan een andere gebruiker (Gebruikers → Rol ADONIS-beheerder overdragen). Daarvoor vraagt ADONIS of u het zeker weet, een vinkje en uw eigen wachtwoord. U blijft daarna gewoon beheerder.',
    ],
  },
  {
    version: '1.53.1', date: '2026-11-11', title: 'Grote knop met keuzepijltje',
    items: [
      'Op het startscherm heeft de grote knop "Nieuwe werkopdracht" nu rechts een pijltje: klik erop (of druk op pijl omlaag) en de andere keuzes klappen eronder open, zoals Banden inslaan en Nieuw onderdeel. Het losse rijtje knoppen eronder is weg.',
    ],
  },
  {
    version: '1.53.0', date: '2026-11-11', title: '+ Nieuw kiezen, vandaag op Start en feestdagen',
    items: [
      '+ Nieuw (rechtsboven of bovenaan de zijbalk) vraagt nu wat u wilt toevoegen: een werkopdracht, banden of een onderdeel (alleen wat aan staat). Kies met de muis, met de pijltjes of met 1, 2, 3; F2 opent het keuzemenu.',
      'Het startscherm toont nu alleen de werkopdrachten van vandaag, met hoeveel het er zijn en hoeveel er nog open staan, en werkt live bij. Onder de grote knop staan ook de andere dingen die u kunt toevoegen.',
      'Feestdagen: een rustige, feestelijke achtergrond achter de knoppen. Sneeuw met Kerst, pepernoten en cadeautjes met Sinterklaas, vuurwerk met Oud en Nieuw, hartjes met Valentijnsdag, bloesem en eitjes met Pasen, oranje confetti met Koningsdag en vleermuizen met Halloween.',
      'De ADONIS-beheerder kiest bij Systeem → Feestdagen per feest van wanneer tot wanneer (dag-maand, elk jaar; Pasen kan automatisch) en kan elk feest met "Bekijken" meteen uitproberen. Wie het niet wil, zet het uit bij Instellingen → Effecten. Met "minder beweging" op het apparaat staat het stil; met Effecten Rustig is het minder druk.',
    ],
  },
  {
    version: '1.52.0', date: '2026-11-11', title: 'Eigen huisstijl en Mijn werk',
    items: [
      'Huisstijl (Systeem → Huisstijl, alleen de ADONIS-beheerder): geef ADONIS de naam van uw bedrijf, met een eigen ondertitel. De naam staat in het menu, op de inlogpagina, in de titel van het venster en in de opstartanimatie; ADONIS zelf staat dan klein onderaan in de statusbalk, het gebruikersmenu en de inlogpagina.',
      'Eigen logo (ook het pictogram in het tabblad), een banner (breed logo, op de inlogpagina en desgewenst in het menu) en een achtergrondafbeelding. Afbeeldingen worden vanzelf verkleind en gaan mee in de backup.',
      'De achtergrond is te zien bij de thema\'s Systeem, Licht en Donker. Met de schuifjes Vervaging en Zichtbaarheid maakt u er een rustige achtergrond van; u ziet het meteen in het voorbeeld.',
      'Mijn werk (in het gebruikersmenu rechtsboven): hoeveel servicebeurten, werkopdrachten, APK\'s en bandenwissels u heeft gedaan, deze week, maand, dit jaar en in totaal, de uren uit de kolom Tijd, een grafiek per maand en uw laatste werkopdrachten. Beheerders kunnen het voor iedere monteur bekijken.',
    ],
  },
  {
    version: '1.51.0', date: '2026-11-11', title: 'Werkzaamheden regel voor regel',
    items: [
      'Nieuwe voorkant (versie 2): de werkzaamheden staan nu op losse regels, elk met een vakje voor ✓, omschrijving, code en tijd. Enter of pijl omlaag gaat naar dezelfde kolom op de volgende regel, pijl omhoog terug. Klik in het ✓-vakje om af te vinken.',
      'Alle nieuwe werkopdrachten (ook uit een foto-import of sjabloon) krijgen de nieuwe voorkant, en een vervolgblad voorkant ook. Samen bewerken werkt nu per regel: twee mensen kunnen tegelijk op verschillende regels typen.',
      'Bestaande werkopdrachten blijven zoals ze zijn, met het grote vak. Wilt u er toch regels van maken, klik dan onder de werkzaamheden op "Werkzaamheden regel voor regel zetten": elke regel tekst wordt één regel, er gaat niets verloren.',
    ],
  },
  {
    version: '1.50.0', date: '2026-11-11', title: 'Automatisch opslaan en samen bewerken',
    items: [
      'Werkopdrachten worden automatisch opgeslagen: na een korte pauze in het typen staat alles al op de server. Bovenaan ziet u "Alles opgeslagen" of "Opslaan…". De knop Opslaan (en Ctrl+S) kan nog steeds, maar de pagina hoeft niet meer te herladen.',
      'Een nieuwe werkopdracht wordt vanzelf aangemaakt zodra er een kenteken en werk of onderdelen op staan. Heeft een collega intussen hetzelfde voorgevulde nummer gebruikt, dan krijgt deze het volgende vrije nummer.',
      'Samen bewerken: heeft een collega dezelfde werkopdracht open, dan ziet u bovenaan "Ook open:" met de naam, en bij het vak waarin die collega typt een gekleurd randje met de naam. Wat de ander typt verschijnt binnen een paar seconden ook bij u (en andersom), zonder te herladen. Per vak telt wat het laatst getypt is, dus werk liefst niet allebei in hetzelfde vak tegelijk.',
      'Geen verbinding? Dan staat dat bovenaan en wordt opgeslagen zodra de verbinding terug is. De geschiedenis van de werkopdracht houdt het rustig: hooguit één keer "gewijzigd" per persoon per kwartier.',
    ],
  },
  {
    version: '1.49.1', date: '2026-11-11', title: 'Knoppen van de werkopdracht op de telefoon',
    items: [
      'Op de telefoon staan de knoppen bovenaan een werkopdracht nu netjes op een rij: eerst Opslaan over de hele breedte, daaronder Klaar voor facturatie en Gefactureerd, en daaronder Sjabloon, Achterkant en Afdrukken even breed naast elkaar. Het Sjabloon-menu klapt direct onder de knop open.',
    ],
  },
  {
    version: '1.49.0', date: '2026-11-11', title: 'AI-toegang per gebruiker',
    items: [
      'Claude-functies kosten geld per keer. Een beheerder bepaalt nu wie ze mag starten: bij Gebruikers staat een nieuwe kolom AI-functies met een vinkje per gebruiker (ook bij het aanmaken van een nieuwe gebruiker). Beheerders mogen het altijd.',
      'Zonder AI-toegang ziet u alle opgeslagen resultaten gewoon (aandachtspunten, APK-punten per model, AI-analyses), maar niet de knoppen om Claude opnieuw te laten werken, en geen foto-import. Op die plekken staat "vraag een beheerder".',
      'Let op: AI-toegang staat voor iedereen behalve beheerders standaard uit, ook voor bestaande gebruikers. Zet het bij Gebruikers aan voor wie het mag gebruiken.',
    ],
  },
  {
    version: '1.48.0', date: '2026-11-11', title: 'Werkopdrachten per dag',
    items: [
      'De lijst met werkopdrachten is nu verdeeld per dag: Vandaag, Gisteren, Eergisteren en daarna de weekdag met datum. Bij elk kopje staat hoeveel werkopdrachten er die dag zijn en hoeveel er nog open staan; Vandaag is extra gemarkeerd.',
      'Sorteert u op een kolom (bijv. Km-stand), dan verdwijnen de kopjes even; klikt u terug naar de gewone volgorde, dan zijn ze er weer. Bij "Klaar voor facturatie" (oudste eerst) staan geen kopjes.',
    ],
  },
  {
    version: '1.47.0', date: '2026-11-11', title: 'Sjablonen en een nieuwe achterkant',
    items: [
      'Sjablonen: voorgevulde werkopdrachten voor werk dat vaak terugkomt. Op elke werkopdracht staat bovenaan de knop Sjabloon: kies een sjabloon en de onderdelen, werkzaamheden, vloeistoffen en aantekeningen worden op de lege regels ingevuld (wat er al staat blijft staan). Met "Opslaan als sjabloon…" maakt u er zelf een van de huidige werkopdracht (zonder klant, auto, datums en km-standen).',
      'Er staat al een sjabloon klaar: Bandenwissel (WinG, ZomO, Omw met de vaste regels en de opmerking over het profiel). Alle sjablonen staan onder Meer → Sjablonen, waar u ze ook kunt hernoemen, verwijderen of meteen een nieuwe werkopdracht mee kunt beginnen.',
      'Nieuwe achterkant, zoals het nieuwe papieren formulier: Aantekeningen van de werkplaats/APK-advies met per regel garantie / noodzaak / geen noodzaak, kosten en uitvoeren / niet uitvoeren / nieuwe afspraak (het begrote totaal telt zichzelf op); Uren (van–tot rekent de uren en het bedrag voor); Banden (merk, type, maat en profiel per wiel); Keuringen-Voertuiggegevens; Leenauto.',
      'Oude werkopdrachten: de vroegere APK-/aandachtspunten en notities staan nu in de aantekeningen, en de bandenmaat en het merk staan in het blok Banden. Er gaat niets verloren.',
      'Foto-import van een papieren werkopdracht leest de nieuwe achterkant ook (en oude formulieren nog steeds).',
    ],
  },
  {
    version: '1.46.4', date: '2026-11-09', title: 'Notitieknop in bureaubladvensters op de juiste plek',
    items: [
      'In een venster op het bureaublad stond de knop voor plaknotities midden in de inhoud (hij schoof mee met de breedte van de zijbalk, die er in een venster niet is). Nu staat hij weer linksonder in het venster, ook bij een kleinere vensterinhoud.',
    ],
  },
  {
    version: '1.46.3', date: '2026-11-09', title: 'Grootte van de vensterinhoud werkt in de app',
    items: [
      'Bureaublad → Personaliseren → "Grootte van de vensterinhoud" deed in de ADONIS-app niets voor de ADONIS-vensters (alleen in een gewone browser). Nu worden de vensters echt kleiner of groter.',
    ],
  },
  {
    version: '1.46.2', date: '2026-11-09', title: 'Foutmelding bij sluiten van een websitevenster opgelost',
    items: [
      'ADONIS-app: bij het sluiten van een apart websitevenster (uit het Portaal) verscheen soms "A JavaScript error occurred in the main process – Object has been destroyed". Dat gebeurt niet meer.',
    ],
  },
  {
    version: '1.46.1', date: '2026-11-09', title: 'Zijbalk in elk thema',
    items: [
      'De zijbalk (Instellingen → Indeling → Zijbalk links) werkt nu bij elk thema, ook ADONIS, Aero, Windows 98, OLED, VCDS, Neon en Black Ice. Eerst deed de instelling bij die thema\'s niets.',
    ],
  },
  {
    version: '1.46.0', date: '2026-11-09', title: 'Zakelijke indeling met zijbalk en statusbalk',
    items: [
      'Nieuwe indeling (op een computer, bij Systeem/Licht/Donker): het menu staat als vaste zijbalk links, met pictogrammen en de groepen Werkplaats, Hulpmiddelen en Beheer. Bovenin de knop voor nieuw, onderin uw naam, het thema en de meldingen.',
      'Met het pijltje onderin de zijbalk maakt u hem smal (alleen pictogrammen); dat wordt onthouden.',
      'Statusbalk onderaan: wie er is ingelogd, of de live verbinding met de server werkt, de sneltoetsen, datum en tijd, en de versie.',
      'Sneltoetsen: Alt+1 t/m Alt+5 voor Klanten, Werkopdrachten, APK, Bandenhotel en Voorraad, F2 voor nieuw (werkopdracht, banden of onderdeel) en F3 om te zoeken.',
      'Compacter: iets kleinere letters en strakkere hoeken in deze indeling, zodat er meer op het scherm past.',
      'Liever de menubalk bovenaan? Kies dat bij Instellingen → Indeling. Op telefoon en tablet en bij de geheime thema\'s blijft de menubalk bovenaan.',
    ],
  },
  {
    version: '1.45.0', date: '2026-11-09', title: 'Professioneler en rustiger',
    items: [
      'Menubalk opgeruimd: Klanten, Werkopdrachten, APK, Bandenhotel en Voorraad staan vooraan; Portaal, Rekenhulp, Foto\'s, AI-analyse en Importeren onder "Meer"; Gebruikers, Prullenbak, Zoekwoorden en Systeem onder "Beheer". Instellingen, Hulp en Uitloggen zitten onder uw naam rechtsboven.',
      'Dubbele knoppen verwijderd: "Facturatie" in het menu (dat is het tabblad Klaar voor facturatie bij Werkopdrachten), de APK-knop bij Klanten, en Zoekwoorden/Prullenbak bij Werkopdrachten.',
      'Herinneringen (APK, bandenwissel) springen niet meer als melding op het scherm, maar staan onder de bel in de menubalk, met een stip zolang u ze vandaag nog niet hebt bekeken.',
      'Werkopdracht: gewone letters in plaats van handschrift (handschrift blijft te kiezen bij Instellingen), moderne woorden (Factuurnummer, APK-datum, Contact opnemen bij extra kosten), één hoofdknop (Opslaan).',
      'Overal dezelfde datumnotatie (dd-mm-jjjj) en kilometerstanden met punten (123.000). Tabellen zijn compacter, links niet meer onderstreept en getallen staan rechts.',
      'Geen pijltjes en symbolen meer in knoppen; terug-links hebben een klein pijltje-icoon. Overal "u" in plaats van "je". Rustigere woorden bij de AI-analyse.',
      'Klantpagina compacter: een kleinere voorbeeldfoto met een kort onderschrift (verbergen met het kruisje). De knop voor plaknotities is kleiner.',
      'Bandenhotel → Labels opschonen (beheerders): labels met vreemde tekens of alleen letters nakijken. Waar het nummer op een telefoon met de symbolenrij lijkt getypt, staat een voorstel klaar; u kiest zelf wat u overneemt.',
    ],
  },
  {
    version: '1.44.0', date: '2026-11-09', title: 'Prullenbak, Verkenner, Internet en een echter bureaublad',
    items: [
      'Prullenbak: een verwijderde werkopdracht, bandenset of voorraaditem staat eerst 30 dagen in de prullenbak (met foto\'s en geschiedenis) en is met één klik terug te zetten. Te vinden op het bureaublad, bij Werkopdrachten en bij Instellingen (beheerders).',
      'Verkenner: alle foto\'s in mappen (Werkopdrachten, Bandenhotel, Voorraad) met per werkopdracht, bandenset of onderdeel een eigen map. Klik op een foto om hem groot te zien, met pijltjes naar de volgende, een link naar waar hij vandaan komt en Downloaden.',
      'Internet: een gewone webbrowser op het bureaublad van de ADONIS-app. In de adresbalk van elk websitevenster kunt u nu typen: een adres of iets om op te zoeken.',
      'Websitevensters (Portaal) vullen nu altijd het hele venster; soms was alleen een strook bovenaan zichtbaar.',
      'Bureaublad zoals Windows: sleep een venster tegen de linker- of rechterrand voor een half scherm (met een voorbeeld), rechtermuisknop op een taakbalkknop of titelbalk voor Herstellen/Minimaliseren/Maximaliseren/Links/Rechts/Sluiten, en een knopje helemaal rechts in de taakbalk om het bureaublad te tonen.',
    ],
  },
  {
    version: '1.43.0', date: '2026-11-09', title: 'Foto\'s en extra bladen bij een werkopdracht',
    items: [
      'Foto\'s bij een werkopdracht: onderaan de werkopdracht "Foto maken" of "Foto\'s kiezen" (bijvoorbeeld schade, een onderdeel, het dashboard of de km-stand). Bij een nieuwe werkopdracht kan dat na het opslaan.',
      'Extra bladen: onder de achterkant "Blad toevoegen" met een vervolgblad voorkant (22 extra onderdelen en meer werkzaamheden), een vervolgblad achterkant (APK/afkeurpunten, aandachtspunten, notities) of een leeg blad met een titel. Onderdelen op een vervolgblad tellen mee in het totaal, de bladen worden mee afgedrukt en u kunt erin zoeken.',
      'Op de telefoon staat de rechterhelft van de werkopdracht (klant, auto, werkzaamheden) nu bovenaan, daarna de onderdelen.',
    ],
  },
  {
    version: '1.42.1', date: '2026-11-09', title: 'Suggesties op de telefoon',
    items: [
      'Op de telefoon viel de lijst met suggesties over het vak waarin u typte. Nu staat hij er altijd direct onder, of erboven als het toetsenbord in de weg zit, en hij schuift mee als het scherm verspringt.',
    ],
  },
  {
    version: '1.42.0', date: '2026-11-09', title: 'Rekenhulp en een slimmere werkopdracht',
    items: [
      'Nieuw: Rekenhulp in het menu. Band omrekenen (diameter, omtrek, wat de teller aangeeft en andere maten met dezelfde diameter), last- en snelheidsindex, leeftijd van een band uit de DOT-code, bar/psi/kPa, Nm/lbf·ft, kW/pk, verbruik (l/100 km, km/l, mpg), arbeidsloon, BTW, lengte, afstand, snelheid, inhoud, temperatuur en mengsmering.',
      'Werkopdracht: typ het kenteken van een bekende klant en naam, adres, telefoon, merk/type en APK-datum worden ingevuld (alleen lege vakken, geel = even nakijken). Bovenaan staat wat we al weten: vorige werkopdracht, laatste km-stand, servicebeurt, olie van vorige keer en banden in het bandenhotel.',
      'Tijdens het typen verschijnen suggesties: onderdelen uit eerdere werkopdrachten (met prijs) en uit de voorraad, werkzaamheden die vaker voorkomen, bandenmaat en -merk. Kies met de pijltjes en Enter.',
      'Knoppen "Olie van vorige keer invullen" en "Bandenmaten invullen". Een gekozen bandenmaat komt ook op het andere wiel van dezelfde as.',
      'Waarschuwingen: km-stand lager dan vorige keer, km uit lager dan km in, APK verlopen of bijna verlopen, banden ouder dan 6 jaar (DOT) en een servicebeurt die lang geleden is.',
      'RDW vult nu ook "Datum deel I" in (datum eerste toelating), en het uurtarief van de vorige werkopdracht staat al klaar.',
      'Rekenhulp kan bij Systeem → Onderdelen worden uitgezet.',
    ],
  },
  {
    version: '1.41.0', date: '2026-11-09', title: 'Onderdelen aan- of uitzetten',
    items: [
      'Bij Systeem → Onderdelen zet de beheerder Werkopdrachten, Bandenhotel, Voorraad, APK-lijst, Portaal en AI (Claude) los aan of uit. Zo kunt u ADONIS bijvoorbeeld alleen als bandenhotel of alleen voor de voorraad gebruiken.',
      'Een onderdeel dat uit staat verdwijnt voor iedereen uit het menu, het startscherm, het bureaublad, de klantpagina en de meldingen, en de pagina\'s ervan zijn niet meer te openen. Open schermen van collega\'s laden vanzelf opnieuw.',
      'De knop "+ Nieuw" past zich aan: zonder werkopdrachten wordt het "Banden inslaan" of "Nieuw onderdeel".',
      'Er wordt niets verwijderd: zet u een onderdeel weer aan, dan staat alles er nog. Klanten staan altijd aan.',
    ],
  },
  {
    version: '1.40.0', date: '2026-11-09', title: 'Opgepoetst: tientallen kleine verbeteringen',
    items: [
      'Toetsenbord en leesbaarheid: overal dezelfde zichtbare rand bij Tab (ook op links en uitklapkopjes), dezelfde pijltjes bij alle uitklapbare onderdelen, en "Uitloggen" in de menubalk ziet er net zo uit als de knoppen ernaast.',
      'Thema\'s: witte tekst op lichte accentkleuren (Neon, Black Ice) is nu donker en leesbaar, de gouden titels in ADONIS vervagen niet meer aan het eind, grijze tekst op het Aero- en Windows 98-bureaublad is beter te lezen, uitgeschakelde knoppen zien er uitgeschakeld uit, en dialoogvensters, menu\'s en plaknotitiemenu\'s volgen de stijl van het thema (hoekig in Windows 98/VCDS, zwevend in OLED, eigen vensterstijl in Neon en Black Ice).',
      'Meldingen: elke soort houdt zijn eigen kleurstreep in alle thema\'s, menu\'s en meldingen liggen altijd boven plaknotities, de dagelijkse herinnering komt één keer per dag, en de live-verbinding herstelt zich vanzelf na een onderbreking (ook als het tabblad lang verborgen was).',
      'Plaknotities: de knop staat linksonder in plaats van over de lijst, nieuwe notities liggen trapsgewijs onder de kentekenregel, en een notitie bij een verwijderde werkopdracht blijft op het scherm bewaard.',
      'Werkopdracht: de vraag "wijzigingen niet opgeslagen" verschijnt niet meer onterecht na een dialoogvenster, bedragen als 1.250 worden goed gelezen, verplichte velden die leeg bleven blijven rood omrand, en in Black Ice en Neon valt het nummer niet meer buiten het blad.',
      'Bureaublad: het rechtsklikmenu is compact in alle thema\'s, het startmenu past op kleinere schermen, pictogrammen staan vrij van de notitieknop, vensters passen bij openen altijd in het scherm, een gemaximaliseerd venster laat zich pas slepen na een duidelijke beweging, de menu\'s zijn met de pijltjestoetsen te bedienen, en een te grote eigen foto wordt vanzelf verkleind.',
      'Telefoon: de werkbalk van de werkopdracht in twee nette kolommen, de APK-tabbladen op één regel, geen zijwaarts scrollen meer op smalle schermen. Afdrukken van lijsten gebeurt zonder zoekbalk, filters en knoppen.',
      'Server: de update-bewaker draait nu ook bij Docker en npm start, een herstart voor een update wacht tot backups en lopende AI-taken klaar zijn, AI-analyses en aandachtspunten worden niet dubbel gestart als twee collega\'s tegelijk klikken, en het Portaal haalt geen adressen van de server zelf (localhost) op.',
      'Onder de motorkap: dubbele en ongebruikte stijlregels opgeruimd, kleuren, hoeken en maten als herbruikbare variabelen, en tientallen kleine verbeteringen in de code (foutafhandeling bij AI-taken, geen dubbele verzoeken, timers die netjes opruimen).',
    ],
  },
  {
    version: '1.39.0', date: '2026-11-08', title: 'Websites uit het Portaal binnen ADONIS',
    items: [
      'In de ADONIS-app openen websites uit het Portaal (en "Opzoeken met …" bij een kenteken) nu binnen ADONIS: in een eigen venster met terug, vooruit, opnieuw laden, het adres en "Openen in browser". In de bureaubladmodus als venster op het bureaublad. Shift+klik opent toch de gewone browser.',
      'Inloggen bij leveranciers blijft bewaard. De websites krijgen geen toegang tot de app (camera e.d. staat uit). In een gewone browser opent een website zoals vroeger in een nieuw tabblad.',
      'Bureaublad: bij Personaliseren kunt u nu de grootte van de vensterinhoud kiezen (60–120%), zodat er meer in een venster past.',
      'Bureaublad: meldingen staan nu boven de taakbalk in plaats van erachter.',
    ],
  },
  {
    version: '1.38.2', date: '2026-11-08', title: 'De app onthoudt volledig scherm',
    items: [
      'De ADONIS-app onthoudt nu of hij op volledig scherm (F11) stond, net als de grootte, plek en gemaximaliseerd. Bij de volgende start staat hij weer zo.',
    ],
  },
  {
    version: '1.38.1', date: '2026-11-08', title: 'Bureaublad: verslepen, personaliseren en de Ctrl-toets',
    items: [
      'Vensters hebben nu een gewone vensterkleur als achtergrond in plaats van nog eens de achtergrond van het bureaublad.',
      'Pictogrammen op het bureaublad kunt u verslepen (ze klikken vast op een raster en blijven waar u ze zet). Met de rechtermuisknop op het bureaublad: sorteren op naam of in de standaardvolgorde, vensters schikken, kleine/normale/grote pictogrammen en Personaliseren.',
      'Personaliseren: kies een achtergrond (van het thema, een kleur, een kleurverloop of een eigen foto, vullend/passend/naast elkaar/in het midden) en de grootte van de pictogrammen. Alleen voor u, op deze computer.',
      'Plaknotities liggen nu op het bureaublad zelf: vensters gaan eroverheen.',
      'Linker Ctrl los indrukken en loslaten opent het startmenu, ook terwijl u in een venster werkt (Ctrl+C, Ctrl+klik enz. werken gewoon).',
      'Escape op het bureaublad stuurt u niet meer weg van het bureaublad.',
    ],
  },
  {
    version: '1.38.0', date: '2026-11-08', title: 'Bureaubladmodus: pagina\'s als vensters',
    items: [
      'Nieuw bij Instellingen: Bureaubladmodus. ADONIS opent dan als een bureaublad met pictogrammen; elke pagina opent in een venster dat u kunt verslepen, groter/kleiner maken, minimaliseren en maximaliseren (dubbelklik op de titelbalk, of sleep naar de bovenrand). Zo staan bijv. een werkopdracht, de klant en de APK-lijst naast elkaar.',
      'Onderaan een taakbalk met een startmenu (alle onderdelen, Instellingen, "Vensters schikken", Uitloggen), een knop per open venster en een klok. Ctrl+klik of de middelste muisknop op een link of rij opent een nieuw venster.',
      'De vensters en hun plek worden onthouden. De vensters nemen de stijl van het thema over (grijs 3D in Windows 98/VCDS, glas in Aero, goud in ADONIS). Op een telefoon of tablet blijft alles gewoon.',
    ],
  },
  {
    version: '1.37.0', date: '2026-11-08', title: 'Geheim thema Windows 98',
    items: [
      'Nieuw geheim thema: Windows 98. Het groenblauwe bureaublad, grijze 3D-vensters en knoppen, titelbalken van donker- naar lichtblauw en onderaan een taakbalk met een startknop en een klok. Met een eigen opstartvenster "ADONIS 98".',
    ],
  },
  {
    version: '1.36.1', date: '2026-11-08', title: 'Beter leesbaar, en de server crasht niet meer na een update',
    items: [
      'Knoppen en labels die in sommige thema\'s slecht leesbaar waren, zijn opgelost: o.a. "Nieuwe werkopdracht" op het startscherm in Neon en Black Ice (nu donkere tekst op de lichte kleur), rode tellers in Donker/OLED, de voettekst en tellers in Aero, ADONIS, Licht en OLED, en de APK-datums in Neon/Black Ice. Alles is per thema nagemeten.',
      'Server: na een live update kon de oude versie een kwartier later vastlopen (automatische backup op een gesloten database), waarna Pterodactyl de server herstartte. Opgelost: een kleine bewaker start ADONIS, opent zelf nooit de database en start na een update gewoon de nieuwe versie.',
      'Server: het kijken naar updates gebruikt niet meer de GitHub-API (max. 60 vragen per uur, gedeeld met andere servers op hetzelfde adres), maar de gewone releasepagina. "GitHub-limiet bereikt" hoort daarmee bij het verleden.',
    ],
  },
  {
    version: '1.36.0', date: '2026-11-08', title: 'Geheim thema Aero, en de app werkt zichzelf bij terwijl hij draait',
    items: [
      'Nieuw geheim thema: Aero. Doorschijnend, wazig glas in de menubalk en rond de vensters, een blauwe hemel met lichtlinten, glanzende knoppen die blauw oplichten en selecties zoals in de Verkenner, in de stijl van Windows 7. Met een eigen "Welkom" bij het opstarten.',
      'De ADONIS-app kijkt nu elke 30 seconden of de server een nieuwere versie heeft (en meteen nadat de server is bijgewerkt), in plaats van alleen bij het starten. De nieuwe app wordt op de achtergrond gedownload; daarna verschijnt rechtsonder "Nu opnieuw starten".',
    ],
  },
  {
    version: '1.35.0', date: '2026-11-08', title: 'Meer en langere meldingen',
    items: [
      'Meldingen rechtsonder blijven nu 15 seconden staan (een streepje laat zien hoe lang nog), en blijven staan zolang de muis erop staat. Met het kruisje sluit u ze, met een klik gaat u ernaartoe.',
      'Nieuwe meldingen als een collega iets doet: werkopdracht gefactureerd of verwijderd, banden ingeslagen/gewisseld/uitgegeven, voorraad toegevoegd/gewijzigd/op, klantgegevens of kenteken gewijzigd, klant gebeld voor de APK en nieuwe gedeelde plaknotities.',
      'Herinneringen: één keer per dag hoeveel klanten gebeld moeten worden voor de APK (binnen 2 weken of net verlopen) en voor de bandenwissel. Die blijven op elke pagina staan tot u ze sluit.',
      'Bij Instellingen → Meldingen zet u elke soort aan of uit, en kunt u een voorbeeldmelding bekijken.',
    ],
  },
  {
    version: '1.34.0', date: '2026-11-08', title: 'Lijsten sorteren op kolom',
    items: [
      'Klik op een kolomkop (Nr., Status, Datum, Kenteken, Naam, Km-stand…) om de lijst daarop te sorteren, zoals in Taakbeheer. Nog een keer klikken draait de volgorde om; een derde keer zet de gewone volgorde terug.',
      'Werkt bij Werkopdrachten, Klanten, APK-lijst, Bandenhotel, Wissellijst en Voorraad. Datums en getallen sorteren goed, lege vakken komen onderaan, en de keuze blijft staan als de lijst live wordt bijgewerkt.',
    ],
  },
  {
    version: '1.33.2', date: '2026-11-08', title: 'Knoppen overal op dezelfde plek',
    items: [
      'Op elke pagina staat de titel linksboven, de knoppen rechtsboven (de blauwe hoofdknop helemaal rechts) en de zoekbalk op een eigen regel eronder. Zo zitten knoppen niet meer op de ene pagina naast de zoekbalk en op de andere onder de uitleg.',
      'Klanten en Werkopdrachten zijn even breed als APK-lijst, Bandenhotel, Voorraad en Portaal, zodat de knoppen rechts precies op dezelfde plek staan.',
      'Op de telefoon: titel, dan de zoekbalk, dan de knoppen.',
    ],
  },
  {
    version: '1.33.1', date: '2026-11-08', title: 'Alleen Systeem, Licht en Donker standaard zichtbaar',
    items: [
      'In de themalijst staan standaard alleen Systeem, Licht en Donker. ADONIS, OLED, VCDS, Neon en Black Ice verschijnen als u bij Instellingen "Geheime thema\'s" aanzet.',
      'Wie al een van die thema\'s gebruikte, houdt het gewoon (de geheime thema\'s staan dan voor u aan).',
    ],
  },
  {
    version: '1.33.0', date: '2026-11-08', title: 'Server werkt zichzelf live bij',
    items: [
      'De server (bijv. op Pterodactyl) kijkt nu elke 15 seconden of er een nieuwe versie is, ook terwijl hij draait. Instelbaar met update-check-seconds (Pterodactyl: "Controleren op updates"); 0 = alleen bij het starten.',
      'Een nieuwe versie wordt eerst gedownload en gecontroleerd terwijl ADONIS gewoon doorwerkt. Pas daarna herstart hij, en is hij ongeveer een halve seconde onbereikbaar.',
      'Loopt er net een backup of een Claude-taak voor alle klanten, dan wacht de herstart daarop. Open schermen krijgen een melding en laden daarna vanzelf opnieuw, behalve als iemand nog iets aan het invullen is.',
      'Herstarten na een update of het terugzetten van een backup stapelt geen processen meer op; Stop in het paneel stopt alles netjes.',
    ],
  },
  {
    version: '1.32.1', date: '2026-11-08', title: 'Kostenschatting bij grote lijsten',
    items: [
      'De kostenschatting voor Claude gaf een foutmelding ("maximumFractionDigits") als het bedrag € 10 of meer was, bijvoorbeeld bij APK-aandachtspunten voor alle APK-datums. Opgelost: grote bedragen staan nu in hele euro\'s.',
    ],
  },
  {
    version: '1.32.0', date: '2026-11-08', title: 'Het thema ADONIS',
    items: [
      'Nieuw thema: ADONIS, het thema der thema\'s. Griekse schoonheid: wit marmer met gouden aders, bladgoud, Egeïsch blauw, een Griekse sleutelrand onder de menubalk en klassieke letters.',
      'Zonnestralen vallen langzaam draaiend over het marmer en gouden stofjes zweven in het licht. Bij het opstarten komt de zon op, groeit een lauwerkrans rond het logo en worden de letters verguld.',
      'Het inlogscherm staat voor een Griekse tempel. Kies het thema via het themaknopje rechtsboven (het bovenste in de lijst) of bij Instellingen.',
      'Met Effecten: Rustig staan alle bewegingen stil; afdrukken blijft gewoon zwart op wit.',
    ],
  },
  {
    version: '1.31.0', date: '2026-11-08', title: 'Plaknotities',
    items: [
      'Nieuw: plaknotities, zoals gele memoblaadjes. Klik op het gele knopje links op het scherm.',
      'Bij het maken kiest u de kleur (standaard geel), of alleen u hem ziet of iedereen op deze ADONIS, en waar hij komt: op het scherm (op elke pagina) of op de werkopdracht die open staat.',
      'Notities op een werkopdracht ziet u alleen bij die werkopdracht; in de lijsten staat dan een geel briefje-teken bij het nummer.',
      'Verslepen aan de bovenrand, inklappen met –, en via ⋯ de kleur wijzigen, delen, verplaatsen of weggooien. Met het oog-knopje verbergt of toont u alle notities. Gedeelde notities worden direct bijgewerkt bij collega\'s.',
    ],
  },
  {
    version: '1.30.0', date: '2026-11-08', title: 'AI-analyse: een röntgenfoto van een auto',
    items: [
      'Nieuw op het startscherm: AI-analyse. Kies een kenteken of klant (of beschrijf de auto) en Claude zoekt alles over die auto op: motor, aandrijving, rijgedrag en comfort, verbruik, originele banden, onderhoud, bekende problemen en APK-punten, met bronnen.',
      'Daarna verschijnt een röntgenbeeld van de auto met de juiste indeling (motor voor, midden of achter; voor-, achter- of vierwielaandrijving) en wijzers naar banden, remmen, onderstel, interieur, verlichting, motor en meer. Klik op een wijzer voor de details.',
      'Bij elke klant staat een knop "AI-analyse van deze auto".',
      'Claude-knoppen hebben een eigen AI-icoon in plaats van de sterretjes.',
    ],
  },
  {
    version: '1.29.2', date: '2026-11-08', title: 'Nieuwe gebruikers beginnen eenvoudig',
    items: [
      'Nieuwe gebruikers krijgen standaard de eenvoudige weergave (startscherm met grote knoppen). Bij Gebruikers kunt u het vinkje "Eenvoudige weergave" uitzetten bij het aanmaken; later wijzigen kan ook.',
    ],
  },
  {
    version: '1.29.1', date: '2026-11-08', title: 'Escape naar Start, Terug naar waar u vandaan kwam',
    items: [
      'De Escape-toets brengt u altijd naar het startscherm. Een open venster of menu sluit eerst, en in een invoerveld verlaat de eerste Escape alleen het veld.',
      'De terug-links ("← …") gaan nu naar de pagina waar u echt vandaan kwam (bijv. van een klant terug naar de APK-lijst), ook na opslaan.',
      'De ADONIS-app heeft een terugknop links in de menubalk; Alt + ← en de terugknop van de muis werken ook (Alt + → is vooruit).',
    ],
  },
  {
    version: '1.29.0', date: '2026-11-08', title: 'Nieuw startscherm',
    items: [
      'Het startscherm is opnieuw ontworpen: een rustige kop met de datum, één grote zoekbalk en "Nieuwe werkopdracht" als duidelijke hoofdknop.',
      'Onder "Vandaag" staat met grote getallen wat er te doen is: klanten bellen voor de bandenwissel en de APK, en wat klaar is om te factureren.',
      'Onder "Snel naar" heeft elk onderdeel een eigen kleur en past alles op één regel. Op de telefoon staan de getallen naast elkaar.',
      'Opgelost: de kostenschatting voor "APK-aandachtspunten opzoeken" op de APK-lijst gaf soms "Unexpected token <".',
    ],
  },
  {
    version: '1.28.1', date: '2026-11-08', title: 'APK-aandachtspunten vanaf de APK-lijst',
    items: [
      'Op de APK-lijst staat een knop om de APK-aandachtspunten op te zoeken voor alle automodellen in de getoonde lijst (beheerders). Modellen die al zijn opgezocht worden overgeslagen; u ziet vooraf wat het kost en daarna de voortgang.',
      'In de APK-lijst staat bij een klant hoeveel APK-punten er voor dat model bekend zijn, met een link naar de klant.',
    ],
  },
  {
    version: '1.28.0', date: '2026-11-08', title: 'APK-aandachtspunten per automodel en inklapbare vakken',
    items: [
      'Nieuw op de klantpagina: APK-aandachtspunten voor het model van de auto. Claude zoekt op internet de bekende zwakke plekken op (bijv. waar het model roest, gordels, ophanging), met bronnen.',
      'Eén keer opzoeken per model en bouwjaar: alle klanten met dezelfde auto zien het resultaat, zonder extra kosten.',
      'Aandachtspunten zijn nu inklapbare vakken: één regel met het aantal en een voorproefje; klik om te openen. Elk punt klapt ook apart open. ADONIS onthoudt welke vakken u open heeft.',
      'De werkopdracht toont dezelfde vakken (ingeklapt) voor die auto.',
    ],
  },
  {
    version: '1.27.1', date: '2026-11-08', title: 'Wat is er nieuw',
    items: [
      'Bij Instellingen staat nu een overzicht van alle versies en wat er per versie is veranderd. Klik op het versienummer onderaan een pagina om er direct naartoe te gaan.',
    ],
  },
  {
    version: '1.27.0', date: '2026-11-08', title: 'Aandachtspunten van Claude, slimmer zoeken en zoeken op kenteken',
    items: [
      'Aandachtspunten: Claude leest alle werkopdrachten van een auto en zet alleen wat belangrijk is voor een volgend bezoek op de klantpagina en bovenaan de werkopdrachten van die auto (bijv. gebruikte accu geplaatst, codering aangepast, advies niet uitgevoerd). Afvinken met "Afgehandeld".',
      'Beheerders kunnen alle klanten in één keer laten analyseren, met voortgang en een stopknop.',
      'Voor elke Claude-taak kiest u eerst hoeveel moeite Claude mag doen (Snel, Normaal of Grondig) en ziet u vooraf wat het ongeveer kost.',
      'Zoekwoorden: zoeken op "light" of "lampen" vindt ook "dagrijverlichting". Eigen woorden toevoegen kan bij Werkopdrachten → Zoekwoorden.',
      'Websites in het Portaal kunnen zoeken met het kenteken: op de klantpagina en de werkopdracht staat "Opzoeken met …" met het kenteken al ingevuld.',
      'Namen, adressen, telefoonnummers, alarmcodes en prijzen gaan nooit naar Claude.',
    ],
  },
  {
    version: '1.26.1', date: '2026-11-08', title: 'Bijwerken van de app op Windows, zoeken tijdens typen',
    items: [
      'De ADONIS-app werkt zichzelf nu ook bij op Windows: de nieuwe versie wordt na het afsluiten op zijn plek gezet ("resource busy or locked" is opgelost).',
      'Startscherm: klanten verschijnen al terwijl u typt.',
      'Klantpagina: het zoeken in werkopdrachten werkt nu ook tijdens het typen.',
    ],
  },
  {
    version: '1.26.0', date: '2026-11-08', title: 'Portaal: al uw websites op één plek',
    items: [
      'Nieuwe pagina Portaal: mappen met websites (leveranciers, RDW, bank…) voor de hele garage. Pictogram en naam worden automatisch opgehaald.',
      'Snelkoppelingen van het bureaublad of bladwijzers uit de browser in één keer importeren.',
      'Tegels verslepen, mappen hernoemen en een zoekvak (Enter opent de eerste website).',
    ],
  },
  {
    version: '1.25.1', date: '2026-11-08', title: 'Voortgang bij het bijwerken van de app',
    items: [
      'De app toont rechtsonder de voortgang van een update en vraagt daarna "Nu opnieuw starten" of "Later".',
      'Afsluiten of opnieuw starten met niet-opgeslagen werk vraagt eerst om bevestiging.',
    ],
  },
  {
    version: '1.25.0', date: '2026-11-08', title: 'Wisselen met keuzevenster',
    items: [
      'Wisselen opent een venster: kies welke banden erop gaan, welke eraf komen en waar die gaan liggen.',
    ],
  },
  {
    version: '1.24.6', date: '2026-11-08', title: 'Afdrukvoorbeeld in de app',
    items: [
      'Afdrukken in de ADONIS-app toont eerst een voorbeeld (werkopdracht A4 liggend, met de grijze vakken) met knoppen voor afdrukken en opslaan als PDF.',
      'Geen schuifbalk meer op een afgedrukte werkopdracht.',
    ],
  },
  { version: '1.24.5', date: '2026-11-08', title: 'Animaties in de eenvoudige weergave', items: ['De eenvoudige weergave heeft weer gewoon animaties (volgens de instelling Effecten).'] },
  {
    version: '1.24.4', date: '2026-11-08', title: 'De app werkt zichzelf bij',
    items: ['De ADONIS-app downloadt zelf de versie die op de server draait.'],
  },
  {
    version: '1.24.3', date: '2026-11-08', title: 'Startpagina bij het openen',
    items: ['De gekozen startpagina opent nu ook bij het starten van de app of de browser.', 'Bij Instellingen staat een melding als er een nieuwere ADONIS-app is.'],
  },
  { version: '1.24.2', date: '2026-11-08', title: 'Opstartanimatie na inloggen', items: ['De opstartanimatie speelt nu ook na het inloggen.'] },
  {
    version: '1.24.1', date: '2026-11-08', title: 'Serveradres op het inlogscherm',
    items: ['Het inlogscherm toont met welke server u verbonden bent (vervaagd tot u erop wijst); in de app met de knop "Wijzigen".', 'Instellingen → Effecten vertelt waarom er geen animaties zijn, met een knop om de opstartanimatie te bekijken.'],
  },
  {
    version: '1.24.0', date: '2026-11-08', title: 'Sneller werken',
    items: [
      'Lijsten worden al bijgewerkt terwijl u typt.',
      'Een volledig kenteken + Enter opent meteen die klant.',
      'De menubalk past op een laptop op één rij; lange lijsten tonen eerst 100 regels met "Meer tonen".',
      'De toets / springt naar het zoekvak.',
    ],
  },
  { version: '1.23.1', date: '2026-11-08', title: 'APK-lijst opgeschoond', items: ["APK's die al meer dan een week verlopen zijn, staan niet meer bij \"Komende 2 maanden\" (wel bij \"Al verlopen\")."] },
  { version: '1.23.0', date: '2026-11-08', title: 'Thema VCDS', items: ['Nieuw thema in de stijl van een klassiek diagnoseprogramma: grijze vensters, 3D-knoppen en een blauwe titelbalk.'] },
  {
    version: '1.22.0', date: '2026-11-08', title: 'Automatische backups en APK-lijst',
    items: [
      'Elke dag automatisch een backup, naar zelf gekozen mappen (USB, netwerkschijf, OneDrive/Google Drive/Dropbox) of als download. Terugzetten kan ook.',
      'APK-lijst: wie moet binnenkort naar de APK, met "Gebeld" en een knop voor een nieuwe werkopdracht.',
    ],
  },
  { version: '1.21.0', date: '2026-11-07', title: "Voorbeeldfoto's van onderdelen", items: ["De voorraad toont voorbeeldfoto's van de soort onderdeel, en een knop om afbeeldingen van dat onderdeel te zoeken."] },
  { version: '1.20.1', date: '2026-11-07', title: 'Nauwkeuriger autofoto', items: ['De foto van het automodel klopt vaker; een verkeerde foto kunt u verbergen.', 'De telefoonweergave staat niet meer aan op de computer.'] },
  {
    version: '1.20.0', date: '2026-11-07', title: 'Eenvoudige weergave en hulp',
    items: [
      'Eenvoudige weergave met een startscherm met grote knoppen.',
      'Hulppagina met uitleg in stappen.',
      'Een werkopdracht wordt tijdens het typen bewaard en kan na een ongeluk worden teruggezet; ingelogd blijven op een apparaat.',
      'Een foto van het automodel op de klantpagina.',
    ],
  },
  { version: '1.19.1', date: '2026-11-07', title: 'Beter op de telefoon', items: ['Lijsten worden op de telefoon kaarten, zonder opzij te schuiven; een compactere menubalk.'] },
  { version: '1.19.0', date: '2026-11-07', title: 'Banden op de auto en wissellijst', items: ['Bijhouden welke banden op de auto staan.', 'Wissellijst: wie moet komen wisselen.', 'Weergave op de telefoon instelbaar.'] },
  { version: '1.18.0', date: '2026-11-07', title: 'Thema OLED en opstartanimaties', items: ['Nieuw thema OLED (puur zwart, alles zweeft).', 'Elk thema heeft een opstartanimatie.', 'Neon en Black Ice alleen met de voorkeur "Geheime thema\'s".'] },
  { version: '1.17.0', date: '2026-11-07', title: 'Klantgegevens wijzigen', items: ['Klantgegevens wijzigen op de klantpagina.', 'Tabellen lopen niet meer uit beeld.'] },
  { version: '1.16.0', date: '2026-11-07', title: 'Thema Black Ice', items: ['Nieuw thema Black Ice (ICE·XVIII).'] },
  { version: '1.15.0', date: '2026-11-07', title: "Foto's en kentekenplaten", items: ["Foto's bij banden en voorraad; foto's koppelen uit een Excel-import.", 'Duitse kentekens en echte kentekenplaten.'] },
  { version: '1.14.0', date: '2026-11-07', title: 'Bandenhotel, voorraad en Excel-import', items: ['Bandenhotel en voorraad.', 'Excel-lijsten importeren, met Claude als meekijker.'] },
  { version: '1.13.0', date: '2026-11-07', title: 'Themamenu', items: ['De themaknop opent een keuzemenu.'] },
  { version: '1.12.0', date: '2026-11-07', title: 'ADONIS-app voor Windows', items: ['Een eigen venster voor ADONIS, met eigen icoon in de taakbalk.'] },
  { version: '1.11.0', date: '2026-11-07', title: 'Thema Neon vernieuwd', items: ['Thema Neon in de stijl van het 2049-thema van DiscordLinked.'] },
  { version: '1.10.0', date: '2026-11-07', title: 'Vloeiende paginawissels', items: ['Vloeiende overgangen tussen pagina\'s.', 'Een werkopdracht direct als gefactureerd afronden.'] },
  { version: '1.9.1', date: '2026-11-07', title: 'Thema Neon verbeterd', items: ['Warmere stijl en vloeiender bij het aanwijzen.'] },
  { version: '1.9.0', date: '2026-11-07', title: 'Thema Neon', items: ['Nieuw futuristisch thema met animaties.'] },
  { version: '1.8.1', date: '2026-11-07', title: 'Kleine verbeteringen', items: ['Opmaak direct goed na een update; geen wachtwoord-invullen in zoekvelden.'] },
  { version: '1.8.0', date: '2026-11-07', title: 'RDW-gegevens', items: ['APK-datum, merk/type en meer van de RDW op de klantpagina en bij een nieuwe werkopdracht.'] },
  { version: '1.7.0', date: '2026-11-07', title: 'Rollen en facturatie', items: ['Rollen Monteur, Facturatie en Beheerder; werkopdrachten gaan van "klaar" naar facturatie.'] },
  { version: '1.6.1', date: '2026-11-07', title: 'Live bijwerken verbeterd', items: ['Eén verbinding per browser in plaats van per tabblad.'] },
  { version: '1.6.0', date: '2026-11-07', title: 'Online bereikbaar', items: ['ADONIS-beheerder en online bereikbaar via Cloudflare in één klik.'] },
  { version: '1.5.0', date: '2026-11-07', title: 'Live bijwerken', items: ['Wijzigingen van collega\'s verschijnen meteen op alle apparaten.'] },
  { version: '1.4.0', date: '2026-11-07', title: 'Versie onderaan', items: ['Onderaan elke pagina de versie van ADONIS en of er een update is.'] },
  { version: '1.3.3', date: '2026-11-07', title: 'Foto-import: datum', items: ['"Datum gereed" wordt gebruikt als de invoerdatum leeg of onduidelijk is.'] },
  { version: '1.3.2', date: '2026-11-07', title: 'Foto-import: datum', items: ['De datum van de papieren werkopdracht wordt overgenomen.'] },
  { version: '1.3.1', date: '2026-11-07', title: 'Foto-import betrouwbaarder', items: ['Uitlezen lukt vaker.'] },
  { version: '1.3.0', date: '2026-11-07', title: "Thema's en instellingen", items: ["Thema's Systeem, Licht en Donker; persoonlijke instellingen."] },
  { version: '1.2.0', date: '2026-11-07', title: 'Foto-import: daglimiet', items: ['Daglimiet en verbruiksoverzicht voor de foto-import.'] },
  { version: '1.1.0', date: '2026-11-07', title: 'Automatisch bijwerken', items: ['ADONIS werkt zichzelf bij vanaf nieuwe releases.'] },
  { version: '1.0.1', date: '2026-11-07', title: 'Installatie', items: ['Het programma wordt bij het starten alsnog gedownload als het ontbreekt (Pterodactyl).'] },
  {
    version: '1.0.0', date: '2026-11-07', title: 'Eerste versie',
    items: ['Inloggen, klanten per kenteken en een digitaal werkopdrachtformulier.', 'Eén programma voor Windows en Linux.', 'Foto-import: een papieren werkopdracht fotograferen en laten uitlezen.'],
  },
];
