# Jasmin Laser Ontharing

## Lokaal ontwikkelen

Gebruik Node.js 22 en voer vanuit de repository-root uit:

```sh
npm ci
npm test
npm run build
npm run preview
```

Open http://127.0.0.1:3000. De uitvoer staat in `dist/`. De lokale statische preview simuleert een gesloten formulier. De Pages Function staat in `functions/api/intake.js`.

## Cloudflare Pages

Bestaand project: `jasmin-laser-ontharing`, repository `CrispySoupp/Jasmin-laser-ontharing`, productiebranch `main`. Terugvalcommit: `364a4db96b4d41c637cd590f96dfa12d4efaf76a`.

Voor een aparte Git-branch-preview: projectroot repository-root (leeg), build command `npm run build`, build output `dist` en Node.js 22. Gebruik de bestaande Git-koppeling. Productie wordt pas gemerged na een geslaagde preview en goedgekeurd privacybeleid.

## Resend en Turnstile

Maak bij Resend een verzenddomein `mail.jasminlaserontharing.be` aan (bij voorkeur regio EU indien beschikbaar). Gebruik uitsluitend de door Resend opgegeven DKIM- en SPF/return-path-records voor het subdomein. Laat de bestaande MX-records, SPF, DKIM en DMARC van het hoofddomein intact; schakel inbound niet in. Maak een Sending access API-key beperkt tot het geverifieerde subdomein. Gebruik `Jasmin Laser Ontharing <intake@mail.jasminlaserontharing.be>` als afzender. De vaste ontvanger staat server-side in de Pages Function. Antwoorden gaan naar het door de aanvrager opgegeven e-mailadres.

Maak een Managed Turnstile-widget voor productiehostnamen `jasminlaserontharing.be` en `jasmin-laser-ontharing.pages.dev`. Voor een preview kan een afzonderlijke widget en API-key worden gebruikt; voeg de previewhostname toe. Bij Turnstile de hostname opgeven zonder scheme of pad. De server controleert token, hostname en action `intake`.

Configureer in het Cloudflare Pages-project onder Settings → Variables and secrets in beide omgevingen (Preview en Production):

| Naam | Type | Waarde |
|---|---|---|
| NODE_VERSION | Text | 22 |
| INTAKE_ENABLED | Text | true na privacygoedkeuring en configuratie |
| TURNSTILE_SITE_KEY | Text | sitekey van de widget |
| TURNSTILE_SECRET_KEY | Secret | secret van de widget |
| RESEND_API_KEY | Secret | beperkt tot verzenden vanaf verzenddomein |
| MAIL_FROM | Text | Jasmin Laser Ontharing <intake@mail.jasminlaserontharing.be> |
| SEND_CONFIRMATION_EMAIL | Text | false (de bevestiging verschijnt op het scherm) |

Voer geen sleutels in lokale bronbestanden, GitHub, screenshots of chat in. De functie retourneert uitsluitend de publieke Turnstile-sitekey als alle instellingen bestaan. Zonder configuratie of geldige spamcontrole is verzending gesloten. Een succesvolle respons vereist een message ID van Resend. De e-mail bevat een unieke referentie; controleer de daadwerkelijke aflevering in Resend en de zakelijke inbox. Het formulier geeft geen afspraakbevestiging.

## Privacygoedkeuring vóór publicatie

De pagina `privacybeleid.html` bevat de inrichting die de code uitvoert plus expliciete te bevestigen passages. Bevestig officiële bedrijfsnaam en ondernemingsnummer, verantwoordelijke contactpersoon, rechtsgrond en belangenafweging, mailboxprovider en eventuele andere verwerkers, verwerkersovereenkomsten en doorgiftewaarborgen, bewaartermijnen, cookies/analytics en technische logging. Vervang de te bevestigen passages door definitieve informatie en verwijder daarna de noindex. Voeg de definitieve privacy-URL toe aan de sitemap.

Bronnen: [Resend Cloudflare DNS](https://resend.com/docs/guides/dns/cloudflare), [Resend API-key rechten](https://resend.com/docs/dashboard/api-keys/permissions), [Turnstile hostnames](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/), [AVG art. 13](https://eur-lex.europa.eu/eli/reg/2016/679/oj).

## Vóór productie

Controleer preview op homepage, prijzen, contact/intake, alle behandelingen, Mol, Pelt en Leopoldsburg, canonicals, sitemap en 404. Test de werkelijke verzending met een duidelijk gemarkeerde testaanvraag, controleer de ontvangen mail in de zakelijke inbox en Resend-status, en test een foutrespons. Publiceer vervolgens via de bestaande Git-workflow naar main. Volg de deployment en herhaal kerncontroles op het publieke domein.
