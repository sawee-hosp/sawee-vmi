// v6.36 เฟส 3ข: 3.5 บันทึกยาขาด (ไม่เก็บข้อมูลผู้ป่วย) · 3.6 รายงานควบคุมการเบิก ราย รพ.สต./รายยา
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),vm=require('vm'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
// ---- unit (shared.js) ----
{
  const stub=()=>new Proxy(function(){},{get:(t,k)=>k==='apps'?[1]:k===Symbol.toPrimitive?()=>'':stub(),apply:()=>stub()});
  const sb={console:{log(){},warn(){},error(){}},firebase:stub(),localStorage:{getItem:()=>null,setItem(){}},document:stub(),navigator:stub(),location:stub(),setTimeout,Date,Math,JSON,Intl,Map,Set};
  sb.addEventListener=()=>{};sb.window=sb;vm.createContext(sb);
  vm.runInContext(fs.readFileSync(DIR+'/shared.js','utf8')+';this.__x={shortagePhiCheck,shortageErrors,controlReport,reportMonthsBetween};',sb);
  const X=sb.__x;
  check('PHI: เลขบัตร 13 หลัก',!!X.shortagePhiCheck('ผู้ป่วย 1-1234-56789-01-2'));
  check('PHI: HN',!!X.shortagePhiCheck('HN 12345')&&!!X.shortagePhiCheck('เลข 0012345'));
  check('PHI: คำนำหน้าชื่อ',!!X.shortagePhiCheck('นางสมศรี ต้องมารับใหม่'));
  check('PHI: ข้อความปกติผ่าน',X.shortagePhiCheck('ผู้ป่วยเบาหวาน 3 ราย นัดมารับใหม่ 2 วัน')==='');
  const ok={hospitalId:'H1',drugId:'D1',start_ymd:'2026-12-01',days_short:3,patient_impact:'wait',action_taken:'borrow'};
  check('errors: ครบ = ผ่าน',X.shortageErrors(ok).length===0);
  check('errors: อื่น ๆ ต้องระบุ',X.shortageErrors(Object.assign({},ok,{patient_impact:'other'})).length===1);
  check('errors: HN ในหมายเหตุ',X.shortageErrors(Object.assign({},ok,{note:'HN 556677'})).some(e=>e.includes('ห้ามใส่ข้อมูลผู้ป่วย')));
  check('months between',X.reportMonthsBetween(202610,202701)===4&&X.reportMonthsBetween(202612,202612)===1);
  const it=(d,disp,use,extra)=>Object.assign({drugId:d,type:'1',packSize:100,price:100,dispenseQty:disp,importedUsageQty:use},extra||{});
  const reqs=[
    {id:'A',hospitalId:'H1',month:11,year:2026,status:'Completed',items:[it('D1',300,200,{requestMore:100,over_reason:'outbreak'}),it('V',100,0,{type:'6'})]},
    {id:'B',hospitalId:'H1',month:12,year:2026,status:'Pending',stock_count_ymd:'2026-12-20',items:[it('D1',200,200,{actualStockTouched:true,actualStock:300,actualStockCountedYmd:'2026-12-20',requestMore:50})]},
    {id:'C',hospitalId:'H2',month:12,year:2026,status:'Pending',items:[it('D1',100,100)]},
    {id:'X',hospitalId:'H1',month:12,year:2026,status:'Cancelled',items:[it('D1',999,999)]},
    {id:'OLD',hospitalId:'H1',month:6,year:2026,status:'Completed',items:[it('D1',999,999)]}];
  const sh=[{hospitalId:'H1',drugId:'D1',start_ymd:'2026-12-05',days_short:4,status:'Active'},{hospitalId:'H1',drugId:'D1',start_ymd:'2026-12-06',days_short:9,status:'Cancelled'},{hospitalId:'H2',drugId:'D1',start_ymd:'2026-05-01',days_short:2}];
  const cnt=[{hospital_id:'H2',count_date:'2026-12-10',items:[{drug_id:'D1',counted:50}]},{hospital_id:'H2',count_date:'2027-03-01',items:[{drug_id:'D1',counted:999}]}];
  const r=X.controlReport(reqs,sh,cnt,{fromKey:202611,toKey:202612,drugs:new Map()});
  const h1=r.byHosp.find(x=>x.hospitalId==='H1'), h2=r.byHosp.find(x=>x.hospitalId==='H2'), d1=r.byDrug.find(x=>x.drugId==='D1');
  check('H1: 2 ใบ ไม่นับยกเลิก/นอกช่วง/วัคซีน',h1.reqs===2&&Math.round(h1.dispVal)===500&&Math.round(h1.useVal)===400,JSON.stringify([h1.reqs,h1.dispVal,h1.useVal]));
  check('H1: เบิก/ใช้ 1.25',Math.abs(h1.ratio-1.25)<1e-9);
  check('H1: ขอเพิ่มตามเหตุผล',h1.overN===2&&h1.overByReason.outbreak===1&&h1.overByReason.none===1,JSON.stringify(h1.overByReason));
  check('H1: ยาขาด ไม่นับยกเลิก',h1.shortN===1&&h1.shortDays===4);
  check('H1: เดือนคงคลัง = 300 / (400/2) = 1.5',Math.abs(h1.mos-1.5)<1e-9,String(h1.mos));
  check('H2: ยอดนับจาก vmi_stock_counts ไม่เกินสิ้นช่วง (50/(100/2)=1)',Math.abs(h2.mos-1)<1e-9&&h2.shortN===0,String(h2.mos));
  check('รายยา D1',d1.overN===2&&d1.shortN===1&&d1.countedHosps===2&&Math.abs(d1.mos-(350/250))<1e-9,JSON.stringify([d1.overN,d1.shortN,d1.countedHosps,d1.mos]));
  const r2=X.controlReport(reqs,sh,[],{fromKey:202611,toKey:202612,hospitalId:'H2',drugs:new Map()});
  check('H2 ไม่มียอดนับ = ไม่คำนวณ',r2.byHosp.length===1&&r2.byHosp[0].mos===null&&r2.byHosp[0].noCountDrugs===1);
}
// ---- UI ----
const { chromium } = require(G+'/playwright');
const base={
  master_drugs:{D1:{drug_id:'D1',drug_name:'Paracetamol',unit_id:'U1',type:'1',price:100,pack_size:100,status:'Active'},D2:{drug_id:'D2',drug_name:'Amoxicillin',unit_id:'U1',type:'1',price:80,pack_size:100,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_depts:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.หนึ่ง'},H2:{hospital_id:'H2',hospital_name:'รพ.สต.สอง'}},
  config_par:{p1:{hospital_id:'H1',drug_id:'D1',par_qty:1000},p2:{hospital_id:'H1',drug_id:'D2',par_qty:300}},current_excess:{},
  users:{h1:{name:'จนท หนึ่ง',role:'hospital',hospital_id:'H1',email:'h@x',line_user_id:'x'},a1:{name:'แอดมิน',role:'admin',email:'a@x',line_user_id:'x'}}};
const newPage=async(b,uid,extra)=>{ fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid},collections:Object.assign({},base,extra||{})})+';');
  const p=await (await b.newContext({viewport:{width:1600,height:950}})).newPage(); await p.clock.install({time:new Date('2026-12-16T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route('http://127.0.0.1/**', r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600); return {p,errs}; };
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  {
    const {p,errs}=await newPage(b,'h1');
    await p.click('#nav-shortage'); await p.waitForTimeout(600);
    check('เมนูบันทึกยาขาด',await p.isVisible('#shortage-view'));
    await p.click('#shortage-new'); await p.waitForTimeout(300);
    check('ไม่มีช่อง HN/ชื่อผู้ป่วย',!(await p.innerText('#shortage-form')).match(/HN|เลขบัตร|ชื่อผู้ป่วย/)||(await p.$$('#shortage-form input')).length<=7);
    await p.fill('#shortage-drug','D1'); await p.fill('#shortage-start','2026-12-05'); await p.fill('#shortage-days','4');
    await p.selectOption('#shortage-impact','wait'); await p.selectOption('#shortage-action','borrow');
    await p.fill('#shortage-impact-note','นายสมชาย มารับยาไม่ได้'); await p.waitForTimeout(200);
    check('บล็อกชื่อผู้ป่วย',await p.isDisabled('#shortage-save')&&(await p.innerText('#shortage-errors')).includes('ห้ามใส่ข้อมูลผู้ป่วย'));
    await p.fill('#shortage-impact-note','HN 1234567'); await p.waitForTimeout(100);
    check('บล็อก HN',await p.isDisabled('#shortage-save'));
    await p.fill('#shortage-impact-note','ผู้ป่วย 3 ราย นัดมารับใหม่'); await p.waitForTimeout(100);
    check('ข้อความปกติบันทึกได้',!(await p.isDisabled('#shortage-save')));
    await p.click('#shortage-save'); await p.waitForTimeout(800);
    const docs=await p.evaluate(()=>[...(window.__STORE.drug_shortages||new Map()).values()]);
    const d=docs[0]||{};
    check('บันทึก',docs.length===1&&d.hospitalId==='H1'&&d.drugId==='D1'&&d.drug_name==='Paracetamol'&&d.days_short===4&&d.status==='Active'&&d.created_by_uid==='h1',JSON.stringify(d).slice(0,250));
    check('ฟิลด์ไม่มีข้อมูลผู้ป่วย',Object.keys(d).every(k=>!/hn|cid|patient_name|id_card/i.test(k)));
    check('แสดงในรายการ',(await p.innerText('#shortage-table')).includes('Paracetamol'));
    const audit=await p.evaluate(()=>[...(window.__STORE.audit_logs||new Map()).values()].map(a=>a.action));
    check('audit',audit.includes('DRUG_SHORTAGE_CREATE'),audit.join(','));
    await p.click('.shortage-cancel'); await p.waitForTimeout(300); await p.click('.fixed button:has-text("ยกเลิกบันทึก")'); await p.waitForTimeout(700);
    const st=await p.evaluate(()=>[...window.__STORE.drug_shortages.values()][0].status);
    check('ยกเลิก = Cancelled (ไม่ลบ)',st==='Cancelled');
    check('hospital: no errors',!errs.length,errs.join(' | '));
  }
  {
    const it=(d,disp,use,extra)=>Object.assign({drugId:d,name:d==='D1'?'Paracetamol':'Amoxicillin',type:'1',packSize:100,price:100,dispenseQty:disp,importedUsageQty:use},extra||{});
    const reqs={
      'R1':{hospitalId:'H1',month:11,year:2026,status:'Completed',created_at:'2026-10-25T03:00:00Z',items:[it('D1',300,200,{requestMore:100,over_reason:'outbreak'})]},
      'R2':{hospitalId:'H1',month:12,year:2026,status:'Pending',created_at:'2026-11-25T03:00:00Z',stock_count_ymd:'2026-11-25',items:[it('D1',200,200,{actualStockTouched:true,actualStock:300,actualStockCountedYmd:'2026-11-25'})]},
      'R3':{hospitalId:'H2',month:12,year:2026,status:'Pending',created_at:'2026-11-25T03:00:00Z',items:[it('D2',500,100,{requestMore:300,over_reason:'fear_shortage'})]}};
    const {p,errs}=await newPage(b,'a1',{requisitions:reqs,drug_shortages:{S1:{hospitalId:'H1',hospital_name:'รพ.สต.หนึ่ง',drugId:'D1',drug_name:'Paracetamol',start_ymd:'2026-12-02',days_short:5,patient_impact:'wait',action_taken:'borrow',status:'Active'}}});
    if(await p.isVisible('#director-modal')) await p.click('#director-modal button:has-text("ไว้ทีหลัง")').catch(()=>{});
    await p.click('#nav-control-report'); await p.waitForTimeout(900);
    check('เมนูรายงาน',await p.isVisible('#control-report'));
    await p.fill('#cr-from','2026-11'); await p.fill('#cr-to','2026-12'); await p.waitForTimeout(300);
    const h1=await p.innerText('#cr-table-hosp .cr-row[data-id=H1]').catch(()=>''), h2=await p.innerText('#cr-table-hosp .cr-row[data-id=H2]').catch(()=>'');
    check('H1 เบิก/ใช้ 1.25 + โรคระบาด + ยาขาด 1/5 + เดือนคงคลัง 1.5',h1.includes('1.25')&&h1.includes('โรคระบาด 1')&&h1.includes('1 / 5')&&h1.includes('1.5'),h1.replace(/\s+/g,' '));
    check('H2 เบิก/ใช้ 5 สีแดง + กลัวยาขาด + ไม่มียอดนับ',h2.includes('5.00')&&h2.includes('กลัวยาขาด 1')&&h2.includes('ไม่มียอดนับ'),h2.replace(/\s+/g,' '));
    check('สีแดงเมื่อผิดปกติ',/text-red-600/.test(await p.getAttribute('#cr-table-hosp .cr-row[data-id=H2] .cr-ratio','class')||''));
    await p.click('#cr-tab-drug'); await p.waitForTimeout(300);
    const d1=await p.innerText('#cr-table-drug .cr-row[data-id=D1]').catch(()=>'');
    check('รายยา D1',d1.includes('Paracetamol')&&d1.includes('1 / 5'),d1.replace(/\s+/g,' '));
    await p.selectOption('#cr-hosp','H2'); await p.waitForTimeout(300);
    check('กรอง รพ.สต.',!(await p.isVisible('#cr-table-drug .cr-row[data-id=D1]'))&&await p.isVisible('#cr-table-drug .cr-row[data-id=D2]'));
    check('admin: no errors',!errs.length,errs.join(' | '));
  }
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
