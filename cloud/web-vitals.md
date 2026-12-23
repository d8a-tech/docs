---
title: Core Web Vitals
sidebar_position: 7
description: d8a.tech Cloud measures LCP, INP and CLS, plus FCP and TTFB, on real page views with the d8a.tech web tracker, and reports them at the 75th or 90th percentile with Google's ratings.
---

# Core Web Vitals

d8a.tech Cloud measures how fast and stable your pages are for real visitors: the three Core Web Vitals (LCP, INP and CLS) and two diagnostics (FCP and TTFB). The values come from the page views of your own visitors, not from a lab test, and are rated with Google's thresholds.

:::info Cloud only, d8a protocol
Core Web Vitals are part of every [d8a.tech Cloud](https://app.d8a.tech) plan, at no extra cost, for properties on the d8a protocol with the extended web tracker, `wtx.min.js`. Properties that collect GA4 or Matomo hits don't get them. They are not part of self-hosted d8a.tech.
:::

## The vitals

| Vital | Measures | Good | Poor |
| --- | --- | --- | --- |
| Largest Contentful Paint (LCP) | How long the main content takes to appear | up to 2.5 s | above 4 s |
| Interaction to Next Paint (INP) | How quickly the page responds when visitors click, tap or type | up to 200 ms | above 500 ms |
| Cumulative Layout Shift (CLS) | How much the page moves around while visitors read it (a score without a unit) | up to 0.1 | above 0.25 |
| First Contentful Paint (FCP) | How long until anything appears on the page | up to 1.8 s | above 3 s |
| Time to First Byte (TTFB) | How long the server takes to start sending the page | up to 800 ms | above 1.8 s |

Values between good and poor need improvement. LCP, INP and CLS are Google's Core Web Vitals. FCP and TTFB are not part of Google's assessment; they help explain a slow LCP. INP is only measured when visitors click, tap or type.

## How it is measured

The extended web tracker measures with Google's open-source `web-vitals` library:

- Each page load gets its own measurements. Route changes in single-page apps get their own too, in browsers that support the Soft Navigation API.
- Each navigation's values are sent as a snapshot at most three times: about 5 seconds after the navigation starts, when the tab is hidden, and when the page is left. The last one carries the final INP and CLS.
- When the session closes, each navigation's latest snapshot is attached to its `page_view`.
- Only the page's origin and path are sent, never the query string or the fragment.
- Nothing is stored in the browser. Snapshots are annotations: they never become events in your reports and never change sessions, engagement time or event counts.

## Event columns

The values are written to six columns on the `page_view` each navigation was attached to. They are empty on other events and where a vital wasn't measured, so a measured `0` (common for CLS) stays distinct from no measurement.

| Column | Value |
| --- | --- |
| `web_vitals_lcp` | Largest Contentful Paint, in milliseconds |
| `web_vitals_inp` | Interaction to Next Paint, in milliseconds |
| `web_vitals_cls` | Cumulative Layout Shift, a score |
| `web_vitals_fcp` | First Contentful Paint, in milliseconds |
| `web_vitals_ttfb` | Time to First Byte, in milliseconds |
| `web_vitals_navigation_type` | `navigate`, `reload`, `back-forward`, `prerender`, `restore` or `soft-navigation` (a route change) |

On Cloud Warehouse the columns are written to the events in your own BigQuery or ClickHouse.

## The Web vitals tab

On Cloud Dashboard, **Dashboard → Web vitals** shows:

- a card per vital, at the 75th percentile (Google's assessment percentile) or the 90th, which highlights your slowest visitors;
- the selected vital's ratings (good, needs improvement, poor) and number of measurements, with the percentage of page views they cover. Page views without measurements have no navigation type, so they count towards page loads, which can make that percentage lower, and route changes have no percentage;
- its trend over time, with the good and poor thresholds drawn as lines;
- **Where to improve**: rows grouped by the rating of their percentile, starting with poor, with the most measured rows first in each group, broken down by page path, device, browser, country or navigation type. Rows with fewer than 100 measurements are marked as low samples and can be hidden;
- page loads, route changes or both, and a comparison with an earlier period.

Ask AI and the [MCP connector](/articles/mcp) query the same percentiles, rates and measurement counts, for example "Which pages have a poor LCP on mobile this month?".

## Limits

- CLS exists in Chromium-based browsers only. LCP and INP are also measured in Firefox and, since 26.2, Safari.
- Pages restored from the back-forward cache are not measured.
- Route changes have no TTFB. In browsers without the Soft Navigation API, a single-page app's INP and CLS add up on the navigation that loaded the page.
- A snapshot that arrives after its session closed, for example from a tab left open past the session timeout, is dropped; its earlier snapshot is kept.
- The URL sent is the browser's origin and path, not the tracker's `page_location`. If your site overrides `page_location`, for example to remove personal data from paths, the original path is still sent with the vitals, and snapshots whose path differs from the page view may not be attached.
- A session keeps a limited number of annotations, shared with bot detection, that grows with its ordinary hits. Past it, later snapshots are dropped.
