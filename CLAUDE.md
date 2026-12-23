# Jasmin Laser Ontharing — projectafspraken

- Dit is de technische Fase 3-ontwikkelversie. Behoud de bestaande 12 canonieke URL's, relevante SEO, prijsgegevens en goedgekeurde inhoud. Geen productiepush of DNS-wijziging zonder afzonderlijke toestemming.
- Lees README.md en TESTRESULTATEN.md voor de actuele werkwijze en openstaande controles. De oorspronkelijke projectbackup bevat de eerdere ontwikkel-instructies.
- Ontwikkel via `npm ci`, `npm run build`, `npm test` en `npm run preview`. Bekijk de site via localhost, niet via `file:///`. `dist` is de publicatie-output; Cloudflare Functions blijven in de root onder `functions/`.
- Gebruik Tailwind via de lokaal gecompileerde CSS (niet de Play CDN), lokale lettertypen en het bestaande logo in `Brand_asset/`. Geen geheimen in frontendcode, commits of logs.
- Het formulier is standaard uitgeschakeld. Activeer alleen na verificatie van privacybeleid, Turnstile, mailconfiguratie en echte aflevertests in een aparte preview. Bevestig geen afspraak of verzending zonder bewijs.
- Bewaar de warme merkidentiteit, leesbare typografie, duidelijke navigatie en rustige, toegankelijke interactie. Test mobiel, tablet en desktop en toetsenbord. Vermijd generieke placeholders en onbevestigde foto's, reviews, prijzen of medische claims.
- Gebruik een aparte branch voor nieuw werk en voer na elke relevante wijziging opnieuw build en tests uit. De integrale premium redesign komt in de volgende fase.
