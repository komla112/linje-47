# Vedlikehold av Bilkjøpsguide

Ved utvidelse av bilkatalogen skal du følge [reglene for markedskontroll](research/Markedskontroll.md). Kjør `npm run catalog:scan` når du har nettilgang. Les også rapporterte kildefeil og sammenlign med norske prislister, konfiguratorer og lagerbiler. Gjennomgå nye merker og varianter i alle prisklasser. Nyhetssaker og registreringstall er tips som må undersøkes.

Lag en nyhetssak når en ny elbilmodell med relevans for norske kjøpere bekreftes, eller når vesentlig ny bilinformasjon legges inn, for eksempel nye vintertestresultater. Opprett saken under **Nyheter** i samme oppdatering og følg [regelen for kilder og bruksrett](research/Markedskontroll.md#fast-nyhetsregel). Brukeren har gitt nyhetsvakten tillatelse til å publisere ferdige, kildekontrollerte nyhetssaker direkte på bilkjopsguiden.no. Git-push krever egen, konkret tillatelse.

Bevar stabile ID-er, utstyr, bilder med dokumentert bruksrett, tilknyttede tilbud og pågående redaktørarbeid. Kontroller navnevarianter før du oppretter nye biler. Bruk kun produsent- eller forhandlerbekreftede priser som verifiserte. Hold norsk pris åpen når den mangler.

Etter endringer skal du kontrollere `npm run catalog:review`, `npm test`, `npm run build` og oppdatere den lokale HTML-guiden og prosjektpakken dersom de finnes i mappen over. Utelat hemmeligheter, utkast, Git-metadata og byggemapper fra pakken. Markedsskanneren lager bare en rapport.
