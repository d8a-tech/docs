---
title: Aan de slag
sidebar_position: 1
description: Wat d8a.tech Cloud doet en hoe je begint - maak een account aan, voeg een property toe, kies een trackingprotocol en een destination, en installeer de trackingcode.
---

# Aan de slag

d8a.tech Cloud is webanalytics die we in de EU voor je draaien. Het verzamelt events van je website of app, bouwt sessies en geeft je:

- een ingebouwd dashboard met doelen, funnels, journeys en eigen rapporten;
- Vraag AI, dat vragen over je data in gewone taal beantwoordt;
- de [MCP-connector](/mcp) voor Claude, ChatGPT en andere MCP-clients;
- [bot- en agentdetectie](/bot-detection): elke sessie gelabeld als mens, AI-agent of bot;
- [Core Web Vitals](/web-vitals), gemeten op de echte paginaweergaven van je bezoekers;
- of, als je liever je eigen warehouse gebruikt, dezelfde data in sessies, weggeschreven naar je BigQuery.

Bekijk de [prijzen](https://d8a.tech/pricing) voor de abonnementen.

## 1. Maak een account aan {#1-create-an-account}

[Meld je aan](https://app.d8a.tech/auth/signup) en log in op de app.

## 2. Voeg een property toe {#2-add-a-property}

Een property is één website of app die je trackt. Heb je nog geen property, dan vraagt de app je er een aan te maken. Geef hem een naam die je team herkent. Je kunt de naam later wijzigen.

## 3. Kies het trackingprotocol {#3-choose-the-tracking-protocol}

Het protocol is de trackingbibliotheek die je op je site installeert:

- **Native** (aanbevolen): de d8a.tech web tracker en zijn eigen d8a-protocol, zonder afhankelijkheid van Google. Alleen hiermee krijg je Core Web Vitals en de nauwkeurigste botdetectie.
- **GA4**: hergebruikt de GA4-tags en het eventformaat van Google. Gebruik het als je al een uitgebreide GA4-opstelling hebt.
- **Matomo**: hergebruikt de tracker en het eventformaat van Matomo. Gebruik het als je al een uitgebreide Matomo-opstelling hebt.

## 4. Kies waar de data wordt opgeslagen {#4-choose-where-the-data-is-stored}

- **Beheerde EU-destination** (standaard): opslag die alleen in de EU gevestigde subverwerkers gebruikt. Het ingebouwde dashboard, Vraag AI en de MCP-connector lezen daaruit.
- **Je eigen BigQuery**: verwerkte events worden weggeschreven naar een dataset in je Google Cloud-project, om met je eigen tools te bevragen. De ingebouwde rapporten kunnen daar niet uit lezen.

## 5. Installeer de trackingcode {#5-install-the-tracking-code}

Nadat je de property hebt aangemaakt, opent de app de pagina **Tracking-instellingen** met de snippet voor je protocol, klaar om te kopiëren. Installeer die op je site, of volg de gids voor je protocol hier:

- [d8a web tracker](/sources/web-tracker)
- [GA4](/sources/ga4)

Wil je de installatie door een coding agent laten doen, geef hem dan de [installatiegids voor AI-coding agents](/ai-agent-setup).

Dat is alles. Zodra de eerste paginaweergaven binnenkomen, verschijnt de data in de app.
