// Estadístiques defensives (des del 14/12/2026). Criteris complets a editor-directos/ESTADISTICAS_DEFENSIVAS.pdf
// Dades d'un partit: defense: { "Jugador": [{ time: "MM:SS", type: "<clau>" }] }
// Cada acció compta en UN sol tipus.

export const DEFENSE_TYPES = [
  { key: 'recAccio',   label: 'Robatori',                short: 'Robatori',     color: '#10B981',
    hint: 'Ell fa la jugada: roba la pilota, s\'avança a una passada o guanya una disputa, i ens la quedem.' },
  { key: 'recPos',     label: 'Recuperació',             short: 'Recuperació',     color: '#A3E635',
    hint: 'Estava ben col·locat i la pilota li arriba (el rival falla o li cau) i ens la quedem. Llegir bé la jugada també és mèrit.' },
  { key: 'despeig',    label: 'Tall',                    short: 'Tall',         color: '#61AFEF',
    hint: 'Talla o allunya el perill (despeig o intercepció) però no ens quedem la pilota: fora, amunt, morta o per al rival.' },
  { key: 'presio',     label: 'Pressió',                 short: 'Pressió',      color: '#A78BFA',
    hint: 'Pressiona el rival i, per això, perd la pilota o la dona malament (encara que no la toqui). Si ell mateix la guanya, és un robatori.' },
  { key: 'salvada',    label: 'Salvada',                 short: 'Salvada',      color: '#E5C07B',
    hint: 'Tir clar del rival que evita un jugador de camp, però el porter encara tenia opcions de parar-lo.' },
  { key: 'salvadaGol', label: 'Salvada de gol',          short: 'Salv. gol',    color: '#E8833A',
    hint: 'Si no hi és, és gol quasi segur (porter superat, pilota entrant, porteria buida).' },
  { key: 'perdua',     label: 'Pèrdua perillosa',        short: 'Pèrdua',       color: '#C0392B', fora: true,
    hint: 'Un error nostre (mal passe, pilota perduda) acaba en tir o gol del rival.' },
];

// "Intercepció" i "Despeig" són ara una sola acció ("Tall"); les dades antigues amb "inter" es llegeixen com a "despeig"
export const DEFENSE_ALIAS = { inter: 'despeig' };
export const normDefenseType = (k) => DEFENSE_ALIAS[k] || k;
// Torna un partit amb les accions defensives normalitzades (no toca res més)
export const normDefenseMatch = (m) => !m || !m.defense ? m : ({
  ...m, defense: Object.fromEntries(Object.entries(m.defense).map(([p, evs]) => [p, (evs || []).map(e => ({ ...e, type: normDefenseType(e.type) }))])),
});

// La pèrdua perillosa va a part: no és una acció defensiva i no suma al total de defensa
export const DEFENSE_GOOD = DEFENSE_TYPES.filter(t => !t.fora);

// Les recuperacions i intercepcions pregunten "qui ha pressionat?" (es guarda la pressió en el mateix gest)
export const DEFENSE_WITH_PRESS = ['recAccio', 'recPos', 'despeig'];

export const DEFENSE_KEYS = DEFENSE_TYPES.map(t => t.key);
export const defenseType = (key) => DEFENSE_TYPES.find(t => t.key === normDefenseType(key));

// Passos per decidir (es mostren al mode admin)
export const DEFENSE_GUIDE = [
  'Si el jugador no actua, el rival té un tir clar al següent toc? NO → robatori, recuperació, tall o pressió. SÍ → salvada.',
  'Salvada: era gol quasi segur (porter ja superat)? SÍ → salvada de gol. NO → salvada.',
  'Si ens quedem la pilota: robatori (ell fa la jugada) o recuperació (estava ben col·locat i li arriba). Si no ens la quedem però el tall és bo: tall. Si el rival la perd perquè el pressiona: pressió.',
  'Si la pilota arriba regalada i no cobria res: no s\'apunta. Si dubtes entre salvada i robatori: robatori.',
];

// Comptadors d'un mapa defense: { clau: nombre }
export const countDefense = (map) => {
  const out = Object.fromEntries(DEFENSE_KEYS.map(k => [k, 0]));
  Object.values(map || {}).forEach(evs => (evs || []).forEach(e => { const k = normDefenseType(e.type); if (out[k] !== undefined) out[k]++; }));
  return out;
};

// Pes de cada acció a la valoració de la plantilla. Proporcional al valor en gols (1 gol = 1): salvada de gol 0,9,
// salvada 0,45, robatori 0,2 (una mica més que un pas clau, 0,15), recuperació 0,1, resta 0,05. Per a la pèrdua perillosa: fora de la nota.
export const DEFENSE_WEIGHT = { salvadaGol: 20, salvada: 10, recAccio: 4, recPos: 2, despeig: 1, presio: 1, perdua: 0 };
