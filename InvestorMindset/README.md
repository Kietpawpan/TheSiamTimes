# Investor Mindset (ห้องฝึกคิดแบบนักลงทุน)

A personal discipline app that makes you think like an investor before you spend, buy or sell. There is a Thai page and an English page, each a whole app in one HTML file with no build step: open either in a browser. They link to each other from the top bar (keeping the section you are on) and share the same saved data. Neither is linked from the front page of the site yet.

| Version | File | On the site |
|---|---|---|
| Thai (ภาษาไทย) | `index.html` | https://thesiamtimes.com/InvestorMindset/ |
| English | `en.html` | https://thesiamtimes.com/InvestorMindset/en.html |

When you change one page, make the same change in the other. The default rules and checklist items have the same ids in both pages (`r1`–`r5`, `h1`–`h4`), so until someone edits them, each page shows them in its own language. Once edited, the text is shown as written in both.

## What it does

The app adds friction and accountability in four places:

Section names are given in Thai, with the English page's names in brackets.

| Section | What you do there |
|---|---|
| **วันนี้** (Today) | Tick a daily checklist (pay yourself first, study for 20 minutes, don't check prices, no large payment without the gate), answer the question of the day (30 rotating questions), and log money you didn't spend. A 30-year compounding chart shows what that money becomes. The investor score (0–100) and a 30-day strip sit beside it. |
| **ด่านตัดสินใจ** (Decision gate) | Every buy, sell or large purchase goes through a form: the amount, how you feel now, a written thesis (at least 60 characters) and how you would know you are wrong (at least 30), checked against your own rules. The decision is then **locked**. There is no way to skip the wait. You can only cancel. When the time is up you must re-read what you wrote before *ทำตามแผน* (go ahead) is enabled. |
| **บันทึก** (Journal) | Every decision, with a review date (90 days for buys and sells, 30 days for purchases). Each review records the outcome and whether you followed your process, which places it in a 2×2 grid of process against outcome. *Fluke* (broke your rules, got a good result) is highlighted as the most dangerous quadrant. |
| **กฎของฉัน** (My rules) | Your personal investment policy, the daily checklist, settings, and copy, import or reset of all data. |

### How long a decision is locked

| Reason | Hours |
|---|---|
| Base (setting, default 24) | 24 |
| Not calm (fear of missing out, fear, greed, boredom) | +24 |
| Amount at or above the "large amount" setting (default ฿5,000) | +24 |
| Buy meant to be held for less than 3 years | +24 |
| Selling because of fear of news or falling prices | +24 |
| A purchase you *want* rather than *need* | +24 |
| Any of your rules not ticked as respected | +48 |

### Investor score

The score is the average of whichever of these parts have data:
- **วินัยรายวัน**: the share of the checklist done over the last 30 days.
- **คิดทุกวัน**: the share of those days with the daily question answered.
- **คิดก่อนทำ**: the share of decisions from the last 180 days that broke none of your rules. Choosing not to act always counts as keeping the rules.
- **ทบทวนตรงนัด**: reviews done, out of reviews done plus reviews overdue.

## Where the data is kept

- **On the website**: in the browser's `localStorage`, under the keys `invmind_v1` (all data) and `invmind_draft_v1` (the unfinished gate form). Nothing is sent anywhere. Use *คัดลอกข้อมูลทั้งหมด* to keep a copy, and *นำเข้า* to restore it on another device.
- **As a Claude artifact**: the same file also saves each viewer's data privately to their Claude account (the `db` and `user` capabilities, under `data/users/<id>/`), so it follows them between devices. Only there can the button *ให้ Claude ซักค้านเหตุผลนี้* (*Ask Claude to challenge this reasoning*; the `sample` capability) ask Claude to argue against the thesis. Claude answers in the language the reasoning is written in. The button is hidden on the website.

Data keys: `cfg`, `rules`, `habits`, one `m-YYYY-MM` per month (checklist ticks, answers and money logged), and one `d-<id>` per decision.

This is a tool for building habits, not investment advice.
