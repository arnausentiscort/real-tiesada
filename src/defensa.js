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
  { key: 'salvada',    label: 'Salvada',                 short: 'Salvada',      color: '#E5C07B',
    hint: 'Tir clar del rival que evita un jugador de camp, però el porter encara tenia opcions de parar-lo.' },
  { key: 'salvadaGol', label: 'Salvada de gol',          short: 'Salv. gol',    color: '#E8833A',
    hint: 'Si no hi és, és gol quasi segur (porter superat, pilota entrant, porteria buida).' },
  { key: 'perdua',     label: 'Pèrdua perillosa',        short: 'Pèrdua',       color: '#C0392B',
    hint: 'Un error nostre (mal passe, pilota perduda) acaba en tir o gol del rival.' },
];

export const DEFENSE_KEYS = DEFENSE_TYPES.map(t => t.key);
export const defenseType = (key) => DEFENSE_TYPES.find(t => t.key === key);

// Passos per decidir (es mostren al mode admin)
export const DEFENSE_GUIDE = [
  'Si el jugador no actua, el rival té un tir clar al següent toc? NO → recuperació o despeig. SÍ → salvada.',
  'Salvada: era gol quasi segur (porter ja superat)? SÍ → salvada de gol. NO → salvada.',
  'Recuperació: el jugador fa un moviment per treure-la → per acció. Estava clarament a la línia de passada → per posició.',
  'Si la pilota arriba regalada i no cobria res: no s\'apunta. Si dubtes entre salvada i recuperació: recuperació.',
];

// Comptadors d'un mapa defense: { clau: nombre }
export const countDefense = (map) => {
  const out = Object.fromEntries(DEFENSE_KEYS.map(k => [k, 0]));
  Object.values(map || {}).forEach(evs => (evs || []).forEach(e => { if (out[e.type] !== undefined) out[e.type]++; }));
  return out;
};
