const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const root = join(__dirname, '../dist');
function loadApp() {
  const elements = new Map(), storage = new Map(), events = new Map();
  let capturedBlob = null;
  const makeElement = () => ({ innerHTML: '', textContent: '', value: '', setAttribute() {}, addEventListener() {}, scrollIntoView() {}, focus() {}, click() {}, querySelector() { return makeElement(); } });
  const element = s => { if (!elements.has(s)) elements.set(s, makeElement()); return elements.get(s); };
  const document = { querySelector: s => s === '.day-photo-grid' ? null : element(s), querySelectorAll: () => [], createElement: makeElement };
  const window = { addEventListener: (name, f) => events.set(name, f) };
  const context = vm.createContext({ document, window, localStorage: { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) }, matchMedia: () => ({ matches:true }), confirm: () => true, alert() {}, Blob, URL: { createObjectURL(blob) { capturedBlob=blob; return 'blob:demo'; }, revokeObjectURL() {} }, setTimeout() {} });
  for(const name of ['media-data.js','media.js','app.js']) vm.runInContext(readFileSync(join(root,name),'utf8'), context, { filename:name });
  const run = script => vm.runInContext(script,context);
  return { run, element, storage, getBlob:()=>capturedBlob };
}
test('all tabs and itinerary days render with blank demo state',()=> {
  const {run,element} = loadApp();
  assert.match(element('#view').innerHTML,/Arrivée à Oslo/);
  assert.match(element('.meta').innerHTML,/Dates à choisir/);
  for(let day=0;day<8;day++) { run(`d=${day};t=0;render()`);assert.match(element('#view').innerHTML,/day-gallery/); }
  for(let tab=1;tab<8;tab++){run(`t=${tab};render()`);assert.ok(element('#view').innerHTML.length>100);}
  assert.match(element('#view').innerHTML,/25 photographies/);
  assert.match(element('#view').innerHTML,/7 médias complémentaires/);
});
test('forecast and booking status persist locally',()=> {
  const {run,storage} = loadApp();
  assert.equal(run('sum()'),1528);
  run('t=5;render();applyQuote(0,310)');
  assert.equal(run('getBookingStatus(0)'),'Devis repéré');
  assert.equal(run('state.p[0]'),310);
  run("setBookingStatus(0,'Payé');setFx({value:'10'})");
  assert.equal(run('cabPrice()'),145);
  const saved=JSON.parse(storage.get('nordlys-demo-v1')); assert.equal(saved.bookings[0],'Payé');assert.equal(saved.fx,10);
});
test('choosing a date produces dynamic calendar export and persists date',async()=> {
  const {run,element,storage,getBlob}=loadApp();run("t=5;setDeparture('2030-06-10')");
  assert.equal(run('state.departure'),'2030-06-10');assert.match(element('.meta').innerHTML,/10 juin/);
  assert.equal(JSON.parse(storage.get('nordlys-demo-v1')).departure,'2030-06-10');
  run('downloadCalendar()');const ics=await getBlob().text();assert.match(ics,/DTSTART;VALUE=DATE:20300603/);assert.match(ics,/BEGIN:VCALENDAR/);assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,5);
  run("setDeparture('2030-02-31')");assert.equal(run('state.departure'),'');
});
test('every embedded media path exists, no Pexels assets redistributed',()=> {
  const {run}=loadApp(); const {bundled,linked}=JSON.parse(run('JSON.stringify({bundled:MEDIA,linked:LINKED_MEDIA})'));
  assert.equal(bundled.length,26);assert.equal(linked.length,7);
  for(const m of bundled){assert.match(m.source,/commons\.wikimedia\.org/);assert.ok(existsSync(join(root,m.src)));if(m.poster)assert.ok(existsSync(join(root,m.poster)));}
  for(const m of linked){assert.match(m.source,/pexels\.com/);assert.equal(m.src,undefined);}
});
