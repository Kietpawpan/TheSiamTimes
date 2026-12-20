# Capital (รายรับ รายจ่าย และเงินออม)

A budget and savings calculator, in Thai or English. You enter income and expenses one item at a time, and a pie chart redraws at once to show each item's share of income and how much is left to save, or how far you are in the red. A second section projects the savings forward (20 years by default) at a compound annual return you choose.

The whole app is one HTML file with no build step: open `index.html` in a browser. On the site it is at https://thesiamtimes.com/Capital/ (the old address, `/CashFlow/`, redirects here). It is linked from the menu bar of the front page as **Capital**, after *English*.

## Icon

`icon.svg` is a black square holding a white pie chart, with its top-right slice lifted out in yellow: what is left over and saved. The app uses it as its favicon and in its header, and the front page shows it beside the menu link. `apple-touch-icon.png` (180×180, square corners, since iOS rounds them) is the same drawing for the home screen of a phone.

## What it does

| Section | What you do there |
|---|---|
| **รายรับ–รายจ่าย** (Income and spending) | Add each item as income or an expense, with an amount per day, week, month or year. Common names are one tap away. While you type an amount, the pie already shows the new item, hatched, and the line under the form says what share of income it takes. Saved items can be edited or deleted in place (with undo). The headline shows what is left to save, or the shortfall, per month or per year. |
| **เงินสะสม 20 ปี** (Savings over 20 years) | Set the annual return, the savings you already have, the number of years (1–60), inflation, and the interest paid when the balance goes below zero. A yellow card gives the balance at the end, split into what you saved yourself and what the return added, with its value in today's money and the year a milestone is reached. Under it, the card says how much a month you could spend if you stopped saving after the last year and lived on the return alone, leaving the balance untouched, with that sum in today's money and set against what you spend now. A line chart (hover, tap, or use the arrow keys) and a year-by-year table show every year. |

### How the pie is built

- **Money left over**: the whole circle is income. Each expense is a slice, and the black slice is what is left to save.
- **Spending more than you earn**: the whole circle is spending, since income cannot cover it. A bar above the pie shows how much of the spending income covers and how much is missing.
- More than six expenses: the six largest get their own colour and the rest are grouped into a grey "อื่น ๆ" (other) slice in the pie.
- The table under the pie lists every expense on its own, grouped ones too, with its amount and share, from the largest share to the smallest, then what is left to save. Grouped expenses have a grey swatch, and pointing at one lights up the "อื่น ๆ" slice. The pie itself keeps the order the items were entered in, so its colours stay in the order they were checked for side by side, and each item keeps its colour wherever it sits in the table.

### How the projection is worked out

- What is left each month is saved at the end of every month, the same amount every month.
- The annual return is compounded monthly at the equivalent monthly rate, so a 5% year really is 5%.
- If the balance falls below zero, it grows at the debt interest rate (16% by default) instead of the return.
- Income and spending stay as entered. They are not raised with inflation, and no tax or fees are taken off.
- "เทียบค่าเงินวันนี้" (in today's money) divides each balance by the inflation built up by that year.
- Living on the return ("กินดอก"): the balance at the end of the last year × the annual return ÷ 12. Only the return is spent, so the balance stays the same, but what that monthly sum buys still falls with inflation every year. None is shown when the return is 0% or less, or the balance is below zero.

## Thai and English

*ไทย | English*, in the header, switches every word on the page: labels, buttons, messages, the pie, the chart, the table and the PDF. The choice is kept with the data, so the page opens in the same language next time. A link ending in `?lang=en` (or `?lang=th`) opens the page in that language whatever was chosen before.

- **Item names.** A name is stored as it was typed, usually in Thai. In English, the app looks it up in a built-in Thai–English list that covers the suggested names, the sample and common budget items (เงินเดือน → Salary, ค่าอาหาร → Food, ค่าน้ำค่าไฟ → Water and electricity, and so on); spaces and the two ways of typing ำ do not matter. A name that is not on the list stays in Thai until you give it an English one.
- **Your own English name.** In English, the name boxes in the list hold the English name, with the Thai name shown faintly when a box is empty. Typing in one keeps an English name beside the Thai one (`en`), and switching back to Thai shows the Thai name again. Emptying the box goes back to the list's translation, or to the Thai name. A suggested name picked in English is stored in Thai, so it reads correctly in both.
- **Years and dates.** Thai uses Buddhist Era years (พ.ศ. 2579) and Thai month names. English uses Common Era years (2036) and English dates. Money stays in baht (฿) in both.

## Saving as PDF

*บันทึกเป็น PDF* (save as PDF), in the header, opens the browser's print dialog, where *Save as PDF* (*บันทึกเป็น PDF*) gives the file. Pressing Ctrl+P or ⌘P does the same. A print stylesheet turns the page into an A4 report, always in light colours, in this order:

1. The date, what is left to save (or the shortfall), the pie beside the table of every expense, total income and spending, and each income as entered.
2. The assumptions (return, savings to start with, years, inflation, debt interest) and the yellow card, in two columns: the balance at the end, and the monthly income from living on the return. Then the line chart.
3. The year-by-year table and how it is worked out.

The report flows from page to page with no forced page breaks, so a page never holds a single stray row. The heading, assumptions and yellow card move to the next page together when they do not fit, and so do the chart, the income table and each table row. The layout keeps to block flow and floats where a page may break, because Safari does not split grid or flex layouts across pages cleanly. A typical budget fills three pages.

The form, the editable lists, the buttons and the settings are left out. So is an item still being typed in the form: the report shows only saved items. The report is in the language the page is showing. The suggested file name is *Capital* and the date. Some in-app browsers, such as the ones inside chat apps, do not open a print dialog: open the page in Safari or Chrome first.

## Where the data is kept

In the browser's `localStorage`, under the key `cashflow_v1` (the key keeps the app's first name, so data saved before the rename still loads). Nothing is sent anywhere. Under *สำรองหรือย้ายข้อมูล* (back up or move data) you can copy all the data as text and paste it into another browser with *นำเข้า* (import).

The app opens empty, with the form set to add income first. *ใส่ข้อมูลตัวอย่าง* (load sample) fills in sample figures, marked as samples, and *ล้างทั้งหมด* (clear all) empties it again, both with undo. The return, years, inflation and debt interest start at 5%, 20, 2% and 16%.

Data: `items` (each with `id`, `kind` `in` or `out`, `name`, `amt`, `per` `d`/`w`/`m`/`y`, and `en` when an English name was typed), `rate`, `start`, `years`, `infl`, `debt`, `view` (1 for per month, 12 for per year) and `lang` (`th` or `en`). Data without `lang` opens in Thai.

This is a calculator, not financial advice.
