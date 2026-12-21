---
title: Setup guide for AI coding agents
sidebar_position: 3
description: Step-by-step instructions for AI coding agents (Claude Code and others) to add d8a.tech Cloud analytics to a website, with consent handling and key events.
---

# Setup guide for AI coding agents

This page is optimized for AI coding agents, such as Claude Code, that add analytics to a website on behalf of a person. If you are a person setting up d8a.tech yourself, start with [Getting started](/getting-started). This guide is for d8a.tech Cloud; for self-hosted d8a.tech, use the [Open Source version](/oss/ai-agent-setup).

The result: the site sends events to d8a.tech Cloud, key events are tracked in code, consent is respected, and the person can see their data in the d8a.tech dashboard or their own warehouse.

## What you need from the person

You need two values. Check the repository and the conversation first, and ask only for what is missing.

1. **Property ID**
2. **Tracking URL**, which depends on the property's protocol (see the table below)

Both are on the property's **Tracking setup** page in the d8a.tech app, together with a ready-to-copy snippet. If the person can paste that snippet, use it.

If the person has no account yet, ask them to create a free one at `https://app.d8a.tech/auth/signup` and add a property, then paste the Property ID shown by the setup wizard. Creating the account is the person's step, because they accept the terms. If you can use a browser on their behalf, you may open the page, but let them enter their details.

## Tracking URL by protocol

Each property has one protocol, chosen when it was created. Use the endpoint that matches it. If the Tracking setup page shows another host than `global.t.d8a.tech`, use that host.

| Protocol | Tracking URL | Details |
| --- | --- | --- |
| Native, the d8a protocol (default) | `https://global.t.d8a.tech/<property_id>/d/c` | [Web tracker](/articles/sources/web-tracker/) |
| GA4 | `https://global.t.d8a.tech/<property_id>/g/collect` | [Google Analytics 4](/articles/sources/ga4) |
| Matomo | `https://global.t.d8a.tech/<property_id>/matomo.php` | [Matomo](/articles/sources/matomo) |

In the snippets below, replace `<tracking_url>` with the URL from this table.

## Pick the install method

| The site today | Use | Why |
| --- | --- | --- |
| No analytics yet | Option A: the d8a web tracker | GA4-style API, no Google-hosted tags. |
| GA4 installed with `gtag` in the HTML | Option B: a second `gtag('config')` call | GA4 keeps working; d8a.tech receives a duplicate of every request. |
| GA4 installed through Google Tag Manager | The GA4 duplicator tag in GTM | Needs access to the GTM container. If you have none, give the person the steps from [Google Analytics 4](/articles/sources/ga4). |
| Matomo installed | A second Matomo tracker | See [Matomo](/articles/sources/matomo). |

Do not remove or change an existing GA4 or Matomo setup unless the person asks you to.

## Option A: d8a web tracker

Place this as high in the `<head>` as possible. Replace `<property_id>` and `<tracking_url>`. It loads the extended web tracker, `wtx.min.js`, which adds [bot and agent detection](/bot-detection) and [Core Web Vitals](/web-vitals).

```html
<script>
  window.d8aLayer = window.d8aLayer || [];
  window.d8a = window.d8a || function () { d8aLayer.push(arguments); };
  d8a('js', new Date());
  d8a('config', '<property_id>', {
    server_container_url: '<tracking_url>'
  });
</script>
<script async src="https://global.t.d8a.tech/d/wtx.min.js"></script>
```

With npm instead. The npm package is the standard tracker, without the bot signals and Core Web Vitals of `wtx.min.js`, so prefer the script tag:

```bash
npm install @d8a-tech/wt
```

```javascript
import { installD8a } from '@d8a-tech/wt';

installD8a();
const d8a = window.d8a;
d8a('js', new Date());
d8a('config', '<property_id>', {
  server_container_url: '<tracking_url>'
});
```

See [Web tracker](/articles/sources/web-tracker/) for all options.

## Option B: site already runs GA4 with gtag

Keep the existing `gtag('config', 'G-…')` call and add a second one with another `G-` ID, such as `G-DUPLICATE`. gtag ignores IDs without a Google prefix, and reusing the site's GA4 ID would redirect its hits instead of copying them. d8a stores this ID as each event's measurement ID; the property comes from the URL.

Set `server_container_url` to the `/g/collect` tracking URL from the table **without** `/g/collect`: `https://global.t.d8a.tech/<property_id>`. Google appends `/g/collect` itself.

```html
<script>
  // Existing GA4 destination, unchanged
  gtag('config', 'G-XXXXXXX');

  // Duplicate to d8a.tech
  gtag('config', 'G-DUPLICATE', {
    server_container_url: 'https://global.t.d8a.tech/<property_id>'
  });
</script>
```

Events you send with `gtag('event', …)` now reach both GA4 and d8a.tech.

## Consent

Analytics consent is the site owner's decision. If the site has a consent banner, or serves visitors in the EU (recommended there), add a consent default before the `config` call:

```javascript
d8a('consent', 'default', { analytics_storage: 'denied' });
```

- When the visitor accepts, call `d8a('consent', 'update', { analytics_storage: 'granted' })` (or `gtag('consent', 'update', …)`). The d8a tracker also reads `gtag('consent', …)` from `dataLayer`, and prefers it when both are set.
- With `analytics_storage` denied, the d8a tracker writes no cookies and uses an in-memory client ID. See [Cookies](/articles/sources/web-tracker/cookies).
- If you are not sure what the owner wants, add the default and tell the person.

## Events

**Collected automatically** by the web tracker: `page_view`, `user_engagement`, outbound `click`, `file_download` and `view_search_results`. `session_start` and `first_visit` are derived on the backend. Do not send these yourself. See [Automatically collected events](/articles/sources/web-tracker/automatically-collected-events). With GA4 duplication, d8a.tech receives whatever GA4 already sends.

**Add in code** the business actions that matter, where the action succeeds, not with click listeners on CSS selectors. Use [GA4 recommended event names](https://support.google.com/analytics/answer/9267735) and parameters, so reports and attribution work without mapping:

| When | Event and key parameters |
| --- | --- |
| Account or newsletter sign-up | `sign_up`: `method` (e.g. `'email'`, `'newsletter'`) |
| Contact or demo form sent | `generate_lead`: `value`, `currency` |
| Item added to cart | `add_to_cart`: `items`, `value`, `currency` |
| Checkout started | `begin_checkout`: `items`, `value`, `currency` |
| Order completed | `purchase`: `transaction_id`, `value`, `currency`, `items` |

```javascript
// After the form submit succeeds, not on button click
d8a('event', 'generate_lead', { value: 0, currency: 'EUR' });
```

With Option B, use `gtag('event', …)` with the same names and parameters. Ask the person which actions count as conversions before adding more than these.

## Check that it works

1. Open the site with DevTools, Network tab, and filter by the tracking host.
2. Accept consent if there is a banner, then load a page and trigger each key event.
3. Each action should send a request to the tracking URL with the right `en` (event name) parameter.
4. The person can watch hits arrive in debug mode in the d8a.tech app.

Data appears when each session closes, not instantly.

## Tell the person what you did

End with a short summary:

- The install method and where the snippet lives in the code.
- The key events you added and the file for each one.
- How consent is handled.
- Where to see the data: the d8a.tech dashboard, or their warehouse.
- The plan and its monthly event limit (Cloud Dashboard: 500k free, then $20 to $1,000/month by volume, custom quote above 20M events; Cloud Warehouse: 30M free).

## Next: ask AI about the data

The person can connect the [MCP connector](/mcp) so Claude and other MCP clients can read reports, explain what converts, and audit the tracking you installed. With read and write access, they can also set up goals, insights and traffic filters after the person approves each change.
