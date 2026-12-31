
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
function opportunityScore(i){
  // Saturating terms keep expensive rare items from dominating the ranking.
  const saturate=(x,half)=>Number.isFinite(x)&&x>0?x/(x+half):0;
  const unitSales=Number.isFinite(i.sales)&&i.sales>0?i.sales:0;
  const sales=unitSales/(i.outputQty||1);
  const liquidity=unitSales>0&&Number.isFinite(i.qty)&&i.qty>=0?1/(1+i.qty/unitSales/3):0;
  const affordability=Number.isFinite(i.cost)&&i.cost>0?1/(1+i.cost/100000):0;
  return Math.round((i.kind==='recovery'?.8:1)*100*(.30*saturate(i.profit,30000)+.25*saturate(i.roi,40)+.25*saturate(sales,10)+.10*affordability+.10*liquidity));
}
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
      return {id:i.id,name:i.name,cost,target,profit,roi:profit/cost*100,sales:i.sold_per_day,qty:i.qty,kind,note:(kind==='recovery'?'Historical recovery (speculative)':'Current market spread')+' · Market: '+money(i.mkt)+(hist?' · 14-day median: '+money(hist)+' ('+histPrices.length+' days)':' · No price history')};
    };
    const spread=make(spreadTarget,'spread'),recovery=make(recoveryTarget,'recovery');
    if(strategy==='spread')return [spread];
    if(strategy==='recovery')return recoveryTarget>spreadTarget?[recovery]:[];
    // Keep distinct practical opportunities, and use the speculative target only when the present spread does not meet the minimum thresholds.
    return recoveryTarget>spreadTarget?[spread,recovery]:[spread];
  });
}
function computeCraft(items,cut){const byId=new Map(items.filter(i=>!i.bkey&&positive(i.minp)).map(i=>[Number(i.id),i]));return recipes.flatMap(r=>{const output=byId.get(Number(r.product));if(!output||!positive(r.qty)||!Array.isArray(r.reagents)||!r.reagents.length)return [];let cost=0,details=[];for(const [id,q] of r.reagents){const i=byId.get(Number(id));if(!i||!positive(q)||!positive(i.mkt)||!Number.isFinite(i.qty)||i.qty<q)return [];cost+=i.mkt*q;details.push(q+' × '+i.name)}if(!positive(cost))return [];const target=output.minp*r.qty,profit=target*(1-cut)-cost;return [{id:output.id,name:r.name,cost,target,profit,roi:profit/cost*100,sales:output.sold_per_day,qty:output.qty,profession:r.profession,outputQty:r.qty,note:details.join(' · ')+' · Output: '+r.qty}]})}
function el(tag,content){const e=document.createElement(tag);e.textContent=content;return e}
const modeFilters={flip:{profit:.05,roi:10,sales:1},craft:{profit:.2,roi:15,sales:1}};
function switchMode(next){if(mode===next)return;for(const id of ['profit','roi','sales'])modeFilters[mode][id]=$(id).value;mode=next;for(const id of ['profit','roi','sales'])$(id).value=modeFilters[mode][id];render()}
function render(){const isCraft=mode==='craft';$('flipStrategyLabel').hidden=isCraft;$('flipStrategyLabel').style.display=isCraft?'none':'flex';$('relaxFilters').hidden=isCraft;$('filterInfo').textContent='';$('flip').classList.toggle('active',!isCraft);$('craft').classList.toggle('active',isCraft);$('professionLabel').hidden=!isCraft;$('method').textContent=isCraft?'Crafting: current lowest output buyout × output quantity, less AH cut and reagent costs at current market value. Profit is per craft; sales estimates are per output unit.':'Flipping: current spread uses the conservative market value; historical recovery uses 90% of the recent historical median (at least five days of data). Historical recovery requires a future price rebound and is more speculative. Profit is per unit.';const head=$('head'),body=$('results');head.replaceChildren();body.replaceChildren();const tr=document.createElement('tr');for(const h of ['Item / recipe',isCraft?'Craft cost':'Buy / unit',isCraft?'Gross output':'Target resale','Net profit','ROI','Est. sales/day','Units listed','Score'])tr.append(el('th',h));head.append(tr);$('fresh').textContent=market?(demo?'DEMO DATA':new Date(market.ts*1000).toLocaleString()):'Not loaded';$('count').textContent='—';$('best').textContent='—';$('limit').textContent='';$('empty').hidden=false;if(!market){$('empty').textContent='Run a scan to find opportunities.';return}
const cut=Math.min(100,Math.max(0,Number($('fee').value)||0))/100,items=market.items;
const budget=Math.max(0,Number($('budget').value)||0)*10000;const query=$('search').value.toLowerCase(), minProfit=Math.max(0,Number($('profit').value)||0)*10000,minRoi=Math.max(0,Number($('roi').value)||0),minSales=Math.max(0,Number($('sales').value)||0);
const candidates=isCraft?computeCraft(items,cut):computeFlips(items,cut,$('flipStrategy').value);
const profitable=candidates.filter(i=>i.profit>0);
let list=profitable.filter(i=>i.profit>0&&(!budget||i.cost<=budget)&&i.profit>=minProfit&&i.roi>=minRoi&&(minSales===0||Number.isFinite(i.sales)&&i.sales>=minSales)&&i.name.toLowerCase().includes(query)&&(!isCraft||!selectedProfessions.size||selectedProfessions.has(i.profession)));for(const i of list)i.score=opportunityScore(i);
if(!isCraft){
  // If both targets pass, prefer the current spread; never show the same item twice.
  const byId=new Map();for(const i of list){if(!byId.has(i.id)||i.kind==='spread')byId.set(i.id,i)}list=[...byId.values()];
  const total=new Set(profitable.map(i=>i.id)).size;
  $('filterInfo').textContent=total.toLocaleString()+' potentially profitable items before filters · '+list.length.toLocaleString()+' match current filters'+(historyError?' · Historical data unavailable':'')+'.';
}
const sort=$('sort').value;list.sort((a,b)=>(b[sort]??-1)-(a[sort]??-1));$('count').textContent=list.length.toLocaleString();$('best').textContent=list.length?money(list.reduce((max,i)=>Math.max(max,i.profit),0)):'—';
for(const i of list.slice(0,150)){const row=document.createElement('tr'), cell=document.createElement('td'),link=el('a',i.name);link.href='https://umbralmarket.com/forever/item/'+encodeURIComponent(i.id);link.target='_blank';link.rel='noopener';cell.append(link,el('small',(i.profession?i.profession+' · ':'')+i.note));cell.title=i.note;row.append(cell);for(const v of [money(i.cost),money(i.target),money(i.profit),i.roi.toFixed(1)+'%',Number.isFinite(i.sales)?i.sales.toFixed(1):'Unknown',i.qty??'—',i.score+'/100'])row.append(el('td',v));row.children[3].className='positive';row.lastElementChild.className='score-cell';row.lastElementChild.dataset.level=i.score>=70?'high':i.score>=45?'medium':'low';body.append(row)}
$('empty').hidden=list.length>0;$('empty').textContent=isCraft&&recipeError?'Crafting data unavailable. Try again later.':!isCraft&&profitable.length?'No matches with the current filters. Try Show more flips or check your search and maximum cost.':!isCraft?'No positive estimated flips for this strategy after the AH cut. Try All opportunities or scan later.':'No profitable matches. Adjust the filters or choose a different market.';$('limit').textContent=list.length>150?'Showing first 150 of '+list.length+' matching opportunities.':list.length+' matching opportunities. '}
function populateProf(){
  const chips=$('professionChips');chips.replaceChildren();
  for(const name of PROFESSIONS){const button=el('button',professionName(name));button.type='button';button.className='profession-chip';button.setAttribute('aria-pressed',String(selectedProfessions.has(name)));button.onclick=()=>{const next=new Set(selectedProfessions);next.has(name)?next.delete(name):next.add(name);setProfessions(next)};chips.append(button)}
  $('allProfessions').setAttribute('aria-pressed',String(selectedProfessions.size===0));
  $('myProfessions').setAttribute('aria-pressed',String(MY_PROFESSIONS.length===selectedProfessions.size&&MY_PROFESSIONS.every(p=>selectedProfessions.has(p))));
  $('professionStatus').textContent=selectedProfessions.size?selectedProfessions.size+' selected':'Showing all professions';
}
async function loadMarkets(){if(busy)return;lock(true);reset();$('realm').replaceChildren(new Option('Loading…',''));status('Fetching realm types…');try{const data=await api('/houses?region='+$('region').value);if(!Array.isArray(data.sets))throw Error('Unexpected houses response');$('realm').replaceChildren(new Option('Choose realm',''));for(const s of data.sets.filter(s=>!s.empty))$('realm').add(new Option(s.label,s.set));status('Choose the realm type and faction, then scan.')}catch(e){$('realm').replaceChildren(new Option('Unavailable',''));status('Could not load markets: '+e.message+'. Check your connection or try the demo.',true)}finally{lock(false)}}
async function scan(){if(busy||!$('realm').value)return;lock(true);reset();status('Loading market prices…');try{const region=$('region').value,set=$('realm').value,faction=$('faction').value;const data=await api('/items?'+new URLSearchParams({region,set,faction}));market={items:rowsOf(data),ts:data.ts};status('Loading historical prices and recipes…');const results=await Promise.allSettled([api('/history?'+new URLSearchParams({region,house:data.house})),api('/recipes')]);historyError=results[0].status!=='fulfilled'||!Array.isArray(results[0].value?.fields)||!results[0].value?.items;history=historyError?null:results[0].value;recipeError=results[1].status!=='fulfilled'||!Array.isArray(results[1].value?.recipes);recipes=recipeError?[]:results[1].value.recipes;populateProf();render();const notes=[];if(historyError)notes.push('history unavailable');if(recipeError)notes.push('recipes unavailable');if(Date.now()-market.ts*1000>2*HOUR)notes.push('snapshot older than 2 hours');status('Loaded '+market.items.length.toLocaleString()+' item rows'+(notes.length?' · '+notes.join(' · '):'')+'. Responses cached locally for up to one hour.',notes.length>0)}catch(e){reset();status('Scan failed: '+e.message+'. Check your connection or try the demo.',true)}finally{lock(false)}}
function loadDemo(){if(busy)return;demo=true;historyError=false;recipeError=false;const item=(id,name,minp,mkt,sold_per_day,qty)=>({id,name,minp,mkt,sold_per_day,qty,bkey:''});market={ts:Math.floor(Date.now()/1000),items:[item(4306,'Silk Cloth',700,1200,250,800),item(4338,'Mageweave Cloth',1000,1500,100,500),item(4339,'Bolt of Mageweave',10000,10500,22,55),item(12365,'Dense Stone',800,1600,80,400),item(12359,'Thorium Bar',8000,8900,75,140)]};history={fields:['minp','mkt'],items:{4306:[[700,1200],[800,1300],[700,1100]],12365:[[800,1500],[800,1700],[800,1600]],12359:[[8000,14000],[8000,15000],[8000,14000],[8000,13500],[8000,14500],[8000,13000]]}};recipes=[{name:'Bolt of Mageweave',profession:'tailoring',product:4339,qty:1,reagents:[[4338,4]]}];populateProf();render();status('DEMO ONLY — invented prices to demonstrate the scanner, not live Auction House data.')}
$('markets').onclick=loadMarkets;$('scan').onclick=scan;$('demo').onclick=loadDemo;$('region').onchange=()=>{reset();$('realm').replaceChildren(new Option('Load markets first',''));$('scan').disabled=true;status('Load markets for the selected region.')};$('realm').onchange=()=>{reset();$('scan').disabled=!$('realm').value;status('Scan the selected realm.')};$('faction').onchange=()=>{reset();$('fee').value=$('faction').value==='neutral'?15:5;status('Scan the selected faction. Check the assumed AH fee.')};$('flip').onclick=()=>switchMode('flip');$('craft').onclick=()=>switchMode('craft');$('relaxFilters').onclick=()=>{if(mode!=='flip')return;for(const id of ['profit','roi','sales'])$(id).value='0';$('flipStrategy').value='both';render()};for(const id of ['search','budget','profit','roi','sales','fee','sort','flipStrategy'])$(id).addEventListener('input',render);$('allProfessions').onclick=()=>setProfessions([]);$('myProfessions').onclick=()=>setProfessions(MY_PROFESSIONS);populateProf();render();

