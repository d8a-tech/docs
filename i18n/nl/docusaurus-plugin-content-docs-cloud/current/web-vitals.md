---
title: Core Web Vitals
sidebar_position: 7
description: d8a.tech Cloud meet LCP, INP en CLS, plus FCP en TTFB, op echte paginaweergaven met de d8a.tech web tracker, en rapporteert ze op het 75e of 90e percentiel met de beoordelingen van Google.
---

# Core Web Vitals

d8a.tech Cloud meet hoe snel en stabiel je pagina's zijn voor echte bezoekers: de drie Core Web Vitals (LCP, INP en CLS) en twee diagnostische waarden (FCP en TTFB). De waarden komen uit de paginaweergaven van je eigen bezoekers, niet uit een labtest, en worden beoordeeld met de drempels van Google.

:::info Alleen Cloud, d8a-protocol
Core Web Vitals maken deel uit van elk [d8a.tech Cloud](https://app.d8a.tech)-abonnement, zonder extra kosten, voor properties op het d8a-protocol met de uitgebreide web tracker, `wtx.min.js`. Properties die GA4- of Matomo-hits verzamelen krijgen ze niet. Ze maken geen deel uit van self-hosted d8a.tech.
:::

## De vitals {#the-vitals}

| Vital | Meet | Goed | Slecht |
| --- | --- | --- | --- |
| Largest Contentful Paint (LCP) | Hoe lang het duurt voordat de hoofdinhoud verschijnt | tot 2,5 s | boven 4 s |
| Interaction to Next Paint (INP) | Hoe snel de pagina reageert wanneer bezoekers klikken, tikken of typen | tot 200 ms | boven 500 ms |
| Cumulative Layout Shift (CLS) | Hoeveel de pagina verschuift terwijl bezoekers lezen (een score zonder eenheid) | tot 0,1 | boven 0,25 |
| First Contentful Paint (FCP) | Hoe lang het duurt voordat er iets op de pagina verschijnt | tot 1,8 s | boven 3 s |
| Time to First Byte (TTFB) | Hoe lang de server erover doet om de pagina te beginnen te versturen | tot 800 ms | boven 1,8 s |

Waarden tussen goed en slecht kunnen beter. LCP, INP en CLS zijn de Core Web Vitals van Google. FCP en TTFB maken geen deel uit van de beoordeling van Google; ze helpen een trage LCP te verklaren. INP wordt alleen gemeten wanneer bezoekers klikken, tikken of typen.

## Hoe er wordt gemeten {#how-it-is-measured}

De uitgebreide web tracker meet met de open-sourcebibliotheek `web-vitals` van Google:

- Elke paginalading krijgt zijn eigen metingen. Routewijzigingen in single-page apps krijgen ook hun eigen metingen, in browsers die de Soft Navigation API ondersteunen.
- De waarden van elke navigatie worden maximaal drie keer als momentopname verstuurd: ongeveer 5 seconden nadat de navigatie begint, wanneer het tabblad wordt verborgen en wanneer de pagina wordt verlaten. De laatste bevat de definitieve INP en CLS.
- Wanneer de sessie sluit, wordt de laatste momentopname van elke navigatie gekoppeld aan zijn `page_view`.
- Alleen de origin en het pad van de pagina worden verstuurd, nooit de querystring of het fragment.
- Er wordt niets in de browser opgeslagen. Momentopnamen zijn annotaties: ze worden nooit events in je rapporten en veranderen nooit sessies, betrokkenheidstijd of aantallen events.

## Eventkolommen {#event-columns}

De waarden worden weggeschreven naar zes kolommen op de `page_view` waaraan elke navigatie is gekoppeld. Ze zijn leeg op andere events en waar een vital niet is gemeten, zodat een gemeten `0` (gebruikelijk bij CLS) te onderscheiden blijft van geen meting.

| Kolom | Waarde |
| --- | --- |
| `web_vitals_lcp` | Largest Contentful Paint, in milliseconden |
| `web_vitals_inp` | Interaction to Next Paint, in milliseconden |
| `web_vitals_cls` | Cumulative Layout Shift, een score |
| `web_vitals_fcp` | First Contentful Paint, in milliseconden |
| `web_vitals_ttfb` | Time to First Byte, in milliseconden |
| `web_vitals_navigation_type` | `navigate`, `reload`, `back-forward`, `prerender`, `restore` of `soft-navigation` (een routewijziging) |

Bij Cloud Warehouse worden de kolommen weggeschreven naar de events in je eigen BigQuery of ClickHouse.

## Het tabblad Web vitals {#the-web-vitals-tab}

In Cloud Dashboard toont **Dashboard → Web vitals**:

- een kaart per vital, op het 75e percentiel (het percentiel van de beoordeling van Google) of het 90e, dat je traagste bezoekers laat zien;
- de beoordelingen van de geselecteerde vital (goed, kan beter, slecht) en het aantal metingen, met het percentage van de paginaweergaven dat ze dekken. Paginaweergaven zonder metingen hebben geen navigatietype en tellen daarom mee bij paginaladingen, waardoor dat percentage lager kan uitvallen; voor routewisselingen is er geen percentage;
- het verloop in de tijd, met de drempels voor goed en slecht als lijnen;
- **Waar verbetering loont**: rijen gegroepeerd op de beoordeling van hun percentiel, te beginnen met slecht, met de meest gemeten rijen eerst in elke groep, uitgesplitst naar paginapad, apparaat, browser, land of navigatietype. Rijen met minder dan 100 metingen worden gemarkeerd als kleine steekproef en kunnen worden verborgen;
- paginaladingen, routewijzigingen of beide, en een vergelijking met een eerdere periode.

Vraag AI en de [MCP-connector](/articles/mcp) bevragen dezelfde percentielen, percentages en aantallen metingen, bijvoorbeeld "Welke pagina's hebben deze maand een slechte LCP op mobiel?".

## Beperkingen {#limits}

- CLS bestaat alleen in browsers op basis van Chromium. LCP en INP worden ook gemeten in Firefox en, sinds 26.2, Safari.
- Pagina's die uit de back-forward cache worden hersteld, worden niet gemeten.
- Routewijzigingen hebben geen TTFB. In browsers zonder de Soft Navigation API tellen de INP en CLS van een single-page app op bij de navigatie die de pagina heeft geladen.
- Een momentopname die binnenkomt nadat zijn sessie is gesloten, bijvoorbeeld van een tabblad dat langer openstond dan de sessietime-out, wordt weggegooid; de eerdere momentopname blijft behouden.
- De verstuurde URL is de origin en het pad van de browser, niet de `page_location` van de tracker. Als je site `page_location` overschrijft, bijvoorbeeld om persoonsgegevens uit paden te verwijderen, wordt het oorspronkelijke pad toch met de vitals verstuurd, en momentopnamen waarvan het pad afwijkt van de paginaweergave worden mogelijk niet gekoppeld.
- Een sessie bewaart een beperkt aantal annotaties, gedeeld met botdetectie, dat groeit met zijn gewone hits. Daarboven worden latere momentopnamen weggegooid.
