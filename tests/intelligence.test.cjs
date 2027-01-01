const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
class Element {
  constructor(tag='div',value=''){this.tag=tag;this.value=value;this.children=[];this.style={};this.dataset={};this.hidden=false;this.classList={toggle(){}}}
  append(...children){this.children.push(...children);if(this.tag==='select'&&this.children.length&&!this.value)this.value=this.children[0].value}
  replaceChildren(...children){this.children=[];if(this.tag==='select')this.value='';this.append(...children)}
  add(node){this.append(node)} get options(){return this.children} get lastElementChild(){return this.children.at(-1)}
  setAttribute(){} addEventListener(){} click(){}
}
const elements=Object.fromEntries([...html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)].map(([all,tag,id])=>[id,new Element(tag,all.match(/\bvalue="([^"]+)"/)?.[1]||'')]));
Object.assign(elements.region,{value:'eu'});elements.realm.value='pve';elements.faction.value='horde';elements.flipStrategy.value='both';
const storage=new Map(), ctx=vm.createContext({console,document:{getElementById:id=>elements[id],createElement:tag=>new Element(tag)},Option:function(text,value){return new Element('option',value)},localStorage:{getItem:key=>storage.get(key),setItem:(key,v)=>storage.set(key,v)},URL,Blob,setTimeout});
vm.runInContext(fs.readFileSync('assets/intelligence.js','utf8')+'\n'+fs.readFileSync('assets/planner.js','utf8')+'\n'+fs.readFileSync('assets/market-tools.js','utf8')+'\n'+fs.readFileSync('assets/zones.js','utf8')+'\n'+fs.readFileSync('assets/app.js','utf8'),ctx);
const run=x=>vm.runInContext(x,ctx);
assert.equal(elements.count.textContent,'—');
run('loadDemo()');assert.ok(Number(elements.count.textContent)>0);
const good=run("smartScore({kind:'spread',cost:10000,profit:30000,roi:300,sales:80,qty:30},Array(14).fill(10000),10000)");
const poor=run("smartScore({kind:'spread',cost:10000,profit:30000,roi:300,sales:0,qty:500},[],10000)");
const volatile=run("smartScore({kind:'spread',cost:10000,profit:30000,roi:300,sales:80,qty:30},[10000,40000,5000,35000,5000,10000,90000],10000)");
const recovery=run("smartScore({kind:'recovery',cost:10000,profit:30000,roi:300,sales:80,qty:30},Array(14).fill(10000),10000)");
assert.ok(good.score>poor.score&&good.score>volatile.score&&good.score>recovery.score);
assert.equal(good.confidence,'High');assert.equal(poor.risk,'High');assert.equal(recovery.risk,'High');
run("switchMode('farm')");
assert.equal(elements.budgetLabel.hidden,true);assert.equal(elements.farmCategoryLabel.hidden,false);
assert.ok(Number(elements.count.textContent)>=5);
const farm=run('computeFarming(market.items,.05)');
assert.ok(farm.some(i=>i.id===13463)&&farm.some(i=>i.id===10620));
assert.ok(!farm.some(i=>i.id===12359||i.id===4339));
assert.equal(farm.find(i=>i.id===13463).target,2660);
assert.equal(run('farmEstimate(2660,40)'),106400);assert.equal(run('farmEstimate(2660,null)'),null);
elements.gatherHerbalism.onclick();assert.equal(elements.count.textContent,'6');
elements.gatherMining.onclick();assert.equal(elements.count.textContent,'10');assert.equal(run('selectedGathering.size'),2);
assert.equal(storage.get('404MarketScanner.gathering.v1'),'["Herbalism","Mining"]');
elements.gatherMining.onclick();assert.equal(elements.count.textContent,'6');
elements.allGathering.onclick();assert.ok(Number(elements.count.textContent)>=5);
elements.myGathering.onclick();assert.equal(elements.count.textContent,'10');
elements.gatherMining.onclick();assert.equal(elements.count.textContent,'6');
run('setRate(13463,40);render()');assert.equal(run('farmExport.find(i=>i.id===13463).gph'),106400);assert.equal(run('farmExport.find(i=>i.id===13463).id'),13463);
assert.ok(storage.has('404MarketScanner.farmRates.v1'));
run("demo=false");assert.equal(run('getRate(13463)'),null);run("demo=true");
elements.minScore.value='100';run('render()');assert.equal(elements.count.textContent,'0');
run("switchMode('craft')");assert.equal(elements.professionLabel.hidden,false);assert.equal(elements.farmCategoryLabel.hidden,true);assert.equal(elements.profit.value,.2);
run("switchMode('flip')");assert.equal(Number(elements.profit.value),.05);assert.equal(Number(elements.minScore.value),0);
run("switchMode('farm')");assert.equal(elements.minScore.value,'100');assert.equal(run('selectedGathering.has("Herbalism")'),true);assert.equal(run('selectedProfessions.size'),0);
console.log('PASS: Score components, recovery penalty, farm catalog, fee, hourly estimates, market-specific rate persistence, category and score filters, independent tab filters.');


// Planner preserves a budget, avoids duplicating outputs and aggregates shared inputs.
const planned=run(`makeGoldPlan([
{id:1,cost:300,profit:200,roi:67,score:90,inputs:[{id:10,name:'Ore',qty:3,price:100,available:4}]},
{id:2,cost:200,profit:100,roi:50,score:80,inputs:[{id:10,name:'Ore',qty:2,price:100,available:4}]},
{id:3,cost:100,profit:50,roi:50,score:70,inputs:[{id:10,name:'Ore',qty:1,price:100,available:4}]},
{id:3,cost:100,profit:30,roi:30,score:60,inputs:[{id:11,name:'Cloth',qty:1,price:100,available:2}]}
],450)`);
assert.equal(planned.rows.length,2);assert.equal(planned.cost,400);assert.equal(planned.remaining,50);assert.equal(planned.profit,250);assert.equal(planned.shopping[0].qty,4);
elements.planStrategy.value='mixed';elements.planBudget.value='';elements.planHigh.checked=true;run("switchMode('plan')");assert.equal(elements.planBudget.value,'25');assert.equal(elements.standardFilters.hidden,true);assert.equal(elements.plannerPanel.hidden,false);assert.ok(run('activePlan.rows.length')>0);assert.ok(run('activePlan.cost')<=250000);assert.equal(run('activePlan.shopping.reduce((n,r)=>n+r.cost,0)'),run('activePlan.cost'));
elements.planBudget.value='0';run('renderPlanner()');assert.equal(run('activePlan.rows.length'),0);
run("toggleWatch({id:13463,name:'Dreamfoil'});switchMode('watch')");assert.equal(elements.watchPanel.hidden,false);assert.equal(elements.watchRows.children.length,1);
run("persistWatch({13463:{id:13463,name:'Dreamfoil',target:3000}});renderWatch()");assert.equal(elements.watchRows.children[0].children[4].textContent,'Target reached');
run("persistWatch({13463:{id:13463,name:'Dreamfoil',target:2000}});renderWatch()");assert.equal(elements.watchRows.children[0].children[4].textContent,'Above target');
run("demo=false");assert.equal(run('Object.keys(currentWatch()).length'),0);run("demo=true;toggleWatch({id:13463});renderWatch()");assert.equal(elements.watchRows.children.length,0);
run("switchMode('farm')");assert.equal(elements.standardFilters.hidden,false);assert.equal(elements.watchPanel.hidden,true);assert.equal(elements.minScore.value,'100');
console.log('PASS: Planner budget, stock limits, shared input aggregation, duplicate outputs, Watch target status, local storage scope, tab switching.');

// Disenchant estimates and missing-price behavior.
assert.equal(run("disenchantOutcomes({q:2,cls:4,inv:5,ilvl:12})[0].p"),.8);
assert.equal(run("disenchantOutcomes({q:2,cls:2,inv:13,ilvl:12})[0].p"),.2);
assert.equal(run("disenchantOutcomes({q:4,cls:4,inv:5,ilvl:40})[0].id"),11177);
assert.equal(run("disenchantOutcomes({q:2,cls:4,inv:19,ilvl:20})"),null);
assert.equal(run("disenchantOutcomes({q:2,cls:4,inv:5,ilvl:80})"),null);
const de=run('computeDisenchant(market.items,.05)');
assert.equal(de.eligible,1);assert.equal(de.rows.length,1);assert.ok(Math.abs(de.rows[0].expected-655.5)<.00001);
assert.equal(de.rows[0].worst,380);assert.equal(de.rows[0].worstProfit,260);
assert.equal(run("computeDisenchant(market.items.filter(i=>i.id!==10938),.05).unpriced"),1);
run("switchMode('disenchant')");assert.equal(elements.standardFilters.hidden,true);assert.equal(elements.disenchantPanel.hidden,false);assert.equal(elements.deRows.children.length,1);
// Vendor fees apply only to auction resale; custom prices override references.
const ven=run('vendorMatches(market.items,DEMO_VENDOR_CATALOG,.05,"horde")');
assert.equal(ven.rows.length,2);assert.equal(ven.rows.find(i=>i.direction==='buy').profit,365);assert.equal(ven.rows.find(i=>i.direction==='sell').profit,400);
assert.equal(run("vendorMatches(market.items,[{name:'Silk Cloth',price:100,direction:'buy',side:'alliance'}],.05,'horde').rows.length"),0);
run("switchMode('vendor')");assert.equal(elements.disenchantPanel.hidden,true);assert.equal(elements.vendorRows.children.length,2);
run("saveVendorEntries([])");elements.vendorItem.value='4306';elements.vendorCustomDirection.value='buy';elements.vendorCustomPrice.value='.05';elements.vendorCustomNote.value='Test';run('addVendorPrice()');assert.equal(run('customVendorEntries()[0].price'),500);
elements.vendorImportText.value='12365,sell,0.2,Test\ninvalid,buy,0.1';run('importVendorPrices()');assert.equal(run('customVendorEntries().length'),2);assert.ok(elements.vendorCustomStatus.textContent.includes('1 invalid'));
assert.equal(run('vendorMatches(market.items,[...DEMO_VENDOR_CATALOG,...customVendorEntries()],.05,"horde").rows.find(i=>i.id===4306).cost'),500);
// Trends use distinct completed week windows, require sufficient data, and retain missing values.
const trend=run("trendRows([{id:1,name:'Test',mkt:200,chg24:-5,qty:20}],{fields:['mkt','qty'],items:{1:[...Array(7).fill([100,10]),...Array(7).fill([150,20]),[999,999]]}})[0]");
assert.equal(trend.week,50);assert.equal(trend.supply,100);assert.equal(trend.day,-5);assert.equal(trend.samples,14);
assert.equal(run("trendRows([{id:1,name:'Test',mkt:200}],null)[0].week"),null);
run("switchMode('trends')");assert.equal(elements.vendorPanel.hidden,true);assert.equal(elements.trendsPanel.hidden,false);assert.equal(elements.trendRows.children.length,2);
elements.trendDirection.value='down';run('renderTrends()');assert.equal(elements.trendRows.children.length,1);
run("switchMode('flip')");assert.equal(elements.standardResults.hidden,false);assert.equal(elements.trendsPanel.hidden,true);
console.log('PASS: disenchant probabilities and missing material handling, vendor direction/fees/import/override and market trend windows and filters.');

run("switchMode('farm'); setGathering(['Herbalism']); farmView='zones'; $('search').value=''; $('sales').value=0; $('minScore').value=0; render()");
assert.equal(elements.zonePanel.hidden,false);assert.equal(elements.standardResults.hidden,true);assert.ok(elements.zoneCards.children.length>0);
assert.ok(run("rankZones([{id:248821,category:'Herbalism',name:'Demonsage',score:80,target:1000}],{skills:{Herbalism:299}}).length===0"));
assert.equal(run("rankZones([{id:248821,category:'Herbalism',name:'Demonsage',score:80,target:1000}],{skills:{Herbalism:300}})[0].name"),'Mount Hyjal');
assert.equal(run("rankZones([{id:10620,category:'Mining',name:'Thorium Ore',score:80,target:1000}],{skills:{Mining:300},query:'Hyjal'})[0].targets.length"),1);
assert.equal(run("rankZones([{id:10620,category:'Mining',name:'Thorium Ore',score:80,target:1000}],{skills:{Mining:300},query:'Hyjal'})[0].score"),48);
run("farmView='materials';render()");assert.equal(elements.standardResults.hidden,false);assert.equal(elements.zonePanel.hidden,true);
console.log('Zone Advisor tests passed');

const darkIronTest="rankZones([{id:11370,category:'Mining',name:'Dark Iron Ore',score:80,target:1000}],{skills:{Mining:230}})";
assert.deepEqual(Array.from(run(darkIronTest),z=>z.name),['Burning Steppes','Searing Gorge']);
assert.equal(run(darkIronTest.replace('Mining:230','Mining:229')).length,0);
assert.equal(run(darkIronTest+'[0].targets[0].nodes[0].node'),'Dark Iron Deposit');
run("market.items.push({id:11370,name:'Dark Iron Ore',minp:5000,mkt:5000,sold_per_day:50,qty:200,bkey:''});setGathering(['Mining']);farmView='zones';$('search').value='Dark Iron Ore';$('zoneMineSkill').value=230;render()");
assert.equal(elements.zoneCards.children.length,2);
run("$('zoneMineSkill').value=229;render()");assert.equal(elements.zoneCards.children.length,0);
console.log('PASS: Dark Iron Ore zone mapping, market search and Mining 230 requirement.');

// Expanded Zone Advisor: all six categories, source attribution and skill/season gates.
assert.equal(run('new Set(ZONE_CATALOG.flatMap(z=>z.resources.map(r=>r.category))).size'),6);
assert.equal(run('new Set(ZONE_CATALOG.map(z=>z.name)).size'),run('ZONE_CATALOG.length'));
assert.ok(run('ZONE_CATALOG.every(z=>z.resources.every(r=>farmCategories.get(r.id)===r.category && (r.source||z.url)))'));
assert.ok(run("ZONE_CATALOG.every(z=>z.resources.filter(r=>!['Herbalism','Mining'].includes(r.category)).every(r=>r.spots==null))"));
const zoneTest=(id,category,skills={},other={})=>run('rankZones('+JSON.stringify([{id,category,name:'Test',score:80,target:1000}])+','+JSON.stringify({skills,...other})+')');
assert.ok(zoneTest(248825,'Skinning',{Skinning:300}).some(z=>z.name==='Mount Hyjal'));
assert.equal(zoneTest(248825,'Skinning',{Skinning:200}).length,0);
assert.ok(zoneTest(251524,'Fishing',{Fishing:55}).some(z=>z.name==='Redridge Mountains'));
assert.equal(zoneTest(251524,'Fishing',{Fishing:54}).length,0);
assert.equal(zoneTest(13893,'Fishing',{Fishing:300}).length,0);
assert.ok(zoneTest(13893,'Fishing',{Fishing:330}).some(z=>z.name==='Azshara'));
assert.equal(zoneTest(13755,'Fishing',{Fishing:300}).length,0);
assert.ok(zoneTest(13755,'Fishing',{Fishing:300},{includeConditional:true}).length>0);
assert.ok(zoneTest(4306,'Cloth / mobs').some(z=>z.name==='Arathi Highlands'));
assert.ok(zoneTest(7068,'Elementals / mobs').some(z=>z.name==='Searing Gorge'));
run("market.items.push({id:251524,name:'Whimsyfin',minp:5000,mkt:5000,sold_per_day:50,qty:200,bkey:''});setGathering(['Fishing']);$('search').value='Whimsyfin';$('zoneFishSkill').value=55;render()");
assert.equal(elements.zoneCards.children.length,1);
run("$('zoneFishSkill').value=54;render()");
assert.equal(elements.zoneCards.children.length,0);
run("setGathering(['Skinning']);$('search').value='Rugged Leather';$('zoneSkinSkill').value=300;render()");
assert.ok(elements.zoneCards.children.length>0);
run("setGathering(['Cloth / mobs']);$('search').value='Silk Cloth';render()");
assert.ok(elements.zoneCards.children.length>0);
console.log('PASS: All six Zone Advisor categories, skills, seasonal catches, market joins and sources.');

// Farming intelligence: stock pressure is separate from historical demand.
const signal=(sales,qty,fields,rows,raw={})=>run('farmingSignals('+JSON.stringify({id:1,sales,qty})+','+JSON.stringify({fields,items:{1:rows}})+','+JSON.stringify(raw)+')');
const windows=(prior,recent)=>[...Array(7).fill(prior),...Array(7).fill(recent),[999,999,999]];
let sig=signal(20,40,['mkt','qty','sold_per_day'],windows([100,100,10],[120,70,20]));
assert.equal(sig.pressure,'Low');assert.equal(sig.days,2);assert.equal(sig.demand,'Sales rising');assert.equal(sig.salesTrend,100);
sig=signal(20,80,['mkt','qty'],windows([100,100],[120,70]));
assert.equal(sig.pressure,'Moderate');assert.equal(sig.demand,'Price/supply signal');assert.equal(sig.salesTrend,null);
sig=signal(20,200,['mkt','qty'],windows([100,100],[120,110]));
assert.equal(sig.pressure,'High');assert.equal(sig.demand,null);
assert.equal(signal(0,200,[],[]).pressure,'High');
assert.equal(signal(0,0,[],[]).pressure,'Unknown');
assert.equal(signal(null,30,[],[]).pressure,'Unknown');
assert.equal(signal(10,30,[],[]).pressure,'Low');
assert.equal(signal(10,70,[],[]).pressure,'Moderate');
assert.equal(signal(10,71,[],[]).pressure,'High');
assert.equal(signal(30,40,['mkt'],windows([100],[200]),{chg24:30}).demand,null);
assert.equal(signal(30,40,['mkt','qty','sold_per_day'],windows([100,100,20],[120,70,10])).demand,null);
assert.equal(signal(30,40,['mkt','qty'],[[100,100],[120,70]]).demand,null);
const brief=run("buildFarmBriefing([{id:11370,name:'Dark Iron Ore',category:'Mining',score:90,target:1000,sales:20,qty:200},{id:10620,name:'Thorium Ore',category:'Mining',score:80,target:900,sales:20,qty:20}],null,[],{skills:{Mining:300}})");
assert.equal(brief.saturated.length,1);assert.equal(brief.targets.length,1);assert.equal(brief.targets[0].id,10620);assert.ok(brief.zones.every(z=>z.targets.every(t=>t.id!==11370)));
run("setGathering(['Mining']);$('search').value='';$('zoneMineSkill').value=300;$('sales').value=0;$('minScore').value=0;farmView='briefing';render()");
assert.equal(elements.briefingPanel.hidden,false);assert.equal(elements.farmLocationFilters.hidden,false);assert.equal(elements.standardResults.hidden,true);assert.equal(elements.briefingFocus.children.length,2);
assert.ok(elements.briefingStatus.textContent.includes('DEMO DATA'));
run("$('zoneMineSkill').value=0;render()");
assert.ok(elements.briefingStatus.textContent.includes('0 suitable mapped zones'));
elements.briefingOpenZones.onclick();assert.equal(elements.zonePanel.hidden,false);assert.equal(elements.briefingPanel.hidden,true);
run("switchMode('flip')");assert.equal(elements.farmLocationFilters.hidden,true);assert.equal(elements.briefingPanel.hidden,true);
console.log('PASS: Briefing, supply thresholds, direct/proxy trend detection, incomplete history, focus exclusions and shared filters.');
