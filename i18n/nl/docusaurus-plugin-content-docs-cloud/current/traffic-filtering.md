---
title: Verkeersfiltering
sidebar_position: 8
description: Houd intern verkeer, bots en testevents uit je data met toestaan- en uitsluitfilters op events of hele sessies, en controleer elk filter eerst in de testmodus.
---

# Verkeersfiltering

Verkeersfilters bepalen welke events en sessies worden opgeslagen. Gebruik ze om intern verkeer, bots of testevents uit je data te houden, of om alleen het verkeer op te slaan dat je kiest.

Filters gelden voor nieuw verkeer. Ze veranderen geen data die al is opgeslagen, en verwijderd verkeer kan niet worden hersteld.

## Een filter toevoegen {#adding-a-filter}

Open de instellingen van de property, ga naar **Gegevensverzameling** en zoek **Verkeersfilters**.

1. Kies **Uitsluitfilters** om overeenkomend verkeer te verwijderen, of **Toestaanfilters** om alleen overeenkomend verkeer te behouden.
2. Klik op **Eventregel toevoegen** of **Sessieregel toevoegen**, of begin met een suggestie zoals **Kantoornetwerk** of **Bots**.
3. Kies een veld, een operator en een waarde. Voorwaarden in één regel worden gecombineerd met EN. Voeg voor OF een extra regel toe.
4. Geef de regel een eigen naam en laat **Testmodus** aan staan.
5. Sla op, [controleer de regel](#test-mode) en zet daarna de testmodus uit om hem live te zetten.

## Toestaan en uitsluiten {#allow-and-exclude}

- **Uitsluiten:** verkeer dat overeenkomt met een live uitsluitregel wordt verwijderd.
- **Toestaan:** zodra er een live toestaanregel is, blijft alleen verkeer behouden dat met minstens één ervan overeenkomt.

Komt verkeer met beide overeen, dan wint uitsluiten.

## Event- en sessieregels {#event-and-session-rules}

Regels werken in twee stappen:

1. **Eventregels** controleren elk event afzonderlijk.
2. **Sessieregels** controleren elke afgeronde sessie, opgebouwd uit de behouden events, en behouden of verwijderen die met al haar events.

Verkeer moet door beide stappen komen, en geen van beide stappen herstelt wat de andere heeft verwijderd.

Zodra er een live toestaanregel voor sessies is, moet een sessie met minstens één ervan overeenkomen om behouden te blijven. `session_actor_type == "human"` toestaan is daarom niet hetzelfde als `session_actor_type == "bot"` uitsluiten: ook agentsessies en sessies die met geen enkele toestaanregel overeenkomen, worden dan verwijderd. Een sessieregel op een waarde die de sessie niet heeft, komt nooit overeen, ook niet met `!=` (is niet gelijk aan). Een lege tekstwaarde is wel een waarde.

## Testmodus {#test-mode}

Nieuwe regels beginnen in de testmodus. Een regel in de testmodus verwijdert niets: overeenkomende events krijgen de naam van de regel in de dimensie **Verkeersfilternaam** (`traffic_filter_name`), zodat je ze eerst in rapporten kunt controleren. Live regels blijven gewoon werken.

Let bij het lezen van de aantallen op het volgende:

- Elk event heeft één label, van de laatste testregel waarmee het overeenkwam. Een sessieregel labelt elk event van de sessie en vervangt de labels van eventregels. Overlappen regels elkaar, dan worden sommige overeenkomsten dus niet meegeteld.
- Regels met dezelfde naam zijn niet van elkaar te onderscheiden.
- Bij een sessieregel is het aantal het aantal events, niet het aantal sessies.
- Bij een toestaanregel markeert het label het verkeer dat behouden zou blijven.

## Velden en operatoren {#fields-and-operators}

Eventregels gebruiken de tekstvelden van een event, zoals `page_path`, `page_hostname` of `ip_address`. Sessieregels gebruiken de velden van een afgeronde sessie, zoals `session_utm_campaign`, `session_total_events` of `session_actor_type`. Dimensies die voor rapporten worden berekend, zoals `channel` of `source_medium`, kun je niet gebruiken.

| Veldtype | Operatoren |
| --- | --- |
| Tekst | is gelijk aan, is niet gelijk aan, begint met, eindigt op, bevat, komt overeen met regex |
| IP-adres | de tekstoperatoren en "in CIDR-bereik" |
| Getal (sessieregels) | is gelijk aan, is niet gelijk aan, groter dan, minstens, kleiner dan, hoogstens |
| Waar of onwaar (sessieregels) | is gelijk aan, is niet gelijk aan |
| Lijst (sessieregels) | bevat waarde |

Reguliere expressies gebruiken de [RE2-syntaxis](https://github.com/google/re2/wiki/Syntax).

## Syntaxis van expressies {#expression-syntax}

In de app stel je regels samen zonder code te schrijven. Beheer je filters via de [MCP-connector](/articles/mcp), dan zie je hoe een regel wordt opgeslagen:

- `name`: de naam van de regel, die in de testmodus als label wordt gebruikt.
- `type`: `exclude` (uitsluiten) of `allow` (toestaan).
- `target`: `event` (standaard) of `session`.
- `test_mode`: `true` zolang de regel in de testmodus staat.
- `expression`: de voorwaarden, gecombineerd met ` && `.

Voorwaarden schrijf je zo:

- **Tekst:** `field op "value"`, waarbij `op` een van deze is: `==`, `!=`, `startsWith`, `endsWith`, `contains` of `matches`.
- **IP-bereik:** `inCidr(ip_address, "10.0.0.0/8")`.
- **Getallen**, zonder aanhalingstekens, met `==`, `!=`, `>`, `>=`, `<` of `<=`: `session_total_events < 2`.
- **Waar of onwaar**, zonder aanhalingstekens, met `==` of `!=`: `session_is_engaged == false`.
- **Lijsten:** `"automation_tools" in session_actor_reasons`.

Schrijf binnen aanhalingstekens een backslash als `\\` en een aanhalingsteken als `\"`.

## Voorbeelden {#examples}

```yaml
- name: "Office network"
  type: exclude
  expression: 'inCidr(ip_address, "192.168.0.0/16")'
- name: "Staging hosts"
  type: exclude
  expression: 'page_hostname endsWith ".internal"'
- name: "Chrome test devices"
  type: exclude
  expression: 'device_web_browser startsWith "Chrome" && page_path matches "^/qa/\\d+$"'
- name: "Bot sessions"
  type: exclude
  target: session
  expression: 'session_actor_type == "bot"'
- name: "Spring campaign sessions only"
  type: allow
  target: session
  expression: 'session_utm_campaign == "spring"'
```
