const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const root = join(__dirname, '../dist');
function loadApp(initialState) {
  const elements = new Map(), storage = new Map(), events = new Map();
  if (initialState !== undefined) storage.set('nordlys-demo-session-v2', JSON.stringify(initialState));
  let capturedBlob = null;
  const makeElement = () => ({ innerHTML: '', textContent: '', value: '', setAttribute() {}, addEventListener() {}, scrollIntoView() {}, focus() {}, click() {}, querySelector() { return makeElement(); } });
  const element = s => { if (!elements.has(s)) elements.set(s, makeElement()); return elements.get(s); };
  const document = { documentElement: { dataset: { mode: 'demo' } }, querySelector: s => s === '.day-photo-grid' ? null : element(s), querySelectorAll: () => [], createElement: makeElement };
  const window = { addEventListener: (name, f) => events.set(name, f) };
  const context = vm.createContext({ document, window, sessionStorage: { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) }, matchMedia: () => ({ matches:true }), confirm: () => true, alert() {}, Blob, URL: { createObjectURL(blob) { capturedBlob=blob; return 'blob:demo'; }, revokeObjectURL() {} }, setTimeout() {} });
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
  const saved=JSON.parse(storage.get('nordlys-demo-session-v2')); assert.equal(saved.bookings[0],'Payé');assert.equal(saved.fx,10);
});
test('choosing a date produces dynamic calendar export and persists date',async()=> {
  const {run,element,storage,getBlob}=loadApp();run("t=5;setDeparture('2030-06-10')");
  assert.equal(run('state.departure'),'2030-06-10');assert.match(element('.meta').innerHTML,/10 juin/);
  assert.equal(JSON.parse(storage.get('nordlys-demo-session-v2')).departure,'2030-06-10');
  run('downloadCalendar()');const ics=await getBlob().text();assert.match(ics,/DTSTART;VALUE=DATE:20300603/);assert.match(ics,/BEGIN:VCALENDAR/);assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,5);
  run("setDeparture('2030-02-31')");assert.equal(run('state.departure'),'');
});
test('every embedded media path exists, no Pexels assets redistributed',()=> {
  const {run}=loadApp(); const {bundled,linked}=JSON.parse(run('JSON.stringify({bundled:MEDIA,linked:LINKED_MEDIA})'));
  assert.equal(bundled.length,26);assert.equal(linked.length,7);
  for(const m of bundled){assert.match(m.source,/commons\.wikimedia\.org/);assert.ok(existsSync(join(root,m.src)));if(m.poster)assert.ok(existsSync(join(root,m.poster)));}
  for(const m of linked){assert.match(m.source,/pexels\.com/);assert.equal(m.src,undefined);}
});

test('budget groups partition all expenses; an editable target persists and drives projections',()=> {
  const {run,element,storage}=loadApp();
  assert.equal(run('budgetGroups.reduce((n,g)=>n+groupTotal(g),0)'),run('sum()'));
  assert.equal(run('state.target'),1500);
  run("t=3;render();setTarget({value:'1800'})");
  assert.equal(run('budgetDifference(sum())'),272);
  assert.match(element('#total').innerHTML,/272 €/);
  assert.match(element('#cockpit-cards').innerHTML,/272 € de marge/);
  assert.match(run('priceLabel(forecastWith(0,310))'),/marge de 282 €/);
  run("edit(0,{value:'250'})");
  assert.equal(run('groupTotal(budgetGroups[0])'),728);
  assert.equal(run('budgetDifference(sum())'),342);
  assert.match(element('#budget-breakdown').innerHTML,/728 €/);
  run("setTarget({value:'0'});setTarget({value:'NaN'})");
  assert.equal(JSON.parse(storage.get('nordlys-demo-session-v2')).target,1800);
});
test('readiness and dates remain local and update cockpit while weather action keeps context',()=> {
  const {run,element}=loadApp();
  run("t=5;render();setBookingStatus(0,'Réservé');setDeparture('2030-07-12')");
  assert.match(element('#cockpit-cards').innerHTML,/1 \/ 10/);
  assert.match(element('#trip-date').innerHTML,/12 juillet 2030/);
  run('state.done[0]=true;save()');
  assert.match(element('#cockpit-cards').innerHTML,/1 \/ 9/);
  run('exploreDay(4)');
  assert.equal(run('t'),6);assert.equal(run('state.explore'),4);
  assert.match(element('#view').innerHTML,/Revenir au programme du J5/);
  run('itineraryDay(4)');assert.equal(run('t'),0);assert.equal(run('d'),4);
});
test('the five editorial chapters cover each itinerary day and only credited media',()=>{
  const {run,element}=loadApp();
  assert.deepEqual(JSON.parse(run('JSON.stringify(storyChapters.flatMap(c=>c.days))')),[0,1,2,3,4,5,6,7]);
  assert.equal(run('storyChapters.every(c=>[c.image,c.detail,c.image2].filter(Boolean).every(id=>mediaById[id]?.kind==="photo"&&mediaById[id]?.source.includes("commons.wikimedia.org")))'),true);
  assert.match(element('#story-chapters').innerHTML,/chapter-5/);
  assert.match(element('#story-chapters').innerHTML,/Jour 8/);
});


test('only an explicit boolean opts into printing private notes', () => {
  const {run, element} = loadApp({notes:'Brouillon fictif', printNotes:'false', done:['false', true]});
  run('window.onbeforeprint()');
  assert.match(element('#paper').innerHTML, /Notes privées non incluses/);
  assert.equal(run('taskCount()'), 1);
  assert.equal(run('state.done[0]'), false);
});

test('a stale array snapshot recovers to a record that can be saved again', () => {
  const {run, storage} = loadApp([]);
  run("t=5;setDeparture('2030-07-12')");
  const snapshot = JSON.parse(storage.get('nordlys-demo-session-v2'));
  assert.equal(snapshot.departure, '2030-07-12');
  assert.equal(snapshot.target, 1500);
});

test('changing or clearing the exchange rate cannot reuse a stale actionable quote', () => {
  const {run, element} = loadApp();
  const rate = element('#fx-rate'), apply = element('#apply-cabin-quote');
  for (const invalid of ['', '0', '-1', '0.001']) {
    rate.value = invalid;
    run("setFx($('#fx-rate'))");
    assert.equal(apply.disabled, true);
    assert.match(element('#fx-out').textContent, /taux valide/);
    assert.equal(run('state.fx'), 11.2);
  }
  rate.value = '10';
  run("setFx($('#fx-rate'))");
  assert.equal(apply.disabled, false);
  assert.equal(run('cabPrice()'), 145);
  assert.match(element('#fx-out').innerHTML, /145 €/);
});
