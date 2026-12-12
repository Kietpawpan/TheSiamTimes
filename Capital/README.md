# Capital (รายรับ รายจ่าย และเงินออม)

A Thai budget and savings calculator. You enter income and expenses one item at a time, and a pie chart redraws at once to show each item's share of income and how much is left to save, or how far you are in the red. A second section projects the savings forward (20 years by default) at a compound annual return you choose, then works out how much you could spend each month after you stop saving, living on the return so the capital never goes down.

The whole app is one HTML file with no build step: open `index.html` in a browser. On the site it is at https://thesiamtimes.com/Capital/ (the old address, `/CashFlow/`, redirects here). It is linked from the menu bar of the front page as **Capital**, after *English*.

## Icon

`icon.svg` is a black square holding a white pie chart, with its top-right slice lifted out in yellow: what is left over and saved. The app uses it as its favicon and in its header, and the front page shows it beside the menu link. `apple-touch-icon.png` (180×180, square corners, since iOS rounds them) is the same drawing for the home screen of a phone.

## What it does

| Section | What you do there |
|---|---|
| **รายรับ–รายจ่าย** (Income and spending) | Add each item as income or an expense, with an amount per day, week, month or year. Common names are one tap away. While you type an amount, the pie already shows the new item, hatched, and the line under the form says what share of income it takes. Saved items can be edited or deleted in place (with undo). The headline shows what is left to save, or the shortfall, per month or per year. |
| **เงินสะสม 20 ปี** (Savings over 20 years) | Set the annual return, the savings you already have, the number of years (1–60), inflation, and the interest paid when the balance goes below zero. A yellow card gives the balance at the end, split into what you saved yourself and what the return added, with its value in today's money and the year a milestone is reached. A line chart (hover, tap, or use the arrow keys) and a year-by-year table show every year. |

### How the pie is built

- **Money left over**: the whole circle is income. Each expense is a slice, and the black slice is what is left to save.
- **Spending more than you earn**: the whole circle is spending, since income cannot cover it. A bar above the pie shows how much of the spending income covers and how much is missing.
- More than six expenses: the six largest get their own colour and the rest are grouped into a grey "อื่น ๆ" (other) slice. The table under the pie lists every slice with its amount and share.

### Living on the return after you stop saving

A black card under the result answers: if you stop saving at the end of the last year, how much can you spend each month, for as long as you like, without the capital ever going down?

- The monthly amount is the balance × the monthly equivalent of the return, so the balance is back where it started at the end of every month. By default the return is the same as while saving. *ผลตอบแทนหลังหยุดออม* (return after you stop saving) can set a lower one, since many people take less risk once they stop working.
- The card also gives the amount per year and in today's money, and what share of today's monthly spending it covers. Where it applies, it adds the year the return first covers all of today's spending, in today's money.
- **Keeping pace with inflation:** to keep the capital's buying power and not just its number, the card gives a smaller first-year amount that then rises with inflation each year: balance × (return − inflation) × monthly rate ÷ return. If the return does not beat inflation, the card says so.
- The last column of the yearly table gives the monthly amount if you stopped saving at the end of that year.

### How the projection is worked out

- What is left each month is saved at the end of every month, the same amount every month.
- The annual return is compounded monthly at the equivalent monthly rate, so a 5% year really is 5%.
- If the balance falls below zero, it grows at the debt interest rate (16% by default) instead of the return.
- Income and spending stay as entered. They are not raised with inflation, and no tax or fees are taken off.
- "เทียบค่าเงินวันนี้" (in today's money) divides each balance by the inflation built up by that year.

## Where the data is kept

In the browser's `localStorage`, under the key `cashflow_v1` (the key keeps the app's first name, so data saved before the rename still loads). Nothing is sent anywhere.

Under **เก็บข้อมูลเป็นไฟล์** (keep the data as a file):
- *บันทึกเป็นไฟล์ (.json)* saves every item and setting to `capital-YYYY-MM-DD.json` on the device. On the website this is an ordinary browser download. Inside a Claude artifact, which blocks ordinary downloads, it goes through the platform's `downloads` capability.
- *เปิดไฟล์ที่บันทึกไว้* opens such a file and replaces what is in the app, with undo.
- *หรือคัดลอกเป็นข้อความ* (or copy as text) is the fallback for browsers that cannot save files, such as some chat apps' built-in browsers. You copy the data as text and later paste it back with *นำเข้า* (import).

The file is pretty-printed JSON: `{"app": "Capital", "saved": "YYYY-MM-DD HH:MM", "data": {…}}`, where `data` holds the fields listed below. Import also accepts the bare `data` object, which is what the copy-as-text box holds.

The app opens empty, with the form set to add income first. *ใส่ข้อมูลตัวอย่าง* (load sample) fills in sample figures, marked as samples, and *ล้างทั้งหมด* (clear all) empties it again, both with undo. The return, years, inflation and debt interest start at 5%, 20, 2% and 16%.

Data: `items` (each with `id`, `kind` `in` or `out`, `name`, `amt` and `per` `d`/`w`/`m`/`y`), `rate`, `start`, `years`, `infl`, `debt`, `rate2` (the return after you stop saving; `null` means the same as `rate`) and `view` (1 for per month, 12 for per year).

This is a calculator, not financial advice.
