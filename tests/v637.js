// v6.37 เฟส 5: จำลองสูตร Target (อ่านอย่างเดียว) — F0 ปัจจุบัน · F1 นับเดือน 0 · F2 ตามรอบนัด · F3 พีค · F4 ผสม
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),vm=require('vm'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
const hist=(fromY,fromM,vals)=>{const h={};let y=fromY,m=fromM;vals.forEach(v=>{h[y+'-'+String(m).padStart(2,'0')]=v;m++;if(m>12){m=1;y++;}});return h;};
// ---- unit (shared.js) ----
{
  const stub=()=>new Proxy(function(){},{get:(t,k)=>k==='apps'?[1]:k===Symbol.toPrimitive?()=>'':stub(),apply:()=>stub()});
  const sb={console:{log(){},warn(){},error(){}},firebase:stub(),localStorage:{getItem:()=>null,setItem(){}},document:stub(),navigator:stub(),location:stub(),setTimeout,Date,Math,JSON,Intl,Map,Set};
  sb.addEventListener=()=>{};sb.window=sb;vm.createContext(sb);
  vm.runInContext(fs.readFileSync(DIR+'/shared.js','utf8')+';this.__x={simShiftKey,simKeyStr,simTargets,simDetectCycle,simBacktest,simVerdict,calcTargetVMI,SIM_FORMULA_KEYS};',sb);
  const X=sb.__x;
  check('shift key',X.simShiftKey(202601,-1)===202512&&X.simShiftKey(202612,1)===202701&&X.simShiftKey(202603,-14)===202501&&X.simKeyStr(202601)==='2026-01');
  const prev=[0,100,0,300,50,200];
  const t=X.simTargets(prev,{z:1.645,buffer:0});
  check('F0 = สูตรจริง calcTargetVMI',t.F0===X.calcTargetVMI(prev),t.F0+' vs '+X.calcTargetVMI(prev));
  check('F3 = สูงสุด 3 เดือน',t.F3===300);
  check('F2 = max(เฉลี่ย3,เฉลี่ย6,ยอด 2/3 เดือนก่อน)',t.F2===Math.ceil(Math.max(250/3,650/6,50,300)),String(t.F2));
  check('F1 นับเดือน 0',t.F1<t.F0+1000&&t.F1===Math.ceil(650/6+1.645*Math.sqrt(prev.reduce((a,v)=>a+Math.pow(v-650/6,2),0)/5)),String(t.F1));
  check('F2 กันชน 10%',X.simTargets([100,100,100,100,100,100],{buffer:10}).F2===110);
  const c3=X.simDetectCycle([300,50,50,300,50,50,300,50,50,300,50,50]);
  check('ตรวจรอบ 3 เดือน',c3.cyclic&&c3.lag===3,JSON.stringify(c3));
  const c2=X.simDetectCycle([200,20,200,20,200,20,200,20,200,20,200,20]);
  check('ตรวจรอบ 2 เดือน',c2.cyclic&&c2.lag===2,JSON.stringify(c2));
  check('ยอดนิ่ง ไม่ใช่รอบ',!X.simDetectCycle([100,105,98,102,100,99,101,103,97,100,100,102]).cyclic);
  check('ยอดน้อยเกิน ไม่ตรวจ',!X.simDetectCycle([0,0,0,0,0,100]).cyclic);
  check('F4 ใช้ F2 เมื่อเป็นรอบ',(()=>{const s=[300,50,50,300,50,50,300,50,50,300,50,50];const r=X.simTargets(s,{buffer:0});return r.cyclic&&r.F4===r.F2;})());
  const drugs=new Map([['D1',{drug_id:'D1',drug_name:'A',pack_size:10,price:50,type:'1'}],['V',{drug_id:'V',drug_name:'วัคซีน',pack_size:1,price:10,type:'6'}]]);
  const hists=[
    {hospital_id:'H1',drug_id:'D1',history:hist(2025,7,[100,100,100,100,100,100,150])}, // ประเมิน 2026-01 = 150 vs Target 100
    {hospital_id:'H1',drug_id:'V',history:hist(2025,7,[5,5,5,5,5,5,50])},
    {hospital_id:'H2',drug_id:'D1',history:hist(2026,1,[80])}, // ยาใหม่ ไม่มีประวัติ = ไม่ประเมิน
  ];
  const r=X.simBacktest(hists,{fromKey:202601,toKey:202601,z:1.645,buffer:10,drugs});
  check('ไม่รวมวัคซีน/ยาใหม่',r.pairs.length===1&&r.total.pairs===1&&r.total.n===1,JSON.stringify(r.pairs.map(p=>p.drugId+p.hospitalId)));
  const p=r.pairs[0];
  check('F0 ขาด 50 (มูลค่า 50 × 5 = 250)',p.F0.so===1&&p.F0.unmetQty===50&&Math.abs(p.F0.unmetVal-250)<1e-9,JSON.stringify(p.F0));
  check('F2 = 110 ขาด 40',p.months[0].F2===110&&p.F2.unmetQty===40);
  check('ค้างคลัง = 0 เมื่อขาด',p.F0.endQty===0);
  const r2=X.simBacktest([{hospital_id:'H1',drug_id:'D1',history:hist(2025,7,[100,100,100,100,100,100,60])}],{fromKey:202601,toKey:202601,buffer:10,drugs});
  check('ค้างคลัง F2 = 110−60 = 50 (฿250)',r2.pairs[0].F2.endQty===50&&Math.abs(r2.pairs[0].F2.endVal-250)<1e-9);
  check('กรอง รพ.สต.',X.simBacktest(hists,{fromKey:202601,toKey:202601,hospitalId:'H2',drugs}).pairs.length===0);
  const agg={F0:{so:10,endVal:1000},F2:{so:6,endVal:1050},F3:{so:4,endVal:1500},F1:{so:10,endVal:800},F4:{so:12,endVal:900}};
  check('verdict ดีกว่า/ค้างเกิน/ค้างน้อยลง/แย่กว่า',X.simVerdict(agg,'F2',10).kind==='better'&&X.simVerdict(agg,'F3',10).kind==='costly'&&X.simVerdict(agg,'F1',10).kind==='leaner'&&X.simVerdict(agg,'F4',10).kind==='worse'&&X.simVerdict(agg,'F0').kind==='base');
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
  drug_shortages:{S1:{hospitalId:'H1',drugId:'D1',drug_name:'Metformin',start_ymd:'2026-04-02',days_short:3,patient_impact:'wait',action_taken:'borrow',status:'Active'}}};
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
  const sum=await p.innerText('#sim-table-sum').catch(()=>'');
  check('สรุป 5 สูตร',(await p.$$('#sim-table-sum .sim-row')).length===5,sum.replace(/\s+/g,' ').slice(0,200));
  const f0so=Number((await p.innerText('#sim-table-sum .sim-row[data-f=F0] .sim-so')).replace(/,/g,''));
  const f4so=Number((await p.innerText('#sim-table-sum .sim-row[data-f=F4] .sim-so')).replace(/,/g,''));
  check('ยอดเป็นรอบ: F4 ขาดไม่มากกว่า F0',f4so<=f0so,f0so+' / '+f4so);
  check('แสดงผลเทียบ',(await p.$$('#sim-table-sum .sim-verdict')).length===5);
  check('ยาขาดที่บันทึก',(await p.innerText('#target-sim')).includes('ยาขาดที่บันทึกในช่วงนี้ 1 ครั้ง'));
  await p.click('#sim-tab-hosp'); await p.waitForTimeout(300);
  check('ราย รพ.สต.',await p.isVisible('#sim-table-hosp .sim-row[data-id=H1]')&&await p.isVisible('#sim-table-hosp .sim-row[data-id=H2]'));
  await p.click('#sim-tab-drug'); await p.waitForTimeout(300);
  check('ป้ายยอดเป็นรอบ',await p.isVisible('#sim-table-drug .sim-row[data-id=D1] .sim-cyclic')&&!(await p.isVisible('#sim-table-drug .sim-row[data-id=D2] .sim-cyclic')));
  await p.check('#sim-only-cyclic'); await p.waitForTimeout(200);
  check('กรองเฉพาะยาเป็นรอบ',!(await p.isVisible('#sim-table-drug .sim-row[data-id=D2]')));
  await p.click('#sim-table-drug .sim-row[data-id=D1]'); await p.waitForTimeout(300);
  check('กราฟรายยา',await p.isVisible('#sim-chart svg')&&(await p.innerText('#sim-chart-table')).includes('ใช้จริง'));
  await p.selectOption('#sim-hosp','H2'); await p.waitForTimeout(300);
  await p.uncheck('#sim-only-cyclic'); await p.waitForTimeout(200);
  check('กรอง รพ.สต.',!(await p.isVisible('#sim-table-drug .sim-row[data-id=D1]'))&&await p.isVisible('#sim-table-drug .sim-row[data-id=D2]'));
  check('ไม่เขียนข้อมูล',(await snap())===before,before+' → '+(await snap()));
  check('admin: no errors',!errs.length,errs.join(' | '));
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
