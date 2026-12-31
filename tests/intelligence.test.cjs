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
vm.runInContext(fs.readFileSync('assets/intelligence.js','utf8')+'\n'+fs.readFileSync('assets/app.js','utf8'),ctx);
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
elements.gatherHerbalism.onclick();assert.equal(elements.count.textContent,'1');
elements.gatherMining.onclick();assert.equal(elements.count.textContent,'3');assert.equal(run('selectedGathering.size'),2);
assert.equal(storage.get('404MarketScanner.gathering.v1'),'["Herbalism","Mining"]');
elements.gatherMining.onclick();assert.equal(elements.count.textContent,'1');
elements.allGathering.onclick();assert.ok(Number(elements.count.textContent)>=5);
elements.myGathering.onclick();assert.equal(elements.count.textContent,'3');
elements.gatherMining.onclick();assert.equal(elements.count.textContent,'1');
run('setRate(13463,40);render()');assert.equal(run('farmExport[0].gph'),106400);assert.equal(run('farmExport[0].id'),13463);
assert.ok(storage.has('404MarketScanner.farmRates.v1'));
run("demo=false");assert.equal(run('getRate(13463)'),null);run("demo=true");
elements.minScore.value='100';run('render()');assert.equal(elements.count.textContent,'0');
run("switchMode('craft')");assert.equal(elements.professionLabel.hidden,false);assert.equal(elements.farmCategoryLabel.hidden,true);assert.equal(elements.profit.value,.2);
run("switchMode('flip')");assert.equal(Number(elements.profit.value),.05);assert.equal(Number(elements.minScore.value),0);
run("switchMode('farm')");assert.equal(elements.minScore.value,'100');assert.equal(run('selectedGathering.has("Herbalism")'),true);assert.equal(run('selectedProfessions.size'),0);
console.log('PASS: Score components, recovery penalty, farm catalog, fee, hourly estimates, market-specific rate persistence, category and score filters, independent tab filters.');
