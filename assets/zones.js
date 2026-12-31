'use strict';
// Selected primary gatherable materials, not an exhaustive spawn database.
// Source links are attached to each zone. Spots are historical recorded entries,
// not live nodes, node density, yields or respawn measurements.
const ZONE_HERBS={
  peace:[2447,1],silverleaf:[765,1],earth:[2449,15],mageroyal:[785,50],briar:[2450,70],kelp:[3820,85],bruise:[2453,100],steel:[3355,115],grave:[3369,120],kings:[3356,125],life:[3357,150],fade:[3818,160],goldthorn:[3821,170],khadgar:[3358,185],fire:[4625,205],purple:[8831,210],arthas:[8836,220],sun:[8838,230],blind:[8839,235],ghost:[8845,245],sansam:[13464,260],dream:[13463,270],silversage:[13465,280],plague:[13466,285],ice:[13467,290],lotus:[13468,300],demonsage:[248821,300],marefoil:[248823,300]
};
const ZONE_ORES={copper:[2770,1],tin:[2771,65],silver:[2775,75],iron:[2772,125],gold:[2776,155],mithril:[3858,175],true:[7911,230],darkIron:[11370,230],small:[10620,245],rich:[10620,275],heavy:[10620,300],oozeSmall:[10620,245],oozeRich:[10620,275],oozeTrue:[7911,230]};
function zoneResources(entries,lookup,category){
  return entries.map(([key,spots])=>({id:lookup[key][0],skill:lookup[key][1],category,spots,node:key==='darkIron'?'Dark Iron Deposit':key==='small'?'Small Thorium Vein':key==='rich'?'Rich Thorium Vein':key==='heavy'?'Heavy Thorium Vein':key==='oozeSmall'?'Ooze Covered Thorium Vein':key==='oozeRich'?'Ooze Covered Rich Thorium Vein':key==='oozeTrue'?'Ooze Covered Truesilver Deposit':null}));
}
function zone(name,continent,slug,herbs,ores,url){
  return {name,continent,url:url||'https://www.neverff.com/wow-forever/zones/'+slug,resources:[...zoneResources(herbs,ZONE_HERBS,'Herbalism'),...zoneResources(ores,ZONE_ORES,'Mining')]};
}
const ZONE_CATALOG=[
 zone('The Barrens','Kalimdor','the-barrens',[['briar',133],['mageroyal',131],['peace',70],['bruise',62],['earth',53],['silverleaf',52],['kings',31],['steel',29],['kelp',25]],[['copper',163],['silver',89],['tin',89]]),
 zone('Hillsbrad Foothills','Eastern Kingdoms','hillsbrad-foothills',[['briar',48],['bruise',48],['kings',47],['steel',28],['kelp',27],['mageroyal',12],['life',10]],[['silver',87],['tin',69],['iron',32],['copper',28],['gold',17],['mithril',6],['true',6]]),
 zone('Arathi Highlands','Eastern Kingdoms','arathi-highlands',[['steel',55],['goldthorn',49],['khadgar',39],['kings',35],['fade',24],['life',22],['bruise',12]],[['silver',119],['gold',103],['iron',97],['mithril',30],['tin',30],['true',22]]),
 zone('Stranglethorn Vale','Eastern Kingdoms','stranglethorn-vale',[['goldthorn',91],['khadgar',82],['kelp',81],['kings',78],['steel',67],['life',58],['fade',28],['purple',22]],[['gold',90],['iron',83],['silver',72],['mithril',43],['true',26],['tin',10]]),
 zone('Tanaris','Kalimdor','tanaris',[['fire',95],['purple',27],['kelp',18]],[['gold',79],['mithril',69],['true',69],['iron',28],['silver',21],['small',16]]),
 zone('The Hinterlands','Eastern Kingdoms','the-hinterlands',[['sun',58],['purple',54],['goldthorn',30],['kelp',25],['ghost',20],['sansam',18],['khadgar',11],['fade',10],['life',10]],[['mithril',87],['true',81],['gold',76],['small',12],['iron',10],['silver',10]]),
 zone('Azshara','Kalimdor','azshara',[['sun',69],['dream',63],['sansam',60],['purple',60],['silversage',46],['kelp',29],['khadgar',20],['goldthorn',11]],[['true',73],['mithril',56],['rich',43],['gold',36]]),
 zone('Felwood','Kalimdor','felwood',[['plague',47],['dream',35],['silversage',25],['arthas',21],['sansam',19]],[['true',63],['small',36],['mithril',31]]),
 zone("Un'Goro Crater",'Kalimdor','ungoro-crater',[['dream',46],['sansam',44],['silversage',41],['sun',34],['blind',11]],[['true',65],['small',37],['gold',16],['mithril',16],['rich',15],['oozeSmall',10],['oozeTrue',9]]),
 zone('Western Plaguelands','Eastern Kingdoms','western-plaguelands',[['plague',60],['arthas',36],['dream',24],['sun',22],['silversage',12]],[['true',58],['gold',27],['mithril',27],['small',27],['rich',10]]),
 zone('Eastern Plaguelands','Eastern Kingdoms','eastern-plaguelands',[['plague',120],['silversage',47],['dream',46],['arthas',36],['lotus',29],['sun',23],['sansam',21]],[['true',75],['rich',41],['small',26],['gold',11],['mithril',11]]),
 zone('Winterspring','Kalimdor','winterspring',[['ice',125],['silversage',68],['lotus',30]],[['true',104],['rich',53],['small',37],['mithril',21],['gold',19]]),
 zone('Silithus','Kalimdor','silithus',[['lotus',30],['silversage',24],['dream',20],['sansam',16],['sun',12]],[['oozeRich',67],['oozeTrue',67],['small',42],['true',34],['gold',21],['mithril',21]]),
 zone('Searing Gorge','Eastern Kingdoms','searing-gorge',[['fire',69]],[['darkIron',54],['mithril',41],['true',39],['gold',34],['small',16],['iron',4],['silver',4]]),
 zone('Burning Steppes','Eastern Kingdoms','burning-steppes',[['lotus',30],['silversage',29],['dream',23],['sansam',16],['sun',12]],[['darkIron',80],['true',76],['small',33],['mithril',29],['gold',26],['rich',24]]),
 zone('Mount Hyjal','Kalimdor','mount-hyjal',[['marefoil',53],['demonsage',45],['silversage',42],['dream',10]],[['rich',205],['heavy',165]],'https://www.almostgaming.com/forever/mount-hyjal-gathering-map/')
];
// Market-only score: top three distinct accessible targets, weighted 60/25/15.
// Missing slots count as zero. Multiple nodes yielding the same ore count once.
function rankZones(materials,{skills={},continent='',query='',sort='score'}={}){
  const byId=new Map(materials.map(m=>[Number(m.id),m]));
  const rows=[];
  for(const z of ZONE_CATALOG){
    if(continent&&z.continent!==continent)continue;
    const matched=new Map();
    for(const r of z.resources){
      if(r.skill>(skills[r.category]??300))continue;
      const m=byId.get(r.id);if(!m||m.category!==r.category)continue;
      if(!matched.has(r.id))matched.set(r.id,{...m,nodes:[]});
      matched.get(r.id).nodes.push(r);
    }
    const targets=[...matched.values()].sort((a,b)=>b.score-a.score||b.target-a.target||a.name.localeCompare(b.name));
    if(!targets.length||query&&!z.name.toLowerCase().includes(query.toLowerCase()))continue;
    const score=Math.round([.6,.25,.15].reduce((sum,w,i)=>sum+w*(targets[i]?.score??0),0));
    rows.push({...z,targets,score,bestValue:Math.max(...targets.map(t=>t.target))});
  }
  return rows.sort((a,b)=>(sort==='value'?b.bestValue-a.bestValue:sort==='targets'?b.targets.length-a.targets.length:b.score-a.score)||b.score-a.score||a.name.localeCompare(b.name));
}
