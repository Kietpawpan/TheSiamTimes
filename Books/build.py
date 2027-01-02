"""สร้างหน้าเว็บร้าน Books ทั้งหมด: หน้าร้านอังกฤษ index.html (ตั้งต้น) และไทย th.html + หน้าหนังสือ + หน้าอ่านตัวอย่างของทุกเล่ม

ใช้: python3 build.py     (อย่าแก้ไฟล์ .html ในโฟลเดอร์นี้โดยตรง จะถูกเขียนทับ)

ข้อมูลอยู่ที่ BOOKS ด้านล่างและในโฟลเดอร์ src/  ตอนที่ 1 ของสามก๊กดึงจาก ../samkok/001*.html
เล่ม 9×9 Go ทั้งสองเล่ม: repo นี้เปิดสาธารณะ src/go9x9-*-sample.html จึงมีเฉพาะส่วนที่ให้อ่านฟรี ห้ามใส่เล่มเต็ม
เล่มทฤษฎีการวางแผน (ไทยและอังกฤษ): src/planning*-sample.html มีเฉพาะส่วนที่ให้อ่านฟรีเช่นกัน
เล่มงานควบคุมมลพิษภาครัฐ (ไทยและอังกฤษ): src/pollution*-sample.html มีเฉพาะส่วนที่ให้อ่านฟรีเช่นกัน ใช้หน้าตาเดียวกับเล่มทฤษฎีการวางแผน (kind="planning")
เล่มธรรมะเพื่อความเข้าใจถูก: src/dhamma-sample.html มีเฉพาะส่วนที่ให้อ่านฟรีเช่นกัน ใช้โครงเดียวกัน (kind="planning") เปลี่ยนสีด้วย skin="dhamma"
เล่ม 16 เครื่องมือแก้ปัญหางานควบคุมมลพิษ: src/tools16-sample.html มีเฉพาะส่วนที่ให้อ่านฟรีเช่นกัน ใช้โครงเดียวกัน (kind="planning") เปลี่ยนสีด้วย skin="tools16" เล่มนี้ไม่มีคำนำ จึงเปลี่ยนชื่อส่วนแรกด้วย pre="ก่อนเริ่มอ่าน"
เล่มเต๋าเต๋อจิง (ไทยและอังกฤษ): src/dao*-sample.html มีปกใน คำนำ และหลักการแปลที่ให้อ่านฟรี ใส่ไว้ที่ front=...
เล่มสามก๊ก (ไทยและอังกฤษ): src/samkok*-sample.html มีคำนำ ใส่ไว้ที่ front=... เช่นกัน ส่วนแรกของ front อยู่ก่อนสารบัญ ที่เหลืออยู่หลังสารบัญ
เล่ม The Elements of Style: src/elements-en-sample.html มีเฉพาะส่วนที่ให้อ่านฟรีเช่นกัน
เล่มที่ยังไม่มีลิงก์ซื้อ: ไม่ต้องใส่ buy หน้าเว็บจะบอกเองว่ายังไม่เปิดจำหน่าย เมื่อได้ลิงก์แล้วเพิ่ม buy="..." แล้วรันใหม่
"""
import html
import json
import re
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
SITE = "https://thesiamtimes.com/Books/"
SHOP = "Books"  # ชื่อร้านที่แสดงบนหน้าเว็บ
TOC = json.loads((HERE / "src/contents.json").read_text(encoding="utf-8"))
E = html.escape

UI = {
    "th": dict(
        locale="th_TH", zone="หนังสือไทย", zone_id="thai", shop="th.html", home="กลับหน้าแรก", search="ค้นหาชื่อหนังสือ ผู้แต่ง หรือตัวละคร", go="ค้นหา",
        all="ทั้งหมด", sample="อ่านตัวอย่างฟรี", details="ดูรายละเอียด", inside="ในตัวอย่างมี", cover="ปก", contents="สารบัญ",
        not_sold="ฉบับเต็มยังไม่เปิดจำหน่าย", full="ฉบับเต็ม PDF ราคา", buy="ซื้อที่ Gumroad", about="ข้อมูลหนังสือ", editions="เลือกภาษา", other="อีกเล่มบนชั้นนี้", back="หน้าหนังสือ",
        smaller="ลดขนาดตัวอักษร", larger="เพิ่มขนาดตัวอักษร", theme="สลับพื้นสว่างและพื้นมืด", a="ก", sections="ส่วนต่าง ๆ ของตัวอย่าง",
        readable="อ่านได้ในตัวอย่างนี้", next="ถัดไป", end="จบตัวอย่าง", to_book="กลับไปหน้าหนังสือ", also="อ่านตัวอย่าง", page="หน้า", back_cover="ปกหลัง",
        by_paper="เดอะ สยาม ไทมส์", notes="หมายเหตุ", free="ฟรี", crumbs="ตำแหน่งหน้า", skip="ข้ามไปเนื้อหา", start="เริ่มอ่าน"),
    "en": dict(
        locale="en_US", zone="International", zone_id="international", shop="index.html", home="Front page", search="Search by title, author or character", go="Search",
        all="All", sample="Read a free sample", details="See details", inside="In the sample", cover="Cover", contents="Contents",
        not_sold="The full book is not on sale yet", full="Full book, PDF:", buy="Buy on Gumroad", about="Book details", editions="Choose a language", other="Also on this shelf", back="Book page",
        smaller="Smaller text", larger="Larger text", theme="Switch between light and dark", a="A", sections="Parts of the sample",
        readable="In this sample", next="Next", end="End of the sample", to_book="Back to the book page", also="Read a sample of", page="page",
        by_paper="The Siam Times", notes="Notes", free="Free", crumbs="Breadcrumb", skip="Skip to content", start="Start reading",
        back_cover="Back cover"),
}

NAMES = "三國演義 三國志演義 三国演义 羅貫中 หลอกว้านจง Luo Guanzhong สามก๊ก Three Kingdoms Sanguo samkok เล่าปี่ กวนอู เตียวหุย ขงเบ้ง โจโฉ ซุนกวน ลิโป้ ตั๋งโต๊ะ จูล่ง สุมาอี้ จิวยี่ Liu Bei Guan Yu Zhang Fei Zhuge Liang Kongming Cao Cao Sun Quan Lu Bu Lü Bu Dong Zhuo Zhao Yun Sima Yi Zhou Yu"
DAO = "道德經 道德经 老子 เต๋า เต๋าเต๋อจิง เต๋าเต็กเก็ง เหลาจื่อ เล่าจื๊อ เล่าจื่อ Dao De Jing Tao Te Ching Daodejing Laozi Lao Tzu Taoism Daoism หวังปี้ Wang Bi"

GO = "Principles of 9x9 Go 9×9 9x9go The Art of 9x9 Go หมากล้อม โกะ หนังสือโกะ 圍棋 围棋 囲碁 碁 바둑 weiqi baduk igo GoQuest KataGo Shodan dan kyu Go Seigen Miyamoto Naoki WGA"
PLAN = "planning plan strategy strategic operational SWOT TOWS system dynamics systems thinking logic model PDCA management การวางแผน ทฤษฎีการวางแผน แผนกลยุทธ์ แผนยุทธศาสตร์ แผนปฏิบัติการ พลวัตระบบ การจัดการ"
STYLE = "The Elements of Style William Strunk Jr. style guide writing grammar usage composition punctuation spelling comma apostrophe plain English ESL EFL exercises คู่มือการเขียน การเขียนภาษาอังกฤษ ไวยากรณ์ ไวยากรณ์อังกฤษ ภาษาอังกฤษ แกรมมาร์ เครื่องหมายวรรคตอน แบบฝึกหัด"
POLLUTION = "pollution control environment environmental law enforcement water quality air quality PM2.5 งานควบคุมมลพิษ มลพิษ สิ่งแวดล้อม กฎหมายสิ่งแวดล้อม คุณภาพน้ำ น้ำเสีย ฝุ่น เสียง กลิ่น ของเสียอันตราย เรื่องร้องเรียน คำสั่งทางปกครอง เจ้าพนักงานควบคุมมลพิษ เก็บตัวอย่าง มนตรี เกียรติเผ่าพันธ์ Pollution Control in the Public Sector Monte Kietpawpan Thailand Thai law monitoring sampling wastewater noise odor hazardous waste complaints"
DHAMMA = "dhamma dharma Buddhism Buddhist Buddha meditation mindfulness Four Noble Truths nibbana nirvana ธรรมะ ธรรม พุทธศาสนา พระพุทธเจ้า พุทธ อริยสัจสี่ อริยสัจ 4 มรรคมีองค์แปด ขันธ์ห้า ไตรลักษณ์ ปฏิจจสมุปบาท สมาธิ สติปัฏฐาน อานาปานสติ นิพพาน กรรม ทาน ศีล พระสูตร พระไตรปิฎก ม.กิตติวังโส กิตติวังโส"
TOOLS = "7 QC Tools QC tools quality control check sheet graph Pareto fishbone Ishikawa histogram scatter diagram control chart SWOT TOWS Impact/Effort Matrix Eisenhower Ansoff BCG Business Model Canvas BMC tree diagram causal loop diagram systems thinking root cause problem solving pollution control environment PM2.5 wastewater potash saline soil salinity เครื่องมือคุณภาพ เครื่องมือ 7 อย่าง ใบตรวจสอบ กราฟ พาเรโต ผังก้างปลา ก้างปลา ฮิสโตแกรม ผังการกระจาย แผนภูมิควบคุม แผนภาพต้นไม้ แผนภาพวงจรสาเหตุ แผนภาพเชิงกลยุทธ์ ไอเซนฮาวร์ โมเดลธุรกิจ วิเคราะห์สาเหตุ แก้ปัญหา มลพิษ สิ่งแวดล้อม น้ำเสีย ฝุ่น เหมืองแร่โพแทช โปแตช ดินเค็ม น้ำเค็ม ด่านขุนทด"

BOOKS = [
    dict(id="samkok", lang="th", kind="samkok", other="dao", edition="samkok-en", words=NAMES, price="149 บาท", buy="https://thesiamtimes.gumroad.com/l/hntogx",
         front=[("pre", "คำนำ", 2)],
         title="สามก๊ก", author="หลอกว้านจง (羅貫中)", unit="ตอนที่", size="120 ตอน", pages=1358,
         blurb="แผ่นดินฮั่นแตกออกเป็นสามก๊ก เล่าปี่ กวนอู เตียวหุย สาบานเป็นพี่น้องในสวนท้อ แล้วก้าวเข้าสู่ศึกชิงแผ่นดิน",
         about=["วรรณกรรมจีนที่คนไทยรู้จักกันมาตั้งแต่สมัยรัชกาลที่ 1 เล่มนี้กลับไปแปลใหม่จากต้นฉบับภาษาจีน เดินตามลำดับความเดิมครบทั้ง 120 ตอน และแปลบทกวีที่แทรกอยู่ตลอดเรื่องไว้ด้วย",
                "ชื่อตัวละครสำคัญยังเป็นชื่อที่คุ้นเคย เล่าปี่ กวนอู เตียวหุย โจโฉ ขงเบ้ง จึงอ่านคู่กับฉบับเจ้าพระยาพระคลัง (หน) ได้"],
         facts=[("ภาษา", "ไทย"), ("ต้นฉบับ", "三國志演義 ภาษาจีน"), ("ความยาว", "120 ตอน 1,358 หน้า ขนาด A5"), ("จัดทำโดย", "เดอะ สยาม ไทมส์"),
                ("การแปล", "แปลด้วยปัญญาประดิษฐ์ (AI) ยังไม่มีผู้เชี่ยวชาญตรวจทาน"), ("ภาพ", "ภาพปกและภาพประกอบสร้างด้วย AI")],
         credit='คำแปลนี้ทำด้วย AI และยังไม่มีผู้เชี่ยวชาญตรวจทาน ชื่อบุคคลบางชื่อถอดเสียงโดยประมาณ อักษรจีนในภาพประกอบใช้แบบอักษร <span lang="zh">教育部隸書</span> ของกระทรวงศึกษาธิการไต้หวัน (<a href="https://creativecommons.org/licenses/by-nd/3.0/tw/">CC BY-ND 3.0 TW</a>)'),
    dict(id="dao", lang="th", kind="dao", other="samkok", edition="dao-en", words=DAO, price="99 บาท", buy="https://thesiamtimes.gumroad.com/l/ygeiys",
         front=[("inside", "ปกใน", None), ("pre", "คำนำ", 7), ("how", "หลักการแปล", 8)],  # (ส่วนใน src/<id>-sample.html, ชื่อ, หน้าในเล่ม)
         title="เต๋าเต๋อจิง", author="เหลาจื่อ (老子)", unit="บทที่", size="81 บท", pages=100,
         blurb="คัมภีร์เต๋าครบ 81 บท ตัวบทจีนอยู่คู่กับคำแปลไทยทีละบรรทัด อ่านเพลินก็ได้ อ่านเทียบต้นฉบับก็ได้",
         about=["คัมภีร์เต๋าแปลใหม่จากตัวบทจีนฉบับหวังปี้ วางภาษาจีนกับภาษาไทยเคียงกันทุกบรรทัด ผู้อ่านจึงเห็นได้เองว่าคำไทยแต่ละคำมาจากไหน",
                "ท้ายบทมีหมายเหตุสั้น ๆ บอกจุดที่ตีความได้หลายทาง และจุดที่ฉบับโบราณเขียนต่างกัน"],
         facts=[("ภาษา", "ไทย เทียบจีน"), ("ต้นฉบับ", "道德經 ฉบับหวังปี้"), ("ความยาว", "81 บท 100 หน้า ขนาด A5"), ("จัดทำโดย", "เดอะ สยาม ไทมส์"),
                ("การแปล", "แปลโดยใช้ AI ช่วย ยังไม่มีผู้เชี่ยวชาญภาษาจีนโบราณตรวจทาน")],
         credit="คำแปลและหมายเหตุจัดทำจากภาษาจีนโดยใช้ AI ช่วย และยังไม่มีผู้เชี่ยวชาญภาษาจีนโบราณตรวจทาน"),
    dict(id="planning", lang="th", kind="planning", other="dao", edition="planning-en", words=PLAN, price="199 บาท", buy="https://thesiamtimes.gumroad.com/l/aoshov",
         title="ทฤษฎีการวางแผน", subtitle="จากจุดตั้งต้น สู่ยุทธศาสตร์ แบบจำลอง และการปฏิบัติ", author="เดอะ สยาม ไทมส์", unit="บทที่", size="17 บท", pages=200, share="img/share-planning-th.jpg",
         blurb="เมื่อใดควรทำแผนยุทธศาสตร์ เมื่อใดควรทำแผนปฏิบัติการ และแต่ละแผนควรใช้เครื่องมือใด",
         about=["การวางแผนมีสองมิติที่มักปนกัน คือจุดเริ่มต้น ซึ่งเป็นได้ทั้งปัญหาและเป้าหมาย กับระดับของการตัดสินใจ ซึ่งเป็นได้ทั้งยุทธศาสตร์และปฏิบัติการ หนังสือเล่มนี้แยกสองเรื่องนี้ออกจากกัน แล้วชี้ว่า SWOT, TOWS, พลวัตระบบ, Logic Model และ PDCA อยู่ตรงไหน",
                "กรณีลุ่มน้ำสมมติเดินเรื่องตั้งแต่บทที่ 6 ถึงบทที่ 16 จึงเห็นว่าผลของเครื่องมือหนึ่งกลายเป็นข้อมูลของอีกเครื่องมือหนึ่งอย่างไร ท้ายเล่มมีแบบฟอร์มสำหรับใช้งาน สมการของแบบจำลอง รายการตรวจแผน และกรณีฝึกปฏิบัติห้ากรณี"],
         facts=[("ภาษา", "ไทย"), ("ความยาว", "17 บท ใน 5 ภาค 200 หน้า ขนาด A5"), ("ราคา", "199 บาท"), ("จัดทำโดย", "เดอะ สยาม ไทมส์"),
                ("ตัวอย่างในเล่ม", "กรณีตัวอย่าง ตัวเลข และแบบจำลองทั้งหมดเป็นเรื่องสมมติ")],
         credit="สงวนลิขสิทธิ์ พ.ศ. 2570 เดอะ สยาม ไทมส์ (The Siam Times) หนังสือเล่มนี้เป็นงานเรียบเรียงเชิงทฤษฎี กรณีตัวอย่าง ตัวเลข และแบบจำลองทั้งหมดเป็นเรื่องสมมติ เนื้อหามิได้อ้างถึงบุคคล หน่วยงาน หรือสถานที่ใดเป็นการเฉพาะ"),
    dict(id="pollution", lang="th", kind="planning", other="planning", edition="pollution-en", words=POLLUTION, price="199 บาท", buy="https://thesiamtimes.gumroad.com/l/hwpji",
         title="งานควบคุมมลพิษภาครัฐ", subtitle="จากอำนาจหน้าที่และข้อเท็จจริง สู่การตัดสินใจที่ทำให้มลพิษลดลง", author="ดร.มนตรี เกียรติเผ่าพันธ์", unit="บทที่", size="25 บท", pages=202, share="img/share-pollution.jpg", ch1="มลพิษกับหน้าที่ของรัฐ",
         blurb="คู่มือทำงานจริงสำหรับคนทำงานสิ่งแวดล้อม ตั้งแต่รับเรื่องร้องเรียน เก็บตัวอย่าง ออกคำสั่ง จนถึงวัดว่ามลพิษลดลงหรือไม่",
         about=["เช้าวันจันทร์ โทรศัพท์ดังขึ้น ปลาตายเต็มคลอง ชาวบ้านชี้ไปที่โรงงาน คุณมีอำนาจทำอะไรได้บ้าง ต้องเก็บหลักฐานอย่างไร และจะรู้ได้อย่างไรว่าใครเป็นต้นเหตุจริง หนังสือเล่มนี้พาเดินตามคำถามเหล่านี้ด้วยวงจรห้าขั้น คือ รู้อำนาจ รู้ข้อเท็จจริง ตัดสินใจและบังคับใช้ สื่อสารและร่วมมือ และประเมินผลและเรียนรู้",
                "กรณี “คลองสมมติ” เดินเรื่องต่อเนื่องทั้งเล่ม จึงเห็นว่าตัวเลขจากห้องปฏิบัติการกลายเป็นคำสั่ง และคำสั่งกลายเป็นน้ำที่ดีขึ้นได้อย่างไร ท้ายเล่มมีแบบฟอร์ม 9 แบบ ตารางค่ามาตรฐานและบทกำหนดโทษ รายการตรวจงาน กรณีฝึกปฏิบัติ 6 กรณี และแผนฝึกตนเอง 12 สัปดาห์"],
         facts=[("ภาษา", "ไทย"), ("ความยาว", "25 บท ใน 6 ภาค 202 หน้า ขนาด A5"), ("พิมพ์ครั้งที่", "1 พ.ศ. 2570"), ("ราคา", "199 บาท"), ("จัดพิมพ์โดย", "เดอะ สยาม ไทมส์"),
                ("กฎหมาย", "ตรวจสอบเมื่อวันที่ 31 ธันวาคม 2569 ควรตรวจตัวบทปัจจุบันก่อนนำไปใช้"), ("การจัดทำ", "ใช้ AI (Claude) ช่วยร่างเนื้อหาและทำภาพประกอบ ผู้เขียนตรวจแก้และรับผิดชอบเนื้อหาทั้งเล่ม")],
         credit="สงวนลิขสิทธิ์ พ.ศ. 2570 เดอะ สยาม ไทมส์ (The Siam Times) หนังสือเล่มนี้จัดทำในนามส่วนตัว ความเห็นในเล่มเป็นของผู้เขียน ไม่ใช่ความเห็นหรือแนวปฏิบัติทางการของหน่วยงานต้นสังกัด และไม่ใช่คำปรึกษาทางกฎหมาย กรณีตัวอย่าง บุคคล สถานที่ และตัวเลขในกรณีตัวอย่างทั้งหมดเป็นเรื่องสมมติ"),
    dict(id="dhamma", lang="th", kind="planning", skin="dhamma", other="dao", edition=None, words=DHAMMA, price="99 บาท", buy="https://thesiamtimes.gumroad.com/l/omcasj",
         title="ธรรมะเพื่อความเข้าใจถูก", subtitle="ความจริงของทุกข์ และทางปฏิบัติสำหรับชีวิตทุกวัน", author="ม. กิตติวังโส", unit="บทที่", size="27 บท", pages=139, share="img/share-dhamma.jpg", ch1="เริ่มจากเรื่องที่จำเป็น",
         blurb="เรียนธรรมเป็นลำดับ จากอริยสัจสี่ถึงนิพพาน ด้วยภาษาง่าย พร้อมแบบฝึกทุกบทและแผนฝึก 28 วัน",
         about=["คำตำหนิหนึ่งประโยคใช้เวลาสิบวินาที แต่เราเล่าซ้ำในใจได้ทั้งวัน พระพุทธเจ้าทรงเปรียบไว้ว่าเหมือนถูกยิงด้วยลูกศรดอกหนึ่ง แล้วถูกยิงซ้ำด้วยดอกที่สอง หนังสือเล่มนี้ชวนผู้อ่านรู้จักลูกศรทั้งสองดอก แล้วเรียนต่อไปทีละขั้นว่าทุกข์เกิดจากอะไร ดับได้อย่างไร และวันนี้ควรทำสิ่งใด",
                "ทุกบทมีประเด็นหลัก แบบฝึก “ลองทำ” และคำถามชวนสังเกตใจ มีบทว่าด้วยความโกรธ ครอบครัว งาน เงิน และความสูญเสีย ท้ายเล่มมีแผนฝึก 28 วัน วันละไม่เกินสิบห้านาที ประมวลหมวดธรรม อภิธานศัพท์ และรายชื่อพระสูตรพร้อมรหัสสำหรับค้นต่อ"],
         facts=[("ภาษา", "ไทย"), ("ความยาว", "27 บท ใน 6 ภาค 139 หน้า ขนาด A5"), ("พิมพ์ครั้งที่", "1 พ.ศ. 2570"), ("ราคา", "99 บาท"), ("จัดพิมพ์โดย", "เดอะ สยาม ไทมส์"),
                ("พระสูตร", "เป็นการสรุปความ ตรวจเทียบจากคำแปลภาษาอังกฤษ ยังไม่ได้เทียบกับพระไตรปิฎกภาษาไทยทั้งหมด ควรสอบทานก่อนนำไปอ้างอิงหรือสอนต่อ"),
                ("การจัดทำ", "เรียบเรียงจากบทสนทนาระหว่างเอไอกับพุทธมามกะ ใช้ AI (Claude) ช่วยคัดเลือก เรียบเรียง เขียนเนื้อหาเพิ่มเติม และจัดเล่ม ผู้เขียนตรวจแก้ต้นฉบับ")],
         credit="สงวนลิขสิทธิ์ พ.ศ. 2570 เดอะ สยาม ไทมส์ (The Siam Times) หนังสือเล่มนี้ให้ความรู้เพื่อการปฏิบัติ ไม่รับประกันการบรรลุธรรม และไม่ใช้แทนการรักษาของแพทย์"),
    dict(id="tools16", lang="th", kind="planning", skin="tools16", other="pollution", edition=None, words=TOOLS, price="149 บาท", buy="https://thesiamtimes.gumroad.com/l/qmmzi",
         pre="ก่อนเริ่มอ่าน", short={"pre": "ก่อนอ่าน"},
         title="16 เครื่องมือแก้ปัญหางานควบคุมมลพิษ", subtitle="7 QC Tools แผนภาพเชิงกลยุทธ์ Tree Diagram และ Causal Loop Diagram พร้อมตัวอย่าง", author="เดอะ สยาม ไทมส์", unit="บทที่", size="16 บท", pages=79, share="img/share-tools16.jpg", ch1="ใบตรวจสอบ",
         blurb="เลือกเครื่องมือจากคำถามที่เจอในงาน ตั้งแต่ควรแก้เรื่องไหนก่อน จนถึงทำไมแก้แล้วปัญหายังกลับมา",
         about=["แก้ปัญหามลพิษแล้ว ทำไมยังกลับมาอีก บ่อยครั้งเพราะเราลงมือแก้ ก่อนรู้ว่าควรแก้เรื่องไหน สาเหตุคืออะไร และใครต้องทำอะไร เล่มนี้รวม 16 เครื่องมือที่ช่วยตอบคำถามเหล่านั้นทีละข้อ คือ 7 QC Tools แผนภาพเชิงกลยุทธ์ 7 แบบ แผนภาพต้นไม้ และแผนภาพวงจรสาเหตุ",
                "ทุกบทบอกว่าเครื่องมือนั้นใช้เมื่อไร ไม่เหมาะเมื่อไร ทำอย่างไร มีข้อดีข้อเสียอะไร แล้วปิดท้ายด้วยตัวอย่างพร้อมแผนภาพ ท้ายเล่มมีตัวอย่างการใช้เครื่องมือต่อกันเป็นชุด และกรณีศึกษาจริงเรื่องดินเค็มและน้ำเค็มรอบโครงการเหมืองแร่โพแทช ซึ่งใช้ 10 เครื่องมือตั้งแต่อ่านข้อมูลจนถึงตัดสินใจ"],
         facts=[("ภาษา", "ไทย"), ("ความยาว", "16 บท และภาคผนวกกรณีศึกษา 79 หน้า ขนาด A5"), ("พิมพ์เมื่อ", "พ.ศ. 2570"), ("ราคา", "149 บาท"), ("จัดพิมพ์โดย", "เดอะ สยาม ไทมส์"),
                ("เหมาะกับ", "เจ้าหน้าที่สิ่งแวดล้อม ท้องถิ่น โรงงาน ห้องแล็บ และนักศึกษา"),
                ("ตัวอย่างในเล่ม", "ตัวเลขในบทเรียนเป็นเรื่องสมมติ ส่วนกรณีเหมืองแร่โพแทชเป็นกรณีจริง อ้างอิงข้อมูลสาธารณะ"),
                ("การจัดทำ", "ใช้ AI (Claude) เขียนเนื้อหา ทำแผนภาพ และจัดเล่ม ตามโจทย์และข้อแก้ไขของผู้จัดพิมพ์")],
         credit="สงวนลิขสิทธิ์ พ.ศ. 2570 เดอะ สยาม ไทมส์ (The Siam Times) “เมืองธารใส” และตัวเลขในบทเรียนเป็นเรื่องสมมติ กรณีศึกษาในภาคผนวกอ้างอิงข้อมูลสาธารณะ และไม่ใช่ความเห็นทางกฎหมายหรือวิศวกรรม ก่อนนำค่ามาตรฐานไปใช้ควรตรวจประกาศฉบับล่าสุด"),
    dict(id="samkok-en", lang="en", kind="samkok", other="dao-en", edition="samkok", words=NAMES, price="$4.99", buy="https://thesiamtimes.gumroad.com/l/cscyvw",
         front=[("pre", "Preface", 2)],
         short={"ch1": "Ch. 1", "ch2": "Ch. 2"},
         title="Romance of the Three Kingdoms", author="Luo Guanzhong (羅貫中)", unit="Chapter", size="120 chapters", pages=1601,
         blurb="The Han empire breaks in three. Liu Bei, Guan Yu and Zhang Fei swear brotherhood in a peach garden and ride out to war.",
         about=["China’s great novel of war and loyalty, set as the Han dynasty falls and Wei, Shu and Wu fight over what is left. This edition gives all 120 chapters in English, translated from the Chinese and keeping its order, its poems and its letters.",
                "Names are in Pinyin, and the narration keeps to one name for each of the leading figures, so a large cast stays easy to follow."],
         facts=[("Language", "English"), ("Original", "三國志演義, Chinese"), ("Length", "120 chapters, 1,601 pages, A5"), ("Published by", "The Siam Times"),
                ("Translation", "Translated with artificial intelligence (AI); not yet reviewed by a specialist"), ("Pictures", "Cover and illustrations made with AI")],
         credit='This translation was made with AI and has not been reviewed by a specialist. The Chinese characters in the illustration are set in <span lang="zh">教育部隸書</span>, a typeface of Taiwan’s Ministry of Education (<a href="https://creativecommons.org/licenses/by-nd/3.0/tw/">CC BY-ND 3.0 TW</a>).'),
    dict(id="dao-en", lang="en", kind="dao", other="samkok-en", edition="dao", words=DAO, price="$3.99", buy="https://thesiamtimes.gumroad.com/l/cpwnls",
         front=[("inside", "Inside cover", None), ("pre", "Preface", 7), ("how", "How this book translates", 8)],
         short={"inside": "Inside", "how": "Method", "ch1": "Ch. 1", "ch2": "Ch. 2"},  # ชื่อแท็บแบบสั้น ให้พอดีจอโทรศัพท์
         title="Dao De Jing", author="Laozi (老子)", unit="Chapter", size="81 chapters", pages=102,
         blurb="All 81 chapters of the Dao, with the Chinese and the English side by side, line by line.",
         about=["A new translation from the Wang Bi text. Chinese and English stand next to each other on every line, so you can see where each word comes from.",
                "Short notes after each chapter point out lines that can be read more than one way, and places where the oldest manuscripts differ."],
         facts=[("Language", "English beside Chinese"), ("Original", "道德經, Wang Bi text"), ("Length", "81 chapters, 102 pages, A5"), ("Published by", "The Siam Times"),
                ("Translation", "Made with the help of AI; not yet reviewed by a specialist in classical Chinese")],
         credit='The translation and notes were made from the Chinese with the help of AI. James Legge’s version and the English of <a href="https://dao-de-jing.com/">dao-de-jing.com</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) were consulted, and some lines agree with them. The book has not been reviewed by a specialist in classical Chinese.'),
    dict(id="go9x9-en", lang="en", kind="go", other="go9x9-mle-en", edition=None, words=GO, height=1080, price="$19.90", buy="https://thesiamtimes.gumroad.com/l/jmcots",
         title="Principles of 9×9 Go", subtitle="How to Beat Dan Players", author="Monteo da Westi", unit="Chapter", size="15 chapters", pages=83,
         blurb="Give in order to gain. Fifteen short chapters on the mindset that beats dan players on the small board.",
         about=["This is a book about how to think on the 9×9 board. Fifteen short chapters cover balance, cutting, sacrifice, invasion, ko and initiative, drawn from the author’s games against 1–6 dan players at GoQuest.",
                "After the chapters come proverbs, a commented win over a dan player, and two games reviewed with KataGo. The book says so where the engine prefers another move."],
         facts=[("Language", "English"), ("Edition", "Ninth edition, revised January 2027"), ("Earlier title", "The Art of 9x9 Go"), ("Length", "15 chapters, 83 pages, 6 × 9 in"),
                ("Price", "$19.90"), ("Published by", "The Siam Times"), ("Editing", "Edited with the help of Claude, an AI model made by Anthropic"), ("Cover", "Picture made with AI")],
         credit="© 2016–2020, 2027 Monteo da Westi. All rights reserved. This edition was edited with the help of Claude, an AI model made by Anthropic, and the cover picture was made with AI."),
    dict(id="go9x9-mle-en", lang="en", kind="records", other="go9x9-en", edition=None, words=GO + " KataTest machine learning game records kifu บันทึกหมาก", height=1080, price="$9.99", buy="https://thesiamtimes.gumroad.com/l/proadf",
         title="The Art of 9×9 Go", subtitle="Machine Learning Edition", author="Compiled by Monteo da Westi", unit="Game", size="39 games", pages=222, share="img/share-go-mle.jpg",
         blurb="39 games by KataTest, GoQuest’s No. 1 in 2019, with a board for every move.",
         about=["In September 2019 a program called KataTest joined GoQuest and rose to No. 1. It played 93 games of 9×9 go, won 92 and drew one. This book holds the 39 games that were saved.",
                "Each game opens with numbered diagrams and a move list, then gives every move its own board. There is no commentary: cover the next board, choose a move, and see what a much stronger player did."],
         facts=[("Language", "English"), ("Edition", "Machine Learning Edition, 2019; revised January 2027"), ("Length", "39 games, 1,850 boards, 222 pages, 6 × 9 in"),
                ("Price", "$9.99"), ("Published by", "The Siam Times"), ("Editing", "Prepared with the help of Claude, an AI model made by Anthropic"), ("Cover", "Picture made with AI")],
         credit="© 2019, 2027 WGA Library. All rights reserved. This edition was prepared with the help of Claude, an AI model made by Anthropic, and the cover picture was made with AI."),
    dict(id="planning-en", lang="en", kind="planning", other="dao-en", edition="planning", words=PLAN, price="$9.99", buy="https://thesiamtimes.gumroad.com/l/kdrppg",
         title="The Theory of Planning", subtitle="From Starting Point to Strategy, Models, and Action", author="The Siam Times", unit="Chapter", size="17 chapters", pages=200, share="img/share-planning.jpg",
         blurb="When does a situation call for a strategic plan, when for an operational plan, and which tools belong to each?",
         about=["Planning has two dimensions that are easy to confuse: the starting point, which may be a problem or a goal, and the level of the decision, which may be strategic or operational. This book keeps them apart, and shows where SWOT, TOWS, system dynamics, the logic model and PDCA fit.",
                "One hypothetical case runs from Chapter 6 to Chapter 16, so you can see how the output of one tool becomes the input of the next. The appendices hold working forms, the equations of the sample model, a plan review checklist and five practice cases."],
         facts=[("Language", "English, translated from the Thai edition"), ("Length", "17 chapters in 5 parts, 200 pages, A5"), ("Price", "$9.99"), ("Published by", "The Siam Times"),
                ("Examples", "All examples, figures and models are hypothetical")],
         credit="Copyright © 2027 The Siam Times. All rights reserved. This book is a theoretical compilation. All examples, figures, and models are hypothetical, and the content does not refer to any particular person, organization, or place. Translated from the Thai edition."),
    dict(id="elements-en", lang="en", kind="elements", other="planning-en", edition=None, words=STYLE, price="$5.00", buy="https://thesiamtimes.gumroad.com/l/isqpma",
         title="The Elements of Style", subtitle="A Modern Revision", author="William Strunk Jr.", unit="Chapter", size="30 rules", pages=82, share="img/share-elements.jpg",
         blurb="Omit needless words. The classic short guide to plain English, revised for the way we write now.",
         about=["In 1918 William Strunk Jr. wrote a slim guide for his students at Cornell. This revision starts from his 1920 text. It keeps the advice that lasts, corrects what has changed, and adds twelve new rules on agreement, pronouns, punctuation and writing for the screen.",
                "Examples stand side by side, so you can see what is weak in a sentence and how to mend it. After the rules come 75 entries on words often misused, a chapter on the errors that speakers of other languages most often make, and 16 sets of exercises with a full answer key."],
         facts=[("Language", "English"), ("Original", "The 1920 text by William Strunk Jr., in the public domain in the United States"), ("Edition", "Revised and expanded by The Siam Times, 2027"),
                ("Length", "30 rules in 9 chapters, 82 pages, A5"), ("Price", "$5.00"), ("Published by", "The Siam Times"),
                ("Editing", "New material drafted by AI"), ("Cover", "Designed with AI")],
         credit="Revisions and new material © 2027 The Siam Times. This is an independent revision of the 1920 text, which is in the public domain in the United States, and it is not affiliated with the publisher of any other edition. New material drafted by AI."),
    dict(id="pollution-en", lang="en", kind="planning", other="planning-en", edition="pollution", words=POLLUTION, price="$9.99", buy="https://thesiamtimes.gumroad.com/l/sdnzz",
         title="Pollution Control in the Public Sector", subtitle="From Legal Authority and Facts to Decisions That Reduce Pollution", author="Monte Kietpawpan, Ph.D.", unit="Chapter", size="25 chapters", pages=214, share="img/share-pollution-en.jpg", ch1="Pollution and the Duty of the State",
         blurb="A working guide for environmental officers in Thailand and beyond: take the complaint, collect the evidence, issue the order, and check whether pollution really fell.",
         about=["It is Monday morning and the phone rings. Dead fish are floating all along the canal. Residents point at the factory. What do you have the authority to do? What evidence do you need? And how will you know who is really responsible? This book works through these questions with a five-step cycle: know your authority, know the facts, decide and enforce, communicate and cooperate, and evaluate and learn.",
                "One hypothetical case, Sommut Canal, runs through the whole book, so you see how laboratory numbers become an order, and how an order becomes cleaner water. The legal chapters explain Thai law; the methods can be adapted elsewhere. At the back are 9 forms, tables of Thai standards and penalties, checklists, 6 practice cases and a 12-week self-training plan."],
         facts=[("Language", "English, translated from the Thai edition"), ("Length", "25 chapters in 6 parts, 214 pages, A5"), ("Edition", "First English edition, 2027"), ("Price", "$9.99"), ("Published by", "The Siam Times"),
                ("Law", "Thai law, checked on 31 December 2026. English renderings are unofficial; check the Thai text in force before relying on it"),
                ("Editing", "AI (Claude) helped draft the text, translate it into English and make the illustrations. The author reviewed, corrected and takes responsibility for the Thai edition on which this translation is based")],
         credit="Copyright © 2027 The Siam Times. All rights reserved. This book was prepared in a personal capacity. The opinions in it are the author’s own and are not the views or official guidance of the author’s agency. It is not legal advice. All cases, people, places, and figures in the examples are hypothetical."),
]
BY_ID = {b["id"]: b for b in BOOKS}


def zh(s):
    """escape, and mark runs of Chinese so they get a Chinese font"""
    return re.sub(r"[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]*[\u3400-\u9fff][\u3000-\u303f\u3400-\u9fff\uff00-\uffef]*",
                  lambda m: f'<span lang="zh">{m[0]}</span>', E(s, quote=False))


def curl(s):
    """straight quotes to curly, the same rule the English book was set with"""
    s = re.sub(r"'(?=t(?:was|is|were|will)\b)", "’", s, flags=re.I)
    s = re.sub(r'(^|[\s(\[“‘—])"', r"\1“", s)
    s = re.sub(r"(^|[\s(\[“])'", r"\1‘", s)
    s = re.sub(r'‘"', "‘“", s)
    s = re.sub(r'(^|[\s(\[“‘—])"', r"\1“", s)
    return s.replace('"', "”").replace("'", "’")


# ---------- chapters ----------

def title(b, n):
    t = next(x[1] for x in TOC[f"{b['kind']}-{b['lang']}"] if x[0] == n)
    return curl(t) if b["lang"] == "en" else t


def heading(b, n):
    """Thai chapter titles are clauses separated by spaces: keep each clause in one piece when the title wraps"""
    t = E(title(b, n), quote=False)
    return " ".join(f"<span>{x}</span>" for x in t.split(" ")) if b["lang"] == "th" else t


def samkok_chapter(b, n):
    if n == 1:
        s = (HERE / f"../samkok/001{'en' if b['lang'] == 'en' else ''}.html").read_text(encoding="utf-8")
        return s[s.index("<article>") + 9:s.index("</article>")].strip()
    out, verse = [], []

    def flush():
        if verse:
            out.append("<blockquote>" + "<br>".join(verse) + "</blockquote>")
            verse.clear()
    lines = (HERE / f"src/samkok-{b['lang']}-{n}.txt").read_text(encoding="utf-8").strip().split("\n")
    for x in lines[1:]:
        x = E(curl(x) if b["lang"] == "en" else x, quote=False).strip()
        if x.startswith("&gt;"):
            verse.append(x[4:].strip())
        elif x:
            flush()
            out.append(f"<p>{x}</p>")
    flush()
    return "\n".join(out)


def dao_chapter(b, n):
    u, out, notes, stanza = UI[b["lang"]], [], [], []

    def flush():
        if stanza:
            out.append('<div class="stanza">\n' + "\n".join(stanza) + "\n</div>")
            stanza.clear()
    s = (HERE / f"src/dao-{b['lang']}-1-2.txt").read_text(encoding="utf-8")
    body = re.search(rf"^# {n} \| .*?\n(.*?)(?=^# |\Z)", s, re.S | re.M)[1]
    for x in body.split("\n"):
        x = x.strip()
        if x.startswith("* "):
            notes.append(f"<li>{zh(x[2:])}</li>")
        elif not x:
            flush()
        else:
            c, t = x.split(" | ")
            stanza.append(f'<p class="line"><span lang="zh">{c}</span><span>{E(t, quote=False)}</span></p>')
    flush()
    return "\n".join(out) + f'\n<h3>{u["notes"]}</h3>\n<ul class="notes">\n' + "\n".join(notes) + "\n</ul>"


def go_part(key, book="go9x9-en"):
    """(epigraph or subtitle, html) of one part of a book's src/*-sample.html"""
    s = (HERE / f"src/{book}-sample.html").read_text(encoding="utf-8")
    m = re.search(rf"^<!-- {key} \| (.*?) ?-->\n(.*?)(?=^<!-- |\Z)", s, re.S | re.M)
    return m[1], m[2].strip()


def go_chapter(b, n):
    epigraph, text = go_part(f"ch{n}")
    return f'<p class="epi">{epigraph}</p>\n{text}'


def front_section(b, key, after):
    """หนึ่งส่วนต้นเล่มจาก front ของหนังสือ; after คือแท็บถัดไป"""
    name = next(x[1] for x in b["front"] if x[0] == key)
    text = re.sub(r"[\u3400-\u9fff]+", r'<span lang="zh">\g<0></span>', go_part(key, b["id"])[1])
    return (f'<section id="{key}" aria-labelledby="{key}-h">\n<h2 id="{key}-h">{name}</h2>\n<div class="text">\n{text}\n</div>\n'
            f'<p class="next"><a href="#{after[0]}">{UI[b["lang"]]["next"]}: {after[1]}</a></p>\n</section>\n')


def go_prefaces():
    out = []
    for key, name in (("pre", ""), ("pre9", "Preface to the Ninth Edition"), ("prer", "Preface to the Revised Edition")):
        sub, text = go_part(key)
        out.append((f'<h3 class="part" id="{key}">{name}</h3>\n' if name else "") + f'<p class="epi">{sub}</p>\n{text}')
    return '<section id="pre" aria-labelledby="pre-h">\n<h2 id="pre-h">Preface</h2>\n<div class="text">\n' + "\n".join(out) + "\n</div>\n"


# ---------- pages ----------

FONTS = {
    "th": "family=Sarabun:wght@400;600;700&family=Noto+Serif+Thai:wght@600",
    "en": "family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400",
}


def head(lang, name, page_title, desc, css, image, alt="", fonts=None, body=""):
    han = "".join(sorted(set(re.findall(r"[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]", body))))
    links = [f"https://fonts.googleapis.com/css2?{'&amp;'.join(fonts or [FONTS[lang]])}&amp;display=swap"]
    if han:  # only the characters this page uses
        links.append(f"https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600&amp;text={quote(han)}&amp;display=swap")
    url = SITE + ("" if name == "index.html" else name)
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(page_title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
{alt}<link rel="icon" href="icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="The Siam Times">
<meta property="og:locale" content="{UI[lang]['locale']}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{E(page_title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{SITE}{image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
""" + "\n".join(f'<link rel="stylesheet" href="{x}">' for x in links) + f'\n<link rel="stylesheet" href="{css}">\n</head>\n'


def alternates(b, suffix=""):
    if not b["edition"]:
        return ""
    e = BY_ID[b["edition"]]
    return "".join(f'<link rel="alternate" hreflang="{x["lang"]}" href="{SITE}{x["id"]}{suffix}.html">\n'
                   for x in sorted((b, e), key=lambda x: x["lang"], reverse=True))


def zone_name(zone, lang):
    """shelf name in the language of the page"""
    return "Thai books" if (zone, lang) == ("th", "en") else UI[zone]["zone"]


def bar(lang, here=""):
    u = UI[lang]
    at = "" if here == "store" else u["shop"]
    zones = [f'<a href="{at}#thai" data-zone="thai">{zone_name("th", lang)}</a>', f'<a href="{at}#international" data-zone="international" lang="en">International</a>']
    if lang == "en":
        zones.reverse()
    switch = ""
    if here == "store":
        switch = '<a class="lang" href="th.html" lang="th" hreflang="th">ภาษาไทย</a>' if lang == "en" else '<a class="lang" href="index.html" lang="en" hreflang="en">English</a>'
    return f"""<a class="skip" href="#main">{u['skip']}</a>
<header class="bar">
<div class="top">
<div class="brand"><a class="paper" href="../index.html" lang="en">The Siam Times</a><a class="shop" href="{u['shop']}" lang="en">{SHOP}</a></div>
<form class="search" role="search" action="{u['shop']}">
<input type="search" name="q" aria-label="{u['search']}" placeholder="{u['search']}" autocomplete="off" enterkeyhint="search">
<button type="submit" aria-label="{u['go']}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>
</form>
{switch}
</div>
<nav class="zones" aria-label="{'โซนหนังสือ' if lang == 'th' else 'Zones'}"><a href="{at}#all" data-zone="all">{u['all']}</a>{''.join(zones)}<a class="home" href="../index.html">{u['home']}</a></nav>
</header>
"""


def foot(lang):
    t = "ร้านหนังสือของ" if lang == "th" else "The bookshop of"
    return f'<footer class="foot"><p>{t} <a href="../index.html" lang="en">The Siam Times</a></p></footer>\n'


def cover(b, size, eager=False):
    alt = f"ปกหนังสือ {b['title']}" if b["lang"] == "th" else f"Cover of {b['title']}"
    return f'<img src="img/{b["id"]}.webp" width="720" height="{b.get("height", 1020)}" sizes="{size}" alt="{E(alt)}"' + ("" if eager else ' loading="lazy"') + ">"


def share(b):
    return b.get("share") or ("img/share-go.jpg" if b["kind"] == "go" else "img/share.jpg")


def meta(b):
    p = f"{b['pages']:,}"
    return f"{b['size']} · {p} หน้า" if b["lang"] == "th" else f"{b['size']} · {p} pages"


def feature(b, lang):
    """โฆษณาหนังสือใหม่ บนสุดของหน้าร้าน"""
    u = UI[lang]
    if lang == "th":
        new, buy = "หนังสือใหม่", "ซื้อเล่มเต็ม"
        text = f'หนังสือหมากล้อมกระดาน 9×9 ภาษาอังกฤษ ว่าด้วยวิธีคิดที่ใช้เอาชนะผู้เล่นระดับดั้ง โดย <span lang="en">{b["author"]}</span>'
        free = "อ่านฟรี ปก สารบัญ คำนำ บทที่ 1 และ 2 และปกหลัง"
    else:
        new, buy = "New book", "Buy the full book,"
        text = f"{b['blurb']} By {b['author']}."
        free = "Read free: the cover, contents, prefaces, chapters 1 and 2, and back cover."
    return f"""<section class="feature" aria-labelledby="feature-h">
<a class="cover" href="{b['id']}.html" tabindex="-1" aria-hidden="true">{cover(b, '230px', True)}</a>
<div class="pitch">
<p class="new">{new}</p>
<h2 id="feature-h" lang="en"><a href="{b['id']}.html">{b['title']}</a></h2>
<p class="sub" lang="en">{b['subtitle']}</p>
<p>{text}</p>
<p class="free">{free}</p>
<p class="act"><a class="btn" href="{b['id']}-read.html">{u['sample']}</a><a href="{b['buy']}">{buy} {b['price']}</a><a href="{b['id']}.html">{u['details']}</a></p>
</div>
</section>
"""


def store(page):
    """หน้าร้านภาษา page: ชั้นหนังสือของภาษานั้นขึ้นก่อน"""
    zones = []
    for lang in (("en", "th") if page == "en" else ("th", "en")):
        u, items = UI[lang], []
        for b in (x for x in BOOKS if x["lang"] == lang):
            items.append(f"""<li class="book" data-words="{E(b['title'] + ' ' + b['author'] + ' ' + b['words'])}">
<a class="cover" href="{b['id']}.html" tabindex="-1" aria-hidden="true">{cover(b, '200px', True)}</a>
<div class="info">
<h3><a href="{b['id']}.html">{b['title']}</a></h3>
<p class="by">{zh(b['author'])}</p>
<p class="blurb">{b['blurb']}</p>
<p class="meta">{meta(b)}</p>
<p class="act"><a class="btn" href="{b['id']}-read.html">{u['sample']}</a><a href="{b['id']}.html">{u['details']}</a></p>
</div>
</li>""")
        zones.append(f"""<section class="zone" id="{u['zone_id']}" lang="{lang}" aria-labelledby="{u['zone_id']}-h">
<h2 id="{u['zone_id']}-h" lang="{'en' if lang == 'en' else page}">{zone_name(lang, page)}</h2>
<ul class="shelf">
""" + "\n".join(items) + "\n</ul>\n</section>")
    if page == "th":
        h1, name = f"ร้านหนังสือ {SHOP} ของ The Siam Times", f"{SHOP} ร้านหนังสือ"
        desc = "16 เครื่องมือแก้ปัญหางานควบคุมมลพิษ ธรรมะเพื่อความเข้าใจถูก งานควบคุมมลพิษภาครัฐ ทฤษฎีการวางแผน สามก๊ก เต๋าเต๋อจิง The Elements of Style และหนังสือหมากล้อมกระดาน 9×9 สองเล่ม อ่านตัวอย่างฟรีได้ทุกเล่ม"
    else:
        h1, name = f"{SHOP}, the bookshop of The Siam Times", f"{SHOP}: e-books with free samples"
        desc = "Two books on 9×9 go, Pollution Control in the Public Sector, The Theory of Planning, The Elements of Style, Romance of the Three Kingdoms and the Dao De Jing. Read a sample of each book free."
    alt = f'<link rel="alternate" hreflang="en" href="{SITE}">\n<link rel="alternate" hreflang="th" href="{SITE}th.html">\n'
    body = f"""<body class="store">
{bar(page, 'store')}<main id="main">
<h1 class="sr">{h1}</h1>
<p class="found" role="status" aria-live="polite" hidden></p>
{feature(BY_ID['go9x9-en'], page)}""" + "\n".join(zones) + f"""
</main>
{foot(page)}<script src="books.js"></script>
</body>
</html>
"""
    return head(page, UI[page]["shop"], f"{name} | The Siam Times", desc, "books.css", "img/share.jpg", alt,
                fonts=[FONTS["th"], FONTS["en"]], body=body) + body


def product(b):
    u, o, e = UI[b["lang"]], BY_ID[b["other"]], BY_ID.get(b["edition"])
    read = b["id"] + "-read.html"
    parts = [("cover", u["cover"]), ("contents", f"{u['contents']} ({b['size']})")] + [(f"ch{n}", f"{b['unit']} {n}") for n in (1, 2)]
    if "front" in b:
        front = [x[:2] for x in b["front"]]
        parts = [parts[0], front[0], parts[1], *front[1:], *parts[2:]]
    if b["kind"] == "go":
        parts = parts[:2] + [("pre", "Prefaces")] + parts[2:] + [("back", u["back_cover"])]
    if b["kind"] == "records":
        parts = parts[:1] + [("copyright", "Copyright page")] + parts[1:2] + [("pre", "Prefaces"), ("g1", "Game 1"), ("back", u["back_cover"])]
    if b["kind"] == "planning":
        parts = [parts[0], ("pre", b.get("pre") or ("คำนำ" if b["lang"] == "th" else "Preface")), parts[1], ("ch1", f"{b['unit']} 1"), ("back", u["back_cover"])]
    if b["kind"] == "elements":
        parts = [parts[0], ("pre", "Preface"), parts[1], ("ch1", "Chapter I"), ("ch2", "Chapter II: Rules 1 to 7"), ("back", u["back_cover"])]
    here, there = ("ไทย", "English") if b["lang"] == "th" else ("English", "ไทย")
    eds = [] if not e else [f'<span class="ed on" aria-current="true" lang="{b["lang"]}">{here}</span>', f'<a class="ed" href="{e["id"]}.html" lang="{e["lang"]}">{there}</a>']
    if b["lang"] == "en":
        eds.reverse()
    body = f"""<body>
{bar(b['lang'])}<main id="main">
<nav class="crumbs" aria-label="{u['crumbs']}"><a href="{u['shop']}" lang="en">{SHOP}</a> <span aria-hidden="true">›</span> <a href="{u['shop']}#{u['zone_id']}">{u['zone']}</a> <span aria-hidden="true">›</span> <span aria-current="page">{b['title']}</span></nav>
<div class="product">
<a class="cover" href="{read}" tabindex="-1" aria-hidden="true">{cover(b, '340px', True)}</a>
<div class="desc">
<h1>{b['title']}</h1>
{f'<p class="sub">{b["subtitle"]}</p>' if 'subtitle' in b else ''}
<p class="by">{zh(b['author'])}</p>
{chr(10).join(f'<p>{zh(x)}</p>' for x in b['about'])}
{f'<h2>{u["editions"]}</h2>{chr(10)}<p class="eds">{"".join(eds)}</p>' if eds else ''}
<h2>{u['about']}</h2>
<dl>{''.join(f'<div><dt>{k}</dt><dd>{zh(v)}</dd></div>' for k, v in b['facts'])}</dl>
</div>
<aside class="box" aria-labelledby="box-h">
<h2 id="box-h">{u['inside']}</h2>
<ul>
{chr(10).join(f'<li><a href="{read}#{k}">{v}</a></li>' for k, v in parts)}
</ul>
<a class="btn" href="{read}">{u['sample']}</a>
{buy_box(b)}
</aside>
</div>
<section class="zone also" aria-labelledby="also-h">
<h2 id="also-h">{u['other']}</h2>
<ul class="shelf">
<li class="book"><a class="cover" href="{o['id']}.html" tabindex="-1" aria-hidden="true">{cover(o, '200px')}</a>
<div class="info"><h3><a href="{o['id']}.html">{o['title']}</a></h3><p class="by">{zh(o['author'])}</p><p class="blurb">{o['blurb']}</p><p class="meta">{meta(o)}</p><p class="act"><a class="btn" href="{o['id']}-read.html">{u['sample']}</a><a href="{o['id']}.html">{u['details']}</a></p></div></li>
</ul>
</section>
</main>
{foot(b['lang'])}<script src="books.js"></script>
</body>
</html>
"""
    return head(b["lang"], b["id"] + ".html", f"{b['title']} | {SHOP}, The Siam Times", b["blurb"], "books.css", share(b), alternates(b), body=body) + body


def buy_box(b):
    u = UI[b["lang"]]
    if "buy" not in b:
        return f'<p class="sale">{u["not_sold"]}</p>'
    return f"""<p class="price">{u['full']} {b['price']}</p>
<a class="btn buy" href="{b['buy']}">{u['buy']}</a>"""


def contents(b):
    u, rows = UI[b["lang"]], TOC[f"{b['kind']}-{b['lang']}"]
    if b["kind"] == "go":  # prefaces and appendices have no number
        free = {"Preface": "pre", "Preface to the Ninth Edition": "pre9", "Preface to the Revised Edition": "prer", 1: "ch1", 2: "ch2"}
        li = []
        for n, t, p in rows:
            k = free.get(n or t)
            t = f'<a href="#{k}">{t}<small>{u["readable"]}</small></a>' if k else f"<span>{t}</span>"
            li.append(f'<li class="row-toc"><b>{n or ""}</b>{t}<i aria-label="{u["page"]} {p}">{p}</i></li>')
        return "<ol>\n" + "\n".join(li) + "\n</ol>"
    if b["kind"] == "samkok":
        groups = [((f"ตอนที่ {i + 1}–{i + 30}" if b["lang"] == "th" else f"Chapters {i + 1}–{i + 30}"), rows[i:i + 30], i == 0) for i in range(0, 120, 30)]
    else:
        names = ("ภาคเต๋า บทที่ 1–37", "ภาคเต๋อ บทที่ 38–81") if b["lang"] == "th" else ("Part One: Dao, 1–37", "Part Two: De, 38–81")
        groups = [(names[0], rows[:37], True), (names[1], rows[37:], True)]
    out = []
    if "front" in b:
        li = [f'<li class="row-toc"><b></b><a href="#{k}">{t}<small>{u["readable"]}</small></a><i aria-label="{u["page"]} {p}">{p}</i></li>' for k, t, p in b["front"] if p]
        out.append("<ol>\n" + "\n".join(li) + "\n</ol>")
    for name, rs, is_open in groups:
        li = []
        for n, _, p in rs:
            t = E(title(b, n), quote=False)
            t = f'<a href="#ch{n}">{t}<small>{u["readable"]}</small></a>' if n < 3 else f"<span>{t}</span>"
            li.append(f'<li value="{n}"><b>{n}</b>{t}<i aria-label="{u["page"]} {p}">{p:,}</i></li>')
        out.append(f'<details{" open" if is_open else ""}>\n<summary>{name}</summary>\n<ol>\n' + "\n".join(li) + "\n</ol>\n</details>")
    return "\n".join(out)


def records_sections(b, u, tabs):
    """ส่วนต่าง ๆ ของตัวอย่างเล่มบันทึกเกม ต่อจากปกหน้า"""
    part = {k: go_part(k, b["id"]) for k in ("copyright", "contents", "pre", "pre19", "g1", "back")}
    after = {tabs[i][0]: tabs[i + 1] for i in range(len(tabs) - 1)}

    def section(key, h2, inner):
        k, name = after[key]
        return f"""<section id="{key}" aria-labelledby="{key}-h">
<h2 id="{key}-h">{h2}</h2>
{inner}
<p class="next"><a href="#{k}">{u["next"]}: {name}</a></p>
</section>"""
    pre = "\n".join(f'<h3 class="part" id="{i}">{name}</h3>\n<p class="epi">{part[k][0]}</p>\n{part[k][1]}'
                    for i, k, name in (("prer", "pre", "Preface to the Revised Edition"), ("pre19", "pre19", "Preface to the 2019 Edition")))
    return "\n".join([
        section("copyright", "Copyright", f'<div class="text">\n{part["copyright"][1]}\n</div>'),
        section("contents", u["contents"], part["contents"][1]),
        section("pre", "Prefaces", f'<div class="text">\n{pre}\n</div>'),
        section("g1", f"<small>Game 1</small>{part['g1'][0]}", part["g1"][1]),
        f'<section id="back" aria-label="{u["back_cover"]}">\n<div class="backcover">\n{part["back"][1]}\n<p class="price"><b>WGA Library</b><span>GAME · {b["price"]}</span></p>\n</div>\n</section>'])


def planning_sections(b, u, tabs):
    """ส่วนต่าง ๆ ของตัวอย่างทฤษฎีการวางแผน (ไทยและอังกฤษ) งานควบคุมมลพิษภาครัฐ ธรรมะเพื่อความเข้าใจถูก และ 16 เครื่องมือ ต่อจากปกหน้า"""
    part = {k: go_part(k, b["id"]) for k in ("pre", "contents", "ch1", "back")}
    th = b["lang"] == "th"
    h2 = {"pre": tabs[1][1], "contents": u["contents"], "ch1": f"<small>{b['unit']} 1</small>{b.get('ch1') or ('ธรรมชาติของการวางแผน' if th else 'The Nature of Planning')}"}
    out = []
    for (key, _), (k, name) in zip(tabs[1:], tabs[2:]):
        epi, text = part[key]
        if key != "contents":
            text = '<div class="text">\n' + (f'<p class="epi">{epi}</p>\n' if epi else "") + text + "\n</div>"
        out.append(f'<section id="{key}" aria-labelledby="{key}-h">\n<h2 id="{key}-h">{h2[key]}</h2>\n{text}\n<p class="next"><a href="#{k}">{u["next"]}: {name}</a></p>\n</section>')
    out.append(f'<section id="back" aria-label="{u["back_cover"]}">\n<div class="backcover">\n{part["back"][1]}\n<p class="price"><span class="mast">The Siam Times</span><b>{"ราคา" if th else "Price"} {b["price"]}</b></p>\n</div>\n</section>')
    return "\n".join(out)


def elements_sections(b, u, tabs):
    """ส่วนต่าง ๆ ของตัวอย่าง The Elements of Style ต่อจากปกหน้า"""
    part = {k: go_part(k, b["id"])[1] for k, _ in tabs[1:]}
    h2 = {"pre": "Preface", "contents": u["contents"], "ch1": "<small>Chapter I</small>Introductory", "ch2": "<small>Chapter II</small>Elementary Rules of Usage"}
    out = []
    for (key, _), (k, name) in zip(tabs[1:], tabs[2:]):
        text = part[key] if key == "contents" else f'<div class="text">\n{part[key]}\n</div>'
        out.append(f'<section id="{key}" aria-labelledby="{key}-h">\n<h2 id="{key}-h">{h2[key]}</h2>\n{text}\n<p class="next"><a href="#{k}">{u["next"]}: {name}</a></p>\n</section>')
    out.append(f'<section id="back" aria-label="{u["back_cover"]}">\n<div class="backcover">\n{part["back"]}\n<p class="price"><span class="mast">The Siam Times</span><b>Price {b["price"]}</b></p>\n</div>\n</section>')
    return "\n".join(out)


def reader(b):
    u, o = UI[b["lang"]], BY_ID[b["other"]]
    tabs = [("cover", u["cover"]), ("contents", u["contents"]), ("ch1", f"{b['unit']} 1"), ("ch2", f"{b['unit']} 2")]
    if "front" in b:
        front = [x[:2] for x in b["front"]]
        tabs = [tabs[0], front[0], tabs[1], *front[1:], *tabs[2:]]
    records = b["kind"] == "records"
    if records:
        tabs = [("cover", u["cover"]), ("copyright", "Copyright"), ("contents", u["contents"]), ("pre", "Preface"), ("g1", "Game 1"), ("back", u["back_cover"])]
    planning = b["kind"] == "planning"
    if planning:
        tabs = [("cover", u["cover"]), ("pre", b.get("pre") or ("คำนำ" if b["lang"] == "th" else "Preface")), ("contents", u["contents"]), ("ch1", f"{b['unit']} 1"), ("back", u["back_cover"])]
    elements = b["kind"] == "elements"
    if elements:
        tabs = [("cover", u["cover"]), ("pre", "Preface"), ("contents", u["contents"]), ("ch1", "Ch. I"), ("ch2", "Ch. II"), ("back", u["back_cover"])]
    chapter = {"samkok": samkok_chapter, "dao": dao_chapter, "go": go_chapter}.get(b["kind"])
    go = b["kind"] == "go"
    if go:  # six tabs, so the labels are short
        tabs = [("cover", u["cover"]), ("contents", u["contents"]), ("pre", "Preface"), ("ch1", "Ch. 1"), ("ch2", "Ch. 2"), ("back", u["back_cover"])]

    def nxt(i):
        return f'<p class="next"><a href="#{tabs[i][0]}">{u["next"]}: {tabs[i][1]}</a></p>'
    chs = "" if records or planning or elements else "\n".join(f"""<section id="ch{n}" aria-labelledby="ch{n}-h">
<h2 id="ch{n}-h"><small>{b['unit']} {n}</small>{heading(b, n)}</h2>
<div class="text">
{chapter(b, n)}
</div>
{nxt(-1 if not go else 4) if n == 1 else nxt(5) if go else ''}
</section>""" for n in (1, 2))
    before = go_prefaces() + nxt(3) + "\n</section>\n" if go else ""
    inside = ""
    if "front" in b:
        inside = front_section(b, tabs[1][0], tabs[2])
        before = "".join(front_section(b, tabs[i][0], tabs[i + 1]) for i in range(3, len(tabs) - 2))
    after = f"""
<section id="back" aria-label="{u['back_cover']}">
<div class="backcover">
{go_part('back')[1]}
<p class="price"><b>WGA Library</b><span>GAME · {b['price']}</span></p>
</div>
</section>""" if go else ""
    middle = records_sections(b, u, tabs) if records else planning_sections(b, u, tabs) if planning else elements_sections(b, u, tabs) if elements else f"""{inside}<section id="contents" aria-labelledby="contents-h">
<h2 id="contents-h">{u['contents']}</h2>
{contents(b)}
{nxt(3 if inside else 2)}
</section>
{before}{chs}{after}"""
    end = (f"ฉบับเต็มมี {b['size']} และยังไม่เปิดจำหน่าย" if b["lang"] == "th" else f"The full book has {b['size']} and is not on sale yet.")
    act = f'<a class="btn" href="{b["id"]}.html">{u["to_book"]}</a>'
    if "buy" in b:
        end = (f"ฉบับเต็มมี {b['size']} เป็นไฟล์ PDF ราคา {b['price']}" if b["lang"] == "th" else f"The full book has {b['size']} and costs {b['price']} as a PDF.")
        act = f'<a class="btn" href="{b["buy"]}">{u["buy"]}</a><a href="{b["id"]}.html">{u["to_book"]}</a>'
    body = f"""<body class="{'go ' + b['kind'] if records or planning or elements else b['kind']}{' ' + b['skin'] if 'skin' in b else ''}">
<header class="tools">
<div class="row"><a class="back" href="{b['id']}.html" aria-label="{u['to_book']}"><span aria-hidden="true">‹</span> {b['title']}</a>
<button id="smaller" type="button" aria-label="{u['smaller']}">{u['a']}−</button><button id="larger" type="button" aria-label="{u['larger']}">{u['a']}+</button><button id="theme" type="button" aria-label="{u['theme']}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor"/></svg></button></div>
<nav aria-label="{u['sections']}">{''.join(f'<a href="#{k}">{b.get("short", {}).get(k, v)}</a>' for k, v in tabs)}</nav>
</header>
<main>
<section id="cover" class="front">
<h1 class="sr">{b['title']}: {u['sample']}</h1>
{cover(b, '460px', True)}
{nxt(1)}
</section>
{middle}
<section class="end" aria-labelledby="end-h">
<h2 id="end-h">{u['end']}</h2>
<p>{end}</p>
<p class="act">{act}<a href="{o['id']}-read.html">{u['also']} {o['title']}</a></p>
</section>
<footer><p>{b['credit']}</p><p>{u['by_paper'] if b['lang'] == 'en' else 'จัดทำโดย ' + u['by_paper']}</p></footer>
</main>
<script src="read.js"></script>
</body>
</html>
"""
    t = f"อ่านตัวอย่าง {b['title']}" if b["lang"] == "th" else f"{b['title']}: free sample"
    d = (f"อ่านฟรี ปก สารบัญ และสองบทแรกของ {b['title']}" if b["lang"] == "th"
         else f"Read the {'cover, contents, prefaces' if go else 'cover, contents'} and first two chapters of {b['title']} free.")
    if b["kind"] == "samkok":
        d = (f"อ่านฟรี ปก คำนำ สารบัญ และสองตอนแรกของ {b['title']}" if b["lang"] == "th"
             else f"Read the cover, preface, contents and first two chapters of {b['title']} free.")
    elif "front" in b:
        d = (f"อ่านฟรี ปก ปกใน สารบัญ คำนำ หลักการแปล และสองบทแรกของ {b['title']}" if b["lang"] == "th"
             else f"Read the cover, inside cover, contents, preface, translation method and first two chapters of {b['title']} free.")
    if records:
        t, d = f"{b['title']}, {b['subtitle']}: free sample", f"Read the cover, copyright page, contents, prefaces, first game and back cover of {b['title']}, {b['subtitle']}, free."
    if planning:
        d = (f"อ่านฟรี ปก {b.get('pre', 'คำนำ')} สารบัญ บทที่ 1 และปกหลังของ {b['title']}" if b["lang"] == "th"
             else f"Read the cover, preface, contents, first chapter and back cover of {b['title']} free.")
    if elements:
        d = f"Read the cover, preface, contents, first two chapters and back cover of {b['title']} free."
    return head(b["lang"], b["id"] + "-read.html", f"{t} | The Siam Times", d, "read.css", share(b), alternates(b, "-read"), body=body) + body


def main():
    pages = {"index.html": store("en"), "th.html": store("th")}
    for b in BOOKS:
        pages[b["id"] + ".html"] = product(b)
        pages[b["id"] + "-read.html"] = reader(b)
    for name, s in pages.items():
        (HERE / name).write_text(re.sub(r"\n{2,}", "\n", s), encoding="utf-8")
        print(f"{name:24}{len(s.encode()) / 1024:7.0f} KB")


if __name__ == "__main__":
    main()
