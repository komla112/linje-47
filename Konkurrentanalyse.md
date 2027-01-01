# Bilkjøpsguiden

[Internasjonal gjennomgang med skjermbilder og endringer i Bilkjøpsguiden](research/Internasjonal-konkurrentanalyse.md)

## Konkurrentanalyse og prioriteringer

Vurdert 11. desember 2026 for et norsk nybilmarked der kjøperen må få oversikt over både bilvarianter og finansiering.

### Marked og brukssituasjon

Nybilsalget er sterkt elektrifisert. OFV oppga 20 669 nye personbilregistreringer i november 2026 og 98 prosent elbilandel hittil i året. Det gjør elbiler til et naturlig utgangspunkt for katalogen. Dataformatet støtter også ladbar hybrid, hybrid, bensin og diesel. Det første utvalget er klart størst blant rimelige elbiler. [OFV](https://ofv.no/aktuelt/historisk-sterk-november-desember-blir-avgjorende-for-om-2026-blir-et-nytt-rekordar)

Kjøperen må ta tre beslutninger. Først hvilke biler som faktisk dekker behovet, deretter hvilken variant prisen og spesifikasjonene gjelder, og til slutt hvilket kjøpstilbud som gir lavest samlet kostnad. En god oversikt må la brukeren gjøre dette med samme datagrunnlag hele veien.

### Konkurrenter

| Tjeneste | Styrke | Mulighet for Bilkjøpsguiden |
| --- | --- | --- |
| Norsk elbilforening | Elbilvelgeren har omfattende tekniske filtre, inkludert rekkevidde, bagasje, henger og lading. | Ta med de viktigste filtrene i første visning og koble riktig variant til kjøpsvilkårene. [Elbilvelgeren](https://elbil.no/Elbilvelgeren/) |
| NAF | Elbilguiden gir målte resultater for rekkevidde og lading fra El Prix. | Bruk et fast WLTP-felt i katalogen. Eventuell målt rekkevidde bør få separate felter per test, sesong og testvariant. [NAFs elbilguide](https://www.naf.no/bilguiden) |
| Elbilpris.no | Har importørbaserte priser, kampanjeoversikt og sammenligning med tydelig kildedatering. | Knytt kontantrabatt, introduksjonsrente og renten etterpå til samme variant. La kjøperen regne på et likeverdig scenario for de aktuelle tilbudene. [Kampanjer](https://elbilpris.no/elbil-kampanjer/) · [Sammenligning](https://elbilpris.no/sammenlign/) |
| Nybilpriser.no | Detaljerte modellvarianter og systematisk innsamling av priser og tekniske data. | La bilkort, detaljside, sammenligning og app bruke en felles standard, og gi kjøperen korte veier videre til merkets tilbud. [Data og metode](https://nybilpriser.no/data-og-metode) · [Kampanjeoversikt](https://nybilpriser.no/biler/kampanjer) |
| Elbilmatch | Imøtekommende inngang med filtrering etter behov og sammenligning av konkrete utgaver. | Behold samme enkelhet i inngangen, med lånekalkulator og kampanjevilkår tilgjengelig fra bilsiden. [Elbilmatch](https://elbilmatch.no/) |
| FINN | Annonsene gir et bilde av konkrete biler og hvilke forhandlere som selger dem. | Bruk merkelenken til å koble researchen til kjøpsstedet. Lagerstatus må kontrolleres hos selger før kjøp. [Nybilannonser hos FINN](https://www.finn.no/mobility/search/car?sales_form=2) |

Konkurrentene har allerede flere av funksjonene isolert sett. Den viktigste produktprioriteringen er derfor en sammenhengende opplevelse fra søk og bilsammenligning til en forståelig totalpris. Pris og lengst mulig WLTP fra to ulike utgaver gjør sammenligningen mindre nyttig selv om begge tall isolert sett er riktige.

### Mål og akseptansekriterier

| Mål | Akseptansekriterium for første versjon | Måling etter en offentlig lansering |
| --- | --- | --- |
| Finne aktuelle biler raskt | Søk fungerer på merke, modell og variant. Budsjett, rekkevidde, drivhjul, seter, tilhenger og bagasje kan kombineres. Et søk kan deles som lenke. | Prøv med minst fem kjøpere. Mål hvor mange som finner to relevante varianter i løpet av to minutter. |
| Sammenligne riktig variant | Opptil tre versjoner vises side om side med samme felter, enheter og rekkefølge. Mangler vises tydelig. | Kontroller at brukere klarer å forklare hvilket batteri og hvilken utgave de har sammenlignet. |
| Forklare låneprisen | Vis nominell introduksjonsrente, etterfølgende rente og effektiv rente fra kildens eksempel. Lånekalkulatoren viser begge månedsnivåer og totalbeløpet. | Test to reelle tilbud med forskjellig pris eller rente. Sjekk om brukere finner den laveste totalkostnaden. |
| Gjøre data etterprøvbare | Biloppføringer har kilde og dato. Kampanjer har datoer og variant-ID. Aktiv pris får riktig merking. | Kontroller et tilfeldig utvalg bilsider og alle aktive rentetilbud hver uke. |
| Forenkle innholdsarbeidet | Et redigeringspanel kan legge til og oppdatere biler, kampanjer og artikler. Utkast lagres før nettstedet bygges. | Mål tiden fra en ny kampanje oppdages til den er korrekt registrert og kan publiseres. |
| Dele data med en app | Et versjonert JSON-endepunkt inneholder de samme feltene for alle varianter og en dokumentert datakontrakt. | Bruk en enkel import til en app og valider felttyper mot skjemaet. |

### Prioritering ved videre drift

1. Gå over prisgrunnlag og tekniske data for de mest søkte variantene. Utvid katalogen gradvis til flere prisklasser og drivstoff. Registrer tekniske data fra prislisten til den konkrete varianten.
2. Kontroller de aktive kampanjene minst ukentlig og oftere ved månedsskifte og avgiftsendringer. Få med kontantpris, alternativ finansieringspris, bestillingsfrist, leveringsvilkår og krav til egenkapital.
3. Test hovedflyten med førstegangskjøpere og brukere som allerede har en kortliste. Bruk oppgavene i tabellen til å prioritere forbedringer.
4. Legg inn målt rekkevidde per variant når kilde og testforhold er dokumentert. Registrer eventuelle partnerlenker med tydelig merking, adskilt fra standardsorteringen.

### Kontroll med tre realistiske kjøpsbehov

Katalogen ble testet med registrerte priser og spesifikasjoner 11. desember 2026. Antall treff gjelder bilvarianter i Bilkjøpsguiden og avhenger av hvor komplett de enkelte feltene er.

| Kjøpsbehov | Resultat i katalogen | UX og datakvalitet |
| --- | --- | --- |
| Maks 350 000 kr og minst 400 km WLTP | 59 oppførte varianter | En prisgrense gir først mening når hver variant har sin egen kombinasjon av pris og rekkevidde. Kjøperen kan sortere etter pris og åpne datert kilde og salgsstatus. |
| Firehjulstrekk, minst 2 000 kg tilhenger og maks 1 000 000 kr | Tre varianter med oppgitt tilhengervekt, fordelt på elbil, ladbar hybrid og diesel | En variant med ukjent tilhengervekt faller utenfor dette søket. Det gjør det viktig å prioritere utfylling av tilhengervekt i katalogen. |
| Se varianter med aktiv kampanjerente | Tre varianter fordelt på Volkswagen ID. Polo og MG MGS5 EV | En variant kan ha kontantrabatt eller kjøpsvilkår uten et registrert rentetilbud. Et eget rentefilter gir kjøperen kontroll over hva som vises. |

### Test av totalpris mot lav introduksjonsrente

Et regneeksempel over åtte år med 50 000 kr egenkapital i begge alternativer og uten ekstra gebyrer.

| Tilbud | Månedsbeløp | Totalt inkludert egenkapital |
| --- | --- | --- |
| Kontantpris på 310 000 kr med ordinært lån på 7,50 % nominelt | 3 610 kr i 96 måneder | 396 541 kr |
| Bilpris på 350 000 kr ved kampanjelån med 1,99 % i tre år, deretter 7,50 % | 3 383 kr i 36 måneder, deretter 3 868 kr | 403 888 kr |

Kampanjelånet starter med 227 kr lavere månedsbeløp, men samlet utlegg er 7 347 kr høyere. Derfor viser Bilkjøpsguiden begge månedsperioder, lar kjøperen oppgi to bilpriser og regner med gebyrer. Tallene over illustrerer kalkulatoren og gjelder et konstruert kjøpstilbud.
