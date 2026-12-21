---
title: Getting started
sidebar_position: 1
description: What d8a.tech Cloud does and how to start - create an account, add a property, choose a tracking protocol and a destination, and install the tracking code.
---

# Getting started

d8a.tech Cloud is web analytics run for you in the EU. It collects events from your website or app, builds sessions and gives you:

- a built-in dashboard with goals, funnels, journeys and custom reports;
- Ask AI, which answers plain-language questions about your data;
- the [MCP connector](/mcp) for Claude, ChatGPT and other MCP clients;
- [bot and agent detection](/bot-detection): every session labelled human, AI agent or bot;
- [Core Web Vitals](/web-vitals) measured on your visitors' real page views;
- or, if you prefer your own warehouse, the same sessionized data written to your BigQuery.

See [pricing](https://d8a.tech/pricing) for the plans.

## 1. Create an account

[Sign up](https://app.d8a.tech/auth/signup) and sign in to the app.

## 2. Add a property

A property is one website or app you track. When you have no property yet, the app asks you to create one. Give it a name your team will recognize. You can change the name later.

## 3. Choose the tracking protocol

The protocol is the tracking library you install on your site:

- **Native** (recommended): the d8a.tech web tracker and its own d8a protocol, with no Google dependency. It is the only one that gives you Core Web Vitals and the most accurate bot detection.
- **GA4**: reuses Google's GA4 tags and event format. Use it if you already have an advanced GA4 setup.
- **Matomo**: reuses Matomo's tracker and event format. Use it if you already have an advanced Matomo setup.

## 4. Choose where the data is stored

- **Managed EU destination** (default): storage that uses only EU-based sub-processors. The built-in dashboard, Ask AI and the MCP connector read from it.
- **Your own BigQuery**: processed events are written to a dataset in your Google Cloud project, to query with your own tools. The built-in reports can't read from it.

## 5. Install the tracking code

After you create the property, the app opens its **Tracking setup** page with the snippet for your protocol, ready to copy. Install it on your site, or follow the guide for your protocol here:

- [d8a web tracker](/sources/web-tracker)
- [GA4](/sources/ga4)

To let a coding agent do the installation, give it the [setup guide for AI coding agents](/ai-agent-setup).

That's it. Once the first page views come in, the data appears in the app.
