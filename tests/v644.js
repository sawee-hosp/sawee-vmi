// v6.44 ใบเบิกห้องยา 3 ส่วน: ตามยอดใช้ · ยาโครงการ (ตัดตามยอดจ่ายผู้ป่วย) · เวชภัณฑ์ (ดึงทุกรายการ + lot INVS → นับได้ → ตัดให้ตรง)
const G=require('child_process').execSync('npm root -g').toString().trim();
const { chromium } = require(G+'/playwright'); const fs=require('fs'), path=require('path'); const DIR=__dirname;
const res=[]; const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid:'ph1'},collections:{
  master_drugs:{
    D001:{drug_id:'D001',drug_name:'Paracetamol 500 mg tab',unit_id:'U1',type:'1',price:250,pack_size:1000,hosxp_code:'1000001'},
    PJ1:{drug_id:'PJ1',drug_name:'Methadone project syrup',unit_id:'U1',type:'5',price:10,pack_size:100,hosxp_code:'1000005'},
    S1:{drug_id:'S1',drug_name:'Gauze 3x3 sterile',unit_id:'U2',type:'32',price:5,pack_size:1},
    S2:{drug_id:'S2',drug_name:'Syringe 5 ml',unit_id:'U2',type:'32',price:2,pack_size:1},
    S3:{drug_id:'S3',drug_name:'Old catheter (ยกเลิก)',unit_id:'U2',type:'32',price:2,pack_size:1,discontinued_all:true}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'},U2:{unit_id:'U2',unit_name:'ชิ้น'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_hospitals:{},
  master_depts:{PHARM:{dept_id:'PHARM',dept_name:'ห้องยา OPD',kind:'pharmacy',cover_days:30,active:true,head_name:'หัวหน้า',head_position:'ภก'}},
  users:{ph1:{name:'ภก',role:'pharmacy',dept_id:'PHARM',email:'p@x'}},internal_stock:{},internal_requisitions:{},req_rounds:{}}})+';');
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const p=await (await b.newContext({viewport:{width:1700,height:950}})).newPage(); await p.clock.install({time:new Date('2026-11-10T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const calls=[];
  await p.route('http://127.0.0.1/**', async r=>{ const body=JSON.parse(r.request().postData()||'{}'); calls.push(body); let data={ok:true};
    if(body.action==='hosxp_usage') data={ok:true,days:30,count:2,rows:[{icode:'1000001',opd_qty:3000,ipd_qty:0},{icode:'1000005',opd_qty:120.4,ipd_qty:30}]};
    if(body.action==='invs_lots'){ const all={D001:[{lot_no:'P1',expiry:'20280101',qty:50000}],PJ1:[{lot_no:'J1',expiry:'20280101',qty:100}],S1:[{lot_no:'G1',expiry:'20270301',qty:30},{lot_no:'G2',expiry:'20280101',qty:20}],S2:[{lot_no:'Y1',expiry:'20290101',qty:10}]};
      const lots={}; (body.drug_ids||[]).forEach(id=>{ if(all[id]) lots[id]=all[id]; }); data={ok:true,lots}; }
    await r.fulfill({contentType:'application/json',body:JSON.stringify(data)}); });
  await p.goto('file://'+path.join(DIR,'t_internal.html')); await p.waitForSelector('text=ใบเบิกของฉัน');
  await p.evaluate(()=>{ try{ localStorage.setItem('rxfill_ph_asu','0'); localStorage.setItem('rxfill_ph_hide_types','["5","6"]'); }catch(e){} });
  // unit checks
  const u=await p.evaluate(()=>({a:phSectionOf('5'),b:phSectionOf('32'),c:phSectionOf('1'),d:phSectionOf('40',{'40':'เวชภัณฑ์มิใช่ยา'}),cut:phSupplyCut(50,35),over:phSupplyCut(50,60),none:phSupplyCut(null,3)}));
  check('phSectionOf: 5=project · 32/ชื่อเวชภัณฑ์=supply · อื่น=usage',u.a==='project'&&u.b==='supply'&&u.c==='usage'&&u.d==='supply',JSON.stringify(u));
  check('phSupplyCut: ตัด = INVS − นับ · นับเกิน = over',u.cut.cut===15&&u.cut.over===0&&u.over.cut===0&&u.over.over===10&&u.none===null);
  await p.click('button:has-text("สร้างใบเบิก")'); await p.click('button:has-text("สร้างใบเบิกต่อ")'); await p.waitForSelector('text=สร้างใบเบิกห้องยา');
  await p.waitForTimeout(900);
  check('เปิดหน้า: ดึง lot INVS ของเวชภัณฑ์อัตโนมัติ',calls.some(c=>c.action==='invs_lots'&&(c.drug_ids||[]).includes('S1')&&(c.drug_ids||[]).includes('S2')),JSON.stringify(calls.map(c=>c.action)));
  await p.fill('#usage-from','2026-10-01').catch(()=>{}); await p.fill('#usage-to','2026-10-30');
  await p.click('button:has-text("ดึงยอดใช้จาก HOSxP")'); await p.waitForSelector('text=Paracetamol 500 mg tab'); await p.waitForTimeout(1200);
  check('หลังดึงยอดใช้ ดึง lot ยาที่เพิ่มเข้ามา (D001/PJ1)',calls.some(c=>c.action==='invs_lots'&&(c.drug_ids||[]).includes('D001')));
  check('ยาโครงการ (หมวด 5) อยู่ในตารางเป็นค่าเริ่มต้น (ไม่สนค่าซ่อนเดิม)',await p.isVisible('text=Methadone project syrup'));
  check('ยกเลิกใช้ไม่ถูกดึงมา',!(await p.isVisible('text=Old catheter (ยกเลิก)')));
  await p.click('button:has-text("ยาโครงการ (ตัดตามผู้ป่วย)")'); await p.waitForTimeout(200);
  check('ยาโครงการ: แนะนำ = ยอดจ่ายผู้ป่วยปัดขึ้น 151',(await p.inputValue('input[aria-label="เบิกจริง Methadone project syrup"]'))==='100',await p.inputValue('input[aria-label="เบิกจริง Methadone project syrup"]'));
  const pj=(await p.locator('tr',{hasText:'Methadone project syrup'}).first().innerText()).replace(/\s+/g,' ');
  check('ยาโครงการ: ป้าย + จำกัดตามคงคลัง 100 (ยอดใช้ 151)',pj.includes('ยาโครงการ · ตัดตามผู้ป่วย')&&pj.includes('151')&&pj.includes('จำกัดตามคงคลัง'),pj.slice(0,300));
  await p.click('button:has-text("เวชภัณฑ์ (ตรวจนับ)")'); await p.waitForTimeout(200);
  check('เวชภัณฑ์: ทุกรายการแม้ไม่มียอดใช้ + คำแนะนำ',await p.isVisible('#ph-supply-tip')&&await p.isVisible('text=Gauze 3x3 sterile')&&await p.isVisible('text=Syringe 5 ml'));
  const s1=(await p.locator('tr',{hasText:'Gauze 3x3 sterile'}).first().innerText()).replace(/\s+/g,' ');
  check('เวชภัณฑ์: แสดงทุก lot + คงเหลือ',/G1[^]*คงเหลือ 30[^]*G2[^]*คงเหลือ 20/.test(s1)&&(await p.inputValue('input[aria-label="เบิกจริง Gauze 3x3 sterile"]'))==='0',s1.slice(0,300));
  await p.fill('input[aria-label="นับได้ Gauze 3x3 sterile"]','35'); await p.press('input[aria-label="นับได้ Gauze 3x3 sterile"]','Enter'); await p.waitForTimeout(250);
  const s1b=(await p.locator('tr',{hasText:'Gauze 3x3 sterile'}).first().innerText()).replace(/\s+/g,' ');
  check('นับได้ 35 จาก INVS 50 → ตัด 15 หยิบ lot G1 (FEFO)',(await p.inputValue('input[aria-label="เบิกจริง Gauze 3x3 sterile"]'))==='15'&&/G1 [^[]*\[15\]/.test(s1b),s1b.slice(0,300));
  await p.fill('input[aria-label="นับได้ Syringe 5 ml"]','12'); await p.press('input[aria-label="นับได้ Syringe 5 ml"]','Enter'); await p.waitForTimeout(250);
  check('นับได้มากกว่า INVS = ไม่ตัด + เตือน',(await p.inputValue('input[aria-label="เบิกจริง Syringe 5 ml"]'))==='0'&&await p.isVisible('.ph-supply-over'));
  // ส่งใบ
  await p.click('button:has-text("ส่งใบเบิก")'); await p.waitForTimeout(300);
  await p.locator('.fixed button:has-text("ส่งใบเบิก")').last().click(); await p.waitForTimeout(1500);
  const doc=await p.evaluate(()=>{ const m=window.__STORE.internal_requisitions; return [...m.values()][0]; });
  const g=doc&&doc.items.find(i=>i.drugId==='S1'), pjI=doc&&doc.items.find(i=>i.drugId==='PJ1'), z=doc&&(doc.zero_rows||[]).find(i=>i.drugId==='S2');
  check('ใบ: เวชภัณฑ์ ph_section/countedQty/lotTotalBefore/จำนวนตัด',g&&g.ph_section==='supply'&&g.countedQty===35&&g.lotTotalBefore===50&&g.dispenseQty===15&&g.lotPlan.length===1,JSON.stringify(g||doc).slice(0,300));
  check('ใบ: ยาโครงการ ph_section project',pjI&&pjI.ph_section==='project'&&pjI.dispenseQty===100);
  check('ใบ: เวชภัณฑ์ที่นับแต่ไม่ตัด เก็บใน zero_rows',z&&z.countedQty===12&&z.lotTotalBefore===10,JSON.stringify(z));
  const html=await p.evaluate((d)=>buildInternalReqFormHtml({req:d,formDate:'2026-11-10',subUnit:false}),doc);
  check('ใบพิมพ์: หัวหมวดเวชภัณฑ์/ยาโครงการระบุวิธีตัด',html.includes('ตรวจนับ ตัดให้ตรงของจริง')&&html.includes('ตัดตามยอดจ่ายผู้ป่วย'));
  const row=(html.split('Gauze 3x3 sterile')[1]||'').split('</tr>')[0];
  check('ใบพิมพ์: แถวเวชภัณฑ์ ยอดเหลือ = นับได้ 35 · Target = INVS 50 · จ่าย 15',/>35</.test(row)&&/tgt">50</.test(row)&&/blue">15</.test(row),row.slice(0,400));
  check('no errors', !errs.length, errs.join(' | '));
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
