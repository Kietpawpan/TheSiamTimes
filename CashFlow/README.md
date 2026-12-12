# Cash Flow (รายรับ รายจ่าย และเงินออม)

A Thai budget and savings calculator. You enter income and expenses one item at a time, and a pie chart redraws at once to show each item's share of income and how much is left to save, or how far you are in the red. A second section projects the savings forward (20 years by default) at a compound annual return you choose.

The whole app is one HTML file with no build step: open `index.html` in a browser. On the site it is at https://thesiamtimes.com/CashFlow/. It is not linked from the front page of the site yet.

## What it does

| Section | What you do there |
|---|---|
| **รายรับ–รายจ่าย** (Income and spending) | Add each item as income or an expense, with an amount per day, week, month or year. Common names are one tap away. While you type an amount, the pie already shows the new item, hatched, and the line under the form says what share of income it takes. Saved items can be edited or deleted in place (with undo). The headline shows what is left to save, or the shortfall, per month or per year. |
| **เงินสะสม 20 ปี** (Savings over 20 years) | Set the annual return, the savings you already have, the number of years (1–60), inflation, and the interest paid when the balance goes below zero. A yellow card gives the balance at the end, split into what you saved yourself and what the return added, with its value in today's money and the year a milestone is reached. A line chart (hover, tap, or use the arrow keys) and a year-by-year table show every year. |

### How the pie is built

- **Money left over**: the whole circle is income. Each expense is a slice, and the black slice is what is left to save.
- **Spending more than you earn**: the whole circle is spending, since income cannot cover it. A bar above the pie shows how much of the spending income covers and how much is missing.
- More than six expenses: the six largest get their own colour and the rest are grouped into a grey "อื่น ๆ" (other) slice. The table under the pie lists every slice with its amount and share.

### How the projection is worked out

- What is left each month is saved at the end of every month, the same amount every month.
- The annual return is compounded monthly at the equivalent monthly rate, so a 5% year really is 5%.
- If the balance falls below zero, it grows at the debt interest rate (16% by default) instead of the return.
- Income and spending stay as entered. They are not raised with inflation, and no tax or fees are taken off.
- "เทียบค่าเงินวันนี้" (in today's money) divides each balance by the inflation built up by that year.

## Where the data is kept

In the browser's `localStorage`, under the key `cashflow_v1`. Nothing is sent anywhere. Under *สำรองหรือย้ายข้อมูล* (back up or move data) you can copy all the data as text and paste it into another browser with *นำเข้า* (import). On first open the app shows sample figures, marked as samples. *ล้างทั้งหมด* (clear all) starts from zero, with undo.

Data: `items` (each with `id`, `kind` `in` or `out`, `name`, `amt` and `per` `d`/`w`/`m`/`y`), `rate`, `start`, `years`, `infl`, `debt` and `view` (1 for per month, 12 for per year).

This is a calculator, not financial advice.
