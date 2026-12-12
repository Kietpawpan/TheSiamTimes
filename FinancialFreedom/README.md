# เงินเท่าไหร่ถึงพอ (Financial freedom calculator)

A Thai calculator that tests the popular rule "monthly spending × 12 × 25" (the 4% rule) and explains the result in plain Thai. The whole app is one HTML file, `index.html`, with no build step: open it in a browser. It is not linked from the front page of the site yet.

On the site: https://thesiamtimes.com/FinancialFreedom/

## What it shows

| Section | What it does |
|---|---|
| **คำนวณ** (Calculate) | Inputs on the left: monthly spending, yearly lump costs, health costs, ages, savings, post-retirement income, portfolio mix, fees, tax and the confidence level. On the right: the money needed at retirement, the 25× figure, the chance the plan lasts, the earliest retirement age, the safe first-year withdrawal rate and a verdict. |
| **แปลผล** (Interpretation) | Up to eight plain-language findings: how far off the 25× rule is, what pushes the target up most, what brings it down most, how much to save each month, the earliest retirement age, the chance of success if you trust the 25× rule as it is, the range of outcomes, and how much each 1,000 baht of monthly spending is worth. |
| **ทำไมไม่ใช่ 25 เท่า** (Why not 25×) | A waterfall from the 25× figure to yours, adding one factor at a time: yearly lump costs and health, retirement length and portfolio, health costs that grow faster than inflation, fees, tax, post-retirement income and (if ticked) cutting spending in bad years. |
| **เส้นทางเงิน** (Money path) | A fan chart of the portfolio by age: the median and the band from the worst 10% to the best 10% of the simulated paths, with a table view. |
| **อัตราถอน** (Withdrawal rates) | For first-year withdrawal rates from 3% to 4.5%, plus your own: the multiple, the money needed and the chance it lasts. |

## How it calculates

- All amounts are in today's baht, after inflation. Monthly savings and post-retirement income are assumed to rise with inflation.
- Yearly real returns are drawn from a normal distribution for 1,000 paths, using the portfolio's mean and volatility, with a stock–bond correlation of 0.1. A fixed seed means the same paths are used on every run, so results don't jump when an input changes.
- **Money needed** is the smallest pot at the retirement age that lasts to the end age in the chosen share of paths (80%, 90% or 95%). It is found by bisection.
- Fees are taken from the return each year. Tax is a share of every withdrawal. Health costs grow from today's level at the health inflation rate, net of general inflation.
- The "cut spending" option lowers base spending (not health costs) by 10% in any year the portfolio is more than 20% below its value at retirement.

The three return presets (real mean / volatility per year) are rough assumptions, not historical data:

| Preset | Stocks | Bonds |
|---|---|---|
| หุ้นโลก มองอนาคตแบบระวัง (cautious global) | 5.5% / 17% | 1.5% / 6% |
| ใกล้เคียงอดีตตลาดสหรัฐฯ (close to the US past) | 8.5% / 20% | 2.5% / 8% |
| เน้นสินทรัพย์ไทย (Thai assets) | 5% / 22% | 1% / 4% |

## Where the data is kept

The inputs are saved in the browser's `localStorage` under the key `ffcalc_v1`. Nothing is sent anywhere. **คัดลอกลิงก์ผลลัพธ์** (Copy link) puts the inputs in the link's hash, so a shared link opens with the same numbers.

This is a thinking tool, not investment advice.
