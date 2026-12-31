'use strict';
// Budget-limited, greedy shortlist; one unit or one craft per distinct output.
// Track shared reagent demand against total listed supply. Auction depth at a
// given price cannot be inferred from aggregated market data.
function makeGoldPlan(candidates,budget,maxRows=20){
  const used=new Map(),outputs=new Set(),shopping=new Map(),rows=[];
  let cost=0,profit=0;
  const ranked=[...candidates].sort((a,b)=>b.score-a.score||b.roi-a.roi||b.profit-a.profit||Number(a.id)-Number(b.id));
  for(const i of ranked){
    if(rows.length>=maxRows)break;
    if(!positive(i.cost)||!positive(i.profit)||cost+i.cost>budget||outputs.has(Number(i.id)))continue;
    const needs=new Map();
    for(const r of i.inputs||[]){const id=Number(r.id),prior=needs.get(id);needs.set(id,{...r,id,qty:r.qty+(prior?.qty||0)})}
    if(!needs.size||[...needs.values()].some(r=>!positive(r.qty)||!positive(r.price)||!Number.isFinite(r.available)||(used.get(r.id)||0)+r.qty>r.available))continue;
    rows.push(i);outputs.add(Number(i.id));cost+=i.cost;profit+=i.profit;
    for(const r of needs.values()){
      used.set(r.id,(used.get(r.id)||0)+r.qty);
      const old=shopping.get(r.id)||{id:r.id,name:r.name,qty:0,cost:0};
      old.qty+=r.qty;old.cost+=r.price*r.qty;shopping.set(r.id,old)
    }
  }
  return {rows,shopping:[...shopping.values()].sort((a,b)=>b.cost-a.cost),cost,profit,remaining:Math.max(0,budget-cost)};
}
function plannerCandidates(items,cut,settings){
  let list=[];
  if(settings.strategy!=='craft'){
    const byId=new Map(items.filter(i=>!i.bkey).map(i=>[Number(i.id),i]));
    const flips=computeFlips(items,cut,settings.strategy==='recovery'?'both':'spread');
    for(const i of flips){
      const raw=byId.get(Number(i.id));
      i.inputs=[{id:i.id,name:i.name,qty:1,price:i.cost,available:raw?.qty}];
      list.push(i)
    }
  }
  if(settings.strategy!=='flip'&&settings.strategy!=='recovery'){
    list.push(...computeCraft(items,cut).filter(i=>!selectedProfessions.size||selectedProfessions.has(i.profession)))
  }
  list=list.filter(i=>positive(i.profit)&&i.profit>=settings.minProfit&&i.roi>=settings.minRoi&&Number.isFinite(i.sales)&&i.sales>=Math.max(settings.minSales,i.outputQty||1)&&(!settings.query||i.name.toLowerCase().includes(settings.query)));
  for(const i of list){i.scoring=smartScore(i,historicPrices(i.id),i.current);i.score=i.scoring.score}
  return list.filter(i=>i.score>=settings.minScore&&(settings.allowHigh||i.scoring.risk!=='High'))
}
