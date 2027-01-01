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
function rankZones(materials,{skills={},continent='',query='',sort='score',includeConditional=false}={}){
  const byId=new Map(materials.map(m=>[Number(m.id),m]));
  const rows=[];
  for(const z of ZONE_CATALOG){
    if(continent&&z.continent!==continent)continue;
    const matched=new Map();
    for(const r of z.resources){
      if(r.conditional&&!includeConditional)continue;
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

// Supplementary outdoor farm targets. Source references are per target because
// mob/ fishing guides are independent of the herb/ore spawn catalog.
// Skill thresholds for Skinning are suggested values for the listed farms;
// Fishing uses conservative effective-skill thresholds (including bonuses).
const FARM_ZONE_SOURCES={
 skin:'https://www.method.gg/wow-forever/leather-farming-routes-in-wow-forever-best-farming-routes',
 special:'https://www.almostgaming.com/forever/skinning-guide-1-300/',
 rugged:'https://www.wow-professions.com/forever/rugged-leather-farming',
 devilsaur:'https://forever-codex.com/items/?id=15417',
 fish:'https://www.icy-veins.com/wow-forever/fishing',
 fishWhere:'https://www.zockify.com/forever/professions/fishing/',
 cloth:'https://www.method.gg/wow-forever/best-cloth-farming-routes-in-wow-forever-best-silk-mageweave-and-runecloth-farming-spots',
 wool:'https://www.wow-professions.com/forever/wool-cloth-farming',
 felcloth:'https://www.foreverdb.app/en/forever/quests/8419/an-imp-s-request',
 airEarth:'https://bytetavern.com/essence-of-air-and-earth-farming-guide/',
 fire:'https://metabot.gg/en/wow-forever/items/elemental-fire',
 water:'https://www.destructoid.com/where-to-farm-essence-of-water-in-wow-forever/',
 living:'https://conquestcapped.com/guides/wow-forever/living-essence-farm/',
 arathiAir:'https://www.foreverdroprate.com/items/7069'
};
function addFarmTargets(name,continent,category,ids,skill,node,source,note='',conditional=false){
 let z=ZONE_CATALOG.find(z=>z.name===name);
 if(!z){z={name,continent,url:null,resources:[]};ZONE_CATALOG.push(z)}
 for(const id of ids)z.resources.push({id,category,skill,node,source:FARM_ZONE_SOURCES[source],note,conditional});
}
const K='Kalimdor', E='Eastern Kingdoms', S='Skinning', F='Fishing', C='Cloth / mobs', M='Elementals / mobs';
const skin=(z,c,ids,s,n,src='skin',note='')=>addFarmTargets(z,c,S,ids,s,n,src,note);
const fish=(z,c,ids,s,n,src='fish',note='',conditional=false)=>addFarmTargets(z,c,F,ids,s,n,src,note,conditional);
const cloth=(z,c,ids,n,src='cloth',note='')=>addFarmTargets(z,c,C,ids,0,n,src,note);
const elemental=(z,c,ids,n,src,note='')=>addFarmTargets(z,c,M,ids,0,n,src,note);

// Leather, hides and specialized skins.
skin('The Barrens',K,[2318,783],75,'Hyenas and other beasts near Crossroads');
skin('Darkshore',K,[2318,783],75,'Bears, moonstalkers and striders near Auberdine');
skin('Hillsbrad Foothills',E,[2319,4232],125,'Bears, river turtles or yetis near Southshore');
skin('Wetlands',E,[2319,4232],125,'Raptors');
skin('Stranglethorn Vale',E,[4234,4235],175,'Raptors, panthers and gorillas');
skin('Riverglades',E,[4234,4235],175,'Coyotes, lions, boars and crocodiles');
skin('Feralas',K,[4304,8169],225,'Yeti caves; Twin Colossus');
skin('The Hinterlands',E,[4304,8169],225,'Wolves; coastal turtles');
skin('The Hinterlands',E,[8167],225,'Coastal turtles');
skin('Tanaris',K,[8167],250,'Coastal turtles','special');
skin('Tanaris',K,[8154],225,'Scorpids','special');
skin('Azshara',K,[8167],250,'Coastal turtles','special');
skin('Azshara',K,[15423],250,'Chimeras','special');
skin('Silithus',K,[15408],285,'Stonelash scorpids','special');
skin('Burning Steppes',E,[15408],275,'Scorpids','special');
skin('Burning Steppes',E,[15416],275,'Black dragonkin','special');
skin('Winterspring',K,[8170,8171],275,'Ice Thistle yetis south of Everlook','skin','Mob levels 55–58');
skin('Winterspring',K,[15422],285,'Frostsabers','special');
skin('Winterspring',K,[15423],275,'Chimeras','special');
skin('Winterspring',K,[15419],275,'Bears','special');
skin('Winterspring',K,[15415],285,'Blue dragonkin','special');
skin('Eastern Plaguelands',E,[8170],265,'Plaguehounds and plaguebats near Darrowshire','rugged','Mob levels 53–55');
skin("Un'Goro Crater",K,[8170,8171],260,'Dinosaurs in the western part of the zone','skin','Mob levels 52–55');
skin("Un'Goro Crater",K,[15417],270,'Devilsaurs','devilsaur','Elite mobs level 54–56; higher skill for higher-level mobs');
skin('Mount Hyjal',K,[8170,8171,248824,248825],275,'Bears and stags at Tainted Foothills','skin','Higher-level beasts may require more skill');

// Fish: locations and water-specific effective skill. Seasonal catches are
// opt-in; catch time and season must be checked in game.
fish('The Barrens',K,[6522],1,'Oases');
fish('The Barrens',K,[6358],1,'Coast');
fish('Wetlands',E,[6358,6359],55,'Coast');
fish('Stranglethorn Vale',E,[6358,6359],130,'Coast (excluding Jaguero Isle)');
for(const z of ['Azshara','Tanaris','Feralas']){
 fish(z,K,[13422],205,'Coast (ordinary fishing waters)');
 fish(z,K,[13755,13756],205,'Coast (ordinary fishing waters)','fish','Seasonal / time-dependent catch; check availability',true);
}
for(const [z,c] of [['Feralas',K],['Moonglade',K],['Western Plaguelands',E]]){
 fish(z,c,[13760,13758],205,'Inland waters','fish','Sunscale catches may depend on time of day');
}
for(const [z,c] of [['Feralas',K],['Moonglade',K],['Western Plaguelands',E],['The Hinterlands',E]])
 fish(z,c,[13759],205,'Inland waters','fishWhere','Nightfin catches may depend on time of day');
fish('Azshara',K,[13893,13888],330,'Bay of Storms','fish','Lures / gear usually needed');
fish('Eastern Plaguelands',E,[13889,13890],330,'Inland waters','fish','Lures / gear usually needed');
fish('Winterspring',K,[13889,13890],330,'Frostfire Hot Springs','fish','Lures / gear usually needed');
fish('Feralas',K,[13889,13890],330,'Jademir Lake','fish','Lures / gear usually needed');
fish('Redridge Mountains',E,[251524],55,'River and pond east of Lake Everstill');

// Cloth and elemental drops require no gathering profession.
cloth('The Barrens',K,[2589],'Kolkar centaur at Lushwater Oasis');
cloth('The Barrens',K,[2592],'Bael’Dun dwarves at Bael Modan','wool','Mob levels 21–25');
cloth('Westfall',E,[2589],'Kobolds and Defias in Jangolode Mine');
cloth('Wetlands',E,[2592,2589],'Mosshide gnolls near Dun Algaz','wool','Mob levels 20–22');
cloth('Duskwood',E,[2592],'Skeletons at Tranquil Gardens Cemetery','wool','Mob levels 21–23');
cloth('Hillsbrad Foothills',E,[2592],'Syndicate at Durnholde Keep','wool','Mob levels 20–22');
cloth('Arathi Highlands',E,[4306],'Northfold Manor Syndicate / Drywhisker kobolds','cloth','Mob levels 30–38');
cloth('Tanaris',K,[4338],'Dunemaul ogres','cloth','Mob levels 45–48');
cloth('Feralas',K,[4338],'Gordunni ogres in High Wilderness','cloth','Mob levels 44–47');
cloth('Eastern Plaguelands',E,[14047],'Undead at Corin’s Crossing','cloth','Mob levels 54–57');
cloth('Azshara',K,[14047],'Blood Elf Surveyors');
cloth('Azshara',K,[14256],'Legashi satyrs','felcloth');
cloth('Felwood',K,[14256],'Jadefire satyrs','felcloth');
cloth('Mount Hyjal',K,[14256],'Felguard Sentinels','felcloth');
elemental('Arathi Highlands',E,[7068],'Burning Exiles at Circle of West Binding','fire','Mob levels 38–39');
elemental('Arathi Highlands',E,[7069],'Thundering Exiles at Circle of Outer Binding','arathiAir');
elemental('Arathi Highlands',E,[7067],'Earth elementals','airEarth');
elemental('Badlands',E,[7067],'Earth elementals','airEarth');
elemental('Searing Gorge',E,[7068],'Inferno Elementals in the Cauldron','fire','Mob levels 47–49');
elemental("Un'Goro Crater",K,[7068],'Scorching Elementals at Fire Plume Ridge','fire','Mob levels 53–54');
elemental('Felwood',K,[7068],'Entropic Beasts at Shatter Scar Vale','fire','Mob levels 51–52');
elemental('Silithus',K,[7069,7081,7082],'Dust Stormers in northern Silithus','airEarth');
elemental('Silithus',K,[7067,7075,7076],'Desert Rumblers','airEarth');
elemental('Felwood',K,[7080,7079],'Toxic Horrors in Irontree Woods','water','Mob levels 53–54');
elemental('Eastern Plaguelands',E,[7080],'Blighted Horrors, Plague Ravagers and other water elementals','water','Mob levels 54–58');
elemental('Winterspring',K,[7080],'Watery Invaders','water','Mob levels 56–58');
elemental('Felwood',K,[12803],'Warpwood Shredders and Withered Protectors','living');
