# Prosjektmål for Bilkjøpsguiden

En kjøper i Norge skal kunne gå fra et budsjett og noen konkrete behov til to aktuelle bilvarianter, sammenligne hva de koster å eie, og gå videre til bilmerket med et bedre beslutningsgrunnlag.

## Mål for katalogdekning

Alle nye personbilvarianter som kan bestilles eller kjøpes fra norsk merkeforhandler skal kunne finnes og sammenlignes. Godkjenningskriteriet er at det norske modellutvalget for hvert aktivt merke er gjennomgått. Hver variant skal ha stabil adresse, drivlinje, salgsstatus, kontrolldato og lenke til primærkilde. Pris, rekkevidde, lading, plass, hengervekt, garanti og service skal vises med samme felter og enheter på nettsiden og i appdataene. Manglende tall markeres som uoppgitt for varianten.

### Markedskontroll 27. desember 2026

Katalogen har 63 merker, 251 modeller og 876 varianter. 862 av variantene er elektriske, fordelt på 240 modeller. Filteret for kinesiske elbilmerker omfatter 117 varianter fra 23 merker, inkludert kommende biler. [Arbeidsflyt og uavklarte oppføringer](research/Markedskontroll.md).

### Resultat 20. desember 2026

- Katalogen har 41 merker, 116 modeller og 354 varianter. 25 varianter er lagt til fra norske prislister og modellsider for Ford Capri, Ford Mustang Mach-E, Toyota Proace Verso, Toyota Land Cruiser, Volvo EX90, Volvo ES90, BMW i4 og BMW i5 Touring. 281 grunnpriser er kildekontrollert.
- Fire priskampanjer for Volvo EX90 og ES90 er lagt inn med vilkår og utløpsdato. Den beregnede kampanjeprisen på Nissan Micra Engage er arkivert. Nissan oppgir kontantrabatten på modellnivå, mens prisen for Engage 40 kWh fortsatt er uavklart. Katalogen viser 49 aktive tilbud med kildekontrollerte vilkår.
- Dekningen mot OFVs novemberliste er 29 av 30. Toyota Yaris Cross er fulgt opp hos Toyota Norge og norske forhandlere. Oppføringene som ble funnet, gjaldt bruktbiler. 73 grunnpriser gjenstår å verifisere, og 54 bilder avventer avklaring av bruksrett.
- 16 tester bestod. Bygget har 373 HTML-sider med 399 kontrollerte interne lenker og ressurser. Søke- og prisfilter, seteantall, hengervekt og overgang til grunnpris 1. januar er verifisert. Cloudflare bestod prøvebygg for begge miljøer.

| Arbeid | Neste kontroll | Resultat per 16. desember 2026 |
| --- | --- | --- |
| Registreringslisten | Undersøk Toyota Yaris Cross hos norske merkeforhandlere, og følg opp neste måneds liste. | 29 av 30 modeller fra OFVs novemberliste er oppført for salg eller på lager. Toyota Yaris Cross mangler bekreftet nybilsalg. |
| Modellprogram per merke | Sammenlign de norske modelloversiktene og prislistene modell for modell. Prioriter gjenværende modeller fra BMW, Ford, Mercedes-Benz, Volvo og Toyota samt hybrider, bensin- og dieselbiler. | 41 merker, 108 modeller og 329 varianter i katalogen. Utgangspunktet var 34 merker, 62 modeller og 140 varianter. |
| Pris og lager | Kontroller grunnpriser og oppdater tilbud og lagerstatus ved årsskiftet. Prioriter vanlige kjøpsbudsjetter og biler som salgsstatistikken viser at mange velger. | 256 av 329 grunnpriser er kildekontrollert. 45 av 46 aktive tilbud har bekreftede vilkår. |
| Spesifikasjoner | Fyll inn flere variantspesifikke tall for serviceintervall, garanti, ladeeffekt og nyttelast der kilden har dem. | Nye biler bruker de samme standardfeltene som resten av katalogen. Tall uten variantkilde står åpne. |
| Samlet markedsgrunnlag | Bruk norske produsentlister for dagens salgsstatus. Undersøk vilkår for OFVs strukturerte variantdata ved behov for en komplett, løpende avstemming. | `npm run catalog:review` måler dekning mot novemberlisten og synliggjør oppfølging. Redaktøren kan importere nye varianter til et utkast. |

Registreringer viser hvilke modeller som ble utlevert. Den norske nybiloversikten eller en forhandlers lageroppføring avgjør om guiden kan vise modellen som salgsklar. Én registrert modell kan ha flere separate bilmodeller i guiden. Volkswagen ID.7 er et eksempel, med Fastback og Tourer.

- [OFVs novemberstatistikk](https://ofv.no/aktuelt/historisk-sterk-november-desember-blir-avgjorende-for-om-2026-blir-et-nytt-rekordar)
- [OFV Kjøretøydata](https://ofv.no/tjenester/ofv-kjoretoydata)
- [Statens vegvesens Nybilvelger](https://dataut.vegvesen.no/dataset/nybilvelger)

I denne katalogoppdateringen gav søk etter Audi Q4 åtte varianter. Makspris på 550 000 kr gav tre treff i mobilvisningen. Katalogimporten er testet mot redigeringsserveren med ugyldig pris, duplikater og gyldig utkast. Alle 16 automatiske tester og den lokale publiseringskontrollen i Cloudflare Workers bestod. Bygget har 350 HTML-sider med 376 kontrollerte interne lenker og ressurser. Prøvebygg for begge Cloudflare-miljøene er fullført.

## Mål for sammenligning av plass, lading og utstyr

Kjøperen skal kunne bruke egne garasjemål når én til tre biler er valgt. Sammenligningen skal oppgi klaring i centimeter per mål, vise når et mål mangler og beholde inntastingen når bilene eller visningen endres. Dataene skal bruke total lengde og bredde med utfelte speil. På mobil skal feltene, bilresultatene og kildene kunne brukes uten vannrett rulling i garasjesjekken.

Utvid katalogen med kilder for lengde og bredde på minst fem modeller og tolv varianter, produsentoppgitt hurtigladetid fra 10 til 80 prosent på minst ti varianter og sammenlignbart utstyr på tre utgaver av samme modell. Vintermålingene skal fortsatt vise testbil, måling, testforhold og kilde.

### Resultat 27. desember 2026

- Garasjesjekken er verifisert i nettleser ved 320 og 390 piksler. Med 470 cm lengde og 205 cm bredde hadde Hyundai INSTER Cross 85,5 cm lengdeklaring og 17,5 cm breddeklaring. Tesla Model Y var 9,7 cm for lang og 7,9 cm for bred. Målene ble beholdt da sammenligningen ble endret, og Kia EV4 med uoppgitte mål fikk egen beskjed.
- 16 varianter på seks modeller fikk kildebelagte mål. 16 varianter fikk kilder for hurtiglading fra 10 til 80 prosent. Utstyr ble kartlagt på tre Changan Deepal S05-varianter. Alle 24 automatiske tester bestod.
- [Skjermbilde fra mobiltesten](research/skjermbilder/bilkjopsguide-garasjesjekk.jpg) · [Kilder og konkurrentanalyse](research/Internasjonal-konkurrentanalyse.md#garasjesjekk-og-bedre-datadekning)

## Mål for neste lanseringskandidat

Kjøperen skal kunne sammenligne to konkrete biler på 320 piksler, se hva som går ut av kontoen per måned og forstå hvorfor det beløpet kan avvike fra eierkostnaden. På lånesiden skal kjøperen se totalsum, renter og gebyrer per tilbud. En kampanje skal aldri framstå som billigere på grunn av gebyrer som mangler.

| Arbeid | Godkjent når | Status |
| --- | --- | --- |
| Finansiering | Ordinært lån og kampanjelån beregnes med egne vilkår. Uoppgitte gebyrer, utløpte tilbud og krav til egenkapital håndteres tydelig. | Verifisert i nettleser og automatiske tester. |
| Eierkostnad | Utbetaling ved kjøp, månedlig betaling og eierkostnad vises hver for seg. | Verifisert for to biler ved 320 piksler. |
| Katalog | En pris fra en sekundærkilde merkes i budsjettvurderingen. Varianter og kampanjer kontrolleres mot norske primærkilder. | 256 av 329 grunnpriser og 45 av 46 aktive tilbud er kildekontrollert. |
| Verifisering | Mobilflyt, beregninger, katalog og Cloudflare-bygg verifiseres på nytt før prøvepublisering. | Prøvebygg, lokal Cloudflare-sjekk og frakoblet finansiering verifisert. |

### Resultat 15. desember 2026

- Kalkulatoren har separat pris, egenkapital og løpetid for ordinært lån og kampanjelån. Den viser månedsbeløpet i hver renteperiode og avventer konklusjon om prisforskjell når et gebyr mangler.
- For MG4 Luxury ble kampanjeeksempelet kjørt med 0 kr i egenkapital. Kalkulatoren viste samme avrundede totalsum som kilden, 394 422 kr. Utbetaling ved kjøp og månedlig betaling ble også testet på eierkostnadssiden.
- Ved budsjett på 350 000 kr og krav om 350 km ble prisene med sekundærkilde vist som uavklarte i bilvelgeren. Nye tilbud er registrert for blant annet Renault 4, Renault Scenic, MG4 Luxury, CUPRA Raval og Volvo EX30.
- Finansieringssiden ble testet ved 320 piksler. Appoppdateringen ble repetert på en tidligere brukt adresse. Etter at serveren ble stoppet, lastet billånskalkulatoren fra lagret innhold og beregnet på nytt med endret egenkapital.
- 16 automatiske tester, kontroll av interne lenker på 160 sider og prøvebygg for begge Cloudflare-miljøer bestod. Den lokale Cloudflare-sjekken inkluderte finansieringssiden, appfilene og avskjermet redigering.

## Plan fram til publisering

Arbeidet følger rekkefølgen under. Hvert punkt avsluttes med en verifisert leveranse og oppdatert status. En publiseringsklar versjon skal oppfylle kriteriene i tabellen.

| Prioritet | Leveranse | Ferdig når | Status |
| --- | --- | --- | --- |
| 1 | Publiseringskontroll | Publiserte bilder har dokumentert grunnlag. Redaktøren kan se hva som krever ny kildekontroll. | Implementert. 54 bilder avventer avklaring og holdes utenfor Cloudflare-bygget. |
| 2 | Bilpriser og kampanjer | Prisstatus, dato og kilde følger varianten til sammenligning og regnestykke. Aktive kampanjer gjennomgås mot norske bilmerker eller importører. | 256 grunnpriser og 45 aktive tilbud bekreftet per 16. desember. |
| 3 | Kjøpsflyt og app | Kjøper kan finne, lagre, sammenligne og beregne kostnad på liten skjerm og med tastatur på nett. iOS- og Android-appene testes også ved nettutfall. | Hovedflyt og tastatur verifisert i nettleser. Fysiske enheter gjenstår. |
| 4 | Redaktør og drift | Utkast, publisering, backup og gjenoppretting har en dokumentert arbeidsflyt. Bygg, datavalidering og release-kontroll kan gjentas. | Implementert og dokumentert. Gjennomfør prøve av backup og gjenoppretting på kontoens prøvedatabase. |
| 5 | Cloudflare prøvepublisering | Worker, D1 og Access er verifisert på en prøveadresse, med sjekk av offentlig side og innlogget redaktør. | Lokalt verifisert. Prøvemiljø må kobles til D1, Access og et prøvedomene. |
| 6 | Lanseringsgjennomgang | Domenet og kontaktpunktet er bestemt. Førstegangskjøpere prøver hovedflyten, og alvorlige feil rettes før åpning. | Gjenstår etter prøvepublisering. |

### Utgangspunkt 14. desember 2026

Katalogen har 135 varianter, 8 aktive kampanjer og 5 artikler. 122 varianter har en registrert referansepris uten verifisering i primærkilde. Av de 55 ulike lokale bil- og artikkelbildene er 54 tredjepartsbilder med kilde, men uten registrert publiseringstillatelse. Prosjektet har ingen tilkoblet git-fjernadresse, og Cloudflare-konfigurasjonen har plassholdere for D1 og Access.

## Godkjenningskriterier

| Område | Godkjenningskriterium |
| --- | --- |
| Intuitiv bruk | Vis resultatet tidlig, og legg avanserte valg ett trykk unna. Hovedfunksjonene skal være tilgjengelige fra den faste mobilmenyen. Bilder, felter og knapper skal ha navn som gir mening for førstegangskjøpere. |
| Bilvelger | Søket skal holde fast ved krav til pris, rekkevidde, seter, bagasje, henger og drivhjul. Biler med manglende tall kan vises som uavklarte. |
| Kortliste | Favoritter og sammenligning skal være tilgjengelige videre i kjøpsreisen. Brukeren skal kunne ta valgte varianter direkte til regnestykket. |
| Eierkostnad | Sammenligning over samme periode og kjørelengde. Vis verditap, renter og gebyrer, energi, forsikring, vedlikehold og øvrige utgifter som egne poster. |
| App og nettside | Nettsiden fungerer på mobil og desktop. iOS- og Android-appene har innebygget katalog og kjøpsverktøy ved nettutfall. |
| Drift | Cloudflare bygget skal beholde D1, kildesporing og beskyttet redigering. Før utrulling skal byggeprosessen og kjøpsflyten verifiseres. |
| Brukertest | Minst fire av fem førstegangskjøpere finner to relevante varianter på under to minutter. De skal kunne forklare prisstatusen og hva som inngår i eierkostnaden. |

## Resultat 14. desember 2026

- Katalogen har 140 varianter og seks artikler. Prisene ble kontrollert mot norske kilder for blant annet Renault 5, Škoda Elroq, Hyundai INSTER, Hyundai IONIQ 3, Kia EV2, Nissan Micra og flere Volkswagen- og Citroën-varianter.
- Renaults lagerkampanje vises med pris per variant og registreringskrav. Opels gamle variantpris ble arkivert etter avvik fra den offentlige kampanjesiden. Nissan Micra Engage har kildekontrollert grunnpris, mens den beregnede kampanjeprisen fortsatt krever bekreftelse på varianten.
- Kampanjer for flere varianter vises samlet. Sammenligningen viste to biler side om side ved 320 og 390 px uten horisontal rulling. Bilvalg med tastatur og navigasjon til kostnadssiden er testet. Kostnadssiden viste kildegrunnlaget sammen med månedsbeløpet.
- Redaktørpanelet har oppfølgingsfilter for priser og kampanjer. Den offentlige versjonen tar med godkjente bilder, og nye opplastinger får registrert publiseringsgrunnlag.
- Produksjon og prøvemiljø har separate database- og Access-innstillinger. Prøvemiljøet ber søkemotorer om å utelate sidene.
- Prøvemiljøet kjørte lokalt i Cloudflare Workers med begge D1-migreringene. HTTP-kontrollen passerte for hovedsidene, katalogen, appfilene og stengt redaktørtilgang. En uavklart bildefil ga 404. Da serveren ble stoppet, lastet klienten en lagret bilside og beregnet eierkostnad.
- 15 automatiske tester bestod, og de 160 genererte HTML-sidene ble kontrollert for manglende interne ressurser og lenkemål.

### Neste kontrollpunkt

Koble prøvemiljøet til en egen D1-database, redaktørtilgang i Cloudflare Access og en HTTPS-prøveadresse. Verifiser et utkast og en publisering med innlogget redaktør, prøv appinstallasjon på fysiske enheter, og fortsett kildekontrollen fra oppfølgingslisten. Avklar hvem som står som utgiver og kontaktpunkt før offentlig åpning.

## Verifisert i denne versjonen

- Bilvelgeren ble testet fra budsjett og rekkevidde til kortliste, sammenligning og eierkostnad.
- I mobilvisning på 390 px ble søk etter varianter, bytte av biler og fast navigasjon testet. Eierkostnaden vises før de utvidbare innstillingene.
- Kalkulatoren ble testet med manglende forbrukstall, egendefinert forbruk og en kampanjerente som endres ved slutten av kampanjeperioden.
- Cloudflare Worker kjørte lokalt med D1. Bilvelger, eierkostnad og katalogens API svarte, og redigeringen var stengt uten konfigurert Access.

Målet på to minutter gjenstår å måle med førstegangskjøpere. Installering på fysiske enheter og publisering på eget domene gjenstår.

Se Konkurrentanalyse.md for markedsvurdering, eksempler på konkrete kjøpsbehov og finansieringseksempel.
