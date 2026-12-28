# Vinterrekkevidde og hurtiglading

Bilkjøpsguide har testresultater for 21 aktuelle elbilmodeller. Åtte resultater er knyttet til et bestemt variant-ID. Resten er vist under «Se test av en annen utgave». Utvalget tar utgangspunkt i de populære modellene i den norske registreringsoversikten og biler som er synlige i guiden på tvers av prisklasser. [Markedsgrunnlag](../content/market-coverage.json)

Åpne **Vintertest** på forsiden eller i menyen for å søke i alle testene. Oversikten viser bilder fra katalogen. Testbilens eksakte utgave står i teksten under hvert bilde. Resultater for en annen utgave har sin egen del.

| Eksempel | Rekkevidde i testen | Målt lading 10–80 % | Slik vises resultatet |
| --- | ---: | ---: | --- |
| Kia EV4 Exclusive Plus Long Range | 390 km | 33 min | Samme variant · [El Prix vinter 2026](https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026-bilene) |
| Changan Deepal S05 Aurora+ AWD | 293 km | 23 min | Samme variant · [El Prix vinter 2026](https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026-bilene) |
| Hyundai Inster Cross 49 kWh | 256 km | 30 min | Samme variant · [El Prix vinter 2026](https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026-bilene) |
| BYD Sealion 7 Excellence AWD | 429 km | 31 min | Samme variant · [El Prix vinter 2025](https://www.naf.no/elbil/elprix-nytt/elbil-2025-test-familiebil) |
| Tesla Model Y Premium Long Range AWD | 359 km | 35 min | Egen referanse under modellen, siden guiden har bakhjulsdrift · [NAFs variantresultat](https://www.naf.no/bilguiden/bilmodell/tesla-model-y) |
| Renault 5 E-Tech 52 kWh, testbil tiltenkt Danmark | Ca. 265 km, anslått fra testrunden | Ca. 34 min | Egen referanse fordi utstyr og aktiv forvarming er uavklart · [Norsk elbilforening](https://elbil.no/hvor-bra-taler-lille-renault-5-kuldegrader/) |
| Smart #5 BRABUS | Avbrutt | 16 min | Ladetesten vises. Kjørt distanse før avbruddet er forklart i merknaden. [Ladetid](https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026-bilene) · [Avbrudd](https://www.motor.no/bil/derfor-ble-zeekr-7x-og-smart5-tatt-ut-av-testen/344678) |

El Prix 2026 ble kjørt 28. januar med rundt −7 °C ved start og ned mot −32 °C langs ruta. Ladetesten dagen etter foregikk rundt −10 °C på Dal. El Prix 2025 hadde våt og stedvis glatt veibane, og temperaturene på ruta varierte fra −6 til +8 °C. Resultatkortene viser hvilken testrunde tallene tilhører. [Vinter 2026](https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026) · [Ladetest 2026](https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026-ladetest) · [Vinter 2025](https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2025)

## Når nye testdata registreres

- Lag en egen nyhetssak om nye, vesentlige testresultater samtidig som de legges inn. Oppgi testarrangør og lenke til originalresultatet etter [nyhetsregelen](Markedskontroll.md#fast-nyhetsregel).
- Registrer testbilens utgave, batteri og drivlinje når kilden oppgir dem. Knytt resultatet direkte til katalogvarianten når konfigurasjonen kan identifiseres. Vis andre testede utgaver som modellreferanser.
- Behold testbilens WLTP-verdi adskilt fra den oppgitte rekkevidden i dagens katalog. Hjul, utstyr og modellår kan endre verdien. Bruk korrigert testdistanse der arrangøren publiserer den.
- Merk beregninger fra målt forbruk som **anslått rekkevidde**, og behold merknader om avbrudd, usikker forvarming eller begrensninger ved laderen. Hold rekkeviddeforhold og ladeforhold adskilt.
- Bilkortet fremhever kun **målt vinterrekkevidde** for en konkret variant. Ved valg av ladetid vises en måling for samme variant hvis det finnes. Ellers merkes en tilgjengelig katalogverdi som oppgitt.

Testregistrene, vilkårene og koblingene ligger i [winter.js](../public/winter.js). Samme register brukes i nettutgaven, webappen og eksporten som kan åpnes direkte i nettleseren.

[Vinteroversikten med modellbilder](skjermbilder/bilkjopsguide-vinteroversikt.jpg) · [Vintertester i sammenligningen](skjermbilder/bilkjopsguide-vintertest.jpg) · [Fremhevet måling på bilkort](skjermbilder/bilkjopsguide-fremhev-vinter.jpg)
