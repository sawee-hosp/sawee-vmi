// v6.37/6.38 เฟส 5: จำลองสูตร Target (อ่านอย่างเดียว) — ช่องว่างตัดยอด→ของถึง · F0 ปัจจุบัน / F1 ปรับ z / F2 ครอบคลุม / F3 แนวโน้ม / F4 12 เดือน · ตรวจกับใบ ฉ
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),vm=require('vm'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
const hist=(fromY,fromM,vals)=>{const h={};let y=fromY,m=fromM;vals.forEach(v=>{h[y+'-'+String(m).padStart(2,'0')]=v;m++;if(m>12){m=1;y++;}});return h;};
// ---- unit (shared.js) ----
{
  const stub=()=>new Proxy(function(){},{get:(t,k)=>k==='apps'?[1]:k===Symbol.toPrimitive?()=>'':stub(),apply:()=>stub()});
  const sb={console:{log(){},warn(){},error(){}},firebase:stub(),localStorage:{getItem:()=>null,setItem(){}},document:stub(),navigator:stub(),location:stub(),setTimeout,Date,Math,JSON,Intl,Map,Set};
  sb.addEventListener=()=>{};sb.window=sb;vm.createContext(sb);
  vm.runInContext(fs.readFileSync(DIR+'/shared.js','utf8')+';this.__x={simShiftKey,simKeyStr,simTargets,simBacktest,simVerdict,calcTargetVMI,SIM_FORMULA_KEYS};',sb);
  const X=sb.__x;
  check('shift key',X.simShiftKey(202601,-1)===202512&&X.simShiftKey(202612,1)===202701&&X.simShiftKey(202603,-14)===202501&&X.simKeyStr(202601)==='2026-01');
  const prev=[0,100,0,300,50,200];
  const t=X.simTargets(prev,{z:1.645,gapDays:0});
  check('F0 = สูตรจริง calcTargetVMI',t.F0===X.calcTargetVMI(prev),t.F0+' vs '+X.calcTargetVMI(prev));
  check('F1 z เดียวกัน + ไม่มีช่องว่าง = F0',t.F1===t.F0&&t.F2===t.F0,JSON.stringify(t));
  const t2=X.simTargets([100,100,100,100,100,100],{z:1.645,gapDays:12});
  check('F2 ครอบคลุม 12 วัน = 100×1.4 = 140',t2.F2===140&&t2.F0===100,JSON.stringify(t2));
  check('F1 ปรับ z',X.simTargets([80,120,80,120,80,120],{z:2.33}).F1>X.simTargets([80,120,80,120,80,120],{z:1.645}).F1);
  check('F3 แนวโน้ม: 3 เดือนล่าสุดสูงกว่า',X.simTargets([50,50,50,200,200,200],{gapDays:0,z:0}).F3===200&&X.simTargets([50,50,50,200,200,200],{gapDays:0,z:0}).F2===125);
  check('F4 ใช้ 12 เดือน',X.simTargets([0,0,0,0,0,0,100,100,100,100,100,100],{z:0,gapDays:0}).F4===100&&X.simTargets([300,300,300,300,300,300,100,100,100,100,100,100],{z:0,gapDays:0}).F4===200);
  const drugs=new Map([['D1',{drug_id:'D1',drug_name:'A',pack_size:10,price:50,type:'1'}],['V',{drug_id:'V',drug_name:'วัคซีน',pack_size:1,price:10,type:'6'}]]);
  const hists=[
    {hospital_id:'H1',drug_id:'D1',history:hist(2025,7,[100,100,100,100,100,100,100,150])},
    {hospital_id:'H1',drug_id:'V',history:hist(2025,7,[5,5,5,5,5,5,50,50])},
    {hospital_id:'H2',drug_id:'D1',history:hist(2026,2,[80])}];
  // ช่องว่าง 0: ประเมิน 2026-01 (100 vs 100 ไม่ขาด) และ 2026-02 (150 vs 100 ขาด 50)
  const r0=X.simBacktest(hists,{fromKey:202601,toKey:202602,z:1.645,gapDays:0,drugs});
  check('ไม่รวมวัคซีน/ยาใหม่',r0.pairs.length===1&&r0.total.n===2,JSON.stringify(r0.pairs.map(p=>p.drugId+p.hospitalId+':'+p.n)));
  const p0=r0.pairs[0];
  check('ช่องว่าง 0: F0 ขาด 1 ครั้ง 50 (฿250)',p0.F0.so===1&&p0.F0.unmetQty===50&&Math.abs(p0.F0.unmetVal-250)<1e-9,JSON.stringify(p0.F0));
  // ช่องว่าง 15 วัน: เดือนสุดท้ายไม่มีเดือนถัดไป = ไม่ประเมิน → 2026-01 ต้องใช้ 100 + 0.5×150 = 175 > 100
  const r1=X.simBacktest(hists,{fromKey:202601,toKey:202602,z:1.645,gapDays:15,drugs});
  const p1=r1.pairs[0];
  check('ช่องว่าง 15 วัน: ต้องใช้ 175, F0 ขาด 75, F2 = 150 ขาด 25',p1.n===1&&p1.months[0].d===175&&p1.F0.unmetQty===75&&p1.months[0].F2===150&&p1.F2.unmetQty===25,JSON.stringify(p1.months[0]));
  const ems=[{hospitalId:'H1',form_date:'2026-01-15',status:'Approved',items:[{drugId:'D1',qty:20}]},{hospitalId:'H1',form_date:'2026-01-20',status:'Cancelled',items:[{drugId:'D1',qty:99}]},{hospitalId:'H1',form_date:'2025-01-01',status:'Approved',items:[{drugId:'D1',qty:5}]},{hospitalId:'H3',form_date:'2026-02-01',status:'Approved',items:[{drugId:'D9',qty:1}]}];
  const r2=X.simBacktest(hists,{fromKey:202601,toKey:202602,gapDays:0,drugs,emergencies:ems});
  check('ใบ ฉ: ไม่นับยกเลิก/นอกช่วง',r2.pairs[0].emDocs===1&&r2.pairs[0].emQty===20&&r2.total.emForms===2,JSON.stringify([r2.pairs[0].emDocs,r2.pairs[0].emQty,r2.total.emForms]));
  check('ตรวจกับใบ ฉ',r2.check.withEm===1&&r2.check.rateWithEm===1&&r2.check.rateNoEm===null&&r2.check.emNotInHistory===1,JSON.stringify(r2.check));
  check('กรอง รพ.สต.',X.simBacktest(hists,{fromKey:202601,toKey:202602,hospitalId:'H2',drugs}).pairs.length===0);
  const agg={F0:{so:10,endVal:1000},F2:{so:6,endVal:1050},F3:{so:4,endVal:1500},F1:{so:10,endVal:800},F4:{so:12,endVal:900}};
  check('verdict',X.simVerdict(agg,'F2',10).kind==='better'&&X.simVerdict(agg,'F3',10).kind==='costly'&&X.simVerdict(agg,'F1',10).kind==='leaner'&&X.simVerdict(agg,'F4',10).kind==='worse'&&X.simVerdict(agg,'F0').kind==='base');
}
// ---- UI ----
const { chromium } = require(G+'/playwright');
const base={
  master_drugs:{D1:{drug_id:'D1',drug_name:'Metformin',unit_id:'U1',type:'1',price:100,pack_size:100,status:'Active'},D2:{drug_id:'D2',drug_name:'Amlodipine',unit_id:'U1',type:'1',price:80,pack_size:100,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_depts:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.หนึ่ง'},H2:{hospital_id:'H2',hospital_name:'รพ.สต.สอง'}},
  config_par:{},current_excess:{},
  users:{a1:{name:'แอดมิน',role:'admin',email:'a@x',line_user_id:'x'}},
  historical_usages:{
    H1_D1:{hospital_id:'H1',drug_id:'D1',history:hist(2025,1,[900,100,100,900,100,100,900,100,100,900,100,100,900,100,100,900,100,100,900,100,100,900,100,100])},
    H2_D2:{hospital_id:'H2',drug_id:'D2',history:hist(2025,1,Array(24).fill(200))}},
  rpst_emergency:{E1:{hospitalId:'H1',form_date:'2026-04-02',status:'Approved',items:[{drugId:'D1',qty:100}]}}};
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid:'a1'},collections:base})+';');
  const p=await (await b.newContext({viewport:{width:1600,height:950}})).newPage(); await p.clock.install({time:new Date('2026-12-16T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route('http://127.0.0.1/**', r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600);
  if(await p.isVisible('#director-modal')) await p.click('#director-modal button:has-text("ไว้ทีหลัง")').catch(()=>{});
  const snap=()=>p.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(window.__STORE).filter(([k])=>k!=='audit_logs').map(([k,m])=>[k,m?m.size:0]))));
  const before=await snap();
  await p.click('#nav-target-sim'); await p.waitForTimeout(1000);
  check('เมนูจำลองสูตร',await p.isVisible('#target-sim'));
  await p.fill('#sim-from','2026-01'); await p.fill('#sim-to','2026-12'); await p.waitForTimeout(400);
  check('สรุป 5 สูตร',(await p.$$('#sim-table-sum .sim-row')).length===5);
  const so=async f=>Number((await p.innerText(`#sim-table-sum .sim-row[data-f=${f}] .sim-so`)).replace(/,/g,''));
  const f0=await so('F0'), f2=await so('F2');
  check('มีช่องว่าง: F2 ขาดน้อยกว่า F0',f2<f0,f0+' / '+f2);
  await p.fill('#sim-gap','0'); await p.waitForTimeout(300);
  check('ช่องว่าง 0: F2 = F0',(await so('F2'))===(await so('F0')));
  await p.fill('#sim-gap','12'); await p.waitForTimeout(300);
  check('กล่องตรวจกับใบ ฉ',(await p.innerText('#sim-check')).includes('ใบ ฉ ในช่วงนี้ 1 ใบ')&&(await p.innerText('#sim-check-em')).length>0);
  await p.click('#sim-tab-hosp'); await p.waitForTimeout(300);
  check('ราย รพ.สต. + ใบ ฉ',(await p.innerText('#sim-table-hosp .sim-row[data-id=H1] .sim-em'))==='1'&&await p.isVisible('#sim-table-hosp .sim-row[data-id=H2]'));
  await p.click('#sim-tab-drug'); await p.waitForTimeout(300);
  check('รายยา ใบ ฉ',(await p.innerText('#sim-table-drug .sim-row[data-id=D1] .sim-em'))==='1');
  await p.click('#sim-table-drug .sim-row[data-id=D1]'); await p.waitForTimeout(300);
  check('กราฟรายยา',await p.isVisible('#sim-chart svg')&&(await p.innerText('#sim-chart-table')).includes('ต้องใช้ถึงของถึง'));
  await p.selectOption('#sim-hosp','H2'); await p.waitForTimeout(300);
  check('กรอง รพ.สต.',!(await p.isVisible('#sim-table-drug .sim-row[data-id=D1]'))&&await p.isVisible('#sim-table-drug .sim-row[data-id=D2]'));
  check('ไม่เขียนข้อมูล',(await snap())===before);
  check('admin: no errors',!errs.length,errs.join(' | '));
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
