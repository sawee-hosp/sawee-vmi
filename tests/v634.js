// v6.34: รับคืนยา รพ.สต. — Submitted → ตรวจรับราย Lot / รับไม่ครบ / ไม่รับ / ยกเลิก / เปิดกลับ · ปรับ lot+เครดิตตามส่วนต่าง (ไม่ซ้ำ)
const G=require('child_process').execSync('npm root -g').toString().trim();
const { chromium } = require(G+'/playwright'); const fs=require('fs'),vm=require('vm'),path=require('path'); const DIR=__dirname;
const res=[]; const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
const ymd=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');};
// ---- unit ----
{
  const stub=()=>new Proxy(function(){},{get:(t,k)=>k==='apps'?[1]:k===Symbol.toPrimitive?()=>'':stub(),apply:()=>stub()});
  const sb={console:{log(){},warn(){},error(){}},firebase:stub(),localStorage:{getItem:()=>null,setItem(){}},document:stub(),navigator:stub(),location:stub(),setTimeout,Date,Math,JSON,Intl};
  sb.addEventListener=()=>{};sb.window=sb;vm.createContext(sb);
  vm.runInContext(fs.readFileSync(DIR+'/shared.js','utf8')+';this.__x={returnLineTarget,returnStatusFromLines,returnReceiveErrors,buildReturnFormHtml};',sb);
  const X=sb.__x; const L={lotDocId:'L1',returnQty:100,received_qty:60,shortfall_action:'restore',name:'A'};
  check('Submitted ตัดเต็ม',X.returnLineTarget(L,'Submitted')===100);
  check('รับ 60 คืนยอด 40',X.returnLineTarget(L,'Partial')===60);
  check('สูญหาย ไม่คืนยอด',X.returnLineTarget({...L,shortfall_action:'lost'},'Partial')===100);
  check('ยกเลิก คืนทั้งหมด',X.returnLineTarget(L,'Cancelled')===0);
  check('เพิ่มเองไม่จับคู่ ไม่กระทบ',X.returnLineTarget({returnQty:5,received_qty:5,manual:true,manual_mode:'none'},'Received')===0);
  check('สถานะ',X.returnStatusFromLines([L])==='Partial'&&X.returnStatusFromLines([{...L,received_qty:100}])==='Received'&&X.returnStatusFromLines([{...L,received_qty:0}])==='Rejected');
  check('lost ต้องมีเหตุผล',X.returnReceiveErrors([{...L,shortfall_action:'lost'}]).length===1);
  const h=X.buildReturnFormHtml({id:'R1',hospital_name:'H',status:'Partial',received_value:30,items:[{...L,unit:'x',packSize:1,price:1,condition:'good',disposition:'stock'}]});
  check('ใบพิมพ์มีผลตรวจรับ',h.includes('ผลการตรวจรับ: รับไม่ครบ')&&h.includes('คืนยอดให้ รพ.สต.'));
  check('ใบเดิมไม่มีส่วนตรวจรับ',!X.buildReturnFormHtml({id:'R0',items:[L],status:'Completed'}).includes('ผลการตรวจรับ'));
}
const base=()=>({
  master_drugs:{D1:{drug_id:'D1',drug_name:'Para',unit_id:'U1',pack_size:100,price:50,type:'1'},D2:{drug_id:'D2',drug_name:'Amox',unit_id:'U1',pack_size:1,price:2,type:'1'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'}},master_depts:{},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.ทุ่งระยะ',invs_dept_id:'13'}},
  users:{h1:{name:'จนท',role:'hospital',hospital_id:'H1',email:'h@x',position:'นักวิชาการ',line_user_id:'x'},a1:{name:'แอดมิน',role:'admin',email:'a@x',line_user_id:'x'}},
  vmi_virtual_lots:{L1:{hospital_id:'H1',drug_id:'D1',lot_no:'A100',expiry:ymd(20),remaining_qty:300},L2:{hospital_id:'H1',drug_id:'D1',lot_no:'A200',expiry:ymd(400),remaining_qty:500}},
  current_excess:{H1_D1:{hospital_id:'H1',drug_id:'D1',excess_balance:800}}});
const newPage=async(b,uid,cols)=>{ fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid},collections:cols})+';');
  const p=await (await b.newContext({viewport:{width:1600,height:950}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1500); await p.evaluate(()=>{ window.print=()=>{}; }); return {p,errs}; };
const S=(p)=>p.evaluate(()=>({r:[...window.__STORE.stock_returns.entries()].map(([k,v])=>({_id:k,...v})), l1:window.__STORE.vmi_virtual_lots.get('L1').remaining_qty, cr:window.__STORE.current_excess.get('H1_D1').excess_balance,
  ev:[...(window.__STORE.vmi_stock_events||new Map()).values()].filter(e=>e.event_type==='STOCK_RETURN').length}));
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  // 1) รพ.สต. ส่งคืน = Submitted ตัด lot+เครดิต · ยกเลิกเอง = คืนยอด
  {
    const {p,errs}=await newPage(b,'h1',base());
    const nav=await p.$('button:has-text("คลังยา")'); if(nav){await nav.click(); await p.waitForTimeout(500);}
    await p.click('button:has-text("ตรวจนับ")').catch(()=>{}); await p.waitForTimeout(300);
    const rb=await p.$('button:has-text("คืนยา")'); if(rb){await rb.click(); await p.waitForTimeout(800);}
    await p.fill('input[placeholder="ยอดมีจริง"]','600'); await p.waitForTimeout(200);
    await p.click('#ret-submit'); await p.waitForTimeout(1500);
    let s=await S(p); const r=s.r[0]||{};
    check('ส่งคืน = Submitted',r.status==='Submitted',r.status);
    check('ตัด lot + เครดิต',s.l1===100&&s.cr===600,s.l1+' '+s.cr);
    check('บันทึก stock_out/credit_out',r.items&&r.items[0].stock_out===200&&r.items[0].credit_out===200);
    await p.click('button:has-text("ประวัติส่งคืนย้อนหลัง")'); await p.waitForTimeout(600);
    check('ประวัติแสดงสถานะรอรับ',(await p.innerText('body')).includes('ส่งคืนแล้ว รอรับ'));
    await p.click(`#ret-cancel-${r._id}`); await p.waitForTimeout(300); await p.click('button:has-text("ยกเลิกใบคืน")'); await p.waitForTimeout(1200);
    s=await S(p);
    check('รพ.สต. ยกเลิก = คืนยอด',s.r[0].status==='Cancelled'&&s.l1===300&&s.cr===800,s.r[0].status+' '+s.l1+' '+s.cr);
    check('hospital: no errors',!errs.length,errs.join(' | '));
  }
  // 2) แอดมินตรวจรับ / แก้ / ไม่รับ / เปิดกลับ
  {
    const cols=base(); cols.vmi_virtual_lots.L1.remaining_qty=100; cols.current_excess.H1_D1.excess_balance=600;
    cols.stock_returns={RD1:{id:'RET-1',hospital_id:'H1',hospital_name:'รพ.สต.ทุ่งระยะ',status:'Submitted',created_by:'จนท',created_by_uid:'h1',created_at:'2026-12-10T02:00:00Z',return_date:'2026-12-10',totalValue:102,
      items:[{drugId:'D1',name:'Para',unit:'เม็ด',packSize:100,price:50,lotDocId:'L1',lotNo:'A100',expiryDate:ymd(20),returnQty:200,reason:'near_expiry',manual:false,stock_out:200,credit_out:200,stock_lot_doc_id:'L1'},
             {drugId:'D2',name:'Amox',unit:'เม็ด',packSize:1,price:2,lotNo:'X9',expiryDate:'',returnQty:1,reason:'expired',manual:true}]},
      RD0:{id:'RET-0',hospital_id:'H1',hospital_name:'รพ.สต.ทุ่งระยะ',status:'Completed',created_at:'2026-11-01T02:00:00Z',totalValue:10,items:[{drugId:'D1',name:'Para',packSize:100,price:50,lotNo:'Z',returnQty:20}]}};
    const {p,errs}=await newPage(b,'a1',cols);
    if(await p.isVisible('#director-modal')) await p.click('#director-modal button:has-text("ไว้ทีหลัง")').catch(()=>{});
    check('ป้ายใบรอรับบนแดชบอร์ด',(await p.innerText('#return-pending-badge')).includes('1'));
    await p.click('#return-pending-badge'); await p.waitForTimeout(800);
    await p.click('#return-open-RD1'); await p.waitForTimeout(600);
    const row=(i)=>p.locator('#return-lines tbody tr').nth(i);
    // รายการเพิ่มเองยังไม่เลือก → บันทึกไม่ได้
    await row(0).locator('input[type=number]').nth(1).fill('150');
    await p.click('#return-receive-go'); await p.waitForTimeout(500);
    check('เพิ่มเองยังไม่เลือก = บล็อก',(await S(p)).r.find(x=>x._id==='RD1').status==='Submitted');
    await row(1).locator('select').nth(2).selectOption('none');
    await p.click('#return-receive-go'); await p.waitForTimeout(1200);
    let s=await S(p); let r=s.r.find(x=>x._id==='RD1');
    check('รับ 150/200 = Partial คืนยอด 50',r.status==='Partial'&&s.l1===150&&s.cr===650,r.status+' '+s.l1+' '+s.cr);
    check('มูลค่ารับจริง',Math.abs(r.received_value-(75+2))<1e-6,String(r.received_value));
    const ev1=s.ev;
    await p.click('#return-receive-go'); await p.waitForTimeout(1000);
    s=await S(p); check('กดซ้ำไม่คืนซ้ำ',s.l1===150&&s.cr===650&&s.ev===ev1,s.l1+' '+s.cr+' ev '+s.ev);
    await row(0).locator('select').nth(2).selectOption('lost'); await p.click('#return-receive-go'); await p.waitForTimeout(500);
    check('สูญหายไม่มีเหตุผล = บล็อก',(await S(p)).l1===150);
    await row(0).locator('input[placeholder="เหตุผล (บังคับ)"]').fill('แตกระหว่างขนส่ง');
    await p.click('#return-receive-go'); await p.waitForTimeout(1200);
    s=await S(p); check('เปลี่ยนเป็นสูญหาย = ตัดกลับ',s.l1===100&&s.cr===600,s.l1+' '+s.cr);
    await p.fill('#return-invs-no','RT-6912-001'); await p.click('#return-invs-save'); await p.waitForTimeout(800);
    check('บันทึกเลข INVS',(await S(p)).r.find(x=>x._id==='RD1').invs_doc_no==='RT-6912-001');
    check('กล่องคีย์ INVS แสดงยา',(await p.innerText('#return-invs-box')).includes('Para')&&(await p.innerText('#return-invs-box')).includes('คลัง 13'));
    // เปิดกลับ → ไม่รับทั้งใบ
    await p.click('#return-reopen-go'); await p.waitForTimeout(1200);
    s=await S(p); check('เปิดกลับเป็นรอรับ (ยอดตัดเต็มเท่าเดิม)',s.r.find(x=>x._id==='RD1').status==='Submitted'&&s.l1===100&&s.cr===600);
    await p.click('#return-open-RD1').catch(()=>{}); await p.waitForTimeout(500);
    await p.click('#return-reject-go'); await p.waitForTimeout(400);
    check('ไม่รับต้องมีหมายเหตุ',(await S(p)).r.find(x=>x._id==='RD1').status==='Submitted');
    await p.fill('#return-receive-note','ยาไม่ใช่ของคลัง'); await p.click('#return-reject-go'); await p.waitForTimeout(1200);
    s=await S(p); check('ไม่รับ = คืนยอดทั้งหมด',s.r.find(x=>x._id==='RD1').status==='Rejected'&&s.l1===300&&s.cr===800,s.l1+' '+s.cr);
    // แอดมินเปิดกลับ → แก้จำนวนส่งเป็น 50 (ยังรอรับ)
    await p.click('#return-reopen-go'); await p.waitForTimeout(1200);
    await p.click('#return-open-RD1').catch(()=>{}); await p.waitForTimeout(500);
    await row(0).locator('input[type=number]').nth(0).fill('50'); await p.click('#return-edit-go'); await p.waitForTimeout(1200);
    s=await S(p); check('แอดมินแก้จำนวนส่ง 200→50',s.r.find(x=>x._id==='RD1').status==='Submitted'&&s.l1===250&&s.cr===750,s.l1+' '+s.cr);
    // ยกเลิก
    await p.fill('#return-cancel-reason','ส่งผิด'); await p.click('#return-cancel-go'); await p.waitForTimeout(1200);
    s=await S(p); check('แอดมินยกเลิก = คืนยอด',s.r.find(x=>x._id==='RD1').status==='Cancelled'&&s.l1===300&&s.cr===800);
    const audit=await p.evaluate(()=>[...window.__STORE.audit_logs.values()].map(a=>a.action));
    check('audit ครบ',['STOCK_RETURN_RECEIVE','STOCK_RETURN_REOPEN','STOCK_RETURN_EDIT','STOCK_RETURN_CANCEL'].every(a=>audit.includes(a)),audit.join(','));
    if(await p.isVisible('#return-detail')) await p.keyboard.press('Escape');
    await p.selectOption('#return-f-status',''); await p.waitForTimeout(200);
    await p.click('#return-open-RD0'); await p.waitForTimeout(400);
    check('ใบระบบเดิมดูอย่างเดียว',(await p.innerText('#return-detail')).includes('ดูและพิมพ์ได้อย่างเดียว')&&!(await p.isVisible('#return-receive-go')));
    check('admin: no errors',!errs.length,errs.join(' | '));
  }
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
