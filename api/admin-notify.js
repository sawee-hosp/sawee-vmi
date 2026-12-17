// Sawee Rxfill — แจ้งเตือนแอดมินผ่าน ntfy (v6.41) : POST { idToken, collection, id }
// เว็บเรียกหลังบันทึกสำเร็จ → เซิร์ฟเวอร์อ่านเอกสารจริงจาก Firestore ตรวจว่าเป็นของผู้เรียก แล้วสร้างข้อความเอง (ไม่เชื่อข้อความจากเว็บ)
// - การกระทำของแอดมินไม่แจ้ง · ข้อความไม่มีข้อมูลผู้ป่วย (ชื่อหน่วย เลขใบ จำนวนรายการ มูลค่า เท่านั้น)
// - กันแจ้งซ้ำ: ntfy_logs/{key} (key = collection__id__สถานะ__เวลาส่ง) มีแล้วไม่ส่งซ้ำ
// env: NTFY_TOPIC (จำเป็น · ตั้งชื่อลับเดายาก), NTFY_SERVER (ค่าเริ่มต้น https://ntfy.sh), NTFY_TOKEN (ไม่บังคับ · server ที่ล็อกสิทธิ์)
const { env, SITE, fsGet, fsSet, verifyUser, isAdminRole, readJson, thb, nowTs } = require('./_lib/core');

const roundText = (r) => {
  const m = Number(r.month), y = Number(r.year); if (!m || !y) return '-';
  return String(m >= 10 ? m - 9 : m + 3).padStart(2, '0') + '/' + (m >= 10 ? y + 544 : y + 543);
};
const tsKey = (v) => String(v || '').replace(/[^0-9]/g, '').slice(0, 14);
const n = (v) => Number(v) || 0;
const itemsValue = (items) => (items || []).reduce((s, it) => s + (n(it.price) / Math.max(1, n(it.packSize) || 1)) * (n(it.dispenseQty) + n(it.emergencyQty)), 0);

// collection → ตรวจเจ้าของ + สร้างข้อความ
const BUILDERS = {
  async requisitions(d, user) {
    if (String(d.hospitalId) !== String(user.hospital_id)) return null;
    if (d.status !== 'Pending') return { skip: 'status ' + d.status };
    if (!d.hospital_name) d.hospital_name = ((await fsGet('master_hospitals/' + d.hospitalId)) || {}).hospital_name || '';
    const items = (d.items || []).filter(it => String(it.type) !== '6');
    const rb = d.rb301_review === 'pending' ? ' · ⚠ รบ.301 รอตรวจ' : '';
    return { key: tsKey(d.submitted_at || d.updated_at), title: `ใบเบิก รพ.สต. ใหม่ · ${d.hospital_name || d.hospitalId}`, priority: 4, tags: ['clipboard'],
      message: `${d.hospital_name || d.hospitalId} รอบบิล ${roundText(d)}\n${items.length} รายการ · ประมาณ ${thb(itemsValue(items))} บาท${rb}\nตรวจไฟล์ รบ.301 ก่อนจัดยา${d.excel_url ? '\nไฟล์: ' + d.excel_url : ''}`,
      click: `${SITE()}/app.html` };
  },
  async rpst_emergency(d, user) {
    if (String(d.hospitalId) !== String(user.hospital_id)) return null;
    if (d.status !== 'Approved') return { skip: 'status ' + d.status };
    const hosp = (await fsGet('master_hospitals/' + d.hospitalId)) || {};
    return { key: tsKey(d.created_at), title: `ใบ ฉ (เบิกฉุกเฉิน) · ${hosp.hospital_name || d.hospitalId}`, priority: 5, tags: ['rotating_light'],
      message: `${hosp.hospital_name || d.hospitalId} วันที่ ${d.form_date || '-'}\n${(d.items || []).length} รายการ${d.reason ? '\nเหตุผล: ' + String(d.reason).slice(0, 120) : ''}`, click: `${SITE()}/app.html` };
  },
  async stock_returns(d, user) {
    if (String(d.hospital_id) !== String(user.hospital_id)) return null;
    if (d.status !== 'Submitted') return { skip: 'status ' + d.status };
    return { key: tsKey(d.created_at), title: `ใบคืนยา · ${d.hospital_name || d.hospital_id}`, priority: 3, tags: ['package'],
      message: `${d.hospital_name || d.hospital_id}\n${(d.items || []).filter(i => n(i.returnQty) > 0).length} รายการ · ${thb(d.totalValue)} บาท\nรอตรวจรับที่ เมนู รับคืนยา รพ.สต.`, click: `${SITE()}/app.html` };
  },
  async drug_shortages(d, user) {
    if (String(d.hospitalId) !== String(user.hospital_id)) return null;
    if (d.status !== 'Active') return { skip: 'status ' + d.status };
    return { key: tsKey(d.created_at), title: `บันทึกยาขาด · ${d.hospital_name || d.hospitalId}`, priority: 4, tags: ['warning'],
      message: `${d.hospital_name || d.hospitalId}: ${d.drug_name || d.drugId}\nขาด ${n(d.days_short)} วัน ตั้งแต่ ${d.start_ymd || '-'}`, click: `${SITE()}/app.html` };
  },
  async vmi_initial_counts(d, user, id) {
    if (String(id) !== String(user.hospital_id)) return null;
    if (d.status !== 'Completed') return { skip: 'status ' + d.status };
    const hosp = (await fsGet('master_hospitals/' + id)) || {};
    const s = d.summary || {};
    return { key: tsKey(d.completed_at), title: `นับยาตั้งต้นเสร็จ · ${hosp.hospital_name || id}`, priority: 3, tags: ['white_check_mark'],
      message: `${hosp.hospital_name || id} วันที่นับ ${d.count_ymd || '-'}\n${n(s.drugs)} รายการ · ${n(s.lots)} Lot · มูลค่า ≈ ${thb(s.value)} บาท`, click: `${SITE()}/app.html` };
  },
  async internal_requisitions(d, user) {
    if (!user.dept_id || String(d.deptId) !== String(user.dept_id)) return null;
    if (d.status !== 'Pending') return { skip: 'status ' + d.status };
    const ph = d.kind === 'pharmacy';
    return { key: tsKey(d.submitted_at || d.updated_at || d.created_at), title: `ใบเบิก${ph ? 'ห้องยา' : 'หน่วยงาน'} · ${d.dept_name || d.deptId}`, priority: 3, tags: ['clipboard'],
      message: `${d.dept_name || d.deptId}${d.round_no ? ' รอบที่ ' + d.round_no : ''}\n${(d.items || []).filter(i => n(i.dispenseQty ?? i.requestQty) > 0).length} รายการ · ${thb(d.total_value)} บาท`, click: `${SITE()}/app.html` };
  },
  async internal_urgent(d, user) {
    if (!user.dept_id || String(d.deptId) !== String(user.dept_id)) return null;
    if (d.status !== 'Active') return { skip: 'status ' + d.status };
    return { key: tsKey(d.created_at), title: `ใบเบิกด่วน · ${d.dept_name || d.deptId}`, priority: 4, tags: ['zap'],
      message: `${d.dept_name || d.deptId}\n${(d.items || []).length} รายการ`, click: `${SITE()}/app.html` };
  }
};

async function sendNtfy(msg) {
  const server = (env('NTFY_SERVER') || 'https://ntfy.sh').replace(/\/+$/, '');
  const headers = { 'Content-Type': 'application/json' };
  if (env('NTFY_TOKEN')) headers.Authorization = 'Bearer ' + env('NTFY_TOKEN');
  const r = await fetch(server + '/', { method: 'POST', headers, body: JSON.stringify({ topic: env('NTFY_TOPIC'), title: msg.title, message: msg.message, priority: msg.priority || 3, tags: msg.tags || [], click: msg.click || undefined }) });
  if (!r.ok) throw new Error('ntfy ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  try {
    const body = await readJson(req);
    if (!env('NTFY_TOPIC')) return res.status(200).json({ ok: true, skipped: 'no_topic' });
    const user = await verifyUser(body.idToken);
    if (isAdminRole(user.role)) return res.status(200).json({ ok: true, skipped: 'admin' });
    const col = String(body.collection || ''), id = String(body.id || '');
    const build = BUILDERS[col];
    if (!build || !id || /[\/]/.test(id)) return res.status(400).json({ ok: false, error: 'collection/id ไม่ถูกต้อง' });
    const d = await fsGet(col + '/' + id);
    if (!d) return res.status(404).json({ ok: false, error: 'ไม่พบเอกสาร' });
    const msg = await build(d, user, id);
    if (!msg) return res.status(403).json({ ok: false, error: 'ไม่ใช่เอกสารของผู้ใช้นี้' });
    if (msg.skip) return res.status(200).json({ ok: true, skipped: msg.skip });
    const logKey = `${col}__${id}__${msg.key || 'x'}`.replace(/[^A-Za-z0-9_\-]/g, '_').slice(0, 300);
    if (await fsGet('ntfy_logs/' + logKey)) return res.status(200).json({ ok: true, skipped: 'duplicate' });
    await sendNtfy(msg);
    await fsSet('ntfy_logs/' + logKey, { collection: col, doc_id: id, title: msg.title, by_uid: user.uid, at: nowTs() });
    return res.status(200).json({ ok: true, sent: true });
  } catch (e) {
    console.error('[admin-notify]', e);
    return res.status(e.status || 500).json({ ok: false, error: e.message });
  }
};
