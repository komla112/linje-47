# Bilkjøpsguiden

Norsk nybilguide med filtrert modelloversikt, variantbaserte bilsider, favoritter, sammenligning, priser, kampanjer, billånskalkulator, kjøpsguide og nyheter. Bilvariantene bruker samme felter og enheter på nettsiden og i mobilappene.

## Åpne prosjektet lokalt

Bruk Node.js 22.13 eller nyere.

~~~sh
npm start
~~~

- Nettsiden åpnes på [127.0.0.1:4311](http://127.0.0.1:4311/).
- Redigeringspanelet åpnes på [127.0.0.1:4311/studio/](http://127.0.0.1:4311/studio/). Oppdater en oppføring, lagre som utkast og velg **Bygg nettsiden** når endringene er klare.
- Kjør **npm run build** for statiske sider i **dist/**, eller **node offline.mjs Bilkjopsguide.html** for en interaktiv forhåndsvisning som kan åpnes direkte i nettleseren.

## Finn nye modeller og varianter

Kjør `npm run catalog:scan` for å finne endringer i norske prislister, importørenes modellmenyer, forhandlerutvalg og bilnyheter. Les [reglene for markedskontroll](research/Markedskontroll.md) og resultatene i `.market-review/report.json`. Skanneren endrer ingen oppføringer. Bruk `npm run catalog:review` i tillegg for OFV, prisstatus og kampanjeutløp.

I biloversikten kan du velge **Kinesiske elbilmerker**, **Kommende biler** og **Alle varianter**. Oppføringer uten norsk pris har `price: null` og holdes utenfor maksprisfilteret.

## Kjøpsreisen og appen

[Bilkjøpsguiden for iOS og Android](mobile/README.md) har egne mobilskjermer, delingsmeny, snarveier og kalender. Appene bruker katalogen, bilvelgeren og eierkostnadsmodellen fra dette prosjektet.

- **Bilvelger** bruker kravene dine til å finne relevante modeller. Hvert treff viser én variant per modell. Ved et fast budsjett vises biler med referansepris i listen over opplysninger som må avklares.
- **Vintertest** i menyen åpner en søkbar oversikt med modellbilder, vinterrekkevidde, ladetid og kilder. Fra samme side kan du legge matchede varianter til sammenligning. **Fremhev på bilkort** i biloversikten viser valgt egenskap uten å endre søk eller sortering. [Les om vinterdataene](research/Vintertester.md).
- **Lagret** samler favoritter, lagrede søk og snarveien til siste beregning på nettsiden. Bruk **Lagre søket** i biloversikten for å åpne de samme filtrene senere. På lagrede biler kan du notere prøvekjøring og lagre et skriftlig tilbud. En gyldig kontantpris kan brukes i eierkostnaden med ordinær finansiering. Opplysningene lagres i nettleseren.
- **Prisstatus** følger bilen fra søkeresultat til sammenligning og kalkulator. Velg **Kun priser sjekket hos bilmerket** når du vil bruke kun den aktive prisen som er bekreftet mot produsenten eller importøren. Forvent endringer i levering, lagerstatus og tilvalg.
- **Sammenligning** kan ta de valgte bilvariantene direkte videre til **Eierkostnad**. Du ser gjennomsnittlig eierkostnad, betaling ved kjøp og det som går ut av kontoen per måned. Ved et kampanjelån kan du legge inn gebyrene som mangler. Startsatsene er redigerbare regneeksempler. For en ladbar hybrid fyller du inn eget forbruk for kjøring på strøm og drivstoff.
- **Billån** kan sammenligne ordinært lån og kampanjelån med egne priser, egenkapital og løpetid. Totalsammenligningen vises når gebyrene for begge lån er kjent. Ved en utløpt kampanjelenke kan du bruke kalkulatoren med egne vilkår.
- **Lading** i eierkostnaden kan beregnes med egen hjemmepris, pris borte og andel strøm ladet borte. Andelen gjelder energimengden som lades, slik at kalkulatoren kan regne ut en gjennomsnittspris per kWh.
- **Mobilappene for iOS og Android** leveres som egne apper. De har en innebygget katalog og åpner kjøpsverktøyene også ved nettutfall.
- HTML-filen for lokal forhåndsvisning kan åpnes direkte og inneholder en kopi av katalogen fra bygget.

Kildekatalogen og prosjektpakken for nettutgaven inneholder bilder med registrert publiseringsgrunnlag.

Metodikk for kostnadspostene er beskrevet hos [Opplysningsrådet for veitrafikken](https://ofv.no/aktuelt/ofvs-kalkyle-for-2026-hva-koster-det-egentlig-a-eie-en-ny-bil-i-norge) og [NAF](https://www.naf.no/bilhold/kostnader/hva-koster-det-a-eie-bil).

## Automatisk publisering på Cloudflare

GitHub kjører testene og bygger nettsiden ved endringer i **main**. Når Cloudflare-tilgangen er konfigurert, publiserer samme arbeidsflyt til **bilkjopsguide-nett**. Den offentlige utgaven leser katalogen fra Git. Katalogendringer følger neste publisering.

1. I GitHub, åpne **Settings → Secrets and variables → Actions**. Legg inn Cloudflare-kontoens ID som variabelen **CLOUDFLARE_ACCOUNT_ID**, og bruk **CLOUDFLARE_API_TOKEN** som navn på hemmeligheten med tilgang til publisering av Workers på den kontoen.
2. På neste push til **main** kjører **Build and deploy**. Den kan også startes fra **Actions** på GitHub. Se adressen i publiseringsloggen.
3. Verifiser den publiserte utgaven med **npm run cloudflare:smoke -- https://din-worker-adresse**. På Cloudflare kan du knytte Worker til et eget domene.

Se den offisielle veiledningen for [Cloudflare Workers med GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/).

## Google Search og Bing

Den foretrukne adressen er `https://bilkjopsguiden.no`. Nettstedet bygger `/sitemap.xml` og `/sidekart/` fra de samme offentlige sidene som leveres i HTML. Ved publisering i D1 får sidekartene automatisk med nye publiserte artikler og bilvarianter. Arbeidsadresser for filtre, lagrede biler og utfylte beregninger holdes utenfor søkeindeksen.

Send [det offentlige XML-sidekartet](https://bilkjopsguiden.no/sitemap.xml) i [Google Search Console](https://search.google.com/search-console/) og [Bing Webmaster Tools](https://www.bing.com/webmasters/). `robots.txt` peker også til sidekartet. Den offentlige IndexNow-verifiseringsfilen ligger i `public/`. Ved senere oppdateringer kan de endrede adressene varsles gjennom [IndexNow](https://www.indexnow.org/documentation). Følg indekseringsstatusen i søkemotorenes verktøy.

## Redaktørutgave på Cloudflare

Cloudflare versjonen bruker Workers til å levere nettsidene, Static Assets til stil, bilder og skript, D1 til katalog og utkast, og Access til redaktørinnlogging. Når en redaktør publiserer, oppdateres nettstedet og katalogens API fra D1 uten ny utrulling av kode.

### Prøvemiljø før åpning

1. Kjør **npm install** og logg inn med **npx wrangler login**. Prosjektets kompatibilitetsdato er 9. juli 2026 med Wrangler 4.107.1.
2. Opprett **bilkjopsguide-staging** med **npx wrangler d1 create bilkjopsguide-staging**. Fyll inn returverdien for **database_id** i **env.staging** i **wrangler.jsonc**. Opprett en egen database ved produksjonsoppsett.
3. Legg en Access-applikasjon på **/studio** og **/studio/** med understiene på prøvedomenet. Gi de aktuelle redaktørene tilgang. Under **env.staging.vars**, fyll inn **ACCESS_TEAM** med teamnavnet foran **.cloudflareaccess.com** og **ACCESS_AUDIENCE** med applikasjonens AUD-verdi. Worker validerer tilgangen også på alternative adresser.
4. Kjør **npm run cloudflare:check -- --env staging**. Når prøveadressen er klar, kjør **npm run cloudflare:deploy:staging** og koble prøvedomenet til prøvemiljøets Worker.
5. Kjør **npm run cloudflare:smoke -- https://prøvedomenet-ditt.no --expect-noindex**. Logg inn på prøvemiljøets **/studio/**, lagre en artikkel som utkast og sjekk at den offentlige siden viser forrige versjon. Publiser prøveartikkelen og sjekk artikkelen og katalog-API-et.
6. Test bilvelger og sammenligning på prøveadressen. Bruk egne installasjonsbygg til å teste mobilappene på iPhone og Android. Dokumenter hva som er testet i **Prosjektmal.md**. For produksjon fyller du tilsvarende inn rotfeltene i **wrangler.jsonc** og kjører **npm run cloudflare:deploy** når domenet skal åpnes.

Til lokal Cloudflare simulering kan du kjøre **npm run cloudflare:local**. Den lokale Node editoren fra **npm start** kan brukes uten Cloudflare konto.

Offisielle veiledninger for [Workers med statiske filer](https://developers.cloudflare.com/workers/static-assets/), [miljøer i Wrangler](https://developers.cloudflare.com/workers/wrangler/environments/), [D1-oppsett](https://developers.cloudflare.com/d1/get-started/) og [validering av tilgang med Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/).

## Arbeidsflyt for redaktøren

- **Biler** gir deg ett skjema per variant med pris, tekniske data, service, kilder og lenke til merket. Huk av for kildekontroll når grunnprisen er sjekket hos produsent eller importør. Oppfølgingsfilteret viser grunnpriser uten bekreftelse, utløpte grunnpriser og oppføringer over 30 dager gamle.
- **Importer bilvarianter** under Biler tar en JSON-fil med `version: 1` og en `cars`-liste i samme format som katalogen. Redaktøren får se antall nye varianter før import. Serveren validerer hele utkastet, og eksisterende varianter identifiseres med sin unike adresse. Publisering skjer med den vanlige publiseringsknappen etter kontroll av utkastet.
- **Kampanjer** knyttes til den aktuelle varianten. Registrer start og slutt, kilde, vilkår og separat bilpris ved kampanjelån. Tilbud vises som aktive fram til og med sluttdagen i norsk tid.
- **Nyheter** har kategori, ingress, brødtekst, bilde, kilder og relevante biler. Lag et utkast for bekreftede nye elbilmodeller og vesentlig ny bilinformasjon. Saker som skal vises på nettsiden krever minst én navngitt kilde med HTTPS-lenke. [Redaksjonell regel for nyheter](research/Markedskontroll.md#fast-nyhetsregel).
- **Bilder** kan lastes opp fra bil- eller artikkelskjemaet. I Cloudflare velger redaktøren publiseringsgrunnlag, og oppgir en referanse ved lisens eller skriftlig tillatelse. Bildet må være knyttet til publisert innhold for å vises offentlig.
- **Grunnkatalogens bilder** har dokumentert bruksrett i **content/media-approvals.json**. Registrer grunnlaget der for nye bilder i Git, eller last opp bilder med godkjenning i redaktørpanelet. Modeller uten godkjent bilde vises med tekniske data.

Ved første oppstart vises kildekatalogen. Etter første publisering leses innholdet fra D1, slik at en vanlig kodeutrulling beholder redaktørens oppdateringer. Bruk importen i redaktørpanelet når nye varianter fra kildekatalogen skal inn i en eksisterende publisering.

Bruk **npm run catalog:review** for å kontrollere modellene i kildekatalogen mot OFVs registreringsliste i **content/market-coverage.json**. Rapporten viser manglende modeller, prisstatus, aktive tilbud og uavklarte bilder. Kjør **node scripts/catalog-review.mjs --json** for oppfølgingslisten med kilder og modelladresser. Oppdater markedskontrollen når en ny sammenlignbar månedsoversikt er publisert. Full markedsdekning måles mot variantutvalget hos merkene som selger nye personbiler i Norge.

### Sikkerhetskopi og tilbakeføring

Før en endring i databasen får du en gjenopprettingsreferanse med **npx wrangler d1 time-travel info DB**. Registrer også gjeldende Worker-versjon i Cloudflare. Bruk **npx wrangler d1 export DB --remote --output backup.sql** for en SQL-eksport når du trenger en egen kopi.

Ved kodefeil kan du velge en tidligere Worker-versjon i Cloudflare. Ved behov for å tilbakeføre katalog og bilder, øv på D1 Time Travel i prøvedatabasen først. En gjenoppretting overskriver endringer etter det valgte tidspunktet. Se [tilbakeføring av Worker](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) og [gjenoppretting i D1](https://developers.cloudflare.com/d1/reference/time-travel/).

## Katalog til nettside og app

| Ressurs | Innhold |
| --- | --- |
| **/api/v1/catalog.json** | Bilvarianter, daterte kampanjer og publiserte artikler |
| **/api/v1/schema.json** | Feltnavn, typer og måleenheter |
| **public/specs.js** | Felles rekkefølge, grupper og etikettnavn |
| **content/catalog.json** | Katalog til første oppstart og lokal redigering |
| **migrations/** | D1 skjema som brukes ved utrulling |

Én variant har én stabil ID. Kampanjer og relaterte artikler viser til ID-en. Priser er NOK, renter er prosentverdier, og datoer bruker ISO-format. **null** brukes når en måleverdi mangler eller ikke er relevant. **price** er registrert grunnpris, mens en aktiv priskampanje kan overstyre den fram til sluttdagen. Bruk den separate finansieringsprisen fra et rentetilbud når den er oppgitt.

Under **Filtre → Serviceintervall** kan du bruke hurtigvalg, skrive egne grenser for tid og kjørelengde eller velge type serviceplan. Bilkortene fremhever intervallet når du filtrerer eller sorterer på service. I appen viser **Sammenlign → Service** intervall og kilde for hver valgt variant.

Oppgi servicekilden sammen med dokumenterte grenser. Bruk servicemerknaden til å forklare avvik for første ettersyn eller kilde fra et annet marked. Oppgi type serviceplan for behovsstyrt eller oppgavebasert vedlikehold. Når opplysningene mangler, viser guiden **Ikke bekreftet**.

## Verifisering

**npm test** kontrollerer søk, datakontrakt, kampanjeutløp, finansiering, utkast, bildeopplasting og publisering. Beregningene testes med egne scenarioer for manglende tall og restgjeld. Worker-testene kjører samme SQL som Cloudflare mot SQLite og verifiserer Access-signaturer med en lokal testnøkkel. **npm run cloudflare:check** kontrollerer at Wrangler kan pakke Worker, D1-bindingen og filene. For HTTP-kontrollen lokalt kan du kjøre **npm run cloudflare:local -- --port 4316** og deretter **npm run cloudflare:smoke**.
