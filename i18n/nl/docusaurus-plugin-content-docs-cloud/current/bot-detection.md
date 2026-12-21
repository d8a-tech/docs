---
title: Bot- en agentdetectie
sidebar_position: 6
description: d8a.tech Cloud labelt elke sessie als mens, AI-agent of bot, met de naam van de client, een betrouwbaarheid, hoe de naam is vastgesteld en het bewijs achter het oordeel.
---

# Bot- en agentdetectie

d8a.tech Cloud labelt elke sessie met wie haar aanstuurde: een persoon, een AI-agent die namens een persoon handelt, of een bot. Elke sessie krijgt ook de naam van de client wanneer het bewijs er een aanwijst, een betrouwbaarheid, hoe de naam is vastgesteld en de redenen achter het oordeel.

:::info Alleen Cloud
Bot- en agentdetectie maakt deel uit van elk [d8a.tech Cloud](https://app.d8a.tech)-abonnement, zonder extra kosten: Cloud Dashboard en Cloud Warehouse (je eigen BigQuery of ClickHouse). Het maakt nog geen deel uit van self-hosted d8a.tech. De open-source pipeline markeert alleen bots die hij aan de user agent herkent: `device_category` is `bot`, met de naam van de bot in `device_mobile_brand_name`.
:::

:::tip Beste nauwkeurigheid
Gebruik het d8a-protocol met de uitgebreide web tracker, `wtx.min.js`. Die voegt het browserbewijs toe dat gescripte browsers en AI-browserassistenten betrapt. Met GA4- of Matomo-tracking geldt alleen het serverbewijs, dus de nauwkeurigheid is lager. Voor de volledigste data in je eigen warehouse combineer je de uitgebreide tracker met Cloud Warehouse, bijvoorbeeld naar BigQuery.
:::

Het labelt sessies. Het blokkeert, controleert of vertraagt niemand, en niemand krijgt een CAPTCHA te zien.

## Actortypes {#actor-types}

| Type | Betekenis | Voorbeelden |
| --- | --- | --- |
| `human` | Een persoon in een browser, of een sessie zonder voldoende bewijs van automatisering. | Menselijke invoer (gemiddelde betrouwbaarheid); geen bewijs in welke richting dan ook (lage betrouwbaarheid) |
| `agent` | Een assistent die voor één persoon handelt: hij heeft de pagina opgehaald of bezocht omdat iemand erom vroeg. | `ChatGPT-User`, `Claude-User`, `Perplexity-User`, `MistralAI-User`, Gemini Deep Research, NotebookLM, Claude in Chrome |
| `bot` | Automatisering zonder persoon die op het antwoord wacht. | Googlebot, Bingbot, GPTBot, ClaudeBot, PerplexityBot, CCBot, linkvoorbeelden, headless en gescripte browsers |

Een sessie met het label `human` en betrouwbaarheid `low` is een sessie zonder bewijs in welke richting dan ook. Het is geen geverifieerde persoon.

## Sessiekolommen {#session-columns}

Detectie voegt zes sessiekolommen toe. In Cloud Dashboard zijn ze beschikbaar als dimensies in het dashboard, in Vraag AI en via de [MCP-connector](/articles/mcp). Bij Cloud Warehouse worden ze onder dezelfde namen weggeschreven naar de sessies in je eigen BigQuery of ClickHouse.

| Kolom | Waarden |
| --- | --- |
| `session_actor_type` | `human`, `agent` of `bot`. Leeg voor sessies die zijn vastgelegd voordat detectie bestond. |
| `session_actor_category` | De functie van de agent of bot, wanneer het bewijs er een ondersteunt: `search_crawler`, `seo_crawler`, `social_preview`, `ai_crawler`, `ai_search`, `user_requested_fetch`, `browser_assistant`, `automated_browser`. |
| `session_actor_name` | De benoemde client, zoals `Googlebot`, `GPTBot`, `ChatGPT-User` of `Claude in Chrome`. Leeg wanneer het bewijs geen client noemt. |
| `session_actor_confidence` | `low`, `medium` of `high`: hoe sterk het bewijs voor het actortype is. Het is een niveau, geen percentage, en het zegt niets over de naam. |
| `session_actor_identification_method` | Hoe de naam is vastgesteld: `declared` (de client noemde zichzelf, niet geverifieerd), `ip` (het gepubliceerde adresbereik van de client en zijn claim in hetzelfde verzoek), `signature` (een Web Bot Auth-handtekening op het verzoek, geverifieerd met de gepubliceerde sleutel van de operator) of `inferred` (een clientspecifieke markering die in de browser is gezien). Leeg wanneer er geen naam is. |
| `session_actor_reasons` | Het bewijs achter het actortype, in een vaste volgorde: `self_declared`, `verified_crawler_ip`, `verified_signature`, `browser_agent_marker`, `automation_tools`, `automated_input`, `inconsistent_browser`, `suspicious_environment`, `hosting_network`, `human_like_input`. De identificatiemethode verklaart alleen een naam; redenen verklaren elk oordeel, ook voor sessies zonder naam. |

## Hoe een sessie wordt geclassificeerd {#how-a-session-is-classified}

Bewijs wordt voor elke hit op de server verzameld, en in de browser wanneer de site de uitgebreide tracker gebruikt. Het wordt gecombineerd wanneer de sessie sluit.

### Op de server {#on-the-server}

Dit werkt met elke tracking: de d8a.tech web tracker, GA4-tags of Matomo-tracking.

- **User agent.** Clients die zichzelf noemen, worden herkend door de apparaatdetector en een samengestelde lijst van crawlers, AI-fetchers en assistenten. Een benoemde client is `declared`, met betrouwbaarheid `medium`. Andere gedetecteerde bots en Headless Chrome zijn generieke automatisering (`medium`).
- **Gepubliceerde IP-bereiken.** Sommige operators publiceren de adresbereiken die hun clients gebruiken. Wanneer een client een naam claimt en hetzelfde verzoek uit het bereik van die operator komt, wordt de naam geverifieerd via IP (`ip`, betrouwbaarheid `high`, reden `verified_crawler_ip`).
- **Handtekeningen op verzoeken.** Agents die hun verzoeken ondertekenen met Web Bot Auth (RFC 9421 HTTP Message Signatures) worden geverifieerd met de gepubliceerde sleutels van de operator: ChatGPT agent en Google-Agent, beide `agent` met categorie `browser_assistant`. Een geverifieerde handtekening geeft de methode `signature`, betrouwbaarheid `high` en de reden `verified_signature`. Ze bewijst dat de operator binnen de geldigheidsduur van de handtekening een verzoek aan de trackinghost heeft ondertekend; ze is niet gebonden aan een property of een event.
- **Hostingnetwerken.** Een clientadres in een hostingnetwerk is een zwak signaal (`hosting_network`). Zie [Zwakke signalen](#weak-signals).

| Operator | Clients die via IP kunnen worden geverifieerd |
| --- | --- |
| Google | Googlebot |
| OpenAI | GPTBot, OAI-SearchBot, ChatGPT-User |
| Perplexity | PerplexityBot, Perplexity-User |
| Common Crawl | CCBot |

Sommige clients blijven alleen `declared`. Anthropic publiceert één bereik voor ClaudeBot, Claude-User en Claude-SearchBot samen, dus een adres daarin kan niet bevestigen welke client een hit heeft verstuurd. De gepubliceerde lijst van Bing is verouderd. Bereiken van cloudproviders (AWS, Google Cloud, Azure en andere) worden niet gebruikt, omdat daar echte gebruikers en applicaties van klanten in zitten.

### In de browser {#in-the-browser}

Browserbewijs vereist de uitgebreide web tracker, `wtx.min.js`. Dat is de [d8a.tech web tracker](/articles/sources/web-tracker/) met botsignalen erbij, geserveerd vanaf het trackingendpoint van je property op `/d/wtx.min.js`, naast `wt.min.js`. Het is de standaard in de installatiesnippet van d8a.tech Cloud ("Gehost in de EU, met botdetectie").

- **Automatiseringstools** (`automation_tools`, `bot`, `high`): `navigator.webdriver`, het merk `HeadlessChrome`, en de globals en pagina-events die Playwright, Puppeteer en Selenium achterlaten.
- **AI-browserassistenten** (`browser_agent_marker`, `agent`): de overlay die een assistent tekent terwijl hij de browser bestuurt, zoals die van Claude in Chrome. Betrouwbaarheid `medium`, of `high` wanneer dezelfde pagina ook toetsaanslagen korter dan 10 ms laat zien.
- **Geautomatiseerde invoer** (`automated_input`, `bot`, `medium`): vertrouwde toetsen die op machinesnelheid worden getypt, tenzij de toetsen naar een inlogveld gingen, waar wachtwoordmanagers zo snel typen.
- **Menselijke invoer** (`human_like_input`, `human`, `medium`): getypte of geplakte tekst, scrollen met wiel, touch of toetsenbord, of een vertrouwde klik na een echte aanloop met de aanwijzer.

### Zwakke signalen {#weak-signals}

Sommig bewijs komt te vaak voor bij echte bezoekers om op zichzelf iets te beslissen: een onwaarschijnlijk scherm, een softwarerenderer, geen fontstack, desktop-Chrome zonder plug-ins, een browser die zichzelf tegenspreekt (inclusief een Chrome-versie die zichzelf of het besturingssysteem tegenspreekt), en een clientadres in een hostingnetwerk. Elk signaal telt één keer. Twee verschillende zwakke signalen in één sessie maken er een `bot` van met betrouwbaarheid `low`, met de redenen `inconsistent_browser`, `suspicious_environment` of `hosting_network`. Eén alleen doet dat nooit, en zwakke signalen verhogen nooit de betrouwbaarheid van een ander oordeel.

### Beslissen {#deciding}

Wanneer een sessie meer dan één soort bewijs heeft, wint het meest specifieke:

1. Een benoemde client of een browserassistent.
2. Generieke automatisering.
3. Menselijke invoer.
4. Zwakke signalen.

Op hetzelfde niveau wint de hogere betrouwbaarheid, daarna verificatie via IP of handtekening. Automatiseringsbewijs van hetzelfde type verhoogt de betrouwbaarheid van een benoemde bot en voegt zijn redenen toe, zonder zijn naam, categorie of methode te veranderen. Een sessie zonder bewijs is `human` met betrouwbaarheid `low`.

Sommige signalen worden verzameld maar beslissen nooit op zichzelf over een oordeel, omdat echte bezoekers ze ook veroorzaken: een geopend DevTools-paneel, geplakte of gedicteerde tekst, browserextensies, ongebruikelijke hardware, afwijkingen in GPU of client hints, en attribuutnamen op de pagina (de eigen attributen van een site kunnen `selenium` of `webdriver` bevatten). Op zichzelf maken ze een sessie nooit tot bot of agent.

## Toestemming {#consent}

De uitgebreide tracker volgt de effectieve `analytics_storage`-toestemming van de tracker, inclusief updates vanuit gtag of de consent mode van GTM.

- **Verleend:** de volledige set signalen wordt verstuurd, binnen een budget per browsertabblad dat in `sessionStorage` wordt bijgehouden, zodat een lang bezoek niet op elke pagina signalen verstuurt.
- **Geweigerd of niet ingesteld:** alleen een beperkte, cookieloze set signalen wordt verstuurd. Er wordt niets in de browser opgeslagen: geen cookies, `sessionStorage` of `localStorage`. De user-agentstring, talen, tijdzone, hardwaredetails, schermgeometrie en fontlijsten worden niet verstuurd.

Botsignalen zijn annotaties: ze worden nooit events in je rapporten en verlengen nooit een sessie.

## De data gebruiken {#using-the-data}

- **Rapporten en funnels.** Voeg **Actortype** toe als dimensie of filter om mensen, agents en bots uit elkaar te houden. Splits uit naar **Actornaam** en **Identificatiemethode van actor** om te zien welke clients langskwamen en hoe ze zijn geïdentificeerd.
- **Funnels zonder ruis.** Splits een funnel uit naar **Actortype**: bots en agents komen vaak een funnel binnen maar converteren bijna nooit, dus het percentage van mensen is het percentage om te rapporteren.

  ![Een funnel van de prijspagina naar aanmelden, uitgesplitst naar actortype: mensen 19,4%, agents 0,8%, bots 0%, totaal 14,6%](/img/cloud/bot-detection-funnel.webp)

- **Zichtbaarheid in AI.** Filter op de categorieën `ai_crawler`, `ai_search` en `user_requested_fetch` om te zien welke pagina's AI-crawlers indexeren en welke pagina's assistenten ophalen wanneer iemand naar je vraagt.
- **Je warehouse.** Groepeer of filter bij Cloud Warehouse in SQL op `session_actor_type`, `session_actor_name` en `session_actor_category`, bijvoorbeeld om conversierapporten op menselijke sessies te houden of om de pagina's te tonen die AI-crawlers lezen.
- **Vraag AI en je AI-chat.** Vraag het in gewone taal, bijvoorbeeld "Hoeveel van het verkeer van vorige week kwam van AI-agents, en welke pagina's lazen ze?" of "Welke bots hebben deze maand de prijspagina bezocht?".

## Beperkingen {#limits}

- Sessies worden gelabeld wanneer ze sluiten, niet in realtime.
- Botsignalen worden per sessie bewaard tot een budget dat meegroeit met de activiteit van de sessie, zodat lange sessies hun bewijs behouden. Een client die signalen verstuurt zonder paginaweergaven of events krijgt een klein vast budget.
- Labelen verwijdert niets. Om botsessies uit je data te houden, voeg je een [sessieverkeersfilter](/articles/traffic-filtering) toe, bijvoorbeeld een die `session_actor_type == "bot"` uitsluit, en draai je die eerst in de testmodus. Bots uitsluiten houdt agents over; alleen `human` toestaan verwijdert ook agents.
- Browserbewijs vereist `wtx.min.js`. Met GA4- of Matomo-tracking gelden alleen het bewijs van user agent en IP. Clients die geen JavaScript uitvoeren, zoals de meeste crawlers en AI-fetchers, verschijnen alleen wanneer hits vanaf je server of CDN worden verstuurd.
- Een client kan liegen over zijn user agent. Daarom hebben `declared` namen een gemiddelde betrouwbaarheid en hebben alleen namen die via IP of handtekening zijn geverifieerd een hoge betrouwbaarheid.
- Web Bot Auth-handtekeningen worden geverifieerd voor ChatGPT agent en Google-Agent. Nonces worden niet bijgehouden, dus een onderschepte handtekening kan tot hij verloopt opnieuw worden gebruikt op andere hits naar dezelfde host.
