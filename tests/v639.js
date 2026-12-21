// v6.39 เฟส A นับยาตั้งต้น: หน้านับ (หลาย Lot/ไม่มียา/วัคซีน) · ยืนยัน = ปิดล็อตเดิม + ล็อต INIT + เครดิต = ยอดนับ
// · บล็อกเบิกรอบ 4/2570 จนนับเสร็จ (แอดมินยกเว้นได้) · ใบรอบ 1/2027 ใช้ยอดนับเป็นคงเหลือจริง (+ใบ ฉ หลังนับ) · แปลงใบ ฉ ยาไม่อยู่ใน par ได้
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),vm=require('vm'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
// ---- unit (shared.js) ----
{
  const stub=()=>new Proxy(function(){},{get:(t,k)=>k==='apps'?[1]:k===Symbol.toPrimitive?()=>'':stub(),apply:()=>stub()});
  const sb={console:{log(){},warn(){},error(){}},firebase:stub(),localStorage:{getItem:()=>null,setItem(){}},document:stub(),navigator:stub(),location:stub(),setTimeout,Date,Math,JSON,Intl};
  sb.addEventListener=()=>{};sb.window=sb;vm.createContext(sb);
  vm.runInContext(fs.readFileSync(DIR+'/shared.js','utf8')+';this.__x={parseExpInput,formatExpYmd,initialCountDrugState,initialCountDrugQty,initialCountProgress,initialCountDone,initialCountCoversUsage,initialCountRequiredFor,initialCountUsageEnd};',sb);
  const X=sb.__x;
  check('EXP dd/mm/yyyy',X.parseExpInput('31/12/2027')==='20271231');
  check('EXP พ.ศ.',X.parseExpInput('31/12/2570')==='20271231');
  check('EXP mm/yy = สิ้นเดือน',X.parseExpInput('02/28')==='20280229',X.parseExpInput('02/28'));
  check('EXP yyyy-mm-dd / YYYYMMDD',X.parseExpInput('2027-06-30')==='20270630'&&X.parseExpInput('20270630')==='20270630');
  check('EXP ผิด = ว่าง',X.parseExpInput('32/13/2027')===''&&X.parseExpInput('abc')==='');
  check('formatExp',X.formatExpYmd('20271231')==='31/12/2027');
  check('state todo',X.initialCountDrugState(undefined)==='todo'&&X.initialCountDrugState({lots:[]})==='todo');
  check('state none',X.initialCountDrugState({state:'none'})==='none'&&X.initialCountDrugQty({state:'none',lots:[{expiry:'20271231',qty:5}]})===0);
  check('state incomplete (ไม่มี EXP)',X.initialCountDrugState({lots:[{lot_no:'A',expiry:'',qty:5}]})==='incomplete');
  check('state counted + รวมหลาย lot (Lot ไม่บังคับ)',X.initialCountDrugState({lots:[{expiry:'20271231',qty:5},{lot_no:'B',expiry:'20280101',qty:10}]})==='counted'&&X.initialCountDrugQty({lots:[{expiry:'20271231',qty:5},{lot_no:'B',expiry:'20280101',qty:10}]})===15);
  const pr=X.initialCountProgress({items:{A:{state:'none'},B:{lots:[{expiry:'20271231',qty:1}]},C:{lots:[{expiry:'',qty:1}]}}},['A','B','C','D']);
  check('progress',pr.total===4&&pr.done===2&&pr.incomplete===1&&pr.todo===1&&!pr.complete,JSON.stringify(pr));
  check('done: Completed / exempt',X.initialCountDone({status:'Completed'})&&X.initialCountDone({exempt:true})&&!X.initialCountDone({status:'InProgress'})&&!X.initialCountDone(null));
  check('required ตั้งแต่ 1/2027',X.initialCountRequiredFor(1,2027)&&!X.initialCountRequiredFor(12,2026));
  check('usage end รอบ 1/2027 = 2026-12-20',X.initialCountUsageEnd(1,2027)==='2026-12-20');
  check('covers usage: นับหลัง 20 ธ.ค.',X.initialCountCoversUsage({status:'Completed',count_ymd:'2026-12-21'},1,2027)&&!X.initialCountCoversUsage({status:'Completed',count_ymd:'2026-12-19'},1,2027)&&!X.initialCountCoversUsage({status:'InProgress',count_ymd:'2026-12-21'},1,2027));
  check('covers usage: รอบถัดไปไม่ข้ามยอดใช้',!X.initialCountCoversUsage({status:'Completed',count_ymd:'2026-12-21'},2,2027));
}
// ---- UI ----
const { chromium } = require(G+'/playwright');
const base={
  master_drugs:{D1:{drug_id:'D1',drug_name:'Paracetamol',unit_id:'U1',type:'1',price:50,pack_size:100,status:'Active'},D2:{drug_id:'D2',drug_name:'Amoxicillin',unit_id:'U1',type:'1',price:80,pack_size:100,status:'Active'},
    D3:{drug_id:'D3',drug_name:'ORS',unit_id:'U1',type:'1',price:5,pack_size:50,status:'Active'},D4:{drug_id:'D4',drug_name:'Urine cup',unit_id:'U1',type:'2',price:100,pack_size:100,status:'Active'},
    D9:{drug_id:'D9',drug_name:'Cetirizine',unit_id:'U1',type:'1',price:10,pack_size:10,status:'Active'},V1:{drug_id:'V1',drug_name:'Vaccine dT',unit_id:'U1',type:'6',price:30,pack_size:10,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_depts:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.ทดสอบ'}},
  config_par:{p1:{hospital_id:'H1',drug_id:'D1',par_qty:1500},p2:{hospital_id:'H1',drug_id:'D2',par_qty:300}},
  current_excess:{'H1_D1':{hospital_id:'H1',drug_id:'D1',excess_balance:50}},
  vmi_virtual_lots:{OLD1:{hospital_id:'H1',drug_id:'D1',lot_no:'OLD',expiry:'20270101',remaining_qty:50,initial_qty:100,active:true,source_type:'INVS_RECEIPT',created_at:'2026-11-01T00:00:00Z'}},
  users:{h1:{name:'จนท ทดสอบ',role:'hospital',hospital_id:'H1',email:'h@x',line_user_id:'x'},a1:{name:'แอดมิน',role:'admin',email:'a@x',line_user_id:'x'}}};
const it=(id,name,disp,extra)=>Object.assign({drugId:id,name,unit:'เม็ด',packSize:100,price:50,type:'1',usage:0,prevExcess:0,dispenseQty:disp,finalRequestedQty:disp},extra||{});
const R12={hospitalId:'H1',month:12,year:2026,status:'Completed',created_by_uid:'h1',created_at:'2026-11-25T03:00:00Z',approved_at:'2026-12-01T03:00:00Z',items:[it('D1','Paracetamol',100),it('D3','ORS',50)]};
const newPage=async(b,uid,extra,when)=>{ fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid},collections:Object.assign({},base,extra||{})})+';');
  const p=await (await b.newContext({viewport:{width:1500,height:950}})).newPage(); await p.clock.install({time:new Date(when||'2026-12-22T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route('http://127.0.0.1/**', r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600); await p.evaluate(()=>{ window.print=()=>{}; });
  if(await p.isVisible('#director-modal')) await p.click('#director-modal button:has-text("ไว้ทีหลัง")');
  return {p,errs}; };
const confirmDialog=async(p,text)=>{ await p.waitForTimeout(300); await p.locator(`.fixed button:has-text("${text}")`).last().click(); };
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  // 1) บล็อกเบิกรอบ 4/2570 ก่อนนับ
  {
    const {p,errs}=await newPage(b,'h1',{requisitions:{R12}});
    check('แบนเนอร์บนแดชบอร์ด',await p.isVisible('#init-count-banner'));
    await p.click('text=เบิกยา / เติมยา'); await p.waitForTimeout(800);
    const rp=await p.$('#rpst-round-go'); if(rp){ await p.click('[role=radio]'); await p.click('#rpst-round-go'); await p.waitForTimeout(600); }
    check('เบิกรอบ 1/2027 ถูกบล็อก',await p.isVisible('#init-count-block'));
    await p.click('#init-count-go'); await p.waitForTimeout(1000);
    check('ไปหน้านับ',await p.isVisible('#init-count-start'));
    await p.click('#init-count-start'); await confirmDialog(p,'เริ่มนับ'); await p.waitForTimeout(800);
    const ids=await p.$$eval('[id^=ic-row-]',els=>els.map(e=>e.id.replace('ic-row-','')));
    check('รายการ = par + เคยเบิก + วัคซีน (ไม่รวมยาอื่น)',['D1','D2','D3','V1'].every(x=>ids.includes(x))&&!ids.includes('D9')&&!ids.includes('D4'),ids.join(','));
    check('ปุ่มยืนยันยังกดไม่ได้',await p.isDisabled('#init-count-apply'));
    // D1: 2 lot (เลือก Lot เดิมได้ · EXP พ.ศ.)
    const r1=p.locator('#ic-row-D1');
    await r1.locator('.ic-lot-no').first().fill('L1'); await r1.locator('.ic-exp').first().fill('31/12/2570'); await r1.locator('.ic-qty').first().fill('435');
    await r1.locator('.ic-add-lot').click(); await p.waitForTimeout(200);
    await r1.locator('.ic-exp').nth(1).fill('06/28'); await r1.locator('.ic-qty').nth(1).fill('20');
    check('D1 นับแล้ว รวม 455',(await r1.getAttribute('data-state'))==='counted'&&(await r1.innerText()).includes('4(55)'),(await r1.innerText()).replace(/\s+/g,' ').slice(0,160));
    await p.locator('#ic-row-D2 .ic-none').click();
    await p.locator('#ic-row-D3 .ic-exp').first().fill('31/03/2028'); await p.locator('#ic-row-D3 .ic-qty').first().fill('60');
    await p.locator('#ic-row-V1 .ic-exp').first().fill('20271130'); await p.locator('#ic-row-V1 .ic-qty').first().fill('');
    check('V1 กรอกไม่ครบ',(await p.getAttribute('#ic-row-V1','data-state'))==='incomplete');
    await p.locator('#ic-row-V1 .ic-qty').first().fill('8');
    // เพิ่มยาที่ไม่อยู่ในรายการ
    await p.fill('#init-count-add','Ceti'); await p.waitForTimeout(200); await p.click('.init-add-opt'); await p.waitForTimeout(300);
    await p.locator('#ic-row-D9 .ic-exp').first().fill('31/01/2028'); await p.locator('#ic-row-D9 .ic-qty').first().fill('30');
    await p.waitForTimeout(1500);
    const doc=await p.evaluate(()=>window.__STORE.vmi_initial_counts.get('H1'));
    check('บันทึกอัตโนมัติรายยา',doc&&doc.status==='InProgress'&&doc.items.D1&&doc.items.D1.lots.length===2&&doc.items.D2.state==='none'&&doc.items.D9&&doc.items.D9.added===true,JSON.stringify(doc&&doc.items).slice(0,300));
    check('EXP เก็บเป็น YYYYMMDD',doc.items.D1.lots[0].expiry==='20271231'&&doc.items.D1.lots[1].expiry==='20280630',JSON.stringify(doc.items.D1.lots));
    check('ปุ่มยืนยันกดได้เมื่อครบ',!(await p.isDisabled('#init-count-apply')));
    await p.fill('#init-count-ymd','2026-12-21');
    // v6.44.1 จำลอง rules จริง: รพ.สต. อ่าน vmi_stock_counts ที่ยังไม่มีไม่ได้ (Missing or insufficient permissions)
    await p.evaluate(()=>{ const oc=db.collection.bind(db); db.collection=function(n){ const c=oc(n); if(n!=='vmi_stock_counts') return c; const od=c.doc.bind(c); c.doc=function(id){ const r=od(id); r.get=()=>Promise.reject(new Error('Missing or insufficient permissions.')); return r; }; return c; }; });
    await p.click('#init-count-apply'); await confirmDialog(p,'ยืนยันนับเสร็จ'); await p.waitForTimeout(2000);
    const st=await p.evaluate(()=>({doc:window.__STORE.vmi_initial_counts.get('H1'),lots:[...window.__STORE.vmi_virtual_lots.entries()],ex:Object.fromEntries([...window.__STORE.current_excess.entries()].map(([k,v])=>[k,v.excess_balance])),
      counts:[...window.__STORE.vmi_stock_counts.values()],ev:[...window.__STORE.vmi_stock_events.values()],audit:[...window.__STORE.audit_logs.values()].map(a=>a.action)}));
    check('สถานะ Completed + วันที่นับ',st.doc.status==='Completed'&&st.doc.count_ymd==='2026-12-21'&&st.doc.summary&&st.doc.summary.lots===5,JSON.stringify(st.doc.summary));
    const old=st.lots.find(([k])=>k==='OLD1')[1];
    check('ปิดล็อตเดิม (ไม่ลบ)',old.remaining_qty===0&&old.active===false);
    const init=st.lots.filter(([,l])=>l.source_type==='INITIAL_COUNT');
    check('ล็อต INIT 5 ล็อต',init.length===5&&(init.find(([,l])=>l.drug_id==='D1'&&l.lot_no==='L1')||[])[1]?.remaining_qty===435,init.map(([,l])=>l.drug_id+':'+l.remaining_qty).join(','));
    check('เครดิต = ยอดนับ',st.ex.H1_D1===455&&st.ex.H1_D2===0&&st.ex.H1_D3===60&&st.ex.H1_V1===8&&st.ex.H1_D9===30,JSON.stringify(st.ex));
    check('vmi_stock_counts INITIAL',st.counts.length===1&&st.counts[0].kind==='INITIAL'&&st.counts[0].count_date==='2026-12-21');
    check('เหตุการณ์ปิด/เปิดล็อต',st.ev.filter(e=>e.source==='INITIAL_COUNT_RESET').length===1&&st.ev.filter(e=>e.source==='INITIAL_COUNT').length===5);
    check('audit start/complete',st.audit.includes('INITIAL_COUNT_START')&&st.audit.includes('INITIAL_COUNT_COMPLETE'),st.audit.join(','));
    check('แสดงนับเสร็จ',await p.isVisible('#init-count-done'));
    // กดซ้ำ (เรียก apply อีกครั้งไม่ได้ เพราะ Completed) — ล็อตไม่เพิ่ม
    check('hospital count: no errors',!errs.length,errs.join(' | '));
  }
  // 2) ใบรอบ 1/2027 หลังนับ: คงเหลือจริง = ยอดนับ + ใบ ฉ หลังนับ · ยาใบ ฉ นอก par เพิ่มเป็นรายการใหม่ · ไม่ตัดยอดใช้ รบ.301
  {
    const INIT={hospital_id:'H1',status:'Completed',count_id:'INIT1',count_ymd:'2026-12-21',completed_at:'2026-12-21T09:00:00Z',items:{D1:{lots:[{lot_no:'L1',expiry:'20271231',qty:435}]},D2:{state:'none',lots:[]}}};
    const EM={hospitalId:'H1',status:'Approved',form_date:'2026-12-22',merged_req_id:'',created_by_uid:'h1',items:[{drugId:'D1',qty:20,name:'Paracetamol'},{drugId:'D4',qty:100,name:'Urine cup'}]};
    const {p,errs}=await newPage(b,'h1',{requisitions:{R12},vmi_initial_counts:{H1:INIT},rpst_emergency:{E1:EM}},'2026-12-23T10:00:00');
    check('ไม่มีแบนเนอร์หลังนับเสร็จ',!(await p.isVisible('#init-count-banner')));
    await p.click('text=เบิกยา / เติมยา'); await p.waitForTimeout(800);
    const rp=await p.$('#rpst-round-go'); if(rp){ await p.click('[role=radio]'); await p.click('#rpst-round-go'); await p.waitForTimeout(600); }
    await p.waitForTimeout(800);
    check('ไม่ถูกบล็อก',!(await p.isVisible('#init-count-block')));
    check('หมายเหตุใช้ยอดนับตั้งต้น',await p.isVisible('#init-count-base-note'));
    const sc=await p.$('button:has-text("แสดงวิธีคำนวณ")'); if(sc){ await sc.click(); await p.waitForTimeout(300); }
    const t1=(await p.innerText('#req-row-D1')).replace(/\s+/g,' ');
    check('D1 คงเหลือจริง = 435 + ใบ ฉ 20',t1.includes('นับได้ 4(55)'),t1.slice(0,260));
    check('ยาใบ ฉ นอก par เพิ่มเป็นรายการใหม่',await p.isVisible('#req-row-D4'));
    check('rpst req: no errors',!errs.length,errs.join(' | '));
  }
  // 3) แปลงเป็นใบ ฉ: ยาไม่อยู่ใน par (Active) ผ่าน
  {
    const REQ={hospitalId:'H1',month:1,year:2027,status:'Pending',created_by_uid:'h1',created_by_name:'จนท ทดสอบ',submitted_at:'2026-12-15T03:00:00Z',created_at:'2026-12-15T03:00:00Z',items:[it('D4','Urine cup',100,{type:'2'})]};
    const {p,errs}=await newPage(b,'a1',{requisitions:{'REQ-H1-2027-01':REQ}},'2026-12-16T10:00:00');
    await p.click('text=REQ-H1-2027-01'); await p.waitForTimeout(800);
    await p.click('#req-convert-em'); await p.waitForTimeout(500);
    await p.fill('#convert-em-reason','ของหมดก่อนรอบ'); await p.click('#convert-em-go'); await p.waitForTimeout(1200);
    const em=await p.evaluate(()=>[...window.__STORE.rpst_emergency.values()]);
    check('แปลงใบ ฉ ยานอก par ได้',em.length===1&&em[0].items[0].drugId==='D4',JSON.stringify(em).slice(0,200));
    check('convert: no errors',!errs.length,errs.join(' | '));
  }
  // 4) แอดมินยกเว้น
  {
    const {p,errs}=await newPage(b,'a1',{},'2026-12-22T10:00:00');
    await p.click('text=สถานะตรวจนับ รพ.สต.'); await p.waitForTimeout(1000);
    check('กล่องนับยาตั้งต้นแอดมิน',await p.isVisible('#init-count-admin'));
    await p.click('.init-exempt-btn'); await p.waitForTimeout(300);
    const cf=p.locator('.fixed button:has-text("ยกเว้น")'); if(await cf.count()) { await cf.last().click(); }
    await p.waitForTimeout(800);
    const d=await p.evaluate(()=>window.__STORE.vmi_initial_counts.get('H1'));
    check('ยกเว้นแล้ว',d&&d.exempt===true,JSON.stringify(d));
    check('admin: no errors',!errs.length,errs.join(' | '));
  }
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
