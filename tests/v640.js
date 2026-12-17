// v6.40 เฟส B: แอดมินแก้ผลนับยาตั้งต้นหลังยืนยัน (ปรับ Lot + เครดิตเฉพาะส่วนต่าง) · ป้าย +n[ฉ.] · ช่องยอดเหลือ = ยอดนับ
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
const { chromium } = require(G+'/playwright');
const base={
  master_drugs:{D1:{drug_id:'D1',drug_name:'Paracetamol',unit_id:'U1',type:'1',price:50,pack_size:100,status:'Active'},D2:{drug_id:'D2',drug_name:'Amoxicillin',unit_id:'U1',type:'1',price:80,pack_size:100,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_depts:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.ทดสอบ'}},
  config_par:{p1:{hospital_id:'H1',drug_id:'D1',par_qty:1500},p2:{hospital_id:'H1',drug_id:'D2',par_qty:300}},
  current_excess:{'H1_D1':{hospital_id:'H1',drug_id:'D1',excess_balance:400},'H1_D2':{hospital_id:'H1',drug_id:'D2',excess_balance:0}},
  vmi_initial_counts:{H1:{hospital_id:'H1',status:'Completed',count_id:'INITX',count_ymd:'2026-12-21',completed_at:'2026-12-21T09:00:00Z',
    items:{D1:{state:'counted',lots:[{lot_no:'L1',expiry:'20271231',exp_text:'31/12/2027',qty:300},{lot_no:'L2',expiry:'20280630',exp_text:'30/06/2028',qty:100}]},D2:{state:'none',lots:[]}}}},
  vmi_virtual_lots:{'H1__INIT__INITX__D1__0':{hospital_id:'H1',drug_id:'D1',lot_no:'L1',expiry:'20271231',remaining_qty:250,initial_qty:300,active:true,source_type:'INITIAL_COUNT',count_id:'INITX'},
    'H1__INIT__INITX__D1__1':{hospital_id:'H1',drug_id:'D1',lot_no:'L2',expiry:'20280630',remaining_qty:100,initial_qty:100,active:true,source_type:'INITIAL_COUNT',count_id:'INITX'}},
  vmi_stock_counts:{'H1-INIT-INITX':{hospital_id:'H1',kind:'INITIAL',count_id:'INITX',items:[{drug_id:'D1',counted:400,pack_size:100,price:50},{drug_id:'D2',counted:0,none:true,pack_size:100,price:80}]}},
  users:{h1:{name:'จนท ทดสอบ',role:'hospital',hospital_id:'H1',email:'h@x',line_user_id:'x'},a1:{name:'แอดมิน',role:'admin',email:'a@x',line_user_id:'x'}}};
const newPage=async(b,uid,extra,when)=>{ fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid},collections:Object.assign({},base,extra||{})})+';');
  const p=await (await b.newContext({viewport:{width:1500,height:950}})).newPage(); await p.clock.install({time:new Date(when||'2026-12-23T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route('http://127.0.0.1/**', r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600); await p.evaluate(()=>{ window.print=()=>{}; });
  if(await p.isVisible('#director-modal')) await p.click('#director-modal button:has-text("ไว้ทีหลัง")');
  return {p,errs}; };
(async()=>{
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  // 1) แอดมินแก้ผลนับ: L1 300 → 320 (remaining 250 → 270), ลบ L2, D2 จากไม่มียา → 50
  {
    const {p,errs}=await newPage(b,'a1');
    await p.click('text=สถานะตรวจนับ รพ.สต.'); await p.waitForTimeout(800);
    await p.click('#init-count-admin button:has-text("เปิดหน้านับ")'); await p.waitForTimeout(1500);
    check('การ์ดนับเสร็จ + ปุ่มแก้ผลนับ',await p.isVisible('#init-count-done')&&await p.isVisible('#init-count-admin-edit'));
    await p.click('#init-count-admin-edit'); await p.waitForTimeout(500);
    check('โหมดแก้ผลนับ',await p.isVisible('#init-count-fix-note')&&!(await p.isVisible('#init-count-apply')));
    const r1=p.locator('#ic-row-D1');
    await r1.locator('.ic-qty').first().fill('320');
    await r1.locator('.ic-lot-del').nth(1).click(); await p.waitForTimeout(200);
    await p.locator('#ic-row-D2 .ic-none').click(); await p.waitForTimeout(200);
    await p.locator('#ic-row-D2 .ic-exp').first().fill('31/01/2028'); await p.locator('#ic-row-D2 .ic-qty').first().fill('50');
    await p.waitForTimeout(1200);
    await p.click('#init-count-admin-save'); await p.waitForTimeout(1800);
    const st=await p.evaluate(()=>({lots:Object.fromEntries([...window.__STORE.vmi_virtual_lots.entries()]),ex:Object.fromEntries([...window.__STORE.current_excess.entries()].map(([k,v])=>[k,v.excess_balance])),
      cnt:window.__STORE.vmi_stock_counts.get('H1-INIT-INITX'),ev:[...window.__STORE.vmi_stock_events.values()].filter(e=>e.source==='INITIAL_COUNT_FIX'),audit:[...window.__STORE.audit_logs.values()].map(a=>a.action)}));
    const l0=st.lots['H1__INIT__INITX__D1__0'],l1=st.lots['H1__INIT__INITX__D1__1'];
    check('L1 initial 320 remaining 270 (คงยอดที่ใช้ไปแล้ว)',l0.initial_qty===320&&l0.remaining_qty===270,JSON.stringify(l0));
    check('L2 ที่ลบ = 0 ไม่ active',l1.remaining_qty===0&&l1.active===false&&l1.initial_qty===0);
    const d2=Object.entries(st.lots).filter(([k,l])=>l.drug_id==='D2');
    check('D2 ล็อตใหม่ 50',d2.length===1&&d2[0][1].remaining_qty===50&&d2[0][1].source_type==='INITIAL_COUNT');
    check('เครดิตปรับตามส่วนต่าง (D1 400−80=320, D2 0+50)',st.ex.H1_D1===320&&st.ex.H1_D2===50,JSON.stringify(st.ex));
    check('ผลนับ INITIAL ปรับ',st.cnt.items.find(x=>x.drug_id==='D1').counted===320&&st.cnt.items.find(x=>x.drug_id==='D2').counted===50);
    check('เหตุการณ์ + audit',st.ev.length===3&&st.audit.includes('INITIAL_COUNT_ADMIN_FIX'),st.ev.length+' '+st.audit.join(','));
    // กดแก้แล้วบันทึกซ้ำโดยไม่เปลี่ยน = ไม่ทำอะไร
    await p.click('#init-count-admin-edit'); await p.waitForTimeout(300); await p.click('#init-count-admin-save'); await p.waitForTimeout(1200);
    const n2=await p.evaluate(()=>[...window.__STORE.vmi_stock_events.values()].filter(e=>e.source==='INITIAL_COUNT_FIX').length);
    check('บันทึกซ้ำไม่ปรับซ้ำ',n2===3,String(n2));
    check('admin: no errors',!errs.length,errs.join(' | '));
  }
  // 2) ป้าย +n[ฉ.] และยอดเหลือ = ยอดนับ ในหน้าดูใบ
  {
    const REQ={hospitalId:'H1',month:1,year:2027,status:'Pending',created_by_uid:'h1',created_by_name:'จนท',submitted_at:'2026-12-22T03:00:00Z',created_at:'2026-12-22T03:00:00Z',initial_count_base:{count_id:'INITX',count_ymd:'2026-12-21'},
      items:[{drugId:'D1',name:'Paracetamol',unit:'เม็ด',packSize:100,price:50,type:'1',usage:900,prevExcess:400,dispenseQty:1500,finalRequestedQty:1500,emergencyQty:300,emergencyInStock:true,actualStock:420,actualStockTouched:true,actualStockFromInitial:true,initialCountYmd:'2026-12-21',targetVMI:1500}]};
    const {p,errs}=await newPage(b,'a1',{requisitions:{'REQ-H1-2027-01':REQ}});
    await p.click('text=REQ-H1-2027-01'); await p.waitForTimeout(1000);
    const badge=await p.$$eval('.em-badge',els=>els.map(e=>e.textContent));
    check('ป้าย +3[ฉ.]',badge.length>0&&badge.every(t=>t==='+3[ฉ.]'),badge.join('|'));
    const cell=await p.$$eval('.init-stock-cell',els=>els.map(e=>e.textContent));
    check('ยอดเหลือ = ยอดนับ 4(20)',cell.length>0&&cell[0].includes('4(20)')&&cell[0].includes('ยอดนับ'),cell.join('|'));
    check('หมายเหตุ [ฉ.]',(await p.innerText('#em-note-view')).includes('[ฉ.]'));
    check('view: no errors',!errs.length,errs.join(' | '));
  }
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
