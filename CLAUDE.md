# Sawee Rxfill — ระบบเบิกยา รพ.สวี (v6.44.1 · Bridge v2.17.0 · sync_virtual_stock 1.4.0)

ผู้ใช้เป็นเภสัชกร รพ.สวี สื่อสารภาษาไทย ตอบเป็นภาษาไทย
**ไฟล์ที่ต้องติดตั้งนอก GitHub/Vercel** (Bridge PHP, firestore.rules ฯลฯ) ให้ส่งแยกเป็นไฟล์แนบ (SendUserFile) ทุกครั้งที่แก้ พร้อมบอกตำแหน่งที่ต้องวาง
**Merge อัตโนมัติ:** ผู้ใช้อนุญาตแล้ว — ทดสอบผ่านแล้ว push → สร้าง PR → merge เข้า main ทันทีทุกครั้ง (ไม่ต้องถาม) แล้วบอกผู้ใช้ให้รีเฟรช (Ctrl+F5)
**แก้เฉพาะจุดที่ขอ / เฉพาะไฟล์ที่เกี่ยวข้อง** — อย่า refactor หรือเปลี่ยนสิ่งที่ไม่ได้ขอ

## โครงสร้าง
- ไฟล์เว็บอยู่ที่ราก repo (static hosting) — ไม่มีโฟลเดอร์ `web/`
  - `index.html` หน้าแรก/landing
  - `app.html` รพ.สต. + แอดมิน (ใบเบิก รพ.สต., รอบเบิก, เครดิต, KPI, NCD outreach)
  - `internal.html` หน่วยงานใน รพ. + ห้องยา (PharmacyReqView: ดึงยอดใช้ HOSxP, ประมาณการ, พิมพ์ใบเบิก, Draft "รอส่ง")
  - `shared.js` JS ล้วน (ไม่มี JSX) — utils, calcPharmacySuggestion, buildInternalReqFormHtml (ใบพิมพ์), Firestore read-saver (IndexedDB cache + delta sync, tombstones, app_meta epoch, write hooks)
  - HTML ใช้ React 18 + Babel in-page (`<script type="text/babel">`)
- `firebase/` — firestore.rules (v6.43), firestore.indexes.json
- `api/line-webhook.js` — Vercel function (Node, ไม่มี dependency) env: LINE_CHANNEL_SECRET, LINE_CHANNEL_ACCESS_TOKEN, LINE_BOT_ID, FIREBASE_SERVICE_ACCOUNT, LINE_MONTHLY_LIMIT
- `bridge/SaweeRefill/` — PHP Bridge/CLI (มีเฉพาะไฟล์ที่เคยแก้) ติดตั้งจริงที่ `C:\SaweeRefill\` (public/ cli/ tools/ private/ logs/ cache/)
  - `C:\xampp\htdocs\SaweeRefill\invs_api.php` เป็นไฟล์จิ๋ว `require 'C:\\SaweeRefill\\public\\invs_api.php';`
  - config อยู่ `C:\SaweeRefill\private\config.php` · Task Scheduler รัน `C:\SaweeRefill\tools\SYNC_BACKGROUND.bat`
- `tests/` — smoke tests (Playwright + fake-firebase) — build.js/depttest.js/v64.js ยังชี้ path เครื่องเดิม ต้องแก้ก่อนรัน

## กฎสำคัญ
- **Version guard:** เมื่อแก้ shared.js ให้ bump `APP_VERSION` ใน shared.js และให้ตรงกับ `shared.js?v=` และ `var need = '...'` ในทั้ง 3 HTML
- หลังแก้ HTML ตรวจ syntax JSX: `node tests/check_jsx.js app.html internal.html` (ต้องมี typescript)
- **ความปลอดภัย:** ห้ามใส่ service account / `config.php` / รหัสผ่านใน repo หรือ zip; Bridge เขียนลง INVS ได้เฉพาะ `sm_po` / `sm_po_c`
- หน่วยงานภายใน: แอดมินเลือกปีงบ (ปีที่แล้ว/ปีนี้/ปีหน้า) และคีย์ใบโดยระบุวันที่เอง (ไม่ใช้รอบ) → `round.manual` เลขที่ = ลำดับใบในปีงบนั้น, เก็บ `manual_backdate: true` ไม่เก็บ round_id
- สถานะใบเบิกภายใน: Draft (รอส่ง) / Pending / Rejected / Cancelled / Completed — "ลบใบรอส่ง" = เปลี่ยนเป็น Cancelled + `draft_deleted: true` (ไม่ delete จริง เพราะ delta sync)
- ทุกการเขียน Firestore ต้องผ่าน write hooks (ประทับ `updated_at`) เพื่อให้ cache ซิงก์ถูก

## ใบเบิกห้องยา (PDF) — ตกลงกันแล้ว
คอลัมน์: ที่ · ชื่อยา · หน่วย · บรรจุ · ยอดใช้ · **ยอดเหลือ** (ตัวน้ำเงิน, พื้นขาว) · **Target Stock** (พื้นเทาอ่อน #f1f1f1 ทั้งคอลัมน์) · จำนวนจ่าย · ราคา/หน่วย · มูลค่า · **คงเหลือ** (เว้นว่างให้เขียนในกระดาษ) · รหัส
- Target Stock และจำนวนจ่ายของห้องยา ปัดขึ้นเป็นจำนวนเต็มหน่วยบรรจุ (ไม่แตกเศษ)
- เลขหน้ามุมขวาบน + "พิมพ์เมื่อ" ท้ายกระดาษ ผ่าน @page margin boxes
- เผื่อแถวว่าง 5 แถวท้ายตาราง; รายการเพิ่มเอง (source=manual) ช่องที่เป็น 0 ให้เว้นว่าง
- ใบ รพ.สต. (app.html) ใช้หัวคอลัมน์ ยอดเหลือ (col-credit ตัวน้ำเงิน) / Target Stock (col-target เทา) / คงเหลือ (ว่าง) เช่นกัน
- **ท้ายใบห้องยา/หน่วยงาน:** ผู้ลงนาม 4 จุด ผู้เบิก · ผู้สั่งจ่าย · ผู้รับของ · ผู้จ่าย (แก้ชื่อ/ตำแหน่งได้ วันที่เว้นว่าง) จำไว้ในใบ `sign_people`
- **ห้องยา:** ซ่อนหมวด 5 (ยาโครงการฯ) และ 6 (วัคซีน) ได้ — ค่าเริ่มต้นซ่อนทั้งคู่ จำไว้ใน localStorage `rxfill_ph_hide_types`
- **ใบหน่วยงาน (ไม่ใช่ห้องยา):** ที่ · รายการ · หน่วย · บรรจุ · จำนวนเบิก · จำนวนจ่าย (เว้นว่าง) · ราคา/หน่วย · มูลค่า (= จำนวนเบิก × ราคา) · คงเหลือ · รหัส
- เส้นคั่นกลุ่มตำแหน่งเดียวกันในใบห้องยา/หน่วยงาน = จุดไข่ปลา 0.1pt · ชื่อไฟล์ PDF = `<title>` "ชื่อหน่วยงาน เดือน ปี" (printHtmlDocument ยืม title ระหว่างพิมพ์)
- `master_drugs.old_code` (รหัสเก่าใช้หยิบของ) แสดงในช่องรหัสของใบเบิกทุกแบบเป็น `259(013)` ผ่าน `drugCodeLabel` — แสดงผลอย่างเดียว ไม่มีผลต่อการตัดจ่าย/INVS
- ช่องค้นหายาหน่วยงาน/ห้องยา: รหัสตรง 100% (INVS/HOSxP) ขึ้นก่อน → รหัสขึ้นต้น → ชื่อขึ้นต้น; แสดงชื่อพ้อง (invs_keywords + fuzzy) และรูป `image_url` ถ้ามี

## ใบเบิก รพ.สต. — แอดมินจัดยา + INVS
- Bridge `preflight`/`send` รับใบ Pending/Draft และ (v2.9.1) Completed ที่ยังไม่มีเลข INVS
- ใบรอจัดยาที่ยังไม่ส่ง INVS มีปุ่มเดียว "ส่ง INVS + บันทึกจัดยา" (ไม่มีปุ่มส่ง INVS อย่างเดียว): บันทึกการแก้ไขอัตโนมัติ → ตรวจ INVS → ส่งสำเร็จแล้ว handleApprove ต่อทันที
- ใบ Completed ที่ยังไม่มีเลข INVS ส่งย้อนหลังได้ (ปุ่ม "ส่งเข้า INVS (ย้อนหลัง)") — ไม่เปลี่ยนสถานะ/สต๊อกใน VMI
- ส่ง INVS 1 บรรทัด/ยา อ้าง lot แรก (FEFO) — ขอเกิน lot แรกแต่รวมทุก lot ในคลังพอ = ส่งได้ (เตือน) ไปตัดข้าม lot ตอนยืนยันจ่ายใน INVS; รวมทุก lot ไม่พอ = บล็อกเมื่อ `block_if_first_lot_short`
- ตารางใบ รพ.สต. (สร้าง/ดูใบ) เรียงในหมวดตามตำแหน่งยาเป็นค่าเริ่มต้น คลิกหัว "ชื่อยา/เวชภัณฑ์" หรือ "รหัส" เพื่อสลับ (`reqItemSorter`)
- ใบ รพ.สต. `month/year` = เดือนรอบเบิก (ทำ 20-31 ของเดือน M = รอบ M+1) · คอลัมน์ "รอบบิล" แสดง `formatBillRound` เช่น 01/2570
- วันที่เบิกที่ส่ง INVS (SUB_PO_DATE/REQ_DATE) = `firstWorkingMondayOf(month, year)` = จันทร์แรกของเดือน ถ้าตรงวันหยุด → วันทำการถัดไปในสัปดาห์เดียวกัน (วันหยุดตายตัว+ชดเชย, เพิ่มวันหยุดจันทรคติใน `RX_EXTRA_HOLIDAYS`) แก้ได้ในหน้าตรวจก่อนส่ง → Bridge `request_date`
- sm_po.TOTAL_COST = ผลรวมมูลค่า (v2.9.3) เท่ากับ TOTAL_VALUE
- sm_po.CONFIRM_DATE = วันที่เบิก (request_date) · CONFIRM_TIME = เวลาที่ส่ง — รูปแบบตามชนิดคอลัมน์จริง (information_schema) · CONFIRM_FLAG ยังเป็น N
- invs_stock_id ว่าง ("") = ใช้ `invs.default_stock_id` (v2.9.5)
- แดชบอร์ดแอดมิน: รายการใบเรียงใหม่→เก่าตาม `submitted_at || created_at` แสดงวันเวลา แยกคอลัมน์ผู้ทำรายการ / รพ.สต.
- ใบ รพ.สต. ไม่แสดงหมวดวัคซีน (type 6) ทุกบทบาท และไม่นับรวมรายการ
- ท้ายใบ รพ.สต.: ตำแหน่ง `sign_roles` + ชื่อ `sign_names` (6 แถว) จำในใบและเป็นค่าประจำ รพ.สต. ได้
- INVS ไม่ให้เพิ่มรายการในใบที่มาจากเว็บ → แอดมินใส่ "รายการส่ง INVS เพิ่ม" (`invs_extra_items` [{drugId, qty หน่วยย่อย}]) ในหน้าดูใบก่อนส่ง — ไม่ผ่าน VMI/เครดิต; Bridge รวมเข้า sm_po_c (ยาซ้ำ = รวมจำนวน)

## คืนยา รพ.สต. (v6.7 ReturnDrugView)
- เลือกจำนวนคืนรายล็อต (vmi_virtual_lots) · "ยอดมีจริง" คำนวณคืนจากล็อตใกล้หมดอายุก่อน · ตัวกรอง ≤180 / ≤30 วัน
- รายการเพิ่มเอง (ไม่มีในระบบ/Lot ไม่ตรง) = `manual: true` บันทึกในใบ ไม่ตัดสต๊อก แอดมินตรวจ
- ใบพิมพ์ `buildReturnFormHtml` (shared.js) แบบฟอร์มทางการ ผู้ส่งคืน/ผู้ตรวจสอบ/ผู้รับคืน/หัวหน้าคลังยา · เหตุผล `RETURN_REASONS`

## LINE OA (v6.8 เฟส 1)
- ผูกบัญชี: หน้าเว็บสร้าง `line_link_codes/{6 หลัก}` {uid, expires_at 10 นาที} → ผู้ใช้ส่งรหัสในแชต OA → webhook ตรวจลายเซ็น แล้วเขียน `users.line_user_id/line_display_name/line_linked_at` (ผู้ใช้เขียนเองไม่ได้ ยกเลิกเองได้)
- GET `/api/line-webhook` คืน { botId, addFriendUrl } ให้ทำ QR (qrcodejs จาก cdnjs) · unfollow = ล้างการผูก · 1 LINE ผูกได้ 1 ผู้ใช้
- app.html: `LineLinkPanel` (หน้าแก้ไขข้อมูลส่วนตัว) + `LineLinkPrompt` modal ตอนเข้าใช้ เฉพาะ รพ.สต./แอดมินที่ยังไม่ผูก ปิดแล้วไม่ขึ้นซ้ำใน session นั้น (หน่วยงานภายในยังไม่มี)

## LINE แจ้งเตือน (v6.9) — `api/_lib/core.js` (Firestore REST + LINE + โควตา) ใช้ร่วมทุก function
- `api/line-cron.js` Vercel Cron (`vercel.json` 08:00 UTC = 15:00) auth `Bearer CRON_SECRET` · แอดมิน POST {idToken, dryRun} ดูตัวอย่าง/ส่งทันที
  - แอดมิน: ใบเบิกใหม่ (รพ.สต.+หน่วยงาน) + ยาใกล้หมดอายุทุกรายการ ≤30/≤180 วัน (ส่งเมื่อมีใบใหม่หรือรายการเปลี่ยน)
  - จนท.รพ.สต.: เฉพาะล็อตที่เพิ่งข้ามระดับ (`line_meta/expiry_levels`) + ข้อความ "ข้อมูลมาจากระบบ...คืนยา" — **ข้อความถึงเจ้าหน้าที่ไม่ระบุเวลา/วันละครั้ง**
- โควตา `line_meta/quota_YYYYMM` เทียบ LINE consumption · ≥80% ส่งเฉพาะแอดมิน · ≥95% หยุด · log ทุกครั้ง `line_logs`
- `api/line-notify.js` (ID token): status / test / dispensed / unlink — ส่ง INVS สำเร็จ (ใบใหม่) → app.html `notifyLineDispensed` แจ้ง จนท.รพ.สต. "ห้องยาจัดยาเรียบร้อยแล้ว" + ลิงก์ใบสรุปการจ่าย
- `api/dispense-sheet.js?c=r&id=&t=` ใบสรุปการจ่าย (Lot/วันหมดอายุ/จำนวน จาก invs_*_snapshot) เปิดได้ไม่ต้อง login ด้วย HMAC (`SHEET_SECRET` หรือ LINE_CHANNEL_SECRET)
- app.html แอดมิน: เมนู "LINE Console" (`LineConsoleView`) โควตา · ผู้ผูก/ยังไม่ผูก · ประวัติ 50 รายการ · ทดสอบ/ดูตัวอย่าง/ส่งสรุปตอนนี้
- env เพิ่ม: CRON_SECRET (จำเป็น), SHEET_SECRET, SITE_URL (ไม่บังคับ) · rules: line_logs/line_meta แอดมินอ่าน เขียนได้เฉพาะเซิร์ฟเวอร์

## v6.9 เพิ่มเติม
- แจ้งเตือนหมดอายุ: ส่งครั้งเดียวต่อเกณฑ์ (180 / 30 วัน) ทั้งแอดมินและ จนท. · ข้อความ "เป็นข้อความจากระบบ กรุณาเช็คยาจริง หาก EXP ไม่ถูกต้อง แก้ไขได้ในหน้า คลังยาของฉัน"
- คลังยาของฉัน (app.html MyStockView): `effectiveLots` สมมติยาจริง = Target Stock (config_par.par_qty) หักล็อต EXP ใกล้สุดก่อน (FEFO) — ไม่หักถ้าตรวจนับ/แก้ยอดหลังรับล็อตล่าสุด · cron ใช้สมมติฐานเดียวกัน (`assumeAtTarget`)
  - สลับ Virtual Shelf / โหมดตาราง (localStorage `rxfill_stock_view`) ตารางแก้ Lot/EXP/คงเหลือ (เก็บ lot_no_before/expiry_before, event MANUAL_ADJUST) กรองหมดอายุ/≤180 วัน เรียงตาม EXP
  - ล็อตแสดง รับเมื่อ + เลข INVS/รอบบิล · Excel แสดงเฉพาะยอดที่ควรเหลือ
- ว.3/1: ครุฑโหลดจาก `garuda.png` ที่ราก repo (fallback data URI เดิมซึ่งไฟล์เสีย) · CSS print บีบให้จบ 1 หน้า
- internal ใบเบิกของฉัน: กล่อง "พิมพ์ใบเบิก" ท้ายตาราง · วันที่ในใบล็อกสำหรับผู้เบิก แอดมินแก้ได้จนส่ง INVS · บันทึก printed_at
- เบิกยาด่วน (internal.html `UrgentReqView`, collection `internal_urgent`): เลือกรอบที่ยังไม่ยืนยันจ่าย → รายการแบบตารางหน่วยงาน → พิมพ์ "ขอเบิกยา/เวชภัณฑ์ล่วงหน้า" · DeptReqView ของรอบนั้นรวมยอด (`urgentQty`, หมายเหตุ "รวมเบิกด่วน") แล้วปิดใบด่วนเป็น Merged

- ใบเบิกพร้อมยอดคงเหลือคลัง (Bridge 2.10.1): ตอนส่ง INVS เก็บใน snapshot `stock_before/stock_after/stock_lots/alloc[{lot_no,expiry,qty}]` จาก `inv_md_c` คลังจ่าย (lot เรียง RECORD_NUMBER เหมือน lot ตั้งต้น) · app.html `buildInvsStockSheetHtml` ปุ่ม "พิมพ์ใบเบิกพร้อมยอดคงเหลือ" ในกล่อง INVS ของใบ รพ.สต. และคิวใบภายใน (ถามพิมพ์ทันทีหลังส่ง)

## ใบเบิกยาฉุกเฉิน รพ.สต. (ใบ ฉ) v6.9.0
- app.html `EmergencyReqView` (เมนู "เบิกยาฉุกเฉิน (ใบ ฉ)") collection `rpst_emergency` {hospitalId, items[{drugId,qty หน่วยย่อย,...}], reason, status Approved/Cancelled, merged_req_id}
- ตรวจผ่านระบบ (`checkEmergencyItems`): ไม่ผ่าน (แดง บันทึกไม่ได้) = ไม่มีเหตุผล / ยาไม่อยู่ใน config_par ของ รพ.สต. / ยกเลิกใช้ · เกิน Target/Maximum = ข้อสังเกตสีเหลือง ยังผ่าน (`over_target`, `warnings` แสดงในใบพิมพ์) · วัคซีนเบิกได้แต่ไม่รวมเข้าใบเบิกหลัก (ห้องยาจัดการเอง)
- ใบพิมพ์ `buildEmergencyFormHtml` + หมายเหตุขั้นตอน (ส่งกระดาษ/PDF ทาง LINE ไม่ต้องเบิกซ้ำ ระบบรวมยอดเอง)
- CreateReqView โหลดใบ ฉ ที่ยังไม่รวม (หรือรวมเข้าใบนี้) → `item.emergencyQty` แสดง "จ่ายใหม่ + ฉุกเฉิน(แดง)" แก้ไม่ได้ · หมายเหตุท้ายตาราง · บันทึกแล้วตั้ง merged_req_id
- `getRequisitionItemValue` รวม emergencyQty (คิดเงิน) · Bridge 2.10.2 ส่ง INVS qty = dispenseQty + emergencyQty · sync_virtual_stock 1.2 ไม่บวก emergencyQty เข้า Lot ซ้ำ · dispenseQty (จ่ายจริง) ไม่รวมฉุกเฉิน

## Phase คลังย่อย รพ.สต. → INVS (เริ่ม)
- ขั้นที่ 1: `cli/invs_diff.php` + `tools/INVS_DIFF.bat` (อ่านอย่างเดียว · SET SESSION TRANSACTION READ ONLY) snap ก่อน/หลังทำรายการด้วยมือใน INVS → รายงานตารางที่เปลี่ยน แถวใหม่ และค่าที่เปลี่ยนของยาที่ทดสอบ → `cache/invs_diff/report_before_after.txt`
- ยังไม่เขียนคลังย่อย INVS จนกว่าจะรู้รูปแบบจากรายงานและผู้ใช้อนุมัติขยายกฎ (ปัจจุบันเขียนได้เฉพาะ sm_po/sm_po_c)
- ผลทดสอบ 1 (23 ต.ค. 69 ยา 02110 คลัง 13): ตัดจ่ายคลังย่อยใน INVS = สร้าง `sm_po` STOCK_ID=คลังย่อย (13), DEPT_ID='PT01', R_S_STATUS='S', CONFIRM_FLAG='N' + `sm_po_c` แยกบรรทัดตาม lot (FEFO ตาม EXP) · `inv_md_c` ยังไม่เปลี่ยนจนกว่ายืนยัน · `rs_con` (RS_DATE/RS_CON) เปลี่ยน = ตัวนับเลขเอกสารของ INVS (Bridge ปัจจุบันไม่ได้ใช้) · inv_md.COUNT_ON_HAND null→10 (รอผู้ใช้ยืนยันที่มา)
- ผลทดสอบ 2 (ยืนยันเอกสารเดิม): INVS "ย้าย" ล็อตจากคลัง 13 ไปคลังสมมติ PT01 — inv_md_c ลบแถว DEPT 13 แล้วสร้างแถว DEPT PT01 · inv_md 13 → 0, PT01 สร้างใหม่ · `card` บันทึกคู่ S (ออกจาก 13) / I (เข้า PT01) ต่อ lot พร้อม REMAIN_QTY · sm_po_c บรรทัดเดิม CANCEL_DISP 'Changed By' + บรรทัดใหม่จำนวนมาก (QTY_ORDER เพิ่มเท่าตัว)
  - ⚠ ผลผิดคาด: ตัดไป 5,600 แทน 5,590 (lot 26123035 ขอ 990 ถูกปัดเป็น 1,000 = เต็มแพ็ค PACK_RATIO 1000) → คลัง 13 เหลือ 0 แทน 10 · ต้องแก้ใน INVS
  - ช่วงเดียวกัน `dispensed` +1,873 แถว (นำเข้าจาก HIS: MED_CODE=รหัส HOSxP, DISP_QTY หน่วยย่อย, DISP_DEPT, hn/vn, PROCESS_FLAG N) และ `accr_disp` เปลี่ยน — อาจเป็นช่องทางนำเข้ายอดใช้รายหน่วยที่เหมาะกว่า (รอตรวจ)
  - ผู้ใช้ยืนยัน: ยอดเพี้ยนเกิดจากแท็บ "ป้อนข้อมูลคงเหลือเอง" (ถามให้รวมรายการ) ไม่ใช่ INVS จ่ายเศษไม่ได้ · ไม่ต้องกลับรายการทดสอบ (จะ reset คลังย่อยตามจริงอยู่แล้ว)
- **ขั้นที่ 2 (Bridge 2.11.0):** action `substock_preflight` / `substock_send` {hospital_id, targets[{drug_id,target_qty}], batch_id}
  - อ่าน inv_md_c คลังย่อย (DEPT_ID = master_hospitals.invs_dept_id) เรียง EXP → ตัด = INVS − ยอดจริง (ถ้า INVS น้อยกว่า = invs_short ไม่ตัด) · ยาที่ INVS มีแต่เว็บไม่ส่งมา = untracked (ไม่ตัด)
  - สร้าง sm_po R_S_STATUS='S' DEPT_ID=`invs.patient_dept_id` (ค่าเริ่มต้น PT01) STOCK_ID=คลังย่อย SEND_FLAG/CONFIRM_DATE ว่าง SUB_PO_UNO='' + sm_po_c รายล็อต (COST = qty×LOT_COST/QTY_ON_HAND, VALUE = qty×PACK_COST/PACK_RATIO, BUY_UNIT_COST = LOT_COST/QTY_ON_HAND — ตรงกับเอกสารที่ INVS สร้างเอง) CONFIRM_FLAG='N' · REF_NO marker กันซ้ำ · ยังอยู่ในกฎ sm_po/sm_po_c
  - เภสัชกรกดยืนยันในเมนู "จ่ายผู้ป่วย" ของ INVS → INVS ย้ายล็อตไป PT01 + ลงบัตรคลังเอง
- app.html แอดมิน เมนู "คลังย่อย รพ.สต. → INVS" (`SubstockSyncView`): ยอดจริง = `effectiveRemainingByDrug` (สมมติฐานเดียวกับคลังยาของฉัน) แก้ได้ → ตรวจกับ INVS → เลือก → สร้างเอกสาร · ประวัติ `invs_substock_posts` (rules แอดมิน)

## v6.10 ตรวจนับ / ยอดใช้จริง / ตัดคลังย่อยตามยอดใช้
- ยอดใช้จริงผู้ป่วย = `getRb301UsageQty(item)` (importedUsageQty จาก รบ.301 ก่อนปรับแก้ ถ้าไม่มีใช้ usage) เก็บแยกจาก dispenseQty (ยอดเบิก/จ่าย)
- Bridge 2.11.1: targets รับ `cut_qty` (ตัดตามยอดใช้ ตัดได้ไม่เกินที่ INVS มี + เตือน) แทน `target_qty`
- SubstockSyncView 2 โหมด: **ตัดตามยอดใช้ (รบ.301)** เลือกใบเบิก → batch_id `USE-{reqId}` (1 ใบ = 1 เอกสาร กันซ้ำ) · **ปรับให้เท่ายอดจริง** (หลังตรวจนับ) · ประวัติเก็บ mode/req_id/req_round
- MyStockView แท็บ "ตรวจนับ": พิมพ์ใบตรวจนับ `buildStockCountFormHtml` (shared.js, A4 แนวนอน: รหัส(old_code) ยอดระบบ Lot/EXP เร็วสุด ★≤180 วัน จำนวน Lot ช่องนับได้/ส่วนต่าง/หมายเหตุ มูลค่า + ตัวอักษร ผู้ตรวจนับ/ผู้ตรวจสอบ/ผู้บันทึก) → คีย์ผล → ปรับล็อต FEFO (ขาด=หักล็อตหมดอายุก่อน, เกิน=เพิ่มล็อตใหม่สุด, ไม่มีล็อต=no_lot) event MANUAL_ADJUST source STOCK_COUNT → `vmi_stock_counts` (rules: รพ.สต.สร้างของตัวเอง) · พิมพ์ผลนับย้อนหลังได้
- รายละเอียดยา: "ประวัติการใช้จริง" 12 รอบล่าสุด (ยอดใช้ รบ.301 vs ยอดเบิก + ฉุกเฉิน)
- ใบคืนยา: หัว หน่วยบริการ/เรื่อง/เรียน หัวหน้ากลุ่มงานเภสัชกรรมฯ · intro จำนวน+มูลค่า · รหัส old_code (`withOldCodes`) · มูลค่าตัวอักษร `bahtText` · "จึงเรียนมาเพื่อโปรดพิจารณา"

## v6.11 ลดภาระ รพ.สต. / ติดตามการนับ
- ส่งใบเบิก (Pending) = `applyUsageCutToVirtualStock` ตัดยอดใช้ รบ.301 ออกจาก vmi_virtual_lots ทันที (FEFO, event MANUAL_ADJUST source RB301_USAGE + source_requisition_id ใช้กันตัดซ้ำ/ตัดเฉพาะส่วนต่างเมื่อแก้ใบ, ไม่ประทับ manual_adjusted_at) → dialog ชวน "ไปหน้าตรวจนับ" (localStorage `rxfill_stock_tab`)
- แอดมินส่ง INVS: checkbox `postUsageInvs` (ค่าเริ่มต้นเปิด) → `postUsageToSubstock` สร้างเอกสารจ่ายผู้ป่วยตามยอดใช้ อัตโนมัติ (batch `USE-{reqId}` บันทึก invs_substock_posts auto:true)
- LINE: cron วันที่ 1–7 ส่งเตือนตรวจนับครั้งเดียว/เดือน (`line_meta/state.count_reminder_month`) ถึง จนท. รพ.สต. ที่ยังไม่มี vmi_stock_counts เดือนนี้ · ข้อความจัดยาเสร็จชวนตรวจนับ
- แอดมิน: "สถานะตรวจนับ รพ.สต." (`StockCountStatusView` ส่วนต่างสูง ≥1,000 บาท หรือ ≥20% รายการ) · "จับคู่ยา NCDs" (`NcdsMappingView` icode ที่ยังไม่ match ทุก รพ.สต. → master_drugs.hosxp_code + คำแนะนำชื่อใกล้เคียง)

## Sync รายการยาจาก INVS (Bridge 2.10.0 action `invs_master`, อ่านอย่างเดียว)
- หน้าจัดการฐานข้อมูล ปุ่ม "Sync รายการยาจาก INVS" → `InvsMasterSyncModal` แสดงยาที่ราคา/บรรจุ/หน่วยเปลี่ยน + ยาใหม่ ให้ติ๊กเลือกก่อนบันทึก (เก็บค่าเดิมใน `*_previous`)

## ตำแหน่งยา / คำค้นหา (Bridge `invs_extras` → master_drugs.invs_location / invs_keywords)
- ตำแหน่งมาจาก `sawee_location.LOC_CODE` (DEPT_ID = default_stock_id) — ว่างหรือ `0` = ไม่มีตำแหน่ง (ล้างค่าเดิม)
- คำค้นหา: `inst_name.INST_NAME` + `REF_CODE`
- **เรียงรายการในใบเบิกทุกแบบ** (ห้องยา หน่วยงาน รพ.สต. ใบจัดยา): แบ่งตามหมวด → ตำแหน่งแบบตัวเลขทีละช่วง (7/1/2-1 ก่อน 12/3/2-1) → ชื่อ; ไม่มีตำแหน่งไว้ท้ายเรียงตามชื่อ — ใช้ `compareByLocation` ใน shared.js
- ใบพิมพ์ (ห้องยา/หน่วยงาน/รพ.สต.) แถวติดกันที่กลุ่มตำแหน่งเดียวกัน (`locationGroupKey`: อักษรนำ A01→A หรือเลขชั้นแรก 7/1/2-1→7) คั่นเส้นจุด เปลี่ยนกลุ่มเป็นเส้นทึบ

## v6.12
- ไอคอนบนเดสก์ท็อป (PWA): `manifest.webmanifest` + `sw.js` (ไม่แคชอะไร กัน shared.js ค้าง) + `icons/` (รถพยาบาล + "Rxfill") · shared.js `rxInstallApp` (ปุ่มเมนู "ติดตั้งไอคอนบนเดสก์ท็อป" app/internal) · `rxPwaRemindOnLogin(uid)` เตือน 1 ครั้งต่อการ login (uid + lastSignInTime) จนกว่าเครื่องนั้นติดตั้ง (`rxfill_pwa_installed`) · Safari/iPhone แสดงวิธีทำเอง
- ใบ ฉ: ค้นหายาจากทุกรายการใน config_par ของ รพ.สต. (ไม่บังคับ par_qty>0 — เดิมค้นไม่เจอเมื่อ par_qty ว่าง) ค้นด้วยรหัสเก่า/คำค้นได้ · Target = `emergencyTargetOf` (par_qty หรือ targetVMI จากใบเบิกล่าสุด) · ไม่มี Target = ข้อสังเกต
- เดือนของใบ รพ.สต. (ใบใหม่): เลือกรอบ → เดือนของ round_date · แอดมิน "อัปโหลดแทน" → เดือน/ปีที่เลือกในแดชบอร์ด (`ctx.targetUploadPeriod`) · อื่น ๆ → 20-31 = เดือนถัดไป (เดิมใช้วันนี้เสมอ ทำให้ใบไปตกเดือนถัดไป)
- เพิ่มยาในใบ (แอดมิน ViewReqView + รพ.สต. CreateReqView): `PackUnitQtyField` ปุ่มใหญ่ หน่วยเต็ม (Pack) / หน่วยย่อย · ค่าเริ่มต้น แตก Pack ได้ = หน่วยย่อย, ไม่ได้ = หน่วยเต็ม · แอดมินเพิ่มยาแล้วบันทึกยอดที่แก้ค้างบนหน้าจอไปพร้อมกัน (เดิมย้อนเป็นค่าใน Firestore)
- Bridge 2.11.2: snapshot `lots_after[{lot_no,expiry,qty_before,qty_issue,qty_after}]` ทุก lot ในคลังจ่าย → ใบ "พิมพ์ใบเบิกพร้อมยอดคงเหลือ" แสดงยอดเหลือทุก lot หลังหักใบนี้ (lot ที่ตัดสีแดง; ใบที่ส่งก่อน 2.11.2 แสดงเฉพาะ lot ที่ตัด)
- หน้าตรวจก่อนส่ง INVS (ใบ รพ.สต. + คิวใบภายใน) แสดง "คงคลังรวมทุก lot" (stock_before) และ "เหลือหลังเบิก" (stock_after) ของคลังใหญ่
- tests/v612.js · v69_emergency.js ล็อกวันที่ 25 ต.ค. (เดิมผลขึ้นกับวันที่รัน: รพ.สต. สร้างใบได้เฉพาะวันที่ 20-31)
- ราคาตาม INVS (ข้อ 7 แบบ ข): `handleApprove(opts)` ใบที่ส่ง INVS แล้ว → `items[].price` = cost ต่อหน่วยย่อยจาก Bridge (ผลส่ง `data.items` หรือ `invs_items_snapshot`/`invs_request_lot_snapshot`) × packSize ของ VMI · เก็บ `price_before_invs`, `price_source:'INVS'` · ไม่แก้ราคาใน master_drugs (ใช้ปุ่ม Sync รายการยาจาก INVS เหมือนเดิม)

## v6.13 ห้องยา: สูตร ASU 180 วัน (PharmacyReqView, เช็กบ็อกซ์ "สูตร ASU 180 วัน" ค่าเริ่มต้นเปิด จำใน localStorage `rxfill_ph_asu`)
- Bridge 2.12.0 (อ่านอย่างเดียว): `hosxp_usage_daily` {date_from,date_to} → series {icode:{YYYY-MM-DD:qty สุทธิ OPD+IPD}} (config `hosxp.daily_sql` ไม่บังคับ) · `invs_lots` {drug_ids[], stock_id?} → lot คงเหลือคลังจ่าย (ค่าเริ่มต้น invs.default_stock_id) เรียง EXP → RECORD_NUMBER
- ปุ่ม "ยอดใช้ 180 วัน + lot INVS" (yesterday−179 … yesterday) · shared.js `calcAsuStats` / `calcPharmacyPlanV2` / `allocatePharmLots`
  - d̄ = max(เฉลี่ย 180 วัน, เฉลี่ย 60 วันล่าสุด) วันปฏิทิน × ตัวคูณ HOSxP→INVS · S = d̄ × (14 + 3 + SS) · SS ตาม `master_drugs.ven` V7/E3/N1 (แอดมินเลือกในตารางห้องยา ค่าเริ่มต้น N)
  - IP = คงเหลือ (เครดิตเดิม − ยอดใช้รอบนี้ หรือที่แก้เอง) + ค้างรับ · Q = S − IP → ปัดเต็มแพ็ก → ปัดเลขสวย (<10:1, ≤50:5, ≤200:10, ≤1000:50, >1000:100 ตามจำนวนแพ็ก) → ไม่เกิน Maximum
  - เคลียร์ lot: จัดสรร FEFO ถ้า lot สุดท้ายเหลือ ≤ max(20% ของ Q, 1 แพ็ก, 7 วันของ d̄) เบิกทั้ง lot (ไม่ปัดเลขสวย) · คลังใหญ่ไม่พอ = ลดเหลือที่มี + เตือน
  - ยาใช้น้อย (ยอด 17 วัน < 1 แพ็ก หรือ < 200 บาท): ข้ามจนกว่า IP < ยอด 17 วัน แล้วเบิกให้พอ ≥ 1 แพ็ก (สูงสุด 60 วัน, มูลค่า ≤ 2,000 บาท)
  - ไม่ใช่ยาใช้น้อย แต่ IP พอถึงรอบหน้าและยอดที่ขาด < minOrderValue = รวบไปรอบหน้า
- ตาราง: คอลัมน์ "Lot ที่หยิบ · เหลือหลังหยิบ" + หมายเหตุ เคลียร์ lot / ปัดจาก / ใช้น้อยสำรอง · ใบพิมพ์ห้องยา (`buildInternalReqFormHtml` `lotPickHtml`) แสดง "หยิบ Lot X (EXP) n → เหลือ m" ใต้ชื่อยา · Excel มีคอลัมน์ lot
- บันทึกในใบ: `formula:'asu180'`, `asu_from/asu_to`, items `asu{d180,d60,dbar,sigma,adi,cv2,activeDays}`, `ven`, `ssDays`, `asuTarget`, `asuNeed`, `slowMover`, `clearLot`, `roundUpQty`, `lotPlan[{lot_no,expiry,qty,lot_qty,remain}]`
- ส่ง INVS ยังเป็น 1 บรรทัด/ยาเหมือนเดิม (lot plan เป็นแผนหยิบ — ยืนยันตัด lot ใน INVS)
- ขั้นต่อไป (ยังไม่ทำ): Dashboard วันยาขาด/fill rate

## v6.14 VEN sync · คลังห้องยาแยก lot · Traceability
- VEN: Bridge `invs_extras` อ่าน `sawee_drug_class` (WORKING_CODE + VEN = V/E/N, มีเฉพาะยา) → หน้าต่าง "คำค้นหา/ตำแหน่ง INVS" แสดงคอลัมน์ VEN → บันทึก `master_drugs.ven` (ยาที่ไม่อยู่ในตารางคงค่าเดิม)
- ชื่อการค้า: Bridge `tradeJoinSql` = `drug_vn.TRADE_NAME` ผ่าน `inv_md_c.TRADE_CODE` → `invs_lots`, `lotsOnHand`, snapshot `lots_after[].trade_name`
- คลังห้องยาแยก lot (internal.html เมนู "คลังห้องยา (lot)" `PharmacyLotsView`): collection `pharmacy_lots` {dept_id, drug_id, lot_no, expiry YYYYMMDD, qty, trade_name, source INITIAL|RECEIPT, received_ymd, active} + `pharmacy_lot_meta/{dept}__{drug}` {initial_ymd, initialized} · บันทึก initial = ปิด lot เดิม (active:false) + lot ใหม่ + internal_stock.balance = ยอดนับ · ปุ่มเติม lot จากคลังใหญ่ INVS เป็นตัวช่วยกรอก
  - shared.js `pharmActiveLots` / `pharmLotsRemaining` / `pharmUsageSince`: คงเหลือ = lot (initial + RECEIPT ที่รับหลังวันนับ) − ยอดใช้ HOSxP หลังวันนับ (FEFO ตาม EXP)
  - PharmacyReqView: ยาที่บันทึก initial แล้ว ใช้คงเหลือจาก lot (ต้องกด "ยอดใช้ 180 วัน" ดึงย้อนครอบคลุมวันหลังนับ สูงสุด 400 วัน) · ยังไม่บันทึก = วิธีเดิม (เครดิต − ยอดใช้)
  - app.html `addPharmacyReceiptLots` (ใน completeInternalRequisition ห้องยา): lot ที่รับ = snapshot ตอนส่ง INVS (lots_after qty_issue / alloc) เฉพาะยาที่บันทึก initial · doc id `{dept}__{drug}__R__{reqId}__{i}` · ส่วนที่ไม่รู้ lot = "ไม่ทราบ lot"
  - rules v6.14: pharmacy_lots / pharmacy_lot_meta อ่าน = แอดมิน/หน่วยตัวเอง · เขียน = แอดมิน/ห้องยาของตัวเอง · ลบ = แอดมิน
- Traceability (ฐาน `sawee_trace` บนเครื่อง Bridge ใน LAN, schema `tools/sawee_trace_schema.sql`, config `trace.{enabled,database,host,user,password,port,log_file}` ไม่ระบุใช้ของ mysql.* · ฐานต้องไม่ใช่ฐาน INVS)
  - CLI `cli/trace_dispense.php` (ใน SYNC_BACKGROUND.bat ทำงานเมื่อ `trace.enabled=true`): อ่าน Firestore (meta/lots/master_drugs) + HOSxP `opitemrece` (hn, vn, an, rxdate, icode, qty) → `trace_dispense` (kind D จ่าย / R คืน → lot ล่าสุดของ HN นั้น / X ไม่มี lot) · `trace_lot` remain · `trace_drug_state` (initial เปลี่ยน = รีเซ็ต lot ของยา) · lot รับเข้าใช้ได้ตั้งแต่วันรับ · `--fixture` / `--until` สำหรับทดสอบ
  - Bridge `trace_query` {lot_no | hn, drug_id?, date_from?, date_to?} (admin/pharmacy, อ่านอย่างเดียว, 3,000 แถว) → internal.html เมนู "ย้อนรอย lot (Trace)" (`TraceView`, CSV) — ข้อมูลผู้ป่วยไม่เก็บใน Firestore
- tests/v614.js

## v6.15
- มูลค่าที่บันทึก = ราคา INVS ทั้ง 3 ระบบ: รพ.สต. (`handleApprove`) และใบภายใน หน่วยงาน/ห้องยา (`applyInvsPricesToItems` ใน doSendAndApprove / ปิดใบที่ส่ง INVS แล้ว) → price = cost ต่อหน่วยย่อย × บรรจุ VMI, `price_source:'INVS'`, `price_before_invs` · ก่อนส่ง INVS ยังแสดงราคาประมาณจาก master
- ใบพิมพ์พร้อมยอดคงเหลือ (คิวใบภายใน): ใช้ผลที่ Bridge ตอบกลับ (`data.items`, `data.sub_po_no`) ถ้าอ่านกลับจาก Firestore ไม่ได้ฟิลด์ INVS — เดิมใบว่าง "รวม 0 รายการ / เลขที่ INVS -" · แสดงคำเตือนถ้า Bridge บันทึกกลับ Firestore ไม่สำเร็จ
- คงคลัง/เหลือหลังเบิกแสดงหน่วยใหญ่ `formatQty` เช่น 9(50) ในใบพิมพ์พร้อมยอดคงเหลือ + หน้าตรวจก่อนส่ง INVS (รพ.สต. และคิวใบภายใน; บรรจุ = vmi_pack_size หรือ pack_ratio)
- ใบพิมพ์ห้องยา: ช่อง "คงเหลือ" = คลังใหญ่รวมทุก lot ที่เหลือหลังหยิบ (หน่วยใหญ่, `lotStockAfter`) + lot ที่ต้องหยิบ "43831 [7], 48NVSFSD [3(150)]" (ย้ายจากใต้ชื่อยา) · ไม่มีข้อมูล lot = เว้นว่างให้เขียน
- ใบเบิกด่วน: แอดมินเปิดใบหน่วยงานในคิว → แถบแดงแสดงใบด่วน Active ของหน่วยงานที่ยังไม่รวม · รอบเดียวกัน (round_id ตรง) รวมอัตโนมัติตอนกด "ตรวจ INVS แล้วอนุมัติ" · รอบอื่น/คีย์ย้อนหลังกด "รวมเข้าใบนี้" เอง (`mergeUrgents` → urgentQty, หมายเหตุ "รวมเบิกด่วน", ใบด่วน Merged + urgent_ids) — เดิมรวมเฉพาะตอนหน่วยงานสร้างใบ
- tests/v615.js

## v6.16
- Slip จัดยา (กระดาษต่อเนื่อง เครื่องพิมพ์ความร้อน เช่น Xprinter XP-420B): app.html `buildPickSlipHtml` (เรียงตามตำแหน่ง · เบิก/Lot/EXP/จำนวนหน่วยใหญ่ · เหลือคลัง · ช่องติ๊ก · ผู้จัด/ผู้ตรวจ) · `@page size: Wmm <สูงตามเนื้อหา>` วัดด้วยสคริปต์หลังฟอนต์โหลด
  - `InvsSheetPrintButton` เลือกกระดาษ A4 / Slip 80 / 58 / 100 มม. (localStorage `rxfill_slip_paper`, ค่าเริ่มต้น A4) ใช้แทนปุ่มพิมพ์ใบเบิกพร้อมยอดคงเหลือ (ใบ รพ.สต. + คิวใบภายใน) · หลังส่ง INVS ใบภายในพิมพ์ตามกระดาษที่เลือกไว้ (`printInvsSheet`)
  - ใบภายในที่อนุมัติโดยไม่มีเลข INVS: ปุ่ม slip (เฉพาะขนาด slip, `slipOnly`) ข้าง "พิมพ์ใบจัดยา" — slip ใช้รายการในใบ (dispenseQty) เว้นช่อง Lot/EXP ให้เขียน
- จ่ายล่วงหน้า "รับแล้ว" (เช่น น้ำเกลือ): collection `internal_predispense` {deptId, given_date, items[{drugId,qty หน่วยย่อย,...}], status Active|Merged|Cancelled} · rules: อ่าน = แอดมิน/หน่วยงานตัวเอง เขียน = แอดมินเท่านั้น
  - แอดมิน: คิวใบเบิกภายใน แท็บ "จ่ายล่วงหน้า (รับแล้ว)" (`PredispenseAdminView`) บันทึก/ยกเลิก (ยกเลิกได้เฉพาะที่ยังไม่อยู่ในใบใด) สถานะ รอรวม / อยู่ในใบ X / รวมแล้ว
  - รวมเข้าใบเบิกหน่วยงานรอบเร็วที่สุดที่เห็น: DeptReqView (ตอนสร้าง/แก้ใบ) หรือแอดมินตรวจ INVS (`mergePredisps` อัตโนมัติ + ปุ่มรวมตอนนี้) · ใบเก็บ `predisp_ids`, item `predispQty` · อนุมัติแล้วรายการเป็น Merged
  - ยอดรับแล้ว = `urgentQty` (ใบเบิกด่วน) + `predispQty` (shared.js `receivedQtyOf` / `regularQtyOf` / `qtyWithReceivedText`) · requestQty/dispenseQty = รวมทั้งหมด (ส่ง INVS/คิดเงิน) · DeptReqView ช่องจำนวน = ยอดเบิกปกติ ส่วนรับแล้วล็อก (ลบแถวไม่ได้) · แสดง "3+2(รับแล้ว)" ในตารางหน่วยงาน, แผงแอดมิน, ใบพิมพ์หน่วยงาน (ช่องจำนวนเบิก)
- tests/v616.js · ตัวอย่าง slip `docs/blueprint/screens/S01-pick-slip-80mm.png`

## v6.17 Slip จัดยา 80 มม. ฟอร์มเดียว (แทน v6.16 ตัวเลือกกระดาษ)
- ยกเลิก "ใบเบิกพร้อมยอดคงเหลือ A4" (`buildInvsStockSheetHtml`), ตัวเลือกกระดาษ (`SLIP_PAPERS`) และ "พิมพ์ใบจัดยา (เรียงตามตำแหน่ง)" (`printPickingList`) → เหลือ `PickSlipButton` "พิมพ์ slip จัดยา (80 มม.)" ปุ่มเดียว (ใบ รพ.สต. กล่อง INVS + คิวใบภายใน ทุกสถานะ)
- slip: ตำแหน่ง · ชื่อยา · รหัส (old_code) · เบิก หน่วยใหญ่ (×บรรจุ หน่วยย่อย) · รับแล้ว → หยิบ (predisp/urgent/emergency) · ทุก Lot ที่ตัด + EXP + จำนวนต่อ lot · เหลือคงคลัง หน่วยใหญ่(เศษ)
- ข้อมูล slip เก็บแยก `pick_slips/{rpst|internal}__{reqId}` (`buildPickSlipData`/`savePickSlip`) ตอนส่ง INVS จากผลที่ Bridge ตอบกลับ (`data.items`) → หลังส่งถาม "พิมพ์ slip จัดยา?" (`saveAndPromptPickSlip`, ใบ รพ.สต. ด้วย) · พิมพ์ย้อนหลัง `loadPickSlip`: pick_slips → snapshot INVS ในใบ (บันทึกเก็บด้วย) → ยังไม่ส่ง INVS = รายการในใบ เว้น Lot/คงคลังให้เขียน
- เหตุ: ใบที่อ่านฟิลด์ INVS กลับจาก Firestore/แคชไม่ได้ slip ขึ้น "ไม่มีข้อมูล INVS" ทั้งที่เพิ่งส่ง
- rules v6.17: `pick_slips` แอดมินเท่านั้น · tests v616 (ข้อ 6 พิมพ์ย้อนหลัง) / v615 / v612 · ตัวอย่าง `docs/blueprint/screens/S02-pick-slip-80mm-v617.png`

## v6.18 วางแผนจัดยาก่อนส่ง INVS · กระดานจัดสรร · วันที่เบิกใบภายใน (Bridge 2.14.0)
- Flow: ใบรอจัด → (กระดานจัดสรร) → "วางแผน + พิมพ์ slip จัดยา" (ใบ = กำลังจัด, จองยอด) → คนจัดหยิบ/เขียนแก้ → แอดมินแก้ยอดจริงในเว็บ → ส่ง INVS ครั้งเดียว → ยืนยันใน INVS · **ไม่มีการเขียน INVS ก่อนขั้นส่ง** (วางแผน/กระดาน อ่านอย่างเดียว)
- Bridge 2.14.0 `pendingInvsByDrug`: ยอดค้าง = sm_po_c ของ sm_po คลังเดียวกัน (STOCK_ID) ที่หัว+บรรทัด CONFIRM_FLAG<>'Y', CANCEL_DISP ว่าง, QTY_ORDER>0, SYSDATE ไม่เกิน `invs.pending_lookback_days` (120) · ผู้ใช้ไม่ทดสอบลบเอกสารใน INVS (INVS ให้แก้จำนวนเป็น 0 = ไม่นับอยู่แล้ว)
  - preflight: `pending_qty`, `pending_docs`, `available` · stock_after/alloc/lots_after คิดหลังหักยอดค้าง (`consumeLots`, ลำดับ RECORD_NUMBER) · เตือนเมื่อค้างทำให้ไม่พอ
  - action `stock_projection` {drug_ids} (admin, อ่านอย่างเดียว) → {on_hand, pending_qty, pending_docs, available, pack_ratio, lots หลังหักยอดค้าง}
- `pick_slips.state`: PLANNED (พิมพ์ slip แล้ว ยังไม่ส่ง = ยอดจอง) → SENT (`markPickSlipSent` ตอนส่ง INVS ทั้ง รพ.สต./ภายใน, เก็บ invs_items) / CANCELLED · `loadPickReservations` ตรวจใบจริง: ส่งแล้ว/ปิด/ยกเลิก = ปิดแผนเอง, ค้าง >30 วันไม่นับ
  - `planPickSlip`: ดึง INVS ใหม่ทุกครั้ง → ใช้ได้ = available − ยอดจองใบอื่น → หักส่วนรับแล้ว (predisp/urgent/ใบ ฉ) ออกจาก lot ก่อน → จัดส่วนที่ต้องหยิบ FEFO → เหลือ = ใช้ได้ − ทั้งใบ (ติดลบ = "ขาด") · รวม invs_extra_items ของ รพ.สต.
  - `PickSlipButton`: ยังไม่ส่ง = "วางแผน + พิมพ์ slip จัดยา" (คิวใบภายใน + หน้าใบ รพ.สต. แอดมิน) · ส่งแล้ว = พิมพ์ slip เดิม · หลังส่งไม่ถามพิมพ์ (slip ใบเดียว) · `PickPlanBadge` "กำลังจัด"
- slip กระชับ: บรรทัด 1 ตำแหน่ง+ชื่อ+เหลือ (มุมขวา) · บรรทัด 2 รหัสตัวเล็ก+เบิก (×บรรจุ)+รับแล้ว→หยิบ · lot ละบรรทัด · เส้นคั่นบาง
- แอดมิน เมนู "กระดานจัดสรรยา" (`AllocationBoardView`): ใบ Pending/ApprovalFailed ที่ยังไม่ส่ง INVS ทั้ง รพ.สต.+หน่วยงาน+ห้องยา → แสดงเฉพาะยาที่ เหลือหลังจ่ายทุกใบ < N บรรจุ (localStorage `rxfill_alloc_threshold`, 0 = ไม่พอจ่าย) · จำนวนแห่งที่รอเบิก · ยอดแนะนำตามสัดส่วน (ปัดลงเต็มบรรจุ, แนะนำเท่านั้น) · ปุ่มเปิดใบ (ภายในผ่าน sessionStorage `rxfill_open_internal_req`)
- ใบภายในส่ง `request_date` = round_date || form_date (ช่อง "วันที่เบิก (INVS)" ในหน้าตรวจ แก้ได้) — เดิมไม่ส่ง INVS ใช้วันจริง · Bridge รับย้อนหลังไม่เกิน 120 วัน
- tests/v618.js · ตัวอย่าง `docs/blueprint/screens/S03-pick-slip-plan-v618.png`

## v6.19 ห้องยา (PharmacyReqView) — คงคลังรวมทุก lot
- คอลัมน์ "เหลือหลังหยิบ (รวมทุก lot) · Lot ที่หยิบ": บรรทัดแรก "เหลือรวม X (แพ็ค) · n lot / คลัง Y" (n = lot ที่ยังเหลือหลังหยิบ FEFO, นับได้เมื่อดึง lot INVS แล้ว) · บรรทัดถัดไป lot ที่หยิบ "LOT EXP [จำนวน]"
- `lotTotal` = รวมทุก lot ของคลังใหญ่ (invs_lots) หรือจากที่บันทึกในใบ (lotStockAfter + dispenseQty) · **เบิกจริงห้ามเกิน lotTotal**: `NumCell` prop `max`/`onOverMax` ตัดเป็นค่าสูงสุด + แจ้งเตือน · ยอดแนะนำที่เกินก็ถูกจำกัด (`dispenseCapped` "จำกัดตามคงคลัง") · ไม่มีข้อมูล lot = ไม่จำกัด
- lotStockAfter = lotTotal − เบิกจริง (คิดใหม่ทุกครั้งที่แก้) · tests/v613.js

## v6.20 ห้องยา — lot INVS ล่าสุดตอนแก้ใบ · ใบพิมพ์ห้องยาจัดสัดส่วนใหม่
- PharmacyReqView: เปิดแก้ใบเดิม → ดึง `invs_lots` ล่าสุดอัตโนมัติ 1 ครั้ง (`fetchLatestLots`) + ปุ่ม "คงคลัง lot INVS ล่าสุด (hh:mm)" (ไม่ดึงยอดใช้ใหม่) · lot INVS ใช้ทั้งสูตร ASU และสูตรเดิม (เดิมเฉพาะ ASU) → lotTotal/เพดานเบิกจริงเป็นปัจจุบัน (เช่น รับของเข้าคลังหลังบันทึกใบ)
- ยาที่เบิก 0 (ไม่มียอดใช้) แสดง "คลัง X (แพ็ค) · n lot"
- ใบพิมพ์ห้องยา (`buildInternalReqFormHtml`): 13 คอลัมน์ `table-layout:fixed` (class `items ph`) ที่ 3.5 · ชื่อ (ที่เหลือ) · หน่วย 5.5 · บรรจุ 4.5 · ยอดใช้ 5.5 · ยอดเหลือ 5.5 · Target 5.5 · จำนวนจ่าย 6 · ราคา/หน่วย 6.5 · มูลค่า 7.5 · **คงเหลือคลัง** 6 · **Lot ที่จ่าย [จำนวน]** 14.5 (Roboto Condensed) · รหัส 5.5 (%)
  - ยอดใช้ปัดขึ้นเป็นจำนวนเต็ม · ยอดเหลือปัดเป็นจำนวนเต็ม · ราคา/หน่วย 2 ตำแหน่ง · คงเหลือคลัง = lotStockAfter (หน่วยใหญ่) แยกจาก lot · tests/v620.js (v613/v64 ปรับตาม)

- ตัวอย่าง `docs/blueprint/screens/S05-pharmacy-form-v620.png`

## v6.21 (Bridge 2.15.0)
- **ใบเบิกด่วนในใบพิมพ์หน่วยงาน:** `qtyWithReceivedText` แยกที่มา `3+2(ด่วน)` (urgentQty) / `3+2(รับแล้ว)` (predispQty) / ทั้งคู่ `3+2(ด่วน)+1(รับแล้ว)` · หมายเหตุท้ายใบ "รวมรายการรับแล้ว: รวมใบเบิกด่วน n ใบ วันที่ …" (`receivedRefsFor` + `receivedRefsText`, opts.receivedRefs) · ใบพิมพ์หน่วยงาน (internal.html) อ่านใบล่าสุดจาก Firestore ก่อนพิมพ์
  - เหตุ: ใบ 3/2570 ซักฟอก รวมใบด่วนแล้วแต่รายการไม่มี urgentQty → พิมพ์เป็นยอดปกติ คนจัดหยิบซ้ำ · คิวใบภายใน (แอดมิน) แถบ `#iq-urgent-fix` "ระบุยอดด่วนตามใบด่วน (จำนวนเบิกเท่าเดิม)" สำหรับใบที่มีใบด่วน Merged (urgent_ids / merged_req_id) แต่ urgentQty ไม่ครบ — แก้ได้ทุกสถานะยกเว้นยกเลิก (ไม่เปลี่ยนจำนวน/มูลค่า)
- **ลำดับแผนจัดยา:** ยอดจองนับเฉพาะแผนที่อยู่ก่อนหน้า (`first_planned_at`, `pickPlanOrder`) — พิมพ์ซ้ำคงลำดับเดิม · `cancelPickPlan` ปุ่ม × บนป้าย "กำลังจัด" · กระดานจัดสรร `#pick-plan-queue` ลำดับแผนที่ค้าง + "ยกเลิกลำดับ" / "ล้างแผนทั้งหมด" · ส่ง INVS แล้วหลุดจากลำดับเอง (ยอดค้างใน INVS นับต่อจนยืนยัน)
- **สต็อกห้องยา (StockView):** "วันที่นับ" → `internal_stock.counted_ymd` · PharmacyReqView: ยอดนับรวมการจ่ายก่อนวันนับแล้ว → นับหลังสิ้นช่วงยอดใช้ = ไม่หักยอดใช้ · นับระหว่างช่วง = หักยอดใช้หลังวันนับ (รายวันจาก ASU ถ้ามี ไม่งั้นเฉลี่ยตามวัน) · ใบเก่าใช้ counted_at · แสดง "นับ … · ไม่หักยอดใช้"
- **Sync มูลค่าจริงจาก INVS** (`InvsValueSyncModal` ปุ่มในคิวใบเบิกภายใน + กระดานจัดสรร): ทุกใบที่มี invs_sub_po_no (รพ.สต. + ภายใน) → Bridge `invs_doc_values` {sub_po_nos} (อ่านอย่างเดียว: confirmed = หัว CONFIRM_FLAG='Y' หรือทุกบรรทัดใช้งาน 'Y' · ต่อยา SUM VALUE/QTY บรรทัด CANCEL_DISP ว่าง) → เฉพาะใบยืนยันแล้ว: items.price = มูลค่า INVS ÷ จำนวนในใบ × บรรจุ (`price_source:'INVS_CONFIRMED'`, `invs_value`, คง `price_before_invs`) · `estimate_total_value` = **ราคาประมาณการ** (มูลค่าที่ระบบคิดครั้งแรกจาก price_before_invs) · `invs_confirmed_total_value`, `invs_value_confirmed`, ใบภายในอัปเดต total_value/approved_total_value · กล่อง INVS แสดง "มูลค่าจริง INVS · ราคาประมาณการ"
- tests/v621.js

## v6.22 ใบหน่วยงานพิมพ์ = ล็อกยอด · ลายน้ำ · โหมดเบิกห้องยา
- **ใบหน่วยงาน (kind ≠ pharmacy) Pending/Draft ยังไม่ส่ง INVS:** พิมพ์ครั้งแรกถามยืนยัน "พิมพ์แล้วยอดจะถูกล็อก" (`FormPrintModal` ปุ่ม `#form-print-go` "ล็อกยอด + พิมพ์") → `is_printed: true`, `printed_locked_at`, `printed_locked_by_name` · แอดมินพิมพ์จาก app.html ก็ล็อก
  - `internalReqLockedForDept(req, isAdmin)` (shared.js): ผู้เบิกแก้/ยกเลิกไม่ได้ (ซ่อนปุ่ม, กล่อง `#req-print-locked`, RoundPickStep เปิดใบเดิมไม่ได้, DeptReqView submit บล็อก) · แอดมินแก้ได้จนส่ง INVS · ส่งกลับ (Rejected) = `is_printed:false` ปลดล็อก
  - rules v6.22: ผู้เบิกแก้ใบได้เฉพาะ `is_printed != true` · สาขาพิมพ์ตั้ง is_printed/printed_locked_* ได้ แต่ปลดเองไม่ได้
- ลายน้ำใบหน่วยงาน (`buildInternalReqFormHtml`, `.wm` fixed หมุน −35° ทุกหน้า): "พิมพ์เมื่อ d/m/yyyy hh:mm:ss" + ชื่อหน่วยงาน · เลขที่
- **ห้องยา โหมดเบิก** `master_drugs.pharm_req_mode` ('' ปกติ | 'all' | 'exclude') — มีผลเฉพาะ PharmacyReqView · ตั้งจาก select ใต้ชื่อยา (`saveReqMode`, rules: ห้องยาเขียน pharm_req_mode* ได้)
  - **เบิกทั้งหมด (all):** อยู่ในตารางเสมอ (แม้ไม่มียอดใช้) · เบิกจริง (ตามแนะนำ) = คงคลังใหญ่รวมทุก lot (`lotTotal`) · lotPlan = ทุก lot · มียา all = ดึง lot INVS อัตโนมัติ · ส่งใบโดยยังไม่มี lot = บล็อกและดึงให้
  - **ไม่เบิก/คลังพิเศษ (exclude):** blocked · ไม่อยู่ใน derived (ใบ/ยอด/zeroRows/ใบพิมพ์) · ตัวเลือก "แสดงคลังพิเศษ" (`#ph-show-excluded`) ไว้เปลี่ยนกลับ
- tests/v622.js

## v6.23 คิวจัดยา (แอดมินจัดเอง) · ส่ง INVS ใช้คงคลังจริง (Bridge 2.16.0)
- **ส่ง INVS (preflight/send) = คงคลังจริง inv_md_c อย่างเดียว** — Bridge 2.16.0 ถอดการหักเอกสารค้างยืนยันออกจาก buildPreflight (stock_after = stock_before − ใบนี้, alloc/lots_after จาก lot จริง) · หน้าตรวจไม่แสดง "ค้างยืนยัน" · ยอดค้างใช้เฉพาะ `stock_projection` (วางแผนคิว/กระดาน)
- **คิวจัดยา** `pick_slips.queue_pos` (เฉพาะ state PLANNED): ใบใหม่ต่อท้าย · พิมพ์ซ้ำคงคิว · กระดานจัดสรร `#pick-plan-queue` ปุ่มเลื่อนขึ้น/ลง (`movePlan` → `renumberPickQueue` 1..n) · ยกเลิกคิวแล้วเรียงเลขใหม่ · `cmpPickPlan` (queue_pos แล้วเวลาพิมพ์) · `loadPickQueue`
  - planPickSlip หักเฉพาะแผนที่อยู่ก่อนหน้าในคิว · เก็บ `queue_no`, `queue_after_id`, `queue_after_title` · slip แสดงกรอบ "คิวที่ N · ต่อจาก X" (หรือ "คิวแรก") · ป้ายกำลังจัดแสดง "คิวที่ N" · ใบที่ลำดับก่อนหน้าเปลี่ยนหลังพิมพ์ = เตือน "ควรพิมพ์ slip ใหม่"
- **สูตรยอด:** คลัง INVS (on_hand) = inv_md_c ตอนกด (อ่านใหม่ทุกครั้ง) · ค้างยืนยัน = sm_po_c ที่ส่งแล้วยังไม่ยืนยัน (หายเมื่อยืนยัน/แก้ 0/ยกเลิก/เกิน 120 วัน) · ใช้ได้ของคิว N = on_hand − ค้างยืนยัน − แผนคิว 1..N−1 · เหลือ = ใช้ได้ − ใบนี้ · แผนหลุดจากคิวเมื่อส่ง INVS (กลายเป็นค้างยืนยัน)/ยกเลิก/ใบปิด/เกิน 30 วัน
- tests/v623.js

## v6.24 ห้องยา: กลับโหมดเบิกจากคลังพิเศษได้
- ยาโหมด `exclude` / `all` ถูกดึงเข้ารายการเสมอ (แม้ไม่มียอดใช้) → checkbox "แสดงคลังพิเศษ (ไม่เบิก)" ขึ้นเสมอ และเลือกเป็น "เบิกปกติ" ได้
- ตั้งโหมดแล้วยาคงอยู่ในตารางทันทีในรอบนั้น (patchRow ใน saveReqMode) · tests/v624.js

## v6.25 ใบพิมพ์ห้องยา: รีเฟรชคงคลัง / ไม่ใส่ Lot / ไม่เบิกแสดง "-"
- กล่อง `PrintLotsControls` (`#print-lots-box`) ใน FormPrintModal (ใบห้องยาในใบเบิกของฉัน) และหน้าพิมพ์ใบเบิกในตัวสร้างใบห้องยา:
  - "รีเฟรชคงคลัง lot INVS" (`fetchPrintLots` → invs_lots เฉพาะยาที่เบิก > 0) → `applyPrintLots` คิด Lot ที่จ่าย (FEFO) + คงเหลือคลังใหม่ **เฉพาะตอนพิมพ์** — รายการ/จำนวนเบิก/มูลค่าเดิม ไม่บันทึกทับใบ
  - "ไม่ใส่ Lot และคงเหลือคลัง" (`opts.noLots`) → ช่องคงเหลือคลัง/Lot ที่จ่าย ว่างให้เขียนเอง
- `buildInternalReqFormHtml` ห้องยา: ยาที่จำนวนจ่าย 0 แสดง "-" แทน 0 ในช่อง Target / จำนวนจ่าย / มูลค่า (รายการเพิ่มเองยังเว้นว่าง)
- tests/v625.js


## v6.26 หน้าตรวจก่อนส่ง INVS แบบใบเบิก · สวิตช์แจ้งเตือน LINE
- คิวใบภายใน (app.html InternalReviewPanel) ตารางหลัก `#iq-form-table` แบบใบเบิก: ค่าเริ่มต้น "เรียงแบบใบเบิก" (หมวด → ตำแหน่ง, แถวหัวหมวด, เส้นจุดกลุ่มตำแหน่ง) · ที่ · รายการ(+ตำแหน่ง) · หน่วย · บรรจุ · [ห้องยา: ใช้/คงเหลือ/แนะนำ] · จำนวนเบิก · จำนวนจ่าย (แก้ได้) · ราคา/หน่วย · มูลค่า · รหัส · หมายเหตุ
- modal ตรวจก่อนส่ง INVS `#iq-preflight-form`: หมวด → ตำแหน่ง (`compareByLocation`) · ที่ · รายการ(+ตำแหน่ง) · หน่วย · บรรจุ · จำนวนเบิก (`qtyWithReceivedText`) · ส่ง INVS · Lot/EXP · คงคลังรวมทุก lot · เหลือหลังเบิก · มูลค่า · รหัส (`drugCodeLabel`) · เส้นจุดกลุ่มตำแหน่งเดียวกัน · รวม n รายการ
- LINE Console `LineSettingsPanel` (`#line-settings`) → `line-notify` action `settings` (แอดมิน) เขียน `line_meta/settings` {staff_enabled, admin_enabled, work_hours_only, work_start, work_end}
  - `core.pushText` ตรวจทุกครั้ง (`settingsBlock`): ปิด จนท./แอดมิน หรือนอกเวลาทำการ (จ.–ศ. เวลาไทย, เฉพาะ จนท.) = ไม่ส่ง + log skipped · test ส่งได้เสมอ · dispensed คืน `blocked` · cron dryRun แสดงคำเตือน
- tests/v626.js

## v6.27 ของไม่พอ = ล็อก · กองMR · แอดมินเพิ่มยา · ดักหน่วย · หน่วยสะดวก · Sync ชื่อ/ประเภท (Bridge 2.17.0)
- **ของไม่พอ = ส่ง INVS ไม่ได้:** `invsShortItems(preflight)` (stock_before < qty) → `InvsShortBox` (`#invs-short-box`) ในหน้าตรวจ INVS ทั้งคิวใบภายในและใบ รพ.สต. · ปุ่มส่งล็อก · "แก้จ่ายเป็น X" (รพ.สต. หัก emergency+extra) · "ดึงจากกองMR" · "ตรวจ INVS ใหม่" · Bridge 2.17.0 คงคลังรวมไม่พอ = error (`invs.block_if_stock_short` ค่าเริ่มต้น true)
- **กองMR** (ของที่ INVS ตัดเป็นห้องยาแล้วแต่ยังวางในคลัง): ยาในระบบ = `isMrPoolDrug` (หมวด 32 + `master_drugs.mr_pool===true`, false = เอาออก) · `mr_pool/{drug}` {qty หน่วยย่อย, lots[{lot_no,expiry,qty}], counted_at, main_count, invs_on_hand_at_count} · `mr_pool_events` COUNT/PULL (rules v6.27 แอดมิน, events แก้/ลบไม่ได้)
  - เมนูแอดมิน "กองMR" (`MrPoolView`): ดึงคงคลัง INVS (invs_lots) · พิมพ์ใบนับ · คีย์นับคลังใหญ่ + กองMR/ห้องยาถือ + Lot/EXP · ของจริง > INVS = ส่วนเกินเข้ากอง · < INVS = ใบตัดเข้าห้องยาทันที (internal_requisitions kind pharmacy `mr_adjust:true` Pending, source mr_adjust → ส่งผ่านคิวใบภายในปกติ)
  - `MrPullModal`: คืนจากห้องยาเข้าคลังใหญ่ — ระบบบอก Lot/EXP (FEFO จาก mr_pool.lots) ให้คีย์ในเมนูคืนยา INVS เอง (Bridge ไม่เขียน) → "คีย์คืนใน INVS แล้ว" หักกองMR · ตอนตัดจ่ายปกติกองMR ไม่แสดง
- **แอดมินเพิ่มยา** ในหน้าตรวจใบหน่วยงาน/ห้องยา (`#iq-add-box`, PackUnitQtyField) → item `admin_added: true` ป้าย "แอดมินเพิ่ม" (จอ + ใบพิมพ์) ลบได้จนส่ง INVS
- **ดักสับสนหน่วย:** shared.js `qtyCheckHistory` (6 ใบล่าสุด) / `qtyCheckFlags` (ขอหน่วยย่อย < 1 แพ็ก · ต่างค่ากลาง ≥10 เท่า · เบิก 1 ในยาที่ปกติ ≥20) / `qtyOkRemember` (localStorage `rxfill_qty_ok`) → `QtyCheckModal` (`#qty-check-modal`) ตอนกดส่งใบ ทั้ง DeptReqView และ CreateReqView (รพ.สต. เฉพาะรายการ manualQtyOverride/isAdjusted) · PackQtyInput แสดง "= 2 ชิ้น (ไม่ถึง 1 แพ็ค ×100)"
- **หน่วยสะดวกห้องยา** `master_drugs.pharm_round_unit` (หน่วยย่อย, ตั้งใต้ชื่อยาใน PharmacyReqView `ConvUnitInput`, rules ห้องยาเขียนได้) → ยอดแนะนำปัดเป็นทวีคูณใกล้สุด (กึ่งกลางปัดขึ้น · ปัดลงแล้วไม่พอถึงรอบหน้า = ปัดขึ้น) · หมายเหตุ "ปัดจาก 15 → 12"
- **Sync จาก INVS** (`InvsMasterSyncModal`): + ชื่อยา (`drug_name_previous`) + ประเภท (`type_previous`, Bridge `type_code` จาก drug_gn คอลัมน์ `invs.type_column` หรือเดา DRUG_TYPE/TYPE_ID/...) + ชื่อประเภท → `config/drug_types` · ติ๊กเปิด/ปิดได้ · ชื่อหน่วยนับ master_unit ตาม sale_unit เสมอ
- tests/v627.js

## v6.28 ส่งออกข้อมูลวิจัย (แอดมิน · อ่านอย่างเดียว)
- เมนู "ส่งออกข้อมูลวิจัย" (`ResearchExportView`, app.html) → zip `rxfill_research_YYYYMMDD_HHmm.zip` (JSZip 3.10.1 จาก cdnjs โหลดตอนกด)
- `RESEARCH_COLS`: requisitions / rpst_emergency / stock_returns / vmi_stock_events (กรอง created_at) · vmi_stock_counts (count_date) · vmi_virtual_lots, config_par, master_drugs, master_hospitals (ทั้งหมด) · `deleted_docs.json` = cache_tombstones ของ collection ข้างบน (deleted_at ในช่วง) — ไม่ส่งออก users/LINE/pick_slips/หน่วยงานภายใน/ห้องยา/trace
- อ่าน Firestore ตรง (ไม่ผ่านแคช shared.js) · ขั้น 1 นับด้วย `count()` → ขั้น 2 ยืนยันแล้วอ่าน + แสดงความคืบหน้า · ช่วงค่าเริ่มต้น 2026-08-01 ถึงวันนี้
- ปกปิด (`researchAnonymize`): ฟิลด์ `*_uid`/`*Uid`/`*_by`/`by` + `*_by_name`/`*ByName`/actor_name/user_name/by_name/to_name → U001… (จับคู่ uid↔ชื่อจากทุกไฟล์ คนเดิมรหัสเดิม) · ลบ sign_names/sign_people/sign_roles, `line_*`, email/phone/tel/mobile · คง hospitalId/ชื่อ รพ.สต. · ข้อความอิสระไม่ปกปิด (ระบุใน manifest)
- manifest.json (เวลา, APP_VERSION, ช่วงวันที่, ตัวกรอง, จำนวนเอกสาร, ฟิลด์ที่แทน/ลบ, หมายเหตุ) · data_dictionary.json (`researchDictionary`: ฟิลด์รวม items[].x, ชนิด, จำนวนเอกสารที่มีฟิลด์, ตัวอย่าง) · Timestamp → ISO 8601
- tests/v628.js (fake-firebase เพิ่ม `count()`)

## v6.29 สำรวจคงคลัง คลังยาใหญ่
- เมนูแอดมิน "สำรวจคงคลัง" (`StockSurveyView`, app.html): ดึง `invs_lots` (คลังจ่ายค่าเริ่มต้น) ทุกยาที่ไม่ยกเลิก · เลือกประเภท (localStorage `rxfill_survey_types`) · เรียง ตำแหน่ง/ชื่อ/รหัส (`surveySorter`, localStorage `rxfill_survey_sort`) · ซ่อนคงคลัง 0 (ติ๊กรวมได้)
- `buildStockSurveySlipHtml` slip 80 มม. ยาวตามเนื้อหา: ตำแหน่ง · ชื่อ · รหัส(old_code) · คงเหลือหน่วยใหญ่ · ทุก lot (EXP, จำนวน, ช่องนับ) · "นับได้ ......" · ผู้สำรวจ/ผู้ตรวจสอบ — อ่านอย่างเดียว ไม่บันทึกผล
- tests/v629.js

## v6.30 รายการใบเบิก · ตรวจ รบ.301 · ย้ายรอบเบิก · INVS sync · ผู้ลงนามประจำ
- แดชบอร์ดแอดมิน: ค้นหา `#req-search` (เลขใบ/รพ.สต./รอบบิล/เดือน/เลข INVS) + แบ่งหน้า 20 ใบ `#req-pager` ดูได้ครบทุก record
- เมนู "ตรวจไฟล์ รบ.301" (`Rb301AuditView`): ตรวจช่วง export ตามกฎ (รอบ M = 21 ของ M−2 ถึง 20 ของ M−1, `rb301PeriodCheck`) — เป็นกฎตายตัว ไม่ใช่ AI · iframe Drive preview ข้างค่าในระบบ · เลือกไฟล์ในเครื่องเพื่อเทียบยอด (เบราว์เซอร์อ่านไฟล์จาก Drive ตรงไม่ได้) · import เก็บ `rb301_period_from/to/text`, `rb301_file_total_value`, `rb301_period_check` + เตือนตอนส่งถ้าช่วงผิด
- ViewReqView แอดมิน `#req-period-box` ย้ายใบไปเดือน/ปีรอบเบิกที่ถูก (กันชนใบซ้ำ, `period_moved_from`, audit REQUISITION_PERIOD_MOVE)
- InvsMasterSyncModal: `#invs-missing` ยาใน VMI ที่ไม่พบใน INVS
- ผู้ลงนามใบหน่วยงาน/ห้องยา: ผู้เบิก = `master_depts.head_name/head_position` · ผู้สั่งจ่าย = ผอ. `config/signers` {director_name, director_position} (`signerDefaultsFor` + `internalSignersFor(req, prev, defaults)`) ค่าที่บันทึกในใบชนะเสมอ แก้ได้
  - หน่วยงานไม่มีหัวหน้า → `DeptHeadModal` ตอนเข้า (ปิดได้ต่อ session) + ปุ่มเมนู "หัวหน้าหน่วยงาน" · แอดมินไม่มีชื่อ ผอ. → `DirectorModal` (internal.html และตอนพิมพ์ใบใน app.html) · ฟอร์มหน่วยงานของแอดมินมีช่องหัวหน้า
  - rules v6.28: หน่วยงานแก้ master_depts ของตัวเองได้เฉพาะ head_* + updated_at
- ช่วงวันที่ รบ.301 ผิด/ไม่แน่ใจ = **ส่งได้ ไม่ล็อก** → ใบเก็บ `rb301_review:'pending'` → หน้าตรวจไฟล์ปุ่ม "รอแอดมินตรวจ → ตรวจแล้ว" (`approved`, rb301_reviewed_*) · แผง `#rb-diag` บอกสาเหตุยอดใช้ 0 (ไม่มีรายการจาก sourceImports = แนบไฟล์แต่ไม่ได้นำเข้า)
- ชื่อ ผอ. ใน app.html: `DirectorSettingButton` ปุ่มในหน้า หน่วยงาน/ห้องยา (จัดการฐานข้อมูล) + เด้งบนแดชบอร์ดแอดมินเมื่อยังไม่มี (ครั้งเดียวต่อ session)
- tests/v630.js

## v6.31 รอบห้องยา · ใบพิมพ์ห้องยา · ผู้จ่ายว่าง · ลายน้ำ
- รอบเบิกห้องยา: ตั้งแต่ 2027-01-01 เบิกสัปดาห์ถัดจากรอบฝ่าย (+7 วัน) `pharmacyRounds`/`pharmacyRoundDate` (shared.js) ใช้ใน internal.html เมื่อ dept.kind = pharmacy · เลขรอบเดิม (round_no ต่อเนื่อง) · เก็บ `base_round_date`
- ใบพิมพ์ห้องยา: ยอดใช้/ยอดเหลือ เป็นหน่วยย่อยจำนวนเต็ม (ยอดใช้ปัดขึ้น ยอดเหลือปัดลง) ค่าเริ่มต้น — ปิดได้ `#print-subunit` (localStorage `rxfill_ph_subunit`) · จำนวนจ่ายสีน้ำเงิน · ช่อง "ที่" ไม่ตัดบรรทัด · ช่องหน่วยบรรทัดเดียว ตัดส่วนเกินทิ้ง
- ผู้จ่าย (sign_people[3]) เว้นว่างเสมอ เว้นแต่พิมพ์เองในหน้าต่างพิมพ์ (`manual: true`) — ชื่อเดิมที่ระบบเติมให้ถูกล้าง
- ลายน้ำ "พิมพ์เมื่อ" ใบหน่วยงาน ไม่พิมพ์ลงกระดาษ (`@media print`)
- tests/v631.js

## v6.32 ใบพิมพ์ห้องยา: สี/หน่วยเต็ม/หัวหมวด · ลำดับหมวด
- สีน้ำเงินเฉพาะช่อง "จำนวนจ่าย" (ยอดเหลือ/Lot เป็นสีดำ)
- ตัวเลือก `#print-subunit` (ค่าเริ่มต้นเปิด) = ยอดใช้/ยอดเหลือ เป็น **หน่วยเต็ม (จำนวนแพ็ก)** จำนวนเต็ม — ยอดใช้ปัดขึ้น ยอดเหลือปัดลง · ปิด = แบบเดิม 3(25)
- แถวหัวหมวด (`.items .grp td`) ตัวใหญ่ 12.5px พื้นเทา #e6e6e6 พิมพ์ออก
- ลำดับหมวด: `config/type_order` {order:[type_id]} · แอดมินจัดที่ จัดการฐานข้อมูล → หมวดหมู่ยา (`TypeOrderBox` `#type-order-box`) · shared.js `compareTypeKeys`/`loadTypeOrder` ใช้ใน `buildInternalReqFormHtml` (ใบห้องยา+หน่วยงาน) · หมวดที่ไม่อยู่ในลำดับต่อท้ายตามเลข
- หน้าตรวจก่อนส่ง INVS ใบ รพ.สต. (ViewReqView modal): รายการเรียงแบบใบเบิก (หมวด → ตำแหน่ง ตามตารางในหน้า, `sortPreflightLikeForm`) แทนลำดับชื่อจาก Bridge · รายการส่ง INVS เพิ่มต่อท้าย · tests/v612.js

## v6.33 เฟส 1 ความถูกต้องของเครดิต · นอกช่วงเวลา = ใบ ฉ
- คืนยา (ReturnDrugView): อ่าน current_excess ใน transaction → `returnCreditChange(credit, lotSum, qty)` (shared.js) เครดิต = เครดิตเดิม − คืน (ไม่มีเครดิต = ใช้ผลรวม lot เป็นฐาน · ไม่ต่ำกว่า 0 + เก็บ `credit_shortfall`) · event STOCK_RETURN เก็บ credit_before/after/delta/missing/shortfall/lot_mismatch · audit `credit_changes`
- R-07: `handleApprove` บวก `loadReturnCreditAdjust` (credit_delta ของ STOCK_RETURN หลังสร้างใบ) เข้าเครดิตใหม่ → item `returnCreditAdj`, ใบ `credit_return_adjust`
- ใบ ฉ นับเข้ายอดระบบ: item `emergencyInStock: true` (ใบใหม่) → systemStock = prevExcess + emergencyQty − usage (`emergencyStockQty`) ใน recalcVmiItem/lockRequisitionItem/makeAdjustedItem/handleApprove · ใบเก่าไม่มี flag = คิดแบบเดิม · ถือว่ายอดตรวจนับจริงรวมยาใบ ฉ แล้ว
- Bridge `cli/sync_virtual_stock.php` 1.3.0: target + returnCreditAdj − emergencyQty (เมื่อมี flag) แล้วให้ใบ ฉ เข้าล็อตผ่าน receipt INVS
- dry run `docs/research/dryrun_v633_emergency_credit.js` (console แอดมิน อ่านอย่างเดียว) รายการเครดิตที่อาจต่ำเพราะใบ ฉ ก่อน v6.33
- รพ.สต. นอกวันที่ 20–31: ไม่มีปุ่ม "เข้าสู่โหมดฉุกเฉิน" แล้ว → ปุ่ม `#out-period-emergency` ไปหน้าใบ ฉ (แอดมินไม่ถูกจำกัด, แก้ใบเดิมได้ตามเดิม)
- แอดมิน ViewReqView `#req-convert-em` "แปลงเป็นใบ ฉ" (Draft/Pending/Rejected/ApprovalFailed ที่ยังไม่ส่ง INVS): transaction สร้าง rpst_emergency Approved (ผู้เบิก/วันที่ตามใบเดิม, `converted_from_req_id`) + ลบใบเดิม + ปลด merged_req_id ของใบ ฉ ที่รวมไว้ · audit REQUISITION_CONVERT_EMERGENCY · เตือนถ้าตัดยอดใช้ รบ.301 ไปแล้ว
- tests/v633.js

## v6.34 เฟส 2 รับคืนยา รพ.สต. (แอดมินแก้ได้ทุกขั้น)
- สถานะ `stock_returns`: Submitted (ส่งคืนแล้ว รอรับ) → Received / Partial / Rejected · Cancelled · ใบเดิม Completed = "รับแล้ว (ระบบเดิม)" ดูอย่างเดียว · shared.js `RETURN_STATUS/RETURN_CONDITIONS/RETURN_DISPOSITIONS/RETURN_SHORTFALL`
- ส่งคืน = ตัด lot + เครดิตเหมือนเดิม และเก็บรายบรรทัด `stock_out` (ยอดที่ตัดจาก lot) · `credit_out` (ยอดที่หักเครดิต) · `stock_lot_doc_id`
- app.html `applyReturnState(ctx, docId, build, meta)`: ทุกการเปลี่ยน (ตรวจรับ/แก้/ไม่รับ/ยกเลิก/เปิดกลับ) ใน transaction เดียว → เป้าหมาย `returnLineTarget(it, status)` เทียบ stock_out → ปรับ lot + เครดิตเฉพาะส่วนต่าง (กดซ้ำไม่ซ้ำ · คืนเครดิตไม่เกิน credit_out) · event STOCK_RETURN `return_action` (นับใน R-07 อัตโนมัติ) · audit STOCK_RETURN_RECEIVE/EDIT/REOPEN/CANCEL
  - บรรทัดผูก lot = รายการปกติ หรือเพิ่มเองที่จับคู่ lot (`manual_mode:'match'`) · `'none'` = ไม่กระทบสต็อก · เปลี่ยน lot ของบรรทัดที่ตัดแล้วไม่ได้ (ตั้ง 0 แล้วเพิ่มบรรทัดใหม่)
  - ส่วนที่ขาด: `shortfall_action` restore (คืนยอดให้ รพ.สต.) / lost (ไม่คืนยอด ต้องมี shortfall_reason) · `returnStatusFromLines` · `returnReceiveErrors`
- แอดมิน เมนู "รับคืนยา รพ.สต." (`ReturnReceiveView`): กรองสถานะ/รพ.สต./เดือน/ค้นหา · ตรวจรับราย lot (ส่ง/รับจริง/สภาพ/ผลจัดการ/หมายเหตุ) · แก้จำนวนส่ง · เพิ่มบรรทัดจาก lot ของ รพ.สต. · ไม่รับทั้งใบ (ต้องมีหมายเหตุ) · ยกเลิก (ต้องมีเหตุผล) · เปิดกลับเป็นรอรับ · กล่องข้อมูลคีย์ INVS (เฉพาะ "เข้าคลัง") + `invs_doc_no` (ไม่เขียน INVS) · แท็บสรุปส่ง/รับจริง + CSV · ป้าย `ReturnPendingBadge` บนแดชบอร์ด
- รพ.สต. ประวัติคืนยา: สถานะ · ยกเลิกใบที่รอรับ (คืนยอด) · ชี้แจง `hospital_explanation` · ใบพิมพ์มีส่วน "ผลการตรวจรับ" (`returnReceiptHtml`) เฉพาะใบที่ตรวจรับแล้ว
- LINE: ใบคืนใหม่รวมในสรุปแอดมิน 15:00 (line-cron) · ตรวจรับครั้งแรก → line-notify `return_received` แจ้ง จนท. ครั้งเดียว/ใบ (`line_return_notified_at`)
- rules v6.34: รพ.สต. สร้างได้เฉพาะ Submitted · ยกเลิกของตัวเองขณะ Submitted · ชี้แจงหลังตรวจรับ · ที่เหลือแอดมิน
- tests/v634.js

## v6.35 เฟส 3ก ควบคุมการเบิก (ใบ รพ.สต.)
- 3.1 ขอเกินยอดแนะนำ (`dispenseQty > systemSuggestedQty`) ตอนกดส่งใบ → `OverReasonModal` (`#over-reason-modal`) เลือกเหตุผล `OVER_REASONS` (ผู้ป่วยเพิ่ม/โรคระบาด/นัดล่วงหน้า-ออกหน่วย/ยอดระบบไม่ตรง/กลัวยาขาด/อื่น ๆ ต้องระบุ) — ส่งไม่ได้จนเลือกครบ · Draft ไม่บังคับ
  - auto (`overReasonAuto`): ส่วนเกินมาจาก NCD ออกหน่วย = outreach · กรอกคงเหลือจริงแล้วยอดตามที่ระบบแนะนำ = stock_mismatch (`over_reason_auto: true`)
  - item: `over_reason`, `over_reason_note`, ยอดแนะนำ `systemSuggestedQty`, ยอดขอ `submittedDispenseQty`, ยอดอนุมัติ `approvedQty` (handleApprove) · แอดมินแก้ยอดเองไม่ต้องเลือกเหตุผล · ViewReqView แสดง "(เหตุผล)" หลังป้ายขอเพิ่ม · ใบเก่า = "ไม่ระบุเหตุผล (ใบเก่า)"
- 3.2 ช่องคงเหลือจริง: ว่าง = "ยังไม่นับ (ระบบ X)" · กรอก = "นับได้ X" (0 = นับได้ 0) · `#stock-count-ymd` วันที่นับระดับใบ → `req.stock_count_ymd` + item `actualStockCountedYmd`
- 3.3 `rb301AnomalyFlags` (shared.js) ตอนส่ง: ยอดใช้ 0 ทั้งใบ หรือ > 3 เท่า / < 1/3 ของค่ากลาง 6 รอบก่อน (`rb301HistoryReqs`, ต้อง ≥3 รอบ, ค่ากลาง ≥ 1 แพ็ก) → `Rb301AnomalyModal` (`#rb-anom-modal`) ยืนยัน + เหตุผล → ส่งได้ (ไม่ล็อก) · ใบเก็บ `rb301_anomaly` {all_zero, items, reason, signature} + `rb301_review:'pending'` (คง approved ถ้า signature เดิม) · หน้าตรวจไฟล์ รบ.301 แสดง "ยอดใช้ผิดปกติ · เหตุผล"
- 3.4 คลังยาของฉัน: `stockSourceOfLots` → `StockSourceBadge` ✔ นับจริง (วันที่) / ≈ สมมติ = Target / ตามระบบ (ยังไม่นับ) บนการ์ด ตาราง รายละเอียด + แถบสรุป `#stock-source-legend` · ตัวกรองตาราง "ยังไม่นับจริง" (`#stock-filter-uncounted`)
- ไม่แก้ข้อมูลย้อนหลัง · ไม่แก้ rules/Bridge · tests/v635.js

## v6.36 เฟส 3ข บันทึกยาขาด · รายงานควบคุมการเบิก
- 3.5 เมนู "บันทึกยาขาด" (`ShortageLogView`, รพ.สต. + แอดมิน) collection `drug_shortages` {hospitalId, hospital_name, drugId, drug_name, start_ymd, days_short, patient_impact (`SHORTAGE_IMPACTS`), impact_note, action_taken (`SHORTAGE_ACTIONS`), action_note, note, status Active|Cancelled, created_by_*, updated_by_*, cancelled_*}
  - **ไม่มีช่องชื่อ/HN/เลขบัตร** · `shortagePhiCheck` บล็อกข้อความที่มีตัวเลข 13 หลัก, ตัวเลข ≥6 หลัก, HN/AN/CID, คำนำหน้าชื่อ · `shortageErrors` · ยกเลิก = status Cancelled (ไม่ลบ) · audit DRUG_SHORTAGE_CREATE/UPDATE/CANCEL
  - rules v6.36: `shortageKeysOk` (hasOnly ฟิลด์ข้างบน) · รพ.สต. สร้าง (Active, created_by_uid ตัวเอง) / แก้ของตัวเองขณะ Active · ลบ = แอดมิน
- 3.6 เมนูแอดมิน "รายงานควบคุมการเบิก" (`ControlReportView`, อ่านอย่างเดียว) · shared.js `controlReport(reqs, shortages, counts, {fromKey,toKey,hospitalId,drugs})` แท็บราย รพ.สต. / รายยา + CSV
  - เบิก = dispenseQty + emergencyQty · ใช้จริง = `getRb301UsageQty` · เบิก/ใช้ >1.5 หรือ <0.5 สีแดง · ขอเพิ่มแยกตาม `over_reason` (ใบเก่า = ไม่ระบุ) · ยาขาด ครั้ง/วัน (ไม่นับ Cancelled)
  - เดือนคงคลัง = ยอดนับจริงล่าสุด ≤ สิ้นช่วง (`vmi_stock_counts` items.counted หรือคงเหลือจริงที่กรอกในใบ `actualStockTouched`) ÷ ยอดใช้เฉลี่ยต่อเดือน — ไม่มียอดนับ = "ไม่มียอดนับ" (ไม่ใช้ยอดสมมติ/ระบบ)
- tests/v636.js

## v6.37–6.38 เฟส 5 จำลองสูตร Target (แอดมิน · อ่านอย่างเดียว · ไม่เปลี่ยนสูตรจริง `recalcVmiItem`)
- เมนู "จำลองสูตร Target" (`TargetSimView` `#target-sim`, nav `#nav-target-sim`) อ่าน `historical_usages` + `rpst_emergency` ตรงจาก Firestore ไม่เขียนอะไร
- shared.js `simBacktest(hists, {fromKey,toKey,z,gapDays,hospitalId,drugs,emergencies})`: ณ วันตัดยอดเดือน t คิด Target จากยอดใช้ถึงเดือน t เทียบ **ยอดที่ต้องใช้จนของรอบหน้ามาถึง** = ยอดเดือน t+1 + (gapDays/30) × ยอดเดือน t+2 (`#sim-gap` ค่าเริ่มต้น 12 วัน · 0 = เทียบเดือน t+1 อย่างเดียว) → เกิน = ขาด · เหลือ = ค้างคลัง · สมมติรับครบถึง Target ไม่ปัดแพ็ก ไม่จำกัด Maximum · ไม่รวมวัคซีน · 6 เดือนก่อนหน้าเป็น 0 = ไม่ประเมิน
- `simTargets` (`SIM_FORMULAS`, ตัดเดือน 0 แบบสูตรจริง): F0 ปัจจุบัน · F1 ปรับ z · F2 ครอบคลุม เฉลี่ย×(1+g)+z·SD×√(1+g) · F3 แนวโน้ม max(เฉลี่ย 6, เฉลี่ย 3) แบบ F2 · F4 12 เดือนแบบ F2
- ตรวจกับของจริง `#sim-check`: ใบ ฉ (ไม่นับยกเลิก, form_date ในช่วง) — สัดส่วนคู่ที่มีใบ ฉ ที่ F0 จำลองว่าขาด เทียบคู่ที่ไม่มี · คอลัมน์ใบ ฉ ราย รพ.สต./รายยา
- v6.37 เดิมมีสูตรตามรอบนัด/พีค/ผสม + ตรวจยอดเป็นรอบ — ผลจริง (24 เดือน) แย่กว่าสูตรปัจจุบันและตัวตรวจรอบจับยาทั่วไปปน จึงถอดออกใน v6.38
- `simVerdict` เทียบ F0: ดีกว่า = ขาดน้อยลง และค้างคลังเพิ่ม ≤ tol % · แท็บ สรุป/ราย รพ.สต./รายยา + กราฟ `#sim-chart` + CSV
- เปลี่ยนสูตรจริงต้องเสนอแผนแยกและได้รับอนุมัติก่อน · tests/v638.js

## v6.39 เฟส A นับยาตั้งต้น (ก่อนรอบ 4/2570 · sync_virtual_stock 1.4.0)
- เอกสาร `vmi_initial_counts/{hospitalId}` {status InProgress|Applying|Completed, count_id, count_ymd, items{drugId:{state:''|'none', lots[{lot_no,exp_text,expiry YYYYMMDD,qty หน่วยย่อย}], added}}, exempt, summary, completed_*}
- shared.js `parseExpInput` (dd/mm/yyyy · พ.ศ. · mm/yy = สิ้นเดือน · YYYYMMDD) · `initialCountDrugState` (todo/incomplete/counted/none) · `initialCountProgress` · `initialCountDone` (Completed หรือ exempt) · `initialCountRequiredFor` (ตั้งแต่ 1/2027 = รอบ 4/2570) · `initialCountCoversUsage` (count_ymd ≥ วันที่ 20 ของเดือนก่อนรอบ)
- คลังยาของฉัน (MyStockView) เปิดโหมดตารางเป็นค่าเริ่มต้น (`rxfill_stock_view2`) + แท็บ "นับยาตั้งต้น" (`InitialCountView` `#init-count`): ปุ่ม `#init-count-start` · รายการ = par + ยาที่เคยเบิก/ใบ ฉ/มีล็อต + วัคซีนทั้งหมด + เพิ่มเอง (`#init-count-add`) · หลาย Lot ต่อยา (Lot ไม่บังคับ, EXP บังคับ, จำนวนหน่วยย่อยที่สุด) · dropdown Lot จากประวัติ (vmi_virtual_lots + snapshot INVS ของใบ) เลือกแล้วเติม EXP · "ไม่มียานี้" (state none) · บันทึกอัตโนมัติรายยา · แถบความคืบหน้า · แถวที่แก้ค้างในตัวกรอง "ยังไม่นับ"
- ยืนยันนับเสร็จ (`#init-count-apply` เมื่อครบทุกรายการ): transaction → Applying · ปิดล็อตเดิม (remaining 0/active false, event INITIAL_COUNT_RESET) · ล็อตใหม่ `{hosp}__INIT__{count_id}__{drug}__{i}` source_type INITIAL_COUNT (กดซ้ำไม่สร้างซ้ำ) · current_excess = ยอดนับ · vmi_stock_counts kind INITIAL · audit INITIAL_COUNT_START/COMPLETE · แอดมินเปิดกลับ (`#init-count-reopen`, count_id ใหม่) / ยกเว้น (`#init-count-exempt`, `.init-exempt-btn` ใน `#init-count-admin` หน้าสถานะตรวจนับ)
- บล็อกเบิกรอบ 1/2027 ขึ้นไปจนนับเสร็จ (`#init-count-block`, แอดมินไม่ถูกบล็อก) · แบนเนอร์แดชบอร์ด `#init-count-banner`
- ใบรอบที่ยอดนับครอบคลุมช่วงยอดใช้ (รอบ 4/2570): คงเหลือจริง = ยอดนับ + ใบ ฉ หลังวันนับ (`actualStockFromInitial`) · ไม่ตัดยอดใช้ รบ.301 จาก Lot ตอนส่ง · ใบเก็บ `initial_count_base` · `#init-count-base-note` · รอบถัดไปตัด FEFO ตามเดิม
- ใบ ฉ: ยาที่ไม่อยู่ใน config_par (Active) = ข้อสังเกต (เดิมบล็อก → แปลงเป็นใบ ฉ ไม่สำเร็จ) · ใบเบิกถัดไปเพิ่มยาใบ ฉ ที่ไม่มีในรายการเป็นรายการใหม่ (`emergencyOnlyAdded`)
- rules v6.39: `vmi_initial_counts` รพ.สต. สร้าง/แก้ของตัวเองขณะยังไม่ Completed แตะ exempt/reopened ไม่ได้ · `vmi_virtual_lots` รพ.สต. สร้างล็อต source_type INITIAL_COUNT ของตัวเองได้
- Bridge `cli/sync_virtual_stock.php` 1.4.0: นับเสร็จแล้ว = ไม่ประมวลผลใบที่อนุมัติก่อน completed_at · meta ยังไม่ initialized = ตั้ง cutover = completed_at ไม่สร้าง INVS_BASELINE
- tests/v639.js (fake-firebase: set merge = deep merge แบบ Firestore จริง)

## v6.40 เฟส B ยอดนับในใบ · ป้าย ฉ. · แอดมินแก้ผลนับ
- ป้ายใบ ฉ ในใบ รพ.สต. (สร้าง/ดู/ใบพิมพ์) เป็น `15+3[ฉ.]` (`.em-badge` สีแดง) · หมายเหตุท้ายตาราง "+n[ฉ.]"
- ช่อง "ยอดเหลือ" ของรายการที่ใช้ยอดนับตั้งต้น (`actualStockFromInitial`) = ยอดนับ (+ใบ ฉ หลังนับ) + ป้าย "ยอดนับ" (`.init-stock-cell`)
- แอดมินแก้ผลนับหลังยืนยัน (`#init-count-admin-edit` → `#init-count-admin-save`, ไม่ต้องเปิดกลับ): เทียบล็อต INITIAL_COUNT ของ count_id ตาม index → initial_qty = ใหม่, remaining = เดิม + ส่วนต่าง (≥0) · ลบ Lot = 0 · เพิ่ม Lot = ล็อตใหม่ · เครดิต += ส่วนต่างรวม · event INITIAL_COUNT_FIX · ปรับ vmi_stock_counts INITIAL · audit INITIAL_COUNT_ADMIN_FIX · ใบเบิกที่บันทึกยอดนับแล้วไม่แก้ตาม
- tests/v640.js

## v6.41 เฟส C แจ้งเตือนแอดมิน (ntfy) · ส่งกลับ รบ.301 ผิดรูปแบบ
- `api/admin-notify.js` POST {idToken, collection, id} — เซิร์ฟเวอร์อ่านเอกสารเอง ตรวจเจ้าของ/สถานะ แล้วสร้างข้อความ (ไม่เชื่อข้อความจากเว็บ · ไม่มีข้อมูลผู้ป่วย) → ntfy
  - env: `NTFY_TOPIC` (ลับ ไม่มี = ไม่ส่ง), `NTFY_SERVER` (ค่าเริ่มต้น https://ntfy.sh), `NTFY_TOKEN` (ไม่บังคับ) · แจ้งทุกเวลา · ผู้เรียกเป็นแอดมิน = ไม่ส่ง
  - เหตุการณ์: requisitions Pending (รบ.301 + ลิงก์ไฟล์), rpst_emergency (priority 5), stock_returns Submitted, drug_shortages Active, vmi_initial_counts Completed, internal_requisitions Pending, internal_urgent Active
  - กันซ้ำ `ntfy_logs/{col}__{id}__{เวลา submitted/created}` (เขียนจากเซิร์ฟเวอร์เท่านั้น ไม่ต้องแก้ rules)
  - shared.js `rxNotifyAdmin(collection, id)` เรียกหลังบันทึกสำเร็จ (app.html: ใบเบิก/ใบ ฉ/คืนยา/ยาขาด/นับตั้งต้น · internal.html: ใบภายใน/ใบด่วน)
- แอดมิน ViewReqView `#req-reject-rb` "ส่งกลับ – รบ.301 ผิดรูปแบบ" → `#rb-reject-modal` (`RB301_REJECT_REASONS` ช่วงวันที่ผิด/ไม่ใช่ไฟล์ รบ.301/ไม่ได้นำเข้า/อื่น ๆ + หมายเหตุ) → transaction Rejected, `reject_kind:'rb301'`, reject_reason/_text/note · audit REQUISITION_REJECT_RB301 · line-notify action `rejected` แจ้ง จนท. รพ.สต.
  - รพ.สต. เห็นเหตุผลที่แดชบอร์ด (`#dash-reject-reason`) และหน้าแก้ใบ (`#req-rejected-reason`)
- tests/v641.js

## v6.42 เฟส D ใบวัคซีน ว.3/1 (ปี 2569)
- ใบใหม่ `form_version:'w31-2569'` = `VACCINE_ROW_TEMPLATE_2569` 25 ข้อ (27 แถว: 6.1/6.2 PCV, 9.1/9.2 JE) ลำดับตามแบบฟอร์มจริง · ใบเดิม (`w31-2567` หรือไม่มี) เปิด/พิมพ์แบบเดิม 26 แถว + ลายเซ็นเดิม (`vaccineTemplateFor`/`buildVaccineRows(version)`)
  - PCV ยังไม่มีรหัสยา (drug_id ว่าง = ไม่จับคู่ ไม่มีราคา) · หัวคอลัมน์ "(ขวด/หลอด)" · ปี 2569
- ผู้ลงนาม `signers[{key,role,name,position,date,show}]` 7 ตำแหน่ง (`VACCINE_SIGNERS_DEFAULT`): ผู้เบิก · ผอ.รพ.สต. · ผอ.รพ.สต. ปฏิบัติราชการแทนนายก อบจ.ชุมพร · สาธารณสุขอำเภอ · ผอ.รพ.สวี · ผู้จ่าย (จพ.เภสัชกรรม) · ผู้รับ
  - แก้ได้ทุกช่อง (`VacPen` ไอคอน ✎ ไม่พิมพ์) · ปุ่มซ่อน/แสดงรายแถว (ซ่อน = ไม่พิมพ์) · ค่าประจำ รพ.สต. = ใบล่าสุดของ รพ.สต. (`vaccinePrevDoc` + `vaccineSignersFor`, ไม่ยกวันที่) — ไม่ต้องแก้ rules
- ผลเดือนที่ผ่านมา: ยอดคงเหลือยกมาที่คาด = ยกมา + ที่ขอเบิก (ใบเดือนก่อน รุ่นเดียวกัน) − ที่เปิดใช้ (`vaccineCarrySuggest`) แสดง ≈ ในช่อง (ไม่พิมพ์) + ปุ่ม `#vac-fill-carry` เติมให้ แก้ได้
- tests/v642.js

## v6.43 เฟส E คำนวณยา NCDs (รพ.สต. + แอดมิน)
- เมนู "คำนวณยา NCDs" (`NcdCalcView` `#ncd-calc`, nav `#nav-ncd-calc`) · ยาหมวด 25 (`NCD_TYPE_ID`) ที่อยู่ใน config_par หรือมีประวัติยอดใช้
- จำนวนนัด NCDs (คน รวมทุกโรค) กรอกเองรายเดือน 6 เดือนก่อน + เดือนเป้า (`.ncd-appt`, `#ncd-appt-save`) → `ncd_appointments/{hospitalId}` {hospitalId, months{'YYYY-MM':n}, plan, updated_*}
- สูตร (`ncdCalcDrug`, shared.js): ยอดใช้เดือน k = `historical_usages.history[k+1]` (key = เดือนรอบเบิก) · อัตรา = ยอดใช้เดือนฐาน (เป้า−3) ÷ นัดเดือนนั้น (ไม่มี = เฉลี่ยเดือนที่มี) · เผื่อ = CV ของอัตรา 6 เดือนก่อน ต่ำสุด 10% สูงสุด 50% · ต้องมี = นัดเดือนเป้า × อัตรา × (1+เผื่อ) · ควรเบิก = ต้องมี − คงเหลือ (current_excess = ยอดนับ/ระบบ) ปัดขึ้นเต็มแพ็ก
- เบิกเมื่อไร: `#ncd-timing-now` เบิกตอนนี้ (ค่าเริ่มต้น = รอบปัจจุบัน) / `#ncd-timing-before` เบิกก่อนเดือนนัด (รอบของเดือนนัด) → `ncdApplyKey`
- `#ncd-plan-save` บันทึก `plan` {target_key, apply_key, timing, appts_target, items{drugId:{qty,need,stock,rate,buffer}}} · audit NCD_APPOINTMENTS_SAVE / NCD_PLAN_SAVE
- ใบเบิกรอบ apply_key (CreateReqView) แถบ `#ncd-plan-banner` → `#ncd-plan-apply` ยอดจ่าย = max(ยอดแนะนำ, ยอดคำนวณ) (`ncdPlanFinalQty` ไม่บวกซ้อน) · ส่วนเกิน = `ncdsOutreachQty` → เหตุผลขอเกิน outreach อัตโนมัติ · item `ncdsPlanKey/ncdsPlanQty` · `#ncd-plan-clear` ยกเลิก
- rules v6.43: `ncd_appointments` อ่าน/เขียน = แอดมิน/รพ.สต. ของตัวเอง (hasOnly ฟิลด์ข้างบน) · ลบ = แอดมิน
- tests/v643.js

## v6.44 ใบเบิกห้องยา 3 ส่วน (PharmacyReqView)
- shared.js `phSectionOf(type, drugTypes)` → `usage` ตามยอดใช้ · `project` หมวด 5 · `supply` หมวด 32 หรือชื่อหมวดมีคำว่า "เวชภัณฑ์" (`phIsSupplyType`) · item `ph_section`
- **ยาโครงการ (หมวด 5)** อยู่ในใบเป็นค่าเริ่มต้น (localStorage ใหม่ `rxfill_ph_hide_types2` ค่าเริ่มต้นซ่อนเฉพาะวัคซีน) · แนะนำ = ยอดจ่ายผู้ป่วยในช่วงยอดใช้ (OPD+IPD × ตัวคูณ ปัดขึ้นหน่วยย่อย) ไม่คิดเป้า/สำรอง/แพ็ค/หน่วยสะดวก · จำกัดตามคงคลัง INVS
- **เวชภัณฑ์มิใช่ยา:** `#ph-supply-all` (localStorage `rxfill_ph_supply_all` ค่าเริ่มต้นเปิด) ดึงทุกรายการที่ไม่ยกเลิก + ดึง lot INVS อัตโนมัติตอนเปิดหน้า · ช่อง "นับได้ (ของจริง)" → ตัด = คงคลัง INVS รวมทุก lot − นับได้ (`phSupplyCut`, หยิบ FEFO) · นับเกิน INVS = ไม่ตัด + เตือน (`.ph-supply-over`) · แก้จำนวนตัดเองได้ · ช่อง lot แสดงทุก lot + คงเหลือ · item `countedQty`, `lotTotalBefore` (นับแล้วไม่ตัด → zero_rows) · ไม่มียอดนับ = ไม่ตัด
- ตัวกรอง "ยาโครงการ (ตัดตามผู้ป่วย)" / "เวชภัณฑ์ (ตรวจนับ)" · ยาที่เข้ารายการหลังดึง lot แล้ว = ดึง lot เฉพาะตัวที่ขาด (เดิมถือว่าคงคลัง 0)
- ใบพิมพ์ห้องยา: หัวหมวด "— ตัดตามยอดจ่ายผู้ป่วย" / "— ตรวจนับ ตัดให้ตรงของจริง" · แถวเวชภัณฑ์ ยอดเหลือ = นับได้, Target = คงคลัง INVS ก่อนตัด
- tests/v644.js

- v6.44.1: นับยาตั้งต้น "ยืนยันนับเสร็จ" ของ รพ.สต. ขึ้น Missing or insufficient permissions — เกิดจาก `.get()` เอกสาร vmi_stock_counts ที่ยังไม่มี (rules อ่านจาก resource.data จึงปฏิเสธ) → อ่านไม่ได้ = ถือว่ายังไม่มีแล้วสร้าง (สร้างซ้ำไม่ได้ = ข้าม) · ใบที่ค้าง Applying กดยืนยันอีกครั้งได้ · ไม่ต้องแก้ rules · tests/v639.js จำลอง rules นี้
