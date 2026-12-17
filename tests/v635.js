// v6.35 เฟส 3ก: 3.1 เหตุผลขอเกินยอดแนะนำ · 3.2 ยังไม่นับ vs นับได้ 0 + วันที่นับ · 3.3 ยอดใช้ รบ.301 ผิดปกติ (ไม่ล็อก) · 3.4 ป้ายที่มาของยอดในคลังยา
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),vm=require('vm'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
// ---- unit (shared.js) ----
{
  const stub=()=>new Proxy(function(){},{get:(t,k)=>k==='apps'?[1]:k===Symbol.toPrimitive?()=>'':stub(),apply:()=>stub()});
  const sb={console:{log(){},warn(){},error(){}},firebase:stub(),localStorage:{getItem:()=>null,setItem(){}},document:stub(),navigator:stub(),location:stub(),setTimeout,Date,Math,JSON,Intl};
  sb.addEventListener=()=>{};sb.window=sb;vm.createContext(sb);
  vm.runInContext(fs.readFileSync(DIR+'/shared.js','utf8')+';this.__x={overQtyOf,overReasonAuto,overReasonText,rb301HistoryReqs,rb301AnomalyFlags,stockSourceOfLots,OVER_REASONS};',sb);
  const X=sb.__x;
  check('overQty',X.overQtyOf({systemSuggestedQty:100,finalRequestedQty:300})===200&&X.overQtyOf({systemSuggestedQty:300,dispenseQty:100})===0);
  check('auto: NCD ออกหน่วย',X.overReasonAuto({systemSuggestedQty:100,finalRequestedQty:150,ncdsOutreachQty:50})==='outreach');
  check('auto: กรอกคงเหลือจริง ยอดตามแนะนำ = ยอดระบบไม่ตรง',X.overReasonAuto({systemSuggestedQty:100,finalRequestedQty:200,currentSuggestedQty:200,actualStockTouched:true})==='stock_mismatch');
  check('auto: แก้ยอดเองเกินที่แนะนำ = ต้องเลือก',X.overReasonAuto({systemSuggestedQty:100,finalRequestedQty:300,currentSuggestedQty:200,actualStockTouched:true,manualQtyOverride:true})==='');
  check('reason text other',X.overReasonText({over_reason:'other',over_reason_note:'งานวัด'})==='อื่น ๆ: งานวัด');
  const hist=[10,11,12].map(m=>({id:'R'+m,status:'Completed',month:m,year:2026,items:[{drugId:'D1',importedUsageQty:1000},{drugId:'D2',importedUsageQty:200}]}));
  const hr=X.rb301HistoryReqs(hist.concat([{id:'X',status:'Cancelled',month:9,year:2026,items:[]},{id:'CUR',status:'Pending',month:1,year:2027,items:[]}]),{month:1,year:2027,excludeId:'CUR'});
  check('history: 3 ใบก่อนหน้า ไม่นับยกเลิก/ใบนี้',hr.length===3&&hr[0].id==='R12');
  let a=X.rb301AnomalyFlags([{drugId:'D1',name:'A',packSize:100,importedUsageQty:100,type:'1'},{drugId:'D2',packSize:10,importedUsageQty:210,type:'1'}],hr);
  check('ต่ำผิดปกติ D1 (100 vs 1000)',a.any&&!a.allZero&&a.items.length===1&&a.items[0].kind==='low'&&a.items[0].drugId==='D1',JSON.stringify(a.items));
  a=X.rb301AnomalyFlags([{drugId:'D1',packSize:100,importedUsageQty:4000},{drugId:'D2',packSize:10,importedUsageQty:200}],hr);
  check('สูงผิดปกติ D1',a.items.length===1&&a.items[0].kind==='high'&&a.signature==='high:D1');
  a=X.rb301AnomalyFlags([{drugId:'D1',packSize:100,usage:0},{drugId:'D2',packSize:10,usage:0}],hr);
  check('0 ทั้งใบ',a.allZero&&a.any&&a.signature==='all_zero');
  a=X.rb301AnomalyFlags([{drugId:'D1',packSize:100,importedUsageQty:100}],hr.slice(0,2));
  check('ประวัติ < 3 รอบ ไม่เทียบรายยา',!a.any);
  a=X.rb301AnomalyFlags([{drugId:'D1',packSize:2000,importedUsageQty:100}],hr);
  check('ค่ากลาง < 1 แพ็ก ไม่เตือน',!a.any);
  const t0='2026-10-01T00:00:00Z',t1='2026-11-01T00:00:00Z';
  check('source counted',X.stockSourceOfLots([{created_at:t0,manual_adjusted_at:t1,remaining_qty:5}]).kind==='counted');
  check('source assumed',X.stockSourceOfLots([{created_at:t1,manual_adjusted_at:t0,remaining_qty:5,assumed_used_qty:3}]).kind==='assumed');
  check('source system',X.stockSourceOfLots([{created_at:t1,remaining_qty:5}]).kind==='system'&&X.stockSourceOfLots([]).kind==='none');
}
// ---- UI ----
const { chromium } = require(G+'/playwright');
const it=(id,name,usage,prev,disp,extra)=>Object.assign({drugId:id,name,unit:'เม็ด',packSize:100,price:50,type:'1',usage,importedUsageQty:usage,usageSource:'rb301',prevExcess:prev,dispenseQty:disp,finalRequestedQty:disp,systemSuggestedQty:disp,pastHistory:[1000,1000,1000,1000,1000]},extra||{});
const histReq=(m,y)=>({hospitalId:'H1',month:m,year:y,status:'Completed',created_by_uid:'h1',created_at:`${y}-${String(m).padStart(2,'0')}-02T03:00:00Z`,items:[it('D1','Paracetamol',1000,500,1000),it('D2','Amoxicillin',200,100,200)]});
const base={
  master_drugs:{D1:{drug_id:'D1',drug_name:'Paracetamol',unit_id:'U1',type:'1',price:50,pack_size:100,status:'Active'},D2:{drug_id:'D2',drug_name:'Amoxicillin',unit_id:'U1',type:'1',price:80,pack_size:100,status:'Active'},D3:{drug_id:'D3',drug_name:'ORS',unit_id:'U1',type:'1',price:5,pack_size:50,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_depts:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.ทดสอบ'}},vmi_initial_counts:{H1:{hospital_id:'H1',exempt:true}},
  config_par:{p1:{hospital_id:'H1',drug_id:'D1',par_qty:1500},p2:{hospital_id:'H1',drug_id:'D2',par_qty:300},p3:{hospital_id:'H1',drug_id:'D3',par_qty:500}},
  current_excess:{'H1_D1':{hospital_id:'H1',drug_id:'D1',excess_balance:500},'H1_D2':{hospital_id:'H1',drug_id:'D2',excess_balance:100}},
  users:{h1:{name:'จนท ทดสอบ',role:'hospital',hospital_id:'H1',email:'h@x',line_user_id:'x'},a1:{name:'แอดมิน',role:'admin',email:'a@x',line_user_id:'x'}}};
const newPage=async(b,uid,extra,when)=>{ fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid},collections:Object.assign({},base,extra||{})})+';');
  const p=await (await b.newContext({viewport:{width:1700,height:950}})).newPage(); await p.clock.install({time:new Date(when||'2026-12-25T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route('http://127.0.0.1/**', r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600); await p.evaluate(()=>{ window.print=()=>{}; }); return {p,errs}; };
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  // 1) รพ.สต. แก้ใบ: กรอกคงเหลือจริง 0 · ขอเกินต้องเลือกเหตุผล · ยอดใช้ต่ำผิดปกติต้องยืนยัน → Pending + rb301_review pending
  {
    const CUR={hospitalId:'H1',month:1,year:2027,status:'Pending',created_by_uid:'h1',created_by_name:'จนท ทดสอบ',excel_url:'https://drive/x',created_at:'2026-12-24T03:00:00Z',submitted_at:'2026-12-24T03:00:00Z',
      items:[it('D1','Paracetamol',100,500,1000),it('D2','Amoxicillin',200,100,200)]};
    const {p,errs}=await newPage(b,'h1',{requisitions:{'REQ-H1-2027-01':CUR,'R10':histReq(10,2026),'R11':histReq(11,2026),'R12':histReq(12,2026)}});
    await p.click('text=แก้ไขใบเบิก'); await p.waitForTimeout(1200);
    check('เปิด editor',await p.isVisible('#req-row-D1'));
    await p.click('button:has-text("แสดงวิธีคำนวณ")'); await p.waitForTimeout(300);
    check('ยังไม่นับ แสดงชัด',(await p.innerText('#req-row-D2')).includes('ยังไม่นับ'));
    check('ช่องวันที่นับ',await p.isVisible('#stock-count-ymd'));
    await p.fill('#stock-count-ymd','2026-12-20');
    // คงเหลือจริง D2 = 0
    const cells=p.locator('#req-row-D2 td'); const n=await cells.count(); let actualIdx=-1;
    for(let i=0;i<n;i++){ if((await cells.nth(i).innerText()).includes('ยังไม่นับ')) { actualIdx=i; break; } }
    await cells.nth(actualIdx).locator('button:has-text("แก้ไข")').click(); await p.waitForTimeout(200);
    await cells.nth(actualIdx).locator('input').fill('0'); await cells.nth(actualIdx).locator('button:has-text("ตกลง")').click(); await p.waitForTimeout(400);
    if(await p.isVisible('text=ยกเลิก')) { const btn=p.locator('.fixed button:has-text("ยกเลิก")').first(); if(await btn.count()) await btn.click(); await p.waitForTimeout(300); }
    check('นับได้ 0 แสดงต่างจากยังไม่นับ',(await p.innerText('#req-row-D2')).includes('นับได้ 0'),(await p.innerText('#req-row-D2')).replace(/\s+/g,' ').slice(0,200));
    // D1 ขอเกิน
    await p.locator('#req-row-D1 td.col-dispense button:has-text("แก้ไข")').click(); await p.waitForTimeout(200);
    const sug=await p.evaluate(()=>0);
    await p.locator('#req-row-D1 td.col-dispense input').fill('5000'); await p.locator('#req-row-D1 td.col-dispense button:has-text("ตกลง")').click(); await p.waitForTimeout(400);
    await p.click('button:has-text("ส่งใบเบิก")'); await p.waitForTimeout(500);
    if(await p.isVisible('#qty-check-modal')){ for(const y of await p.$$('.qty-check-yes')) await y.click(); await p.click('#qty-check-go'); await p.waitForTimeout(400); }
    check('modal เหตุผลขอเกิน',await p.isVisible('#over-reason-modal'));
    const rows=await p.$$eval('.over-reason-row',els=>els.map(e=>e.dataset.id));
    check('ถามเฉพาะ D1 (D2 อัตโนมัติ = ยอดระบบไม่ตรง)',rows.join(',')==='D1',rows.join(','));
    check('ยังไม่เลือก = กดไม่ได้',await p.isDisabled('#over-reason-go'));
    await p.selectOption('.over-reason-row[data-id=D1] .over-reason-sel','other');
    check('อื่น ๆ ไม่ระบุ = กดไม่ได้',await p.isDisabled('#over-reason-go'));
    await p.fill('.over-reason-row[data-id=D1] .over-reason-note','งานวัดประจำปี'); await p.click('#over-reason-go'); await p.waitForTimeout(500);
    check('modal ยอดใช้ผิดปกติ',await p.isVisible('#rb-anom-modal'));
    check('แสดง D1 ต่ำผิดปกติ',(await p.innerText('#rb-anom-modal')).includes('ต่ำผิดปกติ'));
    check('ไม่มีเหตุผล = กดไม่ได้',await p.isDisabled('#rb-anom-go'));
    await p.fill('#rb-anom-reason','เดือนนี้ผู้ป่วยไปรับที่ รพ.'); await p.click('#rb-anom-go'); await p.waitForTimeout(500);
    const cd=p.locator('.fixed button:has-text("ส่งใบเบิก")').last(); await cd.click(); await p.waitForTimeout(1500);
    const r=await p.evaluate(()=>window.__STORE.requisitions.get('REQ-H1-2027-01'));
    const d1=(r.items||[]).find(i=>i.drugId==='D1')||{}, d2=(r.items||[]).find(i=>i.drugId==='D2')||{};
    check('ส่งได้ (ไม่ล็อก) Pending',r.status==='Pending'&&r.revision>=1,r.status);
    check('D1 เก็บเหตุผล/แนะนำ/ยอดขอ',d1.over_reason==='other'&&d1.over_reason_note==='งานวัดประจำปี'&&d1.requestMore>0&&d1.submittedDispenseQty>d1.systemSuggestedQty,JSON.stringify({r:d1.over_reason,n:d1.over_reason_note,s:d1.systemSuggestedQty,q:d1.submittedDispenseQty}));
    check('D2 นับได้ 0 + วันที่นับ',d2.actualStockTouched===true&&d2.actualStock===0&&d2.actualStockCountedYmd==='2026-12-20',JSON.stringify({t:d2.actualStockTouched,a:d2.actualStock,y:d2.actualStockCountedYmd}));
    check('D2 ขอเพิ่มจากยอดนับ = auto ยอดระบบไม่ตรง',d2.requestMore>0?(d2.over_reason==='stock_mismatch'&&d2.over_reason_auto===true):true,JSON.stringify({m:d2.requestMore,r:d2.over_reason}));
    check('ใบเก็บ stock_count_ymd',r.stock_count_ymd==='2026-12-20');
    check('rb301_anomaly + รอแอดมินตรวจ',r.rb301_anomaly&&r.rb301_anomaly.reason==='เดือนนี้ผู้ป่วยไปรับที่ รพ.'&&r.rb301_anomaly.items[0].drugId==='D1'&&r.rb301_review==='pending',JSON.stringify(r.rb301_anomaly||{}).slice(0,200));
    check('hospital: no errors',!errs.length,errs.join(' | '));
  }
  // 2) แอดมิน: เห็นเหตุผลขอเพิ่ม (ใบใหม่) / ใบเก่า "ไม่ระบุเหตุผล" · หน้าตรวจไฟล์ รบ.301 แสดงยอดใช้ผิดปกติ · อนุมัติเก็บ approvedQty
  {
    const REQ={hospitalId:'H1',month:12,year:2026,status:'Pending',created_by_uid:'h1',created_by_name:'จนท',created_at:'2026-12-15T03:00:00Z',submitted_at:'2026-12-15T03:00:00Z',excel_url:'',
      rb301_review:'pending',rb301_anomaly:{all_zero:true,items:[],reason:'ไม่มีผู้ป่วย',signature:'all_zero'},
      items:[it('D1','Paracetamol',0,500,1500,{systemSuggestedQty:1000,requestMore:500,submittedDispenseQty:1500,over_reason:'outbreak'}),it('D2','Amoxicillin',0,100,300,{systemSuggestedQty:200,requestMore:100})]};
    const {p,errs}=await newPage(b,'a1',{requisitions:{'REQ-H1-2026-12':REQ}},'2026-12-16T10:00:00');
    if(await p.isVisible('#director-modal')) await p.click('#director-modal button:has-text("ไว้ทีหลัง")').catch(()=>{});
    await p.click('text=REQ-H1-2026-12'); await p.waitForTimeout(900);
    const t1=await p.innerText('#req-item-D1').catch(()=>''), t2=await p.innerText('#req-item-D2').catch(()=>'');
    check('แอดมินเห็นเหตุผล',t1.includes('โรคระบาด'),t1.replace(/\s+/g,' ').slice(0,160));
    check('ใบเก่าไม่มีเหตุผล',t2.includes('ไม่ระบุเหตุผล'));
    await p.click('text=ตรวจไฟล์ รบ.301').catch(()=>{}); await p.waitForTimeout(800);
    const rb=await p.innerText('#rb-table').catch(()=>'');
    check('ตรวจไฟล์ รบ.301 แสดงยอดใช้ผิดปกติ + เหตุผล',rb.includes('ยอดใช้ผิดปกติ')&&rb.includes('ไม่มีผู้ป่วย')&&rb.includes('รอแอดมินตรวจ'),rb.replace(/\s+/g,' ').slice(0,300));
    check('admin: no errors',!errs.length,errs.join(' | '));
  }
  // 3) คลังยาของฉัน: ป้าย นับจริง / สมมติ = Target / ตามระบบ + ตัวกรองยังไม่นับจริง
  {
    const lots={
      L1:{hospital_id:'H1',drug_id:'D1',lot_no:'A1',expiry:'2028-01-31',remaining_qty:800,active:true,created_at:'2026-10-01T00:00:00Z',manual_adjusted_at:'2026-11-05T00:00:00Z'},
      L2:{hospital_id:'H1',drug_id:'D2',lot_no:'B1',expiry:'2028-01-31',remaining_qty:900,active:true,created_at:'2026-11-01T00:00:00Z'},
      L3:{hospital_id:'H1',drug_id:'D3',lot_no:'C1',expiry:'2028-01-31',remaining_qty:100,active:true,created_at:'2026-11-01T00:00:00Z'}};
    const {p,errs}=await newPage(b,'h1',{vmi_virtual_lots:lots},'2026-12-16T10:00:00');
    await p.click('text=คลังยาของฉัน'); await p.waitForTimeout(1200);
    const lg=await p.innerText('#stock-source-legend').catch(()=>'');
    check('legend นับ',lg.includes('นับจริง')&&lg.includes('สมมติ = Target')&&lg.includes('ตามระบบ'),lg);
    const n=async id=>(await p.innerText(id).catch(()=>'')).trim();
    check('จำนวน: นับจริง 1 · สมมติ 1 · ระบบ 1',(await n('#stock-src-n-counted'))==='1'&&(await n('#stock-src-n-assumed'))==='1'&&(await n('#stock-src-n-system'))==='1');
    check('การ์ดมีป้าย',(await p.$$('.stock-src-counted')).length>=2&&(await p.$$('.stock-src-assumed')).length>=2);
    await p.click('#stock-mode-table'); await p.waitForTimeout(400);
    await p.click('#stock-filter-uncounted'); await p.waitForTimeout(300);
    const tb=await p.innerText('#stock-table-view').catch(()=>p.innerText('body'));
    check('กรองยังไม่นับจริง: ไม่มี D1',!tb.includes('Paracetamol')&&tb.includes('Amoxicillin')&&tb.includes('ORS'));
    check('stock: no errors',!errs.length,errs.join(' | '));
  }
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
