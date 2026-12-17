#!/usr/bin/env node
// ตรวจว่าทุกประกาศใน standards.json มีชื่อภาษาอังกฤษใน standards-en.json (ใช้ในหน้า pollutionStandardsEN.html)
// และ standards-en.json ไม่มีรหัสที่ไม่มีอยู่ใน standards.json แล้ว
// ใช้งาน:  node scripts/check_standard_translations.mjs [path/to/standards.json] [path/to/standards-en.json]
// ออกด้วยรหัส 1 ถ้าพบปัญหา เพื่อใช้ใน CI ได้
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const dbPath = args[0] || 'standards.json';
const enPath = args[1] || path.join(path.dirname(dbPath), 'standards-en.json');

const db = JSON.parse(await readFile(dbPath, 'utf8'));
const titles = JSON.parse(await readFile(enPath, 'utf8')).titles || {};
const ids = new Set(db.entries.map(e => e.id));

const missing = db.entries.filter(e => typeof titles[e.id] !== 'string' || !titles[e.id].trim());
const stale = Object.keys(titles).filter(id => !ids.has(id));

console.log(`ชื่อภาษาอังกฤษ ${db.entries.length - missing.length}/${db.entries.length} รายการ`);
if (missing.length) {
    console.log(`\nยังไม่มีชื่อภาษาอังกฤษ ${missing.length} รายการ (ใส่ใน ${enPath}):`);
    for (const e of missing) console.log(`  "${e.id}": ""   ← ${e.title}`);
}
if (stale.length) {
    console.log(`\nรหัสใน ${enPath} ที่ไม่มีใน ${dbPath} ${stale.length} รายการ (ลบออกได้):`);
    for (const id of stale) console.log(`  ${id}`);
}
if (missing.length || stale.length) process.exitCode = 1;
