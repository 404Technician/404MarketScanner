'use strict';
// Market-only heuristic. No component is a calibrated probability of sale.
const clamp01=x=>Math.max(0,Math.min(1,x));
const saturate=(x,half)=>Number.isFinite(x)&&x>0?x/(x+half):0;
function priceSignals(prices,current){
  const valid=prices.filter(positive), mid=median(valid);
  if(valid.length<5||!positive(current)||!positive(mid))return {days:valid.length,stability:0,variation:null,deviation:null};
  // Mean absolute relative deviation from the median, capped per day to resist extreme outliers.
  const variation=valid.reduce((sum,p)=>sum+Math.min(2,Math.abs(p/mid-1)),0)/valid.length;
  const deviation=Math.abs(Math.log(current/mid));
  return {days:valid.length,variation,deviation,stability:1/(1+4*variation+2*deviation)};
}
function smartScore(i,prices,current){
  const farm=i.kind==='farm', unitSales=Number.isFinite(i.sales)&&i.sales>=0?i.sales:null;
  const daysSupply=unitSales>0&&Number.isFinite(i.qty)&&i.qty>=0?i.qty/unitSales:null;
  const history=priceSignals(prices,current);
  const knownSupply=daysSupply!==null;
  const demand=saturate(unitSales===null?0:unitSales/(i.outputQty||1),10);
  const competition=knownSupply?1/(1+daysSupply/3):0;
  const components=farm?[
    ['Net unit value',30,saturate(i.target,5000)],
    ['Demand',30,demand],['Competition',15,competition],['Price stability',25,history.stability]
  ]:[
    ['Net profit',20,saturate(i.profit,30000)],['ROI',15,saturate(i.roi,40)],
    ['Demand',25,demand],['Competition',15,competition],['Price stability',20,history.stability],
    ['Affordability',5,positive(i.cost)?1/(1+i.cost/100000):0]
  ];
  const coverage=.5*Math.min(1,history.days/14)+.3*(unitSales!==null?1:0)+.2*(Number.isFinite(i.qty)&&i.qty>=0?1:0);
  const confidence=coverage>=.85?'High':coverage>=.55?'Medium':'Low';
  const raw=components.reduce((s,[,weight,value])=>s+weight*clamp01(value),0);
  const factor=i.kind==='recovery'?.8:1;
  const score=Math.round(raw*factor*(.65+.35*coverage));
  const risk=i.kind==='recovery'||unitSales===null||unitSales<1||history.days<5||history.stability<.4?'High':!knownSupply||daysSupply>7||history.stability<.7||confidence!=='High'?'Medium':'Low';
  return {score,components,confidence,risk,daysSupply,history,coverage,factor};
}

// Explicit starter catalog of raw, gatherable classic materials. ID-based matching
// avoids accidentally treating crafted bars, bolts, potions, etc. as farmable drops.
// WoW Forever-specific additions can be added here after their acquisition is verified.
const FARM_CATALOG={
  Herbalism:[765,785,2447,2449,2450,2452,2453,3355,3356,3357,3358,3369,3818,3819,3820,3821,4625,8831,8836,8838,8839,8845,8846,13463,13464,13465,13466,13467,13468,19726,248821,248823],
  Mining:[2770,2771,2772,2775,2776,2835,2836,2838,3858,7911,7912,10620,11370,12365,12363,12361,12364,12800,12799,7910,7909,3864,1529,1705,1206,1210,774,818],
  Skinning:[783,8154,248824,248825,2318,2319,4232,4234,4235,4304,8165,8167,8169,8170,8171,8172,8368,15408,15412,15414,15415,15416,15417,15419,15422,15423],
  'Cloth / mobs':[2589,2592,4306,4338,14047,14256],
  'Elementals / mobs':[7075,7076,7077,7078,7079,7080,7081,7082,7067,7068,7069,7070,12803,12808],
  Fishing:[13890,251524,13422,6289,6291,6303,6308,6317,6358,6359,6361,6362,6522,8365,13754,13755,13756,13757,13758,13759,13760,13888,13889,13893]
};
const farmCategories=new Map(Object.entries(FARM_CATALOG).flatMap(([category,ids])=>ids.map(id=>[id,category])));
function computeFarming(items,cut){
  return items.filter(i=>!i.bkey&&farmCategories.has(Number(i.id))&&positive(i.minp)).map(i=>{
    const hist=historicPrices(i.id), mid=median(hist);
    // Value a unit at the lower of the current lowest listing and historical median
    // (only when history is sufficient); never assume a future rebound.
    const gross=Math.min(i.minp,hist.length>=5?mid:i.minp);
    return {id:i.id,name:i.name,category:farmCategories.get(Number(i.id)),kind:'farm',target:gross*(1-cut),gross,sales:i.sold_per_day,qty:i.qty,current:i.mkt||i.minp,note:'Net value after AH cut; not a guaranteed sale.'};
  });
}
function farmEstimate(netValue,rate){return positive(netValue)&&positive(rate)?netValue*rate:null}

// Farming intelligence: stock/sales is a pressure indicator, not a time-to-sell forecast.
// Compare completed 7-day windows; never interpret price movement alone as rising demand.
function farmingSignals(material,hist,raw={}){
  const valid=x=>Number.isFinite(x)&&x>=0;
  const sales=valid(material.sales)?material.sales:null, qty=valid(material.qty)?material.qty:null;
  const days=sales>0&&qty!==null?qty/sales:null;
  const pressure=sales===null||qty===null?'Unknown':sales===0?(qty>0?'High':'Unknown'):days>7?'High':days>3?'Moderate':'Low';
  const fields=hist?.fields||[], points=hist?.items?.[String(material.id)]||[];
  const recent=points.slice(-8,-1),prior=points.slice(-15,-8);
  const change=(field,accept)=>{
    const idx=fields.indexOf(field);if(idx<0)return null;
    const sample=p=>p.filter(Boolean).map(r=>r[idx]).filter(accept);
    const a=sample(recent),b=sample(prior);
    if(a.length<4||b.length<4)return null;
    return trendDelta(median(a),median(b));
  };
  const price=change('mkt',positive),supply=change('qty',valid),salesTrend=change('sold_per_day',valid);
  const day=Number.isFinite(raw.chg24)?raw.chg24:null;
  // Direct evidence preferred; proxies require both a rising price and shrinking supply.
  const demand=sales>=10&&salesTrend!==null&&salesTrend>=20?'Sales rising':
    sales>=10&&salesTrend===null&&price!==null&&price>=10&&supply!==null&&supply<=-10?'Price/supply signal':null;
  return {days,pressure,salesTrend,price,supply,day,demand};
}
function buildFarmBriefing(materials,hist,rawItems,zoneOptions){
  const raw=new Map(rawItems.filter(i=>!i.bkey).map(i=>[Number(i.id),i]));
  const rows=materials.map(m=>({...m,signal:farmingSignals(m,hist,raw.get(Number(m.id)))}));
  const order=(a,b)=>b.score-a.score||b.target-a.target||a.name.localeCompare(b.name);
  const focus=rows.filter(m=>['Low','Moderate'].includes(m.signal.pressure)&&m.sales>=1).sort(order);
  const zones=rankZones(focus,{...zoneOptions,sort:'score'});
  const locations=new Map();
  for(const z of zones)for(const m of z.targets){if(!locations.has(m.id))locations.set(m.id,[]);locations.get(m.id).push(z.name)}
  const targets=focus.filter(m=>locations.has(m.id)).map(m=>({...m,locations:locations.get(m.id)}));
  const rising=rows.filter(m=>m.signal.demand).sort((a,b)=>
    Number(b.signal.demand==='Sales rising')-Number(a.signal.demand==='Sales rising')||order(a,b));
  const saturated=rows.filter(m=>m.signal.pressure==='High').sort((a,b)=>
    (b.signal.days??Infinity)-(a.signal.days??Infinity)||order(a,b));
  return {zones,targets,rising,saturated,unknown:rows.filter(m=>m.signal.pressure==='Unknown').length,
    trendCovered:rows.filter(m=>m.signal.salesTrend!==null||(m.signal.price!==null&&m.signal.supply!==null)).length,total:rows.length};
}
