// Estadístiques defensives (des del 14/12/2026). Criteris complets a editor-directos/ESTADISTICAS_DEFENSIVAS.pdf
// Dades d'un partit: defense: { "Jugador": [{ time: "MM:SS", type: "<clau>" }] }
// Cada acció compta en UN sol tipus.

export const DEFENSE_TYPES = [
  { key: 'recAccio',   label: 'Recuperació per acció',   short: 'Rec. acció',   color: '#10B981',
    hint: 'Fa alguna cosa per treure la pilota (roba, s\'avança, guanya una disputa) i ens la quedem.' },
  { key: 'recPos',     label: 'Recuperació per posició', short: 'Rec. posició', color: '#34D399',
    hint: 'Està ben col·locat a propòsit (tanca la línia de passada) i la pilota li arriba per això.' },
  { key: 'despeig',    label: 'Despeig',                 short: 'Despeig',      color: '#61AFEF',
    hint: 'Allunya la pilota del perill sense buscar company: fora, amunt o lluny, a prop de la nostra àrea.' },
  { key: 'inter',      label: 'Intercepció',             short: 'Intercepció',  color: '#A78BFA',
    hint: 'Talla una passada o jugada (ben col·locat o s\'avança) però no ens quedem la pilota: queda morta, la recupera el rival o surt.' },
  { key: 'presio',     label: 'Pressió',                 short: 'Pressió',      color: '#F59E0B',
    hint: 'Pressiona el rival i, per això, perd la pilota o la dona malament (encara que no la toqui). Si ell mateix la guanya, és recuperació.' },
  { key: 'salvada',    label: 'Salvada',                 short: 'Salvada',      color: '#E5C07B',
    hint: 'Tir clar del rival que evita un jugador de camp, però el porter encara tenia opcions de parar-lo.' },
  { key: 'salvadaGol', label: 'Salvada de gol',          short: 'Salv. gol',    color: '#E8833A',
    hint: 'Si no hi és, és gol quasi segur (porter superat, pilota entrant, porteria buida).' },
  { key: 'perdua',     label: 'Pèrdua perillosa',        short: 'Pèrdua',       color: '#C0392B', fora: true,
    hint: 'Un error nostre (mal passe, pilota perduda) acaba en tir o gol del rival.' },
];

// La pèrdua perillosa va a part: no és una acció defensiva i no suma al total de defensa
export const DEFENSE_GOOD = DEFENSE_TYPES.filter(t => !t.fora);

// Les recuperacions i intercepcions pregunten "qui ha pressionat?" (es guarda la pressió en el mateix gest)
export const DEFENSE_WITH_PRESS = ['recAccio', 'recPos', 'inter'];

export const DEFENSE_KEYS = DEFENSE_TYPES.map(t => t.key);
export const defenseType = (key) => DEFENSE_TYPES.find(t => t.key === key);

// Passos per decidir (es mostren al mode admin)
export const DEFENSE_GUIDE = [
  'Si el jugador no actua, el rival té un tir clar al següent toc? NO → recuperació, intercepció, pressió o despeig. SÍ → salvada.',
  'Salvada: era gol quasi segur (porter ja superat)? SÍ → salvada de gol. NO → salvada.',
  'Si ens quedem la pilota: recuperació (per acció si fa un moviment; per posició si estava clarament a la línia de passada). Si no ens la quedem però el tall és bo: intercepció. Si el rival la perd perquè el pressionen: pressió (al qui pressiona).',
  'Si la pilota arriba regalada i no cobria res: no s\'apunta. Si dubtes entre salvada i recuperació: recuperació.',
];

// Comptadors d'un mapa defense: { clau: nombre }
export const countDefense = (map) => {
  const out = Object.fromEntries(DEFENSE_KEYS.map(k => [k, 0]));
  Object.values(map || {}).forEach(evs => (evs || []).forEach(e => { if (out[e.type] !== undefined) out[e.type]++; }));
  return out;
};

// Pes de cada acció a la valoració de la plantilla. Proporcional al valor en gols (1 gol = 1): salvada de gol 0,9,
// salvada 0,45, recuperació per acció 0,2 (una mica més que un pas clau, 0,15), resta 0,05. Per a la pèrdua perillosa: fora de la nota.
export const DEFENSE_WEIGHT = { salvadaGol: 20, salvada: 10, recAccio: 4, recPos: 1, despeig: 1, inter: 1, presio: 1, perdua: 0 };
