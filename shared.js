// ============================================================
// Sawee Rxfill — shared.js (v6.5.1)
// ไฟล์รวม: Firebase init, ค่าคงที่, utility functions
// ใช้ร่วมกันทุกหน้า — ห้ามมี JSX (ไม่ผ่าน Babel)
// ============================================================

// ─── Firebase Config & Init ───────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyAnzXAEkH8Zz0Ur4lCQ00qa4UqYATTikAs",
  authDomain: "sawee-rxfill.firebaseapp.com",
  projectId: "sawee-rxfill",
  storageBucket: "sawee-rxfill.firebasestorage.app",
  messagingSenderId: "186506077335",
  appId: "1:186506077335:web:71c5f6f90bb26e767df5d2",
  measurementId: "G-XFL0L1L213"
};

const GAS_DRIVE_URL = "https://script.google.com/macros/s/AKfycbyEXNTj0se5egi1TrX_4Ew47HgfUNGc2fvjf00FpGtQYpi6toSZH-1QMnWLeQopJx-IPA/exec";

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
// บางเครือข่าย (พร็อกซีโรงพยาบาล / ส่วนขยายเบราว์เซอร์) ตัดการเชื่อมต่อแบบ WebChannel ของ Firestore
// ทำให้ Console ขึ้น 'Listen ... 404 / transport errored' เป็นระยะ บังคับใช้ long-polling แทนจึงเงียบและเสถียรกว่า
try { db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { console.warn('firestore settings skipped', e); }
const auth = firebase.auth();

// ─── Constants ────────────────────────────────────────────
const THAI_MONTHS = ["มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน","กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"];
const DEFAULT_DRUG_TYPES = { '1': 'ยา', '3': 'สมุนไพร', '6': 'วัคซีน', '25': 'ยาสำหรับโรคเรื้อรัง (NCDs)', '32': 'เวชภัณฑ์ทางการแพทย์' };

const APP_SCHEMA_VERSION = 18;
const APP_VERSION = '6.44.0';
// Local INVS Bridge: รันผ่าน XAMPP บนเครื่อง Admin ที่เชื่อมฐาน INVS ได้
const INVS_BRIDGE_URL = 'http://127.0.0.1/SaweeRefill/invs_api.php';
const MAX_BATCH_WRITES = 400;

// FY2569 เป็นปีเปลี่ยนผ่านของระบบ: default เลขครั้งตามลำดับเดือนงบ (ต.ค.=1 ... ก.ย.=12)
// ตั้งแต่ FY2570 เป็นต้นไป เลขครั้ง run ตามใบเบิกที่เกิดขึ้นจริงของแต่ละ รพ.สต. และ reset เมื่อขึ้นปีงบใหม่
const RXFILL_TRANSITION_FISCAL_YEAR = 2569;

// ─── Vaccine Constants ────────────────────────────────────
const VACCINE_DISCLAIMER = 'ระบบวัคซีน เป็นแค่ฟอร์มตัวช่วยในการพิมพ์ และดูประวัติการเบิกย้อนหลังเท่านั้น สำหรับการเบิกยังใช้เอกสารปกติและติดต่อกับเจ้าหน้าที่วัคซีนประจำคลังยา คนเดิม';

// ตราครุฑ ดึงจาก PDF ต้นฉบับ ว.3/1 ฝังเป็น data URI จึงไม่ต้องพึ่งไฟล์ภายนอก
const GARUDA_DATA_URI = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJ4AAACyAQAAAACbkEubAAAIyUlEQVR42m2Xa2wc5RWGn/lmsrtOFu8aJGrDwi4XlVQB5JC0SYTjnZAqIESpET9aldu2RaKVKDUtVQOY7BgbAmorTCVECmljUUShpU2IIi5tiicXbNNaxAGpBBHiMbawIRfP2iYeO9/O6Y+92CSZX59enfe85zvnnd05hnDGU1RMnokq/NOhbhSfng6Oo9h/OtgEEpXTnj1aSez0yDTqLNqOCs8A61xDn3d6TZP/VcXkGaHeWXJGUcGZqK38M0FfGZXjfLsCdZbWLeySUzm46lP7fKzeImhbUJJbpah6DwoAxnxJfPQXETcqIsUeEdEJkelDVgDYRiXn6DQUsEjySOynAB7QHQKu8g/L1mUtQAAQkUeIodwbGE/dWcoPa92tHEHJCTLHc4DlA99cOe4kseoto6XGAcgAEQdch0OjB94cERGZmRAR2ZqSN+qV+3t7bBQo92CFoVtR00XoB9h2B8DSw19en1H00p0EeGgXgAYvUHRCN8AlnQARi5tRaihdal5LDMASum3L2BvDBuTRjwFE+RoVe21OyrZ0AEV8datq2lKag2dPl7qZa0f58UHHAT5tDEvov32PfR8Tioi4BqaIhGHNPleF55ToiaHynYLB/Uri1tsOIJ5hAThJC0Xkyv2A2LY8CBCmN+5QdORwgZNGid7ZmBhQ7ClVcjtONxDSnUEx7OABKWW3AZrVzZbK+K0AjIbujrJrwIt21iZEdAbieREfw7cUbdnJAJQXyT1Q8qGPlWx++6l6wD7QlcyDT78XU2zLFm4HMoVkrQPjw64LfiMYIpJbu7tWRBwUKYJ6nJSI5BJBrYgYrhNLEcQxw7xI5p79bSLhRjLJFPoKw5SsSAPGWhEtjtvaZOkfSAct8EUHIXxZa7gtA4oeO+T7kLEtGyZRHXtBR+52ZUpkp8EdIn3C5kiTMp55YQeLAO8+Fw6h+jZg6OGXzpl45DJPHTcuOIndc/GrB0eU+vxIo2uOw3AQULDDmbeeBTHfctPiyJa+kTrpkCAa99oQY8BLiJvf+W7k2tAUP7tmQCNdweqouInlXrxhNir+zVc8qRWrN4wBhcHkvRM/Af/qmS4sAm/9pSQbB6diwbYoww/wLEhvtNGQQxszWT+W+pp0jAZRjYw4SeSQbvSbb2peFbLI7dPIsBsn2xVekw8Phas07cZmrViy42HfM6hxxTNSmqENT4DMpI0gcVBfdGCsVW7108N/+q620K23xKLusvtfeekdBz+TDpajiK1s0Bo+si8KwfsycXQQhbEofyzEdJYOnHAs93+Nr3aDhBvIu3Wyx0tE5VaaN23KawVfNLnAh0gjf4++fWoTIGEiAYbszMX/JUSD7JuiEblHNgfI4/CBwB7ti0ZkufRpJrQTESHhpYdFK/iZk6LeMZJXOROQ8AJQsPyGcxZHuuVvmwlpbSk+B4iMhWT3R/XDu8X1rPy+MdEK4gdDtGs6++C+Y+27xwGRwmwYqR8TnZf3Er7INtGIBHkp+FEJRXoNR3qyJTAhhQlTRMTZlv5AZ0UrsIadaDIEMHKZK6dtQETyRIyCiAhBVmpFNCLS85SOBiKiV7nUFUW0AmLL17uBDXo8w30hJXpBxE0lgqx3fZ+fHSvTg3RY34QBG6MiiTLdMkxPmz0RaOguJMt0ycqUQywHWY+8iLYAOgf9ersfol3pQm0lMliuMyG0mQUZk7KQhI0gGJqLW9NSFoKDDtIKxvsxjwo9BPJ6k+YuQ6p0vZ5kXiQovfll0J+6OpkVCRpt8lXQ/fGJWFbEv+To1nmh/u6DeMB1Sd+vCpnm9s5EIO76U0QrkZJLciI4MOi2eObi0l8khFy8dPtc/3T7E7pxaYUesOZDnISrzDdW7K6oB/Cxb4OV/kcj+XJOY8A+t8aLOlbGHaSSM+DFjSpYZF9oH4n1umVQdi2uc6ZDJ5Pt6vxGJRIn9074a8zm/CfXfVhRL9SzJuv9tjd66v4BsmUh9Zg7kjv/4X9uOSUrL63Sif9ikNl2O2iNrKuCd7Nu15wZYftov+WUwaLYwZ1mp5O7s5+tVaGUa36W/XO0OBEfMLKVubux4pIcyZPbp+2slOmLWXz3b779ZNOxI/XvX1Ft3YsZ9t3GSxe0Pca4Xc6pLUi4+aMH/IaB2ny5dXpDLhLV+fG8C5HKOFTmXHvW9Iz8uicaHq3kNP4z/RBpIpM8k6mrTtPBhqHjDjVbzps3A8DQMTBKIy7ZZsXXk4jGcMxE1SFx5jK4gcM1dzVWc4rDiNFz0txSl5t3nQTmkNETmu+RWADK42kjP2fOtIvM25u5u4BQbYD5cWBsEixZdMNXQFXEDatfYWWwcxamlRF8BYxNMtgVddsq33giTl6nDwGxbfuq6iJdOuOZGOHLF1GIARbArnEeL7r2XHeNYx0r0XU2QGppztWNBc3Z2dKNNPJUkELR4GpDCiUwsNIyEsRh0GvuC41yZHZEOnR8r3Usn5Y9e0pgmBbpEKP/wNOSkAo9TIT5gjD0mRlmRUbKXioomRPb3gP2XKT8YxWaEj6oXfhOmNcY5X6mmHpuJsh6lzijplTung6jHX3fwljVQ1beKUcOm0HxV687S360NHEdl5YjzawYhT86kcNBNDAqP4AJ0WZ0BdF70qY40TKYFZ/gs3Xm08MFkc0i2hCA45eNvvL50vTOJ1e74/UULQCOzV647KbPe7cOxBfOaPaLv7qL3n3tKp96oEQvPhZZtC452fLDnyeBYsk2h+vCht8dGJtyJxba5vy5G51g8ZLuhXP3v1ezjLkl7beUwJL65aHxQnLJ3KMTE8n5yESxt0vNrX+eHPNOljXPW3ccjbz3y5JDzJLTiqkdL9cs7p25CUBKdbL31JB1/dSFt+1gvk6RtW98su/ek9kSvRzJ2qOvM3RtrLKIlfeC8yeNlXzVyXjNGarbRgW8PIT2cVhYp0y9NbG7rFN9uUT+MNM0Vj7q6jJyI9etPl2I1CnDOwMkMr/AGNVVaDa6YIs8635UeayzgfNbD/8H1lZz8tl3e8kAAAAASUVORK5CYII=';

// โครงฟอร์ม 26 บรรทัด ตรงตาม ว.3/1 (ปี 2567)
const VACCINE_ROW_TEMPLATE = [
  { id:'v01', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'01', name:'1. BCG (10 doses)', drug_id:'17201', calc:{ factor:2, divisor:10, dose:10 } },
  { id:'v02', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'02', name:'2. HB (2 doses)', drug_id:'17301', calc:{ factor:1.11, divisor:2, dose:2 } },
  { id:'v03', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'03', name:'3.1 DTP-HB-Hib (10 doses)', drug_id:'17207', calc:{ factor:1.33, divisor:10, dose:10 } },
  { id:'v04', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'04', name:'3.2 DTP-HB-Hib (1 dose)', drug_id:'17207', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v05', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'05', name:'4. OPV (20 doses)', drug_id:'17205', calc:{ factor:1.33, divisor:20, dose:20 } },
  { id:'v06', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'06', name:'5. IPV (1 dose)', drug_id:'17208', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v07', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'07', name:'6. MMR  (1 dose)', drug_id:'17302', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v08', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'08', name:'7. DTP (10 doses)', drug_id:'17202', calc:{ factor:1.33, divisor:10, dose:10 } },
  { id:'v09', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'09', name:'8.1 LAJE (1 dose)', drug_id:'17209', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v10', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'10', name:'8.2 JE เชื้อตาย (1 dose)', drug_id:'17209', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v11', group_id:'g1', group_name:'เด็กแรกเกิด ถึง 5 ปี', no:'11', name:'9. Rota (1 dose)', drug_id:'17210', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v12', group_id:'g2', group_name:'นักเรียน ป.1 (เก็บตก ในรายที่ได้ ไม่ครบถ้วน)', no:'12', name:'10. MMR  (1 dose)', drug_id:'17302', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v13', group_id:'g2', group_name:'นักเรียน ป.1 (เก็บตก ในรายที่ได้ ไม่ครบถ้วน)', no:'13', name:'11. BCG (10 doses)', drug_id:'17201', calc:{ factor:1.11, divisor:10, dose:10 } },
  { id:'v14', group_id:'g2', group_name:'นักเรียน ป.1 (เก็บตก ในรายที่ได้ ไม่ครบถ้วน)', no:'14', name:'12. OPV (20 doses)', drug_id:'17205', calc:{ factor:1.11, divisor:20, dose:20 } },
  { id:'v15', group_id:'g2', group_name:'นักเรียน ป.1 (เก็บตก ในรายที่ได้ ไม่ครบถ้วน)', no:'15', name:'13. dT (10 doses)', drug_id:'17206', calc:{ factor:1.11, divisor:10, dose:10 } },
  { id:'v16', group_id:'g2', group_name:'นักเรียน ป.1 (เก็บตก ในรายที่ได้ ไม่ครบถ้วน)', no:'16', name:'14. HB (2 doses)', drug_id:'17301', calc:{ factor:1.11, divisor:2, dose:2 } },
  { id:'v17', group_id:'g2', group_name:'นักเรียน ป.1 (เก็บตก ในรายที่ได้ ไม่ครบถ้วน)', no:'17', name:'15. LAJE (1 dose)', drug_id:'17209', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v18', group_id:'g2', group_name:'นักเรียน ป.1 (เก็บตก ในรายที่ได้ ไม่ครบถ้วน)', no:'18', name:'16. IPV (1 dose)', drug_id:'17208', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v19', group_id:'g3', group_name:'นักเรียนหญิง ป.5', no:'19', name:'17. HPV (1 dose)', drug_id:'17212', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v20', group_id:'g4', group_name:'นักเรียน ป.6', no:'20', name:'18. dT (10 doses)', drug_id:'17206', calc:{ factor:1.11, divisor:10, dose:10 } },
  { id:'v21', group_id:'g5', group_name:'หญิงตั้งครรภ์', no:'21', name:'19. dT (10 doses)', drug_id:'17206', calc:{ factor:1.33, divisor:10, dose:10 } },
  { id:'v22', group_id:'g5', group_name:'หญิงตั้งครรภ์', no:'22', name:'20. Influenza (1 dose)', drug_id:'07407', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v23', group_id:'g5', group_name:'หญิงตั้งครรภ์', no:'23', name:'21. aP (1 dose)', drug_id:'17211', calc:{ factor:1.01, divisor:1, dose:1 } },
  { id:'v24', group_id:'g6', group_name:'คลินิก วัคซีนผู้ใหญ่', no:'24', name:'22. dT (10 doses)', drug_id:'17206', calc:{ factor:1.33, divisor:10, dose:10 } },
  { id:'v25', group_id:'g6', group_name:'คลินิก วัคซีนผู้ใหญ่', no:'25', name:'23. MR (นศ.ทางการแพทย์และสาธารณสุข) (10 doses)', drug_id:'17302', calc:{ factor:1.01, divisor:10, dose:10 } },
  { id:'v26', group_id:'g6', group_name:'คลินิก วัคซีนผู้ใหญ่', no:'26', name:'24. HB (บุคลากรทางการแพทย์และสาธารณสุข) (1 dose)', drug_id:'17301', calc:{ factor:1.01, divisor:1, dose:1 } }
];

// v6.42 แบบฟอร์ม ว.3/1 (ปี 2569) — 25 ข้อ (27 แถว) ตามแบบฟอร์มจริงที่ รพ.สต. ใช้
const W31_2569 = 'w31-2569';
const W31_2567 = 'w31-2567';
const VACCINE_ROW_TEMPLATE_2569 = (function () {
  const g = { g1:'เด็กแรกเกิด ถึง 5 ปี', g2:'นักเรียน ป.1 (เก็บตก ในรายที่ได้ ไม่ครบถ้วน)', g3:'นักเรียนหญิง ป.5', g4:'นักเรียน ป.6', g5:'หญิงตั้งครรภ์', g6:'คลินิกวัคซีนผู้ใหญ่' };
  const rows = [
    ['g1','1. HB (2 โดส)','17301',1.11,2,2], ['g1','2. BCG (10 โดส)','17201',2,10,10],
    ['g1','3. DTP-HB-Hib (10 โดส)','17207',1.33,10,10], ['g1','4. IPV (1 โดส)','17208',1.01,1,1],
    ['g1','5. Rota (1 โดส)','17210',1.01,1,1], ['g1','6.1 PCV (5 โดส)','',1.33,5,5],
    ['g1','6.2 PCV (1 โดส)','',1.01,1,1], ['g1','7. OPV (20 โดส)','17205',1.33,20,20],
    ['g1','8. MMR (1 โดส)','17302',1.01,1,1], ['g1','9.1 LAJE (1 โดส)','17209',1.01,1,1],
    ['g1','9.2 JE เชื้อตาย (1 โดส)','17209',1.01,1,1], ['g1','10. DTP (10 โดส)','17202',1.33,10,10],
    ['g2','11. MMR (1 โดส)','17302',1.01,1,1], ['g2','12. BCG (10 โดส)','17201',1.11,10,10],
    ['g2','13. OPV (20 โดส)','17205',1.11,20,20], ['g2','14. dT (10 โดส)','17206',1.11,10,10],
    ['g2','15. HB (2 โดส)','17301',1.11,2,2], ['g2','16. LAJE (1 โดส)','17209',1.01,1,1],
    ['g2','17. IPV (1 โดส)','17208',1.01,1,1],
    ['g3','18. HPV (1 โดส)','17212',1.01,1,1],
    ['g4','19. dT (10 โดส)','17206',1.11,10,10],
    ['g5','20. dT (10 โดส)','17206',1.33,10,10], ['g5','21. Influenza (1 โดส)','07407',1.01,1,1],
    ['g5','22. aP (1 โดส)','17211',1.01,1,1],
    ['g6','23. dT (10 โดส)','17206',1.33,10,10],
    ['g6','24. MR (บุคลากรและนักศึกษาทางการแพทย์ฯ) (10 โดส)','17302',1.01,10,10],
    ['g6','25. HB (บุคลากรทางการแพทย์และสาธารณสุข) (1 โดส)','17301',1.01,1,1]
  ];
  return rows.map(function (r, i) {
    const no = String(i + 1).padStart(2, '0');
    return { id:'w' + no, group_id:r[0], group_name:g[r[0]], no:no, name:r[1], drug_id:r[2], calc:{ factor:r[3], divisor:r[4], dose:r[5] } };
  });
})();

// ผู้ลงนาม ว.3/1 (ปี 2569) ครบทุกตำแหน่งตามแบบฟอร์มตัวอย่าง — ซ่อนแถวที่ไม่ใช้ได้ · แก้ได้ทุกช่อง
const VACCINE_SIGNERS_DEFAULT = [
  { key:'requester', role:'ผู้เบิก', name:'', position:'', date:'', show:true },
  { key:'rpst_head', role:'ผู้อนุมัติ', name:'', position:'ผอ.รพ.สต.', date:'', show:true },
  { key:'pao', role:'ผู้อนุมัติ', name:'', position:'ผอ.รพ.สต. ปฏิบัติราชการแทนนายกองค์การบริหารส่วนจังหวัดชุมพร', date:'', show:true },
  { key:'district', role:'สาธารณสุขอำเภอ', name:'', position:'สาธารณสุขอำเภอสวี', date:'', show:true },
  { key:'director', role:'ผู้อนุมัติ', name:'', position:'ผู้อำนวยการโรงพยาบาลสวี', date:'', show:true },
  { key:'dispenser', role:'ผู้จ่าย', name:'', position:'จพ.เภสัชกรรมปฏิบัติงาน', date:'', show:true },
  { key:'receiver', role:'ผู้รับ', name:'', position:'', date:'', show:true }
];

// ผู้ลงนามของใบใหม่: ใบล่าสุดของ รพ.สต. เดียวกัน (= ค่าประจำ รพ.สต.) → ค่าเริ่มต้น · วันที่ไม่ยกมา
const vaccineSignersFor = function (prevDoc, opts) {
  opts = opts || {};
  const prev = (prevDoc && Array.isArray(prevDoc.signers)) ? prevDoc.signers : [];
  return VACCINE_SIGNERS_DEFAULT.map(function (d) {
    const p = prev.find(function (x) { return x && x.key === d.key; });
    const out = Object.assign({}, d, p ? { role: p.role ?? d.role, name: p.name ?? '', position: p.position ?? d.position, show: p.show !== false } : {});
    out.date = '';
    if (!p) {
      const hn = safeText(opts.hospitalName);
      if (d.key === 'requester') { out.name = safeText(opts.userName); out.position = safeText(opts.userPosition); }
      if (d.key === 'rpst_head' && hn) out.position = 'ผอ.' + hn;
      if (d.key === 'pao' && hn) out.position = 'ผอ.' + hn + ' ปฏิบัติราชการแทนนายกองค์การบริหารส่วนจังหวัดชุมพร';
      if (d.key === 'director' && opts.directorName) out.name = safeText(opts.directorName);
      if (d.key === 'receiver') { out.name = safeText(opts.userName); out.position = safeText(opts.userPosition); }
    }
    return out;
  });
};

// ยอดคงเหลือยกมาที่คาดไว้ = (ยกมา + ที่ขอเบิก ของใบเดือนก่อน) − ที่เปิดใช้เดือนที่ผ่านมา (ไม่ติดลบ)
const vaccineCarrySuggest = function (prevRow, opened) {
  if (!prevRow) return null;
  const have = parseVaccineNum(prevRow.carry) + parseVaccineNum(prevRow.request);
  if (have <= 0 && String(opened ?? '').trim() === '') return null;
  return Math.max(0, have - parseVaccineNum(opened));
};

// ใบเดือนก่อนที่ใช้รุ่นแบบฟอร์มเดียวกัน (จับคู่แถวด้วย id) — ไม่มีใช้ใบล่าสุดของ รพ.สต. ก่อนเดือนนี้
const vaccinePrevDoc = function (reqs, hospitalId, month, year) {
  const key = Number(year) * 100 + Number(month);
  return (reqs || [])
    .filter(function (r) { return String(r.hospitalId) === String(hospitalId) && (Number(r.year) * 100 + Number(r.month)) < key; })
    .sort(function (a, b) { return (Number(b.year) * 100 + Number(b.month)) - (Number(a.year) * 100 + Number(a.month)); })[0] || null;
};

const VACCINE_LABELS_DEFAULT = {
  formTitle: 'แบบฟอร์ม ว.3/1',
  formYear: '(ปี 2567)',
  docNoLabel: 'ที่',
  unitLabel: 'หน่วยบริการ',
  dateLabel: 'วันที่............เดือน.......................................พ.ศ........................',
  subjectLabel: 'เรื่อง',
  subjectText: 'ขอเบิกวัคซีนในงานสร้างเสริมภูมิคุ้มกันโรค',
  toLabel: 'เรียน',
  toText: 'ผู้อำนวยการโรงพยาบาลสวี',
  introText: 'ขอเบิกวัคซีนต่างๆ  ดังนี้',
  colGroup: 'กลุ่มเป้าหมาย',
  colVaccine: 'วัคซีน',
  colReqHead: 'ข้อมูลการเบิกวัคซีน เดือน',
  colPrevHead: 'ผลการให้วัคซีนเดือน',
  colPrevHeadTail: 'ที่ผ่านมา',
  colTarget: 'เป้าหมาย (คน)',
  colVialHead: 'จำนวนวัคซีน (ขวด)',
  colNeed: 'ที่ต้องการใช้',
  colCarry: 'ยอดคงเหลือยกมา',
  colRequest: 'ที่ขอเบิก',
  colServed: 'จำนวนผู้รับบริการ (คน)',
  colOpened: 'จำนวนวัคซีนที่เปิดใช้ (ขวด)',
  colWastage: 'อัตราสูญเสีย (ร้อยละ)',
  closing: 'ขอแสดงความนับถือ',
  signName: '',
  signPosition: '',
  positionLabel: 'ตำแหน่ง',
  note: 'หมายเหตุ หน่วยบริการประมาณการกลุ่มเป้าหมายในการเบิกวัคซีนตามชนิดและขนาดบรรจุของวัคซีนตามที่คลังวัคซีนโรงพยาบาลได้รับการจัดสรร'
};

// ─── Basic Helpers ────────────────────────────────────────
const toSafeNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const toNonNegativeNumber = (value, fallback = 0) => Math.max(0, toSafeNumber(value, fallback));
const toNonNegativeInt = (value, fallback = 0) => Math.max(0, Math.round(toSafeNumber(value, fallback)));
const safePackSize = (value) => Math.max(1, Math.round(toSafeNumber(value, 1)));
const safeText = (value, fallback = '') => String(value ?? fallback).trim();

// ─── Fiscal Year & Period ─────────────────────────────────
const getFiscalInfo = (month, year) => {
  var fiscalYear = month >= 10 ? year + 1 + 543 : year + 543;
  var term = month >= 10 ? month - 9 : month + 3;
  return { fiscalYear: fiscalYear, term: term };
};

const getYearMonthKey = (month, year) => {
  return year + '-' + String(month).padStart(2, '0');
};

// รอบเบิกที่ทำช่วงวันที่ 20-31 เป็นการเติมยาเพื่อใช้ในเดือนถัดไป
const getNextCalendarPeriod = (month, year) => {
  var m = Number(month) + 1;
  var y = Number(year);
  if (m > 12) { m = 1; y += 1; }
  return { month: m, year: y };
};

const getPreviousCalendarPeriod = (month, year) => {
  var m = Number(month) - 1;
  var y = Number(year);
  if (m < 1) { m = 12; y -= 1; }
  return { month: m, year: y };
};

// ─── Drug Sorting & Formatting ────────────────────────────
const sortDrugs = (a, b) => {
  const idA = String(a.drugId || a.drug_id || "");
  const idB = String(b.drugId || b.drug_id || "");
  const isDrugA = idA.length >= 5;
  const isDrugB = idB.length >= 5;
  if (isDrugA && !isDrugB) return -1;
  if (!isDrugA && isDrugB) return 1;
  return idA.localeCompare(idB);
};

// v6.6 ตำแหน่งยา (sawee_location.LOC_CODE เช่น 7/1/2-1, 12/3/2-1) — ว่างหรือ "0" = ไม่มีตำแหน่ง
const normDrugLocation = (v) => { const s = String(v == null ? '' : v).trim(); return s === '0' ? '' : s; };
// เทียบแบบตัวเลขทีละช่วง: ชั้น 7 มาก่อน 12, 12/3 มาก่อน 12/10
const compareLocationCode = (a, b) => {
  const ta = String(a).match(/\d+|\D+/g) || [], tb = String(b).match(/\d+|\D+/g) || [];
  for (let i = 0; i < Math.min(ta.length, tb.length); i++) {
    const da = /^\d/.test(ta[i]), db = /^\d/.test(tb[i]);
    const c = da && db ? Number(ta[i]) - Number(tb[i]) : ta[i].localeCompare(tb[i], 'th');
    if (c) return c;
  }
  return ta.length - tb.length;
};
// v6.6.3 กลุ่มตำแหน่ง = อักษรนำหน้า (A01 → A) หรือเลขชั้นแรก (7/1/2-1 → 7) — ใช้คั่นแถวด้วยเส้นจุดเมื่อกลุ่มเดียวกัน
const locationGroupKey = (loc) => {
  const s = normDrugLocation(loc).toUpperCase();
  if (!s) return '';
  const m = s.match(/^[A-Zก-ฮ]+/) || s.match(/^\d+/);
  return m ? m[0] : s.charAt(0);
};
// คืน [{ top, bottom }] ต่อแถว: true = เส้นด้านนั้นเป็นเส้นจุด (แถวติดกันอยู่กลุ่มตำแหน่งเดียวกัน)
const locationDotFlags = (list, locOf) => {
  const keys = (list || []).map(function (it) { return locationGroupKey(locOf(it)); });
  return keys.map(function (k, i) { return { top: !!k && i > 0 && keys[i - 1] === k, bottom: !!k && i < keys.length - 1 && keys[i + 1] === k }; });
};
// เรียงรายการในใบเบิก: มีตำแหน่งก่อน (เรียงตามตำแหน่ง → ชื่อ) แล้วยาไม่มีตำแหน่งเรียงตามชื่อ
const compareByLocation = (locA, nameA, locB, nameB) => {
  const la = normDrugLocation(locA), lb = normDrugLocation(locB);
  if (!la !== !lb) return la ? -1 : 1;
  return (la ? compareLocationCode(la, lb) : 0) || String(nameA || '').localeCompare(String(nameB || ''), 'th');
};

const formatQty = (qty, packSize) => {
  const safeQty = Number(qty);
  const safePack = Math.max(1, Number(packSize) || 1);
  if (!Number.isFinite(safeQty) || safeQty <= 0) return '0';
  const p = Math.floor(safeQty / safePack);
  const r = safeQty % safePack;
  if (r === 0) return p.toString();
  if (p === 0) return '(' + r + ')';
  return p + '(' + r + ')';
};

const formatUnitPrice = (value) => toNonNegativeNumber(value).toLocaleString(undefined, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 4
});

const formatAppDateTime = (value) => {
  if (!value) return '-';
  try {
    const d = typeof value?.toDate === 'function'
      ? value.toDate()
      : value?.seconds
        ? new Date(Number(value.seconds) * 1000)
        : new Date(value);
    if (!Number.isFinite(d.getTime())) return safeText(value, '-');
    return d.toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
  } catch (e) { return safeText(value, '-'); }
};

// ─── Vaccine Utilities ────────────────────────────────────
// ใบที่บันทึกด้วยรุ่นก่อนเก็บชื่อฟอร์มรวมปีไว้ในช่องเดียว ต้องแยกออกไม่ให้พิมพ์ปีซ้ำสองครั้ง
const migrateVaccineLabels = (saved) => {
  const merged = Object.assign({}, VACCINE_LABELS_DEFAULT, saved || {});
  const m = String(merged.formTitle || '').match(/^(.*?)\s*(\(.*\))\s*$/);
  if (m) { merged.formTitle = m[1].trim(); merged.formYear = (saved && saved.formYear) ? saved.formYear : m[2]; }
  merged.unitLabel = String(merged.unitLabel || '').replace(/\s*\(\s*รพ\.สต\.\s*\/\s*ฝ่าย\s*\)\s*/g, '').trim() || 'หน่วยบริการ';
  return merged;
};

// 1 ใบต่อ รพ.สต. ต่อเดือน — บังคับด้วย document id ไม่ให้เกิดใบซ้ำ
const vaccineDocId = (hospitalId, month, year) =>
  'VAC-' + safeText(hospitalId) + '-' + year + '-' + String(month).padStart(2, '0');

const getVaccineTerm = (month, year) => getFiscalInfo(Number(month), Number(year)).term;

const vaccineTemplateFor = (version) => version === W31_2569 ? VACCINE_ROW_TEMPLATE_2569 : VACCINE_ROW_TEMPLATE;
const buildVaccineRows = (version) => vaccineTemplateFor(version).map(function (r) {
  return Object.assign({}, r, { calc: Object.assign({}, r.calc), target: '', carry: '', served: '', opened: '' });
});

const parseVaccineNum = (v) => {
  const cleaned = String(v ?? '').replace(/[^0-9.]/g, '');
  return cleaned === '' ? 0 : toNonNegativeNumber(cleaned);
};

const calcVaccineRow = (row) => {
  const c = row?.calc || { factor: 1, divisor: 1, dose: 1 };
  const target = parseVaccineNum(row?.target);
  const carry = parseVaccineNum(row?.carry);
  const served = parseVaccineNum(row?.served);
  const opened = parseVaccineNum(row?.opened);
  const need = target > 0 ? Math.ceil((target * c.factor) / Math.max(1, c.divisor)) : 0;
  const request = (carry - need) >= 0 ? 0 : (need - carry);
  const denom = opened * Math.max(1, c.dose);
  const hasWastage = opened > 0 && denom > 0;
  const wastage = hasWastage ? ((denom - served) / denom) * 100 : null;
  return {
    need: need, request: request, wastage: wastage,
    wastageText: wastage === null ? '' : wastage.toFixed(2)
  };
};

const computeVaccineSheet = (rows, drugs) => {
  const byId = new Map();
  (drugs || []).forEach(function (d) { byId.set(String(d.drug_id), d); });
  const totals = { target_people: 0, need_vials: 0, carry_vials: 0, requested_vials: 0, served_people: 0, opened_vials: 0, total_value: 0 };
  const out = (rows || []).map(function (r) {
    const calc = calcVaccineRow(r);
    const drug = byId.get(String(r.drug_id));
    const unit_price = drug ? toNonNegativeNumber(drug.price) : 0;
    const value = unit_price * calc.request;
    totals.target_people += parseVaccineNum(r.target);
    totals.need_vials += calc.need;
    totals.carry_vials += parseVaccineNum(r.carry);
    totals.requested_vials += calc.request;
    totals.served_people += parseVaccineNum(r.served);
    totals.opened_vials += parseVaccineNum(r.opened);
    totals.total_value += value;
    return Object.assign({}, r, calc, {
      matched: !!drug,
      drug_name: drug ? safeText(drug.drug_name) : '',
      unit_price: unit_price, value: value
    });
  });
  return { rows: out, totals: totals };
};

// ─── Role & Normalization ─────────────────────────────────
const normalizeUserRole = (value) => {
  const role = String(value ?? '').normalize('NFKC').trim().toLowerCase();
  if (role === 'admin' || role === 'administrator') return 'admin';
  if (role === 'hospital' || role === 'รพ.สต.' || role === 'รพสต') return 'hospital';
  if (role === 'dept' || role === 'department' || role === 'หน่วยงาน') return 'dept';
  if (role === 'pharmacy' || role === 'ห้องยา') return 'pharmacy';
  return role;
};

// ─── Roles & page routing (v5.7) ─────────────────────────
// admin    = ห้องยา/ผู้ดูแลระบบ (อนุมัติทุกใบ)       → app.html
// hospital = รพ.สต. (เบิกตามยอดใช้จริง รบ.301)       → app.html
// dept     = หน่วยงานใน รพ. (คีย์เบิกตามต้องการ)     → internal.html
// pharmacy = ห้องยา (เบิกตามยอดใช้ HOSxP OPD+IPD)   → internal.html
const ROLE_LABELS = { admin: 'แอดมิน', hospital: 'รพ.สต.', dept: 'หน่วยงาน', pharmacy: 'ห้องยา' };
const INTERNAL_ROLES = ['dept', 'pharmacy'];
const isInternalRole = (role) => INTERNAL_ROLES.indexOf(normalizeUserRole(role)) >= 0;
const homePageForRole = (role) => isInternalRole(role) ? 'internal.html' : 'app.html';

const normalizeForMatch = (value) => String(value ?? '')
  .normalize('NFKC')
  .toLocaleLowerCase('th-TH')
  .replace(/\s+/g, '')
  .replace(/[\-_.()\/\\]+/g, '');

var fuzzyAutoCleanDone = false;

const cleanFuzzyAliases = (aliases, canonicalName) => {
  canonicalName = canonicalName || '';
  const out = [];
  const seen = new Set();
  const canonicalKey = normalizeForMatch(canonicalName);
  (Array.isArray(aliases) ? aliases : String(aliases || '').split(',')).forEach(function (raw) {
    const text = safeText(raw);
    if (!text) return;
    const key = normalizeForMatch(text);
    if (!key || key === canonicalKey || seen.has(key)) return;
    seen.add(key);
    out.push(text);
  });
  return out;
};

// ─── Drug Status ──────────────────────────────────────────
const getDrugStatusText = (drug) => safeText(
  drug?.status ?? drug?.Status ?? drug?.drug_status ?? drug?.drugStatus ?? drug?.use_status ?? drug?.active_status ?? drug?.['สถานะ'] ?? ''
);

const isDrugDiscontinued = (drug) => {
  if (!drug) return false;
  const raw = getDrugStatusText(drug).normalize('NFKC').trim().toLowerCase();
  const compact = raw.replace(/\s+/g, '');
  if (drug.discontinued_all === true) return true;
  if (compact.includes('ยกเลิกการใช้') || compact.includes('ยกเลิกใช้') || compact.includes('ยกเลิกรพ') || compact === 'discontinued' || compact === 'inactive' || compact === 'cancelled' || compact === 'canceled') return true;
  const activeValue = drug?.is_active ?? drug?.active;
  if (activeValue === false || String(activeValue).trim().toLowerCase() === 'false' || String(activeValue).trim() === '0') return true;
  return false;
};

const normalizeDrugMasterStatus = (value) => {
  const raw = safeText(value).normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '');
  if (raw.includes('ยกเลิกรพ')) return DRUG_LOCK_STATUS.rpst;
  if (raw.includes('ยกเลิกการใช้') || raw.includes('ยกเลิกใช้') || raw === 'discontinued' || raw === 'inactive' || raw === 'cancelled' || raw === 'canceled' || raw === 'false' || raw === '0') return 'ยกเลิกใช้';
  return 'Active';
};

// สถานะยา 3 ระดับ (v6.1)
//  active = เบิกได้ทุกหน่วย
//  rpst   = "ยกเลิก รพ.สต." ล็อกเฉพาะใบเบิก รพ.สต. (ห้องยา/หน่วยงานใน รพ. ยังเบิกได้) — ค่าเดิม 'ยกเลิกใช้' ที่ไม่มี discontinued_all นับเป็นระดับนี้
//  all    = "ยกเลิกใช้" ไม่มียาให้ใช้จริง ล็อกทุกหน่วย (status 'ยกเลิกใช้' + discontinued_all: true)
const DRUG_LOCK_LABELS = { active: 'ใช้งาน', rpst: 'ยกเลิก รพ.สต.', all: 'ยกเลิกใช้' };
const DRUG_LOCK_STATUS = { active: 'Active', rpst: 'ยกเลิก รพ.สต.', all: 'ยกเลิกใช้' };
const isDrugDiscontinuedAll = (drug) => !!drug && drug.discontinued_all === true;
const getDrugLockLevel = (drug) => isDrugDiscontinuedAll(drug) ? 'all' : (isDrugDiscontinued(drug) ? 'rpst' : 'active');
const drugLockPatch = (level) => {
  const lv = level === 'discontinued' ? 'rpst' : (DRUG_LOCK_STATUS[level] ? level : 'active');
  return { status: DRUG_LOCK_STATUS[lv], discontinued_all: lv === 'all' };
};
// ป้ายสถานะของรายการในใบเบิก (ใช้ข้อมูล master ปัจจุบันก่อน ถ้าไม่มีใช้ค่าที่บันทึกในรายการ)
const drugLockLabelOf = (drug, item) => DRUG_LOCK_LABELS[drug ? getDrugLockLevel(drug) : (item && item.discontinuedAll ? 'all' : 'rpst')];

// ─── Dispense & Pack Rules ────────────────────────────────
const getDispenseStep = (item) => {
  const pack = safePackSize(item?.packSize ?? item?.pack_size);
  const isUnpacked = !!(item?.isUnpacked ?? item?.unpacked);
  const explicit = toNonNegativeNumber(item?.dispenseStep ?? item?.dispense_step, 0);
  if (isUnpacked) return explicit > 0 ? explicit : 1;
  if (explicit > 0) return Math.max(pack, Math.ceil(explicit / pack) * pack);
  return pack;
};

const getUsageMultiplier = (drugOrItem) => {
  const explicit = toNonNegativeNumber(drugOrItem?.usageMultiplier ?? drugOrItem?.usage_multiplier, 1);
  return explicit > 0 ? explicit : 1;
};

const convertImportedUsage = (rawUsage, drugOrItem) => {
  return toNonNegativeNumber(rawUsage) * getUsageMultiplier(drugOrItem);
};

const getMaximumQty = (item) => {
  const raw = item?.maximumQty ?? item?.maximum_qty ?? item?.maximum ?? item?.max_qty;
  return toNonNegativeNumber(raw, 0);
};

const normalizeMaximumQty = (value, item) => {
  const raw = toNonNegativeNumber(value, 0);
  if (raw <= 0) return 0;
  const step = Math.max(1, getDispenseStep(item));
  const floored = Math.floor(raw / step) * step;
  return floored > 0 ? floored : step;
};

const applyMaximumQty = (qty, item) => {
  const safeQty = toNonNegativeNumber(qty);
  const maximum = getMaximumQty(item);
  return maximum > 0 ? Math.min(safeQty, maximum) : safeQty;
};

const roundDispenseQtyUncapped = (need, item) => {
  const safeNeed = toNonNegativeNumber(need);
  if (safeNeed <= 0) return 0;
  const step = Math.max(1, getDispenseStep(item));
  return Math.ceil(safeNeed / step) * step;
};

const roundDispenseQty = (need, item) => applyMaximumQty(roundDispenseQtyUncapped(need, item), item);

const isNonBillableInRequisition = (item) => item?.type === '6' || !!item?.isDiscontinued;

const normalizeDispenseQty = (qty, item) => {
  if (isNonBillableInRequisition(item)) return 0;
  const safeQty = toNonNegativeNumber(qty);
  if (safeQty <= 0) return 0;
  return roundDispenseQty(safeQty, item);
};

const isDispenseQtyLockedValid = (qty, item) => {
  const safeQty = toNonNegativeNumber(qty);
  if (safeQty === 0 || item?.isUnpacked) return true;
  const pack = safePackSize(item?.packSize ?? item?.pack_size);
  return Math.abs((safeQty / pack) - Math.round(safeQty / pack)) < 1e-9;
};

// v6.33 ยาที่รับผ่านใบ ฉ อยู่ที่ รพ.สต. แล้ว → ยอดเหลือระบบ = ยอดยกมา + ใบ ฉ − ยอดใช้
// นับเฉพาะรายการที่ตั้ง emergencyInStock (ใบที่บันทึก/อนุมัติตั้งแต่ v6.33) — ใบเก่าแสดงเหมือนเดิม · กรอกคงเหลือจริง = ใช้ยอดนับ (ถือว่ารวมใบ ฉ แล้ว)
const emergencyStockQty = (item) => (item && item.emergencyInStock === true) ? toNonNegativeNumber(item.emergencyQty) : 0;
// v6.33 คืนยา: เครดิตใหม่ = เครดิตล่าสุด − จำนวนคืน (ไม่มีเครดิต = ใช้ยอดรวม Lot) · ไม่ต่ำกว่า 0 · ส่วนที่ขาด/เครดิตไม่ตรง Lot = ธงให้แอดมินตรวจ
const returnCreditChange = (credit, lotSum, qty) => {
  const missing = credit === null || credit === undefined || !Number.isFinite(Number(credit));
  const base = missing ? toSafeNumber(lotSum) : toSafeNumber(credit);
  const q = toNonNegativeNumber(qty);
  const used = Math.min(q, Math.max(0, base));
  return { credit_before: missing ? null : base, credit_base: base, credit_after: Math.max(0, base - q), credit_delta: -used,
    credit_missing: missing, credit_shortfall: q - used, credit_lot_mismatch: !missing && Math.abs(base - toSafeNumber(lotSum)) > 1e-6 };
};
// ─── Requisition Item Lock ────────────────────────────────
const lockRequisitionItem = (rawItem) => {
  const item = Object.assign({}, rawItem);
  item.isDisabledForHospital = false;
  item.packSize = safePackSize(item.packSize ?? item.pack_size);
  item.isUnpacked = !!(item.isUnpacked ?? item.unpacked);
  item.dispenseStep = toNonNegativeNumber(item.dispenseStep ?? item.dispense_step, 0);
  item.maximumQty = getMaximumQty(item);
  item.prevExcess = toSafeNumber(item.prevExcess);
  item.usage = toNonNegativeNumber(item.usage);
  item.netNeed = toNonNegativeNumber(item.netNeed);
  item.targetVMI = toNonNegativeNumber(item.targetVMI);

  if (isNonBillableInRequisition(item)) {
    item.netNeed = 0;
    item.dispenseQty = 0;
    item.dispensePack = 0;
  } else {
    const beforeMaximum = toNonNegativeNumber(item.dispenseQty);
    item.dispenseQty = normalizeDispenseQty(beforeMaximum, item);
    if (item.maximumQty > 0 && beforeMaximum > item.dispenseQty + 0.000001) {
      item.maximumApplied = true;
      item.maximumBeforeQty = Math.max(toNonNegativeNumber(item.maximumBeforeQty), beforeMaximum);
    } else {
      item.maximumApplied = !!item.maximumApplied;
      item.maximumBeforeQty = toNonNegativeNumber(item.maximumBeforeQty);
    }
    item.dispensePack = item.dispenseQty > 0 ? Math.ceil(item.dispenseQty / item.packSize) : 0;
  }
  const reconciliationBase = item.actualStockTouched && item.actualStock !== null && item.actualStock !== undefined
    ? toNonNegativeNumber(item.actualStock)
    : (item.prevExcess + emergencyStockQty(item) - item.usage);
  item.systemStock = item.prevExcess + emergencyStockQty(item) - item.usage;
  item.newExcess = reconciliationBase + item.dispenseQty;
  return item;
};

// ─── Requisition Value Analytics ──────────────────────────
const getRequisitionItemValue = (item) => {
  if (isNonBillableInRequisition(item)) return 0;
  // v6.9 รวมยอดเบิกฉุกเฉิน (ใบ ฉ) ในมูลค่า — คิดเงินแต่ไม่จ่ายยาเพิ่ม
  return ((toNonNegativeNumber(item?.dispenseQty) + toNonNegativeNumber(item?.emergencyQty)) / safePackSize(item?.packSize)) * toNonNegativeNumber(item?.price);
};

const getRb301UsageQty = (item) => {
  const stored = item?.importedUsageQty ?? item?.rb301UsageQty ?? item?.rb301_usage_qty;
  if (stored !== null && stored !== undefined && stored !== '' && Number.isFinite(Number(stored))) {
    const storedQty = toNonNegativeNumber(stored);
    if (storedQty > 0 || toNonNegativeNumber(item?.usage) <= 0) return storedQty;
  }
  return toNonNegativeNumber(item?.usage);
};

const getUsageItemValue = (item) => {
  if (isNonBillableInRequisition(item)) return 0;
  const baseValue = (getRb301UsageQty(item) / safePackSize(item?.packSize ?? item?.pack_size)) * toNonNegativeNumber(item?.price);
  const corrections = Array.isArray(item?.analyticsCorrections) ? item.analyticsCorrections : [];
  const delta = corrections.reduce(function (sum, c) { return sum + toSafeNumber(c?.deltaValue); }, 0);
  return Math.max(0, baseValue + delta);
};

const getSystemSuggestedQty = (item) => {
  if (isNonBillableInRequisition(item)) return 0;
  const stored = item?.systemSuggestedQty ?? item?.system_suggested_qty;
  if (stored !== null && stored !== undefined && stored !== '' && Number.isFinite(Number(stored))) {
    return toNonNegativeNumber(stored);
  }
  return roundDispenseQty(toNonNegativeNumber(item?.netNeed), item);
};

const getExtraDispenseQty = (item) => {
  if (isNonBillableInRequisition(item)) return 0;
  const stored = item?.approvedExtraQty ?? item?.approved_extra_qty;
  if (stored !== null && stored !== undefined && stored !== '' && Number.isFinite(Number(stored))) {
    return toNonNegativeNumber(stored);
  }
  const finalQty = toNonNegativeNumber(item?.dispenseQty ?? item?.finalRequestedQty);
  return Math.max(0, finalQty - getSystemSuggestedQty(item));
};

const getExtraDispenseValue = (item) => {
  if (isNonBillableInRequisition(item)) return 0;
  return (getExtraDispenseQty(item) / safePackSize(item?.packSize ?? item?.pack_size)) * toNonNegativeNumber(item?.price);
};

const getActualStockExtraQty = (item) => {
  if (isNonBillableInRequisition(item) || !item?.actualStockTouched) return 0;
  const baseline = getSystemSuggestedQty(item);
  const actualSuggested = toNonNegativeNumber(item?.currentSuggestedQty ?? item?.finalRequestedQty ?? item?.dispenseQty);
  const finalQty = toNonNegativeNumber(item?.dispenseQty ?? item?.finalRequestedQty);
  const attributableFinal = Math.min(finalQty, actualSuggested);
  return Math.max(0, attributableFinal - baseline);
};

const getActualStockExtraValue = (item) => {
  if (isNonBillableInRequisition(item)) return 0;
  return (getActualStockExtraQty(item) / safePackSize(item?.packSize ?? item?.pack_size)) * toNonNegativeNumber(item?.price);
};

const getAnalyticsSource = (item) => {
  if (item?.manualAdded) return 'manual_add';
  return safeText(item?.usageSource || item?.usage_source || (toNonNegativeNumber(item?.usage) > 0 ? 'legacy' : 'none'));
};

// ─── Fiscal Term Logic ────────────────────────────────────
const getStoredFiscalTerm = (req) => {
  const raw = req?.fiscal_term ?? req?.requisition_term ?? req?.term;
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const getReqFiscalYear = (req) => {
  const stored = Math.round(Number(req?.fiscal_year));
  if (Number.isFinite(stored) && stored > 0) return stored;
  if (!req) return 0;
  return getFiscalInfo(Number(req.month), Number(req.year)).fiscalYear;
};

const getEffectiveFiscalTerm = (req, requisitions) => {
  requisitions = requisitions || [];
  if (!req) return 1;
  const stored = getStoredFiscalTerm(req);
  if (stored > 0) return stored;
  const info = getFiscalInfo(Number(req.month), Number(req.year));
  if (info.fiscalYear <= RXFILL_TRANSITION_FISCAL_YEAR) return info.term;
  const sameFY = (requisitions).filter(function (r) {
    return r && !String(r.id || '').startsWith('HIST-') &&
      String(r.hospitalId) === String(req.hospitalId) &&
      getReqFiscalYear(r) === info.fiscalYear;
  }).sort(function (a, b) { return (Number(a.year) * 100 + Number(a.month)) - (Number(b.year) * 100 + Number(b.month)); });
  const idx = sameFY.findIndex(function (r) { return String(r.id) === String(req.id); });
  return idx >= 0 ? idx + 1 : info.term;
};

const getNextFiscalTerm = (hospitalId, month, year, requisitions) => {
  requisitions = requisitions || [];
  const info = getFiscalInfo(Number(month), Number(year));
  if (info.fiscalYear <= RXFILL_TRANSITION_FISCAL_YEAR) return info.term;
  const sameFY = (requisitions).filter(function (r) {
    return r && !String(r.id || '').startsWith('HIST-') &&
      String(r.hospitalId) === String(hospitalId) &&
      getReqFiscalYear(r) === info.fiscalYear;
  });
  const storedTerms = sameFY.map(getStoredFiscalTerm).filter(function (n) { return n > 0; });
  if (storedTerms.length) return Math.max.apply(null, storedTerms) + 1;
  return sameFY.length + 1;
};

const formatRequisitionNo = (term, fiscalYear) => Math.max(1, toNonNegativeInt(term, 1)) + '/' + fiscalYear;
// v6.6.2 รอบบิลแบบ ครั้งที่/ปีงบ 2 หลัก เช่น 01/2570 (ใบที่ทำ 20-31 ก.ย. = รอบ ต.ค. = ครั้งที่ 1 ปีงบถัดไป)
const formatBillRound = (req, requisitions) => {
  if (!req) return '-';
  const fy = getReqFiscalYear(req);
  const term = getEffectiveFiscalTerm(req, requisitions || []);
  return String(Math.max(1, toNonNegativeInt(term, 1))).padStart(2, '0') + '/' + fy;
};

// ─── v6.6.2 วันที่เบิก = วันจันทร์แรกของเดือนรอบเบิกที่ไม่ใช่วันหยุดราชการ ───
// วันหยุดวันที่ตายตัว (MM-DD) — ถ้าตรงเสาร์/อาทิตย์ หยุดชดเชยวันจันทร์ถัดไป
const RX_FIXED_HOLIDAYS = ['01-01', '04-06', '04-13', '04-14', '04-15', '05-04', '06-03', '07-28', '08-12', '10-13', '10-23', '12-05', '12-10', '12-31'];
// วันหยุดตามจันทรคติ/วันหยุดพิเศษ ครม. (YYYY-MM-DD ค.ศ.) — เพิ่มได้ที่นี่ หรือแก้วันที่ในหน้าตรวจก่อนส่ง INVS
const RX_EXTRA_HOLIDAYS = [];
const rxHolidaySet = (year) => {
  const set = new Set(RX_EXTRA_HOLIDAYS);
  RX_FIXED_HOLIDAYS.forEach(function (md) {
    const d = new Date(year, Number(md.slice(0, 2)) - 1, Number(md.slice(3)));
    set.add(toYmd(d));
    const wd = d.getDay();
    if (wd === 6 || wd === 0) { const sub = new Date(d); sub.setDate(d.getDate() + (wd === 6 ? 2 : 1)); while (set.has(toYmd(sub))) sub.setDate(sub.getDate() + 1); set.add(toYmd(sub)); }
  });
  return set;
};
// month 1-12, year ค.ศ. → 'YYYY-MM-DD'
const firstWorkingMondayOf = (month, year) => {
  const y = Number(year), m = Number(month);
  if (!y || !m) return '';
  const hol = new Set([].concat(Array.from(rxHolidaySet(y)), Array.from(rxHolidaySet(y - 1))));
  const d = new Date(y, m - 1, 1);
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
  // v6.6.4 จันทร์แรกตรงวันหยุด → วันทำการถัดไปในสัปดาห์เดียวกัน (อังคาร–ศุกร์) ไม่ข้ามไปสัปดาห์หน้า
  for (let i = 0; i < 5; i++) {
    const c = new Date(d); c.setDate(d.getDate() + i);
    if (!hol.has(toYmd(c))) return toYmd(c);
  }
  return toYmd(d);
};

// ─── VMI CORE (แหล่งความจริงเดียว) ──────────────────────
const calcUsageStats = (usages) => {
  const active = (Array.isArray(usages) ? usages : []).map(function (u) { return toNonNegativeNumber(u); }).filter(function (u) { return u > 0; });
  const count = active.length || 1;
  const mean = active.reduce(function (a, b) { return a + b; }, 0) / count;
  const variance = active.reduce(function (acc, val) { return acc + Math.pow(val - mean, 2); }, 0) / (count === 1 ? 1 : count - 1);
  const sd = Math.sqrt(variance || 0);
  return { activeCount: active.length, mean: mean, sd: sd, sdz: sd * 1.645, adu: mean / 30, targetVMI: Math.ceil(mean + (1.645 * sd)) };
};

const calcTargetVMI = (usages) => calcUsageStats(usages).targetVMI;

const getRecent5 = (item) => (Array.isArray(item?.pastHistory) ? item.pastHistory.slice(0, 5) : [0, 0, 0, 0, 0]);

const recalcVmiItem = (rawItem, options, masterDrug) => {
  options = options || {};
  masterDrug = masterDrug || null;
  const item = Object.assign({}, rawItem);
  item.maximumQty = getMaximumQty(masterDrug || item);
  const usage = options.usage !== undefined ? toNonNegativeNumber(options.usage) : toNonNegativeNumber(item.usage);
  const targetVMI = calcTargetVMI([].concat(getRecent5(item), [usage]));
  const emQty = options.emergencyQty !== undefined ? toNonNegativeNumber(options.emergencyQty) : emergencyStockQty(item);
  if (options.emergencyQty !== undefined) { item.emergencyQty = emQty; item.emergencyInStock = emQty > 0; }
  const systemStock = toSafeNumber(item.prevExcess) + emQty - usage;
  const actualTouched = options.actualStockTouched !== undefined ? !!options.actualStockTouched : !!item.actualStockTouched;
  const actualStock = actualTouched
    ? toNonNegativeNumber(options.actualStock !== undefined ? options.actualStock : item.actualStock)
    : null;
  const effectiveStock = actualTouched ? actualStock : systemStock;
  const systemNetNeed = Math.max(0, targetVMI - systemStock);
  const actualNetNeed = Math.max(0, targetVMI - effectiveStock);
  const nonBillable = isNonBillableInRequisition(item);
  const systemSuggestedBeforeMaximum = nonBillable ? 0 : roundDispenseQtyUncapped(systemNetNeed, item);
  const actualSuggestedBeforeMaximum = nonBillable ? 0 : roundDispenseQtyUncapped(actualNetNeed, item);
  const systemSuggestedQty = nonBillable ? 0 : applyMaximumQty(systemSuggestedBeforeMaximum, item);
  const actualSuggestedQty = nonBillable ? 0 : applyMaximumQty(actualSuggestedBeforeMaximum, item);
  const manualOverride = options.manualQtyOverride !== undefined ? !!options.manualQtyOverride : !!item.manualQtyOverride;
  const requestedRaw = options.finalRequestedQty !== undefined ? options.finalRequestedQty : (item.finalRequestedQty ?? item.dispenseQty);
  const beforeMaximum = nonBillable ? 0 : (manualOverride ? toNonNegativeNumber(requestedRaw) : actualSuggestedBeforeMaximum);
  const normalizedFinal = nonBillable ? 0 : (manualOverride ? applyMaximumQty(toNonNegativeNumber(requestedRaw), item) : actualSuggestedQty);
  const maximumApplied = item.maximumQty > 0 && beforeMaximum > normalizedFinal + 0.000001;
  const delta = normalizedFinal - systemSuggestedQty;
  return Object.assign({}, item, {
    usage: usage,
    targetVMI: targetVMI,
    systemStock: systemStock,
    actualStock: actualStock,
    actualStockTouched: actualTouched,
    effectiveStock: effectiveStock,
    netNeed: actualNetNeed,
    systemSuggestedQty: systemSuggestedQty,
    systemSuggestedBeforeMaximum: systemSuggestedBeforeMaximum,
    currentSuggestedQty: actualSuggestedQty,
    currentSuggestedBeforeMaximum: actualSuggestedBeforeMaximum,
    finalRequestedQty: normalizedFinal,
    dispenseQty: normalizedFinal,
    dispensePack: normalizedFinal > 0 ? Math.ceil(normalizedFinal / safePackSize(item.packSize)) : 0,
    newExcess: effectiveStock + normalizedFinal,
    requestMore: Math.max(0, delta),
    requestLess: Math.max(0, -delta),
    maximumApplied: maximumApplied,
    maximumBeforeQty: maximumApplied ? beforeMaximum : 0,
    isAdjusted: Math.abs(delta) > 0.000001 || actualTouched || manualOverride || maximumApplied,
    manualQtyOverride: manualOverride
  });
};

// ─── Drug Snapshot & History ──────────────────────────────
const drugSnapshot = (drug, fallback) => {
  fallback = fallback || {};
  return {
    packSize: drug ? safePackSize(drug.pack_size) : safePackSize(fallback.packSize),
    isUnpacked: drug ? !!drug.unpacked : !!fallback.isUnpacked,
    type: safeText(drug?.type ?? fallback.type, '1') || '1',
    price: toNonNegativeNumber(drug?.price ?? fallback.price),
    dispenseStep: toNonNegativeNumber(drug?.dispense_step ?? fallback.dispenseStep ?? fallback.dispense_step, 0),
    usageMultiplier: getUsageMultiplier(drug || fallback),
    maximumQty: getMaximumQty(drug || fallback),
    isDisabledForHospital: false,
    isDiscontinued: drug ? isDrugDiscontinued(drug) : !!fallback.isDiscontinued,
    discontinuedAll: drug ? isDrugDiscontinuedAll(drug) : !!fallback.discontinuedAll,
    drugStatus: drug ? getDrugStatusText(drug) : safeText(fallback.drugStatus)
  };
};

const buildPastHistory = (findHist, hospitalId, drugId, month, year, n) => {
  n = n || 5;
  const hist = findHist(hospitalId, drugId);
  const values = [];
  for (var i = 1; i <= n; i++) {
    var m = Number(month) - i;
    var y = Number(year);
    if (m <= 0) { m += 12; y -= 1; }
    values.push(toNonNegativeNumber(hist?.history?.[getYearMonthKey(m, y)]));
  }
  return values;
};

// ─── Requisition Permissions ──────────────────────────────
const getReqPermissions = (req, user, opts) => {
  opts = opts || {};
  const role = normalizeUserRole(user?.role);
  const isAdmin = role === 'admin';
  const isHospital = role === 'hospital';
  const status = safeText(req?.status);
  const isPending = ['Draft', 'Pending'].includes(status);
  const isApprovalFailed = status === 'ApprovalFailed';
  const ownsReq = isHospital && String(req?.hospitalId) === String(user?.hospital_id);
  const invsSent = String(req?.invs_status || '').toUpperCase() === 'SENT' || !!req?.invs_sub_po_no;
  const isPrinted = !!req?.is_printed || !!opts.printedOverride;
  const adminEditableStatus = ['Draft', 'Pending', 'Rejected', 'ApprovalFailed'].includes(status);
  return {
    isAdmin: isAdmin, isHospital: isHospital, ownsReq: ownsReq, isPending: isPending, isApprovalFailed: isApprovalFailed,
    invsSent: invsSent, isPrinted: isPrinted, adminEditableStatus: adminEditableStatus,
    isApprovingStatus: status === 'Approving',
    adminHistoricalRematchOnly: isAdmin && !adminEditableStatus && status === 'Completed',
    canAdminRematch: isAdmin && status !== 'Approving' && (!invsSent || status === 'Completed'),
    canEdit: !invsSent && (isAdmin ? adminEditableStatus : (isPending && ownsReq && !isPrinted)),
    canDeleteReq: !invsSent && (isAdmin ? adminEditableStatus : (ownsReq && ['Draft', 'Pending', 'Rejected'].includes(status))),
    canApproveReq: isAdmin && (isPending || isApprovalFailed),
    // v6.6.1 ใบที่จัดยาแล้วแต่ยังไม่ส่ง INVS ส่งย้อนหลังได้ (Bridge v2.9.1)
    canSendInvs: isAdmin && (isPending || status === 'Completed') && !invsSent
  };
};

// ─── INVS Bridge ──────────────────────────────────────────
// Bridge หลายตำแหน่ง: เครื่องนี้ (127.0.0.1) ก่อน ถ้าไม่มีให้ใช้เครื่อง XAMPP กลางในวง LAN
const INVS_BRIDGE_LAN_URL = 'http://192.168.40.90/SaweeRefill/invs_api.php';
const INVS_BRIDGE_URLS = [INVS_BRIDGE_URL, INVS_BRIDGE_LAN_URL];
const bridgeFetch = async (url, init) => {
  const isLoopback = /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);
  // Chrome (Local Network Access) ต้องระบุ targetAddressSpace เพื่อเรียก IP ในวง LAN จากหน้า https
  try { return await fetch(url, Object.assign({}, init, { targetAddressSpace: isLoopback ? 'loopback' : 'local' })); }
  catch (e) { if (e && e.name === 'TypeError' && /targetAddressSpace|enum/i.test(String(e.message))) return await fetch(url, init); throw e; }
};
const callInvsBridge = async (action, requisitionId, extra) => {
  if (!auth.currentUser) throw new Error('กรุณา Login ใหม่ก่อนเชื่อม INVS');
  const idToken = await auth.currentUser.getIdToken(true);
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + idToken },
    body: JSON.stringify(Object.assign({}, extra || {}, { action: action, requisition_id: requisitionId, firebase_id_token: idToken }))
  };
  var preferred = 0;
  try { preferred = Number(sessionStorage.getItem('rxfill_bridge_idx') || 0) || 0; } catch (e) { /* storage blocked */ }
  const order = [preferred].concat(INVS_BRIDGE_URLS.map(function (_, i) { return i; }).filter(function (i) { return i !== preferred; }));
  var response = null, usedUrl = '', lastErr = null;
  for (var k = 0; k < order.length; k++) {
    const url = INVS_BRIDGE_URLS[order[k]];
    try {
      response = await bridgeFetch(url, init);
      usedUrl = url;
      try { sessionStorage.setItem('rxfill_bridge_idx', String(order[k])); } catch (e) { /* ignore */ }
      break;
    } catch (networkErr) { lastErr = networkErr; response = null; }
  }
  if (!response) {
    var e = new Error('ติดต่อ INVS Bridge ไม่ได้ทั้งเครื่องนี้ (127.0.0.1) และเครื่องกลาง (192.168.40.90) — ตรวจว่าเปิด XAMPP Apache แล้ว และถ้าใช้เครื่องกลาง ให้อนุญาต "เนื้อหาที่ไม่ปลอดภัย (Insecure content)" สำหรับเว็บนี้ใน Chrome');
    e.cause = lastErr;
    throw e;
  }
  var data = null;
  try { data = await response.json(); } catch (ex) { /* ignore */ }
  if (!response.ok || !data?.ok) {
    var message = data?.message || ('INVS Bridge HTTP ' + response.status);
    if (data?.auth_debug && !String(message).includes('role=')) {
      var d = data.auth_debug;
      message += ' [Bridge role=' + (d.role_normalized || '-') + ', active=' + d.active_effective + ', project=' + (d.project_id || '-') + ']';
    }
    var err = new Error(message);
    err.payload = data;
    err.httpStatus = response.status;
    err.bridgeUrl = usedUrl;
    throw err;
  }
  data._bridge_url = usedUrl;
  return data;
};

// ─── Batch & Audit ────────────────────────────────────────
const executeBatchChunks = async (operations) => {
  for (var i = 0; i < operations.length; i += MAX_BATCH_WRITES) {
    const batch = db.batch();
    operations.slice(i, i + MAX_BATCH_WRITES).forEach(function (op) {
      if (op.type === 'set') batch.set(op.ref, op.data, op.options || { merge: true });
      else if (op.type === 'update') batch.update(op.ref, op.data);
      else if (op.type === 'delete') batch.delete(op.ref);
      else throw new Error('Unknown batch operation: ' + op.type);
    });
    await batch.commit();
  }
};

const buildAuditPayload = (actor, action, targetType, targetId, details) => ({
  action: action,
  target_type: targetType,
  target_id: String(targetId || ''),
  actor_uid: actor?.uid || auth.currentUser?.uid || '',
  actor_name: actor?.name || auth.currentUser?.email || 'Unknown',
  actor_role: actor?.role || '',
  actor_hospital_id: actor?.hospital_id || '',
  details: JSON.parse(JSON.stringify(details || {})),
  schema_version: APP_SCHEMA_VERSION,
  created_at: firebase.firestore.FieldValue.serverTimestamp()
});

const addAuditToBatch = (batch, actor, action, targetType, targetId, details) => {
  const ref = db.collection('audit_logs').doc();
  batch.set(ref, buildAuditPayload(actor, action, targetType, targetId, details || {}));
  return ref;
};

const writeAuditLog = async (actor, action, targetType, targetId, details) => {
  try {
    await db.collection('audit_logs').add(buildAuditPayload(actor, action, targetType, targetId, details || {}));
  } catch (err) {
    console.warn('Audit log failed:', err);
  }
};

// ─── File Parsing & Misc ─────────────────────────────────
const parseTabularFile = (file, onRows, onError, options) => {
  options = options || {};
  const useHeader = !!options.header;
  const name = safeText(file?.name).toLowerCase();
  const fail = function (e) { if (onError) onError(e); else console.error(e); };
  if (!file) return fail(new Error('ไม่พบไฟล์'));
  const deliver = function (rows) { try { onRows(rows); } catch (e) { fail(e); } };
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const reader = new FileReader();
    reader.onload = function (evt) {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        deliver(XLSX.utils.sheet_to_json(ws, useHeader ? { defval: '' } : { header: 1 }));
      } catch (e) { fail(e); }
    };
    reader.onerror = function () { fail(new Error('อ่านไฟล์ไม่สำเร็จ')); };
    reader.readAsBinaryString(file);
    return;
  }
  if (!name.endsWith('.csv')) return fail(new Error('รองรับเฉพาะไฟล์ .csv, .xls, .xlsx'));
  Papa.parse(file, {
    header: useHeader,
    skipEmptyLines: true,
    complete: function (results) { deliver(results.data); },
    error: fail
  });
};

const runBusy = async (setBusy, showToast, task, errPrefix) => {
  errPrefix = errPrefix || '';
  setBusy(true);
  try { return await task(); }
  catch (e) { showToast((errPrefix ? errPrefix + ': ' : '') + (e?.message || e), 'error'); return undefined; }
  finally { setBusy(false); }
};

const fileToBase64 = (file) => new Promise(function (resolve, reject) {
  const reader = new FileReader();
  reader.onerror = function () { reject(new Error('ไม่สามารถอ่านไฟล์ที่แนบได้')); };
  reader.onload = function () {
    const result = String(reader.result || '');
    const comma = result.indexOf(',');
    resolve(comma >= 0 ? result.slice(comma + 1) : result);
  };
  reader.readAsDataURL(file);
});

const fetchWithTimeout = async (url, options, timeoutMs) => {
  timeoutMs = timeoutMs || 30000;
  options = options || {};
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, timeoutMs);
  try {
    return await fetch(url, Object.assign({}, options, { signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
};

const buildRequisitionId = (hospitalId, month, year) => {
  const hosp = String(hospitalId || 'UNKNOWN').replace(/[^A-Za-z0-9_-]/g, '_');
  return 'REQ-' + year + '-' + String(month).padStart(2, '0') + '-' + hosp;
};

const buildTrackingId = (prefix, refId) => {
  const d = new Date();
  const ymd = '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(refId || '').slice(0, 8).toUpperCase();
};

const makeActionToken = () => {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  return Date.now() + '-' + Math.random().toString(36).slice(2, 12);
};

// ─── End shared.js ────────────────────────────────────────

// ─── Internal requisitions (หน่วยงาน / ห้องยา) v5.7 ──────
const INTERNAL_KIND_LABELS = { dept: 'หน่วยงาน', pharmacy: 'ห้องยา' };
const INTERNAL_STATUS_LABELS = {
  Draft: 'รอส่ง (บันทึกไว้)', Pending: 'รอตรวจสอบ', Approving: 'กำลังอนุมัติ', Completed: 'อนุมัติแล้ว',
  Rejected: 'ส่งกลับแก้ไข', Cancelled: 'ยกเลิก', ApprovalFailed: 'อนุมัติไม่สำเร็จ'
};
const INTERNAL_DEFAULT_COVER_DAYS = 30;
const THAI_MONTHS_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const INTERNAL_STOCK_CHUNK = 400;

const pad2 = (n) => String(n).padStart(2, '0');
const toYmd = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const parseYmd = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const addDaysYmd = (s, n) => { const d = parseYmd(s); if (!d) return ''; d.setDate(d.getDate() + n); return toYmd(d); };
const daysBetweenInclusive = (from, to) => {
  const a = parseYmd(from), b = parseYmd(to);
  if (!a || !b || b < a) return 0;
  return Math.round((b - a) / 86400000) + 1;
};
const formatThaiDate = (ymd) => {
  const d = parseYmd(ymd); if (!d) return '-';
  return d.getDate() + ' ' + THAI_MONTHS_SHORT[d.getMonth()] + ' ' + String(d.getFullYear() + 543).slice(2);
};

// ตัวคูณแปลงหน่วย HOSxP → หน่วย INVS (หน่วยย่อยที่ใช้ใน dispenseQty) ค่าเริ่มต้น 1
const getHosxpMultiplier = (drug) => {
  const v = toNonNegativeNumber(drug?.hosxp_multiplier ?? drug?.hosxpMultiplier, 1);
  return v > 0 ? v : 1;
};
// แผนที่ HOSxP icode → INVS drug (รองรับ hosxp_code หลายค่าคั่นด้วย , หรือ ;)
const buildHosxpIndex = (drugs) => {
  const m = new Map();
  (drugs || []).forEach(function (d) {
    String(d?.hosxp_code || '').split(/[,;\s]+/).map(function (x) { return x.trim(); }).filter(Boolean)
      .forEach(function (code) { if (!m.has(code)) m.set(code, d); });
  });
  return m;
};

// ปริมาณที่แนะนำให้เบิก (ห้องยา)
//   dailyAvg = usage / days,  target = dailyAvg × coverDays
//   need     = target − onHand − inTransit  → ปัดขึ้นตามรอบจ่าย/แพ็ค, ไม่เกิน Maximum
// ปริมาณที่แนะนำให้เบิก (ห้องยา)
//   เครดิต = คงเหลือจากใบก่อน − ยอดใช้รอบนี้ (onHand)
//   ถ้าเครดิต + ค้างรับ พอใช้ถึงรอบหน้า (dailyAvg × roundDays) → แนะนำ "ข้ามรอบนี้"
//   ถ้าต้องเบิกแต่มูลค่าน้อยกว่า minOrderValue และยังพอใช้ ≥ ครึ่งรอบ → แนะนำ "รวบไปรอบหน้า"
//   ไม่งั้นเบิกให้ถึงเป้า (dailyAvg × coverDays) ปัดขึ้นตามแพ็ค — การปัดแพ็คทำให้ยาหมุนช้าได้ยอดควบหลายรอบเอง
const calcPharmacySuggestion = (p) => {
  const days = Math.max(1, toNonNegativeNumber(p.days, 1));
  const usage = toNonNegativeNumber(p.usage);
  const cover = Math.max(1, toNonNegativeNumber(p.coverDays, INTERNAL_DEFAULT_COVER_DAYS));
  const roundDays = Math.max(1, toNonNegativeNumber(p.roundDays, cover));
  const dailyAvg = usage / days;
  const item = p.item || {};
  const pack = safePackSize(item.packSize);
  // v6.5.2 ห้องยา: Target Stock และจำนวนจ่าย ปัดขึ้นเป็นจำนวนเต็มหน่วยบรรจุเสมอ (ไม่แตกเศษ)
  const toPacks = function (q) { return q > 0 ? Math.ceil(q / pack - 0.000001) * pack : 0; };
  const target = toPacks(dailyAvg * cover);
  const available = toNonNegativeNumber(p.onHand) + toNonNegativeNumber(p.inTransit);
  const roundNeed = dailyAvg * roundDays;
  const need = Math.max(0, target - available);
  let suggested = need > 0 ? applyMaximumQty(toPacks(need), item) : 0;
  let skipReason = '';
  if (usage > 0 && suggested > 0 && available >= roundNeed) { suggested = 0; skipReason = 'พอใช้ถึงรอบหน้า'; }
  const minValue = toNonNegativeNumber(p.minOrderValue);
  if (suggested > 0 && minValue > 0 && available >= roundNeed / 2) {
    const value = (suggested / pack) * toNonNegativeNumber(item.price);
    if (value < minValue) { suggested = 0; skipReason = 'ยอดน้อย รวบไปรอบหน้า'; }
  }
  const coverRounds = roundNeed > 0 ? (available + suggested) / roundNeed : 0;
  return { dailyAvg: dailyAvg, target: target, need: need, suggested: suggested, skip: !!skipReason, skipReason: skipReason, roundNeed: roundNeed, coverRounds: coverRounds };
};

// ===== v6.13 ห้องยา: สูตร ASU (ค่าเฉลี่ยใช้ต่อวัน 180 วัน) + Safety stock ตาม VEN + ยาใช้น้อยสำรองหลายรอบ + เคลียร์ lot + ปัดเลขสวย =====
// S = d̄ × (รอบ 14 + lead time 3 + SS ตาม VEN)   d̄ = max(เฉลี่ย 180 วัน, เฉลี่ย 60 วันล่าสุด) วันปฏิทิน · ยอดคูณตัวคูณ HOSxP→INVS แล้ว
// IP = คงเหลือห้องยาวันนี้ + ค้างรับ · Q = max(0, S − IP) → ปัดเต็มแพ็ก → ปัดเลขสวย (เว้นเคลียร์ lot) → ไม่เกิน Maximum
const PH_REVIEW_DAYS = 14, PH_LEAD_DAYS = 3;
const PH_SS_DAYS = { V: 7, E: 3, N: 1 };
const PH_SLOW_MIN_VALUE = 200, PH_SLOW_MAX_DAYS = 60, PH_SLOW_MAX_VALUE = 2000;
const PH_LOT_TOL_PCT = 0.2, PH_LOT_TOL_DAYS = 7;
const drugVen = (d) => { const v = String(d?.ven || '').trim().toUpperCase(); return (v === 'V' || v === 'E' || v === 'N') ? v : 'N'; };
const phNiceStep = (q) => q < 10 ? 1 : q <= 50 ? 5 : q <= 200 ? 10 : q <= 1000 ? 50 : 100;
const phNiceRound = (q) => { if (!(q > 0)) return 0; const st = phNiceStep(q); return Math.ceil(q / st - 1e-9) * st; };
// series: { 'YYYY-MM-DD': qty } (หน่วย HOSxP) → สถิติรายวัน (หน่วย INVS)
const calcAsuStats = (series, fromYmd, toYmd2, multiplier) => {
  const days = Math.max(1, daysBetweenInclusive(fromYmd, toYmd2) || 1);
  const mult = toNonNegativeNumber(multiplier, 1) || 1;
  const vals = []; let d = fromYmd;
  for (let i = 0; i < days; i++) { vals.push(Math.max(0, toSafeNumber((series || {})[d])) * mult); d = addDaysYmd(d, 1); }
  const total = vals.reduce((a, b) => a + b, 0);
  const last60 = vals.slice(-Math.min(60, days)); const d60 = last60.reduce((a, b) => a + b, 0) / last60.length;
  const d180 = total / days;
  const mean = d180; const sigma = Math.sqrt(vals.reduce((a, v) => a + (v - mean) * (v - mean), 0) / days);
  const nz = vals.filter(v => v > 0);
  const nzMean = nz.length ? nz.reduce((a, b) => a + b, 0) / nz.length : 0;
  const nzSd = nz.length ? Math.sqrt(nz.reduce((a, v) => a + (v - nzMean) * (v - nzMean), 0) / nz.length) : 0;
  const r = (x, n) => Math.round(x * Math.pow(10, n)) / Math.pow(10, n);
  return { days, total: r(total, 3), d180: r(d180, 9), d60: r(d60, 9), dbar: r(Math.max(d180, d60), 9), sigma: r(sigma, 4), activeDays: nz.length,
    adi: nz.length ? r(days / nz.length, 2) : null, cv2: nzMean > 0 ? r((nzSd / nzMean) * (nzMean > 0 ? nzSd / nzMean : 0), 3) : null };
};
// จัดสรรจำนวนลง lot ตาม FEFO → [{lot_no, expiry, qty, lot_qty, remain}]
const allocatePharmLots = (lots, qty) => {
  let left = toNonNegativeNumber(qty); const out = [];
  (lots || []).forEach(l => { if (left <= 1e-9) return; const have = toNonNegativeNumber(l.qty); if (have <= 0) return; const use = Math.min(have, left); left -= use;
    out.push({ lot_no: safeText(l.lot_no), expiry: safeText(l.expiry), qty: Math.round(use * 1000) / 1000, lot_qty: have, remain: Math.round((have - use) * 1000) / 1000 }); });
  return out;
};
// p: { stats, onHand, inTransit, item, ven, lots (FEFO) | null }
const calcPharmacyPlanV2 = (p) => {
  const item = p.item || {}; const pack = safePackSize(item.packSize); const price = toNonNegativeNumber(item.price);
  const st = p.stats || {}; const dbar = toNonNegativeNumber(st.dbar);
  const ven = p.ven || 'N'; const ssDays = PH_SS_DAYS[ven] ?? 1;
  const ip = toNonNegativeNumber(p.onHand) + toNonNegativeNumber(p.inTransit);
  const roundNeed = dbar * (PH_REVIEW_DAYS + PH_LEAD_DAYS);
  const unitValue = price / pack;
  const res = { dbar, ven, ssDays, ip, roundNeed, coverDays: PH_REVIEW_DAYS + PH_LEAD_DAYS + ssDays, slow: false, S: 0, need: 0, base: 0, suggested: 0,
    reason: '', clearLot: '', roundUp: 0, lotPlan: [], lotShort: false, coverRounds: 0 };
  if (dbar <= 0) { res.reason = 'ไม่มียอดใช้ 180 วัน'; return res; }
  let cover = res.coverDays;
  res.slow = roundNeed < pack || roundNeed * unitValue < PH_SLOW_MIN_VALUE;
  if (res.slow) {
    // ยาใช้น้อย: ไม่เบิกจนกว่าจะไม่พอถึงรอบหน้า แล้วเบิกให้พอ ≥ 1 แพ็ก (สูงสุด 60 วัน และมูลค่า ≤ 2,000 บาท)
    if (ip >= roundNeed) { res.reason = 'ยาใช้น้อย: ยังพอถึงรอบหน้า (สำรองหลายรอบ)'; res.coverRounds = roundNeed > 0 ? ip / roundNeed : 0; return res; }
    const byPack = Math.ceil(pack / dbar);
    const byValue = unitValue > 0 ? Math.floor(PH_SLOW_MAX_VALUE / (dbar * unitValue)) : PH_SLOW_MAX_DAYS;
    cover = Math.max(res.coverDays, Math.min(PH_SLOW_MAX_DAYS, byPack, Math.max(res.coverDays, byValue)));
  }
  res.coverDays = cover; res.S = Math.round(dbar * cover * 1e6) / 1e6; res.need = Math.max(0, Math.round((res.S - ip) * 1e6) / 1e6);
  if (res.need <= 1e-9) { res.reason = 'คงเหลือ + ค้างรับ ≥ เป้า'; res.coverRounds = roundNeed > 0 ? ip / roundNeed : 0; return res; }
  if (!res.slow && ip >= roundNeed && res.need * unitValue < toNonNegativeNumber(p.minOrderValue, PH_SLOW_MIN_VALUE)) { res.reason = 'ยอดน้อย รวบไปรอบหน้า'; res.coverRounds = ip / roundNeed; return res; }
  const basePacks = Math.ceil(res.need / pack - 1e-9); res.base = basePacks * pack;
  let finalQty = phNiceRound(basePacks) * pack;
  const lots = Array.isArray(p.lots) ? p.lots : null;
  if (lots && lots.length) {
    const alloc = allocatePharmLots(lots, res.base); const last = alloc[alloc.length - 1];
    const tol = Math.max(PH_LOT_TOL_PCT * res.base, pack, PH_LOT_TOL_DAYS * dbar);
    if (last && last.remain > 1e-9 && last.remain <= tol) { finalQty = res.base + last.remain; res.clearLot = last.lot_no || '-'; }
  }
  finalQty = applyMaximumQty(finalQty, item);
  if (lots) { const avail = lots.reduce((a, l) => a + toNonNegativeNumber(l.qty), 0); if (finalQty > avail + 1e-9) { res.lotShort = true; finalQty = avail >= pack ? Math.floor(avail / pack) * pack : avail; } }
  res.suggested = Math.round(finalQty * 1000) / 1000;
  res.roundUp = Math.max(0, Math.round((res.suggested - res.need) * 1000) / 1000);
  res.lotPlan = lots ? allocatePharmLots(lots, res.suggested) : [];
  res.coverRounds = roundNeed > 0 ? (ip + res.suggested) / roundNeed : 0;
  return res;
};

// ===== v6.14 คลังห้องยาแยก lot (pharmacy_lots + pharmacy_lot_meta) =====
// คงเหลือเสมือน = lot ที่นับ initial + lot รับเข้าหลังวันนับ − ยอดใช้ HOSxP หลังวันนับ (ตัด EXP ใกล้สุดก่อน)
const pharmLotExpKey = (e) => { const v = String(e || '').replace(/\D/g, ''); if (v.length >= 8) { let y = Number(v.slice(0, 4)); if (y > 2400) y -= 543; return String(y).padStart(4, '0') + v.slice(4, 8); } return '99999999'; };
const pharmActiveLots = (lots, meta) => {
  const init = String(meta?.initial_ymd || '');
  return (lots || []).filter(l => l && l.active !== false && toNonNegativeNumber(l.qty) > 0 && (l.source !== 'RECEIPT' || String(l.received_ymd || '') > init))
    .sort((a, b) => pharmLotExpKey(a.expiry).localeCompare(pharmLotExpKey(b.expiry)) || String(a.received_ymd || '').localeCompare(String(b.received_ymd || '')));
};
const pharmLotsRemaining = (lots, meta, usedQty) => {
  let left = Math.max(0, toSafeNumber(usedQty)); let total = 0;
  const out = pharmActiveLots(lots, meta).map(l => { const q = toNonNegativeNumber(l.qty); const use = Math.min(q, left); left -= use; total += q - use; return { ...l, used: use, remain: Math.round((q - use) * 1000) / 1000 }; });
  return { lots: out, total: Math.round(total * 1000) / 1000, short: Math.round(left * 1000) / 1000 };
};
// ยอดใช้จาก series รายวัน (หน่วย HOSxP) หลังวันนับ ถึงวันสุดท้ายของ series × ตัวคูณ — null ถ้า series ไม่ครอบคลุมวันหลังนับ
const pharmUsageSince = (series, seriesFrom, seriesTo, initialYmd, multiplier) => {
  if (!series || !initialYmd || !seriesFrom) return null;
  const start = addDaysYmd(initialYmd, 1);
  if (start < seriesFrom) return null;
  let sum = 0; Object.entries(series).forEach(([d, q]) => { if (d >= start && d <= seriesTo) sum += toSafeNumber(q); });
  return sum * (toNonNegativeNumber(multiplier, 1) || 1);
};

// ===== v6.16 ยอด "รับแล้ว" ในใบเบิกหน่วยงาน: ใบเบิกด่วน (urgentQty) + จ่ายล่วงหน้าโดยแอดมิน เช่น น้ำเกลือ (predispQty) =====
// requestQty/dispenseQty = ยอดรวม (เบิกปกติ + รับแล้ว) · แสดง "3+2(รับแล้ว)"
// v6.27 ดักสับสนหน่วย (ผู้เบิกหน่วยงาน/รพ.สต.): ยอดย้อนหลัง 6 ใบล่าสุดต่อยา → ธงตอนกดส่งใบ (ยืนยันแล้วจำไว้ ไม่เตือนซ้ำ)
const qtyCheckHistory = (reqs, opts) => {
  const o = opts || {}; const qtyOf = o.qtyOf || ((it) => toNonNegativeNumber(it.requestQty != null ? it.requestQty : it.dispenseQty));
  const list = (reqs || []).filter((r) => r && r.id !== o.excludeId && !['Cancelled', 'Draft', 'Rejected'].includes(String(r.status || '')) && !String(r.id || '').startsWith('HIST-'))
    .sort((a, b) => String(b._sortKey || b.form_date || b.round_date || ((b.year || 0) * 100 + (b.month || 0))).localeCompare(String(a._sortKey || a.form_date || a.round_date || ((a.year || 0) * 100 + (a.month || 0))))).slice(0, 6);
  const m = new Map();
  list.forEach((r) => (r.items || []).forEach((it) => { const q = qtyOf(it); if (q > 0) { const k = String(it.drugId); if (!m.has(k)) m.set(k, []); m.get(k).push(q); } }));
  return m;
};
const qtyMedian = (arr) => { const a = (arr || []).slice().sort((x, y) => x - y); if (!a.length) return 0; const h = Math.floor(a.length / 2); return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; };
const QTY_OK_KEY = 'rxfill_qty_ok';
const qtyOkGet = () => { try { return JSON.parse(localStorage.getItem(QTY_OK_KEY) || '{}') || {}; } catch (e) { return {}; } };
const qtyOkRemember = (scope, drugId, qty) => { try { const m = qtyOkGet(); m[scope + '|' + drugId + '|' + qty] = Date.now(); localStorage.setItem(QTY_OK_KEY, JSON.stringify(m)); } catch (e) {} };
// items: [{drugId,name,unit,packSize,qty(หน่วยย่อยที่ผู้เบิกใส่), isUnpacked}] → [{...item, reasons[], median, suggestPack}]
const qtyCheckFlags = (items, hist, scope) => {
  const ok = qtyOkGet(); const out = [];
  (items || []).forEach((it) => {
    const q = toNonNegativeNumber(it.qty); if (!(q > 0)) return;
    if (ok[scope + '|' + it.drugId + '|' + q]) return;
    const pack = safePackSize(it.packSize); const h = hist.get(String(it.drugId)) || []; const med = qtyMedian(h);
    const reasons = [];
    if (pack > 1 && q < pack && (med >= pack || (!h.length && !it.isUnpacked))) reasons.push('ขอเป็นหน่วยย่อย น้อยกว่า 1 แพ็ก (1 แพ็ก = ' + pack.toLocaleString('th-TH') + ')');
    if (med > 0 && h.length >= 2 && q * 10 <= med) reasons.push('น้อยกว่าที่เคยเบิกมาก (ปกติ ~' + med.toLocaleString('th-TH') + ')');
    if (med > 0 && h.length >= 2 && q >= med * 10) reasons.push('มากกว่าที่เคยเบิกมาก (ปกติ ~' + med.toLocaleString('th-TH') + ')');
    if (q === 1 && med >= 20 && !reasons.length) reasons.push('เบิก 1 ในยาที่ปกติเบิก ~' + med.toLocaleString('th-TH'));
    if (reasons.length) out.push(Object.assign({}, it, { qty: q, reasons: reasons, median: med, suggestPack: pack > 1 && q < pack ? q * pack : 0 }));
  });
  return out;
};
// ===== v6.35 เฟส 3ก ควบคุมการเบิก
// 3.1 ขอเกินยอดแนะนำ (dispenseQty > systemSuggestedQty) ต้องมีเหตุผล · auto: NCD ออกหน่วย / กรอกคงเหลือจริงแล้วยอดตามที่ระบบแนะนำ
const OVER_REASONS = { more_patients: 'ผู้ป่วยเพิ่ม', outbreak: 'โรคระบาด', outreach: 'นัดล่วงหน้า/ออกหน่วย', stock_mismatch: 'ยอดระบบไม่ตรง', fear_shortage: 'กลัวยาขาด', other: 'อื่น ๆ' };
const overQtyOf = (it) => Math.max(0, toNonNegativeNumber(it && (it.finalRequestedQty != null ? it.finalRequestedQty : it.dispenseQty)) - toNonNegativeNumber(it && it.systemSuggestedQty));
const overReasonAuto = (it) => {
  const over = overQtyOf(it); if (!(over > 0)) return '';
  const ncds = toNonNegativeNumber(it.ncdsOutreachQty);
  if (ncds > 0 && over <= ncds + 1e-9) return 'outreach';
  const fin = toNonNegativeNumber(it.finalRequestedQty != null ? it.finalRequestedQty : it.dispenseQty);
  if (it.actualStockTouched && fin <= toNonNegativeNumber(it.currentSuggestedQty) + 1e-9) return 'stock_mismatch';
  return '';
};
const overReasonText = (it) => {
  const k = String((it && it.over_reason) || ''); if (!k) return '';
  const t = OVER_REASONS[k] || k; const note = String((it && it.over_reason_note) || '').trim();
  return note ? t + ': ' + note : t;
};
// 3.3 ยอดใช้ รบ.301 ผิดปกติ: 0 ทั้งใบ · หรือ > 3 เท่า / < 1/3 ของค่ากลาง 6 รอบก่อน (ต้องมี ≥3 รอบ, ค่ากลาง ≥ 1 แพ็ก)
const rb301HistoryReqs = (reqs, opts) => {
  const o = opts || {}; const curKey = Number(o.year) * 100 + Number(o.month);
  return (reqs || []).filter((r) => r && r.id !== o.excludeId && !['Cancelled', 'Draft', 'Rejected'].includes(String(r.status || ''))
    && (Number(r.year) * 100 + Number(r.month)) < curKey)
    .sort((a, b) => (Number(b.year) * 100 + Number(b.month)) - (Number(a.year) * 100 + Number(a.month))).slice(0, 6);
};
const rb301AnomalyFlags = (items, histReqs) => {
  const usable = (items || []).filter((it) => it && String(it.type) !== '6');
  const total = usable.reduce((s, it) => s + getRb301UsageQty(it), 0);
  const out = { allZero: usable.length > 0 && !(total > 0), items: [] };
  const rounds = histReqs || [];
  if (!out.allZero && rounds.length >= 3) usable.forEach((it) => {
    const vals = rounds.map((r) => { const x = (r.items || []).find((y) => String(y.drugId) === String(it.drugId)); return x ? getRb301UsageQty(x) : 0; });
    const med = qtyMedian(vals); const pack = safePackSize(it.packSize);
    if (!(med > 0) || med < pack) return;
    const u = getRb301UsageQty(it);
    if (u > med * 3) out.items.push({ drugId: String(it.drugId), name: String(it.name || ''), usage: u, median: med, kind: 'high', packSize: pack });
    else if (u < med / 3) out.items.push({ drugId: String(it.drugId), name: String(it.name || ''), usage: u, median: med, kind: 'low', packSize: pack });
  });
  out.any = out.allZero || out.items.length > 0;
  out.signature = out.allZero ? 'all_zero' : out.items.map((x) => x.kind + ':' + x.drugId).sort().join(',');
  return out;
};
// 3.4 ที่มาของยอดในคลังยาของฉัน (lots หลัง effectiveLots): counted = ตรวจนับ/แก้ยอดหลังรับล็อตล่าสุด · assumed = หักให้เหลือ Target · system = ยอดระบบ (ยังไม่นับ)
const stockSourceOfLots = (lots) => {
  const ls = lots || []; if (!ls.length) return { kind: 'none', at: 0 };
  const lastCount = Math.max(0, ...ls.map((l) => tsToMillis(l.manual_adjusted_at)));
  const lastReceive = Math.max(0, ...ls.map((l) => tsToMillis(l.created_at || l.source_at)));
  if (lastCount && lastCount >= lastReceive) return { kind: 'counted', at: lastCount };
  if (ls.some((l) => toNonNegativeNumber(l.assumed_used_qty) > 0)) return { kind: 'assumed', at: 0 };
  return { kind: 'system', at: 0 };
};
// ===== v6.39 เฟส A: นับยาตั้งต้น (initial stock) — vmi_initial_counts/{hospitalId}
// items.{drugId} = { state:'counted'|'none', lots:[{lot_no, expiry YYYYMMDD, qty หน่วยย่อย}], added, updated_at, updated_by_name }
// สถานะใบ: InProgress → Applying → Completed (แอดมินเปิดกลับ = InProgress + count_id ใหม่) · exempt = แอดมินยกเว้น
const INITIAL_COUNT_REQUIRED_FROM = 2027 * 12 + 1; // รอบ 4/2570 (เดือน 1/2027) เป็นต้นไป
const initialCountRequiredFor = (month, year) => (Number(year) * 12 + Number(month)) >= INITIAL_COUNT_REQUIRED_FROM;
const initialCountLotOk = (l) => !!l && /^\d{8}$/.test(String(l.expiry || '')) && Number.isFinite(Number(l.qty)) && Number(l.qty) > 0;
const initialCountLotBlank = (l) => !l || (!String(l.lot_no || '').trim() && !String(l.expiry || '').trim() && (l.qty === '' || l.qty === null || l.qty === undefined));
// สถานะรายยา: todo (ยังไม่นับ) · incomplete (กรอกไม่ครบ) · counted · none (ยืนยันไม่มียา)
const initialCountDrugState = (entry) => {
  if (!entry) return 'todo';
  if (entry.state === 'none') return 'none';
  const lots = (entry.lots || []).filter((l) => !initialCountLotBlank(l));
  if (!lots.length) return 'todo';
  return lots.every(initialCountLotOk) ? 'counted' : 'incomplete';
};
const initialCountDrugQty = (entry) => (entry && entry.state !== 'none' ? (entry.lots || []).filter(initialCountLotOk).reduce((s, l) => s + Number(l.qty), 0) : 0);
const initialCountProgress = (doc, drugIds) => {
  const items = (doc && doc.items) || {};
  const out = { total: 0, counted: 0, none: 0, incomplete: 0, todo: 0 };
  (drugIds || []).forEach((id) => { out.total++; out[initialCountDrugState(items[String(id)])]++; });
  out.done = out.counted + out.none;
  out.complete = out.total > 0 && out.done === out.total;
  return out;
};
// วันหมดอายุที่พิมพ์: 31/12/2027 · 31/12/70 · 12/2027 (= สิ้นเดือน) · 2027-12-31 · ปี พ.ศ. (>2400) แปลงเป็น ค.ศ. → YYYYMMDD หรือ ''
const parseExpInput = (raw) => {
  const s = String(raw || '').trim().replace(/[.\-\s]+/g, '/');
  if (!s) return '';
  if (/^\d{8}$/.test(s)) return s;
  let d = null, m, y;
  let p = s.split('/').filter(Boolean);
  if (p.length === 3 && p[0].length === 4) p = [p[2], p[1], p[0]];
  if (p.length === 3) { d = Number(p[0]); m = Number(p[1]); y = p[2]; }
  else if (p.length === 2) { m = Number(p[0]); y = p[1]; }
  else return '';
  if (!/^\d{2}(\d{2})?$/.test(String(y))) return '';
  y = Number(y); if (y < 100) y += (y >= 60 ? 2500 : 2000); if (y > 2400) y -= 543;
  if (!(m >= 1 && m <= 12) || y < 2000 || y > 2100) return '';
  const last = new Date(y, m, 0).getDate();
  if (d === null) d = last;
  if (!(d >= 1 && d <= last)) return '';
  return String(y) + String(m).padStart(2, '0') + String(d).padStart(2, '0');
};
const formatExpYmd = (e) => /^\d{8}$/.test(String(e || '')) ? String(e).slice(6, 8) + '/' + String(e).slice(4, 6) + '/' + String(e).slice(0, 4) : '';
const initialCountDone = (doc) => !!doc && (doc.status === 'Completed' || doc.exempt === true);
// ยอดใช้ รบ.301 ของรอบ M สิ้นสุดวันที่ 20 ของเดือน M−1 → นับหลังวันนั้น = ยอดนับหักการใช้แล้ว (ไม่หักซ้ำ)
const initialCountUsageEnd = (month, year) => { const m = Number(month) === 1 ? 12 : Number(month) - 1; const y = Number(month) === 1 ? Number(year) - 1 : Number(year); return y + '-' + String(m).padStart(2, '0') + '-20'; };
const initialCountCoversUsage = (doc, month, year) => !!doc && doc.status === 'Completed' && /^\d{4}-\d{2}-\d{2}$/.test(String(doc.count_ymd || '')) && String(doc.count_ymd) >= initialCountUsageEnd(month, year);

// ===== v6.36 เฟส 3ข: 3.5 บันทึกยาขาด (ห้ามเก็บชื่อ/HN/เลขบัตรผู้ป่วย) · 3.6 รายงานควบคุมการเบิก
const SHORTAGE_IMPACTS = { none: 'ไม่มีผลต่อผู้ป่วย', wait: 'ผู้ป่วยต้องรอ/นัดมารับใหม่', substitute: 'ให้ยาทดแทน', referred: 'ให้ไปรับที่ รพ./ส่งต่อ', missed: 'ผู้ป่วยขาดยา', other: 'อื่น ๆ' };
const SHORTAGE_ACTIONS = { borrow: 'ยืมจาก รพ.สต. อื่น', emergency: 'เบิกใบ ฉ', hospital: 'ให้ผู้ป่วยไปรับที่ รพ.', substitute: 'ใช้ยาทดแทน', wait: 'รอรอบเบิกถัดไป', other: 'อื่น ๆ' };
// คืนข้อความเตือนถ้าข้อความอาจมีข้อมูลระบุตัวผู้ป่วย (เลขบัตร 13 หลัก · ตัวเลขยาว ≥6 หลัก (HN) · คำว่า HN/CID · คำนำหน้าชื่อ)
const shortagePhiCheck = (text) => {
  const t = String(text || ''); if (!t.trim()) return '';
  const digitsOnly = t.replace(/[\s-]/g, '');
  if (/\d{13}/.test(digitsOnly)) return 'พบตัวเลข 13 หลัก (อาจเป็นเลขบัตรประชาชน)';
  if (/\d{6,}/.test(t)) return 'พบตัวเลขยาว 6 หลักขึ้นไป (อาจเป็น HN)';
  if (/(^|[^a-z])(hn|cid|an)\s*[:.#]?\s*\d/i.test(t)) return 'พบ HN/AN/CID';
  if (/(นางสาว|นาย|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง)\s*[ก-๙]{2,}/.test(t)) return 'พบคำนำหน้าชื่อ (อาจเป็นชื่อผู้ป่วย)';
  return '';
};
const shortageErrors = (d) => {
  const e = [];
  if (!d || !String(d.hospitalId || '')) e.push('ไม่ระบุ รพ.สต.');
  if (!d || !String(d.drugId || '')) e.push('ไม่ระบุยา');
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(String(d.start_ymd || ''))) e.push('ไม่ระบุวันที่เริ่มขาด');
  const days = Number(d && d.days_short);
  if (!Number.isFinite(days) || days < 0 || days > 366) e.push('จำนวนวันที่ขาดไม่ถูกต้อง (0–366)');
  if (!d || !SHORTAGE_IMPACTS[d.patient_impact]) e.push('ไม่ระบุผลต่อผู้ป่วย');
  if (!d || !SHORTAGE_ACTIONS[d.action_taken]) e.push('ไม่ระบุการแก้ไข');
  if (d && d.patient_impact === 'other' && !String(d.impact_note || '').trim()) e.push('ผลต่อผู้ป่วย "อื่น ๆ" ต้องระบุ');
  if (d && d.action_taken === 'other' && !String(d.action_note || '').trim()) e.push('การแก้ไข "อื่น ๆ" ต้องระบุ');
  ['impact_note', 'action_note', 'note'].forEach((k) => { const w = shortagePhiCheck(d && d[k]); if (w) e.push('ห้ามใส่ข้อมูลผู้ป่วย: ' + w); });
  return e;
};
const reportPeriodKey = (y, m) => Number(y) * 100 + Number(m);
const reportMonthsBetween = (fromKey, toKey) => { const a = Math.floor(fromKey / 100) * 12 + (fromKey % 100), b = Math.floor(toKey / 100) * 12 + (toKey % 100); return Math.max(1, b - a + 1); };
// 3.6 รายงาน: reqs = ใบ รพ.สต. · shortages = drug_shortages · counts = vmi_stock_counts · o {fromKey,toKey,hospitalId?,drugs:Map(id→{drug_name,price,pack_size,type})}
// เดือนคงคลัง = ยอดนับจริงล่าสุด (vmi_stock_counts หรือคงเหลือจริงที่กรอกในใบ, วันที่ ≤ สิ้นช่วง) ÷ ยอดใช้ รบ.301 เฉลี่ยต่อเดือน — ไม่มียอดนับ = ไม่คำนวณ
const controlReport = (reqs, shortages, counts, o) => {
  o = o || {}; const drugs = o.drugs || new Map();
  const toYmdEnd = String(Math.floor(o.toKey / 100)) + '-' + String(o.toKey % 100).padStart(2, '0') + '-31';
  const fromYmd = String(Math.floor(o.fromKey / 100)) + '-' + String(o.fromKey % 100).padStart(2, '0') + '-01';
  const months = reportMonthsBetween(o.fromKey, o.toKey);
  const okHosp = (h) => !o.hospitalId || String(h) === String(o.hospitalId);
  const valid = (reqs || []).filter((r) => r && !String(r.id || '').startsWith('HIST-') && !['Cancelled', 'Draft', 'Rejected'].includes(String(r.status || '')) && okHosp(r.hospitalId));
  const inRange = valid.filter((r) => { const k = reportPeriodKey(r.year, r.month); return k >= o.fromKey && k <= o.toKey; });
  const H = new Map(), D = new Map(), HD = new Map();
  const meta = (id, it) => { const m = drugs.get(String(id)) || {}; return { name: String(m.drug_name || (it && it.name) || id), pack: safePackSize(m.pack_size != null ? m.pack_size : (it && it.packSize)), price: toNonNegativeNumber(m.price != null ? m.price : (it && it.price)) }; };
  const hRow = (h) => { if (!H.has(h)) H.set(h, { hospitalId: h, reqs: 0, dispVal: 0, useVal: 0, overN: 0, overVal: 0, overByReason: {}, shortN: 0, shortDays: 0, countedVal: 0, countedUseVal: 0, countedDrugs: 0, noCountDrugs: 0 }); return H.get(h); };
  const dRow = (d, it) => { if (!D.has(d)) { const m = meta(d, it); D.set(d, { drugId: d, name: m.name, pack: m.pack, price: m.price, dispQty: 0, useQty: 0, overN: 0, overQty: 0, overByReason: {}, shortN: 0, shortDays: 0, countedQty: 0, countedUseQty: 0, countedHosps: 0, noCountHosps: 0 }); } return D.get(d); };
  inRange.forEach((r) => {
    const h = String(r.hospitalId); const hr = hRow(h); hr.reqs++;
    (r.items || []).filter((it) => it && String(it.type) !== '6').forEach((it) => {
      const d = String(it.drugId); const m = meta(d, it); const dr = dRow(d, it);
      const disp = toNonNegativeNumber(it.dispenseQty) + toNonNegativeNumber(it.emergencyQty); const use = getRb301UsageQty(it);
      const over = toNonNegativeNumber(it.requestMore); const reason = String(it.over_reason || 'none');
      hr.dispVal += disp / m.pack * m.price; hr.useVal += use / m.pack * m.price;
      dr.dispQty += disp; dr.useQty += use;
      if (over > 0) { hr.overN++; hr.overVal += over / m.pack * m.price; hr.overByReason[reason] = (hr.overByReason[reason] || 0) + 1; dr.overN++; dr.overQty += over; dr.overByReason[reason] = (dr.overByReason[reason] || 0) + 1; }
      const k = h + '|' + d; HD.set(k, (HD.get(k) || 0) + use);
    });
  });
  (shortages || []).filter((s) => s && s.status !== 'Cancelled' && okHosp(s.hospitalId) && String(s.start_ymd || '') >= fromYmd && String(s.start_ymd || '') <= toYmdEnd).forEach((s) => {
    const hr = hRow(String(s.hospitalId)); const dr = dRow(String(s.drugId), { name: s.drug_name });
    const days = toNonNegativeNumber(s.days_short); hr.shortN++; hr.shortDays += days; dr.shortN++; dr.shortDays += days;
  });
  // ยอดนับจริงล่าสุดต่อ (รพ.สต., ยา)
  const latest = new Map(); const put = (h, d, ymd, qty) => { if (!ymd || ymd > toYmdEnd || !okHosp(h)) return; const k = String(h) + '|' + String(d); const cur = latest.get(k); if (!cur || ymd >= cur.ymd) latest.set(k, { ymd, qty: toNonNegativeNumber(qty) }); };
  (counts || []).forEach((c) => (c.items || []).forEach((it) => { if (it && it.counted !== null && it.counted !== undefined && it.counted !== '') put(c.hospital_id, it.drug_id, String(c.count_date || '').slice(0, 10), it.counted); }));
  const ymdOfTs = (v) => { const ms = tsToMillis(v); return ms ? toYmd(new Date(ms)) : ''; };
  valid.forEach((r) => (r.items || []).forEach((it) => { if (it && it.actualStockTouched) put(r.hospitalId, it.drugId, String(it.actualStockCountedYmd || r.stock_count_ymd || ymdOfTs(r.submitted_at || r.created_at)).slice(0, 10), it.actualStock); }));
  HD.forEach((useSum, k) => {
    if (!(useSum > 0)) return;
    const [h, d] = k.split('|'); const hr = hRow(h); const dr = D.get(d); const m = dr ? { pack: dr.pack, price: dr.price } : meta(d); const avg = useSum / months; const c = latest.get(k);
    if (c) { hr.countedVal += c.qty / m.pack * m.price; hr.countedUseVal += avg / m.pack * m.price; hr.countedDrugs++; if (dr) { dr.countedQty += c.qty; dr.countedUseQty += avg; dr.countedHosps++; } }
    else { hr.noCountDrugs++; if (dr) dr.noCountHosps++; }
  });
  const fin = (x, num, den) => (den > 0 ? num / den : null);
  return {
    months,
    byHosp: [...H.values()].map((x) => Object.assign(x, { ratio: fin(x, x.dispVal, x.useVal), mos: fin(x, x.countedVal, x.countedUseVal) })),
    byDrug: [...D.values()].map((x) => Object.assign(x, { ratio: fin(x, x.dispQty, x.useQty), mos: fin(x, x.countedQty, x.countedUseQty) }))
  };
};
// ─── v6.37/6.38 เฟส 5 จำลองสูตร Target (อ่านอย่างเดียว · ไม่แตะสูตรจริง recalcVmiItem) ───
// ย้อนทดสอบ: ณ วันตัดยอดของเดือน t คิด Target จากยอดใช้ถึงเดือน t แล้วเทียบยอดที่ต้องใช้จนของรอบหน้ามาถึง
// v6.38 ช่องว่างวันตัดยอด → ของถึง (gapDays, g = gapDays/30): ของที่สั่งวันนี้ต้องพอใช้ 1 รอบเต็ม + ช่วงรอของรอบหน้า
//   ต้องใช้ = ยอดเดือน t+1 + g × ยอดเดือน t+2 (gapDays 0 = แบบ v6.37 เทียบยอดเดือน t+1 อย่างเดียว)
//   ต้องใช้ > Target = ขาด · เหลือ ณ ก่อนของรอบหน้ามาถึง = ค้างคลัง · สมมติได้รับครบถึง Target ไม่ปัดแพ็ก ไม่จำกัด Maximum
const SIM_FORMULAS = {
  F0: 'ปัจจุบัน: เฉลี่ย + 1.645 SD (6 เดือน ตัดเดือนที่เป็น 0)',
  F1: 'F0 ปรับ z: เฉลี่ย + z·SD (6 เดือน ตัดเดือน 0)',
  F2: 'F0 ครอบคลุมถึงของถึง: เฉลี่ย×(1+g) + z·SD×√(1+g)',
  F3: 'แนวโน้ม + ครอบคลุม: ใช้ค่าสูงกว่าของ เฉลี่ย 6 / 3 เดือนล่าสุด แล้วคิดแบบ F2',
  F4: '12 เดือน + ครอบคลุม: เฉลี่ย/SD 12 เดือน (ตัด 0) แล้วคิดแบบ F2'
};
const SIM_FORMULA_KEYS = ['F0', 'F1', 'F2', 'F3', 'F4'];
const simShiftKey = (key, n) => { const t = Math.floor(key / 100) * 12 + (key % 100 - 1) + n; return Math.floor(t / 12) * 100 + (t % 12) + 1; };
const simKeyStr = (key) => Math.floor(key / 100) + '-' + String(key % 100).padStart(2, '0');
// สถิติแบบสูตรจริง: ตัดเดือนที่เป็น 0 (calcUsageStats)
const simNzStats = (arr) => { const s = calcUsageStats(arr); return { mean: s.activeCount ? s.mean : 0, sd: s.activeCount > 1 ? s.sd : 0 }; };
// prev = ยอดใช้รายเดือนจนถึงเดือนตัดยอด (เก่า → ใหม่) · o {z, gapDays}
const simTargets = (prev, o) => {
  o = o || {}; const z = o.z != null ? Number(o.z) : 1.645; const g = Math.max(0, toNonNegativeNumber(o.gapDays) / 30);
  const p = (prev || []).map(toNonNegativeNumber); const L = p.length; const last = (n) => p.slice(Math.max(0, L - n));
  const s6 = simNzStats(last(6)), s3 = simNzStats(last(3)), s12 = simNzStats(last(12));
  const cover = (mean, sd) => Math.ceil(mean * (1 + g) + z * sd * Math.sqrt(1 + g) - 1e-9);
  return {
    F0: calcTargetVMI(last(6)),
    F1: Math.ceil(s6.mean + z * s6.sd - 1e-9),
    F2: cover(s6.mean, s6.sd),
    F3: cover(Math.max(s6.mean, s3.mean), s6.sd),
    F4: cover(s12.mean, s12.sd)
  };
};
// hists = historical_usages [{hospital_id, drug_id, history:{'YYYY-MM':qty}}]
// o {fromKey,toKey,z,gapDays,hospitalId,drugs Map, emergencies: rpst_emergency[]}
const simBacktest = (hists, o) => {
  o = o || {}; const drugs = o.drugs || new Map(); const g = Math.max(0, toNonNegativeNumber(o.gapDays) / 30);
  const keys = []; for (let k = simShiftKey(o.fromKey, -12); k <= o.toKey; k = simShiftKey(k, 1)) keys.push(k);
  const evalStart = keys.indexOf(o.fromKey);
  const blank = () => { const r = { n: 0, demandQty: 0, demandVal: 0, emDocs: 0, emQty: 0 }; SIM_FORMULA_KEYS.forEach((f) => { r[f] = { so: 0, unmetQty: 0, unmetVal: 0, endQty: 0, endVal: 0 }; }); return r; };
  const add = (acc, x) => { acc.n += x.n; acc.demandQty += x.demandQty; acc.demandVal += x.demandVal; acc.emDocs += x.emDocs; acc.emQty += x.emQty; SIM_FORMULA_KEYS.forEach((f) => { ['so', 'unmetQty', 'unmetVal', 'endQty', 'endVal'].forEach((k) => { acc[f][k] += x[f][k]; }); }); };
  // ใบ ฉ (ไม่นับยกเลิก) ในช่วง form_date = หลักฐานยาไม่พอจริง
  const fromYmd = simKeyStr(o.fromKey) + '-01', toYmd2 = simKeyStr(o.toKey) + '-31';
  const em = new Map(); const emHosp = new Map();
  (o.emergencies || []).forEach((d) => {
    if (!d || d.status === 'Cancelled') return; const ymd = String(d.form_date || '').slice(0, 10); if (!ymd || ymd < fromYmd || ymd > toYmd2) return;
    const h = String(d.hospitalId); if (o.hospitalId && h !== String(o.hospitalId)) return;
    emHosp.set(h, (emHosp.get(h) || 0) + 1);
    (d.items || []).forEach((it) => { if (!it || !it.drugId) return; const k = h + '|' + String(it.drugId); const c = em.get(k) || { docs: 0, qty: 0 }; c.docs++; c.qty += toNonNegativeNumber(it.qty); em.set(k, c); });
  });
  const pairs = []; const seen = new Set();
  (hists || []).forEach((h) => {
    if (!h || !h.history) return;
    if (o.hospitalId && String(h.hospital_id) !== String(o.hospitalId)) return;
    const dm = drugs.get(String(h.drug_id)) || null;
    if (dm && String(dm.type) === '6') return;
    const pack = safePackSize(dm ? dm.pack_size : 1); const unit = toNonNegativeNumber(dm ? dm.price : 0) / pack;
    const series = keys.map((k) => toNonNegativeNumber(h.history[simKeyStr(k)]));
    const r = Object.assign(blank(), { hospitalId: String(h.hospital_id), drugId: String(h.drug_id), name: dm ? String(dm.drug_name || h.drug_id) : String(h.drug_id), pack, unit, months: [] });
    // i = เดือนแรกที่ต้องใช้ (ยอดเดือน t+1) · ต้องมีเดือน i+1 เมื่อคิดช่องว่าง
    for (let i = Math.max(evalStart, 1); i < keys.length - (g > 0 ? 1 : 0); i++) {
      const prev = series.slice(0, i); if (!prev.slice(-6).some((v) => v > 0)) continue; // ยังไม่มีประวัติ (ยาใหม่) = ไม่ประเมิน
      const t = simTargets(prev, o); const d = series[i] + (g > 0 ? g * series[i + 1] : 0);
      r.n++; r.demandQty += d; r.demandVal += d * unit;
      const m = { key: simKeyStr(keys[i]), use: series[i], d };
      SIM_FORMULA_KEYS.forEach((f) => { const T = t[f]; m[f] = T; const x = r[f]; if (d > T + 1e-9) { x.so++; x.unmetQty += d - T; x.unmetVal += (d - T) * unit; } else { x.endQty += T - d; x.endVal += (T - d) * unit; } });
      r.months.push(m);
    }
    const e = em.get(r.hospitalId + '|' + r.drugId); seen.add(r.hospitalId + '|' + r.drugId);
    if (e) { r.emDocs = e.docs; r.emQty = e.qty; }
    if (r.n > 0) pairs.push(r);
  });
  const total = blank(); const H = new Map(), D = new Map();
  pairs.forEach((p) => {
    add(total, p);
    if (!H.has(p.hospitalId)) H.set(p.hospitalId, Object.assign(blank(), { hospitalId: p.hospitalId, pairs: 0 }));
    const hr = H.get(p.hospitalId); add(hr, p); hr.pairs++;
    if (!D.has(p.drugId)) D.set(p.drugId, Object.assign(blank(), { drugId: p.drugId, name: p.name, pack: p.pack, pairs: 0 }));
    const dr = D.get(p.drugId); add(dr, p); dr.pairs++;
  });
  H.forEach((hr) => { hr.emForms = emHosp.get(hr.hospitalId) || 0; });
  total.pairs = pairs.length; total.emForms = [...emHosp.values()].reduce((a, b) => a + b, 0);
  // ตรวจความน่าเชื่อของแบบจำลอง: คู่ที่มีใบ ฉ จริง เทียบสัดส่วนที่จำลอง (F0) ว่าเคยขาด กับคู่ที่ไม่มีใบ ฉ
  const withEm = pairs.filter((p) => p.emDocs > 0), noEm = pairs.filter((p) => !(p.emDocs > 0));
  const rate = (arr) => (arr.length ? arr.filter((p) => p.F0.so > 0).length / arr.length : null);
  const check = { withEm: withEm.length, withEmSimShort: withEm.filter((p) => p.F0.so > 0).length, rateWithEm: rate(withEm), rateNoEm: rate(noEm), emNotInHistory: [...em.keys()].filter((k) => !seen.has(k)).length };
  return { months: reportMonthsBetween(o.fromKey, o.toKey), gap: g, pairs, total, byHosp: [...H.values()], byDrug: [...D.values()], check };
};
// เทียบกับสูตรปัจจุบัน F0: ดีกว่า = ขาดน้อยลง และมูลค่าค้างคลังเพิ่มไม่เกิน tol %
const simVerdict = (agg, f, tol) => {
  const a = agg[f], b = agg.F0; tol = tol != null ? Number(tol) : 10;
  const soDiff = a.so - b.so; const holdPct = b.endVal > 0 ? (a.endVal - b.endVal) / b.endVal * 100 : (a.endVal > 0 ? 100 : 0);
  const kind = f === 'F0' ? 'base' : (soDiff < 0 && holdPct <= tol ? 'better' : (soDiff < 0 ? 'costly' : (soDiff === 0 && holdPct < 0 ? 'leaner' : 'worse')));
  return { soDiff, holdPct, kind };
};
const receivedQtyOf = (it) => toNonNegativeNumber(it && it.urgentQty) + toNonNegativeNumber(it && it.predispQty);
const regularQtyOf = (it, total) => Math.max(0, Math.round((toNonNegativeNumber(total != null ? total : (it && (it.requestQty != null ? it.requestQty : it.dispenseQty))) - receivedQtyOf(it)) * 1000) / 1000);
const qtyWithReceivedText = (it, total, pack) => {
  const rcv = receivedQtyOf(it); const p = pack || (it && it.packSize);
  const fq = (v) => safePackSize(p) > 1 ? formatQty(v, p) : toNonNegativeNumber(v).toLocaleString('th-TH', { maximumFractionDigits: 2 });
  const tot = toNonNegativeNumber(total != null ? total : (it && (it.requestQty != null ? it.requestQty : it.dispenseQty)));
  if (!(rcv > 0)) return fq(tot);
  const reg = Math.max(0, tot - rcv);
  // v6.21 แยกที่มา: ใบเบิกด่วน = "(ด่วน)" · จ่ายล่วงหน้าโดยแอดมิน = "(รับแล้ว)" — คนจัดยาไม่หยิบซ้ำ
  const urg = toNonNegativeNumber(it && it.urgentQty), pre = toNonNegativeNumber(it && it.predispQty);
  const parts = [];
  if (urg > 0) parts.push(fq(urg) + '(ด่วน)');
  if (pre > 0) parts.push(fq(pre) + '(รับแล้ว)');
  return (reg > 0 ? fq(reg) + '+' : '') + parts.join('+');
};
// v6.22 ใบหน่วยงานที่พิมพ์แล้ว = ล็อกยอด (เหมือนใบ รพ.สต.) — ผู้เบิกแก้/ยกเลิกไม่ได้ แอดมินแก้ได้จนส่ง INVS · ถูกตีกลับ (Rejected) = ปลดล็อก
const internalReqLockedForDept = (req, isAdmin) => !isAdmin && !!req && req.kind !== 'pharmacy' && !!req.is_printed && req.status !== 'Rejected';
// v6.21 อ้างอิงใบเบิกด่วน/จ่ายล่วงหน้าที่รวมเข้าใบ (ใช้ทั้ง internal.html และ app.html)
const receivedRefsFor = (req, urgents, predisps) => {
  const uIds = new Set((req && req.urgent_ids) || []), pIds = new Set((req && req.predisp_ids) || []);
  const ymdOf = (v) => { const ms = typeof tsToMillis === 'function' ? tsToMillis(v) : 0; if (!ms) return ''; const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  return [].concat(
    (urgents || []).filter(u => u && (uIds.has(u.id) || (req && u.merged_req_id && u.merged_req_id === req.id))).map(u => ({ kind: 'urgent', id: u.id, date: u.form_date || ymdOf(u.created_at) })),
    (predisps || []).filter(p => p && pIds.has(p.id)).map(p => ({ kind: 'predisp', id: p.id, date: p.given_date || ymdOf(p.created_at) }))
  );
};
// v6.21 หมายเหตุท้ายใบ: ใบเบิกด่วน / จ่ายล่วงหน้า ที่รวมเข้าใบนี้ (refs = [{kind:'urgent'|'predisp', date}])
const receivedRefsText = (refs) => {
  const list = Array.isArray(refs) ? refs : [];
  const dates = (k) => [...new Set(list.filter(r => r && r.kind === k && r.date).map(r => thaiDateShort(r.date)))];
  const out = [];
  const u = list.filter(r => r && r.kind === 'urgent'), pd = list.filter(r => r && r.kind === 'predisp');
  if (u.length) out.push('รวมใบเบิกด่วน ' + u.length + ' ใบ' + (dates('urgent').length ? ' วันที่ ' + dates('urgent').join(', ') : '') + ' — ยอด "(ด่วน)" หน่วยงานรับไปแล้ว ไม่ต้องจัดซ้ำ');
  if (pd.length) out.push('รวมจ่ายล่วงหน้า ' + pd.length + ' ครั้ง' + (dates('predisp').length ? ' วันที่ ' + dates('predisp').join(', ') : '') + ' — ยอด "(รับแล้ว)" ไม่ต้องจัดซ้ำ');
  return out.join(' · ');
};

const buildInternalReqId = (deptId) => {
  const d = new Date();
  const stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  const safe = String(deptId || 'X').replace(/[^A-Za-z0-9_-]/g, '_');
  return 'IR-' + safe + '-' + stamp + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
};
const internalStockDocId = (deptId, drugId) =>
  String(deptId || '').replace(/[^A-Za-z0-9_-]/g, '_') + '__' + String(drugId || '').replace(/[^A-Za-z0-9_-]/g, '_');
const tsToMillis = (v) => {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? t : 0;
};
const internalItemValue = (it) => (toNonNegativeNumber(it?.dispenseQty) / safePackSize(it?.packSize)) * toNonNegativeNumber(it?.price);

// ─── INVS dept_id → หน่วยงานในแอป (v5.7.1) ───────────────
// จัดประเภทแถวจากตาราง dept_id ของ INVS: pharmacy | dept | rpst | skip
const normalizeInvsDeptRow = (r) => {
  const o = {};
  Object.keys(r || {}).forEach(function (k) { o[String(k).toLowerCase()] = safeText(r[k]); });
  return o;
};
const classifyInvsDept = (r) => {
  const id = safeText(r.dept_id), name = safeText(r.dept_name);
  const hide = safeText(r.hide).toUpperCase(), deptType = safeText(r.dept_type), hospType = safeText(r.hosp_type), mod = safeText(r.mod_sys).toUpperCase();
  if (!id || !name) return { kind: 'skip', reason: 'ข้อมูลไม่ครบ' };
  if (hide === 'Y' || hide === '1') return { kind: 'skip', reason: 'ซ่อนใน INVS' };
  if (/รพ\.?\s*สต/.test(name) || hospType === '2') return { kind: 'rpst', reason: 'รพ.สต.' };
  if (deptType === '1' || deptType === '2') return { kind: 'skip', reason: 'คลัง' };
  if (deptType === '4') return { kind: 'skip', reason: 'จ่ายผู้ป่วย' };
  if (mod && mod !== 'MED') return { kind: 'skip', reason: 'ไม่ใช่ระบบยา (' + mod + ')' };
  if (id === '01' || /จ่ายยา|ห้องยา/.test(name)) return { kind: 'pharmacy', reason: 'ห้องยา' };
  return { kind: 'dept', reason: 'หน่วยงาน' };
};
const normalizeRpstName = (s) => normalizeForMatch(String(s || '').replace(/รพ\.?\s*สต\.?/g, '').replace(/โรงพยาบาลส่งเสริมสุขภาพตำบล/g, ''));


// ─── ใบเบิกวัสดุ/เวชภัณฑ์ (หน่วยงาน/ห้องยา) v5.9 ──────────
// สร้าง HTML ใบเบิกทางการ (TH Sarabun) แล้วสั่งพิมพ์ผ่าน iframe — ใช้ร่วมกันทั้ง internal.html และ app.html
const INTERNAL_FORM_FONT_URL = 'https://raw.githubusercontent.com/sawee-hosp/sawee-vmi/refs/heads/main/font/THSarabunNew.ttf';
const thaiDateLong = (ymd) => {
  const d = parseYmd(ymd); if (!d) return '';
  return d.getDate() + ' ' + THAI_MONTHS[d.getMonth()] + ' ' + (d.getFullYear() + 543);
};
const thaiDateParts = (ymd) => {
  const d = parseYmd(ymd); if (!d) return { day: '', month: '', year: '' };
  return { day: String(d.getDate()), month: THAI_MONTHS[d.getMonth()], year: String(d.getFullYear() + 543) };
};
const fiscalYearBEOfYmd = (ymd) => {
  const d = parseYmd(ymd) || new Date();
  return getFiscalInfo(d.getMonth() + 1, d.getFullYear()).fiscalYear;
};
const tsToYmd = (v) => { const ms = tsToMillis(v); return ms ? toYmd(new Date(ms)) : toYmd(new Date()); };
// เลขที่ใบเบิกภายใน = ลำดับของหน่วยในปีงบประมาณ / ปีงบ (พ.ศ.) เหมือนหลักการของ รพ.สต.
const nextInternalFormNo = (reqs, deptId, ymd, excludeId) => {
  const fy = fiscalYearBEOfYmd(ymd);
  const n = (reqs || []).filter(function (r) {
    return String(r.deptId) === String(deptId) && r.status !== 'Cancelled' && r.id !== excludeId && Number(r.fiscal_year) === fy;
  }).length + 1;
  return { no: n + '/' + fy, fiscalYear: fy };
};
const internalFormNoFor = (req, reqs) => {
  if (safeText(req && req.form_no)) return safeText(req.form_no);
  const ymd = safeText(req && req.form_date) || tsToYmd(req && (req.submitted_at || req.created_at));
  const fy = fiscalYearBEOfYmd(ymd);
  const same = (reqs || []).filter(function (r) { return String(r.deptId) === String(req.deptId) && r.status !== 'Cancelled' && fiscalYearBEOfYmd(safeText(r.form_date) || tsToYmd(r.submitted_at || r.created_at)) === fy; })
    .sort(function (a, b) { return tsToMillis(a.submitted_at || a.created_at) - tsToMillis(b.submitted_at || b.created_at); });
  const idx = same.findIndex(function (r) { return r.id === req.id; });
  return (idx >= 0 ? idx + 1 : same.length + 1) + '/' + fy;
};
const deptSentencePrefix = (name) => {
  const n = safeText(name);
  return /^ฝ่า[ยน]/.test(n) ? n : 'ฝ่าย' + n;
};

// v6.6 ผู้ลงนามท้ายใบเบิกห้องยา/หน่วยงาน 4 จุด — แก้ชื่อ/ตำแหน่งได้ จำไว้ในใบ (sign_people) วันที่เว้นว่างให้เขียน
const INTERNAL_SIGN_ROLES = ['ผู้เบิก', 'ผู้สั่งจ่าย', 'ผู้รับของ', 'ผู้จ่าย'];
// ลำดับค่าเริ่มต้น: ค่าที่บันทึกในใบนี้ → (v6.28) ค่าประจำ: ผู้เบิก = หัวหน้าหน่วยงาน, ผู้สั่งจ่าย = ผอ. → ค่าจากใบก่อนของหน่วยงาน (prev) → ผู้สร้าง/ผู้อนุมัติ
// defaults: { requester: {name, position}, approver: {name, position} }
// v6.28 ค่าประจำผู้ลงนาม: ผู้เบิก = หัวหน้าหน่วยงาน (master_depts.head_*) · ผู้สั่งจ่าย = ผอ. (config/signers)
const signerDefaultsFor = (dept, cfg) => {
  const d = dept || {}, c = cfg || {};
  return {
    requester: { name: safeText(d.head_name), position: safeText(d.head_position) },
    approver: { name: safeText(c.director_name), position: safeText(c.director_position) || 'ผู้อำนวยการโรงพยาบาลสวี' }
  };
};
const internalSignersFor = (req, prev, defaults) => {
  const r = req || {};
  const D = defaults || {};
  const pick = function (v) { return Array.isArray(v) && v.length ? v : null; };
  const saved = pick(r.sign_people), before = pick(prev);
  return INTERNAL_SIGN_ROLES.map(function (role, i) {
    // v6.31 ผู้จ่าย (i=3) เว้นว่างเสมอ — ไม่ดึงจากผู้อนุมัติ/ใบก่อน · ใช้ชื่อที่บันทึกในใบเฉพาะที่พิมพ์เอง (manual)
    if (i === 3) { const sv = saved && saved[3] && saved[3].manual ? saved[3] : {}; return { role: role, name: safeText(sv.name).slice(0, 120), position: safeText(sv.position).slice(0, 120), manual: !!sv.manual }; }
    const d = i === 0 ? { name: r.created_by_name, position: r.created_by_position } : {};
    const b = before && before[i] ? before[i] : {};
    const fixed = i === 0 ? (D.requester || {}) : i === 1 ? (D.approver || {}) : {};
    const src = saved ? (saved[i] || {}) : safeText(fixed.name) ? { name: fixed.name, position: fixed.position } : { name: safeText(b.name) || safeText(d.name), position: safeText(b.position) || safeText(d.position) };
    return { role: role, name: safeText(src.name).slice(0, 120), position: safeText(src.position).slice(0, 120) };
  });
};
const sameSigners = (a, b) => JSON.stringify((a || []).map(function (x) { return [safeText(x && x.name), safeText(x && x.position), !!(x && x.manual)]; })) ===
  JSON.stringify((b || []).map(function (x) { return [safeText(x && x.name), safeText(x && x.position), !!(x && x.manual)]; }));
const signersForSave = (list) => (list || []).map(function (x, i) { const o = { role: INTERNAL_SIGN_ROLES[i], name: safeText(x && x.name).slice(0, 120), position: safeText(x && x.position).slice(0, 120) }; if (i === 3) o.manual = !!(x && x.manual && (o.name || o.position)); return o; });
// ช่องแก้ผู้ลงนาม (ใช้ในหน้าต่างพิมพ์ทั้ง internal.html และ app.html)
const InternalSignersEditor = (props) => {
  const h = React.createElement;
  const list = props.value || [];
  const set = function (i, key, v) { props.onChange(list.map(function (x, j) { return j === i ? Object.assign({}, x, { [key]: v }, i === 3 ? { manual: true } : {}) : x; })); };
  const cls = 'w-full p-2 border border-slate-300 rounded-lg text-sm';
  return h('div', { className: 'space-y-2' },
    h('div', { className: 'text-sm font-bold text-slate-600' }, 'ผู้ลงนามท้ายใบ ', h('span', { className: 'text-xs font-normal text-slate-400' }, '(จำไว้ในใบนี้ · วันที่เว้นว่างไว้เขียน)')),
    list.map(function (x, i) {
      return h('div', { key: i, className: 'grid grid-cols-[5.5rem_1fr_1fr] gap-2 items-center' },
        h('span', { className: 'text-xs font-bold text-slate-500' }, INTERNAL_SIGN_ROLES[i]),
        h('input', { id: 'sign-name-' + i, value: x.name || '', placeholder: 'ชื่อ-สกุล (เว้นว่างได้)', 'aria-label': INTERNAL_SIGN_ROLES[i] + ' ชื่อ', onChange: function (e) { set(i, 'name', e.target.value); }, className: cls }),
        h('input', { id: 'sign-pos-' + i, value: x.position || '', placeholder: 'ตำแหน่ง', 'aria-label': INTERNAL_SIGN_ROLES[i] + ' ตำแหน่ง', onChange: function (e) { set(i, 'position', e.target.value); }, className: cls }));
    }));
};

// v6.7.1 รหัสเก่าที่ใช้หยิบของ (master_drugs.old_code) แสดงต่อท้ายในวงเล็บ เช่น 259(013) — แสดงผลอย่างเดียว
const drugCodeLabel = (id, oldCode) => { const o = safeText(oldCode); return safeText(id) + (o && o !== safeText(id) ? '(' + o + ')' : ''); };
// v6.32 ลำดับหมวดในใบพิมพ์หน่วยงาน/ห้องยา — config/type_order {order:[type_id...]} (แอดมินจัดในหน้าหมวดหมู่ยา) · ไม่อยู่ในรายการ = ต่อท้ายตามเลข
let RX_TYPE_ORDER = [];
const setTypeOrder = (arr) => { RX_TYPE_ORDER = Array.isArray(arr) ? arr.map(String) : []; };
const compareTypeKeys = (a, b) => {
  const ia = RX_TYPE_ORDER.indexOf(String(a)), ib = RX_TYPE_ORDER.indexOf(String(b));
  if (ia >= 0 && ib >= 0) return ia - ib; if (ia >= 0) return -1; if (ib >= 0) return 1;
  return Number(a) - Number(b) || String(a).localeCompare(String(b));
};
const loadTypeOrder = () => { try { return db.collection('config').doc('type_order').get().then(function (sn) { setTypeOrder(sn.exists ? (sn.data() || {}).order : []); return RX_TYPE_ORDER; }).catch(function () { return RX_TYPE_ORDER; }); } catch (e) { return Promise.resolve(RX_TYPE_ORDER); } };
// v6.31 ใบห้องยา: ยอดใช้/ยอดเหลือ เป็นหน่วยย่อยจำนวนเต็ม (ค่าเริ่มต้น) — ยอดใช้ปัดขึ้น ยอดเหลือปัดลง · ปิดได้ (localStorage rxfill_ph_subunit = '0')
// v6.44 ห้องยา: 3 ส่วนในใบเบิก — usage = ตามยอดใช้ · project = ยาโครงการฯ (หมวด 5) ตัดตามยอดจ่ายผู้ป่วย · supply = เวชภัณฑ์มิใช่ยา (หมวด 32 / ชื่อหมวดมีคำว่า เวชภัณฑ์) ตรวจนับแล้วตัดให้ตรงของจริง
const PH_SECTION_LABELS = { usage: 'ตามยอดใช้', project: 'ยาโครงการพิเศษ — ตัดตามยอดจ่ายผู้ป่วย', supply: 'เวชภัณฑ์มิใช่ยา — ตัดให้ตรงของจริง' };
const phIsSupplyType = (type, drugTypes) => { const t = String(type == null ? '' : type); if (t === '32') return true; const nm = String(((drugTypes || DEFAULT_DRUG_TYPES) || {})[t] || ''); return /เวชภัณฑ์/.test(nm); };
const phSectionOf = (type, drugTypes) => String(type) === '5' ? 'project' : phIsSupplyType(type, drugTypes) ? 'supply' : 'usage';
// ยอดตัดเวชภัณฑ์ = คงคลัง INVS รวมทุก lot − ยอดนับจริง (ไม่ต่ำกว่า 0) · ของจริงมากกว่า INVS = over (ตัดไม่ได้ ต้องตรวจสอบ/คีย์รับคืนเอง)
const phSupplyCut = (lotTotal, counted) => {
  if (counted === null || counted === undefined || counted === '' || lotTotal === null || lotTotal === undefined) return null;
  const t = toNonNegativeNumber(lotTotal), c = toNonNegativeNumber(counted);
  return { cut: Math.max(0, Math.round((t - c) * 1000) / 1000), over: Math.max(0, Math.round((c - t) * 1000) / 1000) };
};
const phSubUnitPref = () => { try { return localStorage.getItem('rxfill_ph_subunit') !== '0'; } catch (e) { return true; } };
const setPhSubUnitPref = (on) => { try { localStorage.setItem('rxfill_ph_subunit', on ? '1' : '0'); } catch (e) {} };
const buildInternalReqFormHtml = (opts) => {
  const req = opts.req || {};
  const isPharmacy = req.kind === 'pharmacy';
  const types = opts.drugTypes || DEFAULT_DRUG_TYPES;
  const locOf = opts.locOf || function () { return ''; };
  const oldCodeOf = opts.oldCodeOf || function () { return ''; };
  const esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const money = function (v) { return toNonNegativeNumber(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const qty = function (q, pack) { const s = formatQty(q, pack); return s === '0' ? '0' : s; };
  const parts = thaiDateParts(opts.formDate);
  const items = (req.items || []).filter(function (it) { return toNonNegativeNumber(it.requestQty != null ? it.requestQty : it.dispenseQty) > 0 || toNonNegativeNumber(it.dispenseQty) > 0 || (isPharmacy && opts.includeUsed && (toNonNegativeNumber(it.usage) > 0 || it.source === 'manual')); });
  // จัดกลุ่มตามหมวด แล้วเรียงตามตำแหน่งยา (ไม่มีตำแหน่งไว้ท้าย) เพื่อให้ผู้จัดยาเดินหยิบตามลำดับ
  const groups = {};
  items.forEach(function (it) { const k = safeText(it.type, '1') || '1'; (groups[k] = groups[k] || []).push(it); });
  const byLoc = function (a, b) { return compareByLocation(locOf(a.drugId), a.name, locOf(b.drugId), b.name); };
  const typeKeys = Object.keys(groups).sort(compareTypeKeys);
  // v6.5 ห้องยา: คอลัมน์แบบใบเบิก รพ.สต. — ยอดใช้ · คงเหลือ(น้ำเงิน) · Target Stock(เทา) · จำนวนจ่าย(หนา)
  // opts.blankQty = เว้นช่องจำนวนจ่าย/มูลค่า/คงเหลือหลังเบิก ไว้เขียนเอง
  const blank = !!opts.blankQty;
  const colCount = isPharmacy ? 13 : 10;
  // v6.13 ห้องยา: Lot ที่ต้องหยิบ (FEFO) + ยอดเหลือใน lot หลังหยิบ ใต้ชื่อยา
  // v6.15 ช่องคงเหลือ: "10(3)" = คลังใหญ่รวมทุก lot ที่เหลือหลังหยิบ (หน่วยใหญ่) แล้วตามด้วย lot ที่ต้องหยิบ "43831 [7], 48NVSFSD [3(150)]"
  // v6.20 แยกเป็น 2 ช่อง: คงเหลือคลัง (หน่วยใหญ่) · Lot ที่จ่าย [จำนวน] (ตัวอักษรแคบ ไม่ตัดกลาง lot)
  // v6.25 opts.noLots = พิมพ์ยอดเบิกแต่เว้นคงเหลือคลัง/Lot ให้เขียนเอง (ข้อมูล INVS อาจไม่ตรง)
  const noLots = !!opts.noLots;
  const stockAfterHtml = function (it, pack) {
    if (!isPharmacy || blank || noLots || it.lotStockAfter == null || it.lotStockAfter === '' || !Array.isArray(it.lotPlan) || !it.lotPlan.length) return '';
    return esc(formatQty(Math.round(toSafeNumber(it.lotStockAfter)), pack));
  };
  const lotPickHtml = function (it, pack) {
    if (!isPharmacy || blank || noLots || !Array.isArray(it.lotPlan) || !it.lotPlan.length) return '';
    return it.lotPlan.map(function (l) { return '<span class="lp">' + esc(l.lot_no || '-') + ' [' + esc(formatQty(Math.round(toSafeNumber(l.qty) * 1000) / 1000, pack)) + ']</span>'; }).join(' ');
  };
  // v6.6.5 หน่วยงาน: มูลค่า = จำนวนเบิก × ราคา (ช่องจำนวนจ่ายเว้นว่างให้ห้องยาเขียน) · ห้องยา: คิดจากจำนวนจ่ายเหมือนเดิม
  const valueOf = function (it) {
    const req0 = toNonNegativeNumber(it.requestQty != null ? it.requestQty : it.dispenseQty);
    const disp = toNonNegativeNumber(it.dispenseQty != null ? it.dispenseQty : req0);
    return ((isPharmacy ? disp : req0) / safePackSize(it.packSize)) * toNonNegativeNumber(it.price);
  };
  let n = 0, total = 0;
  const body = typeKeys.map(function (k) {
    const list = groups[k].slice().sort(byLoc);
    const dots = locationDotFlags(list, function (it) { return locOf(it.drugId); });
    const trOpen = function (i) { const c = (dots[i].top ? 'ldt ' : '') + (dots[i].bottom ? 'ldb' : ''); return c ? '<tr class="' + c.trim() + '">' : '<tr>'; };
    const subtotal = list.reduce(function (s, it) { return s + valueOf(it); }, 0);
    total += subtotal;
    const rows = list.map(function (it, li) {
      n++;
      const pack = safePackSize(it.packSize);
      const req0 = toNonNegativeNumber(it.requestQty != null ? it.requestQty : it.dispenseQty);
      const disp = toNonNegativeNumber(it.dispenseQty != null ? it.dispenseQty : req0);
      if (isPharmacy) {
        // v6.20 ยอดใช้ปัดขึ้นเป็นจำนวนเต็ม · ยอดเหลือปัดเป็นจำนวนเต็ม (กันทศนิยมยาวดันคอลัมน์)
        const subU = opts.subUnit != null ? !!opts.subUnit : phSubUnitPref();
        // v6.32 ตัวเลือก = หน่วยเต็ม (จำนวนแพ็ก) จำนวนเต็ม: ยอดใช้ปัดขึ้น ยอดเหลือปัดลง · ปิด = แบบเดิม 3(25)
        const onHand = subU ? Math.max(0, Math.floor(toNonNegativeNumber(it.onHand) / pack + 1e-9)) : Math.max(0, Math.round(toNonNegativeNumber(it.onHand)));
        const usage = subU ? Math.ceil(toNonNegativeNumber(it.usage) / pack - 1e-9) : Math.ceil(toNonNegativeNumber(it.usage) - 1e-9);
        const qU = function (v) { return subU ? String(v) : qty(v, pack); };
        // รายการเพิ่มเอง (เช่น เวชภัณฑ์มิใช่ยา) ไม่มียอดจาก HOSxP — ช่องที่เป็น 0 เว้นว่างไว้เขียนเอง
        const man = it.source === 'manual' || it.ph_section === 'supply';
        const z = function (v, s) { return man && !(toNonNegativeNumber(v) > 0) ? '' : s; };
        // v6.25 ไม่เบิก (จำนวนจ่าย 0) = แสดง "-" แทน 0 ในช่อง Target / จำนวนจ่าย / มูลค่า
        const none = !(disp > 0);
        const dash = function (v, s) { return none && !(toNonNegativeNumber(v) > 0) ? (man ? '' : '-') : z(v, s); };
        // v6.44 เวชภัณฑ์ (ตรวจนับ): ช่องยอดเหลือ = ยอดนับจริง · Target = คงคลัง INVS ก่อนตัด
        const sup = it.ph_section === 'supply';
        const tgt = sup ? (it.lotTotalBefore != null ? qty(toNonNegativeNumber(it.lotTotalBefore), pack) : '') : it.targetQty != null ? dash(it.targetQty, qty(toNonNegativeNumber(it.targetQty), pack)) : '-';
        const onHandCell = sup ? (it.countedQty != null && it.countedQty !== '' ? qU(subU ? Math.max(0, Math.floor(toNonNegativeNumber(it.countedQty) / pack + 1e-9)) : Math.round(toNonNegativeNumber(it.countedQty))) : '') : z(onHand, qU(onHand));
        return trOpen(li) +
          '<td class="c">' + n + '</td>' +
          '<td class="name">' + esc(it.name) + (it.admin_added ? ' <span style="font-size:7pt;border:0.5pt solid #555;padding:0 2px">แอดมินเพิ่ม</span>' : '') + '</td>' +
          '<td class="c muted">' + esc(it.unit) + '</td>' +
          '<td class="c">' + pack + '</td>' +
          '<td class="c">' + z(usage, qU(usage)) + '</td>' +
          '<td class="c">' + onHandCell + '</td>' +
          '<td class="c tgt">' + tgt + '</td>' +
          '<td class="c b blue">' + (blank ? '' : dash(disp, qty(disp, pack))) + '</td>' +
          '<td class="r">' + money(it.price) + '</td>' +
          '<td class="r b">' + (blank ? '' : dash(disp, money(valueOf(it)))) + '</td>' +
          '<td class="c b">' + stockAfterHtml(it, pack) + '</td>' + // คงเหลือคลัง: คลังใหญ่รวมทุก lot หลังหยิบ · ไม่มีข้อมูล lot = เว้นให้เขียน
          '<td class="lotcell">' + lotPickHtml(it, pack) + '</td>' +
          '<td class="c code">' + esc(drugCodeLabel(it.drugId, oldCodeOf(it.drugId))) + '</td>' +
          '</tr>';
      }
      return trOpen(li) +
        '<td class="c">' + n + '</td>' +
        '<td class="name">' + esc(it.name) + (it.admin_added ? ' <span style="font-size:7pt;border:0.5pt solid #555;padding:0 2px">แอดมินเพิ่ม</span>' : '') + '</td>' +
        '<td class="c muted">' + esc(it.unit) + '</td>' +
        '<td class="c">' + pack + '</td>' +
        '<td class="c b">' + (receivedQtyOf(it) > 0 ? esc(qtyWithReceivedText(it, req0, pack)) : qty(req0, pack)) + '</td>' + // v6.16 "3+2(รับแล้ว)"
        '<td class="c"></td>' + // v6.6.5 จำนวนจ่าย: เว้นว่างให้ห้องยาเขียน
        '<td class="r">' + esc(formatUnitPrice(it.price)) + '</td>' +
        '<td class="r b">' + money(valueOf(it)) + '</td>' +
        '<td class="c">' + (isPharmacy ? qty(Math.max(0, toNonNegativeNumber(it.onHand)), pack) : '') + '</td>' +
        '<td class="c code">' + esc(drugCodeLabel(it.drugId, oldCodeOf(it.drugId))) + '</td>' +
        '</tr>';
    }).join('');
    const secOf = isPharmacy ? (list.find(function (it) { return it.ph_section; }) || {}).ph_section : '';
    const secTxt = secOf === 'project' ? ' — ตัดตามยอดจ่ายผู้ป่วย' : secOf === 'supply' ? ' — ตรวจนับ ตัดให้ตรงของจริง' : '';
    return '<tr class="grp"><td colspan="' + colCount + '"><span>' + esc(types[k] || ('หมวด ' + k)) + esc(secTxt) + '</span><span class="sub">' + (blank ? '' : money(subtotal) + ' บาท') + '</span></td></tr>' + rows;
  }).join('') +
    // v6.5.2 ห้องยา: เผื่อแถวว่าง 5 แถว ไว้เขียนรายการเพิ่มในกระดาษ
    (isPharmacy ? new Array(5).fill('<tr class="blankrow">' + new Array(colCount).fill('').map(function (_, i) { return i === 6 ? '<td class="tgt"></td>' : '<td></td>'; }).join('') + '</tr>').join('') : '');
  const now = new Date();
  const printedAt = now.getDate() + '/' + (now.getMonth() + 1) + '/' + (now.getFullYear() + 543) + ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds());
  const sign = function (label, name, pos) {
    return '<div class="sig"><div class="nw">ลงชื่อ ................................ ' + label + '</div><div>(' + (name ? esc(name) : '................................') + ')</div>' +
      (pos ? '<div>ตำแหน่ง ' + esc(pos) + '</div>' : '<div>ตำแหน่ง ................................</div>') + '<div>วันที่ ........./........./.........</div></div>';
  };
  const signers = opts.signers || internalSignersFor(req);
  // v6.6.5 ชื่อไฟล์ PDF = ชื่อหน่วยงาน + เดือนปีที่เบิก (title ของเอกสาร)
  const fileTitle = (safeText(opts.deptName || req.dept_name) + ' ' + parts.month + ' ' + parts.year).replace(/[\\/:*?"<>|]+/g, '-').trim();
  return '<!doctype html><html lang="th"><head><meta charset="utf-8"><title>' + esc(fileTitle) + '</title>' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&family=Roboto+Condensed:wght@400;700&display=block" rel="stylesheet">' +
    '<style>' +
    '@page{size:A4 portrait;margin:14mm 10mm 14mm 10mm;' +
    // v6.5.2 เลขหน้ามุมขวาบน + เวลาพิมพ์ท้ายกระดาษทุกหน้า (ไม่ล้นไปหน้าใหม่)
    '@top-right{content:"หน้า " counter(page) "/" counter(pages);font-family:Sarabun,Tahoma,sans-serif;font-size:9px;color:#555}' +
    '@bottom-right{content:"พิมพ์เมื่อ: ' + printedAt + '";font-family:Sarabun,Tahoma,sans-serif;font-size:9px;color:#666}}' +
    "*{box-sizing:border-box}body{font-family:'Sarabun','Tahoma',sans-serif;font-size:12.5px;line-height:1.45;color:#111;margin:0}" +
    'h1{text-align:center;font-size:19px;font-weight:700;margin:0 0 6px}' +
    '.meta{text-align:right}.meta b{display:inline-block;min-width:3.5em;text-align:center;border-bottom:1px dotted #555;font-weight:700}' +
    '.to{margin-top:6px}.intro{text-indent:2.5em;margin:2px 0 8px}.intro b{font-weight:700}' +
    'table{width:100%;border-collapse:collapse}' +
    '.items{font-size:10.5px}.items th,.items td{border:1px solid #444;padding:3px 4px;vertical-align:middle}' +
    '.items th{background:#eee;font-weight:700;text-align:center;line-height:1.25}' +
    '.items tr{page-break-inside:avoid}.items thead{display:table-header-group}' +
    '.c{text-align:center}.r{text-align:right;white-space:nowrap}.b{font-weight:700}.name{font-weight:600}.muted{color:#333}.lotpick{font-weight:400;font-size:8.5px;color:#1e3a8a;line-height:1.25;margin-top:1px;font-family:Consolas,monospace}' +
    ".code{font-family:Consolas,'Courier New',monospace;font-size:9.5px;color:#555}.xs{font-size:8.5px;color:#666;line-height:1.1}" +
    '.grp td{background:#f2f2f2;font-weight:700}.grp .sub{float:right}' +
    '.blue{color:#1d4ed8;font-weight:600}.items td.tgt,.items th.tgt{background:#f1f1f1;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.note td{font-size:10.5px}.note b{font-weight:700}' +
    '.totals{margin-top:10px;font-size:12px}.totals td{border:1px solid #444;padding:5px 8px}.totals th{border:1px solid #444;background:#eee;font-weight:700;text-align:center;width:50%;padding:5px 8px}' +
    '.totals .big{font-size:18px;font-weight:700;text-align:right}.totals .rt{text-align:right;font-weight:700}' +
    '.sigs{display:grid;grid-template-columns:1fr 1fr;gap:16px 28px;margin-top:22px;text-align:center;page-break-inside:avoid;font-size:12.5px}.nw{white-space:nowrap}' +
    '.blankrow td{height:22px}' +
    // v6.22 ลายน้ำแนวทแยง "พิมพ์เมื่อ" ทุกหน้า (ใบหน่วยงาน) — ใบที่พิมพ์แล้วล็อกยอด
    '.wm{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-35deg);font-size:44px;font-weight:700;line-height:1.25;color:rgba(0,0,0,0.075);text-align:center;white-space:nowrap;z-index:9;pointer-events:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}.wm small{display:block;font-size:20px}' +
    // v6.31 ลายน้ำแสดงเฉพาะบนจอ ไม่พิมพ์ลงกระดาษ (มี "พิมพ์เมื่อ" มุมล่างแล้ว)
    '@media print{.wm{display:none!important}}' +
    // v6.20 ใบห้องยา: ความกว้างคอลัมน์ตายตัว (ไม่ให้ตัวเลขยาวดันคอลัมน์) · Lot ใช้ตัวอักษรแคบ
    '.items .grp td{background:#e6e6e6;font-size:12.5px;padding-top:3px;padding-bottom:3px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.items.ph{table-layout:fixed;font-size:10px}.items.ph th,.items.ph td{padding:2px 3px;overflow-wrap:anywhere}.items.ph th{font-size:9.5px}' +
    ".items.ph td.lotcell{font-family:'Roboto Condensed','Arial Narrow',Sarabun,sans-serif;font-size:9px;line-height:1.2;color:#000}.lp{white-space:nowrap}" +
    '.items.ph td.muted{font-size:9px;white-space:nowrap;overflow:hidden;text-overflow:clip;overflow-wrap:normal}.items.ph tr>td:first-child,.items.ph tr>th:first-child{white-space:nowrap;overflow-wrap:normal}.items.ph td.code{font-size:8.5px;overflow-wrap:normal;word-break:break-all}' +
    // v6.6.5 กลุ่มตำแหน่งเดียวกัน: จุดไข่ปลาเล็ก 0.1pt
    '.items tr.ldt td{border-top:0.1pt dotted #444}.items tr.ldb td{border-bottom:0.1pt dotted #444}' +
    '</style></head><body>' +
    (!isPharmacy ? '<div class="wm">พิมพ์เมื่อ ' + esc(printedAt) + '<small>' + esc(safeText(opts.deptName || req.dept_name)) + ' · ' + esc(opts.formNo || '') + '</small></div>' : '') +
    '<h1>ใบเบิกวัสดุ/เวชภัณฑ์</h1>' +
    '<div class="meta"><div>เลขที่ <b>' + esc(opts.formNo) + '</b></div><div>วันที่ <b>' + esc(parts.day) + '</b> เดือน <b>' + esc(parts.month) + '</b> ปี <b>' + esc(parts.year) + '</b></div></div>' +
    '<div class="to">เรียน ผู้อำนวยการโรงพยาบาลสวี</div>' +
    '<div class="intro">ด้วย<b>' + esc(deptSentencePrefix(opts.deptName || req.dept_name)) + '</b> มีความประสงค์จะขอเบิกวัสดุ/เวชภัณฑ์ เพื่อใช้ในราชการดังรายการต่อไปนี้</div>' +
    '<table class="items' + (isPharmacy ? ' ph' : '') + '"><thead><tr>' +
    (isPharmacy
      // v6.20 สัดส่วนตามความยาวข้อมูล: ชื่อยา = ส่วนที่เหลือ (~24%) · Lot ที่จ่าย กว้างสุดในกลุ่มตัวเลข
      ? '<th style="width:4.5%">ที่</th><th>ชื่อยา/เวชภัณฑ์</th><th style="width:5.5%">หน่วย</th><th style="width:4.5%">บรรจุ</th>' +
        '<th style="width:5%">ยอดใช้</th><th style="width:5%">ยอด<br>เหลือ</th><th class="tgt" style="width:5.5%">Target<br>Stock</th><th style="width:6%">จำนวน<br>จ่าย</th>' +
        '<th style="width:6.5%">ราคา/<br>หน่วย</th><th style="width:7.5%">มูลค่า<br>(บาท)</th><th style="width:6%">คงเหลือ<br>คลัง</th><th style="width:14.5%">Lot ที่จ่าย [จำนวน]</th><th style="width:5.5%">รหัส</th>'
      : '<th style="width:4%">ที่</th><th>รายการ</th><th style="width:7%">หน่วย</th><th style="width:6%">บรรจุ</th>' +
        '<th style="width:8%">จำนวน<br>เบิก</th><th style="width:8%">จำนวน<br>จ่าย</th><th style="width:8%">ราคา/<br>หน่วย</th><th style="width:9%">มูลค่า<br>(บาท)</th>' +
        '<th style="width:8%">คง<br>เหลือ</th><th style="width:7%">รหัส</th>') +
    '</tr></thead><tbody>' + body +
    '<tr class="note"><td colspan="' + colCount + '"><b>หมายเหตุ:</b> ข้อมูลยา จำนวนเต็มคือจำนวนหน่วยเบิกหลัก และเลขในวงเล็บคือจำนวนที่แตกออกจากหน่วยเบิกหลักตามขนาดบรรจุ' + (req.note ? ' · ' + esc(req.note) : '') + '</td></tr>' +
    // v6.21 ใบเบิกด่วน/จ่ายล่วงหน้าที่รวมเข้าใบนี้
    (!isPharmacy && receivedRefsText(opts.receivedRefs) ? '<tr class="note"><td colspan="' + colCount + '"><b>รวมรายการรับแล้ว:</b> ' + esc(receivedRefsText(opts.receivedRefs)) + '</td></tr>' : '') +
    '</tbody></table>' +
    '<table class="totals"><tr><th>รวมจำนวนรายการทั้งหมด:</th><td class="rt">' + n + ' รายการ</td></tr><tr><th>รวมเป็นเงินทั้งสิ้น:</th><td class="big">' + (blank ? '' : money(total) + ' บาท') + '</td></tr></table>' +
    '<div class="sigs">' + signers.map(function (x, i) { return sign(INTERNAL_SIGN_ROLES[i], x.name, x.position); }).join('') + '</div>' +
    '</body></html>';
};

// ─── v6.7 ใบส่งคืนยา/เวชภัณฑ์ (แบบฟอร์มทางการ หน้าตาเดียวกับใบเบิก) ───
// doc: stock_returns { id, hospital_name, created_by, created_by_position, created_at, return_date, note, items:[{drugId,name,unit,packSize,price,lotNo,expiryDate,returnQty,reason,manual}] }
const RETURN_REASONS = { expired: 'หมดอายุ', near_expiry: 'ใกล้หมดอายุ', damaged: 'ชำรุด/เสื่อมสภาพ', overstock: 'เกินความต้องการ', other: 'อื่น ๆ' };
// ─── v6.34 รับคืนยา (เฟส 2): สถานะ · ผลตรวจรับรายบรรทัด · ยอดที่ตัดออกจากคลัง รพ.สต. (stock_out) ต่อบรรทัด ───
const RETURN_STATUS = { Submitted: 'ส่งคืนแล้ว รอรับ', Received: 'รับครบ', Partial: 'รับไม่ครบ', Rejected: 'ไม่รับ', Cancelled: 'ยกเลิก', Completed: 'รับแล้ว (ระบบเดิม)' };
const RETURN_FINAL = ['Received', 'Partial', 'Rejected'];
const RETURN_CONDITIONS = { good: 'สภาพดี', expired: 'หมดอายุ', near_expiry: 'ใกล้หมดอายุ', damaged: 'ชำรุด/แตก', label: 'ฉลากไม่ชัด', other: 'อื่น ๆ' };
const RETURN_DISPOSITIONS = { stock: 'เข้าคลัง', quarantine: 'กักไว้', destroy: 'ทำลาย', transfer: 'โอนต่อ' };
const RETURN_SHORTFALL = { restore: 'ของยังอยู่ที่ รพ.สต. → คืนยอดให้', lost: 'สูญหาย/เสียหายระหว่างส่ง → ไม่คืนยอด' };
// บรรทัดที่ผูกกับ lot ในระบบ (ตัด/คืนสต๊อก รพ.สต.) = รายการปกติ หรือรายการเพิ่มเองที่แอดมินจับคู่ lot แล้ว
const returnLineLinked = (it) => !!it && !!it.lotDocId && (!it.manual || it.manual_mode === 'match');
const returnShortfallOf = (it) => Math.max(0, toNonNegativeNumber(it.returnQty) - toNonNegativeNumber(it.received_qty));
// ยอดที่ควรถูกตัดออกจาก lot ของ รพ.สต. ตามสถานะใบ
const returnLineTarget = (it, status) => {
  if (!returnLineLinked(it)) return 0;
  const q = toNonNegativeNumber(it.returnQty);
  if (status === 'Submitted') return q;
  if (RETURN_FINAL.includes(status)) return q - (it.shortfall_action === 'lost' ? 0 : returnShortfallOf(it));
  return 0; // Cancelled
};
// สถานะจากผลตรวจรับ: รับครบทุกบรรทัด = Received · ไม่รับเลย = Rejected · อื่น ๆ = Partial
const returnStatusFromLines = (items) => {
  const act = (items || []).filter(it => toNonNegativeNumber(it.returnQty) > 0);
  const rec = act.reduce((s, it) => s + toNonNegativeNumber(it.received_qty), 0);
  if (act.length && act.every(it => returnShortfallOf(it) <= 1e-9)) return 'Received';
  return rec <= 1e-9 ? 'Rejected' : 'Partial';
};
const returnLineValue = (it, qty) => (toNonNegativeNumber(qty) / safePackSize(it.packSize)) * toNonNegativeNumber(it.price);
// ตรวจผลตรวจรับก่อนบันทึก → [ข้อความผิดพลาด]
const returnReceiveErrors = (items) => {
  const errs = [];
  (items || []).forEach(it => {
    const q = toNonNegativeNumber(it.returnQty); if (q <= 0) return;
    const r = toNonNegativeNumber(it.received_qty);
    if (r > q + 1e-9) errs.push(it.name + ' Lot ' + (it.lotNo || '-') + ': รับจริงเกินจำนวนส่ง');
    if (r < q - 1e-9 && returnLineLinked(it) && !it.shortfall_action) errs.push(it.name + ': รับไม่ครบ — เลือกการจัดการส่วนที่ขาด');
    if (r < q - 1e-9 && it.shortfall_action === 'lost' && !safeText(it.shortfall_reason)) errs.push(it.name + ': สูญหาย/เสียหาย — ต้องระบุเหตุผล');
    if (it.manual && it.manual_mode !== 'match' && it.manual_mode !== 'none') errs.push(it.name + ' (เพิ่มเอง): เลือกจับคู่ Lot หรือ "ไม่กระทบสต็อก"');
    if (it.manual && it.manual_mode === 'match' && !it.lotDocId) errs.push(it.name + ' (เพิ่มเอง): ยังไม่ได้เลือก Lot');
  });
  return errs;
};
const daysToExpiry = (raw) => {
  const v = String(raw == null ? '' : raw).replace(/-/g, '');
  if (!/^\d{8}$/.test(v)) return null;
  const d = new Date(Number(v.slice(0, 4)), Number(v.slice(4, 6)) - 1, Number(v.slice(6, 8)));
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((d - t) / 86400000);
};
// v6.34 ส่วนผลตรวจรับท้ายใบคืนยา (เฉพาะใบที่ตรวจรับแล้ว) — ใบเดิมที่ยังไม่ตรวจรับพิมพ์เหมือนเดิม
const returnReceiptHtml = (doc, esc, money, expTh) => {
  if (!RETURN_FINAL.includes(doc.status) && doc.status !== 'Cancelled') return '';
  if (doc.status === 'Cancelled') return '<div class="to" style="margin-top:8px;color:#a33"><b>สถานะ: ยกเลิก</b>' + (doc.cancel_reason ? ' — ' + esc(doc.cancel_reason) : '') + '</div>';
  const items = (doc.items || []).filter(function (it) { return toNonNegativeNumber(it.returnQty) > 0; });
  let rec = 0;
  const rows = items.map(function (it, i) {
    const pack = safePackSize(it.packSize); const r = toNonNegativeNumber(it.received_qty); rec += returnLineValue(it, r);
    const sf = returnShortfallOf(it);
    return '<tr><td class="c">' + (i + 1) + '</td><td class="name">' + esc(it.name) + '</td><td class="c">' + esc(it.lotNo || '-') + '</td>' +
      '<td class="c">' + formatQty(toNonNegativeNumber(it.returnQty), pack) + '</td><td class="c b">' + formatQty(r, pack) + '</td>' +
      '<td class="c">' + esc(RETURN_CONDITIONS[it.condition] || '') + '</td><td class="c">' + esc(r > 0 ? (RETURN_DISPOSITIONS[it.disposition] || '') : '') + '</td>' +
      '<td>' + esc([sf > 0 ? (it.shortfall_action === 'lost' ? 'ขาด ' + formatQty(sf, pack) + ' สูญหาย/เสียหาย' + (it.shortfall_reason ? ' (' + it.shortfall_reason + ')' : '') : (returnLineLinked(it) ? 'ขาด ' + formatQty(sf, pack) + ' คืนยอดให้ รพ.สต.' : 'ขาด ' + formatQty(sf, pack))) : '', it.receive_note || ''].filter(Boolean).join(' · ')) + '</td></tr>';
  }).join('');
  return '<div class="to" style="margin-top:10px"><b>ผลการตรวจรับ: ' + esc(RETURN_STATUS[doc.status] || doc.status) + '</b>' + (doc.invs_doc_no ? ' · เลขที่ INVS ' + esc(doc.invs_doc_no) : '') + '</div>' +
    '<table class="items"><thead><tr><th style="width:4%">ที่</th><th>ชื่อยา/เวชภัณฑ์</th><th style="width:10%">Lot</th><th style="width:8%">ส่ง</th><th style="width:8%">รับจริง</th><th style="width:9%">สภาพ</th><th style="width:8%">ผลจัดการ</th><th style="width:26%">หมายเหตุ</th></tr></thead><tbody>' + rows +
    '<tr><td colspan="8" class="r">มูลค่ารับจริง <b>' + money(rec) + '</b> บาท' + (doc.receive_note ? ' · ' + esc(doc.receive_note) : '') + '</td></tr>' +
    (doc.hospital_explanation ? '<tr><td colspan="8"><b>คำชี้แจง รพ.สต.:</b> ' + esc(doc.hospital_explanation) + '</td></tr>' : '') + '</tbody></table>';
};
const buildReturnFormHtml = (doc) => {
  const esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const money = function (v) { return toNonNegativeNumber(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const d0 = doc.created_at && typeof doc.created_at.toDate === 'function' ? doc.created_at.toDate() : (doc.created_at && doc.created_at.seconds ? new Date(doc.created_at.seconds * 1000) : new Date());
  const ymd = safeText(doc.return_date) || toYmd(d0);
  const parts = thaiDateParts(ymd);
  const expTh = function (raw) { const v = String(raw || '').replace(/-/g, ''); if (!/^\d{8}$/.test(v)) return '-'; return Number(v.slice(6, 8)) + '/' + Number(v.slice(4, 6)) + '/' + (Number(v.slice(0, 4)) + 543); };
  const items = (doc.items || []).filter(function (it) { return toNonNegativeNumber(it.returnQty) > 0; });
  let total = 0;
  const rows = items.map(function (it, i) {
    const pack = safePackSize(it.packSize);
    const value = (toNonNegativeNumber(it.returnQty) / pack) * toNonNegativeNumber(it.price);
    total += value;
    return '<tr><td class="c">' + (i + 1) + '</td><td class="name">' + esc(it.name) + (it.manual ? '<div class="xs">* เพิ่มเอง (ไม่ตัดสต๊อกระบบ)</div>' : '') + '</td>' +
      '<td class="c">' + esc(it.unit) + '</td><td class="c">' + pack + '</td>' +
      '<td class="c">' + esc(it.lotNo || '-') + '</td><td class="c">' + expTh(it.expiryDate) + '</td>' +
      '<td class="c b">' + formatQty(toNonNegativeNumber(it.returnQty), pack) + '</td>' +
      '<td class="r">' + esc(formatUnitPrice(it.price)) + '</td><td class="r b">' + money(value) + '</td>' +
      '<td class="c">' + esc(RETURN_REASONS[it.reason] || it.reason || '') + '</td><td class="c code">' + esc(drugCodeLabel(it.drugId, it.oldCode)) + '</td></tr>';
  }).join('') + new Array(3).fill('<tr class="blankrow">' + new Array(11).fill('<td></td>').join('') + '</tr>').join('');
  const now = new Date();
  const printedAt = now.getDate() + '/' + (now.getMonth() + 1) + '/' + (now.getFullYear() + 543) + ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());
  const sign = function (label, name, pos) {
    return '<div class="sig"><div class="nw">ลงชื่อ ................................ ' + label + '</div><div>(' + (name ? esc(name) : '................................') + ')</div>' +
      '<div>ตำแหน่ง ' + (pos ? esc(pos) : '................................') + '</div><div>วันที่ ........./........./.........</div></div>';
  };
  const title = (safeText(doc.hospital_name) + ' ใบคืนยา ' + parts.month + ' ' + parts.year).replace(/[\\/:*?"<>|]+/g, '-');
  return '<!doctype html><html lang="th"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=block" rel="stylesheet">' +
    '<style>@page{size:A4 portrait;margin:14mm 10mm;' +
    '@top-right{content:"หน้า " counter(page) "/" counter(pages);font-family:Sarabun,Tahoma,sans-serif;font-size:9px;color:#555}' +
    '@bottom-right{content:"พิมพ์เมื่อ: ' + printedAt + '";font-family:Sarabun,Tahoma,sans-serif;font-size:9px;color:#666}}' +
    "*{box-sizing:border-box}body{font-family:'Sarabun','Tahoma',sans-serif;font-size:12.5px;line-height:1.45;color:#111;margin:0}" +
    'h1{text-align:center;font-size:19px;font-weight:700;margin:0 0 6px}.meta{text-align:right}.meta b{display:inline-block;min-width:3.5em;text-align:center;border-bottom:1px dotted #555;font-weight:700}' +
    '.to{margin-top:6px}.intro{text-indent:2.5em;margin:2px 0 8px}.intro b{font-weight:700}table{width:100%;border-collapse:collapse}' +
    '.items{font-size:10.5px}.items th,.items td{border:1px solid #444;padding:3px 4px;vertical-align:middle}.items th{background:#eee;font-weight:700;text-align:center;line-height:1.25}' +
    '.items tr{page-break-inside:avoid}.items thead{display:table-header-group}.c{text-align:center}.r{text-align:right;white-space:nowrap}.b{font-weight:700}.name{font-weight:600}' +
    ".code{font-family:Consolas,'Courier New',monospace;font-size:9.5px;color:#555}.xs{font-size:8.5px;color:#a33;font-weight:400}.blankrow td{height:22px}" +
    '.totals{margin-top:10px;font-size:12px}.totals td{border:1px solid #444;padding:5px 8px}.totals th{border:1px solid #444;background:#eee;font-weight:700;text-align:center;width:50%;padding:5px 8px}' +
    '.totals .big{font-size:18px;font-weight:700;text-align:right}.totals .rt{text-align:right;font-weight:700}' +
    '.sigs{display:grid;grid-template-columns:1fr 1fr;gap:16px 28px;margin-top:22px;text-align:center;page-break-inside:avoid}.nw{white-space:nowrap}' +
    '</style></head><body>' +
    '<h1>ใบส่งคืนยา/เวชภัณฑ์</h1>' +
    '<div class="meta"><div>หน่วยบริการ <b>' + esc(doc.hospital_name) + '</b></div><div>เลขที่ <b>' + esc(doc.doc_no || doc.id) + '</b></div><div>วันที่ <b>' + esc(parts.day) + '</b> เดือน <b>' + esc(parts.month) + '</b> ปี <b>' + esc(parts.year) + '</b></div></div>' +
    '<div class="to"><b>เรื่อง</b> ขอส่งคืนยา/เวชภัณฑ์</div>' +
    '<div class="to"><b>เรียน</b> หัวหน้ากลุ่มงานเภสัชกรรมและคุ้มครองผู้บริโภค โรงพยาบาลสวี</div>' +
    '<div class="intro">ด้วย<b>' + esc(doc.hospital_name) + '</b> ขอส่งคืนยา/เวชภัณฑ์ให้คลังยา โรงพยาบาลสวี จำนวน <b>' + items.length + '</b> รายการ มูลค่ารวม <b>' + money(total) + '</b> บาท ดังรายการต่อไปนี้</div>' +
    '<table class="items"><thead><tr><th style="width:4%">ที่</th><th>ชื่อยา/เวชภัณฑ์</th><th style="width:7%">หน่วย</th><th style="width:5%">บรรจุ</th>' +
    '<th style="width:10%">Lot</th><th style="width:9%">วันหมดอายุ</th><th style="width:8%">จำนวน<br>คืน</th><th style="width:7%">ราคา/<br>หน่วย</th>' +
    '<th style="width:9%">มูลค่า<br>(บาท)</th><th style="width:10%">เหตุผล</th><th style="width:6%">รหัส</th></tr></thead><tbody>' + rows +
    (doc.note ? '<tr><td colspan="11"><b>หมายเหตุ:</b> ' + esc(doc.note) + '</td></tr>' : '') + '</tbody></table>' +
    '<table class="totals"><tr><th>รวมจำนวนรายการทั้งหมด:</th><td class="rt">' + items.length + ' รายการ</td></tr><tr><th>รวมมูลค่าส่งคืนทั้งสิ้น:</th><td class="big">' + money(total) + ' บาท</td></tr><tr><th>(ตัวอักษร)</th><td class="rt">' + bahtText(total) + '</td></tr></table>' +
    returnReceiptHtml(doc, esc, money, expTh) +
    '<div class="to" style="margin-top:8px">จึงเรียนมาเพื่อโปรดพิจารณา</div>' +
    '<div class="sigs">' + sign('ผู้ส่งคืน', doc.created_by, doc.created_by_position) + sign('ผู้ตรวจสอบ', '', '') + sign('ผู้รับคืน', '', '') + sign('หัวหน้าคลังยา', '', '') + '</div>' +
    '</body></html>';
};

// ─── v6.10 จำนวนเงินเป็นตัวอักษร (บาทถ้วน/สตางค์) สำหรับแบบฟอร์มทางการ ───
const bahtText = (amount) => {
  const nums = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const units = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
  const readInt = function (s) {
    s = String(s).replace(/^0+/, ''); if (!s) return '';
    if (s.length > 6) { const low = readInt(s.slice(-6)); return readInt(s.slice(0, s.length - 6)) + 'ล้าน' + (low === 'หนึ่ง' ? 'เอ็ด' : low); }
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const d = Number(s[i]), pos = s.length - i - 1;
      if (!d) continue;
      if (pos === 0 && d === 1 && s.length > 1) out += 'เอ็ด';
      else if (pos === 1 && d === 2) out += 'ยี่';
      else if (pos === 1 && d === 1) out += '';
      else out += nums[d];
      out += units[pos];
    }
    return out;
  };
  const v = Math.round(toNonNegativeNumber(amount) * 100);
  const baht = Math.floor(v / 100), satang = v % 100;
  if (!baht && !satang) return 'ศูนย์บาทถ้วน';
  return (baht ? readInt(String(baht)) + 'บาท' : '') + (satang ? readInt(String(satang)) + 'สตางค์' : 'ถ้วน');
};

// ─── v6.10 ใบตรวจนับยา/เวชภัณฑ์คงคลัง รพ.สต. (theme เดียวกับใบเบิก) ───
// opts: { hospitalName, rows:[{drugId,name,unit,packSize,price,type,location,oldCode,systemQty,lotCount,earliestLot,earliestExp,counted?}], drugTypes, countDate?, docNo?, filled? }
const buildStockCountFormHtml = (opts) => {
  const esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const money = function (v) { return toNonNegativeNumber(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const types = opts.drugTypes || DEFAULT_DRUG_TYPES;
  const filled = !!opts.filled;
  const parts = thaiDateParts(opts.countDate || toYmd(new Date()));
  const expTh = function (raw) { const v = String(raw || '').replace(/-/g, ''); if (!/^\d{8}$/.test(v)) return '-'; return v.slice(6, 8) + '/' + v.slice(4, 6) + '/' + String(Number(v.slice(0, 4)) + 543).slice(2); };
  const groups = {};
  (opts.rows || []).forEach(function (r) { const k = safeText(r.type, '1') || '1'; (groups[k] = groups[k] || []).push(r); });
  const typeKeys = Object.keys(groups).sort(function (a, b) { return Number(a) - Number(b); });
  let n = 0, totalSys = 0, totalCount = 0, near = 0;
  const body = typeKeys.map(function (k) {
    const list = groups[k].slice().sort(function (a, b) { return compareByLocation(a.location, a.name, b.location, b.name); });
    const dots = locationDotFlags(list, function (r) { return r.location; });
    const rows = list.map(function (r, li) {
      n++;
      const pack = safePackSize(r.packSize);
      const sysVal = (toNonNegativeNumber(r.systemQty) / pack) * toNonNegativeNumber(r.price);
      totalSys += sysVal;
      const days = daysToExpiry(r.earliestExp);
      const warn = days !== null && days <= 180;
      if (warn) near++;
      const hasCount = filled && r.counted !== undefined && r.counted !== null && r.counted !== '';
      const counted = hasCount ? toNonNegativeNumber(r.counted) : null;
      if (hasCount) totalCount += (counted / pack) * toNonNegativeNumber(r.price);
      const diff = hasCount ? counted - toNonNegativeNumber(r.systemQty) : null;
      const c = (dots[li].top ? 'ldt ' : '') + (dots[li].bottom ? 'ldb' : '');
      return '<tr' + (c ? ' class="' + c.trim() + '"' : '') + '><td class="c">' + n + '</td><td class="name">' + esc(r.name) + '</td>' +
        '<td class="c code">' + esc(drugCodeLabel(r.drugId, r.oldCode)) + '</td><td class="c">' + esc(r.unit) + '</td><td class="c">' + pack + '</td>' +
        '<td class="r b sys">' + esc(formatQty(toNonNegativeNumber(r.systemQty), pack)) + '</td>' +
        '<td class="c lot">' + esc(r.earliestLot || '-') + '</td><td class="c' + (warn ? ' warn' : '') + '">' + (warn ? '★ ' : '') + expTh(r.earliestExp) + '</td>' +
        '<td class="c">' + (toNonNegativeNumber(r.lotCount) || '-') + '</td>' +
        '<td class="r cnt b">' + (hasCount ? esc(formatQty(counted, pack)) : '') + '</td>' +
        '<td class="r' + (diff ? (diff < 0 ? ' neg' : ' pos') : '') + '">' + (hasCount ? (diff > 0 ? '+' : '') + esc(formatQty(Math.abs(diff), pack)).replace(/^/, diff < 0 ? '−' : '') : '') + '</td>' +
        '<td class="r">' + money(sysVal) + '</td><td></td></tr>';
    }).join('');
    return '<tr class="grp"><td colspan="13">' + esc(types[k] || ('หมวด ' + k)) + ' (' + list.length + ' รายการ)</td></tr>' + rows;
  }).join('') + new Array(5).fill('<tr class="blankrow">' + new Array(13).fill('<td></td>').join('') + '</tr>').join('');
  const now = new Date();
  const printedAt = now.getDate() + '/' + (now.getMonth() + 1) + '/' + (now.getFullYear() + 543) + ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());
  const sign = function (label, name) {
    return '<div class="sig"><div class="nw">ลงชื่อ ................................ ' + label + '</div><div>(' + (name ? esc(name) : '................................') + ')</div>' +
      '<div>ตำแหน่ง ................................</div><div>วันที่ ........./........./.........</div></div>';
  };
  const title = (safeText(opts.hospitalName) + ' ใบตรวจนับคงคลัง ' + parts.month + ' ' + parts.year).replace(/[\\/:*?"<>|]+/g, '-');
  return '<!doctype html><html lang="th"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=block" rel="stylesheet">' +
    '<style>@page{size:A4 landscape;margin:12mm 10mm;' +
    '@top-right{content:"หน้า " counter(page) "/" counter(pages);font-family:Sarabun,Tahoma,sans-serif;font-size:9px;color:#555}' +
    '@bottom-right{content:"พิมพ์เมื่อ: ' + printedAt + '";font-family:Sarabun,Tahoma,sans-serif;font-size:9px;color:#666}}' +
    "*{box-sizing:border-box}body{font-family:'Sarabun','Tahoma',sans-serif;font-size:12.5px;line-height:1.45;color:#111;margin:0}" +
    'h1{text-align:center;font-size:19px;font-weight:700;margin:0 0 4px}.sub{text-align:center;font-size:13px;margin-bottom:6px}.meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 18px}.meta b{display:inline-block;min-width:3.5em;text-align:center;border-bottom:1px dotted #555;font-weight:700}' +
    'table{width:100%;border-collapse:collapse}.items{font-size:10.5px;margin-top:6px}.items th,.items td{border:1px solid #444;padding:3px 4px;vertical-align:middle}' +
    '.items th{background:#eee;font-weight:700;text-align:center;line-height:1.25}.items tr{page-break-inside:avoid}.items thead{display:table-header-group}' +
    '.c{text-align:center}.r{text-align:right;white-space:nowrap}.b{font-weight:700}.name{font-weight:600}' +
    ".code{font-family:Consolas,'Courier New',monospace;font-size:9.5px;color:#555}.lot{font-family:Consolas,monospace;font-size:9.5px}" +
    '.grp td{background:#f2f2f2;font-weight:700}.blankrow td{height:22px}.sys{color:#1d4ed8}.cnt{background:#f1f1f1}.warn{color:#b91c1c;font-weight:700}.neg{color:#b91c1c;font-weight:700}.pos{color:#15803d;font-weight:700}' +
    '.items td.cnt,.items th.cnt,.grp td{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.items tr.ldt td{border-top:0.1pt dotted #444}.items tr.ldb td{border-bottom:0.1pt dotted #444}' +
    '.totals{margin-top:8px;font-size:12px}.totals td,.totals th{border:1px solid #444;padding:4px 8px}.totals th{background:#eee;text-align:left;width:40%}.totals .rt{text-align:right;font-weight:700}' +
    '.note{font-size:10.5px;margin-top:6px;color:#333}.sigs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px 24px;margin-top:20px;text-align:center;page-break-inside:avoid}.nw{white-space:nowrap}' +
    '</style></head><body>' +
    '<h1>ใบตรวจนับยา/เวชภัณฑ์คงคลัง</h1>' +
    '<div class="sub">หน่วยบริการ <b>' + esc(opts.hospitalName) + '</b> · คลังยาเสมือน (Sawee Rxfill VMI)</div>' +
    '<div class="meta"><div>เลขที่ <b>' + esc(opts.docNo || '..........') + '</b></div><div>วันที่ตรวจนับ <b>' + (filled ? esc(parts.day) : '....') + '</b> เดือน <b>' + (filled ? esc(parts.month) : '................') + '</b> ปี <b>' + (filled ? esc(parts.year) : '........') + '</b></div>' +
    '<div>ยอดในระบบ ณ วันที่พิมพ์ ' + printedAt + '</div></div>' +
    '<table class="items"><thead><tr><th style="width:3%">ที่</th><th>ชื่อยา/เวชภัณฑ์</th><th style="width:7%">รหัส</th><th style="width:5%">หน่วย</th><th style="width:4%">บรรจุ</th>' +
    '<th style="width:8%">ยอดคงเหลือ<br>ในระบบ</th><th style="width:9%">Lot<br>ใช้ก่อน</th><th style="width:7%">EXP<br>เร็วสุด</th><th style="width:4%">จำนวน<br>Lot</th>' +
    '<th class="cnt" style="width:9%">ตรวจนับได้<br>(จำนวนจริง)</th><th style="width:7%">ส่วนต่าง</th><th style="width:8%">มูลค่าในระบบ<br>(บาท)</th><th style="width:12%">หมายเหตุ / Lot-EXP ที่พบจริง</th></tr></thead><tbody>' +
    body + '</tbody></table>' +
    '<table class="totals"><tr><th>จำนวนรายการที่ตรวจนับ</th><td class="rt">' + n + ' รายการ' + (near ? ' (★ หมดอายุภายใน 180 วัน ' + near + ' รายการ)' : '') + '</td></tr>' +
    '<tr><th>มูลค่าคงคลังตามระบบ</th><td class="rt">' + money(totalSys) + ' บาท (' + bahtText(totalSys) + ')</td></tr>' +
    (filled ? '<tr><th>มูลค่าคงคลังตามที่ตรวจนับ</th><td class="rt">' + money(totalCount) + ' บาท (' + bahtText(totalCount) + ')</td></tr>' : '') + '</table>' +
    '<div class="note">วิธีกรอก: นับยาจริงบนชั้นแต่ละรายการ กรอกในช่อง "ตรวจนับได้" เป็นหน่วยเดียวกับยอดในระบบ (จำนวนเต็มคือหน่วยบรรจุ เลขในวงเล็บคือหน่วยย่อย) · หาก Lot/EXP จริงไม่ตรง ให้เขียนในช่องหมายเหตุ · ★ = Lot ที่หมดอายุภายใน 180 วัน ให้ตรวจสอบเป็นพิเศษ · นำผลมาบันทึกในเว็บ เมนู คลังยาของฉัน → ตรวจนับ</div>' +
    '<div class="sigs">' + sign('ผู้ตรวจนับ', '') + sign('ผู้ตรวจสอบ', '') + sign('ผู้บันทึกข้อมูล', '') + '</div>' +
    '</body></html>';
};

// พิมพ์ HTML ผ่าน iframe ที่ซ่อนไว้ (ไม่โดนบล็อก pop-up) รอฟอนต์โหลดก่อนสั่งพิมพ์
const printHtmlDocument = (html) => new Promise(function (resolve) {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(f);
  const doc = f.contentWindow.document;
  doc.open(); doc.write(html); doc.close();
  // v6.6.5 Chrome ใช้ title ของหน้าเป็นชื่อไฟล์ "บันทึกเป็น PDF" → ยืม title ของใบชั่วคราวระหว่างพิมพ์
  const oldTitle = document.title;
  const go = function () {
    const t = safeText(doc.title);
    if (t) document.title = t;
    try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { console.warn(e); }
    setTimeout(function () { document.title = oldTitle; f.remove(); resolve(); }, 1500);
  };
  const fontsReady = f.contentWindow.document.fonts && f.contentWindow.document.fonts.ready;
  if (fontsReady) Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { setTimeout(go, 100); });
  else setTimeout(go, 800);
});

// ─── รอบเบิก (แอดมินกำหนด) v6.0 ─────────────────────────
// req_rounds/{id}: { fiscal_year, round_no, round_date (YYYY-MM-DD), scope: 'all'|'rpst'|'internal', note, active }
const ROUND_SCOPE_LABELS = { all: 'ทุกหน่วย', rpst: 'รพ.สต.', internal: 'หน่วยงานใน รพ.' };
const roundAppliesTo = (r, scope) => r && r.active !== false && (safeText(r.scope, 'all') === 'all' || safeText(r.scope) === scope);
const roundsFor = (rounds, scope, fiscalYear) => (rounds || [])
  .filter(function (r) { return roundAppliesTo(r, scope) && (!fiscalYear || Number(r.fiscal_year) === Number(fiscalYear)); })
  .sort(function (a, b) { return String(a.round_date).localeCompare(String(b.round_date)) || Number(a.round_no) - Number(b.round_no); });
const roundLabel = (r) => r ? ('รอบที่ ' + r.round_no + '/' + r.fiscal_year + ' · ' + thaiDateLong(r.round_date)) : '';
// v6.31 ห้องยา: ตั้งแต่ 1 ม.ค. 2027 (2570) เบิกสัปดาห์ถัดจากรอบฝ่าย (+7 วัน) · เลขรอบนับต่อเหมือนเดิม
const PHARM_ROUND_SHIFT_FROM = '2027-01-01', PHARM_ROUND_SHIFT_DAYS = 7;
const pharmacyRoundDate = (ymd) => (ymd && String(ymd) >= PHARM_ROUND_SHIFT_FROM) ? addDaysYmd(ymd, PHARM_ROUND_SHIFT_DAYS) : ymd;
const pharmacyRounds = (list) => (list || []).map(function (r) { const d = pharmacyRoundDate(r.round_date); return d === r.round_date ? r : Object.assign({}, r, { round_date: d, base_round_date: r.round_date }); });
const roundFormNo = (r) => r ? (r.round_no + '/' + r.fiscal_year) : '';
// รอบที่ควรเลือกเป็นค่าเริ่มต้น: รอบแรกที่วันที่ยังไม่ผ่าน (หรือรอบล่าสุดถ้าผ่านหมดแล้ว)
const pickDefaultRound = (list, todayYmd) => {
  const t = todayYmd || toYmd(new Date());
  return (list || []).find(function (r) { return String(r.round_date) >= t; }) || (list || [])[(list || []).length - 1] || null;
};
// จำนวนวันจากรอบนี้ถึงรอบถัดไป (ใช้คำนวณ "พอถึงรอบหน้า")
const daysToNextRound = (list, round, fallback) => {
  if (!round) return fallback;
  const sorted = (list || []).slice().sort(function (a, b) { return String(a.round_date).localeCompare(String(b.round_date)); });
  const i = sorted.findIndex(function (r) { return r.id === round.id; });
  const next = i >= 0 ? sorted[i + 1] : null;
  if (!next) return fallback;
  const d = daysBetweenInclusive(round.round_date, next.round_date) - 1;
  return d > 0 ? d : fallback;
};


// ════════════════════════════════════════════════════════════
// v6.2 ประหยัดโควตา Firestore (Read-saver)
//  • เก็บข้อมูลที่โหลดแล้วไว้ในเครื่อง (IndexedDB) แยกตามผู้ใช้
//  • รอบถัดไปดึงเฉพาะเอกสารที่เปลี่ยนหลังเวลาล่าสุด (where updated_at > เวลาเดิม)
//    → ถ้าไม่มีอะไรเปลี่ยน เสีย 1 read ต่อคอลเลกชัน แทนการอ่านทั้งคอลเลกชัน
//  • ทุกการเขียนเข้าคอลเลกชันที่แคชไว้ จะถูกเติม updated_at อัตโนมัติ (write hook)
//  • การลบเอกสาร จะทิ้ง "ป้ายลบ" ไว้ใน cache_tombstones ให้เครื่องอื่นลบออกจากแคชด้วย
//  • แอดมินสั่ง "ล้างแคชทุกเครื่อง" ได้ (config/app_meta.cache_epoch)
// ════════════════════════════════════════════════════════════
const RX_CACHE_SCHEMA = 1;
const RX_FULL_TTL_MS = 21 * 24 * 3600 * 1000; // กันพลาด: โหลดเต็มใหม่ทุก 3 สัปดาห์
const RX_TOMB_COL = 'cache_tombstones';
// ฟิลด์เวลาที่ใช้ดึงเฉพาะส่วนที่เปลี่ยน ของแต่ละคอลเลกชัน
const RX_DELTA_FIELDS = {
  master_drugs: 'updated_at', master_hospitals: 'updated_at', master_unit: 'updated_at', master_depts: 'updated_at',
  req_rounds: 'updated_at', config_par: 'updated_at', current_excess: 'last_updated', historical_usages: 'updated_at',
  requisitions: 'updated_at', vaccine_requisitions: 'updated_at', internal_requisitions: 'updated_at', internal_stock: 'updated_at'
};
const rxStats = { reads: 0, log: [] };
const rxMissingIndexes = new Map(); // คอลเลกชัน → ลิงก์สร้าง index ใน Firebase console
try { window.__rxStats = rxStats; window.__rxMissingIndexes = rxMissingIndexes; } catch (e) { /* no window */ }
const rxCountReads = (label, n) => {
  rxStats.reads += n; rxStats.log.push([label, n]);
  if (rxStats.log.length > 300) rxStats.log.shift();
};

// --- IndexedDB key-value (ถ้าเบราว์เซอร์ไม่ให้ใช้ จะเก็บในหน่วยความจำแทน) ---
const rxKv = (function () {
  const mem = new Map();
  let dbp = null;
  const open = function () {
    if (dbp) return dbp;
    dbp = new Promise(function (resolve) {
      try {
        if (typeof indexedDB === 'undefined') return resolve(null);
        const req = indexedDB.open('sawee-rxfill-cache', 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('kv'); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return dbp;
  };
  return {
    get: async function (k) {
      if (mem.has(k)) return mem.get(k);
      const d = await open(); if (!d) return undefined;
      return new Promise(function (resolve) {
        try { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { if (q.result !== undefined) mem.set(k, q.result); resolve(q.result); }; q.onerror = function () { resolve(undefined); }; }
        catch (e) { resolve(undefined); }
      });
    },
    set: async function (k, v) {
      mem.set(k, v);
      const d = await open(); if (!d) return;
      await new Promise(function (resolve) {
        try { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = resolve; t.onerror = resolve; t.onabort = resolve; }
        catch (e) { resolve(); }
      });
    },
    clear: async function () {
      mem.clear();
      const d = await open(); if (!d) return;
      await new Promise(function (resolve) {
        try { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').clear(); t.oncomplete = resolve; t.onerror = resolve; }
        catch (e) { resolve(); }
      });
    }
  };
})();

// --- แปลง Timestamp ↔ ข้อมูลที่เก็บได้ ---
const rxIsTs = (v) => v && typeof v === 'object' && typeof v.seconds === 'number' && typeof v.toMillis === 'function';
const rxEncode = (v) => {
  if (v === null || typeof v !== 'object') return v;
  if (rxIsTs(v)) return { __ts: [v.seconds, v.nanoseconds || 0] };
  if (Array.isArray(v)) return v.map(rxEncode);
  const o = {};
  Object.keys(v).forEach(function (k) { o[k] = rxEncode(v[k]); });
  return o;
};
const rxMakeTs = (pair) => {
  const s = pair[0], n = pair[1] || 0;
  const T = firebase.firestore && firebase.firestore.Timestamp;
  if (T) return new T(s, n);
  return { seconds: s, nanoseconds: n, toMillis: function () { return s * 1000 + Math.floor(n / 1e6); }, toDate: function () { return new Date(s * 1000 + Math.floor(n / 1e6)); } };
};
const rxDecode = (v) => {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(rxDecode);
  if (v.__ts && Array.isArray(v.__ts)) return rxMakeTs(v.__ts);
  const o = {};
  Object.keys(v).forEach(function (k) { o[k] = rxDecode(v[k]); });
  return o;
};
const rxTsOf = (v) => {
  if (!v || typeof v !== 'object') return null;
  if (Array.isArray(v.__ts)) return v.__ts;
  if (typeof v.seconds === 'number') return [v.seconds, v.nanoseconds || 0];
  return null;
};
const rxCmp = (a, b) => (a[0] - b[0]) || (a[1] - b[1]);
const rxIndexError = (e) => {
  const msg = String((e && e.message) || e || '');
  return (e && e.code === 'failed-precondition') || /requires an index|create_composite|create it here/i.test(msg);
};
const rxIndexLink = (e) => { const m = /https:\/\/console\.firebase\.google\.com\S+/.exec(String((e && e.message) || '')); return m ? m[0] : ''; };

// --- ค่ากลางของระบบ (1 read): cache_epoch + สถานะแบบประเมิน ---
const rxMeta = { epoch: 0, feedback: null, at: 0, loaded: false };
const rxLoadMeta = async (force) => {
  if (!force && rxMeta.loaded && Date.now() - rxMeta.at < 30000) return rxMeta;
  try {
    const sn = await db.collection('config').doc('app_meta').get();
    rxCountReads('config/app_meta', 1);
    const d = sn.exists ? (sn.data() || {}) : {};
    rxMeta.epoch = Number(d.cache_epoch) || 0;
    rxMeta.feedback = d.feedback || null;
  } catch (e) { console.warn('[rx] app_meta', e && e.message); }
  rxMeta.at = Date.now(); rxMeta.loaded = true;
  try { window.dispatchEvent(new CustomEvent('rx:meta', { detail: rxMeta })); } catch (e) { /* ignore */ }
  return rxMeta;
};

// --- ป้ายลบ (tombstones) ---
const rxSyncTombs = async (uid) => {
  const key = RX_CACHE_SCHEMA + '|' + uid + '|__tombs';
  let ent = await rxKv.get(key);
  if (!ent || ent.epoch !== rxMeta.epoch) ent = null;
  try {
    if (!ent) {
      // แคชใหม่: ไม่ต้องย้อนอ่านป้ายลบเก่า (คอลเลกชันอื่นจะโหลดเต็มอยู่แล้ว) จำแค่เวลาล่าสุด
      const s = await db.collection(RX_TOMB_COL).orderBy('deleted_at', 'desc').limit(1).get();
      rxCountReads(RX_TOMB_COL, 1);
      const top = s.docs[0];
      ent = { epoch: rxMeta.epoch, maxTs: (top && rxTsOf(top.data().deleted_at)) || [0, 0], rows: [] };
      await rxKv.set(key, ent);
    } else {
      const s = await db.collection(RX_TOMB_COL).where('deleted_at', '>', rxMakeTs(ent.maxTs)).get();
      rxCountReads(RX_TOMB_COL, Math.max(1, s.size));
      if (s.size) {
        const rows = ent.rows.slice(); let maxTs = ent.maxTs;
        s.docs.forEach(function (d) {
          const t = d.data(); const ts = rxTsOf(t.deleted_at); if (!ts) return;
          rows.push([String(t.col), String(t.doc_id), ts]);
          if (rxCmp(ts, maxTs) > 0) maxTs = ts;
        });
        const cutoff = Math.floor(Date.now() / 1000) - 60 * 86400;
        ent = { epoch: ent.epoch, maxTs: maxTs, rows: rows.filter(function (r) { return r[2][0] > cutoff; }) };
        await rxKv.set(key, ent);
      }
    }
  } catch (e) {
    console.warn('[rx] tombstones', e && e.message);
    if (!ent) ent = { rows: [] };
  }
  return ent.rows;
};

// --- ซิงก์ 1 คอลเลกชัน (หรือ 1 ขอบเขต เช่น ราย รพ.สต.) ---
// query: CollectionReference หรือ Query ที่กรองขอบเขตไว้แล้ว · scope: ชื่อขอบเขตในแคช
const rxSync = async (opt) => {
  const col = opt.col, uid = opt.uid || 'anon', scope = opt.scope || 'all';
  const field = opt.deltaField === undefined ? RX_DELTA_FIELDS[col] : opt.deltaField;
  const key = RX_CACHE_SCHEMA + '|' + uid + '|' + col + '|' + scope;
  const label = col + (scope !== 'all' ? '[' + scope + ']' : '');
  const ent = field ? await rxKv.get(key) : null;
  const usable = ent && ent.epoch === rxMeta.epoch && Array.isArray(ent.maxTs) && (Date.now() - ent.fullAt) < (opt.ttlMs || RX_FULL_TTL_MS) && !opt.forceFull;
  let rows = null, maxTs = null, fullAt = 0, changed = false;
  const tsOf = function (d) { return rxTsOf(d && d[field]); };
  if (usable) {
    try {
      const snap = await opt.query.where(field, '>', rxMakeTs(ent.maxTs)).get();
      rxCountReads(label + ' Δ', Math.max(1, snap.size));
      rows = new Map(ent.rows); maxTs = ent.maxTs; fullAt = ent.fullAt;
      snap.docs.forEach(function (d) {
        const data = rxEncode(d.data()); rows.set(d.id, data);
        const t = tsOf(data); if (t && rxCmp(t, maxTs) > 0) maxTs = t;
      });
      changed = snap.size > 0;
      rxMissingIndexes.delete(label);
    } catch (e) {
      if (!rxIndexError(e)) throw e;
      rxMissingIndexes.set(col, rxIndexLink(e));
      console.warn('[rx] ยังไม่มี index สำหรับดึงเฉพาะส่วนที่เปลี่ยนของ ' + label + ' — โหลดเต็มแทน', rxIndexLink(e));
      rows = null;
    }
  }
  if (!rows) {
    const snap = await opt.query.get();
    rxCountReads(label + ' full', Math.max(1, snap.size));
    rows = new Map(); maxTs = [0, 0]; fullAt = Date.now(); changed = true;
    snap.docs.forEach(function (d) {
      const data = rxEncode(d.data()); rows.set(d.id, data);
      const t = field ? tsOf(data) : null; if (t && rxCmp(t, maxTs) > 0) maxTs = t;
    });
  }
  // เอาเอกสารที่ถูกลบออก (ป้ายลบใหม่กว่าเวลาแก้ไขล่าสุดของเอกสาร)
  (opt.tombs || []).forEach(function (t) {
    if (t[0] !== col || !rows.has(t[1])) return;
    const ct = tsOf(rows.get(t[1]));
    if (!ct || rxCmp(t[2], ct) > 0) { rows.delete(t[1]); changed = true; }
  });
  if (field && changed) await rxKv.set(key, { epoch: rxMeta.epoch, fullAt: fullAt, maxTs: maxTs, rows: Array.from(rows.entries()) });
  const out = [];
  rows.forEach(function (d, id) { out.push(Object.assign({ id: id }, rxDecode(d))); });
  return out;
};

const rxClearLocalCache = () => rxKv.clear();
// แอดมิน: ให้ทุกเครื่องโหลดข้อมูลเต็มใหม่ในการเปิดครั้งถัดไป
const rxBumpEpoch = async () => {
  await db.collection('config').doc('app_meta').set({ cache_epoch: firebase.firestore.FieldValue.increment(1), cache_epoch_at: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
  await rxLoadMeta(true);
};
// เอกสารที่ถูกแก้จากนอกเว็บ (เช่น Bridge) แตะ updated_at ให้เครื่องอื่นเห็นการเปลี่ยน
const rxTouch = async (col, id) => {
  const f = RX_DELTA_FIELDS[col]; if (!f || !id) return;
  try { await db.collection(col).doc(String(id)).update({ [f]: firebase.firestore.FieldValue.serverTimestamp() }); }
  catch (e) { console.warn('[rx] touch ' + col + '/' + id, e && e.message); }
};

// --- Write hooks: เติมฟิลด์เวลา + เขียนป้ายลบ ---
const rxStampData = (col, data) => {
  const f = RX_DELTA_FIELDS[col];
  if (!f || !data || typeof data !== 'object' || Array.isArray(data)) return data;
  if (Object.prototype.hasOwnProperty.call(data, f)) return data;
  const o = Object.assign({}, data); o[f] = firebase.firestore.FieldValue.serverTimestamp();
  return o;
};
const rxColOf = (ref) => { try { return (ref && ref.parent && ref.parent.id) || ''; } catch (e) { return ''; } };
const rxWriteTombs = (list) => {
  const items = (list || []).filter(function (x) { return x && RX_DELTA_FIELDS[x[0]]; });
  if (!items.length || !auth.currentUser) return Promise.resolve();
  try {
    const b = db.batch();
    items.forEach(function (x) {
      b.set(db.collection(RX_TOMB_COL).doc(), { col: x[0], doc_id: String(x[1]), deleted_at: firebase.firestore.FieldValue.serverTimestamp(), by: auth.currentUser.uid });
    });
    return b.commit().catch(function (e) { console.warn('[rx] tombstone write failed (deploy rules v6.2?)', e && e.message); });
  } catch (e) { return Promise.resolve(); }
};
const rxInstallWriteHooks = () => {
  if (rxInstallWriteHooks.done) return;
  rxInstallWriteHooks.done = true;
  const patchWriter = function (proto, kind) {
    if (!proto || proto.__rxHooked) return;
    proto.__rxHooked = true;
    const oSet = proto.set, oUpd = proto.update, oDel = proto['delete'];
    if (kind === 'ref') {
      proto.set = function (data, options) { return oSet.call(this, rxStampData(rxColOf(this), data), options); };
      proto.update = function (data) {
        if (arguments.length === 1) return oUpd.call(this, rxStampData(rxColOf(this), data));
        return oUpd.apply(this, arguments);
      };
      proto['delete'] = function () {
        const col = rxColOf(this), id = this.id;
        return oDel.call(this).then(function (r) { rxWriteTombs([[col, id]]); return r; });
      };
    } else {
      proto.set = function (ref, data, options) { return oSet.call(this, ref, rxStampData(rxColOf(ref), data), options); };
      proto.update = function (ref, data) {
        if (arguments.length === 2) return oUpd.call(this, ref, rxStampData(rxColOf(ref), data));
        return oUpd.apply(this, arguments);
      };
      proto['delete'] = function (ref) {
        if (!this.__rxTombs) this.__rxTombs = [];
        this.__rxTombs.push([rxColOf(ref), ref.id]);
        return oDel.call(this, ref);
      };
      if (kind === 'batch' && proto.commit) {
        const oCommit = proto.commit;
        proto.commit = function () {
          const tombs = this.__rxTombs || [];
          return oCommit.call(this).then(function (r) { rxWriteTombs(tombs); return r; });
        };
      }
    }
  };
  try {
    patchWriter(Object.getPrototypeOf(db.collection('_rx').doc('_rx')), 'ref');
    patchWriter(Object.getPrototypeOf(db.batch()), 'batch');
    const oRun = db.runTransaction.bind(db);
    db.runTransaction = function (fn, options) {
      let lastTx = null;
      return oRun(function (tx) {
        patchWriter(Object.getPrototypeOf(tx), 'tx');
        tx.__rxTombs = []; lastTx = tx;
        return fn(tx);
      }, options).then(function (res) { if (lastTx) rxWriteTombs(lastTx.__rxTombs); return res; });
    };
  } catch (e) { console.warn('[rx] write hooks not installed', e); }
};
rxInstallWriteHooks();

// ════════════════════════════════════════════════════════════
// v6.2 แบบประเมินการใช้งาน (ปุ่มลอยมุมขวาล่าง + ชวนประเมินหลังทำงานเสร็จ)
//  config/app_meta.feedback = { round_id, round_no, title, open, roles[] }  ← อ่านพร้อม cache_epoch (ไม่เสีย read เพิ่ม)
//  feedback_rounds/{id}                       ← แอดมินสร้าง/เปิด/ปิดรอบ
//  feedback_responses/{round_id}__{uid}       ← 1 คน 1 คำตอบต่อรอบ (แก้ไขได้)
// ════════════════════════════════════════════════════════════
const FEEDBACK_FUNCTIONS = {
  hospital: [
    ['rpst_round', 'เลือกรอบเบิก'], ['rpst_upload', 'อัปโหลด รบ.301 / ดึงยอดใช้'], ['rpst_calc', 'ระบบคำนวณจำนวนเบิก'],
    ['rpst_print', 'พิมพ์ใบเบิก / แก้ตำแหน่งผู้ลงนาม'], ['rpst_stock', 'ชั้นยาของฉัน / คลังยา'], ['rpst_ncds', 'ยา NCDs ตามนัด'],
    ['rpst_vaccine', 'เบิกวัคซีน ว.3/1'], ['rpst_history', 'ประวัติการใช้ยา']
  ],
  dept: [
    ['int_round', 'เลือกรอบเบิก'], ['int_search', 'ค้นหายา / ใส่จำนวน (แพ็ค-หน่วยย่อย)'], ['int_template', 'ดึงรายการจากใบล่าสุด / ยาที่เบิกบ่อย'],
    ['int_print', 'พิมพ์ใบเบิก'], ['int_track', 'ติดตามสถานะใบเบิก']
  ],
  pharmacy: [
    ['int_round', 'เลือกรอบเบิก'], ['ph_hosxp', 'ดึงยอดใช้จาก HOSxP'], ['ph_suggest', 'ระบบแนะนำจำนวน / ข้ามรอบ'],
    ['ph_credit', 'เครดิต / สต็อกห้องยา'], ['int_print', 'พิมพ์ใบเบิก'], ['int_track', 'ติดตามสถานะใบเบิก']
  ],
  admin: [
    ['adm_review', 'ตรวจ / อนุมัติใบเบิก รพ.สต.'], ['adm_internal', 'คิวใบเบิกภายใน รพ.'], ['adm_invs', 'ส่งเข้า INVS'],
    ['adm_master', 'จัดการฐานข้อมูลยา / หน่วยงาน'], ['adm_rounds', 'รอบเบิก'], ['adm_reports', 'สรุปการเบิก / รายงาน'], ['adm_map', 'VMI Map']
  ]
};
const FEEDBACK_ROLES = { hospital: 'รพ.สต.', dept: 'หน่วยงาน', pharmacy: 'ห้องยา', admin: 'แอดมิน' };
const FEEDBACK_SCALE = [[1, 'ต้องปรับ'], [2, 'พอใช้'], [3, 'ปานกลาง'], [4, 'ดี'], [5, 'ดีมาก']];
const FEEDBACK_TIME = [['much_faster', 'เร็วขึ้นมาก'], ['faster', 'เร็วขึ้น'], ['same', 'เท่าเดิม'], ['slower', 'ช้าลง']];
const rxTaskDone = (fn) => { try { window.dispatchEvent(new CustomEvent('rx:task-done', { detail: { fn: fn } })); } catch (e) { /* ignore */ } };
const rxFbStore = {
  get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  sget: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  sset: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } }
};

// props: { user, unitId, unitName, page }
const RxFeedbackWidget = (props) => {
  const h = React.createElement;
  const user = props.user || {};
  const role = normalizeUserRole(user.role);
  const [meta, setMeta] = React.useState(rxMeta.loaded ? rxMeta.feedback : null);
  const [done, setDone] = React.useState(null); // null=ยังไม่รู้, true/false
  const [open, setOpen] = React.useState(false);
  const [prompt, setPrompt] = React.useState(null); // fnKey ที่ทำเสร็จ
  const [hidden, setHidden] = React.useState(false);
  const [focusFn, setFocusFn] = React.useState('');
  const fb = meta && meta.open && meta.round_id && (!Array.isArray(meta.roles) || !meta.roles.length || meta.roles.indexOf(role) >= 0) ? meta : null;
  const docId = fb ? (fb.round_id + '__' + user.uid) : '';
  const doneKey = 'rx_fb_done_' + docId;

  React.useEffect(function () {
    const onMeta = function (e) { setMeta(e.detail && e.detail.feedback ? Object.assign({}, e.detail.feedback) : null); };
    window.addEventListener('rx:meta', onMeta);
    if (!rxMeta.loaded) rxLoadMeta().then(function () { setMeta(rxMeta.feedback ? Object.assign({}, rxMeta.feedback) : null); });
    return function () { window.removeEventListener('rx:meta', onMeta); };
  }, []);
  React.useEffect(function () {
    if (!fb || !user.uid) return;
    setHidden(rxFbStore.sget('rx_fb_hide_' + fb.round_id) === '1');
    if (rxFbStore.get(doneKey) === '1') { setDone(true); return; }
    let alive = true;
    db.collection('feedback_responses').doc(docId).get()
      .then(function (sn) { rxCountReads('feedback_responses[own]', 1); if (!alive) return; setDone(sn.exists); if (sn.exists) rxFbStore.set(doneKey, '1'); })
      .catch(function () { if (alive) setDone(false); });
    return function () { alive = false; };
  }, [docId]);
  React.useEffect(function () {
    if (!fb) return;
    const onDone = function (e) {
      const fn = (e.detail && e.detail.fn) || '';
      if (done !== false) return;                                   // ตอบแล้ว/ยังไม่รู้ → ไม่รบกวน
      const promptedKey = 'rx_fb_prompted_' + fb.round_id;
      if (rxFbStore.sget(promptedKey) === '1') return;               // ชวนแล้วใน session นี้
      const day = new Date().toISOString().slice(0, 10);
      if (rxFbStore.get('rx_fb_prompt_day_' + fb.round_id) === day) return; // ชวนวันละครั้ง
      rxFbStore.sset(promptedKey, '1'); rxFbStore.set('rx_fb_prompt_day_' + fb.round_id, day);
      setTimeout(function () { setPrompt(fn || 'general'); }, 1200);
    };
    window.addEventListener('rx:task-done', onDone);
    return function () { window.removeEventListener('rx:task-done', onDone); };
  }, [fb && fb.round_id, done]);

  if (!fb || !user.uid) return null;
  const openForm = function (fn) { setFocusFn(fn || ''); setPrompt(null); setOpen(true); };
  const pending = done === false;

  const fab = hidden ? h('button', {
    type: 'button', onClick: function () { setHidden(false); rxFbStore.sset('rx_fb_hide_' + fb.round_id, '0'); },
    title: 'แสดงปุ่มประเมินการใช้งาน', 'aria-label': 'แสดงปุ่มประเมินการใช้งาน',
    className: 'no-print fixed bottom-6 right-0 z-[115] w-3 h-12 rounded-l-lg bg-indigo-500/70 hover:bg-indigo-600 transition'
  }) : h('div', { className: 'no-print fixed bottom-6 right-6 z-[115] group flex items-center' },
    h('button', {
      type: 'button', onClick: function () { setHidden(true); rxFbStore.sset('rx_fb_hide_' + fb.round_id, '1'); },
      'aria-label': 'ซ่อนปุ่มประเมิน', title: 'ซ่อน (กลับมาได้ที่แถบเล็กขอบขวา)',
      className: 'mr-1 w-6 h-6 rounded-full bg-white border text-slate-400 text-xs opacity-0 group-hover:opacity-100 focus:opacity-100 transition shadow'
    }, '×'),
    h('button', {
      type: 'button', id: 'rx-feedback-fab', onClick: function () { openForm(''); },
      'aria-label': 'ประเมินการใช้งาน รอบที่ ' + fb.round_no,
      className: 'relative flex items-center gap-2 h-12 pl-3.5 pr-3.5 group-hover:pr-4 rounded-full shadow-xl font-bold transition-all ' + (pending ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-white text-indigo-700 border border-indigo-200')
    },
      h('i', { className: 'fa-solid ' + (pending ? 'fa-star-half-stroke' : 'fa-circle-check') }),
      h('span', { className: 'max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-[16rem] transition-all duration-300 text-sm' }, pending ? 'ประเมินการใช้งาน · รอบที่ ' + fb.round_no : 'ประเมินแล้ว · แก้ไขคำตอบ'),
      pending ? h('span', { className: 'absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber-400 ring-2 ring-white' }) : null
    )
  );

  const promptCard = prompt ? h('div', { role: 'dialog', 'aria-label': 'ชวนประเมินการใช้งาน', className: 'no-print fixed bottom-24 right-6 z-[116] w-[min(22rem,calc(100vw-3rem))] bg-white rounded-2xl shadow-2xl border border-indigo-100 p-4 animate-fade-in' },
    h('div', { className: 'flex items-start gap-3' },
      h('div', { className: 'w-9 h-9 shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center' }, h('i', { className: 'fa-solid fa-check' })),
      h('div', { className: 'text-sm' },
        h('div', { className: 'font-extrabold text-slate-800' }, 'ทำรายการเสร็จเรียบร้อย'),
        h('div', { className: 'text-slate-500 mt-0.5' }, 'ช่วยประเมินการใช้งานรอบที่ ' + fb.round_no + ' (ประมาณ 1 นาที) เพื่อปรับปรุงระบบให้ใช้ง่ายขึ้น')
      )
    ),
    h('div', { className: 'flex justify-end gap-2 mt-3' },
      h('button', { type: 'button', onClick: function () { setPrompt(null); }, className: 'px-3 py-1.5 rounded-lg text-sm font-bold text-slate-500 hover:bg-slate-100' }, 'ไว้ทีหลัง'),
      h('button', { type: 'button', id: 'rx-feedback-prompt-go', onClick: function () { openForm(prompt); }, className: 'px-4 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700' }, 'ประเมินเลย')
    )
  ) : null;

  return h(React.Fragment, null, fab, promptCard,
    open ? h(RxFeedbackForm, {
      fb: fb, user: user, role: role, docId: docId, focusFn: focusFn, unitId: props.unitId, unitName: props.unitName, page: props.page,
      onClose: function () { setOpen(false); },
      onSaved: function () { rxFbStore.set(doneKey, '1'); setDone(true); }
    }) : null);
};

const RxFeedbackForm = (p) => {
  const h = React.createElement;
  const fns = FEEDBACK_FUNCTIONS[p.role] || FEEDBACK_FUNCTIONS.hospital;
  const [ans, setAns] = React.useState({ ratings: {}, overall: 0, ease: 0, speed: 0, time_saving: '', liked: '', improve: '', problems: '' });
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [err, setErr] = React.useState('');
  React.useEffect(function () {
    let alive = true;
    db.collection('feedback_responses').doc(p.docId).get().then(function (sn) {
      rxCountReads('feedback_responses[own]', 1);
      if (alive && sn.exists) { const d = sn.data() || {}; setAns(function (a) { return Object.assign({}, a, { ratings: d.ratings || {}, overall: d.overall || 0, ease: d.ease || 0, speed: d.speed || 0, time_saving: d.time_saving || '', liked: d.liked || '', improve: d.improve || '', problems: d.problems || '' }); }); }
    }).catch(function () { /* ยังไม่มีคำตอบ */ }).finally(function () { if (alive) setLoading(false); });
    const onKey = function (e) { if (e.key === 'Escape') p.onClose(); };
    window.addEventListener('keydown', onKey);
    return function () { alive = false; window.removeEventListener('keydown', onKey); };
  }, []);
  React.useEffect(function () {
    if (loading || !p.focusFn) return;
    const el = document.getElementById('rx-fb-row-' + p.focusFn);
    if (el) el.scrollIntoView({ block: 'center' });
  }, [loading]);
  const setRating = function (k, v) { setAns(function (a) { const r = Object.assign({}, a.ratings); r[k] = v; return Object.assign({}, a, { ratings: r }); }); };
  const scaleRow = function (id, label, value, onPick, opts) {
    opts = opts || {};
    return h('div', { key: id, id: 'rx-fb-row-' + id, className: 'flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 border-b border-slate-100 ' + (p.focusFn === id ? 'bg-indigo-50/70 -mx-3 px-3 rounded-lg' : '') },
      h('div', { className: 'flex-1 min-w-[11rem] text-sm font-semibold text-slate-700' }, label),
      h('div', { className: 'flex gap-1', role: 'radiogroup', 'aria-label': label },
        FEEDBACK_SCALE.map(function (sc) {
          const on = value === sc[0];
          return h('button', { key: sc[0], type: 'button', role: 'radio', 'aria-checked': on, title: sc[1], onClick: function () { onPick(sc[0]); },
            className: 'w-10 h-9 rounded-lg text-sm font-extrabold border transition ' + (on ? 'bg-indigo-600 border-indigo-600 text-white shadow' : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300') }, String(sc[0]));
        }),
        opts.na ? h('button', { type: 'button', role: 'radio', 'aria-checked': value === 0, onClick: function () { onPick(0); },
          className: 'h-9 px-2.5 rounded-lg text-xs font-bold border transition ' + (value === 0 ? 'bg-slate-700 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-400') }, 'ไม่ได้ใช้') : null
      )
    );
  };
  const rated = fns.filter(function (f) { return ans.ratings[f[0]] !== undefined; }).length;
  const canSave = ans.overall > 0;
  const submit = async function () {
    if (!canSave) { setErr('กรุณาให้คะแนน "ความพึงพอใจโดยรวม" อย่างน้อย 1 ข้อ'); return; }
    setSaving(true); setErr('');
    try {
      const fv = firebase.firestore.FieldValue;
      await db.collection('feedback_responses').doc(p.docId).set({
        round_id: p.fb.round_id, round_no: Number(p.fb.round_no) || 0, uid: p.user.uid, name: safeText(p.user.name), role: p.role,
        unit_id: safeText(p.unitId), unit_name: safeText(p.unitName), page: safeText(p.page),
        ratings: ans.ratings, overall: ans.overall, ease: ans.ease || 0, speed: ans.speed || 0, time_saving: ans.time_saving,
        liked: safeText(ans.liked).slice(0, 2000), improve: safeText(ans.improve).slice(0, 2000), problems: safeText(ans.problems).slice(0, 2000),
        app_version: APP_VERSION, updated_at: fv.serverTimestamp()
      }, { merge: true });
      setSaved(true); p.onSaved();
    } catch (e) { setErr('ส่งไม่สำเร็จ: ' + ((e && e.message) || e)); }
    finally { setSaving(false); }
  };
  const textArea = function (key, label, ph) {
    return h('label', { className: 'block' },
      h('span', { className: 'text-sm font-bold text-slate-600' }, label),
      h('textarea', { id: 'rx-fb-' + key, rows: 2, value: ans[key], placeholder: ph, onChange: function (e) { const v = e.target.value; setAns(function (a) { const o = Object.assign({}, a); o[key] = v; return o; }); },
        className: 'mt-1 w-full p-2.5 border border-slate-200 rounded-xl text-sm resize-y focus:ring-2 focus:ring-indigo-300 outline-none' }));
  };
  const body = saved ? h('div', { className: 'py-10 text-center space-y-3' },
    h('div', { className: 'w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl' }, h('i', { className: 'fa-solid fa-heart' })),
    h('div', { className: 'text-xl font-extrabold text-slate-800' }, 'ขอบคุณสำหรับการประเมิน'),
    h('div', { className: 'text-sm text-slate-500' }, 'คำตอบถูกบันทึกแล้ว แก้ไขได้ตลอดช่วงที่เปิดรับรอบนี้ ที่ปุ่มมุมขวาล่าง'),
    h('button', { type: 'button', onClick: p.onClose, className: 'mt-2 px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold' }, 'ปิด')
  ) : loading ? h('div', { className: 'py-16 flex justify-center' }, h('div', { className: 'loader' })) : h('div', { className: 'space-y-5' },
    h('section', null,
      h('div', { className: 'flex items-baseline justify-between gap-2' },
        h('h4', { className: 'font-extrabold text-slate-800' }, '1. ฟังก์ชันที่ใช้งาน'),
        h('span', { className: 'text-xs text-slate-400' }, '1 = ต้องปรับ · 5 = ดีมาก · ให้คะแนนแล้ว ' + rated + '/' + fns.length)),
      h('div', null, fns.map(function (f) { return scaleRow(f[0], f[1], ans.ratings[f[0]], function (v) { setRating(f[0], v); }, { na: true }); }))
    ),
    h('section', null,
      h('h4', { className: 'font-extrabold text-slate-800' }, '2. ภาพรวม'),
      scaleRow('overall', 'ความพึงพอใจโดยรวม *', ans.overall, function (v) { setAns(function (a) { return Object.assign({}, a, { overall: v }); }); }),
      scaleRow('ease', 'ใช้งานง่าย / เข้าใจง่าย', ans.ease, function (v) { setAns(function (a) { return Object.assign({}, a, { ease: v }); }); }),
      scaleRow('speed', 'ความเร็วในการเปิด / บันทึก', ans.speed, function (v) { setAns(function (a) { return Object.assign({}, a, { speed: v }); }); }),
      h('div', { className: 'py-2.5' },
        h('div', { className: 'text-sm font-semibold text-slate-700 mb-1.5' }, 'เทียบกับวิธีเดิม ระบบนี้ทำให้งานเบิก'),
        h('div', { className: 'flex flex-wrap gap-1.5', role: 'radiogroup' }, FEEDBACK_TIME.map(function (t) {
          const on = ans.time_saving === t[0];
          return h('button', { key: t[0], type: 'button', role: 'radio', 'aria-checked': on, onClick: function () { setAns(function (a) { return Object.assign({}, a, { time_saving: t[0] }); }); },
            className: 'px-3.5 h-9 rounded-full text-sm font-bold border transition ' + (on ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300') }, t[1]);
        }))
      )
    ),
    h('section', { className: 'space-y-3' },
      h('h4', { className: 'font-extrabold text-slate-800' }, '3. ข้อเสนอแนะ'),
      textArea('liked', 'สิ่งที่ชอบ / ช่วยงานได้จริง', 'เช่น ไม่ต้องคีย์ยอดใช้เอง'),
      textArea('improve', 'อยากให้ปรับปรุง / ฟังก์ชันที่อยากได้', 'เช่น อยากให้แจ้งเตือนเมื่อใบเบิกได้รับยาแล้ว'),
      textArea('problems', 'ปัญหาที่พบ (ถ้ามี)', 'บอกหน้าที่ใช้และสิ่งที่เกิดขึ้น')
    ),
    err ? h('div', { className: 'text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-3' }, err) : null,
    h('div', { className: 'flex flex-wrap justify-between items-center gap-2 pt-3 border-t' },
      h('span', { className: 'text-xs text-slate-400' }, 'ผู้ดูแลระบบเห็นชื่อและหน่วยของผู้ตอบ เพื่อติดต่อกลับเมื่อมีปัญหา'),
      h('div', { className: 'flex gap-2' },
        h('button', { type: 'button', onClick: p.onClose, className: 'px-4 py-2.5 rounded-xl bg-slate-100 font-bold text-slate-600' }, 'ไว้ทีหลัง'),
        h('button', { type: 'button', id: 'rx-fb-submit', onClick: submit, disabled: saving, className: 'px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold disabled:opacity-50' }, saving ? 'กำลังส่ง...' : 'ส่งแบบประเมิน')
      )
    )
  );
  return h('div', { className: 'fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4', onMouseDown: function (e) { if (e.target === e.currentTarget && !saving) p.onClose(); } },
    h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'แบบประเมินการใช้งาน', className: 'bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl' },
      h('div', { className: 'sticky top-0 bg-white/95 backdrop-blur border-b px-5 py-4 flex items-start justify-between gap-3 z-10' },
        h('div', null,
          h('div', { className: 'text-xs font-bold text-indigo-600 tracking-wide' }, 'รอบที่ ' + p.fb.round_no + ' · ' + (FEEDBACK_ROLES[p.role] || '')),
          h('h3', { className: 'text-lg font-extrabold text-slate-800' }, p.fb.title || 'แบบประเมินการใช้งาน Sawee Rxfill')),
        h('button', { type: 'button', onClick: p.onClose, 'aria-label': 'ปิด', className: 'w-8 h-8 rounded-full border text-slate-400 hover:text-red-500' }, h('i', { className: 'fa-solid fa-xmark' }))
      ),
      h('div', { className: 'px-5 py-4' }, body)
    )
  );
};

// ─── v6.3 ปฏิทินเบิก / ประมาณการใช้ยา ───────────────────
const THAI_WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const THAI_WEEKDAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const thaiWeekday = (ymd, short) => { const d = parseYmd(ymd); return d ? (short ? THAI_WEEKDAYS_SHORT : THAI_WEEKDAYS)[d.getDay()] : ''; };
const thaiDateShort = (ymd) => { const d = parseYmd(ymd); return d ? (d.getDate() + ' ' + THAI_MONTHS_SHORT[d.getMonth()] + ' ' + String(d.getFullYear() + 543).slice(2)) : ''; };
// วันส่งสมุดเบิก (ล่วงหน้า N วันก่อนวันเบิก)
const ROUND_SUBMIT_LEAD_DAYS = 2;
const roundSubmitBy = (r) => r && r.round_date ? addDaysYmd(r.round_date, -ROUND_SUBMIT_LEAD_DAYS) : '';

// ใบพิมพ์ "ประมาณการใช้ยา" (ไม่ใช่ใบเบิก) — rows: [{ drugId, name, unit, packSize, price, type, location, usage, dailyAvg, projected, packs }]
const buildUsageEstimateHtml = (opts) => {
  const esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const num = function (v, d) { return toNonNegativeNumber(v).toLocaleString('th-TH', { maximumFractionDigits: d == null ? 0 : d }); };
  const money = function (v) { return toNonNegativeNumber(v).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const types = opts.drugTypes || DEFAULT_DRUG_TYPES;
  const groups = new Map();
  (opts.rows || []).forEach(function (r) { const k = String(r.type || '1'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
  const order = Array.from(groups.keys()).sort(function (a, b) { return Number(a) - Number(b); });
  let i = 0, grand = 0;
  const body = order.map(function (k) {
    const list = groups.get(k).slice().sort(function (a, b) { return compareByLocation(a.location, a.name, b.location, b.name); });
    const sub = list.reduce(function (s, r) { return s + toNonNegativeNumber(r.packs) * toNonNegativeNumber(r.price); }, 0); grand += sub;
    return '<tr class="grp"><td colspan="9"><span>' + esc(types[k] || ('หมวด ' + k)) + ' (' + list.length + ' รายการ)</span><span class="sub">' + money(sub) + ' บาท</span></td></tr>' +
      list.map(function (r) {
        i += 1; const pack = safePackSize(r.packSize);
        return '<tr><td class="c">' + i + '</td><td>' + esc(r.name) + '<div class="code">' + esc(r.drugId) + (r.location ? ' · ' + esc(r.location) : '') + '</div></td>' +
          '<td>' + esc(r.unit) + (pack > 1 ? ' บรรจุ ' + num(pack) : '') + '</td>' +
          '<td class="r">' + num(r.usage) + '</td><td class="r">' + num(r.usage / pack, 2) + '</td><td class="r">' + num(r.dailyAvg, 1) + '</td>' +
          '<td class="r">' + num(r.projected) + '</td><td class="r b">' + num(r.packs) + '</td><td class="r">' + money(toNonNegativeNumber(r.packs) * toNonNegativeNumber(r.price)) + '</td></tr>';
      }).join('');
  }).join('');
  const now = new Date();
  const stamp = now.getDate() + '/' + (now.getMonth() + 1) + '/' + (now.getFullYear() + 543) + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  return '<!doctype html><html lang="th"><head><meta charset="utf-8"><title>ประมาณการใช้ยา ' + esc(opts.deptName) + '</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap" rel="stylesheet">' +
    '<style>@page{size:A4;margin:12mm 10mm}body{font-family:Sarabun,"TH Sarabun New",sans-serif;font-size:12.5px;color:#000;margin:0}h1{font-size:17px;text-align:center;margin:0 0 2px}.meta{text-align:center;margin-bottom:8px}' +
    'table{border-collapse:collapse;width:100%}th,td{border:1px solid #000;padding:3px 5px;vertical-align:top}th{background:#eee;font-size:11.5px}td{font-size:11.5px}.r{text-align:right;white-space:nowrap}.c{text-align:center}.b{font-weight:700}' +
    '.code{font-family:Consolas,monospace;font-size:9.5px;color:#444}.grp td{background:#f4f4f4;font-weight:700}.grp .sub{float:right}.tot td{font-weight:700;font-size:13px}.note{margin-top:6px;font-size:11px;color:#333}.stamp{position:fixed;bottom:0;right:0;font-size:9px;color:#666}' +
    'thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body>' +
    '<h1>ประมาณการใช้ยา — ' + esc(opts.deptName) + '</h1>' +
    '<div class="meta">ยอดใช้จริงจาก HOSxP ' + esc(thaiDateLong(opts.from)) + ' ถึง ' + esc(thaiDateLong(opts.to)) + ' (' + num(opts.days) + ' วัน) · ประมาณการสำหรับ <b>' + num(opts.projectDays) + ' วัน</b>' + (opts.bufferPct ? ' + เผื่อ ' + num(opts.bufferPct) + '%' : '') + '</div>' +
    '<table><thead><tr><th style="width:4%">ที่</th><th>รายการ</th><th style="width:12%">หน่วย / บรรจุ</th><th style="width:9%">ใช้จริง<br>(หน่วยย่อย)</th><th style="width:8%">ใช้จริง<br>(หน่วยใหญ่)</th><th style="width:7%">เฉลี่ย/วัน</th><th style="width:9%">ประมาณการ<br>(หน่วยย่อย)</th><th style="width:8%">ต้องเบิก<br>(หน่วยใหญ่)</th><th style="width:10%">มูลค่า (บาท)</th></tr></thead>' +
    '<tbody>' + (body || '<tr><td colspan="9" class="c">ไม่มีรายการ</td></tr>') + '</tbody>' +
    '<tfoot><tr class="tot"><td colspan="8" class="r">รวม ' + i + ' รายการ · มูลค่าประมาณ</td><td class="r">' + money(grand) + '</td></tr></tfoot></table>' +
    '<div class="note">หมายเหตุ: เอกสารประมาณการเพื่อวางแผน ไม่ใช่ใบเบิก · หน่วยใหญ่ = จำนวนหน่วยย่อย ÷ ขนาดบรรจุ (ปัดขึ้นเป็นจำนวนเต็มในช่องต้องเบิก)' + (opts.unmatched ? ' · ยา HOSxP ที่ยังจับคู่รหัส INVS ไม่ได้ ' + opts.unmatched + ' รายการ ไม่รวมในตาราง' : '') + '</div>' +
    '<div class="stamp">พิมพ์เมื่อ: ' + stamp + '</div></body></html>';
};

// ใบ "ประมาณการใช้ยา" ของห้องยา จากหน้าสร้างใบเบิก (สำหรับพิมพ์มาตรวจ — ไม่ใช่การส่งใบเบิก)
// หัวตารางแบบใบเบิก รพ.สต. · เว้นช่องจำนวนจ่าย/มูลค่า/คงเหลือ ให้กรอกด้วยมือ
// rows: [{ drugId, name, unit, packSize, price, type, target, usage, credit }]
const buildPharmacyEstimateFormHtml = (opts) => {
  const esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const q = function (v, pack) { return formatQty(toNonNegativeNumber(v), safePackSize(pack)); };
  const types = opts.drugTypes || DEFAULT_DRUG_TYPES;
  const groups = new Map();
  (opts.rows || []).forEach(function (r) { const k = String(r.type || '1'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
  const order = Array.from(groups.keys()).sort(function (a, b) { return Number(a) - Number(b); });
  let i = 0;
  const body = order.map(function (k) {
    return '<tr class="grp"><td colspan="12">' + esc(types[k] || ('หมวด ' + k)) + '</td></tr>' + groups.get(k).map(function (r) {
      i += 1;
      return '<tr><td class="c">' + i + '</td><td>' + esc(r.name) + '</td><td class="c">' + esc(r.unit) + '</td><td class="c">' + esc(safePackSize(r.packSize)) + '</td>' +
        '<td class="c">' + q(r.target, r.packSize) + '</td><td class="c">' + q(r.usage, r.packSize) + '</td><td class="c">' + q(r.credit, r.packSize) + '</td>' +
        '<td class="fill"></td><td class="r">' + toNonNegativeNumber(r.price).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</td><td class="fill"></td><td class="fill"></td>' +
        '<td class="c code">' + esc(r.drugId) + '</td></tr>';
    }).join('');
  }).join('');
  const now = new Date();
  const stamp = now.getDate() + '/' + (now.getMonth() + 1) + '/' + (now.getFullYear() + 543) + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  return '<!doctype html><html lang="th"><head><meta charset="utf-8"><title>ประมาณการใช้ยา ' + esc(opts.deptName) + '</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap" rel="stylesheet">' +
    '<style>@page{size:A4;margin:10mm 8mm}body{font-family:Sarabun,"TH Sarabun New",sans-serif;font-size:12.5px;color:#000;margin:0}' +
    'h1{font-size:16px;text-align:center;margin:0}.sub{text-align:center;margin:2px 0 4px}.meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 16px;margin-bottom:6px}' +
    '.badge{display:inline-block;border:1px solid #000;padding:0 6px;font-weight:700;font-size:11px}' +
    'table{border-collapse:collapse;width:100%;table-layout:fixed}th,td{border:1px solid #000;padding:2px 3px;font-size:10.5px;vertical-align:middle;word-wrap:break-word}' +
    'th{background:#e5e5e5;font-weight:700;text-align:center;line-height:1.2}.c{text-align:center}.r{text-align:right}.code{font-family:Consolas,monospace;font-size:9.5px}' +
    '.grp td{background:#f2f2f2;font-weight:700}.fill{background:#fff}thead{display:table-header-group}tr{page-break-inside:avoid}' +
    '.note{font-size:10px;margin-top:4px}.sigs{display:flex;justify-content:space-around;margin-top:22px;font-size:12px}.sigs div{text-align:center}.stamp{position:fixed;bottom:0;right:0;font-size:9px;color:#555}</style></head><body>' +
    '<h1>ใบประมาณการใช้ยา — ' + esc(opts.deptName) + '</h1>' +
    '<div class="sub"><span class="badge">สำหรับตรวจสอบ · ยังไม่ใช่ใบเบิก (ยังไม่ส่ง VMI)</span></div>' +
    '<div class="meta"><span>ยอดใช้ HOSxP ' + esc(thaiDateLong(opts.from)) + ' ถึง ' + esc(thaiDateLong(opts.to)) + ' (' + esc(opts.days) + ' วัน)</span>' +
    '<span>สำรอง (Target) ' + esc(opts.coverDays) + ' วัน' + (opts.roundTarget ? ' · ปัด Target เป็นจำนวนเต็มหน่วยบรรจุ' : '') + '</span>' +
    (opts.roundLabel ? '<span>' + esc(opts.roundLabel) + '</span>' : '') + '</div>' +
    '<table><colgroup><col style="width:4%"><col style="width:25%"><col style="width:6%"><col style="width:5%"><col style="width:7%"><col style="width:7%"><col style="width:7%">' +
    '<col style="width:12%"><col style="width:5%"><col style="width:8%"><col style="width:8%"><col style="width:6%"></colgroup>' +
    '<thead><tr><th>ที่</th><th>ชื่อยา/เวชภัณฑ์</th><th>หน่วย</th><th>บรรจุ</th><th>Target Stock</th><th>ยอดใช้</th><th>เครดิต</th><th>จำนวนจ่าย</th><th>ราคา/<br>หน่วย</th><th>มูลค่า<br>(บาท)</th><th>คงเหลือ</th><th>รหัส</th></tr></thead>' +
    '<tbody>' + (body || '<tr><td colspan="12" class="c">ไม่มีรายการ</td></tr>') + '</tbody></table>' +
    '<div class="note">หมายเหตุ: จำนวนเต็มคือจำนวนหน่วยเบิกหลัก ตัวเลขในวงเล็บคือจำนวนที่แตกจากหน่วยเบิกหลัก · เครดิต = คงเหลือในระบบหลังหักยอดใช้ช่วงนี้ · ช่องจำนวนจ่าย/มูลค่า/คงเหลือ เว้นไว้ให้กรอกเมื่อตรวจ</div>' +
    '<div class="sigs"><div>ลงชื่อ ..................................... ผู้ประมาณการ</div><div>ลงชื่อ ..................................... ผู้ตรวจสอบ</div></div>' +
    '<div class="stamp">พิมพ์เมื่อ: ' + stamp + '</div></body></html>';
};

// ===== v6.12 ติดตั้งไอคอน Sawee Rxfill บนเดสก์ท็อป (PWA: manifest.webmanifest + sw.js) =====
// ปุ่มเดียว: Chrome/Edge เปิดหน้าต่างติดตั้งให้ (beforeinstallprompt) · Safari/iPhone ทำเองไม่ได้ → แสดงวิธีเพิ่มไอคอน
// เตือน 1 ครั้งต่อการ login (จำด้วย uid + เวลา login ล่าสุด) จนกว่าเครื่องนี้จะติดตั้งแล้ว
const RX_PWA_INSTALLED_KEY = 'rxfill_pwa_installed';
const RX_PWA_REMIND_KEY = 'rxfill_pwa_reminded';
let rxPwaPrompt = null;
const rxPwaLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
const rxPwaStandalone = () => { try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { return false; } };
const rxPwaInstalled = () => rxPwaStandalone() || rxPwaLs(RX_PWA_INSTALLED_KEY) === '1';
const rxPwaIsIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const rxPwaIsSafari = () => /^((?!chrome|chromium|android|edg|crios|fxios).)*safari/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); rxPwaPrompt = e; rxPwaLs(RX_PWA_INSTALLED_KEY, null); });
window.addEventListener('appinstalled', () => { rxPwaPrompt = null; rxPwaLs(RX_PWA_INSTALLED_KEY, '1'); rxPwaCloseModal(); });
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });

function rxPwaCloseModal() { const el = document.getElementById('rx-pwa-modal'); if (el) el.remove(); }
function rxPwaManualSteps() {
  if (rxPwaIsIos()) return 'iPhone/iPad (Safari): กดปุ่ม <b>แชร์</b> (สี่เหลี่ยมมีลูกศรขึ้น) → <b>เพิ่มไปยังหน้าจอโฮม</b> → <b>เพิ่ม</b>';
  if (rxPwaIsSafari()) return 'Safari บน Mac: เมนู <b>ไฟล์ (File)</b> → <b>เพิ่มไปยัง Dock (Add to Dock)</b>';
  return 'Chrome: เมนู <b>⋮</b> → <b>แคสต์ บันทึก และแชร์</b> → <b>ติดตั้งหน้าเว็บเป็นแอป</b><br>Edge: เมนู <b>…</b> → <b>แอป</b> → <b>ติดตั้งไซต์นี้เป็นแอป</b><br><span style="color:#64748b">(ถ้าไม่มีเมนูนี้ แปลว่าเครื่องนี้ติดตั้งแล้ว หรือเบราว์เซอร์ไม่รองรับ — แนะนำใช้ Chrome หรือ Edge)</span>';
}
function rxPwaShowModal() {
  if (document.getElementById('rx-pwa-modal')) return;
  const canPrompt = !!rxPwaPrompt;
  const wrap = document.createElement('div');
  wrap.id = 'rx-pwa-modal';
  wrap.setAttribute('role', 'dialog');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Sarabun,Tahoma,sans-serif';
  wrap.innerHTML = '<div style="background:#fff;border-radius:20px;max-width:440px;width:100%;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.3);text-align:center">' +
    '<img src="icons/icon-192.png" alt="Rxfill" style="width:96px;height:96px;border-radius:22px;margin:0 auto 12px;display:block">' +
    '<div style="font-size:20px;font-weight:800;color:#0f172a">ติดตั้งไอคอน Sawee Rxfill บนเดสก์ท็อป</div>' +
    '<div style="font-size:14px;color:#475569;margin:8px 0 16px">เปิดระบบได้ในคลิกเดียวจากหน้าจอ ไม่ต้องจำที่อยู่เว็บ</div>' +
    (canPrompt
      ? '<button id="rx-pwa-install" style="width:100%;padding:14px;border:0;border-radius:14px;background:linear-gradient(135deg,#0d9488,#059669);color:#fff;font-size:17px;font-weight:800;cursor:pointer">ติดตั้งเลย (คลิกเดียว)</button>'
      : '<div style="text-align:left;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:12px;font-size:14px;line-height:1.7;color:#14532d">' + rxPwaManualSteps() + '</div>' +
        '<button id="rx-pwa-done" style="width:100%;margin-top:12px;padding:12px;border:1px solid #059669;border-radius:14px;background:#fff;color:#047857;font-size:15px;font-weight:800;cursor:pointer">ติดตั้งแล้ว ไม่ต้องเตือนอีก</button>') +
    '<button id="rx-pwa-later" style="width:100%;margin-top:8px;padding:10px;border:0;background:transparent;color:#64748b;font-size:14px;font-weight:700;cursor:pointer">ไว้ทีหลัง</button></div>';
  document.body.appendChild(wrap);
  const ins = document.getElementById('rx-pwa-install'); if (ins) ins.onclick = () => rxInstallApp();
  const done = document.getElementById('rx-pwa-done'); if (done) done.onclick = () => { rxPwaLs(RX_PWA_INSTALLED_KEY, '1'); rxPwaCloseModal(); };
  document.getElementById('rx-pwa-later').onclick = rxPwaCloseModal;
  wrap.addEventListener('click', (e) => { if (e.target === wrap) rxPwaCloseModal(); });
}
// ปุ่ม "ติดตั้งไอคอนบนเดสก์ท็อป" ในเมนู — ติดตั้งในคลิกเดียวถ้าเบราว์เซอร์รองรับ
async function rxInstallApp() {
  if (rxPwaStandalone()) { alert('กำลังใช้งานจากไอคอนที่ติดตั้งแล้ว'); return 'installed'; }
  if (!rxPwaPrompt) { rxPwaShowModal(); return 'manual'; }
  const p = rxPwaPrompt; rxPwaPrompt = null;
  try {
    p.prompt();
    const r = await p.userChoice;
    if (r && r.outcome === 'accepted') { rxPwaLs(RX_PWA_INSTALLED_KEY, '1'); rxPwaCloseModal(); return 'installed'; }
  } catch (e) {}
  return 'dismissed';
}
// เรียกหลัง login สำเร็จ (app.html / internal.html) — เตือนครั้งเดียวต่อการ login
function rxPwaRemindOnLogin(uid) {
  if (!uid || rxPwaInstalled()) return;
  let signIn = '';
  try { signIn = (auth.currentUser && auth.currentUser.metadata && auth.currentUser.metadata.lastSignInTime) || ''; } catch (e) {}
  const key = String(uid) + '|' + signIn;
  if (rxPwaLs(RX_PWA_REMIND_KEY) === key) return;
  // รอให้เบราว์เซอร์ส่งสัญญาณ "ติดตั้งได้" (beforeinstallprompt) ก่อนตัดสินใจ
  setTimeout(() => {
    if (rxPwaInstalled()) return;
    if (rxPwaPrompt || rxPwaIsIos() || rxPwaIsSafari()) { rxPwaLs(RX_PWA_REMIND_KEY, key); rxPwaShowModal(); }
    // Chrome/Edge ไม่ส่งสัญญาณ = ติดตั้งแล้ว (หรือเบราว์เซอร์ไม่รองรับ) → ไม่เตือน
  }, 3500);
}

// ===== v6.41 เฟส C แจ้งเตือนแอดมินผ่าน ntfy =====
// เรียกหลังบันทึกสำเร็จ (รพ.สต./หน่วยงาน) · เซิร์ฟเวอร์ /api/admin-notify อ่านเอกสารจริง ตรวจเจ้าของ สร้างข้อความเอง · ผิดพลาดเงียบ ไม่กระทบการทำงาน
const rxNotifyAdmin = (collection, id) => {
  try {
    if (!id) return;
    try { (window.__rxNotifyLog = window.__rxNotifyLog || []).push(collection + '/' + id); } catch (e) {}
    if (!/^https?:$/.test(location.protocol)) return;
    const u = firebase.auth().currentUser; if (!u) return;
    u.getIdToken().then(idToken => fetch('/api/admin-notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, collection, id: String(id) }) }))
      .catch(e => console.warn('admin notify:', e && e.message));
  } catch (e) { console.warn('admin notify:', e && e.message); }
};

// ===== v6.43 เฟส E คำนวณยา NCDs (รพ.สต.) =====
// อัตราใช้ต่อคนนัด = ยอดใช้เดือนฐาน (ย้อน 3 เดือนจากเดือนเป้า = ผู้ป่วยกลุ่มเดียวกันครบรอบ 3 เดือน) ÷ จำนวนนัดเดือนนั้น
// ยอดที่ต้องมี = นัดเดือนเป้า × อัตรา × (1 + เผื่อ) · เผื่อ = ความผันผวนของอัตรา (CV) 6 เดือนก่อน ต่ำสุด 10% สูงสุด 50%
// ควรเบิก = ต้องมี − คงเหลือ (ยอดนับ/ระบบ) ปัดขึ้นเต็มแพ็ก
const NCD_TYPE_ID = '25';
const NCD_BUFFER_MIN = 0.10;
const NCD_BUFFER_MAX = 0.50;
const ncdShiftKey = (key, d) => {
  const p = String(key || '').split('-'); const t = Number(p[0]) * 12 + (Number(p[1]) - 1) + Number(d || 0);
  return Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0');
};
const ncdKeyLabel = (key) => { const p = String(key || '').split('-'); return (THAI_MONTHS[Number(p[1]) - 1] || '') + ' ' + (Number(p[0]) + 543); };
const ncdCalcDrug = (o) => {
  o = o || {}; const hist = o.history || {}; const appts = o.appts || {}; const T = o.targetKey;
  // historical_usages ใช้ key = เดือนรอบเบิก M ซึ่งเป็นยอดใช้ รบ.301 ช่วง 21 (M−2) – 20 (M−1) ≈ ยอดใช้เดือน M−1 → ยอดใช้เดือน k = history[k+1]
  const usageOf = (k) => hist[ncdShiftKey(k, o.histShift === undefined ? 1 : o.histShift)];
  const rateOf = (k) => {
    const n = toNonNegativeNumber(appts[k]); const u = usageOf(k);
    if (!(n > 0) || u === undefined || u === null || u === '') return null;
    return toNonNegativeNumber(u) / n;
  };
  const baseKey = ncdShiftKey(T, -3);
  const rates = [];
  for (let i = 6; i >= 1; i--) { const k = ncdShiftKey(T, -i); const r = rateOf(k); if (r !== null) rates.push({ key: k, rate: r }); }
  const base = rateOf(baseKey);
  const mean = rates.length ? rates.reduce((s, x) => s + x.rate, 0) / rates.length : 0;
  const rate = base !== null ? base : mean;
  let cv = 0;
  if (rates.length >= 2 && mean > 0) cv = Math.sqrt(rates.reduce((s, x) => s + Math.pow(x.rate - mean, 2), 0) / (rates.length - 1)) / mean;
  const buffer = Math.min(NCD_BUFFER_MAX, Math.max(NCD_BUFFER_MIN, cv));
  const apptT = toNonNegativeNumber(appts[T]);
  const need = Math.ceil(apptT * rate * (1 + buffer) - 1e-9);
  const pack = safePackSize(o.packSize);
  const stock = toNonNegativeNumber(o.stock);
  const order = Math.ceil(Math.max(0, need - stock) / pack - 1e-9) * pack;
  const bu = usageOf(baseKey);
  return { baseKey: baseKey, baseUsage: bu === undefined || bu === null || bu === '' ? null : toNonNegativeNumber(bu), baseAppts: toNonNegativeNumber(appts[baseKey]),
    rateSource: base !== null ? 'base' : (rates.length ? 'mean' : 'none'), rate: rate, rates: rates, cv: cv, buffer: buffer,
    apptT: apptT, need: need, stock: stock, order: order };
};
// รอบที่ควรเบิก: now = รอบปัจจุบัน (ค่าเริ่มต้น) · before = รอบของเดือนนัด (ทำใบวันที่ 20–31 ของเดือนก่อนนัด)
const ncdApplyKey = (timing, targetKey, nowRoundKey) => timing === 'before' && String(targetKey) > String(nowRoundKey) ? String(targetKey) : String(nowRoundKey);
// ส่งเข้าใบเบิก: จ่าย = max(ยอดแนะนำ VMI, ยอดคำนวณ NCDs) — ไม่บวกซ้อน · ส่วนเกินนับเป็น "นัดล่วงหน้า/ออกหน่วย" อัตโนมัติ
const ncdPlanFinalQty = (suggested, planQty) => Math.max(toNonNegativeNumber(suggested), toNonNegativeNumber(planQty));
const ncdRoundLabel = (key) => formatBillRound({ month: Number(String(key).slice(5, 7)), year: Number(String(key).slice(0, 4)) }, []);
