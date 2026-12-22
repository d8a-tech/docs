---
title: Traffic filtering
sidebar_position: 8
description: Keep internal traffic, bots and test events out of your data with allow and exclude filters on events or whole sessions, and check each filter in Test mode first.
---

# Traffic filtering

Traffic filters decide which events and sessions are stored. Use them to keep internal traffic, bots or test events out of your data, or to store only the traffic you choose.

Filters apply to new traffic. They don't change data that is already stored, and dropped traffic can't be restored.

## Adding a filter

Open the property's settings, go to **Data collection** and find **Traffic filters**.

1. Choose **Exclude filters** to drop matching traffic, or **Allow filters** to keep only matching traffic.
2. Click **Add event rule** or **Add session rule**, or start from a suggestion such as **Office network** or **Bots**.
3. Choose a field, an operator and a value. Conditions in one rule are joined with AND. For OR, add another rule.
4. Give the rule its own name and leave **Test mode** on.
5. Save, [check the rule](#test-mode), then turn off Test mode to make it live.

## Allow and exclude

- **Exclude:** traffic that matches a live exclude rule is dropped.
- **Allow:** when there is a live allow rule, only traffic that matches at least one of them is kept.

If traffic matches both, exclude wins.

## Event and session rules

Rules run in two stages:

1. **Event rules** check each event on its own.
2. **Session rules** check each finished session, built from the events that were kept, and keep or drop it with all its events.

Traffic has to pass both stages, and neither stage restores what the other dropped.

When there is a live session allow rule, a session must match at least one to be kept. Allowing `session_actor_type == "human"` is therefore not the same as excluding `session_actor_type == "bot"`: it also drops agent sessions and sessions that match no allow rule. A session rule on a value the session doesn't have never matches, even with `!=` (not equals). An empty text value is a value.

## Test mode

New rules start in Test mode. A rule in Test mode drops nothing: matching events get its name in the **Traffic filter name** dimension (`traffic_filter_name`), so you can check them in reports first. Live rules keep working as usual.

When you read the counts:

- Each event has one label, from the last test rule it matched. A session rule labels every event of the session and replaces the labels of event rules. When rules overlap, some matches are therefore not counted.
- Rules with the same name can't be told apart.
- For a session rule, the count is the number of events, not sessions.
- For an allow rule, the label marks the traffic that would be kept.

## Fields and operators

Event rules use the text fields of an event, such as `page_path`, `page_hostname` or `ip_address`. Session rules use the fields of a finished session, such as `session_utm_campaign`, `session_total_events` or `session_actor_type`. Dimensions calculated for reports, such as `channel` or `source_medium`, can't be used.

| Field type | Operators |
| --- | --- |
| Text | equals, not equals, starts with, ends with, contains, matches regex |
| IP address | the text operators and "in CIDR range" |
| Number (session rules) | equals, not equals, greater than, at least, less than, at most |
| True or false (session rules) | equals, not equals |
| List (session rules) | includes |

Regular expressions use the [RE2 syntax](https://github.com/google/re2/wiki/Syntax).

## Expression syntax

In the app, you build rules without writing code. When you manage filters through the [MCP connector](/articles/mcp), you see how a rule is stored:

- `name`: the rule's name, used as its label in Test mode.
- `type`: `exclude` or `allow`.
- `target`: `event` (the default) or `session`.
- `test_mode`: `true` while the rule is in Test mode.
- `expression`: the conditions, joined by ` && `.

Conditions are written like this:

- **Text:** `field op "value"`, where `op` is `==`, `!=`, `startsWith`, `endsWith`, `contains` or `matches`.
- **IP range:** `inCidr(ip_address, "10.0.0.0/8")`.
- **Numbers**, without quotes, with `==`, `!=`, `>`, `>=`, `<` or `<=`: `session_total_events < 2`.
- **True or false**, without quotes, with `==` or `!=`: `session_is_engaged == false`.
- **Lists:** `"automation_tools" in session_actor_reasons`.

Inside quotes, write a backslash as `\\` and a quote as `\"`.

## Examples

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
