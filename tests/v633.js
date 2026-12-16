// v6.33: เครดิตตอนคืนยา (returnCreditChange) · ใบ ฉ นับเข้ายอดระบบ (emergencyInStock) · นอกช่วงเวลา รพ.สต. ไปใบ ฉ (ไม่มีโหมดฉุกเฉิน) · แอดมินแปลงใบรอบปกติเป็นใบ ฉ
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),vm=require('vm'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
// ---- unit (shared.js) ----
{
  const stub=()=>new Proxy(function(){},{get:(t,k)=>k==='apps'?[1]:k===Symbol.toPrimitive?()=>'':stub(),apply:()=>stub()});
  const sb={console:{log(){},warn(){},error(){}},firebase:stub(),localStorage:{getItem:()=>null,setItem(){}},document:stub(),navigator:stub(),location:stub(),setTimeout,Date,Math,JSON,Intl};
  sb.addEventListener=()=>{};sb.window=sb;vm.createContext(sb);
  vm.runInContext(fs.readFileSync(DIR+'/shared.js','utf8')+';this.__x={returnCreditChange,emergencyStockQty,recalcVmiItem,lockRequisitionItem};',sb);
  const X=sb.__x;
  let c=X.returnCreditChange(100,100,30);check('คืนปกติ 100→70',c.credit_after===70&&c.credit_delta===-30&&!c.credit_missing&&!c.credit_lot_mismatch);
  c=X.returnCreditChange(null,80,30);check('ไม่มีเครดิต ใช้ยอด lot เป็นฐาน',c.credit_missing&&c.credit_base===80&&c.credit_after===50&&c.credit_before===null);
  c=X.returnCreditChange(20,50,30);check('เครดิตไม่พอ ปัดเป็น 0 + บันทึกส่วนขาด',c.credit_after===0&&c.credit_delta===-20&&c.credit_shortfall===10&&c.credit_lot_mismatch);
  c=X.returnCreditChange(-5,0,10);check('เครดิตติดลบ ไม่หักเพิ่ม',c.credit_after===0&&c.credit_delta===0&&c.credit_shortfall===10);
  check('ไม่มี flag = ไม่นับใบ ฉ (ใบเก่าเหมือนเดิม)',X.emergencyStockQty({emergencyQty:50})===0&&X.emergencyStockQty({emergencyQty:50,emergencyInStock:true})===50);
  const base={drugId:'D1',packSize:100,price:1,prevExcess:100,usage:80,targetVMI:300,type:'1'};
  const a=X.recalcVmiItem(Object.assign({},base),{});
  const b=X.recalcVmiItem(Object.assign({},base),{emergencyQty:100});
  check('ใบ ฉ ทำให้ยอดระบบเพิ่ม',b.systemStock===a.systemStock+100,a.systemStock+' / '+b.systemStock);
  check('ใบ ฉ ลดยอดแนะนำ',Number(b.systemSuggestedQty)<Number(a.systemSuggestedQty),a.systemSuggestedQty+' / '+b.systemSuggestedQty);
  const l0=X.lockRequisitionItem(Object.assign({},base,{dispenseQty:200,emergencyQty:100}));
  const l1=X.lockRequisitionItem(Object.assign({},base,{dispenseQty:200,emergencyQty:100,emergencyInStock:true}));
  check('lock: ใบเก่าไม่มี flag ยอดระบบเดิม',l0.systemStock===20,String(l0.systemStock));
  check('lock: มี flag นับใบ ฉ',l1.systemStock===120,String(l1.systemStock));
}
// ---- UI ----
const { chromium } = require(G+'/playwright');
const base={
  master_drugs:{D1:{drug_id:'D1',drug_name:'Micro EDTA tube',unit_id:'U1',type:'2',price:150,pack_size:100,status:'Active'},D2:{drug_id:'D2',drug_name:'Urine cup',unit_id:'U1',type:'2',price:100,pack_size:100,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'ชิ้น'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_depts:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.บ้านคลองน้อย'}},
  config_par:{p1:{hospital_id:'H1',drug_id:'D1',par_qty:300},p2:{hospital_id:'H1',drug_id:'D2',par_qty:200}},
  current_excess:{},
  users:{h1:{name:'จนท คลองน้อย',role:'hospital',hospital_id:'H1',email:'h@x',line_user_id:'x'},a1:{name:'แอดมิน',role:'admin',email:'a@x',line_user_id:'x'}}};
const REQ={hospitalId:'H1',month:1,year:2027,status:'Pending',created_by_uid:'h1',created_by_name:'จนท คลองน้อย',submitted_at:'2026-12-15T03:00:00Z',created_at:'2026-12-15T03:00:00Z',
  items:[{drugId:'D1',name:'Micro EDTA tube',unit:'ชิ้น',packSize:100,price:150,type:'2',usage:0,prevExcess:0,dispenseQty:150,finalRequestedQty:150},
         {drugId:'D2',name:'Urine cup',unit:'ชิ้น',packSize:100,price:100,type:'2',usage:0,prevExcess:0,dispenseQty:100,finalRequestedQty:100}]};
const newPage=async(b,uid,extra)=>{ fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid},collections:Object.assign({},base,extra||{})})+';');
  const p=await (await b.newContext({viewport:{width:1600,height:900}})).newPage(); await p.clock.install({time:new Date('2026-12-16T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route('http://127.0.0.1/**', r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600); await p.evaluate(()=>{ window.print=()=>{}; }); return {p,errs}; };
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  {
    const {p,errs}=await newPage(b,'h1');
    await p.click('text=เบิกยา / เติมยา'); await p.waitForTimeout(800);
    const rp=await p.$('#rpst-round-go'); if(rp){ await p.click('[role=radio]'); await p.click('#rpst-round-go'); await p.waitForTimeout(600); }
    const body=await p.innerText('body');
    check('นอกช่วงเวลา: ไม่มีปุ่มโหมดฉุกเฉิน',!body.includes('เข้าสู่โหมดฉุกเฉิน'));
    check('นอกช่วงเวลา: มีปุ่มไปใบ ฉ',await p.isVisible('#out-period-emergency'));
    await p.click('#out-period-emergency'); await p.waitForTimeout(500);
    check('กดแล้วไปหน้าใบ ฉ',await p.isVisible('#em-new'));
    check('hospital: no errors',!errs.length,errs.join(' | '));
  }
  {
    const {p,errs}=await newPage(b,'a1',{requisitions:{'REQ-H1-2027-01':REQ}});
    await p.evaluate(()=>{ const s=document.querySelector('#director-modal button'); });
    if(await p.isVisible('#director-modal')) await p.click('#director-modal button:has-text("ไว้ทีหลัง")');
    await p.click('text=REQ-H1-2027-01'); await p.waitForTimeout(800);
    check('ปุ่มแปลงเป็นใบ ฉ',await p.isVisible('#req-convert-em'));
    await p.click('#req-convert-em'); await p.waitForTimeout(500);
    check('modal แสดงรายการ',(await p.innerText('#convert-em-modal')).includes('Urine cup'));
    check('ไม่มีเหตุผล = กดไม่ได้',await p.isDisabled('#convert-em-go'));
    await p.fill('#convert-em-reason','ของหมดก่อนรอบ'); await p.click('#convert-em-go'); await p.waitForTimeout(1200);
    const st=await p.evaluate(()=>({em:[...window.__STORE.rpst_emergency.values()],req:window.__STORE.requisitions.has('REQ-H1-2027-01'),audit:[...window.__STORE.audit_logs.values()].map(a=>a.action)}));
    const em=st.em[0]||{};
    check('สร้างใบ ฉ Approved',st.em.length===1&&em.status==='Approved'&&em.merged_req_id===''&&em.converted_from_req_id==='REQ-H1-2027-01',JSON.stringify(em).slice(0,300));
    check('จำนวนตามใบเดิม',em.items&&em.items.length===2&&em.items.find(i=>i.drugId==='D1').qty===150);
    check('ผู้เบิกคงเป็น จนท. เดิม + วันที่ใบเดิม',em.created_by_uid==='h1'&&em.form_date==='2026-12-15',em.created_by_uid+' '+em.form_date);
    check('ลบใบรอบเดิม',!st.req);
    check('audit',st.audit.includes('REQUISITION_CONVERT_EMERGENCY'),st.audit.join(','));
    check('admin: no errors',!errs.length,errs.join(' | '));
  }
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
