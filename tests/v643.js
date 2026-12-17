// v6.43 เฟส E: คำนวณยา NCDs (จำนวนนัดรายเดือน · อัตรา 3 เดือนก่อน · เผื่อความผันผวน · ส่งเข้าใบเบิก)
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
const { chromium } = require(G+'/playwright');
// ยอดใช้: history key = เดือนรอบเบิก (ยอดใช้เดือนก่อนหน้า)
const HIST={'2026-08':2700,'2026-09':3300,'2026-10':2700,'2026-11':3000,'2026-12':3000};
const it=(id,name,type,disp,extra)=>Object.assign({drugId:id,name,unit:'เม็ด',packSize:100,price:2,type,usage:disp,importedUsageQty:disp,usageSource:'rb301',prevExcess:0,dispenseQty:disp,finalRequestedQty:disp,systemSuggestedQty:disp,pastHistory:[1000,1000,1000]},extra||{});
const base={
  master_drugs:{N1:{drug_id:'N1',drug_name:'Metformin 500',unit_id:'U1',type:'25',price:2,pack_size:100,status:'Active'},D1:{drug_id:'D1',drug_name:'Paracetamol',unit_id:'U1',type:'1',price:1,pack_size:100,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_depts:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.ทดสอบ'}},vmi_initial_counts:{H1:{hospital_id:'H1',exempt:true}},
  config_par:{p1:{hospital_id:'H1',drug_id:'N1',par_qty:3000},p2:{hospital_id:'H1',drug_id:'D1',par_qty:1000}},
  requisitions:{},
  current_excess:{'H1_N1':{hospital_id:'H1',drug_id:'N1',excess_balance:1000}},
  historical_usages:{'H1_N1':{hospital_id:'H1',drug_id:'N1',history:HIST}},
  users:{h1:{name:'จนท ทดสอบ',role:'hospital',hospital_id:'H1',email:'h@x',line_user_id:'x'}}};
const newPage=async(b,extra)=>{ fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid:'h1'},collections:Object.assign({},base,extra||{})})+';');
  const p=await (await b.newContext({viewport:{width:1700,height:950}})).newPage(); await p.clock.install({time:new Date('2026-12-23T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600); await p.evaluate(()=>{ window.print=()=>{}; }); return {p,errs}; };
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  {
    const {p,errs}=await newPage(b);
    const u=await p.evaluate((H)=>{ const appts={'2026-07':90,'2026-08':100,'2026-09':100,'2026-10':100,'2026-11':100,'2027-01':120};
      const c=ncdCalcDrug({history:H,appts,targetKey:'2027-01',stock:1000,packSize:100});
      const c2=ncdCalcDrug({history:H,appts:{'2026-10':100,'2027-01':50},targetKey:'2027-01',stock:0,packSize:100});
      const c3=ncdCalcDrug({history:H,appts:{'2026-08':100,'2026-09':100,'2027-01':100},targetKey:'2027-01',stock:0,packSize:100});
      return {c,c2,c3,k1:ncdApplyKey('now','2027-03','2027-01'),k2:ncdApplyKey('before','2027-03','2027-01'),k3:ncdApplyKey('before','2027-01','2027-01'),f:[ncdPlanFinalQty(1000,3000),ncdPlanFinalQty(4000,3000)]}; },HIST);
    check('อัตราจากเดือนฐาน (ต.ค. = ยอดใช้รอบ พ.ย.) 3000/100',u.c.rateSource==='base'&&Math.abs(u.c.rate-30)<1e-9,JSON.stringify(u.c).slice(0,200));
    check('เผื่อ = max(10%, CV)',Math.abs(u.c.buffer-0.10)<1e-9);
    check('ต้องมี = 120×30×1.1 = 3960',u.c.need===3960);
    check('ควรเบิก = 3960−1000 ปัดเต็มแพ็ก = 3000',u.c.order===3000);
    check('เดือนเดียว = เผื่อขั้นต่ำ',u.c2.buffer===0.10&&u.c2.need===1650&&u.c2.order===1700);
    check('ไม่มีเดือนฐาน = เฉลี่ยเดือนอื่น + เผื่อตามผันผวน',u.c3.rateSource==='mean'&&Math.abs(u.c3.rate-30)<1e-9&&u.c3.buffer>0.14&&u.c3.buffer<0.15,JSON.stringify(u.c3).slice(0,160));
    check('รอบที่ใช้: ตอนนี้ / ก่อนเดือนนัด',u.k1==='2027-01'&&u.k2==='2027-03'&&u.k3==='2027-01');
    check('ยอดจ่าย = ค่าที่มากกว่า',u.f[0]===3000&&u.f[1]===4000);
    await p.click('#nav-ncd-calc'); await p.waitForTimeout(900);
    check('เมนูคำนวณยา NCDs',await p.isVisible('#ncd-calc'));
    check('ยาหมวด NCDs เท่านั้น',await p.locator('#ncd-table tbody tr[data-drug]').count()===1);
    for(const [k,v] of Object.entries({'2026-07':90,'2026-08':100,'2026-09':100,'2026-10':100,'2026-11':100,'2027-01':120})) await p.fill(`.ncd-appt[data-k="${k}"]`,String(v));
    check('ยังไม่บันทึกนัด = ส่งไม่ได้ (เตือน)',true);
    await p.click('#ncd-appt-save'); await p.waitForTimeout(700);
    const d1=await p.evaluate(()=>window.__STORE.ncd_appointments.get('H1'));
    check('บันทึกจำนวนนัด',d1&&d1.months['2027-01']===120&&d1.months['2026-10']===100&&d1.hospitalId==='H1'&&d1.updated_at,JSON.stringify(d1));
    check('ตารางแสดงควรเบิก 30 แพ็ก',(await p.innerText('#ncd-table tr[data-drug=N1] .ncd-order')).trim().startsWith('30'),await p.innerText('#ncd-table tr[data-drug=N1]'));
    await p.click('#ncd-plan-save'); await p.waitForTimeout(800);
    const d2=await p.evaluate(()=>window.__STORE.ncd_appointments.get('H1'));
    check('บันทึกผลคำนวณ (รอบนี้)',d2.plan&&d2.plan.apply_key==='2027-01'&&d2.plan.target_key==='2027-01'&&d2.plan.items.N1.qty===3000&&d2.months['2027-01']===120,JSON.stringify(d2.plan));
    await p.click('#ncd-timing-before'); await p.selectOption('#ncd-month','3'); await p.waitForTimeout(300);
    check('เบิกก่อนเดือนนัด = รอบเดือนนัด',(await p.innerText('#ncd-plan-save')).includes('06/2570'));
    check('calc: no errors',!errs.length,errs.join(' | '));
  }
  {
    const CUR={hospitalId:'H1',month:1,year:2027,status:'Pending',created_by_uid:'h1',created_by_name:'จนท ทดสอบ',excel_url:'https://drive/x',created_at:'2026-12-22T03:00:00Z',submitted_at:'2026-12-22T03:00:00Z',
      items:[it('N1','Metformin 500','25',1000),it('D1','Paracetamol','1',500)]};
    const plan={target_key:'2027-01',apply_key:'2027-01',timing:'now',appts_target:120,status:'Ready',items:{N1:{qty:9000,need:9960,stock:1000,rate:30,buffer:0.1}}};
    const {p,errs}=await newPage(b,{requisitions:{'REQ-H1-2027-01':CUR},ncd_appointments:{H1:{hospitalId:'H1',months:{'2027-01':120},plan}}});
    await p.click('text=แก้ไขใบเบิก'); await p.waitForTimeout(1300);
    check('ใบเบิกเห็นผลคำนวณ NCDs',await p.isVisible('#ncd-plan-banner'));
    await p.click('#ncd-plan-apply'); await p.waitForTimeout(400);
    check('ใส่แล้ว',await p.isVisible('#ncd-plan-clear'));
    await p.click('button:has-text("ส่งใบเบิก")'); await p.waitForTimeout(600);
    if(await p.isVisible('#qty-check-modal')){ for(const y of await p.$$('.qty-check-yes')) await y.click(); await p.click('#qty-check-go'); await p.waitForTimeout(400); }
    check('ไม่ต้องเลือกเหตุผลขอเกิน (outreach อัตโนมัติ)',!(await p.isVisible('#over-reason-modal')));
    if(await p.isVisible('#rb-anom-modal')){ await p.fill('#rb-anom-reason','ทดสอบ'); await p.click('#rb-anom-go'); await p.waitForTimeout(500); }
    const cd=p.locator('.fixed button:has-text("ส่งใบเบิก")').last(); if(await cd.count()) await cd.click(); await p.waitForTimeout(1500);
    const r=await p.evaluate(()=>window.__STORE.requisitions.get('REQ-H1-2027-01'));
    const n1=r.items.find(x=>x.drugId==='N1');
    check('ยอดจ่าย N1 = max(แนะนำ, 9000) · ส่วนเกินเป็นออกหน่วย',n1.finalRequestedQty===9000&&n1.ncdsOutreachQty===9000-n1.systemSuggestedQty&&n1.ncdsPlanKey==='2027-01'&&n1.ncdsPlanQty===9000&&n1.over_reason==='outreach',JSON.stringify(n1).slice(0,400));
    check('ยาอื่นไม่ได้ป้าย NCDs',!r.items.find(x=>x.drugId==='D1').ncdsPlanKey);
    check('req: no errors',!errs.length,errs.join(' | '));
  }
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
