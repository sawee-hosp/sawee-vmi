// v6.42 เฟส D: ว.3/1 (ปี 2569) 25 ข้อ · ผู้ลงนามครบ 7 ตำแหน่ง แก้ได้ (ดินสอ) จำตามใบก่อน · ยอดยกมาจากใบเดือนก่อน · ใบเดิมเปิดแบบเดิม
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
const { chromium } = require(G+'/playwright');
const prevSigners=[{key:'requester',role:'ผู้เบิก',name:'นางสาว ก',position:'พยาบาลวิชาชีพ',date:'20/11/2569',show:true},
  {key:'rpst_head',role:'ผู้อนุมัติ',name:'นาย ข',position:'รก.ผอ.รพ.สต.ทดสอบ',date:'',show:true},
  {key:'pao',role:'ผู้อนุมัติ',name:'นาย ข',position:'รก.ผอ.รพ.สต.ทดสอบ ปฏิบัติราชการแทนนายกองค์การบริหารส่วนจังหวัดชุมพร',date:'',show:true},
  {key:'district',role:'สาธารณสุขอำเภอ',name:'',position:'สาธารณสุขอำเภอสวี',date:'',show:false},
  {key:'director',role:'ผู้อนุมัติ',name:'',position:'ผู้อำนวยการโรงพยาบาลสวี',date:'',show:true},
  {key:'dispenser',role:'ผู้จ่าย',name:'',position:'จพ.เภสัชกรรมปฏิบัติงาน',date:'',show:true},
  {key:'receiver',role:'ผู้รับ',name:'นางสาว ก',position:'พยาบาลวิชาชีพ',date:'',show:true}];
const prevRows=Array.from({length:27},(_,i)=>({id:'w'+String(i+1).padStart(2,'0'),target:'',carry:i===3?'3':'',request:i===3?11:0,opened:''}));
const oldRows=Array.from({length:26},(_,i)=>({id:'v'+String(i+1).padStart(2,'0'),target:i===0?'5':'',carry:'',served:'',opened:''}));
const base={
  master_drugs:{'17208':{drug_id:'17208',drug_name:'IPV',unit_id:'U1',type:'6',price:300,pack_size:1,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'ขวด'}},master_depts:{},config:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.ทดสอบ'}},config_par:{},current_excess:{},
  vmi_initial_counts:{H1:{hospital_id:'H1',exempt:true}},
  vaccine_requisitions:{
    'VAC-H1-2026-12':{hospitalId:'H1',month:12,year:2026,fiscal_year:2570,term:3,form_kind:'vaccine_w31',form_version:'w31-2569',labels:{toText:'ผู้อำนวยการโรงพยาบาลสวี'},signers:prevSigners,rows:prevRows,created_at:'2026-11-20T03:00:00Z'},
    'VAC-H1-2026-11':{hospitalId:'H1',month:11,year:2026,fiscal_year:2570,term:2,form_kind:'vaccine_w31',form_version:'w31-2567',labels:{signName:'ผู้ลงนามเดิม'},rows:oldRows,created_at:'2026-10-20T03:00:00Z'}},
  users:{h1:{name:'จนท ทดสอบ',position:'พยาบาลวิชาชีพ',role:'hospital',hospital_id:'H1',email:'h@x',line_user_id:'x'}}};
(async()=>{
  fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid:'h1'},collections:base})+';');
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const p=await (await b.newContext({viewport:{width:1500,height:950}})).newPage(); await p.clock.install({time:new Date('2026-12-23T10:00:00')});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600); await p.evaluate(()=>{ window.print=()=>{}; });
  {
    const x=await p.evaluate((ps)=>{ const s0=vaccineSignersFor(null,{hospitalName:'รพ.สต.ทดสอบ',userName:'จนท',userPosition:'พยาบาล'}); const s1=vaccineSignersFor({signers:ps},{userName:'คนอื่น'});
      return {n:VACCINE_ROW_TEMPLATE_2569.length,last:VACCINE_ROW_TEMPLATE_2569[26].name,names:VACCINE_ROW_TEMPLATE_2569.map(r=>r.name),s0,s1,c1:vaccineCarrySuggest({carry:'3',request:11},'4'),c2:vaccineCarrySuggest(null,'1'),old:buildVaccineRows('w31-2567').length}; },prevSigners);
    check('2569 มี 27 แถว (25 ข้อ)',x.n===27&&x.last.startsWith('25. HB'));
    check('ลำดับตามแบบฟอร์ม',['1. HB','2. BCG','6.1 PCV','6.2 PCV','10. DTP','18. HPV','24. MR'].every(k=>x.names.some(n=>n.startsWith(k))));
    check('ผู้ลงนามเริ่มต้น 7 ตำแหน่ง',x.s0.length===7&&x.s0[0].name==='จนท'&&x.s0[2].position.includes('ปฏิบัติราชการแทนนายก')&&x.s0[3].position==='สาธารณสุขอำเภอสวี'&&x.s0[5].position.includes('จพ.เภสัชกรรม'));
    check('จำผู้ลงนามจากใบก่อน (ไม่ยกวันที่)',x.s1[0].name==='นางสาว ก'&&x.s1[0].date===''&&x.s1[3].show===false);
    check('ยอดยกมาที่คาด',x.c1===10&&x.c2===null);
    check('รุ่นเดิมยังสร้างแถวเดิม',x.old===26);
  }
  await p.click('text=เบิกวัคซีน (ว.3/1)'); await p.waitForTimeout(900);
  check('ใบใหม่ 27 แถว',await p.locator('.vac-table tbody tr').count()===27);
  const tx=await p.innerText('.vac-sheet');
  check('มี PCV และ 25. HB',tx.includes('6.2 PCV (1 โดส)')&&tx.includes('25. HB (บุคลากรทางการแพทย์และสาธารณสุข) (1 โดส)'));
  check('ผู้ลงนาม 7 แถว',await p.locator('#vac-signers .vac-signrow').count()===7);
  check('ไอคอนดินสอ',await p.locator('#vac-signers .vac-pencil').count()===28);
  check('ชื่อจากใบก่อน',tx.includes('นาย ข')&&tx.includes('ปฏิบัติราชการแทนนายกองค์การบริหารส่วนจังหวัดชุมพร'));
  check('สสอ. ซ่อนตามใบก่อน',await p.locator('.vac-signrow[data-key=district].vac-sign-hidden').count()===1);
  // แก้ชื่อผู้จ่ายผ่านดินสอ
  await p.click('.vac-signrow[data-key=dispenser] .vac-sg-a .vac-dots .vac-pencil'); await p.keyboard.type('นาย จ่าย');
  await p.click('.vac-signrow[data-key=district] .vac-sign-toggle');
  check('ปุ่มเติมยอดยกมา',await p.isVisible('#vac-fill-carry'));
  await p.click('#vac-fill-carry'); await p.waitForTimeout(300);
  await p.click('button:has-text("บันทึกแบบฟอร์ม")'); await p.waitForTimeout(1200);
  const d=await p.evaluate(()=>window.__STORE.vaccine_requisitions.get('VAC-H1-2027-01'));
  check('บันทึกรุ่น 2569',d&&d.form_version==='w31-2569'&&d.rows.length===27,JSON.stringify(d||{}).slice(0,200));
  check('บันทึกผู้ลงนาม',d&&d.signers.length===7&&d.signers.find(x=>x.key==='dispenser').name==='นาย จ่าย'&&d.signers.find(x=>x.key==='district').show===true,JSON.stringify(d&&d.signers));
  check('ยอดยกมา IPV = 3+11',d&&d.rows.find(r=>r.id==='w04').carry==='14');
  // ความสูงตอนพิมพ์ ≤ 1 หน้า A4 (277 มม.)
  await p.emulateMedia({media:'print'});
  const h=await p.evaluate(()=>document.querySelector('.vac-sheet').getBoundingClientRect().height/3.7795);
  check('พิมพ์จบ 1 หน้า',h<=277,h.toFixed(1)+' mm');
  await p.screenshot({path:path.join(DIR,'v642_print.png'),fullPage:true});
  await p.emulateMedia({media:'screen'});
  // ใบเดิม (2567) เปิดแบบเดิม
  await p.selectOption('.no-print select >> nth=0','11'); await p.selectOption('.no-print select >> nth=1','2026'); await p.waitForTimeout(800);
  check('ใบเดิม 26 แถว + ลายเซ็นแบบเดิม',await p.locator('.vac-table tbody tr').count()===26&&await p.locator('.vac-sign').count()===1&&await p.locator('#vac-signers').count()===0);
  check('no errors',!errs.length,errs.join(' | '));
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
