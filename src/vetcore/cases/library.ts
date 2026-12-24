/** Clinical pick lists of the case report, as printed in the designs. Where a design gave only a count, the names are standard poultry terms. */
export type Sev = 'Mild' | 'Moderate' | 'Severe';
export type Icon = 'Egg' | 'Wind' | 'HeartPulse' | 'Droplets' | 'Brain' | 'Footprints' | 'Bird' | 'Activity' | 'ShieldCheck' | 'Bone' | 'Microscope';
export interface System {
  id: string;
  n: string;
  icon: Icon;
  list: string[];
}
export const SIGNS: System[] = [
  {id: 'egg', n: 'Reproductive & egg', icon: 'Egg', list: ['Drop in production', 'Soft-shelled eggs', 'Misshapen eggs', 'Depigmented shell', 'Watery albumen', 'Blood-stained eggs', 'Prolapse', 'Reduced fertility', 'Reduced hatchability']},
  {id: 'resp', n: 'Respiratory', icon: 'Wind', list: ['Gasping', 'Snicking', 'Rales', 'Coughing', 'Nasal discharge', 'Swollen sinus', 'Conjunctivitis', 'Head shaking', 'Open-mouth breathing', 'Cyanosis of comb']},
  {id: 'gen', n: 'General', icon: 'HeartPulse', list: ['Depression', 'Reduced feed intake', 'Reduced water intake', 'Increased water intake', 'Ruffled feathers', 'Huddling', 'Weight loss', 'Uneven growth', 'Sudden death', 'Pale comb', 'Panting', 'Dehydration']},
  {id: 'gut', n: 'Droppings & enteric', icon: 'Droplets', list: ['Watery droppings', 'Bloody droppings', 'Greenish diarrhoea', 'White chalky droppings', 'Orange mucus in droppings', 'Undigested feed', 'Foamy caecal droppings', 'Pasted vent', 'Wet litter']},
  {id: 'nerve', n: 'Nervous', icon: 'Brain', list: ['Tremors', 'Twisted neck', 'Paralysis of legs', 'Paralysis of wings', 'Incoordination', 'Circling', 'Convulsions', 'Star gazing']},
  {id: 'leg', n: 'Locomotion & legs', icon: 'Footprints', list: ['Lameness', 'Swollen hocks', 'Swollen foot pads', 'Splayed legs', 'Curled toes', 'Reluctance to move', 'Slipped tendon']},
  {id: 'skin', n: 'Skin, head & feathers', icon: 'Bird', list: ['Swollen head', 'Swollen wattles', 'Pox scabs on comb', 'Feather loss', 'Skin wounds', 'Dark patches on skin', 'External parasites', 'Vent pecking']},
];
export const LESIONS: System[] = [
  {id: 'repro', n: 'Reproductive', icon: 'Egg', list: ['Regressed ovary', 'Ovarian follicle haemorrhage', 'Egg peritonitis', 'Salpingitis', 'Cystic oviduct', 'Immature oviduct for age']},
  {id: 'resp', n: 'Respiratory', icon: 'Wind', list: ['Tracheal mucus or exudate', 'Tracheal haemorrhage', 'Caseous plug in trachea', 'Airsacculitis', 'Pneumonia', 'Lung congestion', 'Sinusitis', 'Lung nodules']},
  {id: 'liver', n: 'Liver, kidney & heart', icon: 'HeartPulse', list: ['Swollen pale kidneys', 'Urate deposits in kidneys', 'Visceral gout', 'Perihepatitis', 'Enlarged liver', 'Liver necrotic spots', 'Bronze liver', 'Fatty liver', 'Liver haemorrhage', 'Pericarditis', 'Hydropericardium', 'Ascites']},
  {
    id: 'gut',
    n: 'Digestive',
    icon: 'Activity',
    list: ['Proventricular haemorrhage', 'Gizzard erosion', 'Duodenal white streaks', 'Ballooned jejunum', 'Jejunal petechiae', 'Necrotic enteritis', 'Ulcers in intestine', 'Caecal cores', 'Caecal haemorrhage', 'Haemorrhagic caecal tonsils', 'Roundworms', 'Tapeworms', 'Crop mycosis', 'Watery gut contents'],
  },
  {id: 'body', n: 'Carcass & muscle', icon: 'Bird', list: ['Poor body condition', 'Dehydrated carcass', 'Breast muscle haemorrhage', 'Thigh muscle haemorrhage', 'Pale carcass', 'Cellulitis', 'Breast blister']},
  {id: 'immune', n: 'Lymphoid & immune', icon: 'ShieldCheck', list: ['Swollen bursa', 'Bursal haemorrhage', 'Atrophied bursa', 'Enlarged spleen', 'Atrophied thymus', 'Pale bone marrow']},
  {id: 'nerve', n: 'Nervous & skeletal', icon: 'Bone', list: ['Swollen sciatic nerve', 'Brain congestion', 'Cerebellar softening', 'Soft bones', 'Femoral head necrosis', 'Tibial dyschondroplasia', 'Synovitis']},
  {id: 'tumour', n: 'Tumours & other', icon: 'Microscope', list: ['Liver tumours', 'Ovary tumours', 'Skin tumours']},
];
export const SCORES: {k: string; n: string}[] = [
  {k: 'duo', n: 'Duodenum · E. acervulina'},
  {k: 'jej', n: 'Jejunum · E. maxima'},
  {k: 'cae', n: 'Caeca · E. tenella'},
];
export const SCORE_TEXT = ['Normal', 'Scattered petechiae', 'More lesions, slight thickening', 'Blood or cores, distended', 'Extensive haemorrhage, cores'];

export const DISEASES: {g: string; short: string; list: string[]}[] = [
  {
    g: 'Viral',
    short: 'Viral',
    list: ['Infectious bronchitis (IBV)', 'Egg drop syndrome (EDS-76)', 'Avian influenza · LPAI H9N2', 'Avian influenza · HPAI H5N1', 'Newcastle disease (ND)', 'Infectious bursal disease (Gumboro)', "Marek's disease", 'Avian leukosis (ALV-J)', 'Infectious laryngotracheitis (ILT)', 'Fowl pox', 'Chicken infectious anaemia (CIAV)', 'Inclusion body hepatitis · hydropericardium (FAdV)', 'Avian encephalomyelitis (AE)', 'Reovirus · viral arthritis', 'Avian metapneumovirus · swollen head', 'Avian nephritis virus', 'Reticuloendotheliosis'],
  },
  {
    g: 'Bacterial',
    short: 'Bacterial',
    list: ['Colibacillosis (E. coli)', 'Mycoplasma gallisepticum (CRD)', 'Mycoplasma synoviae', 'Infectious coryza (Avibacterium)', 'Fowl cholera (Pasteurella)', 'Pullorum disease (S. Pullorum)', 'Fowl typhoid (S. Gallinarum)', 'Paratyphoid · S. Enteritidis', 'Necrotic enteritis (C. perfringens)', 'Ulcerative enteritis (C. colinum)', 'Gangrenous dermatitis (C. septicum)', 'Staphylococcosis · bumblefoot', 'Omphalitis · yolk sac infection', 'Ornithobacterium (ORT)', 'Spotty liver disease (Campylobacter)', 'Avian tuberculosis'],
  },
  {
    g: 'Parasitic',
    short: 'Parasitic',
    list: ['Coccidiosis · E. tenella (caecal)', 'Coccidiosis · E. necatrix', 'Coccidiosis · E. acervulina', 'Coccidiosis · E. maxima', 'Histomoniasis (blackhead)', 'Ascaridiosis (Ascaridia galli)', 'Capillariasis', 'Heterakis', 'Tapeworms (Raillietina)', 'Red mite (Dermanyssus)', 'Northern fowl mite', 'Lice', 'Leucocytozoonosis', 'Cryptosporidiosis'],
  },
  {
    g: 'Metabolic & nutritional',
    short: 'Metabolic',
    list: ['Calcium / vitamin D3 deficiency (shell quality)', 'Cage layer fatigue', 'Fatty liver haemorrhagic syndrome', 'Visceral gout · urolithiasis', 'Ascites syndrome', 'Sudden death syndrome', 'Rickets', 'Tibial dyschondroplasia', 'Perosis (Mn / choline)', 'Encephalomalacia (vitamin E / Se)', 'Curled toe paralysis (riboflavin)', 'Hypovitaminosis A', 'Heat stress', 'Water deprivation · dehydration'],
  },
  {g: 'Fungal & toxic', short: 'Fungal', list: ['Mycotoxicosis (aflatoxin, ochratoxin, T-2)', 'Aspergillosis', 'Candidiasis (crop mycosis)', 'Ammonia toxicity', 'Salt toxicity']},
];
export const groupOf = (d: string) => DISEASES.find(g => g.list.includes(d))?.g ?? 'Other';

/** Points each finding adds to a disease. A simple sample rule for the demo, not a clinical model. */
const EVIDENCE: Record<string, Record<string, number>> = {
  'Infectious bronchitis (IBV)': {'Watery albumen': 20, 'Soft-shelled eggs': 10, 'Misshapen eggs': 10, Rales: 10, Snicking: 6, 'Drop in production': 10, 'Swollen pale kidneys': 16},
  'Egg drop syndrome (EDS-76)': {'Drop in production': 20, 'Soft-shelled eggs': 28, 'Depigmented shell': 23},
  'Avian influenza · LPAI H9N2': {'Drop in production': 16, Rales: 12, 'Ovarian follicle haemorrhage': 20, 'Tracheal mucus or exudate': 10, 'Swollen head': 14},
  'Mycoplasma gallisepticum (CRD)': {Snicking: 16, Rales: 15, 'Tracheal mucus or exudate': 10, 'Swollen sinus': 18, Airsacculitis: 24},
  'Calcium / vitamin D3 deficiency (shell quality)': {'Soft-shelled eggs': 26, 'Drop in production': 10, 'Soft bones': 30},
  'Newcastle disease (ND)': {'Twisted neck': 28, 'Greenish diarrhoea': 16, Gasping: 14, 'Proventricular haemorrhage': 26, 'Sudden death': 8},
  'Infectious laryngotracheitis (ILT)': {Gasping: 28, 'Open-mouth breathing': 14, 'Tracheal haemorrhage': 30, 'Caseous plug in trachea': 18},
  'Infectious bursal disease (Gumboro)': {'White chalky droppings': 16, Depression: 8, 'Bursal haemorrhage': 34, 'Swollen bursa': 20, 'Thigh muscle haemorrhage': 14},
  'Coccidiosis · E. tenella (caecal)': {'Bloody droppings': 40, 'Pale comb': 8, 'Ruffled feathers': 6, 'Caecal cores': 22, 'Caecal haemorrhage': 20},
  'Necrotic enteritis (C. perfringens)': {'Undigested feed': 14, 'Watery droppings': 12, 'Necrotic enteritis': 40, 'Ballooned jejunum': 22},
  'Colibacillosis (E. coli)': {Pericarditis: 28, Perihepatitis: 28, Airsacculitis: 20, 'Egg peritonitis': 12},
  'Infectious coryza (Avibacterium)': {'Nasal discharge': 26, 'Swollen sinus': 24, 'Swollen wattles': 18, Sinusitis: 16},
  "Marek's disease": {'Paralysis of legs': 26, 'Swollen sciatic nerve': 40, 'Liver tumours': 16},
  'Fowl pox': {'Pox scabs on comb': 70},
  'Heat stress': {Panting: 34, 'Increased water intake': 18, 'Sudden death': 10},
  'Spotty liver disease (Campylobacter)': {'Liver necrotic spots': 40, 'Drop in production': 12},
};
export const suggest = (found: string[]): {d: string; pct: number; why: string[]}[] =>
  Object.entries(EVIDENCE)
    .map(([d, e]) => {
      const why = found.filter(f => e[f]);
      return {d, why, pct: Math.min(95, why.reduce((n, f) => n + e[f], 0))};
    })
    .filter(x => x.pct >= 14)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 5);

export interface Sample {
  n: string;
  q: number;
  pool: string;
  /** Birds or units that go into one tube or tissue pool. */
  per: number;
}
export const SAMPLES: Sample[] = [
  {n: 'Serum (clotted blood)', q: 20, pool: 'Individual', per: 1},
  {n: 'Tracheal swab', q: 10, pool: '2 pools of 5', per: 5},
  {n: 'Cloacal swab', q: 10, pool: '2 pools of 5', per: 5},
  {n: 'Oviduct tissue', q: 5, pool: '1 pool', per: 5},
  {n: 'Caecal tonsil', q: 5, pool: '1 pool', per: 5},
  {n: 'Kidney', q: 5, pool: '1 pool', per: 5},
  {n: 'Whole birds', q: 3, pool: 'Individual', per: 1},
  {n: 'Droppings', q: 5, pool: '1 pool', per: 5},
  {n: 'Feed', q: 1, pool: '1 kg', per: 1},
  {n: 'Water', q: 1, pool: '1 L', per: 1},
  {n: 'Eggs', q: 10, pool: 'Individual', per: 10},
  {n: 'Litter / drag swab', q: 2, pool: 'Individual', per: 1},
];
export interface Test {
  n: string;
  g: string;
  days: number;
  /** Sample cost in rupees for one tube or pool. */
  fee: number;
  s: string;
  /** Only run when an earlier result asks for it, so not in the estimate. */
  later?: boolean;
  for?: string[];
}
const SE = 'Serum (clotted blood)';
const IB = 'Infectious bronchitis (IBV)';
const EDS = 'Egg drop syndrome (EDS-76)';
const H9 = 'Avian influenza · LPAI H9N2';
const MG = 'Mycoplasma gallisepticum (CRD)';
const CA = 'Calcium / vitamin D3 deficiency (shell quality)';
const ND = 'Newcastle disease (ND)';
const COCCI = ['Coccidiosis · E. tenella (caecal)', 'Coccidiosis · E. necatrix', 'Coccidiosis · E. acervulina', 'Coccidiosis · E. maxima', 'Necrotic enteritis (C. perfringens)'];
export const TESTS: Test[] = [
  {n: 'ELISA · IBV', g: 'Serology', days: 2, fee: 120, s: SE, for: [IB]},
  {n: 'ELISA · NDV', g: 'Serology', days: 2, fee: 120, s: SE, for: [ND]},
  {n: 'HI · ND', g: 'Serology', days: 1, fee: 120, s: SE, for: [IB, ND]},
  {n: 'HI · AI H9', g: 'Serology', days: 1, fee: 120, s: SE, for: [H9]},
  {n: 'HI · EDS-76', g: 'Serology', days: 2, fee: 120, s: SE, for: [EDS]},
  {n: 'SPA · MG / MS', g: 'Serology', days: 1, fee: 120, s: SE, for: [MG, 'Mycoplasma synoviae']},
  {n: 'ELISA · IBDV', g: 'Serology', days: 2, fee: 120, s: SE, for: ['Infectious bursal disease (Gumboro)']},
  {n: 'ELISA · AEV', g: 'Serology', days: 2, fee: 120, s: SE, for: ['Avian encephalomyelitis (AE)']},
  {n: 'Respiratory panel · IBV, NDV, AIV H9/H5, MG', g: 'Molecular (PCR)', days: 2, fee: 2400, s: 'Tracheal swab', for: [IB, H9, MG, ND, 'Infectious laryngotracheitis (ILT)']},
  {n: 'IBV genotyping (S1 sequencing)', g: 'Molecular (PCR)', days: 6, fee: 3800, s: 'Tracheal swab', later: true, for: [IB]},
  {n: 'Immunosuppressive panel · IBDV, CIAV, MDV, REV', g: 'Molecular (PCR)', days: 3, fee: 2800, s: 'Kidney', for: ['Infectious bursal disease (Gumboro)', "Marek's disease"]},
  {n: 'Enteric panel · Eimeria spp., C. perfringens', g: 'Molecular (PCR)', days: 3, fee: 2400, s: 'Droppings', for: COCCI},
  {n: 'FAdV (IBH / HHS)', g: 'Molecular (PCR)', days: 2, fee: 1800, s: 'Whole birds', for: ['Inclusion body hepatitis · hydropericardium (FAdV)']},
  {n: 'Culture & identification', g: 'Bacteriology', days: 3, fee: 900, s: 'Whole birds', for: ['Colibacillosis (E. coli)', 'Infectious coryza (Avibacterium)']},
  {n: 'Antibiotic sensitivity (AST)', g: 'Bacteriology', days: 4, fee: 700, s: 'Whole birds', for: ['Colibacillosis (E. coli)', 'Infectious coryza (Avibacterium)']},
  {n: 'Salmonella isolation', g: 'Bacteriology', days: 4, fee: 900, s: 'Litter / drag swab', for: ['Fowl typhoid (S. Gallinarum)', 'Pullorum disease (S. Pullorum)']},
  {n: 'Histopathology · oviduct, kidney (H&E)', g: 'Pathology', days: 5, fee: 2600, s: 'Oviduct tissue', for: [IB, EDS]},
  {n: 'Faecal oocyst count (OPG)', g: 'Pathology', days: 1, fee: 400, s: 'Droppings', for: COCCI},
  {n: 'Feed · calcium, phosphorus, salt', g: 'Feed & water', days: 2, fee: 1000, s: 'Feed', for: [CA, EDS, IB]},
  {n: 'Mycotoxin panel · AF, OTA, T-2, ZEN, FUM, DON', g: 'Feed & water', days: 3, fee: 2500, s: 'Feed', for: [CA, IB, 'Mycotoxicosis (aflatoxin, ochratoxin, T-2)']},
  {n: 'Water · TDS, hardness, pH, coliforms', g: 'Feed & water', days: 2, fee: 800, s: 'Water', for: [CA, IB]},
];
