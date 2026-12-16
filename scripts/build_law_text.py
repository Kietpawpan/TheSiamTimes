#!/usr/bin/env python3
"""Build the statute text shown in pollutionSourceCheck.html (the LAW object between the /*LAW*/ markers).

Sources (all official):
  * พ.ร.บ.ส่งเสริมและรักษาคุณภาพสิ่งแวดล้อมแห่งชาติ พ.ศ. 2535 — ONEP's PDF
    https://www.onep.go.th/wp-content/uploads/2020/01/act-env-2535.pdf
    Its Thai is set in a legacy font: TIS-620 byte values drawn through Mac Roman glyph names, with
    Apple Mac-Thai positional variants of the tone marks in 0x80-0x9F. The text is rebuilt glyph by
    glyph (each above/below mark is attached to the glyph it sits on) and decoded to Unicode.
  * พ.ร.บ.ฯ (ฉบับที่ 2) พ.ศ. 2561 — Royal Gazette https://ratchakitcha.soc.go.th/documents/2137997.pdf
    (replaced มาตรา 86, added มาตรา 110/1 and 110/2; the other changes concern EIA, which this page omits)
  * กฎกระทรวง ... แบบ ทส.1 / ทส.2 พ.ศ. 2555 — https://ratchakitcha.soc.go.th/documents/1922419.pdf
  * ประกาศกรมควบคุมมลพิษ แนวทาง ... ผู้ควบคุมระบบบำบัดน้ำเสีย พ.ศ. 2568 — 2568guideControl.pdf (page 4 is a scan,
    transcribed by hand)
Text from the two gazette PDFs and the PCD notice is typed in below, then checked against the PDFs' own text
layer with all spacing removed, so a typo in the transcription stops the build.

usage: python3 scripts/build_law_text.py WORKDIR     (needs pdfminer.six and poppler's pdftotext)
"""
import json, os, re, subprocess, sys, urllib.request
from collections import OrderedDict, defaultdict

from pdfminer.high_level import extract_pages
from pdfminer.layout import LTChar, LTContainer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'pollutionSourceCheck.html')
URL = {
    'act': 'https://www.onep.go.th/wp-content/uploads/2020/01/act-env-2535.pdf',
    'amend': 'https://ratchakitcha.soc.go.th/documents/2137997.pdf',
    'reg': 'https://ratchakitcha.soc.go.th/documents/1922419.pdf',
}
TH = '๐๑๒๓๔๕๖๗๘๙'
to_th = lambda s: ''.join(TH[int(c)] if c.isdigit() else c for c in s)
to_ar = lambda s: ''.join(str(TH.index(c)) if c in TH else c for c in s)

# ---------------------------------------------------------------- legacy font decoding
HI = {0x80: '«', 0x81: '»', 0x82: '…', 0x83: '่', 0x84: '้', 0x85: '๊', 0x86: '๋', 0x87: '์',
      0x88: '่', 0x89: '้', 0x8a: '๊', 0x8b: '๋', 0x8c: '์', 0x8d: '“', 0x8e: '”', 0x8f: 'ํ',
      0x91: '•', 0x92: 'ั', 0x93: '็', 0x94: 'ิ', 0x95: 'ี', 0x96: 'ึ', 0x97: 'ื',
      0x98: '่', 0x99: '้', 0x9a: '๊', 0x9b: '๋', 0x9c: '์', 0x9d: '‘', 0x9e: '’'}
MARKS = set('ัิีึืฺุู็่้๊๋์ํ๎')
TONES = set('่้๊๋์')


def dec(t):
    if t == '\xa0':
        return 'ส'          # TIS-620 0xCA is Mac Roman's no-break space
    if t == ' ' or (len(t) == 1 and ord(t) < 0x80):
        return t
    if t == 'Ω':
        t = 'Ω'
    b = t.encode('mac_roman')[0]
    if b in HI:
        return HI[b]
    return bytes([b]).decode('cp874')


def chars(o):
    if isinstance(o, LTChar):
        yield o
    elif isinstance(o, LTContainer):
        for c in o:
            yield from chars(c)


def act_lines(pdf):
    """[(page, x of first glyph, text)] in reading order."""
    out = []
    for pno, page in enumerate(extract_pages(pdf), 1):
        cs = [dict(i=i, x0=c.x0, x1=c.x1, y=c.matrix[5], size=c.size, u=dec(c.get_text())) for i, c in enumerate(chars(page))]
        lines = []
        for c in sorted(cs, key=lambda c: -c['y']):
            for L in lines:
                if abs(L['y'] - c['y']) < 0.35 * max(c['size'], 8):
                    L['c'].append(c)
                    break
            else:
                lines.append({'y': c['y'], 'c': [c]})
        for L in sorted(lines, key=lambda L: -L['y']):
            bases = sorted([c for c in L['c'] if c['u'] not in MARKS], key=lambda c: (c['x0'], c['i']))
            att = {id(b): [] for b in bases}
            for m in sorted([c for c in L['c'] if c['u'] in MARKS], key=lambda c: c['i']):
                cand = [b for b in bases if b['x0'] <= m['x0'] + 0.3 and b['u'] != ' '] or bases
                att[id(min(cand, key=lambda b: (abs(b['x1'] - m['x0']), -b['x0'])))].append(m)
            s = ''
            prev = None
            for b in bases:
                if prev is not None and b['u'] != ' ' and b['x0'] - prev > 0.25 * b['size'] and not s.endswith(' '):
                    s += ' '
                s += b['u'] + ''.join(m['u'] for m in sorted(att[id(b)], key=lambda m: (m['u'] in TONES, m['i'])))
                prev = b['x1']
            s = s.strip()
            if s:
                out.append((pno, min(c['x0'] for c in L['c'] if c['u'].strip()), s))
    return out


# Glitches of the ONEP file or of glyph placement, fixed before splitting into sections
LINE_FIX = [('มาตรฐาน ๕๘ ในกรณี', 'มาตรา ๕๘ ในกรณี'), ('มาตรา ๕๙ใ นกรณี', 'มาตรา ๕๙ ในกรณี')]
# The ONEP file numbers chapter 4 "หมวด ๘" (its chapters run ๑ ๒ ๓ ๘ ๕ ๖ ๗)
EXACT_LINE = {'หมวด ๘': 'หมวด ๔'}


def act_sections(pdf):
    lines = act_lines(pdf)
    pages = defaultdict(list)
    for p, x, t in lines:
        if not re.fullmatch(r'\d+', t):          # page numbers
            for a, b in LINE_FIX:
                t = t.replace(a, b)
            t = EXACT_LINE.get(t, t)
            pages[p].append((x, t))
    secs, cur, chapter, part = OrderedDict(), None, '', ''
    pending = []
    for p in sorted(pages):
        margin = min(x for x, t in pages[p])
        for x, t in pages[p]:
            d = x - margin
            if d > 60 or set(t) <= set('_'):     # centred headings and rules
                if set(t) <= set('_'):
                    continue
                if t.startswith(('หมวด', 'ส่วนที่', 'บทเฉพาะกาล')) or not pending:
                    pending.append(t)
                else:
                    pending[-1] += ' ' + t
                continue
            for txt in pending:
                if txt.startswith(('หมวด', 'บทเฉพาะกาล')):
                    chapter, part = txt, ''
                elif txt.startswith('ส่วนที่'):
                    part = txt
            pending = []
            m = re.match(r'มาตรา\s+([๐-๙]+(?:/[๐-๙]+)?)\s+(.*)$', t) if d > 15 else None
            if m:
                cur = secs.setdefault(to_ar(m.group(1)), {'h': [h for h in (chapter, part) if h], 'p': [m.group(2)]})
                continue
            if cur is None:
                continue
            if d > 15:
                cur['p'].append(t)
            elif cur['p'][-1].endswith('-'):
                cur['p'][-1] = cur['p'][-1][:-1] + t
            else:
                cur['p'][-1] += t
    return secs


# ---------------------------------------------------------------- hand-typed texts, checked against the PDFs
AMEND = {
    '86': ['ในการปฏิบัติหน้าที่ของพนักงานเจ้าหน้าที่ตามมาตรา ๖๕ และการปฏิบัติหน้าที่ของเจ้าพนักงานควบคุมมลพิษตามมาตรา ๘๒ (๑) ให้ทำต่อหน้าเจ้าของหรือผู้ครอบครองสถานที่หรือยานพาหนะ ถ้าหาบุคคลดังกล่าวไม่ได้ ให้ทำต่อหน้าบุคคลอื่นอย่างน้อยสองคน ซึ่งพนักงานเจ้าหน้าที่หรือเจ้าพนักงานควบคุมมลพิษได้ขอร้องให้มาเป็นพยาน'],
    '110/1': ['ให้รัฐมนตรีมีอำนาจแต่งตั้งคณะกรรมการเปรียบเทียบในเขตกรุงเทพมหานครและในส่วนภูมิภาคได้ตามความเหมาะสม',
              'คณะกรรมการเปรียบเทียบแต่ละคณะให้มีจำนวนสามคน และต้องแต่งตั้งจากผู้แทนสำนักงานอัยการสูงสุด ผู้แทนสำนักงานตำรวจแห่งชาติ และผู้แทนกระทรวงทรัพยากรธรรมชาติและสิ่งแวดล้อม โดยมีวาระการดำรงตำแหน่งคราวละสองปี แต่เมื่อพ้นจากตำแหน่งแล้วอาจได้รับแต่งตั้งอีกได้',
              'การพ้นจากตำแหน่งก่อนวาระ การประชุม และวิธีพิจารณาของคณะกรรมการเปรียบเทียบให้เป็นไปตามที่รัฐมนตรีประกาศกำหนด'],
    '110/2': ['บรรดาความผิดตามพระราชบัญญัตินี้ที่มีโทษปรับสถานเดียวหรือเป็นความผิดที่มีโทษปรับหรือจำคุกไม่เกินสองปี ให้คณะกรรมการเปรียบเทียบมีอำนาจเปรียบเทียบได้',
              'ในกรณีที่พนักงานสอบสวน เจ้าพนักงานควบคุมมลพิษ หรือพนักงานเจ้าหน้าที่พบว่าบุคคลใดกระทำความผิดตามวรรคหนึ่ง และบุคคลนั้นยินยอมให้เปรียบเทียบ ให้พนักงานสอบสวน เจ้าพนักงานควบคุมมลพิษ หรือพนักงานเจ้าหน้าที่ แล้วแต่กรณี ส่งเรื่องให้คณะกรรมการเปรียบเทียบภายในเจ็ดวันนับแต่วันที่บุคคลนั้นแสดงความยินยอมให้เปรียบเทียบ',
              'เมื่อผู้ต้องหาได้ชำระค่าปรับตามจำนวนที่เปรียบเทียบภายในสามสิบวันนับแต่วันที่มีการเปรียบเทียบแล้ว ให้ถือว่าคดีเลิกกันตามบทบัญญัติแห่งประมวลกฎหมายวิธีพิจารณาความอาญา'],
}
AMEND_NOTE = {'86': 'แก้ไขโดยพระราชบัญญัติส่งเสริมและรักษาคุณภาพสิ่งแวดล้อมแห่งชาติ (ฉบับที่ ๒) พ.ศ. ๒๕๖๑ มาตรา ๖',
              '110/1': 'เพิ่มโดยพระราชบัญญัติส่งเสริมและรักษาคุณภาพสิ่งแวดล้อมแห่งชาติ (ฉบับที่ ๒) พ.ศ. ๒๕๖๑ มาตรา ๘',
              '110/2': 'เพิ่มโดยพระราชบัญญัติส่งเสริมและรักษาคุณภาพสิ่งแวดล้อมแห่งชาติ (ฉบับที่ ๒) พ.ศ. ๒๕๖๑ มาตรา ๘'}
REG = [
    ('๒', ['ในกฎกระทรวงนี้',
           '“ระบบบำบัดน้ำเสีย” หมายความว่า กระบวนการบำบัดน้ำเสีย และให้หมายความรวมถึงท่อ สิ่งปลูกสร้าง เครื่องมือ เครื่องใช้ อุปกรณ์ และวัสดุที่จำเป็นต้องใช้ในการบำบัดน้ำเสียของระบบบำบัดน้ำเสียด้วย',
           '“น้ำทิ้ง” หมายความว่า น้ำเสียที่ผ่านการบำบัดจากระบบบำบัดน้ำเสียเพื่อปล่อยออกสู่สิ่งแวดล้อม']),
    ('๓', ['เจ้าของหรือผู้ครอบครองแหล่งกำเนิดมลพิษหรือผู้ควบคุมระบบบำบัดน้ำเสียตามมาตรา ๘๐ ต้องเก็บสถิติและข้อมูลซึ่งแสดงผลการทำงานของระบบบำบัดน้ำเสียในแต่ละวัน และจัดทำบันทึกรายละเอียดดังกล่าวตามแบบ ทส. ๑ เก็บไว้ ณ สถานที่ตั้งแหล่งกำเนิดมลพิษนั้นเป็นระยะเวลาสองปีนับแต่วันที่มีการเก็บสถิติและข้อมูลนั้น',
           'ให้บุคคลตามวรรคหนึ่งจัดทำรายงานสรุปผลการทำงานของระบบบำบัดน้ำเสียในแต่ละเดือนตามแบบ ทส. ๒ และเสนอรายงานดังกล่าวต่อเจ้าพนักงานท้องถิ่นภายในวันที่สิบห้าของเดือนถัดไปโดยยื่นต่อเจ้าพนักงานท้องถิ่นแห่งท้องที่ที่แหล่งกำเนิดมลพิษนั้นตั้งอยู่ หรือส่งทางไปรษณีย์ตอบรับหรือรายงานด้วยวิธีการทางอิเล็กทรอนิกส์ตามที่อธิบดีกรมควบคุมมลพิษประกาศกำหนด ทั้งนี้ การส่งรายงานทางไปรษณีย์ตอบรับ ให้ถือวันที่ลงทะเบียนเป็นวันที่ส่งรายงาน และการส่งรายงานด้วยวิธีการทางอิเล็กทรอนิกส์ ให้ถือวันที่ข้อมูลอิเล็กทรอนิกส์นั้นถูกส่งออกจากระบบข้อมูลของผู้ส่งข้อมูลเป็นวันที่ส่งรายงาน',
           'การรายงานต่อเจ้าพนักงานท้องถิ่นตามวรรคสอง ให้เจ้าพนักงานท้องถิ่นออกใบรับเพื่อเป็นหลักฐานให้แก่ผู้เสนอรายงานภายในเจ็ดวันนับแต่วันที่ได้รับรายงาน']),
    ('๔', ['ในกรณีที่เจ้าของหรือผู้ครอบครองแหล่งกำเนิดมลพิษหรือผู้ควบคุมระบบบำบัดน้ำเสียตามข้อ ๓ มีหน้าที่ต้องเก็บสถิติและข้อมูล จัดทำบันทึกรายละเอียด หรือจัดทำรายงานสรุปผลการทำงานของระบบบำบัดน้ำเสียอยู่แล้วตามกฎหมายอื่น และการเก็บสถิติและข้อมูล การจัดทำบันทึกรายละเอียดหรือการจัดทำรายงานดังกล่าวมีข้อมูลไม่น้อยกว่าการเก็บสถิติและข้อมูล การจัดทำบันทึกรายละเอียด หรือการจัดทำรายงานตามกฎกระทรวงนี้ ให้ถือว่าการเก็บสถิติและข้อมูล การจัดทำบันทึกรายละเอียด หรือการจัดทำรายงานตามกฎหมายดังกล่าวเป็นการเก็บสถิติและข้อมูล การจัดทำบันทึกรายละเอียด หรือการจัดทำรายงานตามกฎกระทรวงฉบับนี้โดยอนุโลม และให้เจ้าของหรือผู้ครอบครองแหล่งกำเนิดมลพิษหรือผู้ควบคุมระบบบำบัดน้ำเสียเสนอรายงานดังกล่าวต่อเจ้าพนักงานท้องถิ่นตามวิธีการที่กำหนดไว้ในข้อ ๓ วรรคสอง']),
    ('๕', ['ให้นำหลักเกณฑ์ที่กำหนดไว้ในข้อ ๓ และข้อ ๔ มาใช้บังคับแก่ผู้รับจ้างให้บริการบำบัดน้ำเสียด้วยโดยอนุโลม']),
]
# What แบบ ทส.1 asks for each day (column heads of the form, same PDF)
TS1_COLS = ['ปริมาณการใช้ไฟฟ้าของระบบบำบัดน้ำเสีย (หน่วย)', 'ปริมาณน้ำใช้ในทุกกิจกรรมของแหล่งกำเนิดมลพิษ (ลบ.ม.)',
            'ปริมาณน้ำเสียที่เข้าระบบบำบัดน้ำเสีย (ลบ.ม.)', 'การระบายน้ำทิ้งจากระบบบำบัดน้ำเสีย (ระบาย/ไม่ระบาย)',
            'ปริมาณสารเคมีหรือสารสกัดชีวภาพที่ใช้ (ชื่อ/ปริมาณ ลิตรหรือกิโลกรัม)',
            'การทำงานของระบบบำบัดน้ำเสีย เครื่องสูบน้ำ เครื่องเติมอากาศ เครื่องกวน/ผสมน้ำเสีย เครื่องกวน/ผสมสารเคมี เครื่องสูบตะกอน และอื่น ๆ (ปกติ/ผิดปกติ)',
            'ปริมาณตะกอนส่วนเกินที่เกิดขึ้นจากระบบบำบัดน้ำเสียที่นำไปกำจัด (ลบ.ม.)', 'ปัญหา อุปสรรค และแนวทางแก้ไข', 'ลายมือชื่อผู้บันทึก']
GUIDE = [
    ('๒', ['แหล่งกำเนิดมลพิษที่จะต้องมีผู้ควบคุมระบบบำบัดน้ำเสียตามมาตรา ๗๐ แห่งพระราชบัญญัติส่งเสริมและรักษาคุณภาพสิ่งแวดล้อมแห่งชาติ พ.ศ. ๒๕๓๕ มีดังต่อไปนี้',
           {'cols': ['ประเภทแหล่งกำเนิดมลพิษ', 'ระยะที่ ๑ ตั้งแต่วันที่ ๒๔ ตุลาคม ๒๕๖๘', 'ระยะที่ ๒ ตั้งแต่วันที่ ๒๔ เมษายน ๒๕๖๙', 'ระยะที่ ๓ ตั้งแต่วันที่ ๒๖ ตุลาคม ๒๕๖๙'],
            'rows': [['๑. อาคาร — อาคารชนิดที่ ๑ อาคารอยู่อาศัย', '-', 'ประเภท ก.', 'ประเภท ข.'],
                     ['๑. อาคาร — อาคารชนิดที่ ๒ อาคารพาณิชย์', 'ประเภท ก.', 'ประเภท ข.', '-'],
                     ['๑. อาคาร — อาคารชนิดที่ ๓ อาคารสถานพยาบาล', 'ประเภท ก.', 'ประเภท ข.', '-'],
                     ['๒. ที่ดินจัดสรร', '-', 'ประเภท ก', 'ประเภท ข'],
                     ['๓. การเลี้ยงสุกร', '-', 'ประเภท ก', 'ประเภท ข'],
                     ['๔. ระบบบำบัดน้ำเสียรวมของชุมชน', '-', 'ทุกขนาด', '-'],
                     ['๕. แหล่งกำเนิดมลพิษอื่นนอกเหนือที่กำหนดไว้ในข้อ ๑ - ๔ ที่มีระบบบำบัดน้ำเสีย ตั้งแต่ ๑๐๐ ลูกบาศก์เมตรต่อวันขึ้นไป', '-', 'ทุกขนาด', '-']]}]),
    ('๓', ['แหล่งกำเนิดมลพิษตามข้อ ๒ ไม่รวมถึงโรงงานอุตสาหกรรมตามกฎหมายว่าด้วยโรงงาน']),
    ('๔', ['ในกรณีที่เจ้าพนักงานควบคุมมลพิษตรวจพบหรือมีผู้ร้องเรียน ปรากฏว่าเป็นแหล่งกำเนิดมลพิษตามข้อ ๒ ไม่มีผู้ควบคุมระบบบำบัดน้ำเสีย ให้เจ้าพนักงานควบคุมมลพิษออกคำสั่งเป็นหนังสือตามมาตรา ๗๐ วรรคหนึ่ง แห่งพระราชบัญญัติส่งเสริมและรักษาคุณภาพสิ่งแวดล้อมแห่งชาติ พ.ศ. ๒๕๓๕ เพื่อให้เจ้าของหรือผู้ครอบครองแหล่งกำเนิดมลพิษจัดให้มีผู้ควบคุมระบบบำบัดน้ำเสียภายในระยะเวลาที่กำหนด ซึ่งต้องไม่น้อยกว่าสามสิบวันนับแต่วันที่ได้รับแจ้งคำสั่งดังกล่าว']),
]


def flat(s):
    s = re.sub(r'[\s​]+', '', s)
    return s.replace('ํา', 'ำ')


def check_in(pdf, texts, label):
    raw = subprocess.run(['pdftotext', pdf, '-'], capture_output=True, text=True).stdout
    # drop the running heads of each gazette page
    raw = re.sub(r'หน้า\s*[๐-๙]+|เล่ม\s*[๐-๙]+\s*ตอนที่\s*[๐-๙]+\s*ก|ราชกิจจานุเบกษา|[๐-๙]+\s*(?:เมษายน|พฤษภาคม)\s*[๐-๙]+', '', raw)
    hay = flat(raw)
    for t in texts:
        if flat(t) not in hay:
            sys.exit(f'{label}: not found in the PDF text: {t[:80]}…')


# ---------------------------------------------------------------- selection
DEFS = ['“มลพิษ”', '“แหล่งกำเนิดมลพิษ”', '“ของเสีย”', '“น้ำเสีย”', '“อากาศเสีย”', '“โรงงานอุตสาหกรรม”', '“อาคาร”',
        '“ผู้ควบคุม”', '“ผู้รับจ้างให้บริการ”', '“เจ้าพนักงานท้องถิ่น”', '(๑) นายกเทศมนตรี', '(๒) ประธานสุขาภิบาล',
        '(๓) ผู้ว่าราชการจังหวัด', '(๔) ผู้ว่าราชการกรุงเทพมหานคร', '(๕) ปลัดเมืองพัทยา', '(๖) หัวหน้าผู้บริหารท้องถิ่น',
        '“เจ้าพนักงานควบคุมมลพิษ”']
KEEP = ['4', '32', '55', '56', '58', '59', '68', '69', '70', '71', '72', '73', '74', '75', '76', '77', '80', '81', '82', '83',
        '84', '85', '86', '87', '88', '89', '90', '91', '92', '93', '94', '95', '96', '97', '104', '105', '106', '107', '108',
        '109', '110', '110/1', '110/2']


def main(work):
    os.makedirs(work, exist_ok=True)
    pdf = {}
    for k, u in URL.items():
        pdf[k] = os.path.join(work, k + '.pdf')
        if not os.path.exists(pdf[k]):
            req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=60) as r, open(pdf[k], 'wb') as f:
                f.write(r.read())
    check_in(pdf['amend'], [p for v in AMEND.values() for p in v], 'ฉบับที่ 2')
    check_in(pdf['reg'], [p for _, ps in REG for p in ps], 'กฎกระทรวง 2555')

    secs = act_sections(pdf['act'])
    for k, v in AMEND.items():
        secs[k] = {'h': secs.get('110', secs['86'])['h'] if k.startswith('110') else secs['86']['h'], 'p': v}
    out = []
    for k in KEEP:
        s = secs[k]
        p = s['p']
        if k == '4':
            p = [x for x in p if any(x.startswith(d) for d in DEFS)]
        e = {'n': k, 'h': s['h'], 'p': p}
        if k in AMEND_NOTE:
            e['am'] = AMEND_NOTE[k]
        if k == '4':
            e['part'] = 'เฉพาะบทนิยามที่เกี่ยวกับแหล่งกำเนิดมลพิษ'
        out.append(e)
    law = OrderedDict(
        neqa={'name': 'พระราชบัญญัติส่งเสริมและรักษาคุณภาพสิ่งแวดล้อมแห่งชาติ พ.ศ. ๒๕๓๕',
              'src': [['ตัวบท พ.ศ. ๒๕๓๕ (สำนักงานนโยบายและแผนทรัพยากรธรรมชาติและสิ่งแวดล้อม)', URL['act']],
                      ['พระราชบัญญัติฯ (ฉบับที่ ๒) พ.ศ. ๒๕๖๑ (ราชกิจจานุเบกษา เล่ม ๑๓๕ ตอนที่ ๒๗ ก)', URL['amend']]],
              'secs': out},
        reg2555={'name': 'กฎกระทรวงกำหนดหลักเกณฑ์ วิธีการ และแบบการเก็บสถิติและข้อมูล การจัดทำบันทึกรายละเอียด และรายงานสรุปผลการทำงานของระบบบำบัดน้ำเสีย พ.ศ. ๒๕๕๕',
                 'src': [['ราชกิจจานุเบกษา เล่ม ๑๒๙ ตอนที่ ๓๙ ก วันที่ ๔ พฤษภาคม ๒๕๕๕', URL['reg']]],
                 'by': 'ออกตามมาตรา ๘๐ วรรคสอง', 'secs': [{'n': n, 'p': p} for n, p in REG], 'ts1': TS1_COLS},
        pcd2568={'name': 'ประกาศกรมควบคุมมลพิษ เรื่อง แนวทางสำหรับเจ้าพนักงานควบคุมมลพิษในการกำหนดให้เจ้าของหรือผู้ครอบครองแหล่งกำเนิดมลพิษต้องมีผู้ควบคุมระบบบำบัดน้ำเสีย พ.ศ. ๒๕๖๘',
                 'src': [['ประกาศ ณ วันที่ ๒๑ กรกฎาคม พ.ศ. ๒๕๖๘', '2568guideControl.pdf']],
                 'by': 'แนวทางสำหรับเจ้าพนักงาน ประกอบมาตรา ๗๐ วรรคหนึ่ง', 'secs': [{'n': n, 'p': p} for n, p in GUIDE]},
    )
    blob = json.dumps(law, ensure_ascii=False, separators=(',', ':'))
    html = open(PAGE, encoding='utf-8').read()
    new, n = re.subn(r'/\*LAW\*/.*?/\*LAW\*/', lambda m: '/*LAW*/' + blob + '/*LAW*/', html, flags=re.S)
    if n != 1:
        sys.exit('marker /*LAW*/…/*LAW*/ not found once in the page')
    open(PAGE, 'w', encoding='utf-8').write(new)
    print(f'{len(out)} sections, {len(blob):,} characters')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.lawbuild'))
