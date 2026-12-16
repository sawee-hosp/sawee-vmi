// v6.33 DRY RUN (อ่านอย่างเดียว — ไม่เขียน Firestore)
// ตรวจเครดิต (current_excess) ของ รพ.สต. ที่อาจต่ำกว่าของจริงเพราะใบ ฉ ก่อน v6.33 ไม่ถูกนับเข้ายอดระบบ
// วิธีใช้: เปิด app.html ด้วยบัญชีแอดมิน → F12 → Console → วางทั้งไฟล์ → Enter → ได้ตาราง + CSV (ยังไม่แก้ข้อมูลใด ๆ)
(async () => {
  const num = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;
  const reqSnap = await db.collection('requisitions').where('status', '==', 'Completed').get();
  const reqs = reqSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const key = (h, d) => `${h}_${d}`;
  // ใบล่าสุดต่อ รพ.สต. (เรียงตามปี/เดือน)
  const ord = (r) => num(r.year) * 100 + num(r.month);
  const latestByHosp = new Map();
  reqs.forEach(r => { const cur = latestByHosp.get(r.hospitalId); if (!cur || ord(r) > ord(cur)) latestByHosp.set(r.hospitalId, r); });
  const rows = [];
  for (const r of reqs) {
    for (const it of (r.items || [])) {
      const em = num(it.emergencyQty);
      if (em <= 0 || it.emergencyInStock === true) continue;
      // ถ้าใบนี้ตรวจนับยอดจริง (actualStockTouched) เครดิตมาจากยอดนับ — ไม่ได้รับผลกระทบ
      if (it.actualStockTouched === true) continue;
      const later = reqs.filter(x => x.hospitalId === r.hospitalId && ord(x) > ord(r));
      const recountedLater = later.some(x => (x.items || []).some(y => String(y.drugId) === String(it.drugId) && y.actualStockTouched === true));
      let credit = null;
      try { const s = await db.collection('current_excess').doc(key(r.hospitalId, it.drugId)).get(); credit = s.exists ? num(s.data().excess_balance) : null; } catch (e) {}
      rows.push({ hospital: r.hospitalId, req: r.id, round: `${r.month}/${r.year}`, drug: it.drugId, name: it.name, emergency_qty: em,
        credit_now: credit, credit_if_fixed: credit === null ? null : credit + em,
        status: recountedLater ? 'ตรวจนับหลังจากนั้นแล้ว — ไม่ต้องแก้' : 'อาจต่ำไป (แนะนำตรวจนับ)' });
    }
  }
  console.table(rows);
  const csv = ['hospital,req,round,drug,name,emergency_qty,credit_now,credit_if_fixed,status']
    .concat(rows.map(r => [r.hospital, r.req, r.round, r.drug, `"${String(r.name || '').replace(/"/g, '""')}"`, r.emergency_qty, r.credit_now ?? '', r.credit_if_fixed ?? '', r.status].join(','))).join('\n');
  console.log(csv);
  console.log(`DRY RUN: ${rows.length} รายการ · ไม่มีการเขียนข้อมูล — ถ้าจะแก้ ให้ รพ.สต. ตรวจนับ (แท็บ ตรวจนับ) หรือแจ้งให้ทำสคริปต์แก้ไขแยก`);
})();
