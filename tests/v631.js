// v6.31: รอบห้องยาเลื่อน +7 วันตั้งแต่ 2027 · ใบห้องยาหน่วยย่อย/ไม่ตัดบรรทัด · ผู้จ่ายว่าง · ลายน้ำไม่พิมพ์
const fs=require('fs'),vm=require('vm');const res=[];const check=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
const store={};const stub=()=>new Proxy(function(){},{get:(t,k)=>k==='apps'?[1]:k===Symbol.toPrimitive?()=>'':stub(),apply:()=>stub()});
const sb={console:{log(){},warn(){},error(){}},firebase:stub(),localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=String(v)},document:stub(),navigator:stub(),location:stub(),setTimeout,Date,Math,JSON,Intl};
sb.addEventListener=()=>{};
sb.window=sb;vm.createContext(sb);
let src=fs.readFileSync(__dirname+'/shared.js','utf8');
try{vm.runInContext(src+';this.__x={setTypeOrder,pharmacyRounds,pharmacyRoundDate,buildInternalReqFormHtml,internalSignersFor,signersForSave};',sb);}catch(e){console.log('load',e.message);}
const X=sb.__x;
check('ก่อน 2027 ไม่เลื่อน',X.pharmacyRoundDate('2026-12-23')==='2026-12-23');
check('2027 เลื่อน +7',X.pharmacyRoundDate('2027-01-06')==='2027-01-13');
const rr=X.pharmacyRounds([{id:'a',round_no:7,round_date:'2027-01-06'}]);check('เลขรอบคงเดิม',rr[0].round_no===7&&rr[0].base_round_date==='2027-01-06');
const it={drugId:'D1',name:'Inj X',unit:'ampoule-extra-long',packSize:10,price:5,type:'1',usage:12.2,onHand:37.8,targetQty:50,requestQty:20,dispenseQty:20,source:'usage'};
const req={kind:'pharmacy',dept_name:'ห้องยา',items:[it],sign_people:[{},{},{},{name:'เทิดพงษ์',position:''}]};
let h=X.buildInternalReqFormHtml({req,formNo:'1/2570',formDate:'2026-12-01'});
check('ยอดใช้ปัดขึ้น 2 แพ็ก',h.includes('<td class="c">2</td>'));check('ยอดเหลือปัดลง 3 แพ็ก',h.includes('<td class="c">3</td>'));check('ยอดเหลือไม่น้ำเงิน',!h.includes('c blue">3'));
check('จำนวนจ่ายน้ำเงิน',h.includes('class="c b blue"'));check('หน่วย nowrap',/td\.muted\{[^}]*nowrap/.test(h));
store.rxfill_ph_subunit='0';h=X.buildInternalReqFormHtml({req,formNo:'1/2570',formDate:'2026-12-01'});check('ปิดตัวเลือก = วงเล็บ',h.includes('1(3)')||h.includes('3(7)'));
const s=X.internalSignersFor(req,[{},{},{},{name:'เทิดพงษ์'}]);check('ผู้จ่ายว่าง (ชื่อเก่าไม่ manual)',s[3].name==='');
const s2=X.internalSignersFor({sign_people:[{},{},{},{name:'ก',manual:true}]});check('ผู้จ่ายที่พิมพ์เองคงอยู่',s2[3].name==='ก');
const hd=X.buildInternalReqFormHtml({req:{kind:'dept',dept_name:'ซักฟอก',items:[it]},formNo:'1',formDate:'2026-12-01'});check('ลายน้ำซ่อนตอนพิมพ์',hd.includes('@media print{.wm{display:none'));
{const it2=Object.assign({},it,{type:'2',name:'Amlo'});X.setTypeOrder(['2','1']);const h3=X.buildInternalReqFormHtml({req:{kind:'pharmacy',items:[it,it2]},formNo:'1',formDate:'2026-12-01'});check('ลำดับหมวดตามที่ตั้ง',h3.indexOf('Amlo')<h3.indexOf('Inj X'));check('หมวดพื้นเทา',h3.includes('.items .grp td{background:#e6e6e6'));}
process.stdout.write(res.join('\n')+'\n');
