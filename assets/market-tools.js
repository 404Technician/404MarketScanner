'use strict';
// Classic 1.12 probabilities as an explicitly unverified Forever estimate.
// References: https://legacyofwarcraft.com/db/forever/professions/disenchanting.html
// Use only the bands covered here; do not extrapolate new high-level Forever gear.
const DE_BANDS=[
  [5,15,10940,1,2,10938,1,2,0,80,20,0,80,20],
  [16,20,10940,2,3,10939,1,2,10978,75,20,5,75,20],
  [21,25,10940,4,6,10998,1,2,10978,75,15,10,75,15],
  [26,30,11083,1,2,11082,1,2,11084,75,20,5,75,20],
  [31,35,11083,2,5,11134,1,2,11138,75,20,5,75,20],
  [36,40,11137,1,2,11135,1,2,11139,75,20,5,75,20],
  [41,45,11137,2,5,11174,1,2,11177,75,20,5,75,20],
  [46,50,11176,1,2,11175,1,2,11178,75,20,5,75,20],
  [51,55,11176,2,5,16202,1,2,14343,75,20,5,75,22],
  [56,60,16204,1,2,16203,1,2,14344,75,20,5,75,22],
  [61,65,16204,2,5,16203,2,2,14344,75,20,5,75,22]
];
const DE_ARMOR_SLOTS=new Set([1,2,3,5,6,7,8,9,10,11,12,16,20]);
const DE_WEAPON_SLOTS=new Set([13,15,17,21,22,25,26]);
function disenchantOutcomes(item){
  const level=Number(item.ilvl),q=Number(item.q),cls=Number(item.cls),inv=Number(item.inv);
  if(!Number.isInteger(level)||level<5||level>65)return null;
  const weapon=cls===2&&DE_WEAPON_SLOTS.has(inv),armor=cls===4&&DE_ARMOR_SLOTS.has(inv);
  if(!weapon&&!armor)return null; // skip shields/offhands, shirts, tabards and ambiguous slots
  const band=DE_BANDS.find(b=>level>=b[0]&&level<=b[1]);if(!band)return null;
  if(q===2){
    if(weapon&&level<10)return null;
    const [, ,dust,dmin,dmax,ess,emin,emax,shard,ap,ae,ash,wp,wd]=band;
    const result=[{id:dust,min:dmin,max:dmax,p:(weapon?wd:ap)/100},{id:ess,min:emin,max:emax,p:(weapon?wp:ae)/100}];
    const sp=weapon?100-wp-wd:ash;if(shard&&sp>0)result.push({id:shard,min:1,max:1,p:sp/100});return result
  }
  if(q===3&&level>=20){const shard=level<=25?10978:band[8];return shard?[{id:shard,min:1,max:1,p:1}]:null}
  if(q===4&&level>=40){
    if(level>=56)return [{id:20725,min:1,max:level>=61?2:1,p:1}];
    return [{id:level<=45?11177:level<=50?11178:14343,min:2,max:4,p:1}]
  }
  return null
}
function marketMaterialPrice(raw){
  if(!positive(raw?.minp))return null;
  const hist=historicPrices(raw.id);return Math.min(raw.minp,hist.length>=5?median(hist):raw.minp)
}
function computeDisenchant(items,cut){
  const byId=new Map(items.filter(i=>!i.bkey).map(i=>[Number(i.id),i]));
  let eligible=0,unpriced=0;const rows=[];
  for(const item of items){
    if(item.bkey||!positive(item.minp))continue;
    const outcomes=disenchantOutcomes(item);if(!outcomes)continue;eligible++;
    const priced=outcomes.map(o=>{const mat=byId.get(o.id),price=marketMaterialPrice(mat);return {...o,name:mat?.name||String(o.id),price}});
    if(priced.some(o=>o.price===null)){unpriced++;continue}
    const expected=priced.reduce((sum,o)=>sum+o.p*(o.min+o.max)/2*o.price*(1-cut),0);
    const worst=Math.min(...priced.map(o=>o.min*o.price*(1-cut)));
    rows.push({id:item.id,name:item.name,q:item.q,cls:item.cls,ilvl:item.ilvl,cost:item.minp,expected,worst,profit:expected-item.minp,worstProfit:worst-item.minp,roi:(expected-item.minp)/item.minp*100,qty:item.qty,outcomes:priced})
  }
  return {rows,eligible,unpriced}
}

// Small starter catalog only. Prices are cited observations/reference values, not live NPC quotes.
// Names are matched only if there is exactly one base item in the selected house.
const vendorSource={
  horde:'https://foreverdb.net/npc/2819-tunkk',
  alliance:'https://foreverdb.net/npc/256741-basket-of-textile-supplies',
  gadgetzan:'https://foreverdb.net/npc/6568-vizzklick',
  sell:'https://bootybaybroker.com/forever/deals?page=2'
};
const sharedVendorGoods=[['Rune Thread',5000],['Purple Dye',2500],['Heavy Silken Thread',2000],['Black Dye',1000],['Orange Dye',1000],['Silken Thread',500],['Yellow Dye',500],['Gray Dye',350],['Fine Thread',100],['Green Dye',100],['Red Dye',50],['Salt',50],['Blue Dye',50],['Coarse Thread',10]];
const VENDOR_CATALOG=[
  ...sharedVendorGoods.map(([name,price])=>({name,price,direction:'buy',side:'horde',vendor:'Tunkk · Hammerfall, Arathi Highlands',url:vendorSource.horde})),
  ...sharedVendorGoods.map(([name,price])=>({name,price,direction:'buy',side:'alliance',vendor:'Basket of Textile Supplies · Three Corners, Redridge Mountains',url:vendorSource.alliance})),
  ...[['Pattern: Soul Pouch',12000],['Pattern: Crimson Silk Robe',5000]].map(([name,price])=>({name,price,direction:'buy',side:'any',vendor:'Vizzklick · Gadgetzan, Tanaris (stock/access varies)',url:vendorSource.gadgetzan})),
  ...[['Royal Mallet',28889],['Plans: Radiant Leggings',10000],['Barbaric Shoulders',2609],['Pattern: Felcloth Robe',10000],['Stone Hammer',11556],['Flask of Mojo',250],['Cavalier Two-hander',4582],['Light Silithid Carapace',2000],['Pattern: Volcanic Leggings',3500],['Razor Axe',51740]].map(([name,price])=>({name,price,direction:'sell',side:'any',vendor:'Reference sell price · verify in game',url:vendorSource.sell}))
];
function vendorMatches(items,catalog,cut,faction){
  const byId=new Map(),byName=new Map();
  for(const i of items){if(i.bkey)continue;byId.set(Number(i.id),i);const key=i.name.toLowerCase(),group=byName.get(key)||[];group.push(i);byName.set(key,group)}
  const rows=[];let matched=0;
  for(const v of catalog){
    if(v.side!=='any'&&v.side!==faction&&faction!=='neutral')continue;
    if(v.side!=='any'&&faction==='neutral')continue; // cannot infer character faction for neutral AH
    const names=byName.get(String(v.name||'').toLowerCase()),item=v.id?byId.get(Number(v.id)):names?.length===1?names[0]:null;
    if(!item||!positive(item.minp)||!positive(v.price))continue;matched++;
    const cost=v.direction==='buy'?v.price:item.minp,target=v.direction==='buy'?marketMaterialPrice(item)*(1-cut):v.price;
    rows.push({...v,id:item.id,name:item.name,cost,target,profit:target-cost,roi:(target-cost)/cost*100,sales:item.sold_per_day,qty:item.qty})
  }
  // Prefer user-entered price for the exact direction/id where one exists.
  const dedup=new Map();for(const r of rows){const key=r.id+':'+r.direction;if(!dedup.has(key)||r.custom)dedup.set(key,r)}
  return {rows:[...dedup.values()],matched}
}
function trendDelta(now,then){return Number.isFinite(now)&&positive(then)?(now/then-1)*100:null}
function trendRows(items,hist){
  const fields=hist?.fields||[],pi=fields.indexOf('mkt'),qi=fields.indexOf('qty');
  return items.filter(i=>!i.bkey&&positive(i.mkt)).map(i=>{
    const points=hist?.items?.[String(i.id)]||[], recent=points.slice(-8,-1),prior=points.slice(-15,-8);
    const sample=(p,idx,valid)=>idx<0?[]:p.filter(Boolean).map(r=>r[idx]).filter(valid);
    const r=sample(recent,pi,positive),p=sample(prior,pi,positive),rq=sample(recent,qi,x=>Number.isFinite(x)&&x>=0),pq=sample(prior,qi,x=>Number.isFinite(x)&&x>=0);
    const trend7=r.length>=4&&p.length>=4?trendDelta(median(r),median(p)):null;
    const supply7=rq.length>=4&&pq.length>=4?trendDelta(median(rq),median(pq)):null;
    const histAll=[...r,...p],median14=histAll.length>=5?median(histAll):null;
    return {id:i.id,name:i.name,cls:i.cls,price:i.mkt,sales:i.sold_per_day,qty:i.qty,day:Number.isFinite(i.chg24)?i.chg24:null,week:trend7,supply:supply7,position:trendDelta(i.mkt,median14),samples:r.length+p.length}
  })
}
const DEMO_VENDOR_CATALOG=[{id:4306,name:'Silk Cloth',price:300,direction:'buy',side:'any',vendor:'DEMO ONLY · fictional vendor price'},{id:12365,name:'Dense Stone',price:1200,direction:'sell',side:'any',vendor:'DEMO ONLY · fictional vendor price'}];
