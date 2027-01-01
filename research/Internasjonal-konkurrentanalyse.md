# Internasjonal konkurrentanalyse

Gjennomgått 26. desember 2026. Analysen dekker fem tjenester som hjelper med deler av samme kjøpsbeslutning som Bilkjøpsguide. Appene er vurdert ut fra leverandørenes beskrivelser og publiserte iPhone-skjermbilder. Skjermbildene ligger i denne dokumentasjonsmappen.

| Tjeneste | Funksjon og grep | Tilpasset Bilkjøpsguide |
| --- | --- | --- |
| Edmunds, USA | Sammenligning av konkrete utstyrsnivåer og bryter for å skjule like rader. *True Cost to Own* fordeler fem års kostnader på blant annet verditap, finansiering og drift. Appen samler lagrede søk, favoritter, kalkulator og sammenligning. | «Viktige forskjeller» løfter fram målbare forskjeller over tabellen. Eierkostnad viser avstanden til det laveste månedsanslaget og hvilken kostnadspost som bidrar mest. Regnestykket bruker kjøperens eiertid og kjørelengde. |
| Carwow, Storbritannia | Samler tilbud, viser kontantpris og finansiering, og knytter dem til bilen som kjøperen konfigurerer. Appen kombinerer anmeldelser, prissammenligning, konfigurering og verdivurdering. | Kampanjekort setter oppført kontantpris, pris med kampanjelån og minstekrav til egenkapital ved siden av hverandre. Frist og kildelenke står på samme kort. En manglende finansieringspris vises som «Må bekreftes». |
| Carsized | Bilder i samme målestokk gjør forskjellen synlig fra siden, foran eller bak. Tallene angir hvor mye bilene faktisk skiller seg. | «Sammenlign størrelse» viser enkle omriss med felles målestokk, lengde og bredde med utfelte speil. Tegningene følger produsentmål. Første datasett omfatter 11 varianter av Renault 5, Škoda Elroq og Volvo EX30. |
| A Better Routeplanner, ABRP | Rutesammenligningen viser total reisetid, ladetid og antall stopp på samme rute. Vær, høyde og ladeegenskaper inngår i beregningen. Appen følger opp den planlagte ruten mens man kjører. | Sammenligningen lenker til ABRP når minst to elbiler er valgt. Brukeren velger bilene og ruten hos ABRP. Den lokale tabellen viser registrert ladetid fra 10 til 80 prosent. |
| EV Database | Viser hvordan estimert rekkevidde endrer seg med temperatur og kjøremønster. Viser tid fra 10 til 80 prosent og makseffekt som separate tall. Modellår er tydelig angitt. | Hurtigladetid vises blant hovedtallene i bilsammenligningen. WLTP har egen merking. Vinterdata kan legges til per variant når testforhold og kilde er dokumentert. |

## Skjermbilder og kilder

| Tjeneste | Skjermbilder | Kilder |
| --- | --- | --- |
| Edmunds | [Eierkostnad på nett](skjermbilder/edmunds-eierkostnad.jpg) · [iPhone](skjermbilder/edmunds-iphone.jpg) | [Sammenligning](https://www.edmunds.com/car-comparisons/) · [Metode og eksempel](https://www.edmunds.com/car-buying/true-cost-to-own-tco.html) · [App Store](https://apps.apple.com/us/app/edmunds-shop-cars-for-sale/id393630966) |
| Carwow | [Nybiltilbud](skjermbilder/carwow-tilbud.jpg) · [iPhone](skjermbilder/carwow-iphone.jpg) | [Nybiltilbud](https://www.carwow.co.uk/new-car-deals) · [App Store](https://apps.apple.com/gb/app/carwow-buy-sell-wow/id1465884851) |
| Carsized | [Størrelse i samme målestokk](skjermbilder/carsized-storrelse.jpg) | [Visuell sammenligning](https://www.carsized.com/en/cars/compare/) |
| ABRP | [Rutetid og ladestopp](skjermbilder/abrp-rutesammenligning.jpg) · [iPhone](skjermbilder/abrp-iphone.jpg) | [Ruteeksempel](https://web.abetterrouteplanner.com/resources/article/2026-04-02_ev-comparison-guide) · [App Store](https://apps.apple.com/gb/app/a-better-routeplanner-abrp/id1490860521) |
| EV Database | [Rekkevidde etter kjøreforhold](skjermbilder/ev-database-rekkevidde.jpg) | [Eksempel med Renault 5](https://ev-database.org/car/3709/Renault-5-E-Tech-40kWh-120hp) |

Edmunds svarte med HTTP 403 da sammenligningsverktøyet ble åpnet i nettleseren. Funksjonen er dokumentert på Edmunds’ sammenligningsside og i appbeskrivelsen. Skjermbildet viser leverandørens åpne gjennomgang av eierkostnad.

## Datagrunnlag i første versjon

- Prisforskjellen oppsummeres når alle de valgte variantene har kildekontrollert pris. For alle måltall krever oppsummeringen sammenlignbare tall for hele utvalget. Ved tre biler viser den avstanden fra bilen med best verdi på feltet til den neste.
- Eierkostnad rangeres når alle valgte biler har et beregnet anslag og eventuelle kampanjegebyrer er kjent. Bidraget fra hver kostnadspost beregnes over den valgte eiertiden.
- Visningen av utvendige mål bruker produsentenes oppgitte lengde og bredde med utfelte speil. [Renault](https://www.renault.co.uk/electric-vehicles/r5-e-tech-electric/specifications.html) · [Škoda](https://www.skoda-auto.no/_doc/39a88013-c82c-4839-ab8d-25c0c15dd701#page=53) · [Volvo](https://www.volvocars.com/no/cars/ex30-electric/specifications/)

[Sammenligning av Renault 5 og Škoda Elroq](skjermbilder/bilkjopsguide-sammenligning.jpg) · [Eierkostnad på mobil](skjermbilder/bilkjopsguide-eierkostnad-mobil.jpg)

Neste datainnsamling kan starte med vintertester og karosserimål for de mest sammenlignede variantene. Et vintertall trenger variant, temperatur, testmetode, dato og kilde. Et fremtidig prisvarsel krever historikk som skiller grunnpris, aktiv kampanje og pris med finansiering.

## Fordypning i den praktiske kjøpsreisen

| Oppgave | Hva tjenesten gjør | Beslutning for Bilkjøpsguide |
| --- | --- | --- |
| Fortsette søket senere | [Autotrader](https://help.autotrader.co.uk/hc/en-gb/articles/9812082463005-How-do-I-save-searches-on-Autotrader) skiller lagrede søk fra [lagrede biler](https://help.autotrader.co.uk/hc/en-gb/articles/9812382517405-How-do-I-save-adverts-I-like-on-Autotrader). Filterkombinasjoner kan åpnes igjen, og kontobrukere kan velge varsel. | Integrert. «Lagre søket» beholder filtre, sortering og visning på enheten. Treffene regnes ut på nytt med katalogen som er tilgjengelig når søket åpnes. Dette gir verdi også for søk som foreløpig har null treff. |
| Velge hvilke biler det er verdt å prøve | [Carwow](https://www.carwow.co.uk/car-comparison) setter forklaringene før detaljene. [Bagasjetesten deres](https://www.carwow.co.uk/editorial/best-cars/by-features/carwow-boot-space-leaderboard) viser hvorfor likt volum kan gi ulik praktisk plass. [Carsized](https://www.carsized.com/en/cars/compare/) gir ytre mål en visuell referanse. | Nøkkelforskjeller og produsentmål finnes allerede. Integrert i favorittene er en egen sjekk av praktisk plass og parkering. Hver vurdering tilhører varianten brukeren faktisk lagret og prøvde. |
| Huske hva som fungerte | [Edmunds](https://www.edmunds.com/car-buying/how-to-test-drive-a-car.html) anbefaler å prøve aktuelle biler tett i tid og sjekke komfort, sikt og betjening under lignende forhold. | Integrert. Favorittkortet har fem praktiske sjekkpunkter og et notatfelt. Dermed kan kjøperen bruke samme sjekkliste for to biler og senere hente frem egne observasjoner. |
| Ta med prisen hjem fra forhandleren | [Carwow](https://support.carwow.co.uk/s/article/What-do-the-offers-include?language=en_US) viser hva som inngår i britisk pris levert og samler tilbud fra forhandlere. [Edmunds](https://www.edmunds.com/car-buying/true-cost-to-own-tco.html) skiller kjøpsbeløpet fra utgiftene over eiertiden. | Integrert. Brukeren kan lagre én levert kontantpris og en valgfri frist per favoritt. Et gyldig eget tilbud kan overføres med ett valg til kjøpsprisen i eierkostnaden med ordinær finansiering. Varer og gebyrer kjøperen har avtalt med forhandleren, inngår i beløpet som brukeren skriver inn. |
| Vurdere strømregningen | [FuelEconomy.gov](https://www.fueleconomy.gov/m/help.shtml) lar brukeren tilpasse kjørelengde og lokale energipriser. [Chargeprice](https://www.chargeprice.app/map) viser hvorfor samme ladeøkt kan koste ulikt med ulike tariffer. | Integrert. Eierkostnaden veier hjemmepris og pris borte etter andelen energi som lades borte. For en ladbar hybrid gjelder vektingen bare kilometerne som kjøres på strøm. Brukeren fyller inn egen sats for lading borte, for eksempel fra en kvittering. |
| Avgjøre om elbilen passer en bestemt tur | [ABRP](https://web.abetterrouteplanner.com/resources/article/2026-04-02_ev-comparison-guide) regner på én rute for flere biler med vær, høydeforskjell og ladestopp. [EV Database](https://ev-database.org/car/2212/Kia-EV3-Long-Range) standardiserer kjøreforhold og viser hvor langt bilen kommer med ett ladestopp. | Guiden bruker lenken til ABRP for konkrete ruter. Lokalt kan kjøperen sammenligne WLTP og oppgitt tid fra 10 til 80 %. En vinterrangering krever testresultater for samme variant og tydelig dokumenterte forhold. |

### Gjennomgang med et konkret kjøp

En kjøper kan lagre «elbil, maks 400 000 kr og minst 400 km», og fortsette på samme enhet senere. Kjøperen lagrer de aktuelle variantene, prøver dem på samme type vei, og noterer for eksempel om barnevogn og barnesete fikk plass. Deretter føres skriftlig kontantpris med avtalte tillegg inn på riktig bil. «Bruk eget tilbud» fyller inn kjøpsprisen i kalkulatoren etter at kjøperen velger det. En frist på dagens dato er gyldig ut dagen i norsk tid. Fra neste dag vises tilbudet som utløpt og kan oppdateres på favorittkortet.

For en bil som bruker 18 kWh per 100 km, gir 15 000 km årlig omtrent 2 700 kWh. Med 1,20 kr/kWh hjemme, 5,20 kr/kWh borte og 25 prosent av energien ladet borte, blir snittprisen 2,20 kr/kWh. Forskjellen fra all lading hjemme er 2 700 kr i året. Dette er et regneeksempel med valgte priser.

[Lagret bilsøk](skjermbilder/bilkjopsguide-lagrede-sok.jpg) · [Prøvekjøring og eget tilbud på mobil](skjermbilder/bilkjopsguide-provekjoring-mobil.jpg) · [Ladekostnad på mobil](skjermbilder/bilkjopsguide-ladekostnad-mobil.jpg)

### Videre prioritering

1. Utvid mål, ladetider og utstyr på variantene kjøpere ofte setter opp mot hverandre. Bruk egne garasjemål i sammenligningen, inspirert av størrelsesverktøyet i Carsized.
2. Mål om førstegangskjøpere klarer å gjenåpne et lagret søk, notere et tilbud etter prøvekjøring og forklare hva som endrer eierkostnaden.
3. Prisendringer og varsler krever daterte prisobservasjoner per variant. Tariffoppslag krever oppdaterte ladepriser og tydelige vilkår. Disse funksjonene kan vurderes når datagrunnlaget er på plass.

### Garasjesjekk og bedre datadekning

I «Størrelse og garasjesjekk» kan kjøperen oppgi ledig lengde og smaleste bredde, for eksempel bredden på porten. Guiden beregner samlet klaring per mål med speilene ute og viser hvor mange centimeter en bil er for lang eller bred. Måltallene beholdes når kjøperen bytter biler eller slår på «Vis bare forskjeller». Høyde, svingrom og plass til å åpne dører må vurderes på stedet. [Carsized](https://www.carsized.com/en/cars/compare/)

Katalogen har nå kildebelagt lengde og speilbredde på 27 varianter. De 16 nye gjelder Hyundai INSTER, Tesla Model 3 og Model Y, Volkswagen ID.4 og Škoda Enyaq og Enyaq Coupé. Cross, GTX og RS bruker de karosserimålene som gjelder for utgaven. [Hyundai](https://dmassets.hyundai.com/is/content/hyundaiautoever/INSTER_Tech_and_Spec_Guidepdf#page=2) · [Tesla Model 3](https://www.tesla.com/ownersmanual/model3/no_no/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html) · [Tesla Model Y](https://www.tesla.com/ownersmanual/modely/no_no/GUID-1E76B638-7B12-4D9A-8767-94B7F1E92A0E.html) · [Volkswagen](https://www.volkswagen.no/idhub/content/dam/onehub_pkw/importers/no/priser-og-brosjyrer/id-4/tekniske_data_id4.pdf#page=2) · [Škoda](https://www.skoda-auto.no/_doc/0024f35f-88ca-47cf-ae35-60287b8e981f#page=71)

16 varianter fikk egen kilde til produsentens hurtigladetid fra 10 til 80 prosent. Det gjelder Changan Deepal S05 (23 min), BYD Sealion 7 Excellence AWD (24 min), seks Škoda Enyaq og Enyaq Coupé (29 min) og seks Kia EV4 (29 min for Standard Range og 31 min for Long Range). Changan-tabellen viser også hvilke av de tre utgavene som har ventilerte forseter, avtakbart tilhengerfeste og panoramaglasstak. De uavhengige vintermålingene ligger fortsatt under «Vintertest». [Changan](https://www.changaneurope.com/no/modeller/changan-deepal-s05/spesifikasjoner) · [BYD](https://byd.no/modeller/sealion7) · [Škoda](https://www.skoda-auto.no/_doc/0024f35f-88ca-47cf-ae35-60287b8e981f#page=71) · [Kia](https://worldwide.kia.com/en/newsroom/view/?id=161186)

### Søking og sammenligning på mobil

Hurtigfiltrene brytes over flere rader når plassen krever det, slik at alle kan leses. «Fremhev på bilkort» er synlig, mens visning og sortering åpnes ved behov. Når flere utgaver er samlet under én modell, tar «Vis alle varianter» kjøperen direkte til utgavene med samme filtre og fremheving. [Tidligere gjennomgang av søket på mobil](skjermbilder/bilkjopsguide-sok-ux-mobil.jpg)

De valgte variantene ligger øverst med bilde og mulighet til å fjerne en bil. Fanene «Nøkkeltall», «Vintertest» og «Garasjesjekk» gir direkte tilgang til hvert tema. Tabellen viser tre verdier side om side per rad ved 320 piksler. Tastaturbytte mellom faner, bevarte garasjemål og overføring av bilene til eierkostnaden er verifisert i nettleser. Førstegangskjøpere skal fortsatt prøve hovedflyten under lanseringsgjennomgangen. [Sammenligning på mobil](skjermbilder/bilkjopsguide-sammenlign-ux-mobil.jpg)

## Gjennomgang av innhold og visuell prioritering

Gjennomgangen omfatter de 13 hovedsidene, variantsiden, artikkelsiden og feilsiden. Hurtigfiltrene, variantgrupperingen og vintertest med og uten treff på riktig variant ble vurdert som egne tilstander.

| Sider | Det brukeren trenger først | Visning og beslutning |
| --- | --- | --- |
| Forside, Finn nybil og lagrede biler | Søk, antall treff og neste handling | Ro ned toppfelt og snarveier. Bruk aksentfargen på valgte filtre. Vis nullstilling når det finnes aktive filtre, og forklar treffgrunnlaget når et prisfilter krever det. |
| Bilvelger og kjøpsguide | Velg behov eller les råd | De korte spørsmålene i bilvelgeren styrer flyten. Behold praktiske eksempler og sjekklister på kjøpsguidesiden. |
| Vintertest og bilvariant | Rekkevidde, ladetid og riktig testvariant | Vis begge resultatene sammen. Legg testnavn, temperatur, metode, testbilens WLTP og kildene under «Kilder og testforhold». Bruk en egen åpning ved test av en annen utgave. Samle spesifikasjonskildene på variantsiden. |
| Sammenligning | De viktigste forskjellene for de valgte bilene | Oppsummer inntil tre målbare forskjeller. Legg detaljerte spesifikasjoner og prisvilkår i en egen seksjon. Garasjesjekk og vintertest har egne faner. |
| Kampanjer, finansiering og eierkostnad | Pris, finansieringsvilkår og sammenlignbare totalsummer | Vis verdi, minstekrav og frist på kampanjekortet. Samle de utfyllende vilkårene og kilden. Gi eierkostnad én kort setning om sammenligningsgrunnlaget. Behold resultattall og nødvendige regneforutsetninger. |
| Nyheter og artikler | Bilde, overskrift og kort sammendrag | Bruk overskriften som lenke fra kortet. Behold bilder og bruk artikkelen til forklaringer og kilder. |
| App, om guiden, personvern og feilsiden | Riktig installasjonssteg, dokumentasjon eller vei tilbake | Behold trinnene for hver plattform, kildeoversikten og forklaringen av lokal lagring. Feilsiden gir én vei tilbake til biloversikten. |

### Gjennomgang som førstegangskjøper

Kjøpsoppgavene tar utgangspunkt i en ny kjøper uten lagrede søk, favoritter eller biler i sammenligningen. Gjennomgangen bruker lokale bygg og samme katalog på bred skjerm og mobil.

| Oppgave | Hva som skal kunne leses eller gjøres |
| --- | --- |
| Finn en ny elbil til høyst 400 000 kr | Finn hurtigfiltrene, forstå at budsjettet bygger på nylig sjekkede priser, og se hvor mange modeller som passer. Fremhev vinterrekkevidde uten å endre utvalget. Nullstilling skal bare vises når det finnes filtre å fjerne. |
| Sammenlign vintertestene for Hyundai INSTER Cross og BYD Sealion 7 Excellence AWD | Finn begge i vintertestoversikten, legg dem til og gå til sammenligningen. Les 256 km og 30 min for INSTER, og 429 km og 31 min for Sealion 7. Finn testvarianten og forklar hvorfor resultater fra ulike forhold må leses med varsomhet. |
| Sammenlign hva de samme bilene koster å eie | Åpne eierkostnad fra sammenligningen, velg 4 år og 20 000 km per år, og les anslaget for begge bilene. Finn forskjellen mellom gjennomsnittlig eierkostnad og beløpet som betales fra konto i starten. |
| Sjekk et kampanjelån | Finn nominell rente, effektiv rente, kontantpris, finansieringspris, minste egenkapital og frist. Åpne de fulle vilkårene, og gå videre til å regne på riktig tilbud. |
| Åpne en nyhetssak | Kjenn igjen saken på bildet og overskriften. Åpne den fra samme kort med enten trykk på bildet eller tastaturfokus på lenken. |

Appvisningen bruker de samme valgene og betegnelsene for fremheving som nettsiden. Appens sammenligning viser de viktigste forskjellene først, med mål og priskilder i en egen åpning. Kampanjekort på variantsiden viser nøkkelvilkår før kilde og vilkår.

I den simulerte gjennomgangen 28. desember 2026 ga de to filtrene 33 modeller ved 320, 390 og 1360 pikslers bredde. Fremhevingsvalget beholdt treffene. Begge testbilene fulgte med fra vintertest til sammenligning og videre til eierkostnad. «Kilder og testforhold» gjorde det mulig å sjekke variant, arrangør og temperatur. Felles eiertid og kjørelengde oppdaterte begge anslag, og et ugyldig felt kunne åpnes og rettes fra resultatvisningen.

På mobil konkurrerte de store vinterbildene med måltallene. Sammenligningen bruker nå små bilder ved modellnavnene. Et trykk på «Sammenlign» på et vintertestkort endrer knappeteksten til «Valgt», og telleren i navigasjonen viser antallet valgte biler. Gjennomgangen ble gjort i Chrome med en simulert førstegangskjøper.
