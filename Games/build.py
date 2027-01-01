"""สร้างหน้าเว็บร้าน Games: หน้าร้านอังกฤษ index.html (ตั้งต้น) และไทย th.html + หน้าเกมสองภาษา <id>-en.html และ <id>.html

ใช้: python3 build.py     (อย่าแก้ไฟล์ .html ในโฟลเดอร์นี้โดยตรง จะถูกเขียนทับ)

เพิ่มเกม: เพิ่มรายการใน GAMES แล้ววางไอคอนที่ img/<id>.webp
ภาพหน้าจอ: วางที่ img/<id>-iphone-1.webp, -2 ... และ img/<id>-ipad-1.webp ... พร้อมคำบรรยายภาพใน shots ให้ครบทุกภาพ
ข้อมูลของเกมตรงกับหน้า App Store เมื่อเกมออกรุ่นใหม่ให้แก้ตาม
"""
import html
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = "https://thesiamtimes.com/Games/"
E = html.escape

UI = {
    "en": dict(locale="en_US", shop="index.html", other="th.html", other_lang="th", switch="ภาษาไทย", skip="Skip to content", home="Front page",
               h1="Games, the game shop of The Siam Times", title="Games: the game shop", on_shelf="On the shelf", foot="The game shop of",
               desc="Games for iPhone and iPad from The Siam Times. Pick one off the shelf, see the screenshots and details, and get it on the App Store.",
               get="Get it on the App Store", details="See details", icon="App icon of", crumbs="Breadcrumb",
               iphone="iPhone screenshots", ipad="iPad screenshots", about="About this game", ratings="Ratings and reviews", new="What’s new",
               privacy="App privacy", access="Accessibility", info="Information", iap="In-app purchases", policy="Read the privacy policy"),
    "th": dict(locale="th_TH", shop="th.html", other="index.html", other_lang="en", switch="English", skip="ข้ามไปเนื้อหา", home="กลับหน้าแรก",
               h1="ร้านเกม Games ของ The Siam Times", title="Games ร้านเกม", on_shelf="เกมบนชั้น", foot="ร้านเกมของ",
               desc="เกมสำหรับ iPhone และ iPad จาก The Siam Times เลือกเกมจากชั้น ดูภาพหน้าจอและรายละเอียด แล้วโหลดจาก App Store",
               get="โหลดจาก App Store", details="ดูรายละเอียด", icon="ไอคอนเกม", crumbs="ตำแหน่งหน้า",
               iphone="ภาพหน้าจอ iPhone", ipad="ภาพหน้าจอ iPad", about="เกี่ยวกับเกมนี้", ratings="คะแนนและรีวิว", new="มีอะไรใหม่",
               privacy="ความเป็นส่วนตัวของแอพ", access="การช่วยการเข้าถึง", info="ข้อมูล", iap="การซื้อภายในแอพ", policy="อ่านนโยบายความเป็นส่วนตัว"),
}

GAMES = [
    dict(
        id="kettle", title="Kettle & Co.", maker="Monte Kietpawpan", privacy="../kettleandco-privacy.html",
        en=dict(
            store="https://apps.apple.com/us/app/kettle-co/id6839190901",
            sub="A cosy little office tycoon", offer="Free, with in-app purchases", meta="iPhone and iPad · Simulation · Ages 4+",
            blurb="Rent one small room, hire a few odd characters and grow a busy little office. No ads, no timers, no energy bars.",
            ribbon=[("Age", "4+"), ("Category", "Simulation"), ("Price", "Free"), ("Language", "English"), ("Size", "12.5 MB")],
            about=[
                "Put the kettle on and start something small.",
                "You’ve rented a little room with a kettle and big plans. Start a software studio, a little shop, a creative agency or a kitchen &amp; café. Hire people you’ll grow fond of, take on cosy jobs for the neighbourhood, and watch your team work, chat and wander off for a cuppa in a bright, living office that grows with you.",
                ("A team with personality", "Twelve people, each with their own habits: the early bird who’s in before everyone, the night owl who hits their stride after lunch, the chatterbox who turns every tea break into a catch-up, the mentor who makes everyone around them better. Keep them happy and they’ll keep you in business."),
                ("A living office", "Every desk, plant and person is a little 3D model in a bright isometric office. Pinch to look closer, tap anyone to see how they’re doing, and watch Biscuit the office cat wander about between naps."),
                ("Grow at your own pace", [
                    "Take on jobs for bakeries, bookshops, film crews and more",
                    "Pay wages on Fridays and keep your reputation climbing",
                    "Make the place comfy: sofas, plants, a record player, a proper kettle",
                    "Move from a rented room to a corner office, a studio and beyond",
                    "Back the shops on your street and watch them grow",
                    "Little story moments that ask what kind of boss you are"]),
                ("No pressure", "No ads. No timers to wait on. No energy bars. It plays offline, and pausing is one tap away."),
                "The first business and the first three offices are free. A one-time Full Company unlock adds the two biggest offices, more businesses and the whole street. Two optional office styles and optional tips support the maker; tips change nothing but a little mug on the kettle counter.",
            ],
            shots=dict(iphone=["jobs on the go and the office", "Maya Brooks, the chatterbox", "the team, with the office close up", "making the studio cosy", "shops on the street to back", "office styles and Full Company"],
                       ipad=["jobs on the go and the office", "the team", "making the studio cosy", "shops on the street to back"]),
            ratings="The App Store does not have enough ratings yet to show a score.",
            new=("Version 1.0 · 24 December 2026", "First release."),
            privacy_h="Data not collected", privacy_p="The developer does not collect any data from this app.",
            access="The developer has not yet said which accessibility features this app supports.",
            info=[("Seller", "Monte Kietpawpan"), ("Size", "12.5 MB"), ("Category", "Simulation"),
                  ("iPhone", "iOS 17.0 or later"), ("iPad", "iPadOS 17.0 or later"), ("Mac", "macOS 14.0 or later, with an Apple M1 chip or later. Designed for iPad, not verified for macOS."),
                  ("Apple Vision", "visionOS 1.0 or later"), ("Language", "English"), ("Age rating", "4+"), ("Copyright", "© 2026 Monte Kietpawpan")],
            iap=[("Full Company", "$4.99"), ("Night Shift style", "$1.99"), ("Greenhouse style", "$1.99"),
                 ("A cup of tea", "$0.99"), ("Tea and a biscuit", "$2.99"), ("Cake for the whole office", "$4.99")],
            iap_note="Prices on the US App Store. They differ by country.",
        ),
        th=dict(
            store="https://apps.apple.com/th/app/kettle-co/id6839190901",
            sub="เกมบริหารออฟฟิศเล็ก ๆ แสนอบอุ่น", offer="ฟรี มีการซื้อภายในแอพ", meta="iPhone และ iPad · เกมจำลองสถานการณ์ · อายุ 4+",
            blurb="เช่าห้องเล็ก ๆ หนึ่งห้อง จ้างคนแปลก ๆ สักสองสามคน แล้วสร้างออฟฟิศที่คึกคัก ไม่มีโฆษณา ไม่มีตัวจับเวลา ไม่มีแถบพลังงาน",
            ribbon=[("อายุ", "4+"), ("หมวดหมู่", "จำลองสถานการณ์"), ("ราคา", "ฟรี"), ("ภาษา", "อังกฤษ"), ("ขนาด", "12.5 MB")],
            about=[
                "ตั้งกาต้มน้ำ แล้วเริ่มอะไรเล็ก ๆ กัน",
                "คุณเช่าห้องเล็ก ๆ ที่มีกาต้มน้ำหนึ่งใบกับแผนการใหญ่โต เปิดสตูดิโอซอฟต์แวร์ ร้านค้าเล็ก ๆ เอเจนซีครีเอทีฟ หรือครัวและคาเฟ่ จ้างคนที่คุณจะค่อย ๆ ผูกพัน รับงานน่ารัก ๆ จากเพื่อนบ้าน แล้วดูทีมทำงาน คุยกัน และเดินไปชงชา ในออฟฟิศสดใสมีชีวิตชีวาที่โตไปพร้อมกับคุณ",
                ("ทีมงานที่มีนิสัยเป็นของตัวเอง", "สิบสองคน แต่ละคนนิสัยไม่เหมือนกัน คนตื่นเช้าที่มาถึงก่อนใคร คนนอนดึกที่เครื่องติดหลังมื้อเที่ยง คนช่างคุยที่เปลี่ยนทุกช่วงพักดื่มชาเป็นวงสนทนา และพี่เลี้ยงที่ทำให้ทุกคนรอบตัวเก่งขึ้น ดูแลให้พวกเขามีความสุข แล้วพวกเขาจะช่วยให้ธุรกิจของคุณอยู่ได้"),
                ("ออฟฟิศที่มีชีวิต", "โต๊ะ ต้นไม้ และคนทุกคนเป็นโมเดล 3 มิติชิ้นเล็ก ๆ ในออฟฟิศสดใสมุมมองไอโซเมตริก ใช้สองนิ้วซูมดูใกล้ ๆ แตะใครก็ได้เพื่อดูว่าเขาเป็นอย่างไร และดูบิสกิต แมวประจำออฟฟิศ เดินเล่นไปมาระหว่างงีบ"),
                ("โตตามจังหวะของคุณ", [
                    "รับงานจากร้านเบเกอรี ร้านหนังสือ กองถ่ายหนัง และอื่น ๆ",
                    "จ่ายค่าจ้างทุกวันศุกร์ และทำให้ชื่อเสียงดีขึ้นเรื่อย ๆ",
                    "แต่งออฟฟิศให้น่าอยู่ด้วยโซฟา ต้นไม้ เครื่องเล่นแผ่นเสียง และกาต้มน้ำดี ๆ สักใบ",
                    "ย้ายจากห้องเช่าไปออฟฟิศหัวมุม สตูดิโอ และไกลกว่านั้น",
                    "สนับสนุนร้านค้าบนถนนของคุณ แล้วดูร้านเติบโต",
                    "เรื่องราวสั้น ๆ ที่ถามว่าคุณเป็นหัวหน้าแบบไหน"]),
                ("ไม่กดดัน", "ไม่มีโฆษณา ไม่ต้องรอตัวจับเวลา ไม่มีแถบพลังงาน เล่นได้โดยไม่ต้องต่อเน็ต และแตะครั้งเดียวก็หยุดพักได้"),
                "ธุรกิจแรกและออฟฟิศสามแห่งแรกเล่นฟรี ปลดล็อก Full Company ครั้งเดียว ได้ออฟฟิศใหญ่ที่สุดสองแห่ง ธุรกิจเพิ่ม และถนนทั้งสาย มีสไตล์ออฟฟิศสองแบบและทิปให้เลือกซื้อเพื่อสนับสนุนผู้สร้าง ทิปไม่เปลี่ยนอะไรในเกม นอกจากเพิ่มแก้วใบเล็กบนเคาน์เตอร์กาต้มน้ำ",
            ],
            shots=dict(iphone=["งานที่กำลังทำและออฟฟิศ", "Maya Brooks คนช่างคุย", "ทีมงานและออฟฟิศระยะใกล้", "แต่งสตูดิโอให้น่าอยู่", "ร้านบนถนนที่สนับสนุนได้", "สไตล์ออฟฟิศและ Full Company"],
                       ipad=["งานที่กำลังทำและออฟฟิศ", "ทีมงาน", "แต่งสตูดิโอให้น่าอยู่", "ร้านบนถนนที่สนับสนุนได้"]),
            ratings="App Store ยังมีคะแนนไม่มากพอที่จะแสดงผล",
            new=("เวอร์ชัน 1.0 · 24 ธันวาคม 2569", "เปิดตัวครั้งแรก"),
            privacy_h="ไม่มีการเก็บข้อมูล", privacy_p="ผู้พัฒนาไม่เก็บข้อมูลใด ๆ จากแอพนี้",
            access="ผู้พัฒนายังไม่ได้ระบุว่าแอพนี้รองรับคุณสมบัติการช่วยการเข้าถึงใดบ้าง",
            info=[("ผู้ขาย", "Monte Kietpawpan"), ("ขนาด", "12.5 MB"), ("หมวดหมู่", "จำลองสถานการณ์"),
                  ("iPhone", "iOS 17.0 ขึ้นไป"), ("iPad", "iPadOS 17.0 ขึ้นไป"), ("Mac", "macOS 14.0 ขึ้นไป และชิป Apple M1 ขึ้นไป ออกแบบมาสำหรับ iPad ยังไม่ได้ตรวจสอบสำหรับ macOS"),
                  ("Apple Vision", "visionOS 1.0 ขึ้นไป"), ("ภาษา", "อังกฤษ"), ("เรตอายุ", "4+"), ("ลิขสิทธิ์", "© 2026 Monte Kietpawpan")],
            iap=[("Full Company", "฿199"), ("Night Shift style", "฿79"), ("Greenhouse style", "฿79"),
                 ("A cup of tea", "฿29"), ("Tea and a biscuit", "฿99"), ("Cake for the whole office", "฿199")],
            iap_note="ราคาใน App Store ประเทศไทย",
        ),
    ),
]

FONTS = "https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&amp;family=Noto+Serif+Thai:wght@600&amp;family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400&amp;display=swap"


def page_name(g, lang):
    return g["id"] + ("-en.html" if lang == "en" else ".html")


def page(lang, name, other, title, desc, body):
    """โครงของทุกหน้า: other คือหน้าเดียวกันในอีกภาษา"""
    u = UI[lang]
    url, other_url = (SITE + ("" if x == "index.html" else x) for x in (name, other))
    alts = {lang: url, u["other_lang"]: other_url}
    alt = "\n".join(f'<link rel="alternate" hreflang="{k}" href="{alts[k]}">' for k in ("en", "th"))
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
{alt}
<link rel="icon" href="icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="The Siam Times">
<meta property="og:locale" content="{u['locale']}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{SITE}img/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="../Books/books.css">
<link rel="stylesheet" href="games.css">
</head>
<body>
<a class="skip" href="#main">{u['skip']}</a>
<header class="bar">
<div class="top">
<div class="brand"><a class="paper" href="../index.html" lang="en">The Siam Times</a><a class="shop" href="{u['shop']}" lang="en">Games</a></div>
<a class="lang" href="{other}" lang="{u['other_lang']}" hreflang="{u['other_lang']}">{u['switch']}</a>
</div>
</header>
<main id="main">
{body}
</main>
<footer class="foot"><p>{u['foot']} <a href="../index.html" lang="en">The Siam Times</a></p></footer>
</body>
</html>
"""


def icon(g, lang, size):
    return f'<img src="img/{g["id"]}.webp" width="464" height="464" sizes="{size}" alt="{UI[lang]["icon"]} {E(g["title"])}">'


def store(lang):
    u, items = UI[lang], []
    for g in GAMES:
        t, link = g[lang], page_name(g, lang)
        items.append(f"""<li class="book">
<a class="app" href="{link}" tabindex="-1" aria-hidden="true">{icon(g, lang, '200px')}</a>
<div class="info">
<h3 lang="en"><a href="{link}">{E(g['title'])}</a></h3>
<p class="by">{t['sub']}</p>
<p class="blurb">{t['blurb']}</p>
<p class="meta">{t['meta']}<br>{t['offer']}</p>
<p class="act"><a class="btn" href="{link}">{u['details']}</a><a href="{t['store']}">{u['get']}</a></p>
</div>
</li>""")
    body = f"""<h1 class="sr">{u['h1']}</h1>
<section class="zone" aria-labelledby="shelf-h">
<h2 id="shelf-h">{u['on_shelf']}</h2>
<ul class="shelf">
""" + "\n".join(items) + "\n</ul>\n</section>"
    return page(lang, u["shop"], u["other"], f"{u['title']} | The Siam Times", u["desc"], body)


def shots(g, lang, device):
    u, files = UI[lang], sorted((HERE / "img").glob(f"{g['id']}-{device}-*.webp"))
    if not files:
        return ""
    from PIL import Image
    li = []
    for f, what in zip(files, g[lang]["shots"][device], strict=True):
        w, h = Image.open(f).size
        li.append(f'<li><img src="img/{f.name}" width="{w}" height="{h}" loading="lazy" alt="{E(g["title"])}: {E(what)}"></li>')
    return f'<h2 id="{device}-h">{u[device]}</h2>\n<ul class="shots" tabindex="0" aria-labelledby="{device}-h">\n' + "\n".join(li) + "\n</ul>\n"


def rows(pairs, cls="", lang=""):
    lang = f' lang="{lang}"' if lang else ""
    return f'<dl{cls}>' + "".join(f"<div><dt{lang}>{E(k)}</dt><dd>{E(v)}</dd></div>" for k, v in pairs) + "</dl>"


def text(x):
    """ย่อหน้า, (หัวข้อ, ย่อหน้า) หรือ (หัวข้อ, [รายการ])"""
    if isinstance(x, str):
        return f"<p>{x}</p>"
    h, t = x
    return f"<h3>{h}</h3>\n" + (f"<p>{t}</p>" if isinstance(t, str) else "<ul>\n" + "\n".join(f"<li>{i}</li>" for i in t) + "\n</ul>")


def product(g, lang):
    u, t = UI[lang], g[lang]
    about = "\n".join(text(x) for x in t["about"])
    body = f"""<nav class="crumbs" aria-label="{u['crumbs']}"><a href="{u['shop']}" lang="en">Games</a> <span aria-hidden="true">›</span> <span aria-current="page" lang="en">{E(g['title'])}</span></nav>
<article class="game">
<div class="lead">
<div class="app">{icon(g, lang, '200px')}</div>
<div>
<div class="names">
<h1 lang="en">{E(g['title'])}</h1>
<p class="sub">{t['sub']}</p>
<p class="by" lang="en">{g['maker']}</p>
</div>
<p class="act"><a class="btn" href="{t['store']}">{u['get']}</a></p>
<p class="offer">{t['offer']}</p>
</div>
</div>
{rows(t['ribbon'], ' class="ribbon"')}
{shots(g, lang, 'iphone')}{shots(g, lang, 'ipad')}<h2>{u['about']}</h2>
<div class="text">
{about}
</div>
<h2>{u['ratings']}</h2>
<p class="note">{t['ratings']}</p>
<h2>{u['new']}</h2>
<p class="note">{t['new'][0]}</p>
<p>{t['new'][1]}</p>
<h2>{u['privacy']}</h2>
<p><b>{t['privacy_h']}</b></p>
<p>{t['privacy_p']} <a href="{g['privacy']}">{u['policy']}</a></p>
<h2>{u['access']}</h2>
<p class="note">{t['access']}</p>
<h2>{u['iap']}</h2>
{rows(t['iap'], ' class="iap"', 'en')}
<p class="note">{t['iap_note']}</p>
<h2>{u['info']}</h2>
{rows(t['info'])}
</article>"""
    return page(lang, page_name(g, lang), page_name(g, u["other_lang"]), f"{g['title']} | Games, The Siam Times", t["blurb"], body)


def main():
    pages = {UI[x]["shop"]: store(x) for x in UI}
    pages |= {page_name(g, x): product(g, x) for g in GAMES for x in UI}
    for name, s in pages.items():
        (HERE / name).write_text(s, encoding="utf-8")
        print(name)


if __name__ == "__main__":
    main()
