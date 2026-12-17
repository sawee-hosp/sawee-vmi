// v6.41 เฟส C: แจ้งเตือนแอดมินผ่าน ntfy (api/admin-notify) · ส่งกลับใบ รบ.301 ผิดรูปแบบ + แจ้ง LINE
const G=require('child_process').execSync('npm root -g').toString().trim();
const fs=require('fs'),path=require('path');const DIR=__dirname;
const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
// ---- api/admin-notify (mock core + fetch) ----
const API=process.env.API_DIR||path.join(DIR,'..','api');
async function apiTests(){
  const store={'requisitions/REQ1':{hospitalId:'H1',status:'Pending',month:1,year:2027,submitted_at:'2026-12-22T03:00:00Z',excel_url:'https://drive/x',rb301_review:'pending',items:[{drugId:'D1',price:50,packSize:100,dispenseQty:200,type:'1'},{drugId:'V1',type:'6',dispenseQty:10,price:1,packSize:1}]},
    'master_hospitals/H1':{hospital_name:'รพ.สต.ทดสอบ'},'requisitions/REQ2':{hospitalId:'H2',status:'Pending',items:[]},'rpst_emergency/E1':{hospitalId:'H1',status:'Approved',created_at:'2026-12-22T04:00:00Z',form_date:'2026-12-22',items:[{drugId:'D1'}],reason:'ยาหมด'}};
  const users={tokH:{uid:'h1',hospital_id:'H1',role:'hospital',name:'จนท'},tokA:{uid:'a1',role:'admin'}};
  const fake={env:k=>process.env[k]||'',SITE:()=>'https://site',fsGet:async p=>store[p]?JSON.parse(JSON.stringify(store[p])):null,fsSet:async(p,d)=>{store[p]=d;},
    verifyUser:async t=>{ if(!users[t]) throw Object.assign(new Error('bad'),{status:401}); return users[t]; },isAdminRole:r=>r==='admin',readJson:async r=>r.body,thb:v=>Number(v||0).toFixed(2),nowTs:()=>({__ts:'now'})};
  const corePath=require.resolve(path.join(API,'_lib','core.js')); require.cache[corePath]={id:corePath,filename:corePath,loaded:true,exports:fake};
  const sent=[]; global.fetch=async(url,opt)=>{ sent.push({url,body:JSON.parse(opt.body),auth:opt.headers.Authorization}); return {ok:true,status:200,text:async()=>''}; };
  const h=require(path.join(API,'admin-notify.js'));
  const call=async(body)=>{ let out; await h({method:'POST',body},{status:c=>({json:j=>{out={c,j};}})}); return out; };
  delete process.env.NTFY_TOPIC;
  let r=await call({idToken:'tokH',collection:'requisitions',id:'REQ1'}); check('ไม่มี topic = ข้าม',r.j.skipped==='no_topic'&&!sent.length);
  process.env.NTFY_TOPIC='sawee-test-topic';
  r=await call({idToken:'tokA',collection:'requisitions',id:'REQ1'}); check('แอดมินทำเอง = ไม่แจ้ง',r.j.skipped==='admin'&&!sent.length);
  r=await call({idToken:'tokH',collection:'requisitions',id:'REQ2'}); check('ใบของ รพ.สต. อื่น = 403',r.c===403&&!sent.length);
  r=await call({idToken:'tokH',collection:'users',id:'h1'}); check('collection ไม่อนุญาต = 400',r.c===400);
  r=await call({idToken:'tokH',collection:'requisitions',id:'REQ1'});
  const m=sent[0]&&sent[0].body;
  check('ส่ง ntfy ใบเบิกใหม่',r.j.sent===true&&m.topic==='sawee-test-topic'&&m.title.includes('รพ.สต.ทดสอบ')&&m.message.includes('1 รายการ')&&m.message.includes('100.00')&&m.message.includes('รบ.301 รอตรวจ')&&m.message.includes('04/2570'),JSON.stringify(m));
  r=await call({idToken:'tokH',collection:'requisitions',id:'REQ1'}); check('ซ้ำ = ไม่ส่งซ้ำ',r.j.skipped==='duplicate'&&sent.length===1);
  store['requisitions/REQ1'].submitted_at='2026-12-23T03:00:00Z';
  r=await call({idToken:'tokH',collection:'requisitions',id:'REQ1'}); check('ส่งใหม่หลังแก้ = แจ้งอีก',r.j.sent===true&&sent.length===2);
  r=await call({idToken:'tokH',collection:'rpst_emergency',id:'E1'}); check('ใบ ฉ priority 5',r.j.sent&&sent[2].body.priority===5&&sent[2].body.title.includes('ใบ ฉ'));
  check('ไม่มีข้อมูลผู้ป่วยในข้อความ',sent.every(s=>!/HN|hn|เลขบัตร/.test(s.body.message)));
  process.env.NTFY_TOKEN='tk'; store['requisitions/REQ1'].submitted_at='2026-12-24T03:00:00Z'; await call({idToken:'tokH',collection:'requisitions',id:'REQ1'});
  check('NTFY_TOKEN ใส่ Authorization',sent[sent.length-1].auth==='Bearer tk'); delete process.env.NTFY_TOKEN;
}
const { chromium } = require(G+'/playwright');
const base={
  master_drugs:{D1:{drug_id:'D1',drug_name:'Paracetamol',unit_id:'U1',type:'1',price:50,pack_size:100,status:'Active'}},
  master_unit:{U1:{unit_id:'U1',unit_name:'เม็ด'}},config:{signers:{director_name:'ผอ',director_position:'ผอ'}},master_depts:{},
  master_hospitals:{H1:{hospital_id:'H1',hospital_name:'รพ.สต.ทดสอบ'}},config_par:{p1:{hospital_id:'H1',drug_id:'D1',par_qty:1500}},current_excess:{},
  vmi_initial_counts:{H1:{hospital_id:'H1',exempt:true}},
  users:{h1:{name:'จนท ทดสอบ',role:'hospital',hospital_id:'H1',email:'h@x',line_user_id:'x'},a1:{name:'แอดมิน',role:'admin',email:'a@x',line_user_id:'x'}}};
const REQ={hospitalId:'H1',month:1,year:2027,status:'Pending',created_by_uid:'h1',created_by_name:'จนท',submitted_at:'2026-12-22T03:00:00Z',created_at:'2026-12-22T03:00:00Z',
  items:[{drugId:'D1',name:'Paracetamol',unit:'เม็ด',packSize:100,price:50,type:'1',usage:100,prevExcess:0,dispenseQty:200,finalRequestedQty:200}]};
const newPage=async(b,uid,extra,when)=>{ fs.writeFileSync(path.join(DIR,'seed.js'),'window.__SEED='+JSON.stringify({user:{uid},collections:Object.assign({},base,extra||{})})+';');
  const p=await (await b.newContext({viewport:{width:1500,height:950}})).newPage(); await p.clock.install({time:new Date(when||'2026-12-23T10:00:00')}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route('http://127.0.0.1/**', r=>r.fulfill({contentType:'application/json',body:'{"ok":true}'}));
  await p.goto('file://'+path.join(DIR,'t_app.html')); await p.waitForTimeout(1600); await p.evaluate(()=>{ window.print=()=>{}; });
  if(await p.isVisible('#director-modal')) await p.click('#director-modal button:has-text("ไว้ทีหลัง")');
  return {p,errs}; };
(async()=>{
  await apiTests();
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  // 1) แอดมินส่งกลับ รบ.301 ผิดรูปแบบ
  {
    const {p,errs}=await newPage(b,'a1',{requisitions:{'REQ-H1-2027-01':REQ}});
    await p.click('text=REQ-H1-2027-01'); await p.waitForTimeout(900);
    check('ปุ่มส่งกลับ รบ.301',await p.isVisible('#req-reject-rb'));
    await p.click('#req-reject-rb'); await p.waitForTimeout(300);
    check('ยังไม่เลือกเหตุผล = กดไม่ได้',await p.isDisabled('#rb-reject-go'));
    await p.click('.rb-reject-opt[data-k=other]'); check('อื่น ๆ ต้องระบุ',await p.isDisabled('#rb-reject-go'));
    await p.click('.rb-reject-opt[data-k=period]'); await p.fill('#rb-reject-note','ไฟล์เป็นช่วง 1-30 พ.ย.');
    await p.click('#rb-reject-go'); await p.waitForTimeout(1200);
    const st=await p.evaluate(()=>({r:window.__STORE.requisitions.get('REQ-H1-2027-01'),a:[...window.__STORE.audit_logs.values()].map(x=>x.action)}));
    check('ใบเป็น Rejected + เหตุผล',st.r.status==='Rejected'&&st.r.reject_kind==='rb301'&&st.r.reject_reason==='period'&&st.r.reject_reason_text.includes('ช่วงวันที่')&&st.r.reject_note==='ไฟล์เป็นช่วง 1-30 พ.ย.',JSON.stringify(st.r).slice(0,300));
    check('audit',st.a.includes('REQUISITION_REJECT_RB301'));
    check('admin: no errors',!errs.length,errs.join(' | '));
  }
  // 2) รพ.สต. เห็นเหตุผล · ส่งใบ ฉ → เรียกแจ้งแอดมิน
  {
    const R2={...REQ,status:'Rejected',reject_kind:'rb301',reject_reason:'period',reject_reason_text:'ช่วงวันที่ของไฟล์ รบ.301 ไม่ตรงรอบ',reject_note:'ไฟล์เป็นช่วง 1-30 พ.ย.'};
    const {p,errs}=await newPage(b,'h1',{requisitions:{'REQ-H1-2027-01':R2}});
    check('แดชบอร์ดแสดงเหตุผลส่งกลับ',await p.isVisible('#dash-reject-reason'));
    await p.click('text=แก้ไขและส่งใหม่'); await p.waitForTimeout(1200);
    check('หน้าแก้ใบแสดงเหตุผล',await p.isVisible('#req-rejected-reason')&&(await p.innerText('#req-rejected-reason')).includes('1-30 พ.ย.'));
    await p.click('text=เบิกยาฉุกเฉิน (ใบ ฉ)'); await p.waitForTimeout(800);
    await p.click('#em-new'); await p.waitForTimeout(300);
    await p.fill('#em-search','Para'); await p.waitForTimeout(200); await p.click('#emergency-view button:has-text("Paracetamol")');
    await p.fill('#em-form tbody input[type=number]','500'); await p.fill('#em-reason','ยาหมดก่อนรอบ'); await p.waitForTimeout(200);
    await p.click('#em-save'); await p.waitForTimeout(1200);
    const log=await p.evaluate(()=>window.__rxNotifyLog||[]);
    check('ใบ ฉ เรียกแจ้งแอดมิน',log.some(x=>x.startsWith('rpst_emergency/')),log.join(','));
    check('hospital: no errors',!errs.length,errs.join(' | '));
  }
  console.log(res.join('\n')); await b.close();
})().catch(e=>{console.error('HARNESS',e.message); console.log(res.join('\n')); process.exit(1);});
