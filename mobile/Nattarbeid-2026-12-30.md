# Kjøpsflyt på mobil 30. desember 2026

Arbeidsmappe `nybilguide/mobile` på `main`. Appkildene og den testede versjonen ligger i den lokale arbeidskopien. En worktree fra `HEAD` ville ha manglet deler av mobilgrunnlaget. Arbeidet er avgrenset til mobilappen og dens tester.

## Rangert etter friksjon og verifiserbarhet

| Prioritet | Funn og forbedring | Bestått når |
| --- | --- | --- |
| 1 | Søk, filtre og plass i trefflisten ligger i minnet. La brukeren fortsette et påbegynt søk med den eksisterende snarveien på forsiden. | Lukk og åpne med et ulagret søk og aktive filtre. Fortsett på samme sted, også med tomme treff. Arkivering og sletting fjerner søket fra den aktive jakten. |
| 2 | Filtrene ligger ved starten av trefflisten. La et nytt trykk på «Finn bil» i bunnmenyen føre tilbake til søk og filtre. | Rull langt ned, åpne en variant og kom tilbake til søket med bunnmenyen. Søk og filtre beholdes. |
| 3 | En tom treffliste viser den samme innledningen før de konkrete forslagene. Prioriter forslagene og gi en enkel vei tilbake når ingen enkelt endring gir treff. | Prøv skrivefeil, lavt budsjett, flere gjensidig utelukkende krav og et ukjent modellnavn. Hver visning har en tydelig handling. |
| 4 | Den faste bunnmenyen og sidepanelene har begrenset høyde. La de viktigste handlingene vokse med teksten uten overlapp. | 320 piksler bredde med 200 % tekst viser alle fanenavn, sammenligningsvalg og filterknappen uten vannrett rulling. |
| 5 | Å lukke filtrene forkaster delvis utfylte verdier. Gi filterdialogen en lokal kladd som kan forkastes ved nullstilling. | Skriv inn to krav, lukk dialogen og åpne den igjen. Trefflisten endres først når filtrene brukes. |
| 6 | Nettbrettlisten kan miste markeringen når en annen variant av samme modell velges. Marker modellen som representerer den åpne varianten. | Bytt mellom to varianter i «Én per modell», deretter i «Alle varianter». Markering og rulleposisjon stemmer i begge modi. |
| 7 | Beregningsresultatet oppdateres uten en egen kort melding til skjermleseren. Meld ferdig resultat etter en pause i redigeringen. | Endre innbytte og kjørelengde med tastatur. Resultatet leses etter redigeringen, med én melding per endring. |
| 8 | En variant som går ut av katalogen kan gjøre en eierkostnadskladd vanskelig å finne. La brukeren åpne kladden med gjenstående varianter. | Fjern en av to varianter i en testkatalog. Den andre åpner med riktig kladd og informasjon om hva som mangler. |
| 9 | Når en handling feiler i en dialog, kan tilbakemeldingen ligge bak dialogen. Vis status ved handlingen. | Ugyldig påminnelsestid og manglende e-postapp gir lesbar melding i samme dialog. Tastatur- og skjermleserfokus blir der. |
| 10 | Det er vanskelig å se om katalogen kom fra pakken, fra en oppdatering eller fra lokal kopi. Vis dato og oppdateringsstatus samlet under «Om guiden». | Kaldstart uten nett, oppdater med nett og simuler en mislykket oppdatering. Statusen stemmer i alle tilfeller. |

## Gjennomført lokalt

- **Søk og filtre.** Appen husker søket, brukte filtre, antall viste treff og hvor du var i listen. Bruk **Fortsett søket** eller åpne **Finn bil** første gang etter oppstart. **Fortsett søket** beholder også en uferdig filterkladd så lenge det er det samme søket i samme økt. Søk med bare salgsstatus eller visningsvalg kan lagres med et forståelig navn. En kostnadskladd beholder plassen på forsiden når den finnes. Et nytt trykk på den aktive fanen **Finn bil** fører opp til søk og filtre.
- **Tomme treff.** Vis den enkleste filterjusteringen først og oppgi hvor mange modeller eller varianter brukeren faktisk får etter endringen. Et tomt budsjettsøk kan tilby **Ta med prisanslag** innenfor samme makspris når sjekket pris ikke er valgt. Når ingen enkelt endring hjelper, kan du tømme filtrene og beholde søkeordet. En filterkladd kan åpnes igjen i samme økt og påvirker treffene når du velger **Vis treff**.
- **Tilgjengelighet.** Bunnmeny og filterpanel tilpasser høyden til større tekst. Begge appene leser systemets tekststørrelse mens de kjører. Ved stor tekst går søket over til én kolonne når to kolonner blir for smale. Tastaturfokus holdes synlig, og på iPad følger markeringen valgt modell eller eksakt variant. Eierkostnad gir skjermleseren en kort oppsummering etter en pause i redigeringen.
- **Bytte av visning.** Trefflisten beholder sin rulleposisjon mellom helsidevisning og todelt nettbrettvisning. Hvis filtrene er åpne når bredden endres, bytter appen visning når filterdialogen lukkes.
- **Kladd og status.** En eierkostnadskladd med en utgått variant kan åpnes med bilene som fremdeles finnes, i den valgte rekkefølgen. Appen beholder tallene for en variant som er ute av katalogen når brukeren lagrer de tilgjengelige bilene. Kladden kan åpnes igjen når varianten kommer tilbake. Dialoger viser feilmeldingen ved handlingen. **Om guiden** viser hvor katalogen kommer fra og utfallet av siste sjekk. Appen prøver på nytt når nettet kommer tilbake etter en mislykket sjekk.
- **Logo på Android.** Startskjermen kan hente logoen fra app-pakken. Androids lokale filhåndtering leverer SVG med samme medietype som på iOS.
- **Sikkerhetskopi på Android.** Appen kan åpne filvelgeren igjen hvis den blir gjenskapt under en tidligere filoverføring. En avbrutt eksport rydder den midlertidige filen. Katalogoppdatering beholder valget om å ta med notater, tilbud og arkiv mens panelet er åpent.
- **Avbrutt eksport etter omstart.** Etter avbrutt filvalg rydder en ny appstart bort en etterlatt midlertidig fil. Et gjenopprettet filvalg kan fortsatt bruke den klargjorte filen.
- **Feil ved sikkerhetskopi.** En for stor kopi med private opplysninger forklarer hvordan brukeren kan velge en mindre kopi. Ved skrivefeil foreslår Android å velge en annen mappe. Den nye testprøven verifiserer at appen avventer brukerens valg før den sender kopien til filvelgeren.

## Testresultater

| Kontroll | Resultat |
| --- | --- |
| Siste fullførte Node-testpakke | 89 av 89 bestått med `node --test --test-concurrency=1 test/*.test.mjs`. Kjøringen og resultatene ligger i `mobile/generated/natt-node-serial-3.log`. |
| Mobiltestene etter justering av tomme treff | 31 av 31 bestått. Testene sjekker at antallet i et forslag stemmer med trefflisten etter trykk, og at prisanslag holder seg innenfor budsjettet. En prøve med den lokale katalogen bekreftet tilfeller der prisanslag gir treff i et ellers tomt søk. |
| Avgrenset mobiltest etter justering av filterkladd og lagret søk | 20 av 20 bestått. **Fortsett søket** beholder kladden for samme søk, et nytt søk starter med egne filtre, og **Alle salgsstatuser** kan lagres og åpnes igjen. |
| Avgrenset mobiltest etter justering av eierkostnadskladd | 22 av 22 bestått. Testene dekker bilrekkefølge og at tallene for en variant ute av katalogen beholdes etter delvis lagring. Begge plattformskriptene er oppdatert for å kontrollere rekkefølgen ved gjenopptak fra oversikten. |
| Avgrenset mobiltest etter justering av katalogstatus | 23 av 23 bestått. Testen kontrollerer at den lagrede kopien beholdes under feilen, at ny katalog lastes når nettet kommer tilbake, og at en kladd blir synlig når varianten kommer tilbake. |
| Oppstartstest av den faktiske JavaScript-pakken med simulert native bro | Bestått. Kontrollerte snarveien for gjenopptak, tekststørrelse fra iOS-broen og feilmelding i dialog. |
| `npm run catalog:review` | Kjørte ferdig for 876 varianter. |
| JavaScript- og Swift-syntaks, `git diff --check` og blanktegn i mobilfiler | Bestått. |
| Direkte Java-kompilering av Android-kildene mot SDK 36 og eksisterende ressurser | Bestått. |
| Native bygg | Mobilpakken ble bygget med 876 varianter og 251 bilder. iOS-appen og testløperen ble bygget for eksisterende iPad Air 11 med iOS 27.2. |
| iPad Air 11 | Oppstart og navigasjon, `JourneySeven` og hele `testPurchaseFlowInNativeWebKit` besto. Første omstartstest fikk ikke hentet status. Testpakken ble avbrutt ved kritisk minnetrykk før nettbrettprøvene var ferdige. |
| Avgrenset omstartstest på iOS | Besto på iPad Air 11. Testen kontrollerte filterknappen med 200 % tekst, filterkladd via oversikten og at søk, filtre, innlastede treff og rulleposisjon kom tilbake etter omstart. Testen ventet på layout og fokus før rulleposisjonen ble endret og kontrollert. |
| Rotasjon på iPad Air 11 | Bestått på iOS 27.2. Rulleposisjonen ble med fra liggende til stående og tilbake. Den ble også med da testen økte teksten til 200 % og trefflisten gikk over til én kolonne. |
| Variantvalg på iPad Air 11 | Bestått på iOS 27.2. Trefflisten lå ved siden av valgt bil. Modellen forble markert ved variantbytte, og varianten ble markert da appen viste alle variantene. |
| Komplett kjøpsflyt på iOS | Seks av seks bestått i én kjøring på iPad Air 11 med siste appbygg. Kjøringen dekket oppstart, navigasjon, kjøpsflyt, gjenopptak, variantvalg og rotasjon. Se `mobile/generated/natt-ios-komplett-2.xcresult`. |
| Tekststørrelse fra iOS | Bestått med iPadens systeminnstilling **Extra Large** under tilgjengelighetsstørrelser. Appen brukte målt systemstørrelse, søkesiden holdt seg innenfor skjermen og filterknappen forble synlig. Den opprinnelige innstillingen ble gjenopprettet. Se `mobile/generated/natt-ios-systemtekst-2.xcresult`. |
| Android | `:app:assembleDebug` besto med SDK 36 og eksisterende Gradle-distribusjon og cache på KINGSTON. Den oppdaterte APK-en ble kontrollert mot de genererte mobilfilene og installert på den eksisterende `Bilguide_API36`-emulatoren. Appen startet og viste logoen. Første emulatorkjøring ble stoppet ved kritisk minnetrykk. |
| Sikkerhetskopi på Android | `--backup-only` besto på Android 36. Systemfilvelgeren avbrøt første eksport, appen fjernet den midlertidige filen, og en ny eksport ble lagret og importert. Kopien utelot private opplysninger og aktiv søkeposisjon. Det lagrede søket kom tilbake etter import. Første forsøk ble hindret av Androids System UI på emulatoren. Bestått kjøring er logget i `mobile/generated/natt-android-sikkerhetskopi-3.log`. |
| Avgrenset omstartstest på Android | `--search-resume-only` besto på Android 36. Bunnmenyens etiketter og trykkflater samt filterknappen var synlige ved 200 % tekst. Testen verifiserte filterkladd, søk, filtre, antall innlastede treff og rulleposisjon etter omstart og at et nytt trykk på **Finn bil** førte til toppen. Se `mobile/generated/natt-android-omstart-1.log`. |
| Tekststørrelse fra Android | Prøven på siste APK besto da Androids tekststørrelse ble endret mens appen kjørte. Appen fulgte endringen og tok tilbake opprinnelig størrelse. Omstarts- og 200 %-kontrollene besto i samme kjøring. Se `mobile/generated/natt-android-systemtekst-1.log`. |
| Omstart med åpen Android-filvelger | Bestått med `--backup-process-restart`. Filen var tilgjengelig mens systemfilvelgeren sto åpen etter at testappen ble stoppet. Etter at brukeren avbrøt valget og åpnet appen igjen, ble filen fjernet og ny eksport fungerte. Forrige bygg lot filen ligge etter ny oppstart. Se `mobile/generated/natt-android-sikkerhetskopi-omstart-2.log`. |
| Komplett kjøpsflyt på Android | Bestått på Android 36 med siste APK. Kontrollert bilvelger, søk, filtre, variantbytte, sammenligning, garasje, vinterdata, eierkostnad, gjenopptak, tilbud, prøvekjøringsnotater, Android-påminnelser, systemdeling og arkiv. Fulltesten avbrøt eksporten, eksporterte med private opplysninger og gjenopprettet testnotatet og tilbudet gjennom systemfilvelgeren. Testoppsettet fjerner gjenkjennelige prøvetilbud før ny kjøring. Se `mobile/generated/natt-android-flyt-6.log`. |
| Kjøpsflyt på iPhone | Tre av tre bestått på eksisterende iPhone Air med iOS 27.2 og lokal simulatorcontainer. Dette dekker kjøpsflyt, systemtekst og gjenopptak. iPhone 17e og iPhone 18 Pro Max med flyttede containere avviste først installasjonen av delingsutvidelsen med `MIContainerManagerErrorDomain` 66. Se `mobile/generated/natt-ios-iphone-flyt-3.xcresult`. |
| For stor sikkerhetskopi | 24 av 24 avgrensede Node-tester besto. Ny test sjekker at en for stor kopi med private opplysninger gir en konkret melding og at en mindre kopi eksporteres først etter at brukeren endrer valget. Android ble kompilert og pakket på nytt. APK-en inneholder samme mobilpakke som `npm run build:mobile` genererte. |

Den avgrensede omstartstesten er `PurchaseScenario/testSearchResumesAfterRestart`. Bruk `IOS_TEST_UDID` fra en eksisterende enhet etter å ha sjekket `xcrun simctl list devices available` og `xcrun simctl list runtimes`.

```sh
npm run build:mobile && xcodebuild -project mobile/ios/Bilkjopsguide.xcodeproj -scheme Bilkjopsguide \
  -destination "platform=iOS Simulator,id=${IOS_TEST_UDID:?Velg en eksisterende simulator}" \
  -jobs 1 -parallel-testing-enabled NO -only-testing:BilkjopsguideUITests/PurchaseScenario/testSearchResumesAfterRestart test
```

Omstartstestene på begge plattformer kontrollerer brukte filtre, innlastede treff, rulleposisjon og filterknappen med 200 % tekst. `TabletScenario/testSearchScrollSurvivesRotationInBothDirections` kontrollerer rulleposisjonen ved rotasjon og ved bytte til én kolonne med 200 % tekst. Androids kontroll ligger i `mobile/qa/android-flow.cjs --search-resume-only`.

`node mobile/qa/android-flow.cjs --backup-only` bruker Androids systemfilvelger til å avbryte eksporten, lagre en ny kopi og gjenopprette et midlertidig lagret søk. Testen krever `BILGUIDE_ANDROID_TEST_SERIAL` for den eksisterende testemulatoren `Bilguide_API36`. Den avgrensede prøven kontrollerer en kopi uten notater, tilbud, arkiv og aktiv søkeposisjon. Fulltesten bruker de samme filvelgerstegene og kontrollerer også at egne tilbud og notater kan gjenopprettes.

Ved status kl. 00.32 var Node-fullkjøringen stoppet etter beskjed om stigende swap og lite ledig internlagring. Byggeporten åpnet senere. iOS-testene brukte en iPad-simulator som allerede var registrert og startet. Den beståtte omstartstesten ligger i `mobile/generated/natt-ios-omstart-3.xcresult`.

Android-testene brukte APK-en i `mobile/android/app/build/outputs/apk/debug/app-debug.apk`. Nettbrettresultatene ligger i `mobile/generated/natt-ios-rotasjon-1.xcresult` og `mobile/generated/natt-ios-variant-1.xcresult`.

Neste praktiske kontroll er en kort prøve med VoiceOver på iPhone og TalkBack på Android. Gå fra **Oversikt** via **Fortsett søket** til et valgt tilbud, og kontroller at skjermleseren følger handlingene og leser klart hva som er valgt.
