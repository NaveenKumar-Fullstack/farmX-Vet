/* eslint-disable */
/**
 * FarmX feed formulator engine: reference data, least-cost solver, flock adjustment and text readers.
 * Taken unchanged from the design's reference build (FarmX_Feed_Formulator_Mobile.html), so its numbers
 * stay comparable. Types are in feed.d.ts. Marketplace listings and NIR readings here are SAMPLES.
 */
/* =====================================================================
   FarmX Feed Formulator — reference data
   Typical as-fed values compiled from standard feed tables; replace
   with your own lab / NIR results for the lots you actually use.
   ===================================================================== */

const NUT = [
  {k:'dm',    n:'Dry matter',        u:'%',       d:1, g:'Proximate'},
  {k:'me',    n:'ME (AMEn)',         u:'kcal/kg', d:0, g:'Proximate'},
  {k:'cp',    n:'Crude protein',     u:'%',       d:2, g:'Proximate'},
  {k:'ee',    n:'Fat (EE)',          u:'%',       d:2, g:'Proximate'},
  {k:'cf',    n:'Crude fibre',       u:'%',       d:2, g:'Proximate'},
  {k:'ash',   n:'Ash',               u:'%',       d:2, g:'Proximate'},
  {k:'starch',n:'Starch',            u:'%',       d:1, g:'Proximate'},
  {k:'sugar', n:'Sugars',            u:'%',       d:1, g:'Proximate'},
  {k:'ca',    n:'Calcium',           u:'%',       d:3, g:'Minerals'},
  {k:'tp',    n:'Total P',           u:'%',       d:3, g:'Minerals'},
  {k:'avp',   n:'Available P',       u:'%',       d:3, g:'Minerals'},
  {k:'na',    n:'Sodium',            u:'%',       d:3, g:'Minerals'},
  {k:'k',     n:'Potassium',         u:'%',       d:3, g:'Minerals'},
  {k:'cl',    n:'Chloride',          u:'%',       d:3, g:'Minerals'},
  {k:'deb',   n:'Electrolyte balance (Na+K−Cl)', u:'mEq/kg', d:0, g:'Minerals', derived:true},
  {k:'la',    n:'Linoleic acid',     u:'%',       d:2, g:'Fatty acid'},
  {k:'lys',   n:'Dig. lysine',       u:'%',       d:3, g:'Digestible amino acids'},
  {k:'met',   n:'Dig. methionine',   u:'%',       d:3, g:'Digestible amino acids'},
  {k:'mc',    n:'Dig. Met + Cys',    u:'%',       d:3, g:'Digestible amino acids'},
  {k:'thr',   n:'Dig. threonine',    u:'%',       d:3, g:'Digestible amino acids'},
  {k:'trp',   n:'Dig. tryptophan',   u:'%',       d:3, g:'Digestible amino acids'},
  {k:'arg',   n:'Dig. arginine',     u:'%',       d:3, g:'Digestible amino acids'},
  {k:'ile',   n:'Dig. isoleucine',   u:'%',       d:3, g:'Digestible amino acids'},
  {k:'val',   n:'Dig. valine',       u:'%',       d:3, g:'Digestible amino acids'},
  {k:'afb1',  n:'Aflatoxin B1',      u:'ppb',     d:1, g:'Mycotoxins', tox:true},
  {k:'ota',   n:'Ochratoxin A',      u:'ppb',     d:1, g:'Mycotoxins', tox:true},
  {k:'zen',   n:'Zearalenone',       u:'ppb',     d:0, g:'Mycotoxins', tox:true},
  {k:'don',   n:'Deoxynivalenol',    u:'ppb',     d:0, g:'Mycotoxins', tox:true},
  {k:'fum',   n:'Fumonisins B1+B2',  u:'ppb',     d:0, g:'Mycotoxins', tox:true},
  {k:'t2',    n:'T-2 + HT-2',        u:'ppb',     d:0, g:'Mycotoxins', tox:true}
];
const NK = NUT.map(n => n.k);
const NUTMAP = Object.fromEntries(NUT.map(n => [n.k, n]));
const COLS = ['dm','me','cp','ee','cf','ash','starch','sugar','ca','tp','avp','na','k','cl','la','lys','met','mc','thr','trp','arg','ile','val','afb1','ota','zen','don','fum','t2'];
const TOX = NUT.filter(n => n.tox).map(n => n.k);
const AA = ['lys','met','mc','thr','trp','arg','ile','val'];
const debOf = v => 434.8*(v.na||0) + 255.8*(v.k||0) - 282.1*(v.cl||0);

/* ---- Ingredients: id, name, group, ₹/kg, then COLS in order ----
   Rice DDGS: proximate from Indian analyses (CP 44.7–45.9%, EE 6.5–7.6%, CF 9.1%, ash 4.4%; ME 2400–2800 kcal/kg);
   digestible AA estimated from rice-protein AA profile at ~75–80% digestibility. Blood meal: Feedipedia averages
   (CP 94.1% DM, DM 93.8%, AMEn 13.5 MJ/kg DM; Lys 8.7, Met 1.2, Ile 1.1 % of CP), ~90% AA digestibility, Ile ~65%. */
const ROWS = [
 ['maize','Maize','Cereal',24,          [88,3300,8.5,3.6,2.2,1.3,62,1.6, .02,.26,.08,.02,.32,.05, 1.9, .20,.17,.33,.25,.05,.35,.26,.36, 8,2,60,300,1500,15]],
 ['brice','Broken rice','Cereal',22,    [88,3200,8.0,1.0,0.8,0.8,72,0.5, .03,.12,.05,.02,.12,.05, .3, .25,.17,.33,.24,.08,.56,.30,.42, 3,1,10,50,100,5]],
 ['wheat','Wheat','Cereal',28,          [88,3050,12,1.8,2.5,1.6,58,2.5, .05,.33,.14,.01,.42,.07, .6, .28,.17,.40,.30,.13,.50,.38,.46, 2,3,30,600,100,20]],
 ['sorghum','Sorghum (jowar)','Cereal',22, [88,3150,9.5,3.0,2.5,1.6,64,1.0, .03,.30,.08,.01,.35,.08, 1.1, .18,.14,.28,.26,.08,.32,.33,.42, 6,3,40,100,500,20]],
 ['bajra','Pearl millet (bajra)','Cereal',22, [89,2950,11,4.5,2.5,2.0,58,1.5, .05,.30,.10,.01,.40,.06, 1.8, .30,.20,.40,.33,.12,.45,.38,.50, 6,2,30,100,300,10]],
 ['ricepol','Rice polish','Cereal by-product',22, [90,2800,12,13,6,8,25,2, .07,1.5,.20,.03,1.3,.07, 4.5, .45,.20,.40,.35,.10,.80,.35,.55, 12,2,30,50,100,10]],
 ['dorb','DORB (de-oiled rice bran)','Cereal by-product',14, [90,1900,15,1.0,13,11,25,1, .10,1.6,.25,.03,1.4,.07, .3, .50,.24,.45,.40,.11,.85,.40,.60, 15,3,40,50,100,10]],
 ['wbran','Wheat bran','Cereal by-product',18, [88,1300,15,3.5,10,5.5,18,4, .12,1.1,.30,.03,1.2,.07, 1.7, .45,.18,.45,.35,.17,.80,.38,.55, 2,3,60,800,100,30]],
 ['ddgs','DDGS (maize)','Cereal by-product',23, [89,2750,27,9,7,4.5,5,1, .05,.75,.45,.20,.90,.15, 4.5, .55,.45,.85,.75,.17,1.00,.85,1.10, 8,3,250,1500,3000,40]],
 ['rddgs','Rice DDGS','Cereal by-product',28, [90,2500,45.5,7.0,9.1,5.0,2,1, .15,.95,.30,.10,.50,.10, 2.4, 1.20,.90,1.55,1.20,.40,2.60,1.45,2.00, 10,3,50,100,100,10]],
 ['mgm','Maize gluten meal 60%','Cereal by-product',55, [90,3700,60,2.5,1.5,2,12,.5, .05,.50,.15,.05,.30,.08, 1.2, .85,1.35,2.30,1.85,.27,1.75,2.25,2.55, 10,2,150,600,3000,30]],
 ['sbm46','Soybean meal 46%','Plant protein',42, [89,2350,46,1.5,4.5,6.5,2,8, .30,.65,.20,.02,2.1,.05, .7, 2.60,.58,1.15,1.60,.56,3.10,1.90,1.95, 2,1,20,100,50,5]],
 ['sbm44','Soybean meal 44%','Plant protein',40, [89,2250,44,1.5,6,6.5,2,7.5, .30,.62,.19,.02,2.0,.05, .7, 2.48,.55,1.10,1.52,.53,2.95,1.80,1.85, 2,1,20,100,50,5]],
 ['ffsb','Full-fat soya (extruded)','Plant protein',55, [90,3400,37,18,5,5,2,6, .25,.55,.18,.02,1.7,.04, 9.5, 2.00,.47,.92,1.25,.44,2.45,1.55,1.60, 2,1,20,100,50,5]],
 ['sfm','Sunflower meal','Plant protein',28, [90,1700,30,1.5,22,7,2,5, .35,1.0,.25,.02,1.2,.10, .4, .90,.65,1.10,.95,.35,2.30,1.10,1.35, 3,2,20,100,100,10]],
 ['rsm','Mustard / rapeseed meal','Plant protein',26, [90,1900,36,1.5,12,7.5,2,7, .65,1.1,.35,.05,1.2,.05, .3, 1.50,.62,1.30,1.20,.38,1.85,1.15,1.45, 3,2,20,100,100,10]],
 ['gnc','Groundnut cake (expeller)','Plant protein',45, [91,2500,42,6,9,5.5,5,6, .15,.55,.18,.03,1.1,.03, 2.0, 1.20,.42,.95,1.00,.40,4.40,1.30,1.55, 40,3,20,50,50,5]],
 ['csm','Cottonseed meal','Plant protein',30, [91,2000,40,2,13,6.5,2,4, .20,1.1,.30,.04,1.4,.04, .9, 1.10,.50,1.10,1.00,.40,3.80,1.05,1.45, 20,3,30,100,100,10]],
 ['guar','Guar meal (korma)','Plant protein',32, [90,1900,40,4,8,5,3,4, .20,.50,.15,.05,1.0,.05, 1.5, 1.40,.35,.80,1.00,.35,4.40,1.00,1.30, 4,2,20,50,50,5]],
 ['sesame','Sesame cake','Plant protein',35, [92,2400,40,8,6,11,3,4, 2.0,1.2,.30,.05,1.1,.05, 3.5, .85,1.00,1.60,1.15,.55,4.00,1.30,1.60, 8,3,20,50,50,5]],
 ['fish','Fish meal 55%','Animal protein',70, [92,2800,55,8,1,22,0,0, 5.0,3.0,2.8,1.0,.8,1.4, .2, 3.60,1.30,1.75,1.90,.50,2.80,1.95,2.35, 0,5,0,0,0,0]],
 ['mbm','Meat & bone meal 45%','Animal protein',40, [94,2200,45,9,2,35,0,0, 10,5.0,4.8,.70,.55,.70, .4, 1.90,.55,.85,1.20,.22,2.70,1.10,1.65, 0,5,0,0,0,0]],
 ['pbm','Poultry by-product meal','Animal protein',60, [93,3000,60,13,2,15,0,0, 4.5,2.6,2.4,.50,.55,.50, 2.5, 2.90,1.05,1.70,1.95,.45,3.60,2.00,2.55, 0,3,0,0,0,0]],
 ['blood','Blood meal (spray-dried)','Animal protein',60, [93,3030,88,0.8,0.5,2.8,0,0, .12,.21,.20,.42,.36,.30, .1, 6.90,.95,1.75,3.70,1.10,3.40,.63,6.80, 0,0,0,0,0,0]],
 ['soyoil','Soybean oil','Oil & fat',115, [99,8800,0,99,0,0,0,0, 0,0,0,0,0,0, 52, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['rbo','Rice bran oil','Oil & fat',105, [99,8300,0,99,0,0,0,0, 0,0,0,0,0,0, 35, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['palm','Palm oil','Oil & fat',95, [99,7600,0,99,0,0,0,0, 0,0,0,0,0,0, 10, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['lime','Limestone powder','Mineral',4, [99,0,0,0,0,96,0,0, 38,0,0,0,0,0, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['shell','Shell grit','Mineral',6, [99,0,0,0,0,95,0,0, 37,0,0,0,0,0, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['dcp','DCP (18% P)','Mineral',55, [98,0,0,0,0,90,0,0, 23,18,17,.05,0,0, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['mcp','MCP (22.7% P)','Mineral',70, [98,0,0,0,0,85,0,0, 16,22.7,21,.05,0,0, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['salt','Salt','Mineral',8, [99,0,0,0,0,99,0,0, 0,0,0,39,0,60, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['soda','Sodium bicarbonate','Mineral',40, [99,0,0,0,0,63,0,0, 0,0,0,27,0,0, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['lyshcl','L-Lysine HCl 98.5%','Amino acid',140, [99,4000,94,0,0,0,0,0, 0,0,0,0,0,19, 0, 78.8,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['lyss','L-Lysine sulphate 70%','Amino acid',110, [98,3400,75,0,0,0,0,0, 0,0,0,0,0,0, 0, 54.6,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['met','DL-Methionine 99%','Amino acid',260, [99,5000,58,0,0,0,0,0, 0,0,0,0,0,0, 0, 0,99,99,0,0,0,0,0, 0,0,0,0,0,0]],
 ['thr','L-Threonine 98.5%','Amino acid',160, [99,3600,72,0,0,0,0,0, 0,0,0,0,0,0, 0, 0,0,0,98.5,0,0,0,0, 0,0,0,0,0,0]],
 ['val','L-Valine 96.5%','Amino acid',600, [99,4500,72,0,0,0,0,0, 0,0,0,0,0,0, 0, 0,0,0,0,0,0,0,96.5, 0,0,0,0,0,0]],
 ['arg','L-Arginine 98.5%','Amino acid',700, [99,3700,198,0,0,0,0,0, 0,0,0,0,0,0, 0, 0,0,0,0,0,98.5,0,0, 0,0,0,0,0,0]],
 ['ile','L-Isoleucine 90%','Amino acid',1200, [99,4500,60,0,0,0,0,0, 0,0,0,0,0,0, 0, 0,0,0,0,0,0,90,0, 0,0,0,0,0,0]],
 ['trp','L-Tryptophan 98%','Amino acid',1100, [99,5000,84,0,0,0,0,0, 0,0,0,0,0,0, 0, 0,0,0,0,98,0,0,0, 0,0,0,0,0,0]],
 ['vitpx','Vitamin premix','Premix',600, [95,0,0,0,0,0,0,0, 0,0,0,0,0,0, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['tmpx','Trace mineral premix','Premix',120, [95,0,0,0,0,80,0,0, 0,0,0,0,0,0, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]],
 ['choline','Choline chloride 60%','Premix',90, [95,0,0,0,0,0,0,0, 0,0,0,0,0,10, 0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0]]
];

/* Recommended maximum inclusion (%): [broiler young, broiler older, layer young, layer laying]. null = no limit */
const REC = {
  brice:[20,30,20,30], wheat:[20,40,25,40], sorghum:[15,30,20,30], bajra:[10,20,15,25],
  ricepol:[5,8,8,10], dorb:[3,6,8,10], wbran:[2,4,8,10], ddgs:[5,10,8,12], rddgs:[5,10,8,10], mgm:[5,8,5,6],
  ffsb:[10,15,8,12], sfm:[4,8,6,10], rsm:[3,5,4,6], gnc:[3,5,3,5], csm:[2,4,2,3], guar:[1,3,2,3], sesame:[3,5,3,5],
  fish:[3,3,2,2], mbm:[3,5,4,5], pbm:[4,6,3,4], blood:[2,3,2,2], soyoil:[4,6,2,4], rbo:[3,5,2,4], palm:[1,3,2,3],
  lime:[2,2,2.5,11], shell:[1,1,1,8], dcp:[2.5,2.5,2.5,2.5], mcp:[2,2,2,2], salt:[.4,.4,.4,.4], soda:[.3,.3,.3,.3],
  lyshcl:[.6,.6,.4,.4], lyss:[.8,.8,.6,.6], met:[.5,.5,.4,.4], thr:[.4,.4,.3,.3], val:[.2,.2,.15,.15],
  arg:[.3,.3,.2,.2], ile:[.2,.2,.15,.15], trp:[.1,.1,.1,.1]
};
const REC_WHY = {
  brice:'starch digestibility and cost', wheat:'NSP viscosity without xylanase', sorghum:'tannins', bajra:'fibre and tannins',
  ricepol:'rancidity of the oil', dorb:'fibre and phytate', wbran:'fibre and NSP', ddgs:'variability and mycotoxins', rddgs:'low lysine, fibre and batch variability', mgm:'pigment and AA balance',
  ffsb:'trypsin inhibitors if under-processed', sfm:'fibre', rsm:'glucosinolates; fishy egg taint in brown layers', gnc:'aflatoxin risk',
  csm:'gossypol; yolk discoloration in layers', guar:'gums and saponins', sesame:'oxalates and phytate', fish:'fishy taint and gizzard erosion',
  mbm:'quality variation and Salmonella risk', pbm:'quality variation', blood:'very low isoleucine, palatability and heat damage', soyoil:'pellet quality and rancidity', rbo:'pellet quality and rancidity',
  palm:'poor fat digestion in young birds', lime:'calcium excess', shell:'calcium excess', dcp:'phosphorus excess', mcp:'phosphorus excess',
  salt:'wet litter', soda:'wet litter and acid-base', lyshcl:'imbalance', lyss:'imbalance', met:'imbalance', thr:'imbalance', val:'imbalance',
  arg:'imbalance', ile:'imbalance', trp:'imbalance'
};
const DEFAULT_ON = ['maize','brice','bajra','dorb','ddgs','sbm46','sfm','rsm','mbm','soyoil','lime','dcp','salt','soda','lyshcl','met','thr','vitpx','tmpx','choline'];
const FIXED = {broiler:{vitpx:.05, tmpx:.10, choline:.06}, layer:{vitpx:.05, tmpx:.10, choline:.05}};

/* Mycotoxin limits for complete feed (ppb). Editable per formula. */
const MYCO = {
  young: {afb1:10, ota:100, zen:1000, don:5000, fum:20000, t2:250},
  older: {afb1:20, ota:100, zen:1000, don:5000, fum:20000, t2:250}
};
const MYCO_NOTE = 'Defaults follow EU feed limits for poultry (AFB1, Directive 2002/32/EC), EU guidance values (OTA, DON, fumonisins: 2006/576/EC; T-2+HT-2: 2013/165/EU) and a FarmX caution level for zearalenone. Adjust to BIS / FSSAI or your own policy.';

/* ---- Phases: complete specs [min, max] ---- */
const PH = (o) => o;
const PHASES = {
  prestarter: PH({label:'Prestarter', sp:'broiler', stage:'young', age:'0–10 days', mid:5,
    spec:{me:[2975,3025],cp:[22,null],cf:[null,3.5],ca:[.90,1.00],avp:[.45,.50],na:[.16,.23],k:[.60,1.00],cl:[.17,.30],deb:[200,300],la:[1.0,null],
          lys:[1.28,null],met:[.51,null],mc:[.96,null],thr:[.86,null],trp:[.21,null],arg:[1.37,null],ile:[.87,null],val:[.97,null]}}),
  starter: PH({label:'Starter', sp:'broiler', stage:'young', age:'11–21 days', mid:16,
    spec:{me:[3025,3075],cp:[21,null],cf:[null,4],ca:[.84,.95],avp:[.42,.47],na:[.16,.23],k:[.60,1.00],cl:[.17,.30],deb:[200,300],la:[1.0,null],
          lys:[1.18,null],met:[.47,null],mc:[.89,null],thr:[.79,null],trp:[.19,null],arg:[1.26,null],ile:[.80,null],val:[.91,null]}}),
  grower: PH({label:'Grower', sp:'broiler', stage:'older', age:'22–35 days', mid:28,
    spec:{me:[3100,3150],cp:[19.5,null],cf:[null,5],ca:[.76,.86],avp:[.38,.43],na:[.16,.23],k:[.60,1.00],cl:[.16,.30],deb:[200,300],la:[1.0,null],
          lys:[1.08,null],met:[.43,null],mc:[.82,null],thr:[.72,null],trp:[.17,null],arg:[1.15,null],ile:[.73,null],val:[.83,null]}}),
  finisher: PH({label:'Finisher', sp:'broiler', stage:'older', age:'36 days to market', mid:42,
    spec:{me:[3150,3200],cp:[18.5,null],cf:[null,5],ca:[.70,.80],avp:[.35,.40],na:[.16,.23],k:[.60,1.00],cl:[.16,.30],deb:[200,300],la:[1.0,null],
          lys:[1.02,null],met:[.41,null],mc:[.78,null],thr:[.68,null],trp:[.16,null],arg:[1.09,null],ile:[.69,null],val:[.79,null]}}),
  chick: PH({label:'Chick', sp:'layer', stage:'young', age:'0–6 weeks', mid:3,
    spec:{me:[2850,2950],cp:[19,null],cf:[null,5],ca:[1.00,1.10],avp:[.45,.50],na:[.16,.20],k:[.50,1.00],cl:[.16,.25],deb:[180,280],la:[1.0,null],
          lys:[.95,null],met:[.42,null],mc:[.74,null],thr:[.65,null],trp:[.18,null],arg:[1.00,null],ile:[.66,null],val:[.70,null]}}),
  lgrower: PH({label:'Grower', sp:'layer', stage:'young', age:'7–16 weeks', mid:11.5,
    spec:{me:[2750,2850],cp:[16,null],cf:[null,6],ca:[.90,1.00],avp:[.40,.45],na:[.16,.20],k:[.50,1.00],cl:[.16,.25],deb:[180,280],la:[1.0,null],
          lys:[.75,null],met:[.33,null],mc:[.60,null],thr:[.52,null],trp:[.15,null],arg:[.80,null],ile:[.53,null],val:[.58,null]}}),
  developer: PH({label:'Developer (pre-lay)', sp:'layer', stage:'young', age:'17–18 weeks', mid:17.5, intake:85,
    spec:{me:[2750,2850],cp:[16.5,null],cf:[null,6],ca:[2.00,2.50],avp:[.42,.46],na:[.16,.20],k:[.50,1.00],cl:[.16,.25],deb:[180,280],la:[1.0,null],
          lys:[.75,null],met:[.36,null],mc:[.64,null],thr:[.55,null],trp:[.16,null],arg:[.80,null],ile:[.55,null],val:[.60,null]}}),
  phase1: PH({label:'Layer phase 1', sp:'layer', stage:'older', age:'19–45 weeks', mid:32, intake:105,
    spec:{me:[2700,2800],cp:[16.5,null],cf:[null,6],ca:[3.90,4.20],avp:[.40,.45],na:[.16,.20],k:[.50,.90],cl:[.16,.28],deb:[180,280],la:[1.2,null],
          lys:[.78,null],met:[.38,null],mc:[.68,null],thr:[.55,null],trp:[.17,null],arg:[.82,null],ile:[.62,null],val:[.68,null]}}),
  phase2: PH({label:'Layer phase 2', sp:'layer', stage:'older', age:'46–65 weeks', mid:55.5, intake:110,
    spec:{me:[2680,2780],cp:[15.5,null],cf:[null,6],ca:[4.10,4.40],avp:[.36,.40],na:[.16,.20],k:[.50,.90],cl:[.16,.28],deb:[180,280],la:[1.1,null],
          lys:[.73,null],met:[.36,null],mc:[.64,null],thr:[.52,null],trp:[.16,null],arg:[.77,null],ile:[.58,null],val:[.64,null]}}),
  phase3: PH({label:'Layer phase 3', sp:'layer', stage:'older', age:'66 weeks +', mid:72, intake:112,
    spec:{me:[2650,2750],cp:[15,null],cf:[null,6],ca:[4.20,4.60],avp:[.32,.36],na:[.16,.20],k:[.50,.90],cl:[.16,.28],deb:[180,280],la:[1.0,null],
          lys:[.70,null],met:[.34,null],mc:[.61,null],thr:[.50,null],trp:[.15,null],arg:[.73,null],ile:[.55,null],val:[.61,null]}})
};
const PHASE_ORDER = {broiler:['prestarter','starter','grower','finisher'], layer:['chick','lgrower','developer','phase1','phase2','phase3']};
const AGE_UNIT = {broiler:'days', layer:'weeks'};

/* Breed factors on the base spec: AA multiplier, ME shift (kcal), Ca shift (%) */
const BREEDS = {
  broiler:[
    {id:'cobb500', n:'Cobb 500', aa:1.00, me:0, ca:0},
    {id:'ross308', n:'Ross 308', aa:1.03, me:0, ca:0},
    {id:'aaplus',  n:'Arbor Acres Plus', aa:1.01, me:0, ca:0},
    {id:'vencobb400', n:'Vencobb 400', aa:0.97, me:-25, ca:0}],
  layer:[
    {id:'bv300', n:'BV-300', aa:1.00, me:0, ca:0},
    {id:'hyw80', n:'Hy-Line W-80', aa:1.02, me:10, ca:0},
    {id:'hybrown', n:'Hy-Line Brown', aa:0.98, me:0, ca:0},
    {id:'lsl', n:'Lohmann LSL-Lite', aa:0.99, me:0, ca:0.05},
    {id:'lbrown', n:'Lohmann Brown-Classic', aa:0.98, me:0, ca:0.05}]
};

/* Recommended-range checks (independent of the spec you set) */
const RULES = [
  {sp:'broiler', k:'na',  op:'>', v:.23, msg:'Sodium above 0.23% raises water intake and wet litter.'},
  {sp:'broiler', k:'k',   op:'>', v:1.0, msg:'Potassium above 1.0% raises water intake and wet litter.'},
  {sp:'broiler', k:'cl',  op:'>', v:.30, msg:'Chloride above 0.30% can depress growth and acid-base balance.'},
  {sp:'broiler', k:'deb', op:'<', v:180, msg:'Electrolyte balance below 180 mEq/kg can reduce growth, especially in heat.'},
  {sp:'broiler', k:'deb', op:'>', v:300, msg:'Electrolyte balance above 300 mEq/kg raises water intake and wet litter.'},
  {sp:'broiler', stage:'young', k:'cf', op:'>', v:4, msg:'Crude fibre above 4% in young broilers limits energy intake.'},
  {sp:'broiler', stage:'older', k:'cf', op:'>', v:5, msg:'Crude fibre above 5% limits energy intake.'},
  {sp:'broiler', stage:'young', k:'ca', op:'>', v:1.05, msg:'Calcium above 1.05% in chicks ties up phosphorus and zinc.'},
  {sp:'broiler', k:'ee',  op:'>', v:8, msg:'Fat above 8% weakens pellet quality and raises rancidity risk.'},
  {sp:'layer', stage:'older', k:'ca', op:'<', v:3.5, msg:'Calcium below 3.5% in lay risks thin shells.'},
  {sp:'layer', stage:'older', k:'ca', op:'>', v:4.8, msg:'Calcium above 4.8% risks kidney damage and lower intake.'},
  {sp:'layer', stage:'young', k:'ca', op:'>', v:1.2, msg:'Calcium above 1.2% before the developer phase can damage kidneys.', phases:['chick','lgrower']},
  {sp:'layer', stage:'older', k:'avp', op:'<', v:.30, msg:'Available P below 0.30% in lay risks cage-layer fatigue.'},
  {sp:'layer', stage:'older', k:'la', op:'<', v:1.0, msg:'Linoleic acid below 1.0% reduces egg size.'},
  {sp:'layer', k:'na',  op:'>', v:.22, msg:'Sodium above 0.22% causes wet droppings.'},
  {sp:'layer', k:'cf',  op:'>', v:7,   msg:'Crude fibre above 7% limits energy intake.'},
  {sp:'*', k:'ee', op:'>', v:9, msg:'Fat above 9% weakens pellets and raises rancidity risk.'}
];

/* Enzymes and additives now come from the FarmX marketplace catalog (see 20_catalog.js). */
const BANNED = [/colistin/i];   // prohibited for food-producing animals and feed in India (2019)

/* ---- Ready-made formulas ---- */
const GALLERY = [
  {name:'Cobb 500 prestarter, maize-soy', sp:'broiler', breed:'cobb500', phase:'prestarter', tag:'Maize-soy, phytase, low fibre', mod:{off:['dorb','ddgs','sfm','rsm','bajra']}},
  {name:'Cobb 500 starter, maize-soy', sp:'broiler', breed:'cobb500', phase:'starter', tag:'Maize-soy with phytase', mod:{off:['ddgs','mbm','brice','bajra','dorb','sfm','rsm']}},
  {name:'Ross 308 starter, high digestibility', sp:'broiler', breed:'ross308', phase:'starter', tag:'Fish meal, full-fat soya, protease', mod:{on:['fish','ffsb'], off:['dorb','sfm','rsm','ddgs'], enz:['pro']}},
  {name:'Vencobb 400 grower with DDGS', sp:'broiler', breed:'vencobb400', phase:'grower', tag:'DDGS, xylanase', mod:{enz:['xyl']}},
  {name:'Cobb 500 finisher, least cost', sp:'broiler', breed:'cobb500', phase:'finisher', tag:'By-products, full enzyme stack', mod:{on:['ricepol','sorghum'], enz:['nsp','pro']}},
  {name:'Ross 308 finisher, wheat-based', sp:'broiler', breed:'ross308', phase:'finisher', tag:'Wheat 30% with xylanase', mod:{on:['wheat'], min:{wheat:25}, enz:['xyl']}},
  {name:'BV-300 chick, maize-soy', sp:'layer', breed:'bv300', phase:'chick', tag:'Clean starter for pullets', mod:{off:['dorb','ddgs','mbm','rsm','sfm']}},
  {name:'BV-300 grower, DORB-rich', sp:'layer', breed:'bv300', phase:'lgrower', tag:'Fibre for gut and crop development', mod:{on:['wbran'], enz:['xyl']}},
  {name:'BV-300 developer, pre-lay', sp:'layer', breed:'bv300', phase:'developer', tag:'Calcium build-up before lay', mod:{on:['shell']}},
  {name:'Hy-Line W-80 phase 1, peak lay', sp:'layer', breed:'hyw80', phase:'phase1', tag:'Peak production', mod:{}},
  {name:'Lohmann LSL-Lite phase 2', sp:'layer', breed:'lsl', phase:'phase2', tag:'Persistency', mod:{}},
  {name:'BV-300 phase 3, shell strength', sp:'layer', breed:'bv300', phase:'phase3', tag:'Shell grit 4% fixed', mod:{min:{shell:4}}},
  {name:'Hy-Line Brown phase 1, no mustard', sp:'layer', breed:'hybrown', phase:'phase1', tag:'Avoids fishy taint in brown eggs', mod:{off:['rsm','fish']}}
];

/* ---- Regression equations ---- */
const EQUATIONS = {
  wpsa:{n:'WPSA / EC 86/174 (compound feed)', f:v => 37.07*v.cp + 81.97*v.ee + 39.89*v.starch + 31.10*v.sugar,
        txt:'ME (kcal/kg) = 37.07·CP + 81.97·EE + 39.89·Starch + 31.10·Sugars'},
  cc:{n:'Carpenter & Clegg (1956)', f:v => 53 + 38*(v.cp + 2.25*v.ee + 1.1*v.starch + v.sugar),
      txt:'ME (kcal/kg) = 53 + 38 × (CP + 2.25·EE + 1.1·Starch + Sugars)'}
};

'use strict';

/* =====================================================================
   Breed-manual specifications and the Breeder (parent stock) species.
   Values transcribed from the published manuals named in each "src".
   Developer: keep these as data rows in the backend (breed × phase × nutrient),
   with the manual edition, so a new edition is a data update, not code.
   ===================================================================== */

/* manual values -> app spec: single values become minimums; ME, Ca and avP get a working window */
function manSpec(o){
  const s = {};
  if(o.me != null) s.me = [o.me, o.me + 50];
  if(o.cp != null) s.cp = [o.cp, null];
  ['lys','met','mc','thr','trp','arg','ile','val'].forEach(k => { if(o[k] != null) s[k] = [o[k], null]; });
  if(o.ca != null) s.ca = Array.isArray(o.ca) ? o.ca : [o.ca, +(o.ca + (o.ca > 2 ? .15 : .1)).toFixed(2)];
  if(o.avp != null) s.avp = [o.avp, +(o.avp + .05).toFixed(2)];
  ['na','cl','k'].forEach(k => { if(o[k] != null) s[k] = o[k]; });
  if(o.la != null) s.la = [o.la, null];
  return s;
}
const ROSS_BR = 'Ross Broiler Nutrition Specifications 2022 (Aviagen), Table 2, as-hatched 2.0–3.5 kg';
const COBB_BR = 'Cobb500 Broiler Performance & Nutrition Supplement 2022, small-bird market table';
const ROSS_PS = 'Ross 308 AP Parent Stock Nutrition Specifications 2021 (Aviagen)';
const NaClK_R = {na:[.18,.23], cl:[.18,.23], k:[.60,.90]};
const NaClK_C = {na:[.16,.23], cl:[.16,.30], k:[.60,.95]};
const ROSS_BROILER = {
  prestarter:{man:'Starter, 0–10 days', spec:manSpec(Object.assign({me:2975, cp:23.0, lys:1.32, met:.55, mc:1.00, thr:.88, val:1.00, ile:.88, arg:1.40, trp:.21, ca:.95, avp:.50, la:1.25}, NaClK_R))},
  starter:   {man:'Grower, 11–24 days', spec:manSpec(Object.assign({me:3050, cp:21.5, lys:1.18, met:.51, mc:.92, thr:.79, val:.91, ile:.80, arg:1.27, trp:.19, ca:.75, avp:.42, la:1.20}, NaClK_R))},
  grower:    {man:'Finisher 1, 25–39 days', spec:manSpec(Object.assign({me:3100, cp:19.5, lys:1.08, met:.48, mc:.86, thr:.72, val:.84, ile:.75, arg:1.17, trp:.17, ca:.65, avp:.36, la:1.00}, NaClK_R))},
  finisher:  {man:'Finisher 2, 40 days to market', spec:manSpec(Object.assign({me:3125, cp:18.0, lys:1.02, met:.45, mc:.82, thr:.68, val:.80, ile:.70, arg:1.12, trp:.16, ca:.60, avp:.34, la:1.00}, NaClK_R))}
};
const COBB_BROILER = {
  prestarter:{man:'Starter, 0–8 days', spec:manSpec(Object.assign({me:2900, cp:21, lys:1.26, met:.48, mc:.94, trp:.21, thr:.86, arg:1.36, val:.96, ile:.81, ca:.96, avp:.54, la:1.20}, NaClK_C))},
  starter:   {man:'Grower 1, 9–18 days', spec:manSpec(Object.assign({me:2950, cp:19, lys:1.16, met:.47, mc:.88, trp:.18, thr:.78, arg:1.25, val:.88, ile:.75, ca:.80, avp:.40, la:1.20}, NaClK_C))},
  grower:    {man:'Grower 2, 19–28 days', spec:manSpec(Object.assign({me:3020, cp:18, lys:1.08, met:.44, mc:.83, trp:.19, thr:.71, arg:1.18, val:.82, ile:.70, ca:.74, avp:.37, la:1.00}, NaClK_C))},
  finisher:  {man:'Finisher, 29 days +', spec:manSpec(Object.assign({me:3100, cp:17, lys:1.04, met:.43, mc:.80, trp:.18, thr:.67, arg:1.13, val:.80, ile:.69, ca:.72, avp:.36, la:1.00}, NaClK_C))}
};

/* ---- Breeder (parent stock) species: female phases from the Ross 308 AP PS manual, ages in weeks ---- */
const PS = (o, nck) => Object.assign(manSpec(Object.assign(o, nck)), {cf:[null, 6], deb:[180, 280], la:[1.25, null]});
Object.assign(PHASES, {
  bstarter:  {label:'Starter', sp:'breeder', stage:'young', age:'0–4 weeks', mid:2, spec:PS({me:2800, cp:19.0, lys:.95, met:.45, mc:.82, thr:.70, trp:.18, arg:1.12, ile:.68, val:.80, ca:1.05, avp:.50}, {na:[.20,.23], cl:[.18,.23], k:[.60,.90]})},
  bgrower:   {label:'Grower', sp:'breeder', stage:'young', age:'5–19 weeks', mid:12, spec:PS({me:2800, cp:14.0, lys:.53, met:.36, mc:.62, thr:.52, trp:.15, arg:.78, ile:.50, val:.60, ca:.92, avp:.46}, {na:[.20,.23], cl:[.20,.35], k:[.60,.90]})},
  prebreeder:{label:'Pre-breeder', sp:'breeder', stage:'older', age:'19 weeks to 5% lay', mid:21.5, spec:PS({me:2800, cp:14.0, lys:.48, met:.34, mc:.59, thr:.50, trp:.15, arg:.75, ile:.45, val:.57, ca:1.50, avp:.45}, {na:[.20,.23], cl:[.20,.35], k:[.60,.90]})},
  breeder1:  {label:'Breeder 1', sp:'breeder', stage:'older', age:'5% lay to 32 weeks', mid:28, spec:PS({me:2800, cp:15.0, lys:.62, met:.38, mc:.62, thr:.55, trp:.15, arg:.85, ile:.52, val:.64, ca:3.00, avp:.36}, {na:[.18,.23], cl:[.18,.23], k:[.70,.90]})},
  breeder2:  {label:'Breeder 2', sp:'breeder', stage:'older', age:'33–50 weeks', mid:41.5, spec:PS({me:2800, cp:14.0, lys:.56, met:.35, mc:.56, thr:.53, trp:.14, arg:.82, ile:.50, val:.60, ca:3.20, avp:.34}, {na:[.18,.23], cl:[.18,.23], k:[.65,.90]})},
  breeder3:  {label:'Breeder 3', sp:'breeder', stage:'older', age:'51 weeks +', mid:58, spec:PS({me:2800, cp:13.0, lys:.52, met:.34, mc:.52, thr:.51, trp:.13, arg:.79, ile:.49, val:.56, ca:3.40, avp:.32}, {na:[.18,.23], cl:[.18,.23], k:[.60,.90]})},
  bmale:     {label:'Male (production)', sp:'breeder', stage:'older', age:'25 weeks +', mid:40, male:true, spec:PS({me:2800, cp:12.0, lys:.35, met:.33, mc:.58, thr:.43, trp:.15, arg:.68, ile:.41, val:.47, ca:.70, avp:.35}, {na:[.18,.20], cl:[.20,.23], k:[.60,.75]})}
});
PHASE_ORDER.breeder = ['bstarter','bgrower','prebreeder','breeder1','breeder2','breeder3'];
const EXTRA_PHASES = {broiler:[], layer:[], breeder:['bmale']};
AGE_UNIT.breeder = 'weeks';
FIXED.breeder = {vitpx:.05, tmpx:.10, choline:.05};
const ROSS_PS_PH = {bstarter:'Starter, 0–28 days', bgrower:'Grower, 29–133 days', prebreeder:'Pre-breeder, 134 days to 5% production', breeder1:'Breeder 1, 5% to 224 days', breeder2:'Breeder 2, 225–350 days', breeder3:'Breeder 3, 351 days +', bmale:'Male diet, 175 days +'};

/* Breeds marketed in India. "man" = values from the breed manual; otherwise the FarmX generic table with breed factors. */
BREEDS.broiler = [
  {id:'cobb430y', n:'Cobb 430Y (Vencobb)', aa:1, me:0, ca:0},
  {id:'cobb500', n:'Cobb 500', aa:1, me:0, ca:0},
  {id:'ross308ap', n:'Ross 308 AP', aa:1, me:0, ca:0},
  {id:'ross308', n:'Ross 308', aa:1, me:0, ca:0},
  {id:'aaplus', n:'Arbor Acres Plus', aa:1.01, me:0, ca:0},
  {id:'vencobb400', n:'Vencobb 400', aa:0.97, me:-25, ca:0}];
BREEDS.layer = [
  {id:'bv300', n:'BV-300', aa:1.00, me:0, ca:0},
  {id:'hyw80', n:'Hy-Line W-80', aa:1.02, me:10, ca:0},
  {id:'hybrown', n:'Hy-Line Brown', aa:0.98, me:0, ca:0},
  {id:'bovansw', n:'Bovans White', aa:1.00, me:0, ca:0},
  {id:'bovansb', n:'Bovans Brown', aa:0.98, me:0, ca:0},
  {id:'lsl', n:'Lohmann LSL-Lite', aa:0.99, me:0, ca:0.05},
  {id:'lbrown', n:'Lohmann Brown-Classic', aa:0.98, me:0, ca:0.05}];
BREEDS.breeder = [{id:'ross308ap_ps', n:'Ross 308 AP parent stock', aa:1, me:0, ca:0}];

const BREED_SPECS = {
  ross308ap:{src:ROSS_BR, ph:ROSS_BROILER},
  ross308:{src:ROSS_BR, ph:ROSS_BROILER},
  cobb500:{src:COBB_BR, ph:COBB_BROILER},
  cobb430y:{src:COBB_BR + '. Venkateshwara’s Cobb 430Y table is not published: drop the 430Y guide in “Grab specs from a breed manual” to replace these', ph:COBB_BROILER, stand:true},
  ross308ap_ps:{src:ROSS_PS, ph:Object.fromEntries(Object.keys(ROSS_PS_PH).map(p => [p, {man:ROSS_PS_PH[p], spec:PHASES[p].spec}]))}
};
const GENERIC_SRC = {broiler:'FarmX generic broiler table with breed factors (no manual transcribed)', layer:'FarmX generic layer table with breed factors: manual values not transcribed yet', breeder:'Ross 308 AP parent-stock values'};
function breedSrc(breedId, phase){
  const B = BREED_SPECS[breedId];
  if(B && B.ph[phase]) return {manual:!B.stand, stand:!!B.stand, src:B.src, man:B.ph[phase].man};
  const sp = (Object.keys(BREEDS).find(s => BREEDS[s].some(b => b.id === breedId))) || 'broiler';
  return {manual:false, src:GENERIC_SRC[sp], man:''};
}

/* =====================================================================
   FarmX Feed Formulator — engine
   ===================================================================== */
const clone = o => JSON.parse(JSON.stringify(o));
const isNum = v => v !== null && v !== '' && v !== undefined && !isNaN(+v);
let _uid = 1; const uid = () => 'u' + (_uid++).toString(36) + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2,5);

function baseIng(id){
  const r = ROWS.find(x => x[0] === id); if(!r) return null;
  const v = {}; COLS.forEach((k,i) => v[k] = r[4][i] || 0); v.deb = debOf(v);
  return {id:r[0], name:r[1], grp:r[2], price:r[3], stock:0, v, src:'FarmX reference'};
}
function mkLib(){ return ROWS.map(r => baseIng(r[0])); }

function findBreed(id){ for(const sp in BREEDS){ const b = BREEDS[sp].find(x => x.id === id); if(b) return b; } return null; }
function stageOf(f){ return f.phase !== 'custom' && PHASES[f.phase] ? PHASES[f.phase].stage : (f.stage || 'older'); }
function recIdx(f){ return (f.sp === 'broiler' ? 0 : 2) + (stageOf(f) === 'young' ? 0 : 1); }
const refId = id => REC[id] ? id : String(id).split('_')[0];   // lab lots ("maize_u…") follow their parent ingredient
function recFor(f, id){ const r = REC[refId(id)]; return r ? r[recIdx(f)] : null; }
const recWhy = id => REC_WHY[refId(id)] || 'quality';

function breedSpec(phase, breedId){
  const p = PHASES[phase]; const b = findBreed(breedId) || {aa:1, me:0, ca:0};
  const s = {};
  const bm = typeof BREED_SPECS !== 'undefined' && BREED_SPECS[breedId] && BREED_SPECS[breedId].ph[phase];
  if(bm){   /* breed-manual values over the generic phase table (fibre, electrolyte balance stay generic) */
    for(const k in p.spec) s[k] = p.spec[k].slice();
    for(const k in bm.spec) s[k] = bm.spec[k].slice();
    const lim = MYCO[p.stage]; TOX.forEach(k => s[k] = [null, lim[k]]); return s;
  }
  for(const k in p.spec){
    let [mn, mx] = p.spec[k];
    if(AA.includes(k) && mn != null) mn = +(mn*b.aa).toFixed(3);
    if(k === 'me'){ if(mn != null) mn += b.me; if(mx != null) mx += b.me; }
    if(k === 'ca' && b.ca){ if(mn != null) mn = +(mn + b.ca).toFixed(2); if(mx != null) mx = +(mx + b.ca).toFixed(2); }
    s[k] = [mn, mx];
  }
  const lim = MYCO[p.stage];
  TOX.forEach(k => s[k] = [null, lim[k]]);
  return s;
}

/* Piecewise-linear interpolation of specs by exact age (days for broilers, weeks for layers) */
function specAtAge(sp, breedId, age){
  const list = PHASE_ORDER[sp].map(p => ({p, mid:PHASES[p].mid, s:breedSpec(p, breedId)}));
  if(age <= list[0].mid) return {spec:clone(list[0].s), near:list[0].p};
  if(age >= list[list.length-1].mid) return {spec:clone(list[list.length-1].s), near:list[list.length-1].p};
  let i = 0; while(age > list[i+1].mid) i++;
  const A = list[i], B = list[i+1], t = (age - A.mid)/(B.mid - A.mid);
  const spec = {};
  const keys = new Set([...Object.keys(A.s), ...Object.keys(B.s)]);
  keys.forEach(k => {
    const a = A.s[k] || [null,null], b = B.s[k] || [null,null], out = [null,null];
    for(let j = 0; j < 2; j++){
      if(a[j] != null && b[j] != null){ const d = NUTMAP[k] ? NUTMAP[k].d : 2; out[j] = +(a[j] + (b[j]-a[j])*t).toFixed(Math.max(d,2)); }
      else out[j] = t < .5 ? a[j] : b[j];
    }
    spec[k] = out;
  });
  return {spec, near: t < .5 ? A.p : B.p};
}

/* Scale nutrient concentrations to actual feed intake (layers): conc = daily need ÷ intake */
const INTAKE_KEYS = ['cp','ca','avp','na','la', ...AA];
function scaleForIntake(spec, refIntake, intake){
  const s = clone(spec); const f = refIntake/intake;
  INTAKE_KEYS.forEach(k => { if(!s[k]) return; s[k] = s[k].map(v => v == null ? null : +(v*f).toFixed(3)); });
  return s;
}

/* Default maximum inclusion for an ingredient in a formula (lots inherit their parent's limit) */
function defaultMax(f, g){
  const id = g.refOf || g.id;
  let max = REC[id] ? REC[id][recIdx(f)] : 100;
  if(id === 'maize') max = 70; if(id === 'sbm46' || id === 'sbm44') max = 45;
  if(f.phase === 'developer' && id === 'lime') max = 6;
  if(f.phase === 'developer' && id === 'shell') max = 2;
  if(g.maxDefault != null && isNum(g.maxDefault)) max = +g.maxDefault;
  return max;
}
function defaultRatios(sp){ return sp === 'broiler' ? [{num:'ca', den:'avp', min:1.8, max:2.3, on:true}] : []; }
function defaultGroups(sp, stage){
  return {'Animal protein':[null, 6], 'Cereal by-product':[null, sp==='broiler' && stage==='young' ? 8 : 15], 'Oil & fat':[null, 6], 'Plant protein':[null,null], 'Cereal':[null,null]};
}

function newFormula(lib, sp, breedId, phase){
  const P = PHASES[phase]; const stage = P.stage;
  const f = {id:uid(), name:'', sp, breed:breedId, phase, stage, age:null, intake:P.intake||null,
    ing:{}, spec:breedSpec(phase, breedId), ratios:defaultRatios(sp), groups:defaultGroups(sp, stage),
    enz:defaultEnz(), add:defaultAdd(), tons:10, note:'', form:'mash', range:{mode:'phase', from:null, to:null, placed:'', dFrom:'', dTo:''}, farm:'Sri Lakshmi Poultry Farm', shed:'SHED-03', batch:'B-2026-14', costCap:null, noRaise:{}};
  f.priceSpec = [null, null]; f.decisions = [];
  for(const g of lib){
    let on = DEFAULT_ON.includes(g.id) || (g.src !== 'FarmX reference' && !g.refOf);
    let min = 0, max = defaultMax(f, g);
    if(g.id === 'shell') on = sp !== 'broiler' && (phase === 'developer' || phase === 'prebreeder' || (stage === 'older' && !PHASES[phase].male));
    if(sp === 'layer' && g.id === 'soda') on = false;
    const fx = FIXED[sp][g.id]; if(fx != null){ min = fx; max = fx; }
    f.ing[g.id] = {on, min, max};
  }
  const b = findBreed(breedId); f.name = (b ? b.n + ' ' : '') + P.label;
  return f;
}

/* =====================================================================
   Two-phase simplex, Bland's rule.  minimise c·x  s.t. rows, x ≥ 0
   ===================================================================== */
function lp(c, cons){
  const n = c.length, EPS = 1e-9;
  const rows = cons.map(k => {
    let a = k.a.slice(), b = k.b, op = k.op;
    let s = 0; for(const v of a) s = Math.max(s, Math.abs(v));
    if(s > 0){ a = a.map(v => v/s); b = b/s; }
    if(b < 0){ a = a.map(v => -v); b = -b; op = op === '<=' ? '>=' : op === '>=' ? '<=' : '='; }
    return {a, b, op};
  });
  const m = rows.length;
  let nS = 0, nA = 0; rows.forEach(r => { if(r.op !== '=') nS++; if(r.op !== '<=') nA++; });
  const N = n + nS + nA; const T = [], B = [];
  let s = n, ar = n + nS;
  for(const r of rows){
    const row = new Float64Array(N+1);
    for(let j = 0; j < n; j++) row[j] = r.a[j] || 0;
    if(r.op === '<='){ row[s] = 1; B.push(s++); }
    else if(r.op === '>='){ row[s++] = -1; row[ar] = 1; B.push(ar++); }
    else { row[ar] = 1; B.push(ar++); }
    row[N] = r.b; T.push(row);
  }
  const isArt = j => j >= n + nS;
  const inB = new Uint8Array(N); B.forEach(j => inB[j] = 1);
  const piv = (r, col) => {
    const pr = T[r], pv = pr[col];
    for(let j = 0; j <= N; j++) pr[j] /= pv;
    for(let i = 0; i < m; i++){
      if(i === r) continue; const fct = T[i][col];
      if(fct !== 0){ const ri = T[i]; for(let j = 0; j <= N; j++) ri[j] -= fct*pr[j]; }
    }
    inB[B[r]] = 0; B[r] = col; inB[col] = 1;
  };
  const run = (cost, ok) => {
    for(let it = 0; it < 60000; it++){
      let e = -1;
      for(let j = 0; j < N; j++){
        if(inB[j] || !ok(j)) continue;
        let d = cost[j];
        for(let i = 0; i < m; i++){ const cb = cost[B[i]]; if(cb) d -= cb*T[i][j]; }
        if(d < -1e-9){ e = j; break; }
      }
      if(e < 0) return 'ok';
      let l = -1, best = Infinity;
      for(let i = 0; i < m; i++){
        const v = T[i][e];
        if(v > EPS){ const q = T[i][N]/v; if(q < best - 1e-12 || (q < best + 1e-12 && B[i] < B[l])){ best = q; l = i; } }
      }
      if(l < 0) return 'unbounded';
      piv(l, e);
    }
    return 'iterlimit';
  };
  if(nA){
    const c1 = new Float64Array(N); for(let j = n+nS; j < N; j++) c1[j] = 1;
    run(c1, () => true);
    let w = 0; for(let i = 0; i < m; i++) if(isArt(B[i])) w += T[i][N];
    if(w > 1e-7) return {status:'infeasible'};
    for(let i = 0; i < m; i++) if(isArt(B[i])){
      for(let j = 0; j < n+nS; j++) if(!inB[j] && Math.abs(T[i][j]) > 1e-9){ piv(i, j); break; }
    }
  }
  const c2 = new Float64Array(N); for(let j = 0; j < n; j++) c2[j] = c[j];
  const st = run(c2, j => !isArt(j));
  if(st !== 'ok') return {status:st};
  const x = new Array(n).fill(0);
  for(let i = 0; i < m; i++) if(B[i] < n) x[B[i]] = Math.max(0, T[i][N]);
  return {status:'optimal', x};
}

/* =====================================================================
   Formula model
   ===================================================================== */
const gpt = a => (a.unit === 'kg' ? a.dose*1000 : +a.dose) || 0;   // grams per tonne

function modelVars(f, lib, priceOv){
  const vars = [];
  for(const g of lib){
    const o = f.ing[g.id]; if(!o || !o.on) continue;
    const price = priceOv && priceOv[g.id] != null ? priceOv[g.id] : g.price;
    const locked = isNum(o.lock);
    vars.push({id:g.id, name:g.name, grp:g.grp, price:+price||0, min:locked ? +o.lock : (+o.min||0), max:locked ? +o.lock : (isNum(o.max) ? +o.max : 100), v:g.v, kind:'ing', locked});
  }
  for(const e of f.enz){
    if(!e.on || !(e.dose > 0)) continue;
    const pct = e.dose/1e4;
    const sc = (e.dose/(e.ref||e.dose)) * (e.cons/100);
    const v = {}; NK.forEach(k => v[k] = e.m[k] ? 100*e.m[k]*sc/pct : 0);
    vars.push({id:'enz_'+e.id, name:e.n, grp:'Enzyme', price:+e.price||0, min:pct, max:pct, v, kind:'enz'});
  }
  for(const a of f.add){
    const pct = gpt(a)/1e4; if(!(pct > 0)) continue;
    vars.push({id:'add_'+a.uid, name:a.n, grp:a.cat, price:+a.price||0, min:pct, max:pct, v:{}, kind:'add'});
  }
  return vars;
}

function addStructural(f, vars, off, Ntot, cons){
  const row = () => new Array(Ntot).fill(0);
  let r = row(); vars.forEach((v,j) => r[off+j] = 1); cons.push({a:r, op:'=', b:100});
  vars.forEach((v,j) => {
    if((v.min > 0 || v.locked) && Math.abs(v.min - v.max) < 1e-12){ r = row(); r[off+j] = 1; cons.push({a:r, op: v.min > 0 ? '=' : '<=', b:v.min}); return; }
    const soft = v.kind === 'ing' && !v.locked;   // ingredient limits are tagged so a diagnosis can ask the vet about them
    if(v.min > 0){ r = row(); r[off+j] = 1; cons.push({a:r, op:'>=', b:v.min, tag:soft ? {type:'ing', id:v.id, name:v.name, t:'min', val:v.min} : undefined}); }
    if(v.max < 100){ r = row(); r[off+j] = 1; cons.push({a:r, op:'<=', b:v.max, tag:soft ? {type:'ing', id:v.id, name:v.name, t:'max', val:v.max} : undefined}); }
  });
  for(const g in f.groups){
    const [mn, mx] = f.groups[g]; const idx = vars.map((v,j) => v.grp === g ? j : -1).filter(j => j >= 0);
    if(!idx.length) continue;
    if(isNum(mn)){ r = row(); idx.forEach(j => r[off+j] = 1); cons.push({a:r, op:'>=', b:+mn, tag:{type:'group', g, t:'min', val:+mn}}); }
    if(isNum(mx)){ r = row(); idx.forEach(j => r[off+j] = 1); cons.push({a:r, op:'<=', b:+mx, tag:{type:'group', g, t:'max', val:+mx}}); }
  }
}
function addNutritional(f, vars, off, Ntot, cons){
  const row = () => new Array(Ntot).fill(0); let r;
  for(const k of NK){
    const s = f.spec[k]; if(!s) continue;
    if(isNum(s[0])){ r = row(); vars.forEach((v,j) => r[off+j] = v.v[k]||0); cons.push({a:r, op:'>=', b:100*s[0], tag:{type:'nut', k, t:'min', val:+s[0]}}); }
    if(isNum(s[1])){ r = row(); vars.forEach((v,j) => r[off+j] = v.v[k]||0); cons.push({a:r, op:'<=', b:100*s[1], tag:{type:'nut', k, t:'max', val:+s[1]}}); }
  }
  for(const q of f.ratios){
    if(!q.on) continue;
    if(isNum(q.min)){ r = row(); vars.forEach((v,j) => r[off+j] = (v.v[q.num]||0) - q.min*(v.v[q.den]||0)); cons.push({a:r, op:'>=', b:0, tag:{type:'ratio', q, t:'min', val:+q.min}}); }
    if(isNum(q.max)){ r = row(); vars.forEach((v,j) => r[off+j] = (v.v[q.num]||0) - q.max*(v.v[q.den]||0)); cons.push({a:r, op:'<=', b:0, tag:{type:'ratio', q, t:'max', val:+q.max}}); }
  }
  /* Feed price spec, ₹/kg: Σ price·x/100 */
  const ps = f.priceSpec || [];
  if(isNum(ps[0])){ r = row(); vars.forEach((v,j) => r[off+j] = v.price); cons.push({a:r, op:'>=', b:100*ps[0], tag:{type:'price', t:'min', val:+ps[0]}}); }
  if(isNum(ps[1])){ r = row(); vars.forEach((v,j) => r[off+j] = v.price); cons.push({a:r, op:'<=', b:100*ps[1], tag:{type:'price', t:'max', val:+ps[1]}}); }
}

function analyse(f, vars, x){
  const out = {x:{}, nut:{}, cost:0};
  vars.forEach((v,j) => { out.x[v.id] = x[j]; out.cost += v.price*10*x[j]; });
  NK.forEach(k => out.nut[k] = vars.reduce((s,v,j) => s + (v.v[k]||0)*x[j]/100, 0));
  out.items = vars.map((v,j) => ({id:v.id, name:v.name, grp:v.grp, kind:v.kind, pct:x[j], price:v.price}))
                  .filter(i => i.pct > 1e-7).sort((a,b) => b.pct - a.pct);
  out.binding = {};
  NK.forEach(k => {
    const s = f.spec[k]; if(!s) return; const val = out.nut[k]; const tol = Math.max(1e-6, Math.abs(val)*5e-4);
    if(isNum(s[0]) && Math.abs(val - s[0]) <= tol) out.binding[k] = 'min';
    if(isNum(s[1]) && Math.abs(val - s[1]) <= tol) out.binding[k] = 'max';
  });
  const ps = f.priceSpec || [], kgc = out.cost/1000;
  out.priceBind = isNum(ps[1]) && Math.abs(kgc - ps[1]) < 5e-4*Math.max(1, ps[1]) ? 'max' : isNum(ps[0]) && Math.abs(kgc - ps[0]) < 5e-4*Math.max(1, ps[0]) ? 'min' : null;
  /* ingredients held at their own limits (these, not specs, may be what sets the cost) */
  out.atLim = {};
  vars.forEach((v,j) => { if(v.kind !== 'ing' || Math.abs(v.min - v.max) < 1e-9) return;
    if(v.max < 100 && x[j] >= v.max - 1e-6) out.atLim[v.id] = 'max';
    else if(v.min > 0 && x[j] <= v.min + 1e-6) out.atLim[v.id] = 'min'; });
  return out;
}

function describeTag(t, d){
  if(t.type === 'nut'){ const N = NUTMAP[t.k]; return {label:N.n + (t.t==='min'?' minimum':' maximum'), k:t.k, t:t.t, unit:N.u, from:t.val, to: t.t==='min' ? t.val - d/100 : t.val + d/100}; }
  if(t.type === 'price') return {label:'Feed price ' + (t.t==='min'?'minimum':'maximum') + ' (₹/kg)', price:true, t:t.t, unit:'₹/kg', from:t.val, to: t.t==='min' ? t.val - d/100 : t.val + d/100};
  if(t.type === 'ing') return {label:t.name + ' ' + (t.t === 'min' ? 'minimum' : 'maximum'), id:t.id, ing:true, t:t.t, unit:'%', from:t.val, to: t.t === 'min' ? t.val - d : t.val + d};
  if(t.type === 'group') return {label:t.g + ' group ' + (t.t==='min'?'minimum':'maximum'), g:t.g, t:t.t, unit:'%', from:t.val, to: t.t==='min' ? t.val - d : t.val + d};
  return {label:NUTMAP[t.q.num].n + ' : ' + NUTMAP[t.q.den].n + ' ratio ' + t.t, ratio:t.q, t:t.t, unit:'', from:t.val, to:null};
}

function solveFormula(f, lib, opts){
  opts = opts || {};
  const vars = modelVars(f, lib, opts.priceOv);
  const n = vars.length; const cons = [];
  addStructural(f, vars, 0, n, cons); addNutritional(f, vars, 0, n, cons);
  const c = vars.map(v => v.price);
  const res = lp(c, cons);
  if(res.status === 'optimal') return Object.assign({status:'optimal', vars}, analyse(f, vars, res.x));
  if(opts.noElastic) return {status:res.status, vars};
  const tagged = cons.filter(k => k.tag && k.tag.type !== 'price' && k.tag.type !== 'ing'); const nt = tagged.length;   // price and ingredient limits stay hard here
  cons.forEach(k => { for(let i = 0; i < nt; i++) k.a.push(0); });
  tagged.forEach((k,i) => k.a[n+i] = k.op === '>=' ? 1 : -1);
  const c2 = c.concat(tagged.map(k => 1e7/(Math.abs(k.b)+1)));
  const r2 = lp(c2, cons);
  if(r2.status !== 'optimal') return {status:'infeasible', vars, relax:[], hard:true};
  const relax = [];
  tagged.forEach((k,i) => { const d = r2.x[n+i]; if(d > 1e-6) relax.push(describeTag(k.tag, d)); });
  return {status:'infeasible', vars, relax};
}

/* =====================================================================
   Feasibility check — explains WHY a formula can’t be made
   ===================================================================== */
function checkFeasibility(f, lib){
  const vars = modelVars(f, lib); const n = vars.length; const issues = [];
  const sumMin = vars.reduce((s,v) => s + v.min, 0), sumMax = vars.reduce((s,v) => s + v.max, 0);
  if(sumMin > 100 + 1e-6) issues.push({kind:'total', text:`Minimum and fixed inclusions add up to ${sumMin.toFixed(2)}%, more than 100%.`, fix:'Lower some minimums or fixed doses (premix, enzymes, additives).'});
  if(sumMax < 100 - 1e-6) issues.push({kind:'total', text:`Maximum inclusions add up to only ${sumMax.toFixed(2)}%, so the diet can’t reach 100%.`, fix:'Switch on more ingredients or raise their maximums.'});
  for(const k of NK){ const s = f.spec[k]; if(s && isNum(s[0]) && isNum(s[1]) && +s[0] > +s[1]) issues.push({kind:'nut', k, t:'min', text:`${NUTMAP[k].n} minimum ${fmtN(k,s[0])} is above its maximum ${fmtN(k,s[1])}.`, fix:'Correct one of the two values on the Nutrients tab.'}); }
  for(const g of lib){ const o = f.ing[g.id]; if(o && o.on && isNum(o.min) && isNum(o.max) && +o.min > +o.max) issues.push({kind:'total', text:`${g.name}: minimum ${o.min}% is above maximum ${o.max}%.`, fix:'Correct the limits on the Ingredients tab.'}); }
  const base = []; addStructural(f, vars, 0, n, base);
  const structOK = lp(new Array(n).fill(0), base).status === 'optimal';
  if(!structOK && !issues.length) issues.push({kind:'total', text:'Ingredient limits and group limits conflict: no mix of 100% satisfies them.', fix:'Check group minimums against the ingredients switched on.'});
  const ranges = {};
  if(structOK){
    const seen = new Set(issues.filter(i => i.k).map(i => i.k));
    for(const k of NK){
      const s = f.spec[k]; if(!s || (!isNum(s[0]) && !isNum(s[1])) || seen.has(k)) continue;
      const coef = vars.map(v => v.v[k]||0);
      const lo = lp(coef, clone(base)), hi = lp(coef.map(x => -x), clone(base));
      if(lo.status !== 'optimal' || hi.status !== 'optimal') continue;
      const mn = coef.reduce((a,c,j) => a + c*lo.x[j], 0)/100, mx = coef.reduce((a,c,j) => a + c*hi.x[j], 0)/100;
      ranges[k] = [mn, mx];
      const N = NUTMAP[k], tol = Math.max(1e-6, Math.abs(mx)*1e-4);
      const offIng = lib.filter(g => !(f.ing[g.id] && f.ing[g.id].on));
      if(isNum(s[0]) && +s[0] > mx + tol){
        const better = offIng.filter(g => (g.v[k]||0) > mx).sort((a,b) => b.v[k]-a.v[k]).slice(0,3).map(g => g.name);
        issues.push({kind:'nut', k, t:'min', text:`${N.n} minimum ${fmtN(k,s[0])} can’t be reached: the most these ingredients can supply is ${fmtN(k,mx)}.`,
          fix: better.length ? 'Switch on ' + better.join(', ') + ', raise maximums of rich ingredients, or lower the minimum.' : 'Raise maximums of rich ingredients or lower the minimum.', to:mx});
      }
      if(isNum(s[1]) && +s[1] < mn - tol){
        const better = offIng.filter(g => (g.v[k]||0) < mn).sort((a,b) => a.v[k]-b.v[k]).slice(0,3).map(g => g.name);
        issues.push({kind:'nut', k, t:'max', text:`${N.n} maximum ${fmtN(k,s[1])} can’t be met: the least these ingredients can give is ${fmtN(k,mn)}.`,
          fix: (better.length ? 'Switch on ' + better.join(', ') + ', ' : '') + 'lower minimums or fixed items rich in it, or raise the maximum.', to:mn});
      }
    }
  }
  const ps = f.priceSpec || [];
  if(structOK && isNum(ps[1])){
    const lo = lp(vars.map(v => v.price), clone(base));
    if(lo.status === 'optimal'){ const cheapest = vars.reduce((s,v,j) => s + v.price*lo.x[j], 0)/100;
      if(cheapest > +ps[1] + 1e-6) issues.push({kind:'price', text:`Price maximum ₹${fx2(ps[1])}/kg is below the cheapest possible mix of these ingredients (₹${fx2(cheapest)}/kg), even ignoring nutrients.`, fix:'Allow cheaper ingredients or lower fixed items.'}); }
  }
  if(isNum(ps[0]) && isNum(ps[1]) && +ps[0] > +ps[1]) issues.push({kind:'price', text:'Price minimum is above the price maximum.', fix:'Correct the price spec on the Nutrients tab.'});
  const res = solveFormula(f, lib);
  let plans = [];
  if(res.status !== 'optimal'){
    const a = planFixes(f, lib, 'limits'), b = planFixes(f, lib, 'add');
    plans = [a, b];
    if(a.ok && b.ok && !b.changes.some(c => c.type === 'add')) plans = [a];   // no new ingredient needed: one plan is enough
    if(isNum(ps[1])){
      const r0 = solveFormula(Object.assign(clone(f), {priceSpec:[null, null]}), lib, {noElastic:true});
      if(r0.status === 'optimal' && r0.cost/1000 > +ps[1] + 1e-6)
        issues.push({kind:'price', text:`The least-cost feed meeting every nutrient spec costs ₹${fx2(r0.cost/1000)}/kg, above your ₹${fx2(ps[1])}/kg ceiling.`, fix: plans.some(p => p.ok) ? 'Cheaper ingredient options are listed below.' : 'No ingredient change in this database reaches it: raise the ceiling, add a cheaper ingredient to the database, or update prices.'});
    }
    if(!issues.length)
      issues.push({kind:'combo', text:'Each spec can be met on its own, but not all at the same time with these ingredients and limits.', fix: plans.some(p => p.ok) ? 'Use one of the ingredient options above.' : 'No ingredient change in this database fixes it; see the last resort below.'});
  }
  return {feasible: res.status === 'optimal', issues, relax: res.relax || [], res, ranges, plans};
}
const fx2 = v => (+v).toFixed(2);

/* =====================================================================
   Ingredient-first fix plans. Nutrient specs, price spec, ratios and
   mycotoxin limits stay HARD; ingredient limits, group limits and fixed
   ingredient doses become soft (penalised), and in "add" mode switched-off
   ingredients from the database may enter. The cheapest set of changes wins,
   then the least-cost diet among equal-change plans.
   ===================================================================== */
const PLAN_W = {
  limits:{maxRec:1, min:2, group:3, maxOver:6, fixed:10},
  add:   {add:1, maxRec:3, min:4, group:5, maxOver:10, fixed:15}
};
function planFixes(f, lib, mode){
  const W = PLAN_W[mode], BIG = 1e4;
  const vars = modelVars(f, lib).map(v => Object.assign({}, v));
  if(mode === 'add'){
    for(const g of lib){
      const o = f.ing[g.id]; if(o && o.on) continue; if(g.grp === 'Premix') continue;
      if(isCostIng(f, g)) continue;                                       // auto plans use cheaper ingredients only
      vars.push({id:g.id, name:g.name, grp:g.grp, price:+g.price||0, min:0, max:defaultMax(f, g), v:g.v, kind:'ing', cand:true});
    }
  }
  const n = vars.length, slack = [], sp = [];
  const addS = (w, info) => { slack.push({w, info}); return n + slack.length - 1; };
  const R = (terms, op, b) => sp.push({terms, op, b});
  R(vars.map((v,j) => [j,1]), '=', 100);
  vars.forEach((v,j) => {
    if(v.kind !== 'ing'){ R([[j,1]], '=', v.min); return; }
    if(v.cand){ R([[j,1]], '<=', v.max); return; }
    if(v.locked){ R([[j,1]], '=', v.min); return; }                    // inclusion lock: never moved
    const rec = recFor(f, v.id);
    const costly = isCostIng(f, v);
    if(v.min > 0 && Math.abs(v.min - v.max) < 1e-12){
      if(v.grp === 'Premix' || costly){ R([[j,1]], '=', v.min); return; }      // never trade vitamins / trace minerals for cost
      const w = W.fixed/Math.min(1, Math.max(v.min, .1));              // small fixed doses are costly to move
      const up = addS(w, {type:'fixed', j}), dn = addS(w, {type:'fixed', j});
      R([[j,1],[up,-1],[dn,1]], '=', v.min); return;
    }
    if(v.min > 0){ const s = addS(W.min, {type:'min', j}); R([[j,1],[s,1]], '>=', v.min); }
    if(v.max < 100 && costly){ R([[j,1]], '<=', v.max); return; }     // cost ingredient: inclusion may not rise
    if(v.max < 100){
      const terms = [[j,1]];
      const room = rec != null && rec > v.max ? rec - v.max : 0;
      if(room > 0){ const s1 = addS(W.maxRec, {type:'max', j}); terms.push([s1,-1]); R([[s1,1]], '<=', room); }
      const s2 = addS(W.maxOver, {type:'max', j}); terms.push([s2,-1]);
      R(terms, '<=', v.max);
    }
  });
  for(const g in f.groups){
    const [mn, mx] = f.groups[g]; const idx = vars.map((v,j) => v.grp === g ? j : -1).filter(j => j >= 0);
    if(!idx.length) continue;
    if(isNum(mn)){ const s = addS(W.group, {type:'group', g, t:'min'}); R(idx.map(j => [j,1]).concat([[s,1]]), '>=', +mn); }
    if(isNum(mx)){ const s = addS(W.group, {type:'group', g, t:'max'}); R(idx.map(j => [j,1]).concat([[s,-1]]), '<=', +mx); }
  }
  const Ntot = n + slack.length;
  const cons = sp.map(k => { const a = new Array(Ntot).fill(0); k.terms.forEach(([j,c]) => a[j] += c); return {a, op:k.op, b:k.b}; });
  const nut = []; addNutritional(f, vars, 0, n, nut);
  nut.forEach(k => { for(let i = n; i < Ntot; i++) k.a.push(0); cons.push(k); });
  const c = vars.map(v => v.price + (v.cand ? BIG*W.add : 0)).concat(slack.map(s => BIG*s.w));
  const res = lp(c, cons);
  const label = mode === 'limits' ? 'Raise limits of cheaper ingredients' : 'Add cheaper ingredients from the database';
  if(res.status !== 'optimal') return {mode, label, ok:false, changes:[]};
  const x = res.x, changes = [];
  vars.forEach((v,j) => {
    if(v.kind !== 'ing') return;
    const xj = x[j], o = f.ing[v.id] || {}, rec = recFor(f, v.id);
    if(v.cand){ if(xj > 0.01) changes.push({type:'add', id:v.id, name:v.name, at:xj, max:v.max, overRec: rec != null && xj > rec + 1e-6}); return; }
    if(v.min > 0 && Math.abs(v.min - v.max) < 1e-12){
      if(Math.abs(xj - v.min) > 0.005) changes.push({type:'fixed', id:v.id, name:v.name, from:v.min, to:xj});
      return;
    }
    if(v.max < 100 && xj > v.max + 0.005) changes.push({type:'max', id:v.id, name:v.name, from:v.max, to:Math.ceil(xj*100)/100, overRec: rec != null && xj > rec + 1e-6, rec});
    if(v.min > 0 && xj < v.min - 0.005) changes.push({type:'min', id:v.id, name:v.name, from:v.min, to:Math.floor(xj*100)/100, drop: xj < 0.01});
  });
  slack.forEach((s,i) => { if(s.info.type !== 'group') return; const d = x[n+i]; if(d <= 1e-4) return;
    const [mn, mx] = f.groups[s.info.g]; const from = s.info.t === 'min' ? +mn : +mx;
    changes.push({type:'group', g:s.info.g, t:s.info.t, from, to: s.info.t === 'min' ? Math.floor((from - d)*100)/100 : Math.ceil((from + d)*100)/100}); });
  const plan = {mode, label, ok:true, changes};
  const f2 = applyPlan(clone(f), plan, lib);
  const r2 = solveFormula(f2, lib, {noElastic:true});
  plan.res = r2.status === 'optimal' ? r2 : null;
  plan.warn = plan.res ? warningsFor(f2, r2, lib).length : null;
  return plan;
}
function applyPlan(f, plan, lib){
  for(const c of plan.changes){
    if(c.type === 'add'){ const g = lib.find(x => x.id === c.id); f.ing[c.id] = {on:true, min:0, max: Math.max(c.max, Math.ceil(c.at*100)/100)}; }
    if(c.type === 'max') f.ing[c.id].max = c.to;
    if(c.type === 'min') f.ing[c.id].min = Math.max(0, c.to);
    if(c.type === 'fixed'){ f.ing[c.id].min = Math.floor(c.to*100)/100; f.ing[c.id].max = Math.ceil(c.to*100)/100; }
    if(c.type === 'group'){ f.groups[c.g][c.t === 'min' ? 0 : 1] = c.to; }
  }
  return f;
}
function fmtN(k, v){ const N = NUTMAP[k]; return (+v).toFixed(N.d) + (N.u === '%' ? '%' : ' ' + N.u); }

/* =====================================================================
   Warnings: recommended limits, nutrient ranges, mycotoxins
   ===================================================================== */
function warningsFor(f, res, lib){
  const W = [];
  if(!res || (res.status !== 'optimal' && res.status !== 'manual')) return W;
  const stage = stageOf(f);
  for(const it of res.items){
    if(it.kind !== 'ing') continue;
    const rec = recFor(f, it.id);
    if(rec != null && it.pct > rec + 1e-6) W.push({lvl:'amber', type:'Ingredient', text:`${it.name} at ${it.pct.toFixed(2)}% is above the recommended ${rec}% (${recWhy(it.id)}).`});
  }
  for(const r of RULES){
    if(r.sp !== '*' && r.sp !== f.sp) continue;
    if(r.stage && r.stage !== stage) continue;
    if(r.phases && !r.phases.includes(f.phase)) continue;
    const v = res.nut[r.k];
    if((r.op === '>' && v > r.v + 1e-9) || (r.op === '<' && v < r.v - 1e-9))
      W.push({lvl:'amber', type:'Nutrient', text:`${NUTMAP[r.k].n} ${fmtN(r.k, v)}: ${r.msg}`});
  }
  const myco = mycoReport(f, res, lib);
  myco.rows.forEach(m => {
    if(m.ratio > 1) W.push({lvl:'red', type:'Mycotoxin', text:`${m.name} ${m.level.toFixed(1)} ppb exceeds the limit of ${m.limit} ppb.`});
    else if(m.ratio > .8) W.push({lvl:'red', type:'Mycotoxin', text:`${m.name} ${m.level.toFixed(1)} ppb is ${Math.round(m.ratio*100)}% of the ${m.limit} ppb limit.`});
    else if(m.ratio > .5) W.push({lvl:'amber', type:'Mycotoxin', text:`${m.name} ${m.level.toFixed(1)} ppb is ${Math.round(m.ratio*100)}% of the ${m.limit} ppb limit.`});
  });
  myco.lots.forEach(l => W.push({lvl:l.lvl, type:'Mycotoxin', text:l.text}));
  if(myco.index > 1) W.push({lvl:'amber', type:'Mycotoxin', text:`Several mycotoxins together reach ${Math.round(myco.index*100)}% of limits combined; effects can add up.`});
  if(myco.max > .5 && !myco.binder) W.push({lvl:'amber', type:'Mycotoxin', text:'No toxin binder in the formula. Add one on the Additives tab.'});
  f.add.forEach(a => {
    if(BANNED.some(rx => rx.test(a.n))) W.push({lvl:'red', type:'Therapeutic', text:`${a.n} is prohibited for food-producing animals and feed in India. Remove it.`});
    if(a.cat === 'Therapeutic' && !isNum(a.wd)) W.push({lvl:'amber', type:'Therapeutic', text:`${a.n}: enter the withdrawal period from the product label.`});
  });
  const order = {red:0, amber:1};
  return W.sort((a,b) => order[a.lvl] - order[b.lvl]);
}

function mycoReport(f, res, lib){
  const stage = stageOf(f); const rows = []; const lots = [];
  let index = 0, max = 0;
  TOX.forEach(k => {
    const limit = (f.spec[k] && isNum(f.spec[k][1])) ? +f.spec[k][1] : MYCO[stage][k];
    const level = res.nut[k] || 0; const ratio = limit ? level/limit : 0;
    index += ratio; max = Math.max(max, ratio);
    const contrib = res.items.filter(i => i.kind === 'ing').map(i => { const g = lib.find(x => x.id === i.id); return {name:i.name, ppb:(g.v[k]||0)*i.pct/100}; })
      .filter(c => c.ppb > 0).sort((a,b) => b.ppb - a.ppb).slice(0,3);
    rows.push({k, name:NUTMAP[k].n, level, limit, ratio, contrib});
    res.items.filter(i => i.kind === 'ing').forEach(i => {
      const g = lib.find(x => x.id === i.id); const v = g.v[k] || 0;
      if(limit && v > 2*limit) lots.push({lvl:'red', text:`${g.name} carries ${v} ppb ${NUTMAP[k].n}, over twice the diet limit. Consider rejecting this lot.`});
      else if(limit && v > limit) lots.push({lvl:'amber', text:`${g.name} carries ${v} ppb ${NUTMAP[k].n}, above the diet limit; the optimiser restricts its inclusion.`});
    });
  });
  const binder = f.add.some(a => a.binder || /binder|deactivat/i.test(a.n));
  return {rows, lots, index, max, binder};
}

/* =====================================================================
   Sensitivity: cost of binding specs + ingredient price ranging
   ===================================================================== */
function sensitivity(f, lib){
  const base = solveFormula(f, lib, {noElastic:true});
  if(base.status !== 'optimal') return null;
  const nut = [];
  for(const k of Object.keys(base.binding)){
    const t = base.binding[k], ti = t === 'min' ? 0 : 1, val = +f.spec[k][ti];
    const step = k === 'me' ? 10 : k === 'deb' ? 10 : NUTMAP[k].tox ? 1 : Math.max(.01, +(Math.abs(val)*.01).toFixed(3));
    const f2 = clone(f); f2.spec[k][ti] = t === 'min' ? val + step : val - step;
    const r = solveFormula(f2, lib, {noElastic:true});
    nut.push({k, t, val, step, d: r.status === 'optimal' ? r.cost - base.cost : null});
  }
  /* ingredient limits that hold the cost: value of moving each limit by 1 percentage point */
  const lim = [];
  for(const id of Object.keys(base.atLim || {})){
    const t = base.atLim[id], f2 = clone(f), o = f2.ing[id];
    if(t === 'max') o.max = +o.max + 1; else o.min = Math.max(0, +o.min - 1);
    const r = solveFormula(f2, lib, {noElastic:true});
    lim.push({id, name:(lib.find(g => g.id === id)||{}).name || id, t, val: t === 'max' ? +f.ing[id].max : +f.ing[id].min, rec:recFor(f, id), d: r.status === 'optimal' ? r.cost - base.cost : null});
  }
  const ing = [];
  const keep = (r, id, ref) => r.status === 'optimal' && Math.abs((r.x[id]||0) - ref) <= Math.max(.05, ref*.02);
  const S = (id, p) => solveFormula(f, lib, {priceOv:{[id]:p}, noElastic:true});
  for(const g of lib){
    const o = f.ing[g.id]; if(!o || !o.on || +o.min === +o.max) continue;
    const cur = base.x[g.id] || 0, P = g.price;
    if(cur > 1e-4){
      let lo, hi, a = 0, b = P;
      if(keep(S(g.id, 0), g.id, cur)) lo = 0;
      else { for(let i = 0; i < 8; i++){ const mid = (a+b)/2; if(keep(S(g.id, mid), g.id, cur)) b = mid; else a = mid; } lo = b; }
      a = P; b = P*3;
      if(keep(S(g.id, b), g.id, cur)) hi = null;
      else { for(let i = 0; i < 8; i++){ const mid = (a+b)/2; if(keep(S(g.id, mid), g.id, cur)) a = mid; else b = mid; } hi = a; }
      ing.push({id:g.id, name:g.name, used:true, pct:cur, price:P, lo, hi});
    } else {
      const enters = r => r.status === 'optimal' && (r.x[g.id]||0) > .1;
      let a = 0, b = P, at = null;
      if(enters(S(g.id, 0))){ for(let i = 0; i < 8; i++){ const mid = (a+b)/2; if(enters(S(g.id, mid))) a = mid; else b = mid; } at = a; }
      ing.push({id:g.id, name:g.name, used:false, pct:0, price:P, enterAt:at});
    }
  }
  return {nut, ing, lim};
}

/* =====================================================================
   Formulation sheet (independent or shared-stock multimix)
   ===================================================================== */
function solveSheet(formulas, lib, multimix){
  if(!multimix) return {mode:'independent', results:formulas.map(f => solveFormula(f, lib))};
  const blocks = formulas.map(f => modelVars(f, lib)); const offs = []; let Ntot = 0;
  blocks.forEach(b => { offs.push(Ntot); Ntot += b.length; });
  const cons = [];
  formulas.forEach((f,i) => { addStructural(f, blocks[i], offs[i], Ntot, cons); addNutritional(f, blocks[i], offs[i], Ntot, cons); });
  const c = new Array(Ntot).fill(0);
  blocks.forEach((b,i) => b.forEach((v,j) => c[offs[i]+j] = v.price*10*(+formulas[i].tons||0)));
  for(const g of lib){
    if(!(g.stock > 0)) continue;
    const r = new Array(Ntot).fill(0); let any = false;
    blocks.forEach((b,i) => b.forEach((v,j) => { if(v.id === g.id){ r[offs[i]+j] = 10*(+formulas[i].tons||0); any = true; } }));
    if(any) cons.push({a:r, op:'<=', b:g.stock*1000});
  }
  const res = lp(c, cons);
  if(res.status !== 'optimal') return {mode:'multimix', status:res.status, results:formulas.map(() => ({status:'infeasible', relax:[]}))};
  return {mode:'multimix', status:'optimal',
    results:formulas.map((f,i) => Object.assign({status:'optimal', vars:blocks[i]}, analyse(f, blocks[i], res.x.slice(offs[i], offs[i]+blocks[i].length))))};
}

/* =====================================================================
   Regression tools
   ===================================================================== */
/* New lot from an NIR / lab report: proximate as reported; AA scaled by CP (linear AA:CP regression through the
   reference point); ME scaled by the selected equation’s predicted change; minerals scaled by dry matter. */
function lotFromReport(base, rep, eqKey){
  const v = clone(base.v); const eq = EQUATIONS[eqKey] || EQUATIONS.wpsa;
  const dmNew = isNum(rep.moist) ? 100 - rep.moist : v.dm;
  const dmR = v.dm ? dmNew/v.dm : 1;
  ['ca','tp','avp','na','k','cl'].forEach(k => v[k] = +(v[k]*dmR).toFixed(3));
  const nv = Object.assign({}, v, {cp:+rep.cp, ee:+rep.ee, cf:+rep.cf, ash:isNum(rep.ash) ? +rep.ash : v.ash, starch:isNum(rep.starch) ? +rep.starch : v.starch*dmR, sugar:isNum(rep.sugar) ? +rep.sugar : v.sugar*dmR, dm:dmNew});
  const r = base.v.cp ? nv.cp/base.v.cp : 1;
  AA.forEach(k => nv[k] = +(base.v[k]*r).toFixed(3));
  const pBase = eq.f(base.v), pNew = eq.f(nv);
  if(base.v.me && pBase > 0) nv.me = Math.round(base.v.me * pNew/pBase);
  else nv.me = Math.round(pNew);
  if(isNum(rep.afb1)) nv.afb1 = +rep.afb1;
  nv.deb = debOf(nv);
  return nv;
}
function simulateReading(base){
  const j = (x, p) => +(x*(1 + (Math.random()*2-1)*p)).toFixed(2);
  return {moist:+(100 - base.v.dm + (Math.random()*2-1)*1.2).toFixed(1), cp:j(base.v.cp,.06), ee:j(base.v.ee,.10), cf:j(base.v.cf,.08), ash:j(base.v.ash,.06), starch:j(base.v.starch,.04), sugar:j(base.v.sugar,.10)};
}
function predictCustom(eq, v){ return (+eq.a||0) + ['cp','ee','cf','ash','starch','sugar'].reduce((s,k) => s + (+eq[k]||0)*(+v[k]||0), 0); }

/* =====================================================================
   Live (hand) formula: inclusions typed by the user, no solver.
   Ingredient nutritive values come from the database and are read-only here.
   ===================================================================== */
function manualResult(f, lib, rows){
  const vars = [], x = [];
  for(const r of rows){
    const g = lib.find(q => q.id === r.id); if(!g) continue;
    vars.push({id:g.id, name:g.name, grp:g.grp, price:+g.price||0, min:0, max:100, v:g.v, kind:'ing'}); x.push(Math.max(0, +r.pct || 0));
  }
  modelVars(f, lib).filter(v => v.kind !== 'ing').forEach(v => { vars.push(v); x.push(v.min); });
  const out = analyse(f, vars, x);
  out.status = 'manual'; out.vars = vars;
  out.total = x.reduce((s,v) => s+v, 0);
  out.binding = {};
  return out;
}
/* Status of every spec for a hand formula: ok / lo / hi with the gap */
function specStatus(f, r){
  const list = [];
  for(const n of NUT){
    const s = f.spec[n.k]; if(!s || (!isNum(s[0]) && !isNum(s[1]))) continue;
    const v = r.nut[n.k]; const tol = Math.pow(10, -n.d)/2;
    let st = 'ok', gap = 0;
    if(isNum(s[0]) && v < +s[0] - tol){ st = 'lo'; gap = v - s[0]; }
    else if(isNum(s[1]) && v > +s[1] + tol){ st = 'hi'; gap = v - s[1]; }
    list.push({k:n.k, n, v, min:s[0], max:s[1], st, gap});
  }
  return list;
}

/* How much of each nutrient every ingredient (and enzyme credit) brings to the finished feed */
function contribution(r, k){
  const tot = r.nut[k] || 0;
  return (r.vars || []).map(v => { const pct = r.x[v.id] || 0; const conc = v.v[k] || 0; const c = conc*pct/100;
      return {id:v.id, name:v.name, kind:v.kind, pct, conc, c, share: tot ? c/tot*100 : 0}; })
    .filter(o => o.pct > 1e-7 && Math.abs(o.c) > 1e-9).sort((a,b) => b.c - a.c);
}
/* Full matrix: rows = items in the formula, columns = every nutrient */
const cDec = k => NUTMAP[k].d === 0 ? 1 : Math.max(NUTMAP[k].d, 2);
const cLabel = k => NUTMAP[k].n.replace('Dig. ','').replace(/Electrolyte balance.*/, 'dEB').replace('Fumonisins B1+B2','Fumonisins');
const CONTRIB_GROUPS = [
  {t:'Proximate', ks:['dm','me','cp','ee','cf','ash','starch','sugar']},
  {t:'Minerals and fatty acid', ks:['ca','tp','avp','na','k','cl','deb','la']},
  {t:'Digestible amino acids', ks:['lys','met','mc','thr','trp','arg','ile','val']},
  {t:'Mycotoxins (ppb)', ks:['afb1','ota','zen','don','fum','t2']}
];
function contribMatrix(r){
  const rows = (r.vars || []).filter(v => (r.x[v.id] || 0) > 1e-7).map(v => {
    const pct = r.x[v.id]; const cells = {};
    NK.forEach(k => { const c = (v.v[k] || 0)*pct/100; cells[k] = {c, share: r.nut[k] ? c/r.nut[k]*100 : 0}; });
    return {id:v.id, name:v.name, kind:v.kind, grp:v.grp, pct, cells};
  }).sort((a,b) => b.pct - a.pct);
  return rows;
}


/* =====================================================================
   Optimise without fail.
   When the least-cost solve has no answer, the tool works out:
     A. which ingredient (and group) limits block it, with nutrient specs held;
     B. which nutrient specs can't be met, with ingredient limits held;
     C. the best possible formula if both may give a little (always exists
        unless fixed items alone break the price ceiling).
   The vet then decides in a card: raise or lower the named limits, relax
   specs in their own words, and pick nutrient sources (least cost at top).
   The price ceiling is never relaxed automatically.
   ===================================================================== */
const ELASTIC_W = {ing:2e5, group:2e5, nut:null, ratio:2e4, price:5e6};
function elasticSolve(f, lib, soft){
  const vars = modelVars(f, lib); const n = vars.length; const cons = [];
  addStructural(f, vars, 0, n, cons); addNutritional(f, vars, 0, n, cons);
  const noRaise = f.noRaise || {};
  const tagged = cons.filter(k => k.tag && soft.includes(k.tag.type) && !(k.tag.type === 'ing' && k.tag.t === 'max' && noRaise[k.tag.id]));
  const nt = tagged.length;
  cons.forEach(k => { for(let i = 0; i < nt; i++) k.a.push(0); });
  tagged.forEach((k,i) => k.a[n+i] = k.op === '>=' ? 1 : -1);
  const c = vars.map(v => v.price).concat(tagged.map(k => { const w = ELASTIC_W[k.tag.type]; return w != null ? w : 1e7/(Math.abs(k.b)+1); }));
  const r = lp(c, cons);
  if(r.status !== 'optimal') return {ok:false, vars};
  const x = r.x.slice(0, n), breaks = [];
  tagged.forEach((k,i) => { const d = r.x[n+i]; if(d > 1e-6) breaks.push(describeTag(k.tag, d)); });
  return Object.assign({ok:true, vars, breaks}, analyse(f, vars, x));
}

/* Every database ingredient not switched on, tried as a source for the unmet nutrients (limits held). */
function nutrientSources(f, lib, unmet){
  const out = {}; unmet.forEach(u => out[u.k] = []);
  if(!unmet.length) return out;
  const cand = lib.filter(g => !(f.ing[g.id] && f.ing[g.id].on) && g.grp !== 'Premix');
  cand.forEach(g => {
    const useful = unmet.filter(u => u.t === 'min' ? (g.v[u.k] || 0) > (u.at || 0) : (g.v[u.k] || 0) < (u.at || 0));
    if(!useful.length) return;
    const f2 = clone(f); f2.ing[g.id] = Object.assign({}, f2.ing[g.id] || {}, {on:true, min:0, max:defaultMax(f2, g), lock:null});
    const e = elasticSolve(f2, lib, ['nut','ratio']); if(!e.ok) return;
    const left = new Set(e.breaks.filter(b => b.k).map(b => b.k + b.t));
    const incl = e.x[g.id] || 0;
    useful.forEach(u => {
      const fixes = !left.has(u.k + u.t);
      const rest = e.breaks.filter(b => b.k && !(b.k === u.k && b.t === u.t));
      out[u.k].push({id:g.id, name:g.name, grp:g.grp, price:g.price, content:g.v[u.k] || 0, incl, impact:incl*g.price*10, feed:e.cost/1000, fixes, fixesAll:!e.breaks.length,
        perUnit: (g.v[u.k] || 0) > 0 ? g.price/((g.v[u.k])/(NUTMAP[u.k].u === '%' ? 100 : 1)) : null, rest:rest.map(b => b.label)});
    });
  });
  /* least cost at top: what it costs the formula (inclusion × price), among sources that close the gap first */
  Object.values(out).forEach(L => L.sort((a,b) => (b.fixes - a.fixes) || (a.fixes ? a.impact - b.impact : (a.price - b.price))));
  return out;
}

function diagnose(f, lib){
  const A = elasticSolve(f, lib, ['ing','group']);            // limits may move, specs held
  const B = elasticSolve(f, lib, ['nut','ratio']);            // specs may move, limits held
  const C = elasticSolve(f, lib, ['ing','group','nut','ratio']);
  let price = null;
  if(!C.ok){ const P = elasticSolve(f, lib, ['ing','group','nut','ratio','price']); if(P.ok) price = {need:P.cost/1000, ceiling:(f.priceSpec || [])[1]}; }
  const lim = (A.ok ? A.breaks : C.ok ? C.breaks : []).filter(b => b.ing || b.g);
  const base = B.ok ? B : C.ok ? C : null;
  const unmet = (base ? base.breaks : []).filter(b => b.k).map(b => Object.assign(b, {at:base.nut[b.k], best:b.to}));
  return {limOnly:A.ok, lim, unmet, specOnly:B.ok, best:C.ok ? C : null, price, sources:nutrientSources(f, lib, unmet)};
}

/* Free-text spec decision -> new bound. Accepts a number, "-5%" / "+3%", "accept"/"best", "drop"/"remove", or text with a number in it. */
function parseRelax(text, u){
  const t = String(text || '').trim().toLowerCase(); if(!t) return {keep:true};
  if(/^(keep|no change|hold)/.test(t)) return {keep:true};
  if(/drop|remove|ignore|no (min|max|limit)|delete/.test(t)) return {to:null, how:'dropped'};
  if(/accept|best|achiev/.test(t)) return {to:u.best, how:'accepted best possible'};
  const pc = t.replace(/−/g, '-').match(/^(?:relax\s*(?:by)?\s*)?([+-])?\s*(\d+(?:\.\d+)?)\s*%/);
  if(pc){ const p = +pc[2]*(pc[1] === '+' ? 1 : pc[1] === '-' ? -1 : (u.t === 'min' ? -1 : 1)); return {to:+(u.from*(1 + p/100)).toFixed(4), how:(p > 0 ? '+' : '') + p + '%'}; }
  const m = t.match(/-?\d+(?:\.\d+)?/); if(m) return {to:+m[0], how:'set by vet'};
  return {keep:true, bad:true};
}
const roundOut = (v, t, d) => { const p = Math.pow(10, Math.max(d, 2)); return t === 'min' ? Math.floor(v*p + 1e-9)/p : Math.ceil(v*p - 1e-9)/p; };

/* =====================================================================
   FarmX marketplace catalog — SAMPLE LISTINGS for the reference build.
   Developer: replace MARKET with the marketplace product API
   (GET /products?category=enzyme|additive|supplement|therapeutic&q=...).
   Each listing carries the seller's description text; dose, days and the
   enzyme matrix are read from it (parseDose / parseDays) or from the
   listing's structured "matrix" field when the seller supplies one.
   ===================================================================== */
const MARKET = [
  /* ---- Enzymes: matrix values at the listing's matrix dose (mdose, g/t) ---- */
  {sku:'FX-ENZ-101', cat:'Enzyme', kind:'phytase', n:'FX Phytase 5000 G', seller:'FarmX Store', pack:'25 kg bag', price:900, mdose:100,
   desc:'Heat-stable 6-phytase, 5,000 FTU/g, granular. Recommended dose: 100 g/tonne of feed (500 FTU/kg). Stable to 90 °C conditioning.',
   m:{me:40,cp:.15,ca:.13,avp:.15,na:.03,lys:.010,met:.004,mc:.008,thr:.010,trp:.002,arg:.008,ile:.008,val:.010}},
  {sku:'FX-ENZ-102', cat:'Enzyme', kind:'phytase', n:'FX Phytase 10000 L (liquid, post-pellet)', seller:'Partner seller', pack:'20 L can', price:1400, mdose:50,
   desc:'Liquid phytase 10,000 FTU/ml for post-pellet spraying. Apply 50 ml per tonne (500 FTU/kg) after the cooler.',
   m:{me:40,cp:.15,ca:.13,avp:.15,na:.03,lys:.010,met:.004,mc:.008,thr:.010,trp:.002,arg:.008,ile:.008,val:.010}},
  {sku:'FX-ENZ-103', cat:'Enzyme', kind:'phytase', n:'FX Phytase superdose 1500', seller:'FarmX Store', pack:'25 kg bag', price:900, mdose:300,
   desc:'Phytase for superdosing. Use 300 g/t (1,500 FTU/kg) to break down phytate further and release more phosphorus and energy.',
   m:{me:60,cp:.20,ca:.16,avp:.18,na:.035,lys:.013,met:.005,mc:.010,thr:.013,trp:.003,arg:.010,ile:.010,val:.013}},
  {sku:'FX-ENZ-201', cat:'Enzyme', kind:'xylanase', n:'FX Xylanase 16000', seller:'FarmX Store', pack:'20 kg bag', price:650, mdose:100,
   desc:'Endo-1,4-β-xylanase for wheat, DORB and DDGS diets. Dose: 100 g/ton.',
   m:{me:60,cp:.10}},
  {sku:'FX-ENZ-202', cat:'Enzyme', kind:'nsp', n:'FX NSP Complex (xylanase, glucanase, mannanase)', seller:'Partner seller', pack:'25 kg bag', price:500, mdose:250,
   desc:'Multi-carbohydrase for high-fibre maize–soy–by-product diets. Inclusion 250 g per tonne of complete feed.',
   m:{me:80,cp:.12,lys:.005,thr:.006}},
  {sku:'FX-ENZ-301', cat:'Enzyme', kind:'protease', n:'FX Protease 75', seller:'FarmX Store', pack:'20 kg bag', price:1200, mdose:200,
   desc:'Mono-component serine protease. Use 200 g/MT of feed. Credit amino acids when the diet is reformulated.',
   m:{me:25,cp:.30,lys:.020,met:.007,mc:.012,thr:.020,trp:.004,arg:.020,ile:.015,val:.018}},
  {sku:'FX-ENZ-401', cat:'Enzyme', kind:'mannanase', n:'FX β-Mannanase', seller:'Partner seller', pack:'25 kg bag', price:700, mdose:500,
   desc:'β-mannanase for soybean-meal-rich and copra diets. Dose 0.5 kg/ton.',
   m:{me:50}},
  {sku:'FX-ENZ-402', cat:'Enzyme', kind:'nsp', n:'FX DORB-Zyme multi-enzyme', seller:'Partner seller', pack:'25 kg bag', price:450, mdose:250,
   desc:'Enzyme blend for rice-bran (DORB) diets. Use 250–500 g/tonne depending on DORB level.',
   m:{me:70,cp:.10,avp:.05}},

  /* ---- Additives ---- */
  {sku:'FX-ADD-101', cat:'Additive', n:'Toxin binder (HSCAS clay)', seller:'FarmX Store', pack:'25 kg bag', price:120, binder:true,
   desc:'Hydrated sodium calcium aluminosilicate. Dose: 1 kg/tonne; increase to 2 kg/tonne when aflatoxin risk is high.'},
  {sku:'FX-ADD-102', cat:'Additive', n:'Mycotoxin binder + deactivator', seller:'Partner seller', pack:'25 kg bag', price:320, binder:true,
   desc:'Clay, yeast cell wall and enzymatic deactivator for multi-mycotoxin risk. 1.5 kg per ton of feed.'},
  {sku:'FX-ADD-103', cat:'Additive', n:'Acidifier blend', seller:'FarmX Store', pack:'25 kg bag', price:180,
   desc:'Formic, propionic and lactic acid on a carrier. Inclusion 0.1% of feed.'},
  {sku:'FX-ADD-104', cat:'Additive', n:'Antioxidant (feed)', seller:'FarmX Store', pack:'25 kg bag', price:350,
   desc:'Ethoxyquin-free antioxidant for oils and finished feed. 125 g/tonne.'},
  {sku:'FX-ADD-105', cat:'Additive', n:'Mould inhibitor', seller:'Partner seller', pack:'25 kg bag', price:160,
   desc:'Buffered propionic acid. Use 1–2 kg per tonne depending on grain moisture.'},
  {sku:'FX-ADD-106', cat:'Additive', n:'Pellet binder', seller:'FarmX Store', pack:'25 kg bag', price:90, form:'crumble',
   desc:'Lignosulphonate binder for pelleted and crumbled feed. Use 1 kg/MT.'},
  {sku:'FX-ADD-107', cat:'Additive', n:'Emulsifier (lysolecithin)', seller:'Partner seller', pack:'25 kg bag', price:450,
   desc:'Improves fat digestion in young birds. 500 g/t.'},
  {sku:'FX-ADD-108', cat:'Additive', n:'Phytogenic (essential oils)', seller:'Partner seller', pack:'10 kg bag', price:900,
   desc:'Encapsulated thymol and cinnamaldehyde. 150 g per tonne.'},
  /* ---- Supplements ---- */
  {sku:'FX-SUP-201', cat:'Supplement', n:'Probiotic (Bacillus)', seller:'FarmX Store', pack:'10 kg bag', price:400,
   desc:'Bacillus subtilis spores. 500 g/ton gives about 1 × 10⁹ CFU per kg of feed.'},
  {sku:'FX-SUP-202', cat:'Supplement', n:'Prebiotic (MOS)', seller:'FarmX Store', pack:'25 kg bag', price:350,
   desc:'Mannan-oligosaccharides from yeast cell wall. 1 kg/ton.'},
  {sku:'FX-SUP-203', cat:'Supplement', n:'Sodium butyrate (coated)', seller:'Partner seller', pack:'25 kg bag', price:380,
   desc:'Protected butyrate for gut integrity. 500 g/tonne.'},
  {sku:'FX-SUP-204', cat:'Supplement', n:'Organic trace minerals', seller:'FarmX Store', pack:'25 kg bag', price:550,
   desc:'Zn, Mn, Cu and Fe chelates. Replace 50% of inorganic trace minerals at 500 g/t.'},
  {sku:'FX-SUP-205', cat:'Supplement', n:'Vitamin E + selenium', seller:'FarmX Store', pack:'5 kg pack', price:600,
   desc:'Vitamin E with organic selenium. 250 g/tonne for 7 days during stress.'},
  {sku:'FX-SUP-206', cat:'Supplement', n:'Vitamin C (heat stress)', seller:'FarmX Store', pack:'5 kg pack', price:700, heat:true,
   desc:'Coated ascorbic acid. Use 200 g/tonne during heat stress, for 7 days.'},
  {sku:'FX-SUP-207', cat:'Supplement', n:'Betaine (anhydrous)', seller:'Partner seller', pack:'25 kg bag', price:220, heat:true,
   desc:'Osmolyte and methyl donor for heat stress. 1 kg/tonne; can replace up to 1.5 kg choline chloride 60%.'},
  {sku:'FX-SUP-208', cat:'Supplement', n:'Liver tonic (herbal)', seller:'Partner seller', pack:'5 kg pack', price:300,
   desc:'Herbal hepatoprotective blend. 500 g/ton for 5 days.'},
  {sku:'FX-SUP-209', cat:'Supplement', n:'Vitamin D3 25-OH', seller:'Partner seller', pack:'5 kg pack', price:1500, shell:true,
   desc:'25-hydroxy vitamin D3 for bone and shell quality. 200 g/tonne.'},
  /* ---- Therapeutics: need a prescription; withdrawal comes from the product label ---- */
  {sku:'FX-THR-301', cat:'Therapeutic', n:'Salinomycin 12% (coccidiostat)', seller:'FarmX Store', pack:'25 kg bag', price:450,
   desc:'Ionophore coccidiostat, 12% salinomycin sodium. 60 ppm active: 500 g of product per tonne. Enter withdrawal from the label.'},
  {sku:'FX-THR-302', cat:'Therapeutic', n:'Maduramicin 1% (coccidiostat)', seller:'Partner seller', pack:'25 kg bag', price:520,
   desc:'Ionophore coccidiostat. 5 ppm active, 500 g/tonne. Do not combine with tiamulin.'},
  {sku:'FX-THR-303', cat:'Therapeutic', n:'Diclazuril 0.5% (coccidiostat)', seller:'Partner seller', pack:'10 kg bag', price:1800,
   desc:'Chemical coccidiostat. 1 ppm active, 200 g/t of feed.'},
  {sku:'FX-THR-304', cat:'Therapeutic', n:'Doxycycline 10%', seller:'FarmX Store', pack:'1 kg pack', price:1400, rx:true,
   desc:'Doxycycline hyclate premix. 1 kg per tonne for 5 days. Prescription only.'},
  {sku:'FX-THR-305', cat:'Therapeutic', n:'Tiamulin 10%', seller:'Partner seller', pack:'1 kg pack', price:1600, rx:true,
   desc:'Tiamulin hydrogen fumarate premix. 1.2 kg/ton for 5 days. Prescription only.'},
  {sku:'FX-THR-306', cat:'Therapeutic', n:'Chlortetracycline 15%', seller:'Partner seller', pack:'25 kg bag', price:420, rx:true,
   desc:'CTC premix. 2 kg/tonne for 5 days. Prescription only.'},
  {sku:'FX-THR-307', cat:'Therapeutic', n:'Tylosin 10%', seller:'FarmX Store', pack:'1 kg pack', price:900, rx:true,
   desc:'Tylosin phosphate premix. 1 kg per tonne for 5 days. Prescription only.'}
];
const ENZ_KINDS = {phytase:'Phytase', xylanase:'Xylanase', nsp:'NSP complex', protease:'Protease', mannanase:'Mannanase'};
const mkt = sku => MARKET.find(p => p.sku === sku);

/* ---------------------------------------------------------------------
   Dose parser: reads "100 g/tonne", "1.5 kg per ton", "200 g/MT",
   "0.1% of feed", "50 ml per tonne", "250–500 g/tonne", "50 g per 100 kg",
   "60 ppm active … 12%" from a listing description.
   Returns grams of PRODUCT per tonne of feed, plus what was read.
   --------------------------------------------------------------------- */
function parseDose(desc, name){
  const t = String(desc || '').replace(/,(?=\d{3}\b)/g, '').replace(/\s+/g, ' ');
  const N = '(\\d+(?:\\.\\d+)?)';
  const PER_T = '(?:\\/|per|a|each)\\s*(?:metric\\s*)?(?:tonnes?|tons?|t\\b|mt\\b|1000\\s*kg)';
  const toG = (v, u) => /^kg|^l/i.test(u) ? v*1000 : v;       // ml and g treated as 1:1 for liquids
  let m;
  // range: "250–500 g/tonne"
  m = t.match(new RegExp(N + '\\s*(?:-|–|to)\\s*' + N + '\\s*(g|gm|grams?|kg|kgs?|ml|l)\\b[^.;]{0,25}?' + PER_T, 'i'));
  if(m){ const lo = toG(+m[1], m[3]), hi = toG(+m[2], m[3]); return {gpt:lo, hi, read:m[0], note:'Range on label: lowest dose used'}; }
  // per 100 kg
  m = t.match(new RegExp(N + '\\s*(g|gm|grams?|kg|kgs?|ml)\\b[^.;]{0,25}?(?:\\/|per)\\s*100\\s*kg', 'i'));
  if(m) return {gpt:toG(+m[1], m[2])*10, read:m[0]};
  // per tonne
  m = t.match(new RegExp(N + '\\s*(g|gm|grams?|kg|kgs?|ml|l)\\b[^.;]{0,25}?' + PER_T, 'i'));
  if(m) return {gpt:toG(+m[1], m[2]), read:m[0]};
  // % of feed
  m = t.match(new RegExp(N + '\\s*%\\s*(?:of|in)\\s*(?:the\\s*)?(?:complete\\s*)?feed', 'i'));
  if(m) return {gpt:+m[1]*10000, read:m[0]};
  // ppm active with the product strength in its name ("Salinomycin 12%")
  m = t.match(new RegExp(N + '\\s*(?:ppm|mg\\/kg)', 'i'));
  const strength = String(name || '').match(/(\d+(?:\.\d+)?)\s*%/);
  if(m && strength) return {gpt:+m[1]/(+strength[1]/100), read:m[0] + ' at ' + strength[0], note:'Calculated from active ppm and product strength'};
  return null;
}
function parseDays(desc){ const m = String(desc||'').match(/for\s*(\d+)\s*days?/i); return m ? +m[1] : 0; }
function parseWd(desc){ const m = String(desc||'').match(/withdrawal[^\d]{0,20}(\d+)\s*days?/i); return m ? +m[1] : null; }
function doseUnit(gpt){ return gpt >= 1000 ? {dose:+(gpt/1000).toFixed(3), unit:'kg'} : {dose:+gpt.toFixed(1), unit:'g'}; }

/* Listing -> enzyme entry in a formula. Matrix values are per the listing's matrix dose. */
function enzFromProduct(p){
  const d = parseDose(p.desc, p.n); const dose = d ? d.gpt : p.mdose;
  return {id:uid(), sku:p.sku, n:p.n, kind:p.kind, ref:p.mdose || dose, dose, price:p.price, cons:p.kind === 'phytase' ? 100 : 75, on:true,
    m:clone(p.m || {}), m0:clone(p.m || {}), read:d ? d.read : null, readNote:d ? d.note || '' : 'Dose not found in the description: set it by hand'};
}
/* Listing -> additive entry in a formula */
function addFromProduct(p){
  const d = parseDose(p.desc, p.n); const du = d ? doseUnit(d.gpt) : {dose:0, unit:'g'};
  return {uid:uid(), sku:p.sku, n:p.n, cat:p.cat, dose:du.dose, unit:du.unit, days:parseDays(p.desc), wd:p.cat === 'Therapeutic' ? parseWd(p.desc) : 0,
    price:p.price, binder:!!p.binder, read:d ? d.read : null, readNote:d ? (d.note || '') : 'Dose not found in the description: set it by hand'};
}
function defaultEnz(){ return [enzFromProduct(mkt('FX-ENZ-101'))]; }
function defaultAdd(){ return [addFromProduct(mkt('FX-ADD-101'))]; }
function searchMarket(q, cats){
  q = String(q || '').toLowerCase().trim();
  return MARKET.filter(p => (!cats || cats.includes(p.cat)) && (!q || (p.n + ' ' + p.desc + ' ' + (p.kind||'') + ' ' + p.sku).toLowerCase().includes(q)));
}
/* gallery enzyme ids -> catalog listings */
const ENZ_SKU = {phy:'FX-ENZ-101', phy3:'FX-ENZ-103', xyl:'FX-ENZ-201', nsp:'FX-ENZ-202', pro:'FX-ENZ-301'};

/* =====================================================================
   FarmX Feed Formulator — new logic for the reference build
   ===================================================================== */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fx = (v, d=2) => (v == null || v === '' || isNaN(v)) ? '–' : (+v).toLocaleString('en-IN', {minimumFractionDigits:d, maximumFractionDigits:d});
const inr = v => '₹' + fx(v, 2);
const nv = v => (v === '' || v == null) ? null : +v;
const nfmt = (k, v) => v == null ? '' : fx(v, NUTMAP[k].d);
const fx4 = v => +(+v||0).toFixed(3);
const kgFmt = kg => kg < 1 ? fx(kg*1000,0) + ' g' : fx(kg,2) + ' kg';
function localISO(d){ d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
function parseISO(s){ const m = String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2]-1, +m[3]) : null; }
const today = () => new Date().toLocaleDateString('en-IN');
const dLabel = s => { const d = parseISO(s); return d ? d.toLocaleDateString('en-IN', {day:'numeric', month:'short'}) : ''; };

/* ---------------------------------------------------------------------
   Standard curves (generic, typical commercial values). Developer: load
   these per breed from the breed-manual tables in the backend.
   Broiler: by day of age. Layer: by week of age.
   --------------------------------------------------------------------- */
const CURVES = {
  broiler:{
    intake:[[0,12],[7,35],[14,70],[21,115],[28,155],[35,190],[42,215],[49,230],[56,240]],     // g/bird/day
    bw:[[0,.042],[7,.19],[14,.49],[21,.95],[28,1.55],[35,2.2],[42,2.85],[49,3.4],[56,3.85]],   // kg
    fcr:[[7,.9],[14,1.1],[21,1.3],[28,1.42],[35,1.55],[42,1.68],[49,1.8],[56,1.92]]           // cumulative
  },
  layer:{
    intake:[[1,10],[3,20],[6,40],[10,56],[14,66],[16,72],[18,82],[20,92],[24,100],[30,105],[45,108],[65,110],[80,112],[100,112]],
    bw:[[1,.07],[6,.45],[10,.85],[16,1.25],[18,1.38],[20,1.5],[30,1.6],[50,1.65],[80,1.7],[100,1.72]],
    ep:[[19,5],[20,30],[22,80],[25,93],[30,95],[45,92],[65,85],[80,78],[100,70]],             // hen-day %
    ew:[[20,45],[22,50],[25,55],[30,59],[45,62],[65,64],[80,65],[100,66]]                      // g
  },
  breeder:{   /* broiler-breeder female, restricted feeding (typical; replace with the parent-stock manual) */
    intake:[[1,26],[4,40],[8,50],[12,58],[16,70],[20,92],[24,125],[28,160],[40,158],[66,150]],
    bw:[[1,.15],[4,.45],[8,.95],[12,1.35],[16,1.75],[20,2.25],[24,2.85],[28,3.35],[40,3.7],[66,4.0]],
    ep:[[24,0],[25,5],[27,40],[30,82],[32,85],[40,78],[50,68],[66,55]],
    ew:[[25,50],[30,58],[40,64],[66,69]]
  }
};
function curveAt(tbl, x){
  if(!tbl || !tbl.length) return null;
  if(x <= tbl[0][0]) return tbl[0][1];
  for(let i = 1; i < tbl.length; i++) if(x <= tbl[i][0]){ const [a,va] = tbl[i-1], [b,vb] = tbl[i]; return va + (vb-va)*(x-a)/(b-a); }
  return tbl[tbl.length-1][1];
}
const intakeAt = (sp, age) => curveAt(CURVES[sp].intake, age);
const bwStd = (sp, age) => curveAt(CURVES[sp].bw, age);

/* Age windows of each phase, in days (broiler) or weeks (layer) */
const PH_RANGE = {prestarter:[0,10], starter:[11,21], grower:[22,35], finisher:[36,56], chick:[0,6], lgrower:[7,16], developer:[17,18], phase1:[19,45], phase2:[46,65], phase3:[66,100],
  bstarter:[0,4], bgrower:[5,18], prebreeder:[19,24], breeder1:[25,32], breeder2:[33,50], breeder3:[51,66], bmale:[25,66]};
const AGE_MAX = {broiler:56, layer:100, breeder:66};
function phasesInRange(sp, a, b){ return PHASE_ORDER[sp].filter(p => PH_RANGE[p][0] <= b && PH_RANGE[p][1] >= a); }
function phaseAt(sp, age){ return PHASE_ORDER[sp].find(p => age >= PH_RANGE[p][0] && age <= PH_RANGE[p][1]) || PHASE_ORDER[sp][PHASE_ORDER[sp].length-1]; }

/* Age from placement/hatch date: days for broilers, weeks for layers */
function ageOn(sp, placed, date){
  const p = parseISO(placed), d = parseISO(date); if(!p || !d) return null;
  const days = Math.round((d - p)/864e5);
  return sp === 'broiler' ? days : Math.max(0, Math.floor(days/7));
}
/* Resolve a formula's range to ages {a, b}; null if not set */
function rangeAges(f){
  const R = f.range || {};
  if(R.mode === 'age' && isNum(R.from) && isNum(R.to)) return {a:Math.min(+R.from, +R.to), b:Math.max(+R.from, +R.to)};
  if(R.mode === 'date'){ const a = ageOn(f.sp, R.placed, R.dFrom), b = ageOn(f.sp, R.placed, R.dTo); if(a != null && b != null) return {a:Math.min(a,b), b:Math.max(a,b)}; }
  if(R.mode === 'phase' && f.phase !== 'custom' && PH_RANGE[f.phase]) return {a:PH_RANGE[f.phase][0], b:Math.min(PH_RANGE[f.phase][1], AGE_MAX[f.sp])};
  return null;
}
/* Spec for an age range: day-by-day (week-by-week) interpolated breed specs,
   averaged with weights = feed eaten on each day, so the feed matches what the
   flock needs over the whole period it will be fed. */
function specForRange(sp, breedId, a, b){
  const step = 1, ages = []; for(let x = a; x <= b + 1e-9; x += step) ages.push(x);
  const tot = {}, wsum = {};
  ages.forEach(x => {
    const w = intakeAt(sp, x) || 1; const s = specAtAge(sp, breedId, x).spec;
    for(const k in s){ for(let j = 0; j < 2; j++){ const v = s[k][j]; if(v == null) continue; const key = k + j; tot[key] = (tot[key]||0) + v*w; wsum[key] = (wsum[key]||0) + w; } }
  });
  const keys = new Set(Object.keys(specAtAge(sp, breedId, a).spec)); const out = {};
  keys.forEach(k => { out[k] = [0,1].map(j => wsum[k+j] ? +(tot[k+j]/wsum[k+j]).toFixed(Math.max(NUTMAP[k] ? NUTMAP[k].d : 2, 2)) : null); });
  if(out.me){ out.me = out.me.map(v => v == null ? null : Math.round(v)); }
  return out;
}
/* Feed needed for the range: birds × Σ daily intake */
function feedNeedT(sp, a, b, birds){
  let g = 0;
  if(sp === 'broiler') for(let d = a; d <= b; d++) g += intakeAt(sp, d);
  else for(let w = a; w <= b; w++) g += intakeAt(sp, w)*7;
  return g*(+birds||0)/1e6;
}
function rangeLabel(f){
  const r = rangeAges(f); if(!r) return '';
  const u = f.sp === 'broiler' ? 'day' : 'week';
  return u + ' ' + r.a + '–' + r.b;
}

/* ---------------------------------------------------------------------
   Feed form: mash or crumble
   --------------------------------------------------------------------- */
const FORMS = {
  mash:{label:'Mash', oilMax:6, notes:['Grind maize to about 700–900 µm for broilers and 900–1,200 µm for layers; fine mash is dusty and wasteful.','At least 1–2% oil in mash keeps dust down and helps intake.']},
  crumble:{label:'Crumble', oilMax:3, notes:['Pellet on a 2.5–3 mm die, then crumble. Keep oil in the mixer at 3% or less for pellet quality; spray the rest after the cooler.','Conditioning at 80–85 °C: use heat-stable enzymes or spray liquid enzymes post-pellet, and allow for vitamin losses in the premix.']}
};
function applyForm(f, form){
  f.form = form; const fm = FORMS[form];
  if(f.groups && f.groups['Oil & fat']) f.groups['Oil & fat'][1] = fm.oilMax;
}
function formWarnings(f, res){
  const W = []; if(!res || !res.items) return W;
  const oil = res.items.filter(i => i.grp === 'Oil & fat').reduce((s,i) => s + i.pct, 0);
  if(f.form === 'crumble'){
    if(oil > 3 + 1e-6) W.push({lvl:'amber', type:'Feed form', text:`Oil in the mixer is ${fx(oil,2)}%. For crumble keep it at 3% or less and spray the rest after pelleting.`});
    if(!f.add.some(a => /pellet binder/i.test(a.n))) W.push({lvl:'amber', type:'Feed form', text:'Crumble: no pellet binder in the formula. Add one on the Additives tab if pellet durability is poor.'});
  }
  if(f.form === 'mash' && oil < 1 && f.sp === 'broiler') W.push({lvl:'amber', type:'Feed form', text:'Mash with under 1% oil is dusty; birds sort and waste it.'});
  return W;
}

/* ---------------------------------------------------------------------
   Cost ingredients: their inclusion is never raised by the fix plans.
   An ingredient is a cost ingredient if its price is above the threshold
   (the formula's cost threshold, else its price ceiling, else ₹40/kg),
   or if the vet ticked "never raise" for it.
   --------------------------------------------------------------------- */
/* Cost rule: nutrients come from whichever ingredients give the lowest total of inclusion × price (the solver's objective).
   No price threshold: only an ingredient the vet marks "don't suggest raising" keeps its maximum in the decision card. */
function isCostIng(f, g){ return !!(f.noRaise && f.noRaise[g.id]); }
/* ₹ per unit of a nutrient from one ingredient: ₹ per kg of nutrient for % nutrients, ₹ per 1,000 kcal for energy */
function unitCost(g, k){ const v = g.v[k] || 0; if(v <= 0) return null; return k === 'me' ? g.price/v*1000 : g.price/(v/100); }
const unitLabel = k => k === 'me' ? '₹ per 1,000 kcal' : '₹ per kg of ' + NUTMAP[k].n.replace(/^Dig\. /,'dig. ').toLowerCase();

/* ---------------------------------------------------------------------
   Which specs can't be met, and least-cost ingredient options to fix them.
   The price ceiling stays hard throughout; locks stay put; cost ingredients
   are not raised. Options are ingredients from the database that are not
   switched on, tried one at a time (then in pairs if no single one works).
   --------------------------------------------------------------------- */
function gapScore(relax){ return (relax || []).reduce((s,x) => s + (x.k || x.g ? Math.abs(x.to - x.from)/Math.max(Math.abs(x.from), 1e-3) : .5), 0); }
function unmetList(f, lib){
  const r = solveFormula(f, lib); if(r.status === 'optimal') return {ok:true, list:[]};
  const fz = checkFeasibility(f, lib);
  const list = (r.relax || []).filter(x => x.k || x.g).map(x => ({label:x.label, k:x.k, g:x.g, t:x.t, unit:x.unit, from:x.from, to:x.to, best: x.k && fz.ranges[x.k] ? fz.ranges[x.k][x.t === 'min' ? 1 : 0] : null}));
  return {ok:false, list, hard:!!r.hard, issues:fz.issues, plans:fz.plans, ranges:fz.ranges};
}
function tryWith(f, lib, ids){
  const f2 = clone(f);
  ids.forEach(id => { const g = lib.find(x => x.id === id); f2.ing[id] = Object.assign({}, f2.ing[id] || {}, {on:true, min:0, max:defaultMax(f2, g), lock:null}); });
  const r = solveFormula(f2, lib, {noElastic:true});
  if(r.status === 'optimal') return {ok:true, f2, r};
  const r2 = solveFormula(f2, lib); return {ok:false, f2, relax:r2.relax || [], score:r2.hard ? 1e9 : gapScore(r2.relax)};
}
function ingredientOptions(f, lib, opts){
  opts = opts || {};
  const base = solveFormula(f, lib); const baseScore = base.status === 'optimal' ? 0 : (base.hard ? 1e9 : gapScore(base.relax));
  const cand = lib.filter(g => !(f.ing[g.id] && f.ing[g.id].on) && g.grp !== 'Premix');
  const singles = cand.map(g => { const t = tryWith(f, lib, [g.id]);
    return {ids:[g.id], names:[g.name], price:g.price, grp:g.grp, costly:isCostIng(f, g), ok:t.ok,
      feed: t.ok ? t.r.cost/1000 : null, at: t.ok ? [t.r.x[g.id] || 0] : [0], score:t.ok ? 0 : t.score, left: t.ok ? [] : t.relax.filter(x => x.k).map(x => x.label)}; });
  let pairs = [];
  if(!singles.some(o => o.ok)){
    const top = singles.filter(o => o.score < baseScore - 1e-6).sort((a,b) => a.score - b.score).slice(0, 6);
    for(let i = 0; i < top.length; i++) for(let j = i+1; j < top.length; j++){
      const ids = [top[i].ids[0], top[j].ids[0]]; const t = tryWith(f, lib, ids);
      if(t.ok) pairs.push({ids, names:ids.map(id => lib.find(g => g.id === id).name), price:Math.max(top[i].price, top[j].price), ok:true, costly:top[i].costly || top[j].costly,
        feed:t.r.cost/1000, at:ids.map(id => t.r.x[id] || 0), score:0, left:[], pair:true});
    }
  }
  const helpful = singles.filter(o => o.ok || o.score < baseScore - 1e-6);
  return {baseScore, list:helpful.concat(pairs)};
}
function sortOptions(list, how){
  const L = list.slice();
  if(how === 'priceDesc') L.sort((a,b) => (b.ok - a.ok) || (b.price - a.price));
  else if(how === 'priceAsc') L.sort((a,b) => (b.ok - a.ok) || (a.price - b.price));
  else L.sort((a,b) => (b.ok - a.ok) || ((a.feed ?? 1e9) - (b.feed ?? 1e9)) || (a.score - b.score));
  return L;
}

/* ---------------------------------------------------------------------
   Flock and farm data -> spec adjustments (decision support)
   fd: {age, bw, unif, fcr, intake, mort, ep, ew, shell, litter, tmax, tmin, rh,
        waterNa, waterCl, waterTds, feedCp, formCp, feedAfb1}
   --------------------------------------------------------------------- */
function wetBulb(T, RH){ return T*Math.atan(0.151977*Math.sqrt(RH + 8.313659)) + Math.atan(T + RH) - Math.atan(RH - 1.676331) + 0.00391838*Math.pow(RH, 1.5)*Math.atan(0.023101*RH) - 4.686035; }
function thiOf(T, RH){ if(!isNum(T) || !isNum(RH)) return null; return 0.85*T + 0.15*wetBulb(+T, +RH); }
function heatLevel(thi){ if(thi == null) return null; return thi >= 31 ? {lvl:3, n:'Severe heat stress'} : thi >= 29 ? {lvl:2, n:'Moderate heat stress'} : thi >= 27 ? {lvl:1, n:'Mild heat stress'} : {lvl:0, n:'Comfortable'}; }

function adjustForFlock(f, base, fd){
  const s = clone(base), changes = [], advice = [], suggest = new Set();
  const sp = f.sp, R = rangeAges(f), age = isNum(fd.age) ? +fd.age : R ? Math.round((R.a + R.b)/2) : null;
  const set = (k, j, v, why) => { if(!s[k]) s[k] = [null, null]; const from = s[k][j]; if(from == null && j === 1) return; const d = NUTMAP[k] ? Math.max(NUTMAP[k].d, 2) : 2;
    const to = k === 'me' || k === 'deb' ? Math.round(v) : +(+v).toFixed(d); if(from === to) return; s[k][j] = to; changes.push({k, j, from, to, why}); };
  const scale = (keys, fac, why, both) => keys.forEach(k => { if(!s[k]) return; if(s[k][0] != null) set(k, 0, s[k][0]*fac, why); if(both && s[k][1] != null) set(k, 1, s[k][1]*fac, why); });
  const pct = v => (v > 0 ? '+' : '') + fx(v*100, 0) + '%';

  /* 1. Feed intake against the standard at this age */
  const stdI = age != null ? intakeAt(sp, age) : null;
  if(isNum(fd.intake) && stdI){
    const dev = +fd.intake/stdI - 1;
    if(dev < -0.03){ const fac = Math.min(1.12, stdI/+fd.intake);
      scale(['cp', ...AA, 'la'], fac, `Intake ${fx(fd.intake,0)} g is ${pct(dev)} vs the ${fx(stdI,0)} g standard: density raised so birds still eat their daily need.`);
      scale(['ca','avp','na'], fac, 'Minerals follow the same intake correction.', true);
      if(s.na && s.na[1] != null && s.na[1] > .23 && sp === 'broiler') set('na', 1, .23, 'Sodium capped at 0.23% to protect litter.');
    } else if(dev > 0.05 && sp === 'layer'){ const fac = Math.max(0.92, stdI/+fd.intake);
      scale(['cp', ...AA], fac, `Intake ${fx(fd.intake,0)} g is ${pct(dev)} above standard: daily need is met at a lower density, which saves cost.`); }
  }
  /* 2. Climate: temperature-humidity index on the hottest part of the day */
  const thi = thiOf(fd.tmax, fd.rh), hl = heatLevel(thi);
  if(hl && hl.lvl >= 1){
    const why = `${hl.n}: THI ${fx(thi,1)} at ${fx(fd.tmax,0)} °C and ${fx(fd.rh,0)}% RH.`;
    if(s.deb){ if((s.deb[0] ?? 0) < 250) set('deb', 0, 250, why + ' Electrolyte balance raised to 250 mEq/kg.'); if(s.deb[1] != null && s.deb[1] < 300) set('deb', 1, 300, why); }
    if(sp === 'broiler' && s.cp && s.cp[0] != null) set('cp', 0, s.cp[0] - 0.5, why + ' Crude protein down 0.5 point with digestible amino acids held: less heat from protein metabolism.');
    advice.push({t:'Energy from oil, not extra grain', d:'Fat adds less body heat than starch or protein. Let the optimiser use oil up to the group limit; feed in the cooler hours.'});
    suggest.add('FX-SUP-206'); if(hl.lvl >= 2) suggest.add('FX-SUP-207');
    advice.push({t:'Sodium bicarbonate', d:'Switch on sodium bicarbonate in Ingredients so the electrolyte balance can be met without extra chloride.', ing:'soda'});
  }
  /* 3. Body weight against the breed standard */
  const stdW = age != null ? bwStd(sp, age) : null;
  if(isNum(fd.bw) && stdW){
    const dev = +fd.bw/stdW - 1;
    if(sp === 'broiler' && dev < -0.05){
      if(s.me){ if(s.me[0] != null) set('me', 0, s.me[0] + 30, `Body weight ${fx(fd.bw,2)} kg is ${pct(dev)} vs ${fx(stdW,2)} kg standard: energy +30 kcal/kg.`); if(s.me[1] != null) set('me', 1, s.me[1] + 30, 'Energy window moved with the minimum.'); }
      scale(AA, 1.03, 'Digestible amino acids +3% to support catch-up growth.');
      advice.push({t:'Consider feeding this phase longer', d:'Birds behind target often do better staying on the denser feed a few days more rather than a denser later feed.'});
    }
    if(sp === 'layer' && age < 18 && dev > 0.05){
      if(s.me && s.me[0] != null) set('me', 0, s.me[0] - 30, `Pullets are ${pct(dev)} over the ${fx(stdW,2)} kg target: energy −30 kcal/kg to slow fat gain.`);
      if(s.me && s.me[1] != null) set('me', 1, s.me[1] - 30, 'Energy window moved with the minimum.');
    }
    if(sp === 'layer' && age < 18 && dev < -0.05){ scale(['cp', ...AA], 1.03, `Pullets are ${pct(dev)} under target: protein and amino acids +3%.`);
      advice.push({t:'Hold the grower feed', d:'Do not move to developer until the flock reaches target weight.'}); }
  }
  if(isNum(fd.unif) && +fd.unif < 80) advice.push({t:'Uniformity ' + fx(fd.unif,0) + '%', d:'Below 80%: check feeder and drinker space and stocking density' + (sp === 'broiler' && f.form === 'mash' ? ', and consider crumble for young birds' : '') + '. Grade and split the flock if it stays low.'});
  /* 4. FCR (broilers) */
  if(sp === 'broiler' && isNum(fd.fcr) && age != null){ const std = curveAt(CURVES.broiler.fcr, age);
    if(+fd.fcr > std + 0.05){ advice.push({t:'FCR ' + fx(fd.fcr,2) + ' vs ' + fx(std,2) + ' standard', d:'Check energy values of the main cereals by NIR. An NSP enzyme or protease can recover digestibility.'});
      if(!f.enz.some(e => e.on && (e.kind === 'nsp' || e.kind === 'xylanase'))) suggest.add('FX-ENZ-202'); } }
  /* 5. Layers: egg output and shell */
  if(sp !== 'broiler' && CURVES[sp].ep && age >= (sp === 'breeder' ? 25 : 19) && !PHASES[f.phase]?.male){
    const epS = curveAt(CURVES[sp].ep, age), ewS = curveAt(CURVES[sp].ew, age);
    if(isNum(fd.ep) && isNum(fd.ew)){ const em = +fd.ep*+fd.ew/100, emS = epS*ewS/100;
      if(em > emS*1.03) scale(AA, Math.min(1.06, Math.pow(em/emS, .7)), `Egg mass ${fx(em,1)} g/day is above the ${fx(emS,1)} g standard: amino acids raised to match output.`); }
    if(isNum(fd.ew) && +fd.ew < ewS - 2){ if(s.la && s.la[0] != null) set('la', 0, s.la[0] + .2, `Egg weight ${fx(fd.ew,1)} g is under the ${fx(ewS,1)} g standard: linoleic acid +0.2.`);
      scale(['met','mc'], 1.03, 'Methionine +3% for egg size.'); }
    if(isNum(fd.shell) && +fd.shell > 5){ const why = `${fx(fd.shell,1)}% shell defects: calcium +0.15.`;
      if(s.ca){ if(s.ca[0] != null) set('ca', 0, s.ca[0] + .15, why); if(s.ca[1] != null) set('ca', 1, s.ca[1] + .15, why); }
      advice.push({t:'Coarse calcium', d:'Give about 60% of the calcium as shell grit or 2–4 mm limestone so it is in the gizzard overnight.', ing:'shell'}); suggest.add('FX-SUP-209'); }
  }
  /* 6. Water minerals: sodium and chloride the birds already drink */
  const wf = 2;   // litres of water per kg of feed
  if(isNum(fd.waterNa) && +fd.waterNa > 25 && s.na){ const c = +fd.waterNa*wf/1e4;
    const why = `Water sodium ${fx(fd.waterNa,0)} mg/L supplies about ${fx(c,3)}% of the diet at ${wf} L water per kg feed.`;
    if(s.na[0] != null) set('na', 0, Math.max(.12, s.na[0] - c), why); if(s.na[1] != null) set('na', 1, Math.max(.14, s.na[1] - c), why); }
  if(isNum(fd.waterCl) && +fd.waterCl > 25 && s.cl){ const c = +fd.waterCl*wf/1e4;
    const why = `Water chloride ${fx(fd.waterCl,0)} mg/L supplies about ${fx(c,3)}% of the diet.`;
    if(s.cl[0] != null) set('cl', 0, Math.max(.12, s.cl[0] - c), why); if(s.cl[1] != null) set('cl', 1, Math.max(.15, s.cl[1] - c), why); }
  if(isNum(fd.waterTds) && +fd.waterTds > 1500) advice.push({t:'Water TDS ' + fx(fd.waterTds,0) + ' ppm', d:'Above 1,500 ppm causes wet droppings. Test the source and treat or dilute it before tightening the feed further.'});
  /* 7. Lab results on feed */
  if(isNum(fd.feedCp) && isNum(fd.formCp) && +fd.feedCp < +fd.formCp - .5){
    if(s.cp && s.cp[0] != null) set('cp', 0, s.cp[0] + .3, `Feed tested ${fx(fd.feedCp,1)}% CP against ${fx(fd.formCp,1)}% formulated: 0.3 point safety margin until ingredient values are updated.`);
    advice.push({t:'Update ingredient values', d:'The gap points to ingredients with less protein than the database says. Scan the main protein meals by NIR or send them to the lab.'}); }
  const afLim = (s.afb1 && s.afb1[1]) || MYCO[stageOf(f)].afb1;
  if(isNum(fd.feedAfb1) && +fd.feedAfb1 > afLim*.5){ advice.push({t:'Aflatoxin ' + fx(fd.feedAfb1,1) + ' ppb in feed', d:`That is ${fx(+fd.feedAfb1/afLim*100,0)}% of the ${afLim} ppb limit. Test the maize and groundnut lots and use a binder.`}); suggest.add('FX-ADD-102'); }
  /* 8. Litter and mortality */
  if(fd.litter === 'wet'){ if(s.na && s.na[1] != null && s.na[1] > .2) set('na', 1, .2, 'Wet litter: sodium maximum 0.20%.'); if(s.k && s.k[1] != null && s.k[1] > .9) set('k', 1, .9, 'Wet litter: potassium maximum 0.90% (less soybean meal water load).'); }
  if(isNum(fd.mort) && age != null && +fd.mort > (sp === 'broiler' ? 1 + age*0.08 : 3)) advice.push({t:'Mortality ' + fx(fd.mort,1) + '%', d:'Above the expected level for this age. Open a field case report before changing the feed further.'});
  return {spec:s, changes, advice, suggest:[...suggest], thi, heat:hl, stdIntake:stdI, stdBw:stdW, age};
}

/* ---------------------------------------------------------------------
   File parsers (text level). Developer: PDFs go through pdf.js text
   extraction first; scanned reports and photos go to the AI reader.
   --------------------------------------------------------------------- */
function splitCSV(text){
  const lines = String(text||'').replace(/\r/g,'').split('\n').filter(l => l.trim());
  if(!lines.length) return {head:[], rows:[]};
  const d = (lines[0].match(/\t/g)||[]).length > 0 ? '\t' : (lines[0].match(/;/g)||[]).length > (lines[0].match(/,/g)||[]).length ? ';' : ',';
  const cells = l => l.split(d).map(c => c.trim().replace(/^"|"$/g, ''));
  return {head:cells(lines[0]).map(h => h.toLowerCase()), rows:lines.slice(1).map(cells), lines};
}
const num1 = s => { const m = String(s||'').replace(/,(?=\d{3}\b)/g,'').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : null; };

/* Ingredient lab / NIR report text -> as-fed values */
const LAB_RX = [
  ['moist', /moisture/i], ['dm', /dry\s*matter/i], ['me', /(?:metaboli[sz]able\s*energy|\bame?n?\b|\bme\b)/i], ['cp', /crude\s*protein|\bprotein\b/i],
  ['ee', /ether\s*extract|crude\s*fat|\bfat\b|\boil\b/i], ['cf', /crude\s*fib(?:re|er)/i], ['ash', /\bash\b/i], ['starch', /starch/i], ['sugar', /sugars?/i],
  ['avp', /avail(?:able)?\.?\s*p(?:hosphorus)?|non[-\s]?phytate/i], ['tp', /(?:total\s*)?phosphorus|\btotal\s*p\b/i], ['ca', /calcium|\bca\b/i],
  ['na', /sodium|\bna\b/i], ['k', /potassium/i], ['cl', /chloride/i],
  ['afb1', /aflatoxin/i], ['ota', /ochratoxin/i], ['zen', /zearalenone/i], ['don', /deoxynivalenol|vomitoxin|\bdon\b/i], ['fum', /fumonisin/i], ['t2', /t-?2/i],
  ['lys', /dig(?:estible)?\.?\s*lys/i], ['met', /dig(?:estible)?\.?\s*met(?!h?ionine\s*\+)/i], ['thr', /dig(?:estible)?\.?\s*thr/i]
];
function parseLabText(text){
  const vals = {}, seen = new Set(); let sample = '', lab = '', report = '', date = '';
  String(text||'').replace(/\r/g,'').split('\n').forEach(line => {
    const l = line.trim(); if(!l) return;
    let m;
    if(!sample && (m = l.match(/^(?:sample(?:\s*(?:name|description|id))?|commodity|material)\s*[:\-]\s*(.+)$/i))) { sample = m[1].trim(); return; }
    if(!report && (m = l.match(/report\s*(?:no\.?|number|#)\s*[:\-]?\s*([\w\/-]+)/i))) report = m[1];
    if(!date && (m = l.match(/date[^:]*[:\-]\s*([\d]{1,2}[\s\/.-][\w]{1,9}[\s\/.-]\d{2,4})/i))) date = m[1];
    if(!lab && /labs?\b|laborator/i.test(l) && l.length < 80 && !/:/.test(l)) lab = l;
    for(const [k, rx] of LAB_RX){
      if(seen.has(k) || !rx.test(l)) continue;
      if(k === 'tp' && /avail|non[-\s]?phytate/i.test(l)) continue;
      if(k === 'cp' && /dig/i.test(l)) continue;
      const rest0 = l.replace(rx, ' ');
      const rest = rest0.includes(':') ? rest0.slice(rest0.lastIndexOf(':') + 1) : rest0.replace(/\b[a-z]{1,2}-?\d\b/gi, ' ');   // skip "B1", "T-2"
      let v = num1(rest); if(v == null) continue;
      if(k === 'me' && /mj/i.test(l)) v = v*239;
      if(['afb1','ota','zen','don','fum','t2'].includes(k)){ if(/nd|not\s*detected|below/i.test(rest) && v < 1) v = 0; if(/ppm|mg\/kg/i.test(l)) v = v*1000; }
      vals[k] = +(+v).toFixed(k === 'me' ? 0 : 3); seen.add(k); break;
    }
  });
  if('moist' in vals){ vals.dm = +(100 - vals.moist).toFixed(2); delete vals.moist; }
  return {values:vals, sample, lab, report, date};
}

/* Breed manual text -> spec. col = which phase column to read when a row lists several. */
const MAN_RX = [
  ['me', /(?:me|amen?|metaboli[sz]able\s*energy)\b.*(?:kcal|mj)/i], ['cp', /crude\s*protein/i], ['mc', /(?:met(?:hionine)?\s*\+\s*cys|tsaa)/i],
  ['met', /dig(?:estible)?\.?\s*methionine(?!\s*\+)/i], ['lys', /dig(?:estible)?\.?\s*lysine/i], ['thr', /dig(?:estible)?\.?\s*threonine/i],
  ['trp', /dig(?:estible)?\.?\s*tryptophan/i], ['arg', /dig(?:estible)?\.?\s*arginine/i], ['ile', /dig(?:estible)?\.?\s*isoleucine/i], ['val', /dig(?:estible)?\.?\s*valine/i],
  ['ca', /calcium/i], ['avp', /avail(?:able)?\.?\s*phosph|non[-\s]?phytate/i], ['na', /sodium/i], ['cl', /chloride/i], ['k', /potassium/i], ['la', /linoleic/i]
];
function parseManualText(text, col){
  const spec = {}; col = +col || 0;
  String(text||'').replace(/\r/g,'').split('\n').forEach(line => {
    for(const [k, rx] of MAN_RX){
      if(spec[k] || !rx.test(line)) continue;
      const toks = [...line.replace(rx, ' ').replace(/,(?=\d{3}\b)/g,'').matchAll(/(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?/g)].map(m => [+m[1], m[2] != null ? +m[2] : null]);
      if(!toks.length) continue;
      let [lo, hi] = toks[Math.min(col, toks.length - 1)];
      if(k === 'me' && /mj/i.test(line)){ lo = Math.round(lo*239); hi = hi != null ? Math.round(hi*239) : null; }
      spec[k] = [lo, ['me','ca','avp','na','cl','k'].includes(k) ? hi : null]; break;
    }
  });
  return spec;
}

/* Flock data files: body-weight sample, climate log, or a key: value performance sheet */
const FD_RX = [['fcr', /\bfcr\b|feed\s*conversion/i], ['intake', /feed\s*intake|intake/i], ['mort', /mortality|cum(?:ulative)?\s*mort/i], ['unif', /uniformity/i],
  ['bw', /body\s*weight|avg\.?\s*weight|\bbw\b/i], ['ep', /egg\s*production|hen[-\s]?day|\bhdep\b/i], ['ew', /egg\s*weight/i], ['shell', /shell\s*(?:defect|crack|thin)|cracked/i],
  ['waterNa', /(?:water.*sodium|sodium.*water|\bna\b.*mg\/l)/i], ['waterCl', /(?:water.*chloride|chloride.*water|\bcl\b.*mg\/l)/i], ['waterTds', /\btds\b|total\s*dissolved/i],
  ['feedCp', /crude\s*protein|\bcp\b/i], ['feedAfb1', /aflatoxin/i], ['tmax', /max(?:imum)?\.?\s*temp|t\s*max/i], ['tmin', /min(?:imum)?\.?\s*temp|t\s*min/i], ['rh', /humidity|\brh\b/i],
  ['age', /\bage\b/i]];
function parseFlockText(text){
  const {head, rows} = splitCSV(text); const out = {}, notes = [];
  const col = rx => head.findIndex(h => rx.test(h));
  const wi = col(/weight|^bw$|body/), ti = col(/max|tmax|temp/), mi = col(/min|tmin/), hi = col(/rh|humid/);
  if(wi >= 0 && rows.length >= 3 && ti < 0){
    let w = rows.map(r => num1(r[wi])).filter(v => v != null && v > 0);
    if(w.length){ if(w.some(v => v > 20)) w = w.map(v => v/1000);
      const mean = w.reduce((a,b) => a+b, 0)/w.length; const sd = Math.sqrt(w.reduce((a,b) => a + (b-mean)**2, 0)/Math.max(1, w.length - 1));
      out.bw = +mean.toFixed(3); out.unif = +(w.filter(v => Math.abs(v - mean) <= .1*mean).length/w.length*100).toFixed(1);
      notes.push(`Body-weight sample: ${w.length} birds, mean ${fx(mean,3)} kg, CV ${fx(sd/mean*100,1)}%, uniformity ${fx(out.unif,1)}% within ±10%.`); }
    const ai = col(/age|day/); if(ai >= 0){ const a = num1(rows[0][ai]); if(a != null) out.age = a; }
    return {fields:out, notes};
  }
  if(ti >= 0 && rows.length){
    const avg = i => { const v = rows.map(r => num1(r[i])).filter(x => x != null); return v.length ? v.reduce((a,b) => a+b, 0)/v.length : null; };
    const pk = i => { const v = rows.map(r => num1(r[i])).filter(x => x != null); return v.length ? Math.max(...v) : null; };
    if(ti >= 0) out.tmax = +avg(ti).toFixed(1); if(mi >= 0 && mi !== ti) out.tmin = +avg(mi).toFixed(1); if(hi >= 0) out.rh = +avg(hi).toFixed(0);
    notes.push(`Climate log: ${rows.length} days, mean max ${fx(out.tmax,1)} °C (peak ${fx(pk(ti),1)} °C)` + (out.rh != null ? `, mean RH ${fx(out.rh,0)}%` : '') + '.');
    return {fields:out, notes};
  }
  String(text||'').replace(/\r/g,'').split('\n').forEach(l => {
    for(const [k, rx] of FD_RX){ if(k in out || !rx.test(l)) continue; let v = num1(l.replace(rx, ' ')); if(v == null) continue;
      if(k === 'bw' && v > 20) v = v/1000; if(k === 'feedAfb1' && /ppm|mg\/kg/i.test(l)) v *= 1000; out[k] = v; break; }
  });
  const lit = String(text).match(/litter\s*[:\-]\s*(wet|dry|ok|caked)/i); if(lit) out.litter = /wet|caked/i.test(lit[1]) ? 'wet' : 'ok';
  if(Object.keys(out).length) notes.push('Read ' + Object.keys(out).length + ' values from the report.');
  return {fields:out, notes};
}

/* Formula text or CSV -> rows of {id, pct}. Accepts %, kg per tonne or parts. */
const ALIAS = [['soya','sbm46'],['soybean meal','sbm46'],['sbm','sbm46'],['corn','maize'],['makka','maize'],['broken rice','brice'],['rice broken','brice'],['deoiled rice bran','dorb'],['de-oiled','dorb'],['drb','dorb'],
  ['lsp','lime'],['limestone','lime'],['lime stone','lime'],['calcite','lime'],['dicalcium','dcp'],['monocalcium','mcp'],['dl met','met'],['dlm','met'],['methionine','met'],['lysine sulphate','lyss'],['lysine','lyshcl'],['threonine','thr'],
  ['veg oil','soyoil'],['soya oil','soyoil'],['soy oil','soyoil'],['oil','soyoil'],['mbm','mbm'],['meat bone','mbm'],['fish','fish'],['ddgs','ddgs'],['gnc','gnc'],['groundnut','gnc'],['sunflower','sfm'],['mustard','rsm'],['rapeseed','rsm'],
  ['salt','salt'],['soda','soda'],['bicarb','soda'],['vitamin','vitpx'],['trace mineral','tmpx'],['tm premix','tmpx'],['choline','choline'],['bajra','bajra'],['jowar','sorghum'],['wheat bran','wbran'],['wheat','wheat'],['shell grit','shell'],['shell','shell'],['toxin binder','__add']];
ALIAS.sort((a,b) => b[0].length - a[0].length);   // longest phrase wins ("soya oil" before "soya")
const normN = s => String(s||'').toLowerCase().replace(/\(.*?\)/g,' ').replace(/[^a-z0-9%+ ]+/g,' ').replace(/\s+/g,' ').trim();
function matchIng(name, lib){
  const n = normN(name); if(!n) return null;
  const ex = lib.find(g => normN(g.name) === n); if(ex) return ex.id;
  for(const [a, id] of ALIAS){ if(n.includes(a)){ if(id === '__add') return null; if(lib.some(g => g.id === id)) return id; } }
  const tw = new Set(n.split(' ').filter(w => w.length > 2)); let best = null, bs = 0;
  lib.forEach(g => { const gw = new Set(normN(g.name).split(' ').filter(w => w.length > 2)); const inter = [...tw].filter(w => gw.has(w)).length;
    const sc = inter/Math.max(1, Math.min(tw.size, gw.size)); if(sc > bs){ bs = sc; best = g.id; } });
  return bs >= .5 ? best : null;
}
function parseFormulaText(text, lib){
  const out = [];
  String(text||'').replace(/\r/g,'').split('\n').forEach(line => {
    const l = line.trim(); if(!l || /^ingredient|^name|^total/i.test(l)) return;
    const parts = l.split(/[,;\t]/).map(x => x.trim()).filter(Boolean);
    let name, v;
    if(parts.length >= 2){ const ni = parts.findIndex((p,i) => i > 0 && num1(p) != null); if(ni < 0) return; name = parts.slice(0, ni).join(' '); v = num1(parts[ni]); }
    else { const m = l.match(/^(.*?)[\s:=-]+(\d+(?:[.,]\d+)?)\s*(?:%|kg|g)?\s*$/i); if(!m) return; name = m[1]; v = +m[2].replace(',', '.'); }
    if(v == null || !name) return;
    out.push({raw:name, v, id:matchIng(name, lib)});
  });
  const tot = out.reduce((s,r) => s + r.v, 0);
  const basis = tot > 900 && tot < 1100 ? 'kg per tonne' : tot > 90 && tot < 110 ? '%' : 'parts';
  const fac = basis === 'kg per tonne' ? .1 : basis === '%' ? 1 : (tot ? 100/tot : 1);
  out.forEach(r => r.pct = +(r.v*fac).toFixed(4));
  return {rows:out, basis, total:tot};
}

/* ---------------------------------------------------------------------
   NIR connection (DEMO). Developer: replace with the NIR vendor SDK or the
   instrument's cloud API. A scan returns proximate values for one sample;
   they become a lab lot exactly like a lab report does.
   --------------------------------------------------------------------- */
const NIR_DEVICES = [
  {id:'nir-lab', n:'Benchtop NIR · Interferon Labs, Tanuku', link:'Lab network'},
  {id:'nir-hand', n:'Handheld NIR · Feed mill QC', link:'Bluetooth'},
  {id:'nir-mill', n:'In-line NIR · Mixer intake', link:'Mill network'}
];

/* ---------------------------------------------------------------------
   Sample files for trying the import paths (all made-up values)
   --------------------------------------------------------------------- */
const SAMPLES = {
  lab:`Interferon Labs Private Limited
Feed quality laboratory
Report No: IFN/FQ/2026/1184
Date of report: 14 Dec 2026
Sample name: Maize, yellow (lot 22)
Moisture: 13.1 %
Crude protein: 7.9 %
Crude fat: 3.4 %
Crude fibre: 2.4 %
Ash: 1.4 %
Starch: 61.2 %
Calcium: 0.02 %
Total phosphorus: 0.25 %
Aflatoxin B1: 14 ppb
Fumonisins B1+B2: 1900 ppb`,
  manual:`Broiler nutrition specification (sample text, not from a real manual)
Phase: Pre-starter  Starter  Grower  Finisher
ME kcal/kg  2975-3025  3025-3075  3100-3150  3150-3200
Crude protein %  22.0  21.0  19.5  18.5
Digestible lysine %  1.28  1.18  1.08  1.02
Digestible methionine %  0.51  0.47  0.43  0.41
Digestible Met + Cys %  0.96  0.89  0.82  0.78
Digestible threonine %  0.86  0.79  0.72  0.68
Digestible tryptophan %  0.21  0.19  0.17  0.16
Digestible arginine %  1.37  1.26  1.15  1.09
Digestible isoleucine %  0.87  0.80  0.73  0.69
Digestible valine %  0.97  0.91  0.83  0.79
Calcium %  0.90-1.00  0.84-0.95  0.76-0.86  0.70-0.80
Available phosphorus %  0.45-0.50  0.42-0.47  0.38-0.43  0.35-0.40
Sodium %  0.16-0.23  0.16-0.23  0.16-0.23  0.16-0.23
Linoleic acid %  1.0  1.0  1.0  1.0`,
  bw:'age_day,bird,weight_g\n' + [988,1012,1045,890,1100,1023,975,1060,940,1002,1080,915,1030,995,1120,870,1005,1050,960,1015,1090,930,1040,985,1010].map((w,i) => `16,${i+1},${w}`).join('\n'),
  climate:'date,tmax,tmin,rh\n' + [[34,26,72],[35,27,70],[33,26,78],[36,28,68],[35,27,74],[34,26,76],[36,27,70]].map((r,i) => `2026-12-${String(8+i).padStart(2,'0')},${r.join(',')}`).join('\n'),
  perf:`Flock performance, SHED-03 (sample)
Age: 16 days
Feed intake: 66 g/bird/day
FCR: 1.31
Cumulative mortality: 2.1 %
Litter: wet near drinkers
Water sodium: 80 mg/L
Water chloride: 120 mg/L
TDS: 900 ppm`,
  formula:`Ingredient,kg per tonne
Maize,560
Soybean meal 46%,330
DORB,30
Soya oil,22
DCP,14
LSP,12
Salt,3
Sodium bicarbonate,1.5
DL methionine,3
Lysine HCl,2.5
Threonine,1
Vitamin premix,0.5
Trace mineral premix,1
Choline chloride,0.6`
};

export {NUT, NUTMAP, TOX, AA, MYCO, MYCO_NOTE, PHASES, PHASE_ORDER, EXTRA_PHASES, AGE_UNIT, AGE_MAX, BREEDS, BANNED, GALLERY, EQUATIONS, MARKET, ENZ_KINDS, ENZ_SKU, FORMS, NIR_DEVICES, SAMPLES, CURVES, breedSrc, clone, isNum, uid, baseIng, mkLib, findBreed, stageOf, refId, recFor, recWhy, breedSpec, defaultMax, scaleForIntake, newFormula, solveFormula, warningsFor, mycoReport, sensitivity, lotFromReport, simulateReading, manualResult, specStatus, contribution, cDec, diagnose, parseRelax, roundOut, mkt, parseDose, enzFromProduct, addFromProduct, searchMarket, fx, inr, nfmt, kgFmt, localISO, parseISO, today, dLabel, curveAt, phaseAt, phasesInRange, ageOn, rangeAges, specForRange, feedNeedT, rangeLabel, applyForm, formWarnings, isCostIng, unitCost, unitLabel, unmetList, adjustForFlock, parseLabText, parseManualText, parseFlockText, matchIng, parseFormulaText, debOf, fmtN, modelVars};
