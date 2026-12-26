// node export.js OUTDIR png WIDTH page ...   |   node export.js OUTDIR pdf FILE
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , out, mode, arg, ...pages] = process.argv, two = n => String(n).padStart(2, '0');
const css = [['Shantell', 'ShantellSans-600'], ['ShantellB', 'ShantellSans-800'], ['Londrina', 'LondrinaSolid-900'], ['Bangers', 'Bangers-400'], ['Yuji', 'YujiBoku-400'], ['WenKai', 'LXGWWenKaiTC-700']]
  .map(([n, f]) => `@font-face{font-family:${n};src:url(file://${__dirname}/fonts/${f}.ttf)}`).join('');
(async () => {
  const b = await chromium.launch(), tmp = path.resolve(out, `_${process.pid}.html`);
  const show = async (p, body, extra) => { fs.writeFileSync(tmp, `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Journey to the West</title><style>${css}*{margin:0}svg{display:block}${extra}</style>${body}`); await p.goto('file://' + tmp); await p.evaluate(() => document.fonts.ready); };
  const svg = n => fs.readFileSync(path.join(out, `p${two(n)}.svg`), 'utf8');
  if (mode === 'pdf') {
    const p = await b.newPage(); let body = '';
    for (let n = 1; n <= 24; n++) body += `<section>${svg(n).replace(/width="1000" height="1414"/, 'width="100%" height="100%" preserveAspectRatio="none"')}</section>`;
    await show(p, body, '@page{size:210mm 297mm;margin:0}section{width:210mm;height:297mm;overflow:hidden;break-after:page;break-inside:avoid}section:last-child{break-after:auto}');
    await p.pdf({ path: arg, preferCSSPageSize: true, printBackground: true });
  } else {
    const p = await b.newPage({ viewport: { width: 1000, height: 1414 }, deviceScaleFactor: +arg / 1000 });
    for (const n of pages) { await show(p, svg(n), ''); await p.screenshot({ path: path.join(out, `p${two(n)}.png`) }); }
  }
  fs.unlinkSync(tmp); await b.close();
})();
