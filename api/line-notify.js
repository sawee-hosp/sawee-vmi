// Sawee Rxfill — LINE notify (v6.9) : POST { idToken, action, ... }
//   status     (admin) → โควตาเดือนนี้ + สถานะการสรุปล่าสุด
//   test       → ส่งข้อความทดสอบหาตัวเอง
//   dispensed  (admin, reqId) → แจ้ง จนท.รพ.สต. ว่าห้องยาจัดยาเรียบร้อย + ลิงก์ใบสรุปการจ่าย
//   return_received (admin, returnDocId) → v6.34 แจ้ง จนท.รพ.สต. ว่าคลังตรวจรับใบคืนยาแล้ว (ครั้งเดียวต่อใบ)
//   rejected   (admin, reqId) → v6.41 แจ้ง จนท.รพ.สต. ว่าใบเบิกถูกส่งกลับให้แก้ (เหตุผล เช่น ไฟล์ รบ.301 ผิดรูปแบบ)
//   unlink     (admin, uid) → ยกเลิกการผูก LINE ของผู้ใช้
const { fsGet, fsSet, fsPatch, fsQuery, quotaStatus, pushText, lineSettings, settingsBlock, verifyUser, isAdminRole, readJson, sheetUrl, thb, SITE } = require('./_lib/core');

// รอบบิลแบบปีงบ เช่น 01/2570 (เดียวกับ formatBillRound)
const roundText = (r) => {
  const term = Number(r.fiscal_term) || 0; const fy = Number(r.fiscal_year) || 0;
  if (term && fy) return String(term).padStart(2, '0') + '/' + fy;
  const m = Number(r.month), y = Number(r.year); if (!m || !y) return '-';
  return String(m >= 10 ? m - 9 : m + 3).padStart(2, '0') + '/' + (m >= 10 ? y + 544 : y + 543);
};

async function notifyDispensed(reqId, admin) {
  const r = await fsGet('requisitions/' + reqId);
  if (!r) throw Object.assign(new Error('ไม่พบใบเบิก'), { status: 404 });
  const hid = String(r.hospitalId || '');
  const hosp = (await fsGet('master_hospitals/' + hid)) || {};
  const staff = (await fsQuery('users', [['hospital_id', 'EQUAL', hid]])).filter(u => u.line_user_id && !isAdminRole(u.role) && u.status !== 'Inactive');
  if (!staff.length) return { sent: 0, skipped: 0, note: 'ไม่มีผู้ใช้ รพ.สต. นี้ที่ผูก LINE' };
  const blk = settingsBlock(await lineSettings(), 'staff');
  if (blk) return { sent: 0, skipped: staff.length, blocked: blk, note: blk === 'off_hours' ? 'นอกเวลาทำการ — ไม่ส่ง LINE' : 'ปิดแจ้งเตือน จนท. ใน LINE Console' };
  const snap = Array.isArray(r.invs_request_lot_snapshot) ? r.invs_request_lot_snapshot : [];
  const itemCount = new Set(snap.map(x => String(x.drug_id))).size || Number(r.invs_total_item) || 0;
  const value = Number(r.invs_total_value) || snap.reduce((s, x) => s + (Number(x.value) || 0), 0);
  const text = [
    `✅ ห้องยาจัดยาเรียบร้อยแล้ว`,
    `${hosp.hospital_name || hid} · รอบบิล ${roundText(r)}`,
    r.invs_sub_po_no ? `เลขที่ INVS: ${r.invs_sub_po_no}` : '',
    `จำนวน ${itemCount} รายการ · มูลค่า ${thb(value)} บาท`,
    ``,
    `ใบสรุปการจ่าย (Lot / วันหมดอายุ / จำนวน):`,
    sheetUrl('requisitions', reqId),
    ``,
    `ก่อนรับยา แนะนำตรวจนับคลังยา: เว็บ → คลังยาของฉัน → แท็บ "ตรวจนับ"`
  ].filter((x, i) => x !== '' || i === 4 || i === 7).join('\n');
  const quota = await quotaStatus();
  let sent = 0, skipped = 0;
  for (const u of staff) {
    const res = await pushText(u.line_user_id, text, { audience: 'staff', type: 'dispensed', uid: u.id, name: u.name, quota });
    if (res.ok) sent++; else skipped++;
  }
  await fsPatch('requisitions/' + reqId, { line_dispensed_notified_at: new Date().toISOString(), line_dispensed_by: admin.name || admin.uid });
  return { sent, skipped, text };
}

const RET_STATUS = { Received: 'รับครบ', Partial: 'รับไม่ครบ', Rejected: 'ไม่รับ' };
async function notifyReturnReceived(docId, admin) {
  const r = await fsGet('stock_returns/' + docId);
  if (!r) throw Object.assign(new Error('ไม่พบใบคืนยา'), { status: 404 });
  if (!RET_STATUS[r.status]) return { sent: 0, skipped: 0, note: 'ใบยังไม่ได้ตรวจรับ' };
  if (r.line_return_notified_at) return { sent: 0, skipped: 0, note: 'แจ้งไปแล้ว' };
  const hid = String(r.hospital_id || '');
  const staff = (await fsQuery('users', [['hospital_id', 'EQUAL', hid]])).filter(u => u.line_user_id && !isAdminRole(u.role) && u.status !== 'Inactive');
  if (!staff.length) return { sent: 0, skipped: 0, note: 'ไม่มีผู้ใช้ รพ.สต. นี้ที่ผูก LINE' };
  const blk = settingsBlock(await lineSettings(), 'staff');
  if (blk) return { sent: 0, skipped: staff.length, blocked: blk };
  const items = (r.items || []).filter(i => Number(i.returnQty) > 0);
  const short = items.filter(i => Number(i.received_qty || 0) < Number(i.returnQty) - 1e-9);
  const text = [
    `📦 คลังยาตรวจรับใบคืนยาแล้ว: ${RET_STATUS[r.status]}`,
    `${r.hospital_name || hid} · ใบ ${r.id || docId}`,
    `ส่ง ${items.length} รายการ ${thb(r.totalValue)} บาท · รับจริง ${thb(r.received_value)} บาท`,
    ...(short.length ? [``, `รายการที่รับไม่ครบ:`, ...short.slice(0, 10).map(i => `• ${i.name} Lot ${i.lotNo || '-'} ส่ง ${Number(i.returnQty)} รับ ${Number(i.received_qty || 0)} → ${i.shortfall_action === 'lost' ? 'ไม่คืนยอด' : 'คืนยอดเข้าคลังของ รพ.สต.'}`), `ชี้แจงได้ที่ เว็บ → คืนยา → ประวัติส่งคืน`] : []),
    r.receive_note ? `หมายเหตุ: ${r.receive_note}` : '',
    `${SITE()}/app.html`
  ].filter(x => x !== '' || true).filter((x, i, a) => !(x === '' && (i === 0 || a[i - 1] === ''))).join('\n');
  const quota = await quotaStatus();
  let sent = 0, skipped = 0;
  for (const u of staff) { const res = await pushText(u.line_user_id, text, { audience: 'staff', type: 'return_received', uid: u.id, name: u.name, quota }); if (res.ok) sent++; else skipped++; }
  if (sent) await fsPatch('stock_returns/' + docId, { line_return_notified_at: new Date().toISOString(), line_return_notified_by: admin.name || admin.uid });
  return { sent, skipped, text };
}

async function notifyRejected(reqId, admin) {
  const r = await fsGet('requisitions/' + reqId);
  if (!r) throw Object.assign(new Error('ไม่พบใบเบิก'), { status: 404 });
  if (r.status !== 'Rejected') return { sent: 0, skipped: 0, note: 'ใบไม่ได้อยู่ในสถานะส่งกลับ' };
  const hid = String(r.hospitalId || '');
  const hosp = (await fsGet('master_hospitals/' + hid)) || {};
  const staff = (await fsQuery('users', [['hospital_id', 'EQUAL', hid]])).filter(u => u.line_user_id && !isAdminRole(u.role) && u.status !== 'Inactive');
  if (!staff.length) return { sent: 0, skipped: 0, note: 'ไม่มีผู้ใช้ รพ.สต. นี้ที่ผูก LINE' };
  const text = [
    `↩️ ใบเบิกถูกส่งกลับให้แก้ไข`,
    `${hosp.hospital_name || hid} · รอบบิล ${roundText(r)}`,
    `เหตุผล: ${r.reject_reason_text || r.reject_reason || 'ไม่ระบุ'}`,
    r.reject_note ? `หมายเหตุ: ${r.reject_note}` : '',
    ``,
    `แก้ไขแล้วส่งใหม่ที่ เว็บ → เบิกยา / เติมยา`,
    `${SITE()}/app.html`
  ].filter((x, i) => x !== '' || i === 4).join('\n');
  const quota = await quotaStatus();
  let sent = 0, skipped = 0;
  for (const u of staff) { const res = await pushText(u.line_user_id, text, { audience: 'staff', type: 'rejected', uid: u.id, name: u.name, quota }); if (res.ok) sent++; else skipped++; }
  if (sent) await fsPatch('requisitions/' + reqId, { line_rejected_notified_at: new Date().toISOString(), line_rejected_by: admin.name || admin.uid });
  return { sent, skipped, text };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  try {
    const body = await readJson(req);
    const user = await verifyUser(body.idToken);
    const admin = isAdminRole(user.role);
    switch (body.action) {
      case 'status': {
        if (!admin) return res.status(403).json({ ok: false, error: 'admin only' });
        const [quota, state, settings] = await Promise.all([quotaStatus(), fsGet('line_meta/state'), lineSettings()]);
        return res.status(200).json({ ok: true, quota, state: state || {}, settings });
      }
      case 'settings': {
        if (!admin) return res.status(403).json({ ok: false, error: 'admin only' });
        const b = body.settings || {}, okHm = v => /^\d{2}:\d{2}$/.test(String(v || ''));
        const next = { staff_enabled: b.staff_enabled !== false, admin_enabled: b.admin_enabled !== false, work_hours_only: !!b.work_hours_only,
          work_start: okHm(b.work_start) ? b.work_start : '08:30', work_end: okHm(b.work_end) ? b.work_end : '16:30',
          updated_by: user.name || user.uid, updated_at: { __ts: new Date().toISOString() } };
        await fsSet('line_meta/settings', next, true);
        return res.status(200).json({ ok: true, settings: next });
      }
      case 'test': {
        if (!user.line_user_id) return res.status(400).json({ ok: false, error: 'บัญชีนี้ยังไม่ได้ผูก LINE' });
        const r = await pushText(user.line_user_id, `ทดสอบการแจ้งเตือนจาก Sawee Rxfill\nถึง ${user.name || ''} — ได้รับข้อความนี้แสดงว่าเชื่อมต่อเรียบร้อย\n${SITE()}`, { audience: 'test', type: 'test', uid: user.uid, name: user.name });
        return res.status(200).json({ ok: r.ok, ...r });
      }
      case 'dispensed': {
        if (!admin) return res.status(403).json({ ok: false, error: 'admin only' });
        if (!body.reqId) return res.status(400).json({ ok: false, error: 'reqId required' });
        return res.status(200).json({ ok: true, ...(await notifyDispensed(String(body.reqId), user)) });
      }
      case 'return_received': {
        if (!admin) return res.status(403).json({ ok: false, error: 'admin only' });
        if (!body.returnDocId) return res.status(400).json({ ok: false, error: 'returnDocId required' });
        return res.status(200).json({ ok: true, ...(await notifyReturnReceived(String(body.returnDocId), user)) });
      }
      case 'rejected': {
        if (!admin) return res.status(403).json({ ok: false, error: 'admin only' });
        if (!body.reqId) return res.status(400).json({ ok: false, error: 'reqId required' });
        return res.status(200).json({ ok: true, ...(await notifyRejected(String(body.reqId), user)) });
      }
      case 'unlink': {
        if (!admin) return res.status(403).json({ ok: false, error: 'admin only' });
        if (!body.uid) return res.status(400).json({ ok: false, error: 'uid required' });
        await fsPatch('users/' + body.uid, { line_user_id: '', line_display_name: '', line_unlinked_at: new Date().toISOString(), updated_at: { __ts: new Date().toISOString() } });
        return res.status(200).json({ ok: true });
      }
      default: return res.status(400).json({ ok: false, error: 'unknown action' });
    }
  } catch (e) {
    console.error('[line-notify]', e);
    return res.status(e.status || 500).json({ ok: false, error: e.message });
  }
};
