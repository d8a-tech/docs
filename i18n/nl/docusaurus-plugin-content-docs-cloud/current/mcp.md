---
title: MCP-connector
sidebar_position: 5
description: Verbind Claude en andere MCP-clients met d8a.tech Cloud om vragen over je analytics te stellen, hulp te krijgen bij tracking en, met jouw goedkeuring, properties, doelen en insights te wijzigen. Inloggen met OAuth, alleen lezen of lezen en schrijven.
---

# MCP-connector

Met de d8a.tech MCP-connector beantwoorden AI-assistenten zoals Claude vragen over je analytics: verkeer, conversies, funnels, gebruikersjourneys en opgeslagen insights. Hij kan je ook helpen tracking op een website te installeren of te controleren. Met lees- en schrijftoegang kan hij ook properties, doelen, insights en AI-context aanmaken en bewerken, nadat je elke wijziging hebt goedgekeurd.

:::info Alleen Cloud
De MCP-connector is alleen beschikbaar voor [d8a.tech Cloud](https://app.d8a.tech)-accounts. Hij maakt geen deel uit van self-hosted d8a.tech. Zie [Aan de slag](/getting-started) om een gratis account aan te maken.
:::

## Verbinden {#connect}

De connector werkt met elke MCP-client die remote servers met OAuth ondersteunt. Je hebt nodig:

| Instelling | Waarde |
| --- | --- |
| Server-URL | `https://app.d8a.tech/mcp` |
| Transport | Remote, Streamable HTTP |
| Authenticatie | OAuth. De client registreert zichzelf, dus je hoeft geen API-sleutel, client-ID of secret in te vullen. |
| Naam | Elke naam. We raden `d8a` aan. |
| Account | Een d8a.tech Cloud-account |

Zie [Voorbeelden per client](#client-examples) voor Claude en Claude Code.

## Inloggen en een account kiezen {#sign-in-and-choose-an-account}

Wanneer je verbinding maakt, opent je client de inlogpagina van d8a.tech in je browser. Log in zoals je in de app inlogt. Daarna vraagt een toestemmingsscherm om een toegangsniveau en welk account de applicatie mag gebruiken. Kies **Alleen lezen** of **Lezen en schrijven**, kies één account en klik op **Toegang toestaan**.

![Toestemmingsscherm: kies een toegangsniveau en een account en sta toegang toe](/img/cloud/mcp-consent.png)

De verbinding blijft maximaal 30 dagen geldig. Daarna vraagt je client je opnieuw in te loggen. Verwijder de connector in je client om de verbinding te verbreken.

## Toegangsniveaus {#access-levels}

De connector ziet alleen het account dat je hebt goedgekeurd, en de rechten van je rol in dat account blijven gelden.

**Alleen lezen.** De connector kan rapporten, insights, doelen en instellingen lezen. Hij kan niets wijzigen.

**Lezen en schrijven.** De connector kan ook:

- properties aanmaken en hun instellingen bewerken, inclusief verkeersfilters
- doelen en insights aanmaken en bewerken
- de AI-context van de property bewerken: de instructies en opgeslagen feiten

Hij kan opgeslagen feiten uit de AI-context verwijderen, maar geen properties, doelen of insights. Hij kan geen accountinstellingen wijzigen en niet bepalen wie toegang heeft. Je kunt **Lezen en schrijven** alleen kiezen als je rol je toestaat properties in dat account te bewerken.

Elke wijziging gaat in twee stappen. De client bereidt de wijziging eerst voor: dat slaat niets op en geeft een voorbeeld terug met elke waarde vóór en na. Daarna moet hij je het volledige voorbeeld laten zien en om je goedkeuring vragen voordat hij de wijziging opslaat. Deze stap is afhankelijk van de client, dus geef alleen schrijftoegang aan clients die je vertrouwt.

Nieuwe en bewerkte verkeersfilters starten in de testmodus, die overeenkomend verkeer labelt zonder het te verwijderen. Zie [Verkeersfiltering](/articles/traffic-filtering).

Als je de toegang intrekt, kan de client geen wijzigingen meer doen. Een wijziging die al wordt opgeslagen, wordt nog afgerond. De client kan nog tot 6 uur data lezen.

## Wat de assistent kan zien {#what-the-assistant-can-see}

De assistent ontvangt de resultaten van de tools die hij aanroept, tot 500 rijen per query. Deze resultaten verlaten d8a.tech en worden verwerkt door de aanbieder van je AI-assistent, onder diens eigen voorwaarden. Zie het [privacybeleid](https://d8a.tech/privacy/).

Standaard kan de connector elke dimensie van een property gebruiken, inclusief identifiers. Groeperen op een identifier geeft één rij per bezoeker, sessie of event, dus de assistent kan waarden zien zoals:

- bezoekers-, gebruikers-, sessie- en event-ID's: `client_id`, `user_id`, `session_id`, `id`
- IP-adressen: `ip_address`, tenzij de property ze maskeert of niet verzamelt
- click-ID's: `gclid`, `fbclid`, `msclkid`, `dclid`, `gbraid`, `wbraid`, `srsltid`, en hun versies op sessieniveau
- volledige URL's: `page_location`, de locaties van de instap- en uitstappagina en referrers, waarvan de querystrings ID's of e-mailadressen kunnen bevatten

### Persoonsgegevens verbergen voor MCP {#hide-personal-data-from-mcp}

Om deze waarden buiten bereik van AI-assistenten te houden, zet je **Persoonsgegevens verbergen voor MCP** aan in de property-instellingen onder **Beschikbare functies**. De connector dwingt dan deze regels zelf af, voor queries, funnels en journeys:

- Identifiers en click-ID's verschijnen niet in de querycatalogus of het property-overzicht. Queries kunnen er niet op groeperen, niet op hun waarden filteren en ze niet gebruiken als uitsplitsing van een funnel of journeys. Ze kunnen nog wel worden geteld met de transformatie `count_distinct`, en filters kunnen controleren of ze zijn ingesteld (`is_null`, `is_not_null`, `is_empty`, `is_not_empty`).
- Volledige URL's en referrers werken alleen met de transformatie `to_url_path`, die de host en het pad behoudt en de querystring weglaat. Een pad kan nog steeds identifiers bevatten, zoals `/users/123`.

De connector kan deze instelling niet wijzigen, ook niet met lees- en schrijftoegang. Beheerders van een organisatie of account kunnen hem in **Standaarden voor properties** instellen als standaard voor nieuwe properties, of vergrendelen.

De instelling heeft geen invloed op Vraag AI in de app. Gebruik voor data die je eigen infrastructuur niet mag verlaten Vraag AI met je eigen model in plaats van een externe assistent.

## Tools {#tools}

| Tool | Wat hij doet |
| --- | --- |
| `d8a_list_properties` | Toont de properties (getrackte websites of apps) in het verbonden account. |
| `d8a_get_property_context` | Geeft een overzicht van één property: tijdzone, doelen, opgeslagen rapporten, beschikbare dimensies en metrics, en de trackingopstelling. |
| `d8a_get_query_catalog` | Legt uit wat dimensies, metrics en transformaties betekenen en hoe je erop filtert. |
| `d8a_run_query` | Draait een rapport: tabellen, tijdreeksen en doelconversies, optioneel vergeleken met een eerdere periode. |
| `d8a_run_funnel` | Meet de conversie door opeenvolgende stappen, zoals productweergave, toevoegen aan winkelwagen en aankoop. |
| `d8a_run_journeys` | Toont de journeys die gebruikers afleggen vóór of na een event of pagina. |
| `d8a_list_insights` | Toont de insights die je team voor een property heeft opgeslagen. |
| `d8a_get_insight` | Geeft een opgeslagen insight terug, zodat die voor elke periode kan worden gedraaid. |
| `d8a_get_tracking_install` | Geeft de trackingsnippets voor de trackingmethode van een property terug. |
| `d8a_get_tracking_guide` | Geeft de gidsen van d8a.tech over tracking, toestemming, attributie, verkeersfiltering en de rapportagetools terug. |
| `d8a_weekly_review` | Geeft een stapsgewijze weekreview terug: vorige week vergeleken met de week daarvoor, opvolging van eerdere acties en de volgende prioriteiten. |
| `d8a_tracking_audit` | Geeft een stapsgewijze audit van de trackinginstallatie van een site terug, bijvoorbeeld om ontbrekende of dubbele events te vinden. |
| `d8a_get_property_edit_context` | Geeft de bewerkbare instellingen van een property terug, inclusief verkeersfilters, voordat een wijziging wordt voorbereid. |
| `d8a_get_goal` | Geeft de volledige definitie van een doel terug. |
| `d8a_get_insight_definition` | Geeft de volledige opgeslagen definitie van een insight terug. |
| `d8a_get_ai_context` | Geeft de AI-context van de property terug: instructies en opgeslagen feiten. |

`weekly_review` en `tracking_audit` zijn ook beschikbaar als prompts in clients die die ondersteunen.

### Schrijftools {#write-tools}

Deze tools zijn beschikbaar met lees- en schrijftoegang. Een prepare-tool slaat niets op: hij geeft een voorbeeld en een voorstel-ID terug, dat na tien minuten verloopt.

| Tool | Wat hij doet |
| --- | --- |
| `d8a_prepare_property_create` | Bereidt een nieuwe property voor. |
| `d8a_prepare_property_settings_change` | Bereidt een wijziging van de instellingen of verkeersfilters van een property voor, inclusief het live zetten van filters in de testmodus. |
| `d8a_prepare_goal_change` | Bereidt een nieuw doel of een wijziging van een doel voor. |
| `d8a_prepare_insight_change` | Bereidt een nieuwe tabel-, funnel- of journeys-insight voor, of een wijziging daarvan. |
| `d8a_prepare_ai_context_change` | Bereidt een wijziging van de instructies in de AI-context van de property voor, of voegt een opgeslagen feit toe, bewerkt of verwijdert het. |
| `d8a_execute_change` | Slaat een voorbereide wijziging op nadat je het voorbeeld hebt goedgekeurd. De wijziging wordt precies zo opgeslagen als in het voorbeeld, en opnieuw draaien met hetzelfde voorstel-ID slaat de wijziging nooit twee keer op. |

## Voorbeeldvragen {#example-questions}

- "Hoe zijn de conversies per verkeersbron vorige week veranderd ten opzichte van de week daarvoor?"
- "Laat de checkout-funnel van vorige maand zien."
- "Welke pagina's bezoeken gebruikers voordat ze kopen?"
- "Zoek botverkeer in de afgelopen 30 dagen en stel verkeersfilters voor." Met lees- en schrijftoegang kan de client de filters daarna in de testmodus voorbereiden, ter goedkeuring.
- "Voeg d8a.tech-tracking toe aan deze site." Zie ook de [installatiegids voor AI-coding agents](/articles/ai-agent-setup).

## Voorbeelden per client {#client-examples}

### Claude-desktopapp {#claude-desktop-app}

1. Open **Settings** → **Connectors** en klik op **Add custom connector**.
2. Vul de naam `d8a` en de URL `https://app.d8a.tech/mcp` in en klik op **Add**.
3. Klik op **Connect**, log in bij d8a.tech en sta toegang tot een account toe.

### Claude Code {#claude-code}

Voeg de server toe:

```bash
claude mcp add --transport http d8a https://app.d8a.tech/mcp
```

Voer daarna `/mcp` uit in Claude Code, selecteer `d8a` en kies **Authenticate** om in te loggen.
