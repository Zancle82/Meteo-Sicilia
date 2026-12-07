const test=require('node:test');
const assert=require('node:assert/strict');
const {localDate,makeSlots,series}=require('../stretto-data.js');
const day='2026-12-07';
const row=(time,ganzirri=1.2,punta_pezzo=-0.5)=>({time,ganzirri,punta_pezzo});
const feed=rows=>({source:'Piloti dello Stretto',date:day,interval_minutes:30,rows});
test('orders unsorted rows while retaining true times and gaps at either end',()=>{
 const rows=[row('12:00'),row('01:00'),row('01:30'),row('22:30')];
 const slots=makeSlots(feed(rows),day);
 assert.equal(slots.length,48);
 assert.equal(slots[0].row,null);
 assert.equal(slots[47].row,null);
 assert.deepEqual(slots.filter(s=>s.row).map(s=>s.time),['01:00','01:30','12:00','22:30']);
 assert.deepEqual(series(slots,'ganzirri').map(s=>s.map(p=>p.minute)),[[60,90],[720],[1350]]);
 assert.deepEqual(rows.map(r=>r.time),['12:00','01:00','01:30','22:30']);
});
test('distinguishes a reading of zero from missing data and selects either station',()=>{
 const slots=makeSlots(feed([row('00:00',0,-2)]),day);
 assert.deepEqual(series(slots,'ganzirri'),[[{minute:0,value:0}]]);
 assert.deepEqual(series(slots,'punta_pezzo'),[[{minute:0,value:-2}]]);
 assert.equal(slots[1].row,null);
});
test('supports 48 half-hour readings as one continuous series',()=>{
 const rows=Array.from({length:48},(_,i)=>row(String(Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00')));
 const groups=series(makeSlots(feed(rows.reverse()),day),'ganzirri');
 assert.equal(groups.length,1);
 assert.equal(groups[0].length,48);
 assert.equal(groups[0].at(-1).minute,1410);
});
test('rejects duplicate local times, bad intervals, and malformed values',()=>{
 assert.throws(()=>makeSlots(feed([row('02:00'),row('02:00')]),day),/ripetuto/);
 assert.throws(()=>makeSlots(feed([row('13:15')]),day),/Orari/);
 assert.throws(()=>makeSlots(feed([null]),day),/Orari/);
 assert.throws(()=>makeSlots(feed([row('13:30',Infinity)]),day),/Valori/);
 assert.throws(()=>makeSlots(feed([row('13:30',1,null)]),day),/Valori/);
 assert.throws(()=>makeSlots(feed([]),day),/righe/);
});
test('matches the day in Rome, not the UTC day, and rejects stale data',()=>{
 assert.equal(localDate(new Date('2026-12-06T23:10:00Z')),day);
 assert.equal(localDate(new Date('2027-07-14T22:10:00Z')),'2027-07-15');
 assert.throws(()=>makeSlots(feed([row('12:00')]),'2026-12-08'),/oggi/);
});
