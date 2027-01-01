# Bilkjøpsguiden for iOS og Android

Appen bruker samme katalog, dato- og prisregler, bilvelger og eierkostnadsmodell som nettstedet. Grensesnittet er tilpasset mobil og lastes lokalt fra app-pakken i WKWebView på iOS og Android WebView på Android. Katalog, bilder, søk, sammenligning, favoritter, automatisk lagrede prøvekjøringsnotater og eierkostnad fungerer uten nett fra første åpning.

## Systemintegrasjoner

- **iPhone og iPad.** App Intents gjør **Finn bil** og **Se lagrede biler** tilgjengelig i Snarveier. Systemets delingsark brukes for biler og sammenligninger. Kalender åpnes som et redigerbart forslag med bilens navn.
- **Android.** Hold inne appikonet for å se **Finn bil** og **Lagrede biler**. Android åpner delingsmenyen og en tilgjengelig kalenderapp. Appen har ingen kalenderrettighet.
- **Katalog og deling.** Appen ser etter [en kompakt katalog](https://bilkjopsguiden.no/api/v1/mobile.json) og støtter også [det ordinære API-et](https://bilkjopsguiden.no/api/v1/catalog.json). Begge bruker samme publiseringstid og variant-ID-er. Appen beholder den nyeste katalogen den har mottatt. Bruk **Om guiden → Se etter katalogoppdatering** for å sjekke manuelt. Deling tar med en eksakt nettlenke når varianten finnes i den offentlige katalogen.
- **Sikkerhetskopi.** Under **Lagret → Administrer** kan du eksportere eller importere en JSON-fil med favoritter, sammenligning og lagrede søk. Ta med notater, sjekklister og forhandlertilbud med et eget valg. I en tom liste kan du importere direkte. Import legger til nye opplysninger og beholder lokale notater ved konflikt.

Appen sender ingen søk, valg eller notater ved kataloghenting. Katalogdata og kjøpslisten lagres lokalt. Bilder fra katalogen følger godkjenningene i `content/media-approvals.json`; nye varianter kan vises med symbol til et godkjent bilde følger en senere apputgave.

Appen følger lys og mørk systeminnstilling. Den lyse paletten deles med [nettstedet](../public/palette.css). Ikonene og butikkgrafikken kan bygges på nytt fra prosjektroten med `swift mobile/store/make-art.swift`.

**Delingslenker.** Produksjonsbygget på iOS bruker Associated Domains for `bilkjopsguiden.no`. Android bruker verifiserte App Links. Arbeideren på domenet leverer begge filer under `/.well-known/` når `BILGUIDE_APPLE_TEAM_ID` og `BILGUIDE_PLAY_CERT_SHA256` er konfigurert for produksjon. Bruk SHA-256-fingeravtrykket for sertifikatet Google Play signerer den installerte appen med. Nettadressene viser den eksakte varianten eller sammenligningen også i nettleser. Disse koblingene må verifiseres med butikkens distribusjonsbygg etter publisering av domenefilene.

**Påminnelser og kladder.** Brukeren velger selv tidspunkt for prøvekjøring eller tilbudsfrist. Appen spør om varseltilgang første gang. Kladd til eierkostnad beholdes lokalt etter omstart. Sikkerhetskopien tar med verifiserte prisobservasjoner for lagrede biler. Velg å ta med notater for å inkludere forhandlertilbud. Tidligere kopier kan fortsatt importeres. Påminnelser og kalkulatorkladder tilhører enheten.

**Biljakter og arkiv.** Under **Lagret → Administrer** kan brukeren ta vare på aktive biler, sammenligning, tilbud, notater, søk og beregninger og starte en tom biljakt. Når en tidligere biljakt åpnes, arkiveres eventuelt pågående arbeid først. Påminnelser avsluttes ved arkivering. Arkivet kan tas med i appens sikkerhetskopi ved å velge **Ta med notater, tilbud og arkiv**.

**Deling fra andre apper.** Fra Androids delingsmeny åpner Bilkjøpsguiden modellforslag fra lenken. På iOS velger brukeren Bilkjøpsguiden, lagrer lenken og åpner appen for å se forslaget. Appen sammenholder lenken med katalogen lokalt. Ved signering registreres utvidelsens bundle-ID `no.bilkjopsguide.app.car-share` og App Group `group.no.bilkjopsguide.app` aktiveres i profilene for begge målene. Den signerte utvidelsen testes fra Safaris delingsmeny før distribusjon.

## Bygg lokalt

Kjør fra roten av `nybilguide`. Bruk Node.js 22.13 eller nyere. `BILGUIDE_PUBLIC_ORIGIN` kan overstyre standarddomenet med en HTTPS-adresse til tilsvarende katalog-API. Sett den til tom streng for en utgave som fungerer med katalogen fra pakken.

### iPhone og iPad

Bruk Xcode og XcodeGen. Minimum iOS og iPadOS 17.

```sh
npm run build:mobile
xcodegen generate --spec mobile/ios/project.yml --project mobile/ios
open mobile/ios/Bilkjopsguide.xcodeproj
```

Velg en eksisterende simulator eller en tilkoblet enhet. Ordningen `Bilkjopsguide` tester søk, filtre, varianter, sammenligning, eierkostnadsutkast, Bilvelger og lagrede søk. Kjør med `-parallel-testing-enabled NO` hvis simulatoren skal gjenbrukes uten kloning. Gjenta mobilbygget før du bygger i Xcode etter endring av katalogen eller mobilgrensesnittet.

For en butikkversjon velger du utgiverens Team under Signing & Capabilities og **Product → Archive**. Bruk bundle-ID fra butikkoppføringen og oppdater prosjektspesifikasjonen hvis den avviker fra `no.bilkjopsguide.app`.

### Android

Bruk JDK 17, Android SDK 36 og plattformens build-tools. Appen støtter Android 9 (API 28) og nyere. Gradle bygger katalogen automatisk.

```sh
cd mobile/android
./gradlew assembleDebug lintDebug
./gradlew bundleRelease
```

`assembleDebug` lager en installerbar test-APK. `bundleRelease` lager en butikkpakke, usignert når signeringsvariablene mangler. For opplasting må byggmiljøet ha `BILGUIDE_KEYSTORE`, `BILGUIDE_STORE_PASSWORD`, `BILGUIDE_KEY_ALIAS` og `BILGUIDE_KEY_PASSWORD` fra utgiverens opplastingsnøkkel. Hold nøkkel og passord utenfor prosjektmappen og ZIP-filen.

Fra prosjektroten kan du kjøre kjøpsflyten på Bilkjøpsguidens Android-emulator etter `assembleDebug`. Testen bruker testdata på emulatoren og skriver skjermbilder til `mobile/generated/qa`. Bruk seriellnummeret fra `adb devices`.

```sh
BILGUIDE_ANDROID_TEST_SERIAL=emulator-5554 node mobile/qa/android-flow.cjs
```

### Kontroller utgaven

- Kaldstart i flymodus. Åpne en bil, sammenlign den med en annen, lagre et prøvekjøringsnotat og sjekk at det finnes etter omstart.
- Åpne eierkostnad fra sammenligningen. Endre eiertid, kjørelengde og lademiks for hele gruppen. Sjekk at eget tilbud bare brukes for den tilhørende varianten.
- Eksporter en kopi med og uten notater. Importer filen på nett og kontroller både eksisterende notater og varianter ute av katalogen.
- Åpne appen fra snarvei, prøv deling, og åpne kalenderutkastet. Kontroller at kalenderen lar deg endre tidspunkt og avbryte.
- Sammenlign en bil med og uten aktiv kampanje. Sjekk at ukjente verdier vises åpent og at eierkostnad ber om manglende forbruk.
- Test stor tekst, skjermleser, smal skjerm og nettbrett. Test HTTPS-oppdatering etter å ha publisert en nyere katalog enn den i appen.

### Brukertest på fysisk enhet

Bruk [oppgavene og resultatskjemaet](qa/brukertest-kjopsflyt.md) for å teste søk, Bilvelger, variantbilder, lånesammenligning og lagrede tilbud.

Bruk egen testdata på én fysisk iPhone og én fysisk Android-telefon. Be en førstegangskjøper finne en bil innen 450 000 kr, justere et filter uten treff, sammenligne to eksakte varianter og lagre et tilbud med vinterhjul. Be deltakeren lese forventet og forsiktig månedsbeløp høyt, lukke appen og finne kladden igjen. Kjør samme oppgave med VoiceOver og TalkBack. Registrer hvor oppgaven stoppet, tid til lagret tilbud, antall ganger brukeren trengte hjelp og det skjermleseren leste ved feilen. Bestått krever at deltakeren finner igjen både riktig variant og tilbud uten veiledning, og at stil og fokus fungerer med stor tekst og mørk modus.

## Klargjør butikkene

Bilkjøpsguiden er opprettet som et utkast under Enkelflyt AS i [App Store Connect](https://appstoreconnect.apple.com/apps/6852797374/distribution/ios/version/inflight) og [Google Play Console](https://play.google.com/console/u/0/developers/7702734588866713613/app/4975305503923193013/app-dashboard). Bundle-ID og pakkenavn er `no.bilkjopsguide.app` på begge plattformer.

Butikktekster, gjennomgangsnotater og status ligger i [Butikktekster](store/Butikktekster.md). Ikon, grafikk og testbygg ligger sammen med [lokale utgivelsesfiler](generated/lansering-2/). Kildegrafikken for Google Play ligger i [store](store/).

Før innsending må utgiver bekrefte app-ID, konto, signering, supportkontakt, personvernopplysninger basert på produksjonsloggene og hvilke land appen skal være tilgjengelig i. Bruk skjermbilder fra riktig butikkformat. Google Play kan kreve lukket testing før produksjon for nye personlige utviklerkontoer. Se [Apple om innsending](https://developer.apple.com/app-store/review/), [Apples skjermbildestørrelser](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications), [Google Plays API-krav](https://support.google.com/googleplay/android-developer/answer/11926878), [Google Plays datasikkerhet](https://support.google.com/googleplay/android-developer/answer/10787469) og [Google Plays testkrav](https://support.google.com/googleplay/android-developer/answer/14151465).
