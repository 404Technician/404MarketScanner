
'use strict';
const API='https://umbralmarket.com/api/forever/v1', HOUR=3600000, $=id=>document.getElementById(id);
let market=null, history=null, recipes=[], mode='flip', demo=false, busy=false, historyError=false, recipeError=false;
const memory=new Map();
const PROFESSIONS=['alchemy','blacksmithing','cooking','enchanting','engineering','first-aid','fishing','herbalism','leatherworking','mining','skinning','tailoring'];
const MY_PROFESSIONS=['tailoring','enchanting','engineering','mining','herbalism'];
let selectedProfessions=new Set();
try{const saved=JSON.parse(localStorage.getItem('404MarketScanner.professions')||'[]');if(Array.isArray(saved))selectedProfessions=new Set(saved.filter(p=>PROFESSIONS.includes(p)))}catch{}
function professionName(p){return p.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ')}
function setProfessions(values){selectedProfessions=new Set(values);try{localStorage.setItem('404MarketScanner.professions',JSON.stringify([...selectedProfessions]))}catch{}populateProf();render()}
function db(){return new Promise((resolve,reject)=>{let r=indexedDB.open('404MarketScanner',1);r.onupgradeneeded=()=>r.result.createObjectStore('cache');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function cacheGet(key){if(memory.has(key))return memory.get(key);try{const d=await db();return await new Promise((resolve,reject)=>{const t=d.transaction('cache','readonly'),r=t.objectStore('cache').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);t.oncomplete=()=>d.close()})}catch{return null}}
async function cachePut(key,value){memory.set(key,value);try{const d=await db();await new Promise((resolve,reject)=>{const t=d.transaction('cache','readwrite');t.objectStore('cache').put(value,key);t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error)})}catch{}}
async function api(path,ttl=HOUR){const url=API+path,c=await cacheGet(url);if(c&&Date.now()-c.time<ttl)return c.data;const r=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('API HTTP '+r.status);const data=await r.json();await cachePut(url,{time:Date.now(),data});return data}
function status(s,bad=false){$('status').textContent=s;$('status').classList.toggle('error',bad)}
function lock(on){busy=on;for(const id of ['markets','region','realm','faction','demo'])$(id).disabled=on;$('scan').disabled=on||!$('realm').value}
function reset(){market=null;history=null;recipes=[];demo=false;historyError=false;recipeError=false;render()}
function money(n){if(!Number.isFinite(n))return '—';const v=Math.round(n);return (v<0?'−':'')+Math.floor(Math.abs(v)/10000)+'g '+Math.floor(Math.abs(v)%10000/100)+'s '+Math.abs(v)%100+'c'}
function positive(v){return typeof v==='number'&&Number.isFinite(v)&&v>0}
function median(values){if(!values.length)return null;const arr=[...values].sort((a,b)=>a-b),mid=Math.floor(arr.length/2);return arr.length%2?arr[mid]:(arr[mid-1]+arr[mid])/2}
function rowsOf(data){if(!Array.isArray(data?.fields)||!Array.isArray(data?.rows))throw Error('Unexpected market response');return data.rows.map(row=>Object.fromEntries(data.fields.map((k,i)=>[k,row[i]])))}
function historicPrices(id){if(!history)return [];const idx=history.fields.indexOf('mkt');if(idx<0)return [];const points=history.items[String(id)]||[];return points.slice(-15,-1).filter(Boolean).map(r=>r[idx]).filter(positive)}
function historicalValue(id){return median(historicPrices(id))}
function computeFlips(items,cut,strategy='both'){
  return items.filter(i=>!i.bkey&&positive(i.minp)&&positive(i.mkt)).flatMap(i=>{
    const histPrices=historicPrices(i.id),hist=median(histPrices),cost=i.minp;
    const spreadTarget=Math.floor(Math.min(i.mkt,hist??i.mkt));
    const recoveryTarget=histPrices.length>=5?Math.floor(hist*.90):0;
    const make=(target,kind)=>{
      const profit=target*(1-cut)-cost;
      return {id:i.id,name:i.name,cost,target,profit,roi:profit/cost*100,sales:i.sold_per_day,qty:i.qty,kind,current:i.mkt,note:(kind==='recovery'?'Historical recovery (speculative)':'Current market spread')+' · Market: '+money(i.mkt)+(hist?' · 14-day median: '+money(hist)+' ('+histPrices.length+' days)':' · No price history')};
    };
    const spread=make(spreadTarget,'spread'),recovery=make(recoveryTarget,'recovery');
    if(strategy==='spread')return [spread];
    if(strategy==='recovery')return recoveryTarget>spreadTarget?[recovery]:[];
    // Keep distinct practical opportunities, and use the speculative target only when the present spread does not meet the minimum thresholds.
    return recoveryTarget>spreadTarget?[spread,recovery]:[spread];
  });
}
function computeCraft(items,cut){const byId=new Map(items.filter(i=>!i.bkey&&positive(i.minp)).map(i=>[Number(i.id),i]));return recipes.flatMap(r=>{const output=byId.get(Number(r.product));if(!output||!positive(r.qty)||!Array.isArray(r.reagents)||!r.reagents.length)return [];let cost=0,details=[],inputs=[];for(const [id,q] of r.reagents){const i=byId.get(Number(id));if(!i||!positive(q)||!positive(i.mkt)||!Number.isFinite(i.qty)||i.qty<q)return [];cost+=i.mkt*q;details.push(q+' × '+i.name);inputs.push({id:i.id,name:i.name,qty:q,price:i.mkt,available:i.qty})}if(!positive(cost))return [];const target=output.minp*r.qty,profit=target*(1-cut)-cost;return [{id:output.id,name:r.name,cost,target,profit,roi:profit/cost*100,sales:output.sold_per_day,qty:output.qty,profession:r.profession,outputQty:r.qty,current:output.mkt||output.minp,kind:'craft',inputs,note:details.join(' · ')+' · Output: '+r.qty}]})}
function el(tag,content){const e=document.createElement(tag);e.textContent=content;return e}
// Keep gathering selections independent of the crafting professions.
const GATHERING_FILTERS={gatherHerbalism:'Herbalism',gatherMining:'Mining',gatherSkinning:'Skinning',gatherFishing:'Fishing',gatherCloth:'Cloth / mobs',gatherElementals:'Elementals / mobs'};
const gatheringCategories=Object.values(GATHERING_FILTERS), myGathering=['Herbalism','Mining'];
let selectedGathering=new Set();
try{const saved=JSON.parse(localStorage.getItem('404MarketScanner.gathering.v1')||'[]');if(Array.isArray(saved))selectedGathering=new Set(saved.filter(v=>gatheringCategories.includes(v)))}catch{}
function updateGatheringButtons(){
  for(const [id,category] of Object.entries(GATHERING_FILTERS))$(id).setAttribute('aria-pressed',String(selectedGathering.has(category)));
  $('allGathering').setAttribute('aria-pressed',String(!selectedGathering.size));
  $('myGathering').setAttribute('aria-pressed',String(selectedGathering.size===myGathering.length&&myGathering.every(v=>selectedGathering.has(v))));
  $('gatheringStatus').textContent=selectedGathering.size?selectedGathering.size+' selected':'Showing all farming categories';
}
function setGathering(values){
  selectedGathering=new Set([...values].filter(v=>gatheringCategories.includes(v)));
  if(selectedGathering.size===gatheringCategories.length)selectedGathering.clear();
  try{localStorage.setItem('404MarketScanner.gathering.v1',JSON.stringify([...selectedGathering]))}catch{}
  updateGatheringButtons();render()
}
function toggleGathering(category){const next=new Set(selectedGathering);next.has(category)?next.delete(category):next.add(category);setGathering(next)}
const modeFilters={flip:{profit:.05,roi:10,sales:1,minScore:0,sort:'score'},craft:{profit:.2,roi:15,sales:1,minScore:0,sort:'score'},farm:{profit:0,roi:0,sales:1,minScore:0,sort:'score'}};
const sortOptions={flip:[['score','Smart Opportunity Score'],['profit','Net profit'],['roi','ROI'],['sales','Est. sales/day']],craft:[['score','Smart Opportunity Score'],['profit','Net profit'],['roi','ROI'],['sales','Est. sales/day']],farm:[['score','Farm Market Score'],['target','Net value / unit'],['gph','Estimated gold / hour'],['sales','Est. sales/day']]};
let farmRates={}, farmExport=[], farmView="materials";
try{const saved=JSON.parse(localStorage.getItem('404MarketScanner.farmRates.v1')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))farmRates=saved}catch{}
function scope(){return demo?'demo':[$('region').value,$('realm').value,$('faction').value].join(':')}
function rateKey(id){return scope()+':'+id}
function getRate(id){const n=farmRates[rateKey(id)];return positive(n)?n:null}
function setRate(id,value){const n=Number(value),key=rateKey(id);if(positive(n)&&n<=100000)farmRates[key]=n;else delete farmRates[key];try{localStorage.setItem('404MarketScanner.farmRates.v1',JSON.stringify(farmRates))}catch{}}
function switchMode(next){
  if(mode===next)return;
  if(modeFilters[mode])for(const id of ['profit','roi','sales','minScore','sort'])modeFilters[mode][id]=$(id).value;
  mode=next;
  if(modeFilters[mode]){ $('sort').replaceChildren(...sortOptions[mode].map(([value,label])=>new Option(label,value)));
  for(const id of ['profit','roi','sales','minScore','sort'])$(id).value=modeFilters[mode][id];}render()
}
function visible(id,show){const node=$(id);node.hidden=!show;node.style.display=show?'':'none'}
function itemLink(i){const link=el('a',i.name);link.href='https://umbralmarket.com/forever/item/'+encodeURIComponent(i.id);link.target='_blank';link.rel='noopener';return link}
function scoreCell(i){
  const td=el('td','');td.className='score-cell';td.dataset.level=i.score>=70?'high':i.score>=45?'medium':'low';
  const d=document.createElement('details');d.className='score-detail';d.append(el('summary',i.score+'/100'));
  const box=el('div','');box.className='score-breakdown';
  box.append(el('strong',i.scoring.confidence+' data confidence · '+i.scoring.risk+' market risk'));
  for(const [name,weight,value] of i.scoring.components){const line=el('div','');line.className='score-factor';line.append(el('span',name),el('b',Math.round(weight*value)+'/'+weight));box.append(line)}
  box.append(el('small',i.scoring.history.days+' historical days · '+(i.scoring.daysSupply===null?'Supply pressure unknown':i.scoring.daysSupply.toFixed(1)+' est. days of supply')));
  box.append(el('small','Data factor: '+Math.round((.65+.35*i.scoring.coverage)*100)+'%'+(i.kind==='recovery'?' · Recovery factor: 80%':'')));
  d.append(box);td.append(d);td.append(el('small',i.scoring.risk+' risk'));return td
}
function render(){
  const isCraft=mode==='craft',isFarm=mode==='farm';
  for(const id of ['flip','craft','farm','plan','watch','disenchant','vendor','trends']){$(id).classList.toggle('active',mode===id);$(id).setAttribute('aria-pressed',String(mode===id))}
  const standard=!!modeFilters[mode],showZones=isFarm&&farmView==='zones',showBriefing=isFarm&&farmView==='briefing',showLocations=showZones||showBriefing;
  visible('farmNav',isFarm);visible('zonePanel',showZones);visible('briefingPanel',showBriefing);visible('farmLocationFilters',showLocations);visible('zoneSortLabel',showZones);visible('standardFilters',standard);for(const id of ['standardMetrics','standardResults'])visible(id,standard&&!showLocations);
  $('farmMaterials').setAttribute('aria-pressed',String(isFarm&&!showLocations));$('farmZones').setAttribute('aria-pressed',String(showZones));$('farmBriefing').setAttribute('aria-pressed',String(showBriefing));visible('standardSortLabel',!showLocations);
  visible('plannerPanel',mode==='plan');visible('watchPanel',mode==='watch');for(const id of ['disenchant','vendor','trends'])visible(id+'Panel',mode===id);
  if(mode==='plan'){renderPlanner();return}if(mode==='watch'){renderWatch();return}if(mode==='disenchant'){renderDisenchant();return}if(mode==='vendor'){renderVendor();return}if(mode==='trends'){renderTrends();return}
  visible('flipStrategyLabel',mode==='flip');visible('relaxFilters',mode==='flip');visible('professionLabel',isCraft);
  for(const id of ['budgetLabel','profitLabel','roiLabel'])visible(id,!isFarm);
  for(const id of ['farmCategoryLabel','farmValueLabel'])visible(id,isFarm);visible('farmTools',isFarm&&!showLocations);
  $('filterInfo').textContent='';$('exportFarm').disabled=true;farmExport=[];
  $('method').textContent=isFarm?'Farming: curated raw materials only. Net unit value uses the lower of the current lowest price and historical median (when at least five days exist), less AH cut. Enter your own gathered units/hour to estimate gold/hour if every unit sells. Market score ranks sale potential, not gathering difficulty.':'';
  if(!isFarm)$('method').textContent=isCraft?'Crafting: current lowest output buyout × output quantity, less AH cut and reagent costs at current market value. Profit is per craft; sales estimates are per output unit.':'Flipping: current spread uses the conservative market value; historical recovery uses 90% of the recent historical median (at least five days of data). Historical recovery requires a future price rebound and is more speculative. Profit is per unit.';
  $('bestLabel').textContent=isFarm?'Best net value / unit':'Best estimated profit';
  const head=$('head'),body=$('results');head.replaceChildren();body.replaceChildren();
  const tr=document.createElement('tr');
  for(const h of isFarm?['Material','Category','Net value / unit','Est. sales/day','Units listed','Units/hour (your estimate)','Est. gold/hour','Market score']:['Item / recipe',isCraft?'Craft cost':'Buy / unit',isCraft?'Gross output':'Target resale','Net profit','ROI','Est. sales/day','Units listed','Smart score'])tr.append(el('th',h));head.append(tr);
  $('fresh').textContent=market?(demo?'DEMO DATA':new Date(market.ts*1000).toLocaleString()):'Not loaded';$('count').textContent='—';$('best').textContent='—';$('limit').textContent='';$('empty').hidden=false;
  if(!market){$('empty').textContent='Run a scan to find opportunities.';if(showZones)renderZoneAdvisor([]);if(showBriefing)renderFarmBriefing([]);return}
  const cut=Math.min(100,Math.max(0,Number($('fee').value)||0))/100,items=market.items;
  const budget=Math.max(0,Number($('budget').value)||0)*10000,query=$('search').value.toLowerCase(),minProfit=Math.max(0,Number($('profit').value)||0)*10000,minRoi=Math.max(0,Number($('roi').value)||0),minSales=Math.max(0,Number($('sales').value)||0),minScore=Math.min(100,Math.max(0,Number($('minScore').value)||0)),minValue=Math.max(0,Number($('farmValue').value)||0)*10000;
  const candidates=isFarm?computeFarming(items,cut):isCraft?computeCraft(items,cut):computeFlips(items,cut,$('flipStrategy').value);
  const profitable=candidates.filter(i=>isFarm?i.target>0:i.profit>0);
  let list=profitable.filter(i=>(minSales===0||Number.isFinite(i.sales)&&i.sales>=minSales)&&i.name.toLowerCase().includes(query)&&(isFarm?i.target>=minValue&&(!selectedGathering.size||selectedGathering.has(i.category)):(!budget||i.cost<=budget)&&i.profit>=minProfit&&i.roi>=minRoi&&(!isCraft||!selectedProfessions.size||selectedProfessions.has(i.profession))));
  for(const i of list){i.scoring=smartScore(i,historicPrices(i.id),i.current);i.score=i.scoring.score;if(isFarm){i.rate=getRate(i.id);i.gph=farmEstimate(i.target,i.rate)}}
  list=list.filter(i=>i.score>=minScore);
  if(showZones){renderZoneAdvisor(list);return}
  if(showBriefing){renderFarmBriefing(list);return}
  if(mode==='flip'){const byId=new Map();for(const i of list){if(!byId.has(i.id)||i.kind==='spread')byId.set(i.id,i)}list=[...byId.values()]}
  const total=mode==='flip'?new Set(profitable.map(i=>i.id)).size:profitable.length;
  $('filterInfo').textContent=total.toLocaleString()+(isFarm?' listed catalog materials':' potentially profitable '+(isCraft?'recipes':'items'))+' before filters · '+list.length.toLocaleString()+' match current filters'+(historyError?' · Historical data unavailable':'')+'.';
  const sort=$('sort').value;list.sort((a,b)=>(b[sort]??-1)-(a[sort]??-1)||b.score-a.score||String(a.name).localeCompare(String(b.name)));$('count').textContent=list.length.toLocaleString();$('best').textContent=list.length?money(list.reduce((max,i)=>Math.max(max,isFarm?i.target:i.profit),0)):'—';
  if(isFarm){farmExport=list;$('exportFarm').disabled=!list.length}
  for(const i of list.slice(0,150)){
    const row=document.createElement('tr'),cell=document.createElement('td');cell.append(itemLink(i),watchButton(i),el('small',(i.profession?i.profession+' · ':'')+i.note));row.append(cell);
    const sales=Number.isFinite(i.sales)?i.sales.toFixed(1):'Unknown';
    if(isFarm){
      for(const v of [i.category,money(i.target),sales,i.qty??'—'])row.append(el('td',v));row.children[2].className='positive';
      const rateCell=el('td',''),rate=document.createElement('input');rate.type='number';rate.min='0';rate.max='100000';rate.step='any';rate.placeholder='Not measured';rate.value=i.rate??'';rate.setAttribute('aria-label','Estimated units/hour for '+i.name);rate.className='farm-rate';
      rate.onchange=()=>{setRate(i.id,rate.value);render()};rateCell.append(rate);row.append(rateCell,el('td',i.gph!==null?money(i.gph):'—'));
    }else{
      for(const v of [money(i.cost),money(i.target),money(i.profit),i.roi.toFixed(1)+'%',sales,i.qty??'—'])row.append(el('td',v));row.children[3].className='positive';
    }
    row.append(scoreCell(i));body.append(row)
  }
  $('empty').hidden=list.length>0;
  $('empty').textContent=isFarm?'No catalog materials match. Try another category, lower minimum sales or score, or scan a different market.':isCraft&&recipeError?'Crafting data unavailable. Try again later.':mode==='flip'&&profitable.length?'No matches with current filters. Try Show more flips or check your search and maximum cost.':mode==='flip'?'No positive estimated flips for this strategy after the AH cut. Try All opportunities or scan later.':'No profitable matches. Adjust the filters or choose a different market.';
  $('limit').textContent=list.length>150?'Showing first 150 of '+list.length+' matching opportunities.':list.length+' matching opportunities.';
}
function zoneOptions(){
  defaultsOnce('zones',{zoneHerbSkill:300,zoneMineSkill:300,zoneSkinSkill:300,zoneFishSkill:300});
  const skill=(id,max=300)=>Math.min(max,Math.max(0,Number($(id).value)||0));
  return {skills:{Herbalism:skill('zoneHerbSkill'),Mining:skill('zoneMineSkill'),Skinning:skill('zoneSkinSkill'),Fishing:skill('zoneFishSkill',425)},includeConditional:$('zoneSeasonal').checked,continent:$('zoneContinent').value,query:$('zoneSearch').value.trim(),sort:$('zoneSort').value};
}
function renderZoneAdvisor(materials){
  const cards=$('zoneCards');cards.replaceChildren();
  const options=zoneOptions();
  const rows=market?rankZones(materials,options):[];
  $('zoneInfo').textContent=market?(demo?'DEMO DATA · ':'')+rows.length+' of '+ZONE_CATALOG.length+' starter zones match · AH cut '+(sharedCut()*100).toFixed(1)+'%':'No market loaded.';
  $('zoneEmpty').hidden=rows.length>0;
  $('zoneEmpty').textContent=!market?'Run a scan to rank zones.':'No mapped materials match. Select a gathering category, check skills, or relax the material filters.';
  for(const z of rows){
    const card=el('article','');card.className='panel zone-card';
    const header=el('div','');header.className='section-title';const label=el('div','');label.append(el('h2',z.name),el('small',z.continent));const score=el('strong',z.score+'/100');score.className='zone-score';header.append(label,score);card.append(header);
    const summary=el('p',z.targets.length+' matching materials · '+[...new Set(z.targets.map(t=>t.category))].join(' + '));card.append(summary);
    const list=el('div','');list.className='zone-targets';
    for(const t of z.targets){
      const line=el('div','');line.className='zone-target';
      const left=el('div','');left.append(itemLink(t),watchButton(t));
      for(const n of t.nodes){
        const desc=n.spots!=null?(n.node||n.category)+' '+n.skill+' · '+n.spots+' recorded spots':n.node+(n.category==='Skinning'?' · Skinning '+n.skill+'+ (suggested)':n.category==='Fishing'?' · Fishing '+n.skill+'+ (effective)':' · No profession needed')+(n.note?' · '+n.note:'');
        const detail=el('small',desc);
        if(n.source){const a=el('a',' · Source');a.href=n.source;a.target='_blank';a.rel='noopener';detail.append(a)}
        left.append(detail);
      }
      const right=el('div','');right.className='zone-value';const value=el('strong',money(t.target));value.className='positive';right.append(value,el('small',t.score+'/100 · '+(Number.isFinite(t.sales)?t.sales.toFixed(1)+' est. sales/day':'Sales unknown')));line.append(left,right);list.append(line);
    }
    card.append(list);if(z.url){const source=el('a','Herb / ore zone source');source.href=z.url;source.target='_blank';source.rel='noopener';source.className='zone-source';card.append(source)}cards.append(card);
  }
}
function renderFarmBriefing(materials){
  const focus=$('briefingFocus'),rising=$('risingList'),saturated=$('saturationList');
  for(const e of [focus,rising,saturated])e.replaceChildren();
  const options=zoneOptions();
  if(!market){$('briefingStatus').textContent='Run a scan to get your daily briefing.';$('risingStatus').textContent='No market loaded.';$('saturationStatus').textContent='No market loaded.';return}
  const b=buildFarmBriefing(materials,history,market.items,options);
  const label=demo?'DEMO DATA · ':new Date(market.ts*1000).toLocaleString()+' · ';
  $('briefingStatus').textContent=label+b.total+' filtered materials · '+b.zones.length+' suitable mapped zones · '+b.unknown+' unknown stock pressure';
  const makeRow=(m,detail,side)=>{
    const row=el('div','');row.className='brief-row';
    const left=el('div','');left.append(itemLink(m),watchButton(m),el('small',m.category+' · '+detail));
    const right=el('strong',side);row.append(left,right);return row;
  };
  const days=m=>m.signal.days===null?'No estimated sales':m.signal.days.toFixed(1)+' days of stock';
  const pct=n=>n===null?'unavailable':(n>=0?'+':'')+n.toFixed(1)+'%';
  const zone=el('div','');zone.className='brief-hero';
  zone.append(el('small','Recommended zone'),el('h3',b.zones[0]?.name||'No suitable zone'));
  if(b.zones.length){
    const top=b.zones[0];zone.append(el('strong',top.score+'/100'),el('p',top.targets.slice(0,3).map(m=>m.name).join(' · ')));
    if(b.zones.length>1)zone.append(el('small','Alternatives: '+b.zones.slice(1,3).map(z=>z.name+' ('+z.score+')').join(' · ')));
  }else zone.append(el('p','No mapped materials with known low/moderate pressure match your filters. Check skills and market data.'));
  const targets=el('div','');targets.className='brief-list';
  targets.append(el('h3','Top materials to focus on'));
  for(const m of b.targets.slice(0,5))targets.append(makeRow(m,days(m)+' · '+m.locations.slice(0,3).join(', '),money(m.target)+' · '+m.score+'/100'));
  if(!b.targets.length)targets.append(el('p','No suitable mapped materials.'));
  focus.append(zone,targets);
  $('risingStatus').textContent=b.rising.length+' qualifying signals · '+b.trendCovered+'/'+b.total+' with comparable history'+(!history?' · History unavailable':'')+'. Showing up to 12.';
  for(const m of b.rising.slice(0,12)){
    const sig=m.signal;const detail=sig.demand+' · Price '+pct(sig.price)+' · Stock '+pct(sig.supply)+' · '+days(m);
    rising.append(makeRow(m,detail,sig.salesTrend!==null?pct(sig.salesTrend)+' sales':pct(sig.price)+' price'));
  }
  if(!b.rising.length)rising.append(el('p','No qualifying rising-demand signals. Missing history is not treated as zero change.'));
  $('saturationStatus').textContent=b.saturated.length+' high-pressure materials · '+b.unknown+' unknown. Showing up to 12.';
  for(const m of b.saturated.slice(0,12)){
    const row=makeRow(m,(m.qty??'—')+' listed · '+m.sales.toFixed(1)+' est. sales/day',days(m));row.className+=' pressure-high';saturated.append(row);
  }
  if(!b.saturated.length)saturated.append(el('p','No high-pressure materials match your filters.'));
}
$('farmBriefing').onclick=()=>{farmView='briefing';render()};
$('briefingOpenZones').onclick=()=>{farmView='zones';render()};
$('farmMaterials').onclick=()=>{farmView='materials';render()};
$('farmZones').onclick=()=>{farmView='zones';render()};
for(const id of ['zoneHerbSkill','zoneMineSkill','zoneSkinSkill','zoneFishSkill','zoneSeasonal','zoneContinent','zoneSearch','zoneSort'])$(id).addEventListener('input',render);
function exportFarm(){
  if(!market||mode!=='farm'||!farmExport.length)return;
  const cut=Math.min(100,Math.max(0,Number($('fee').value)||0))/100;
  const data={schema:'404MarketScanner.farm-targets.v1',source:'Umbral Market',demo,createdAt:new Date().toISOString(),market:demo?null:{region:$('region').value,realm:$('realm').value,faction:$('faction').value,snapshotUnix:market.ts},ahCut:cut,currency:'copper',items:farmExport.map(i=>({itemId:Number(i.id),name:i.name,category:i.category,marketScore:i.score,confidence:i.scoring.confidence,estimatedSalesPerDay:i.sales??null,netUnitCopper:i.target,assumedUnitsPerHour:i.rate,estimatedNetCopperPerHour:i.gph}))};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='404MarketScanner-farm-targets.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function populateProf(){
  const chips=$('professionChips');chips.replaceChildren();
  for(const name of PROFESSIONS){const button=el('button',professionName(name));button.type='button';button.className='profession-chip';button.setAttribute('aria-pressed',String(selectedProfessions.has(name)));button.onclick=()=>{const next=new Set(selectedProfessions);next.has(name)?next.delete(name):next.add(name);setProfessions(next)};chips.append(button)}
  $('allProfessions').setAttribute('aria-pressed',String(selectedProfessions.size===0));
  $('myProfessions').setAttribute('aria-pressed',String(MY_PROFESSIONS.length===selectedProfessions.size&&MY_PROFESSIONS.every(p=>selectedProfessions.has(p))));
  $('professionStatus').textContent=selectedProfessions.size?selectedProfessions.size+' selected':'Showing all professions';
}
async function loadMarkets(){if(busy)return;lock(true);reset();$('realm').replaceChildren(new Option('Loading…',''));status('Fetching realm types…');try{const data=await api('/houses?region='+$('region').value);if(!Array.isArray(data.sets))throw Error('Unexpected houses response');$('realm').replaceChildren(new Option('Choose realm',''));for(const s of data.sets.filter(s=>!s.empty))$('realm').add(new Option(s.label,s.set));status('Choose the realm type and faction, then scan.')}catch(e){$('realm').replaceChildren(new Option('Unavailable',''));status('Could not load markets: '+e.message+'. Check your connection or try the demo.',true)}finally{lock(false)}}
async function scan(){if(busy||!$('realm').value)return;lock(true);reset();status('Loading market prices…');try{const region=$('region').value,set=$('realm').value,faction=$('faction').value;const data=await api('/items?'+new URLSearchParams({region,set,faction}));market={items:rowsOf(data),ts:data.ts};status('Loading historical prices and recipes…');const results=await Promise.allSettled([api('/history?'+new URLSearchParams({region,house:data.house})),api('/recipes')]);historyError=results[0].status!=='fulfilled'||!Array.isArray(results[0].value?.fields)||!results[0].value?.items;history=historyError?null:results[0].value;recipeError=results[1].status!=='fulfilled'||!Array.isArray(results[1].value?.recipes);recipes=recipeError?[]:results[1].value.recipes;populateProf();render();const notes=[];if(historyError)notes.push('history unavailable');if(recipeError)notes.push('recipes unavailable');if(Date.now()-market.ts*1000>2*HOUR)notes.push('snapshot older than 2 hours');status('Loaded '+market.items.length.toLocaleString()+' item rows'+(notes.length?' · '+notes.join(' · '):'')+'. Responses cached locally for up to one hour.',notes.length>0)}catch(e){reset();status('Scan failed: '+e.message+'. Check your connection or try the demo.',true)}finally{lock(false)}}
function loadDemo(){if(busy)return;demo=true;historyError=false;recipeError=false;const item=(id,name,minp,mkt,sold_per_day,qty)=>({id,name,minp,mkt,sold_per_day,qty,bkey:''});market={ts:Math.floor(Date.now()/1000),items:[{...item(4306,'Silk Cloth',700,1200,250,800),chg24:21.5,cls:7},item(4338,'Mageweave Cloth',1000,1500,100,500),item(4339,'Bolt of Mageweave',10000,10500,22,55),{...item(12365,'Dense Stone',800,1600,80,400),chg24:-19,cls:7},item(12359,'Thorium Bar',8000,8900,75,140),item(13463,'Dreamfoil',2800,3200,85,180),item(10620,'Thorium Ore',2900,3100,120,240),item(13468,'Black Lotus',42000,45000,18,80),item(13465,'Mountain Silversage',3900,4100,90,220),item(13466,'Plaguebloom',4600,4900,110,300),item(248821,'Demonsage',17000,18000,180,400),item(248823,'Marefoil',15000,17000,150,300),item(3858,'Mithril Ore',6500,6700,150,500),item(2770,'Copper Ore',800,900,130,600),item(8170,'Rugged Leather',2050,2300,100,150),{...item(900001,'Demo Green Armor',120,150,10,5),q:2,cls:4,inv:5,ilvl:12},item(10940,'Strange Dust',400,450,40,120),item(10938,'Lesser Magic Essence',700,800,25,60)]};history={fields:['minp','mkt'],items:{13463:[[2800,3200],[2800,3100],[2800,3150],[2800,3200],[2800,3000],[2800,3150],[2800,3200]],10620:[[2900,3100],[2900,3200],[2900,3150],[2900,3100],[2900,3000],[2900,3150],[2900,3100]],4306:[[700,1200],[800,1300],[700,1100]],12365:[[800,1500],[800,1700],[800,1600]],12359:[[8000,14000],[8000,15000],[8000,14000],[8000,13500],[8000,14500],[8000,13000]]}};recipes=[{name:'Bolt of Mageweave',profession:'tailoring',product:4339,qty:1,reagents:[[4338,4]]}];populateProf();render();status('DEMO ONLY — invented prices to demonstrate the scanner, not live Auction House data.')}
let watchlists={},activePlan=null,plannerInitialized=false;
try{const saved=JSON.parse(localStorage.getItem('404MarketScanner.watch.v1')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))watchlists=saved}catch{}
function currentWatch(){return watchlists[scope()]||{}}
function persistWatch(entries){watchlists[scope()]=entries;try{localStorage.setItem('404MarketScanner.watch.v1',JSON.stringify(watchlists))}catch{}}
function toggleWatch(i){
  if(!market)return;const entries={...currentWatch()},id=String(Number(i.id));
  if(!Number.isFinite(Number(i.id)))return;
  if(Object.hasOwn(entries,id))delete entries[id];else{const raw=market.items.find(r=>!r.bkey&&Number(r.id)===Number(i.id));entries[id]={id:Number(i.id),name:raw?.name||i.name,target:null}}
  persistWatch(entries);render()
}
function watchButton(i){const saved=Object.hasOwn(currentWatch(),String(Number(i.id))),b=el('button',saved?'Watching':'Watch');b.type='button';b.className='watch-button';b.setAttribute('aria-pressed',String(saved));b.setAttribute('aria-label',(saved?'Unwatch ':'Watch ')+i.name);b.onclick=()=>toggleWatch(i);return b}
function renderWatch(){
  const body=$('watchRows');body.replaceChildren();const entries=market?Object.values(currentWatch()):[];const items=new Map((market?.items||[]).filter(i=>!i.bkey).map(i=>[Number(i.id),i]));
  $('watchInfo').textContent=market?(demo?'DEMO DATA · ':'')+entries.length+' watched items · Snapshot '+new Date(market.ts*1000).toLocaleString():'No market loaded.';
  $('watchEmpty').hidden=entries.length>0;
  for(const v of entries){
    const raw=items.get(Number(v.id)),hist=historicPrices(v.id),mid=hist.length>=5?median(hist):null,price=positive(raw?.minp)?raw.minp:null;
    const row=el('tr',''),name=el('td','');name.append(itemLink({id:v.id,name:raw?.name||v.name}));row.append(name,el('td',money(price)),el('td',money(mid)));
    const td=el('td',''),input=document.createElement('input');input.type='number';input.min='0';input.step='.01';input.placeholder='Set target';input.value=positive(v.target)?v.target/10000:'';input.setAttribute('aria-label','Maximum buy price for '+v.name);
    input.onchange=()=>{const n=Number(input.value),updated={...currentWatch()};updated[v.id]={...v,target:positive(n)?n*10000:null};persistWatch(updated);renderWatch()};td.append(input);row.append(td);
    const msg=price===null?'Not listed':!positive(v.target)?'No target set':price<=v.target?'Target reached':'Above target';
    const state=el('td',msg);if(msg==='Target reached')state.className='positive';row.append(state);
    const remove=el('td',''),b=el('button','Remove');b.type='button';b.onclick=()=>toggleWatch(v);b.setAttribute('aria-label','Remove '+v.name);remove.append(b);row.append(remove);body.append(row)
  }
}
function numberInput(id){const n=Number($(id).value);return Number.isFinite(n)?Math.max(0,n):0}
function renderPlanner(){
  if(mode!=='plan')return;
  if(!plannerInitialized){for(const [id,value] of Object.entries({planBudget:25,planRoi:10,planProfit:.05,planSales:1,planScore:0}))if($(id).value==='')$(id).value=String(value);plannerInitialized=true}
  const body=$('planRows'),shop=$('planShopping');body.replaceChildren();shop.replaceChildren();activePlan=null;$('copyPlan').disabled=true;
  $('planCost').textContent=$('planGain').textContent=$('planRemaining').textContent='—';$('planEmpty').hidden=false;
  const cut=Math.min(100,numberInput('fee'))/100;
  const craftSetting=selectedProfessions.size?[...selectedProfessions].map(professionName).join(', '):'all professions';
  $('planCraftInfo').textContent='Crafting selection: '+craftSetting+' (change in Crafting tab). AH cut: '+(cut*100).toFixed(1)+'% (change in scanner).';
  if(!market){$('planInfo').textContent='No market loaded.';$('planEmpty').textContent='Run a scan first.';return}
  const budget=numberInput('planBudget')*10000,settings={strategy:$('planStrategy').value,minProfit:numberInput('planProfit')*10000,minRoi:numberInput('planRoi'),minSales:numberInput('planSales'),minScore:Math.min(100,numberInput('planScore')),allowHigh:$('planHigh').checked===true};
  const candidates=plannerCandidates(market.items,cut,settings);activePlan=makeGoldPlan(candidates,budget);
  $('planCost').textContent=money(activePlan.cost);$('planGain').textContent=money(activePlan.profit);$('planRemaining').textContent=money(activePlan.remaining);
  $('planInfo').textContent=(demo?'DEMO DATA · ':'')+candidates.length+' qualifying candidates · '+activePlan.rows.length+' selected (max 20) · Snapshot '+new Date(market.ts*1000).toLocaleString()+' · Estimated, not guaranteed profit.'+(recipeError?' · Recipes unavailable.':'');
  $('planEmpty').hidden=activePlan.rows.length>0;$('planEmpty').textContent='No candidates fit the budget and filters. Try a higher budget or adjust filters.';
  for(const i of activePlan.rows){const row=el('tr',''),first=el('td','');first.append(itemLink(i),watchButton(i),el('small',i.kind==='craft'?i.note:'One unit'));row.append(first);for(const v of [i.kind==='craft'?'Crafting':i.kind==='recovery'?'Historical recovery':'Current spread',money(i.cost),money(i.profit),i.roi.toFixed(1)+'%'])row.append(el('td',v));row.children[3].className='positive';row.append(scoreCell(i));body.append(row)}
  for(const i of activePlan.shopping){const row=el('tr',''),name=el('td','');name.append(itemLink(i));row.append(name,el('td',i.qty),el('td',money(i.cost)));shop.append(row)}
  $('copyPlan').disabled=!activePlan.shopping.length
}
async function copyShoppingList(){
  if(!activePlan?.shopping.length)return;
  const text=(demo?'DEMO DATA — ':'')+'404MarketScanner shopping list\n'+activePlan.shopping.map(i=>i.qty+' × '+i.name+' — '+money(i.cost)).join('\n')+'\nEstimated total: '+money(activePlan.cost);
  try{await navigator.clipboard.writeText(text);$('planInfo').textContent+=' · List copied.'}catch{$('planInfo').textContent+=' · Clipboard unavailable; select the list manually.'}
}
const initializedTools=new Set();
function defaultsOnce(name,defaults){if(initializedTools.has(name))return;for(const [id,value] of Object.entries(defaults))if($(id).value==='')$(id).value=String(value);initializedTools.add(name)}
function sharedCut(){return Math.min(100,numberInput('fee'))/100}
function namedCell(i,note=''){const td=el('td','');td.append(itemLink(i),watchButton(i));if(note)td.append(el('small',note));return td}
function changeCell(n){const td=el('td',Number.isFinite(n)?(n>0?'+':'')+n.toFixed(1)+'%':'—');if(Number.isFinite(n))td.className=n>0?'positive':n<0?'negative':'';return td}
function toolEmpty(id,has,message){$(id).hidden=has;$(id).textContent=message}
function renderDisenchant(){
  if(mode!=='disenchant')return;
  defaultsOnce('de',{deBudget:0,deProfit:.05,deRoi:10});
  const body=$('deRows');body.replaceChildren();if(!market){$('deInfo').textContent='No market loaded.';toolEmpty('deEmpty',false,'Run a scan first.');return}
  const data=computeDisenchant(market.items,sharedCut()),query=$('deSearch').value.toLowerCase(),quality=$('deQuality').value,cls=$('deClass').value,budget=numberInput('deBudget')*10000;
  const list=data.rows.filter(i=>i.profit>0&&i.profit>=numberInput('deProfit')*10000&&i.roi>=numberInput('deRoi')&&(!budget||i.cost<=budget)&&(!quality||Number(quality)===i.q)&&(!cls||Number(cls)===i.cls)&&i.name.toLowerCase().includes(query)&&(!$('deWorst').checked||i.worstProfit>0));
  const sort=$('deSort').value||'profit';list.sort((a,b)=>b[sort]-a[sort]);
  $('deInfo').textContent=(demo?'DEMO DATA · ':'')+data.eligible.toLocaleString()+' gear items in modeled bands · '+data.unpriced.toLocaleString()+' skipped (missing material prices) · '+list.length.toLocaleString()+' profitable matches · Showing up to 150 · AH cut '+(sharedCut()*100).toFixed(1)+'%';
  for(const i of list.slice(0,150)){const row=el('tr','');row.append(namedCell(i,'Item level '+i.ilvl+' · '+({2:'Uncommon',3:'Rare',4:'Epic'}[i.q]||'')));for(const v of [money(i.cost),money(i.expected),money(i.profit),money(i.worstProfit),i.roi.toFixed(1)+'%',i.qty??'—'])row.append(el('td',v));row.children[3].className='positive';row.children[4].className=i.worstProfit>0?'positive':'negative';const td=el('td','');const d=el('details','');d.append(el('summary',i.outcomes.length+' outcome'+(i.outcomes.length===1?'':'s')));for(const o of i.outcomes)d.append(el('small',Math.round(o.p*100)+'% · '+(o.min===o.max?o.min:o.min+'–'+o.max)+' × '+o.name+' @ '+money(o.price)));td.append(d);row.append(td);body.append(row)}
  toolEmpty('deEmpty',list.length>0,'No profitable modeled matches. Adjust filters or scan another market. If material prices are unavailable, no estimate is shown.')
}
let customVendors={};
try{const saved=JSON.parse(localStorage.getItem('404MarketScanner.vendor.v1')||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))customVendors=saved}catch{}
function customVendorKey(){return demo?'demo':'live'}
function customVendorEntries(){return Array.isArray(customVendors[customVendorKey()])?customVendors[customVendorKey()]:[]}
function saveVendorEntries(entries){customVendors[customVendorKey()]=entries;try{localStorage.setItem('404MarketScanner.vendor.v1',JSON.stringify(customVendors))}catch{}}
function findMarketItem(value){const key=String(value).trim();if(!market||!key)return null;const matches=market.items.filter(i=>!i.bkey&&(/^\d+$/.test(key)?Number(i.id)===Number(key):i.name.toLowerCase()===key.toLowerCase()));return matches.length===1?matches[0]:null}
function putVendorPrice(entries,input,direction,gold,note,allowUnlisted=false,lookup=null){
  const found=lookup?lookup.get(Number(input)):findMarketItem(input),id=found?Number(found.id):allowUnlisted&&/^\d+$/.test(String(input).trim())?Number(input):null;
  if(!Number.isSafeInteger(id)||id<=0||!['buy','sell'].includes(direction)||!positive(gold)||gold>1000000||Math.round(gold*10000)<1)return false;
  const entry={id,name:found?.name||'Item '+id,direction,price:Math.round(gold*10000),side:'any',vendor:String(note||'User-entered price').slice(0,150),custom:true};
  const idx=entries.findIndex(v=>v.id===id&&v.direction===direction);if(idx>=0)entries[idx]=entry;else entries.push(entry);return true
}
function addVendorPrice(){
  const entries=[...customVendorEntries()],valid=putVendorPrice(entries,$('vendorItem').value,$('vendorCustomDirection').value,Number($('vendorCustomPrice').value),$('vendorCustomNote').value);
  if(!valid){$('vendorCustomStatus').textContent='Enter an exact listed item ID/name and a positive per-unit price in gold.';return}
  saveVendorEntries(entries);$('vendorCustomStatus').textContent='Price saved.';renderVendor()
}
function importVendorPrices(){
  const lines=$('vendorImportText').value.split(/\r?\n/).filter(s=>s.trim()&&!/^itemid,/i.test(s.trim())),entries=[...customVendorEntries()],lookup=new Map((market?.items||[]).filter(i=>!i.bkey).map(i=>[Number(i.id),i]));let ok=0,bad=0;
  for(const line of lines.slice(0,10000)){const [id,direction,gold,...note]=line.split(',').map(s=>s.trim());if(putVendorPrice(entries,id,direction,Number(gold),note.join(','),true,lookup))ok++;else bad++}
  saveVendorEntries(entries);$('vendorCustomStatus').textContent=ok+' prices saved · '+bad+' invalid rows skipped'+(lines.length>10000?' · Only first 10,000 rows processed':'')+'.';renderVendor()
}
function renderVendor(){
  if(mode!=='vendor')return;
  defaultsOnce('vendor',{vendorProfit:0});
  const body=$('vendorRows'),custom=$('vendorCustomList');body.replaceChildren();custom.replaceChildren();const entries=customVendorEntries();
  for(const v of entries.slice(0,100)){const line=el('div','');line.append(el('span',v.name+' · '+(v.direction==='buy'?'Buy from vendor':'Sell to vendor')+' · '+money(v.price)));const b=el('button','Remove');b.type='button';b.onclick=()=>{saveVendorEntries(entries.filter(x=>x.id!==v.id||x.direction!==v.direction));renderVendor()};line.append(b);custom.append(line)}
  if(entries.length>100)custom.append(el('small','Showing first 100 custom entries.'));
  if(!market){$('vendorInfo').textContent='No market loaded.';toolEmpty('vendorEmpty',false,'Run a scan first.');return}
  const result=vendorMatches(market.items,[...(demo?DEMO_VENDOR_CATALOG:VENDOR_CATALOG),...entries],sharedCut(),$('faction').value),query=$('vendorSearch').value.toLowerCase(),direction=$('vendorDirection').value,min=numberInput('vendorProfit')*10000;
  const list=result.rows.filter(i=>(!direction||i.direction===direction)&&i.name.toLowerCase().includes(query)&&($('vendorAll').checked||i.profit>0&&i.profit>=min));const sort=$('vendorSort').value||'profit';list.sort((a,b)=>(b[sort]??-Infinity)-(a[sort]??-Infinity));
  $('vendorInfo').textContent=(demo?'DEMO DATA · ':'')+result.rows.length+' matched item/direction pairs · '+list.length+' matches · Showing up to 150 · '+entries.length+' custom prices · AH cut only on AH sales ('+(sharedCut()*100).toFixed(1)+'%)';
  for(const i of list.slice(0,150)){const row=el('tr',''),td=namedCell(i,i.vendor+(i.side!=='any'?' · '+i.side:''));if(i.url){const a=el('a','Price reference');a.href=i.url;a.target='_blank';a.rel='noopener';td.append(a)}row.append(td);for(const v of [i.direction==='buy'?'Vendor → AH':'AH → Vendor',money(i.cost),money(i.target),money(i.profit),i.roi.toFixed(1)+'%',Number.isFinite(i.sales)?i.sales.toFixed(1):'—',i.qty??'—'])row.append(el('td',v));row.children[4].className=i.profit>0?'positive':'negative';body.append(row)}
  toolEmpty('vendorEmpty',list.length>0,'No profitable matches in the current price catalog. Enable unprofitable comparisons or add verified vendor prices.')
}
function renderTrends(){
  if(mode!=='trends')return;
  defaultsOnce('trends',{trendChange:10,trendSales:5});const body=$('trendRows');body.replaceChildren();
  if(!market){$('trendInfo').textContent='No market loaded.';toolEmpty('trendEmpty',false,'Run a scan first.');return}
  const field=$('trendPeriod').value==='week'?'week':'day',dir=$('trendDirection').value,cls=$('trendClass').value,query=$('trendSearch').value.toLowerCase();
  const data=trendRows(market.items,history),list=data.filter(i=>Number.isFinite(i[field])&&Math.abs(i[field])>=numberInput('trendChange')&&(!dir||dir==='up'&&i[field]>0||dir==='down'&&i[field]<0)&&(!cls||i.cls===Number(cls))&&i.name.toLowerCase().includes(query)&&(numberInput('trendSales')===0||Number.isFinite(i.sales)&&i.sales>=numberInput('trendSales')));
  const sort=$('trendSort').value;list.sort((a,b)=>sort==='sales'?(b.sales??-1)-(a.sales??-1):sort==='up'?b[field]-a[field]:sort==='down'?a[field]-b[field]:Math.abs(b[field])-Math.abs(a[field]));
  $('trendInfo').textContent=(demo?'DEMO DATA · ':'')+data.filter(i=>Number.isFinite(i[field])).length.toLocaleString()+' items with comparable '+(field==='day'?'24h':'7d')+' prices · '+list.length.toLocaleString()+' matches · Showing up to 150';
  for(const i of list.slice(0,150)){const row=el('tr','');row.append(namedCell(i,i.samples+' valid complete days of recent history'),el('td',money(i.price)),changeCell(i.day),changeCell(i.week),changeCell(i.supply),changeCell(i.position),el('td',Number.isFinite(i.sales)?i.sales.toFixed(1):'—'),el('td',i.qty??'—'));body.append(row)}
  toolEmpty('trendEmpty',list.length>0,'No comparable trends match these settings. Try a lower movement or sales threshold, or select 24 hours.')
}
$('markets').onclick=loadMarkets;$('scan').onclick=scan;$('demo').onclick=loadDemo;$('region').onchange=()=>{reset();$('realm').replaceChildren(new Option('Load markets first',''));$('scan').disabled=true;status('Load markets for the selected region.')};$('realm').onchange=()=>{reset();$('scan').disabled=!$('realm').value;status('Scan the selected realm.')};$('faction').onchange=()=>{reset();$('fee').value=$('faction').value==='neutral'?15:5;status('Scan the selected faction. Check the assumed AH fee.')};$('flip').onclick=()=>switchMode('flip');$('craft').onclick=()=>switchMode('craft');$('farm').onclick=()=>switchMode('farm');$('plan').onclick=()=>switchMode('plan');$('watch').onclick=()=>switchMode('watch');for(const id of ['disenchant','vendor','trends'])$(id).onclick=()=>switchMode(id);for(const id of ['deSearch','deQuality','deClass','deBudget','deProfit','deRoi','deSort','deWorst'])$(id).addEventListener('input',renderDisenchant);for(const id of ['vendorDirection','vendorSearch','vendorProfit','vendorSort','vendorAll'])$(id).addEventListener('input',renderVendor);$('vendorAdd').onclick=addVendorPrice;$('vendorImport').onclick=importVendorPrices;for(const id of ['trendSearch','trendPeriod','trendDirection','trendClass','trendChange','trendSales','trendSort'])$(id).addEventListener('input',renderTrends);for(const id of ['planBudget','planStrategy','planRoi','planProfit','planSales','planScore','planHigh'])$(id).addEventListener('input',renderPlanner);$('copyPlan').onclick=copyShoppingList;$('exportFarm').onclick=exportFarm;$('relaxFilters').onclick=()=>{if(mode!=='flip')return;for(const id of ['profit','roi','sales','minScore'])$(id).value='0';$('flipStrategy').value='both';render()};for(const id of ['search','budget','profit','roi','sales','fee','sort','flipStrategy','minScore','farmValue'])$(id).addEventListener('input',render);$('allProfessions').onclick=()=>setProfessions([]);$('myProfessions').onclick=()=>setProfessions(MY_PROFESSIONS);populateProf();for(const [id,category] of Object.entries(GATHERING_FILTERS))$(id).onclick=()=>toggleGathering(category);$('allGathering').onclick=()=>setGathering([]);$('myGathering').onclick=()=>setGathering(myGathering);updateGatheringButtons();$('sort').replaceChildren(...sortOptions.flip.map(([value,label])=>new Option(label,value)));render();



