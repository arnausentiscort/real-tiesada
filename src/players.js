// ==========================================
// REGISTRE GLOBAL DE JUGADORS
// ==========================================
// Una persona, una entrada — independentment de com es digui
// al roster de cada temporada. No inclou `name`: cada roster de
// temporada manté el seu propi name (la clau literal que apareix
// als partits d'aquella temporada).

export const PLAYERS = {
  // ── Plantilla actual (Split 2, continuen al Split 3) ──────────
  'arnau-sentis':  { shirtName: 'SENTIS',      photo: 'players/arnau.webp',   photoCel: 'players/arnau_cel.webp' },
  'roger-miro':    { shirtName: 'MIRÓ',        photo: 'players/roger.webp',   photoCel: 'players/roger_cel.webp' },
  'joan-medina':   { shirtName: 'MEDINA',      photo: 'players/medina.webp',  photoCel: null },
  'pau-ibanez':    { shirtName: 'IBÁÑEZ',      photo: 'players/pau.webp',     photoCel: 'players/pau_cel.webp' },
  'roi-seoane':    { shirtName: 'ROI',         photo: 'players/roi.webp',     photoCel: null },
  'oriol-tomas':   { shirtName: 'ORIOL TOMAS', photo: 'players/oriol.webp',   photoCel: 'players/oriol_cel.webp' },
  'paco-montero':  { shirtName: 'GABARRI',     photo: 'players/paco.webp',    photoCel: 'players/paco_cel.webp' },
  'andreu-cases':  { shirtName: 'TELICO',      photo: 'players/andreu.webp',  photoCel: 'players/andreu_cel.webp' },
  'chengzhi-li':   { shirtName: 'CHENGZHI LI', photo: 'players/chenghy.webp', photoCel: 'players/chengzhi_cel.webp' },
  'ivan-mico':     { shirtName: 'QUATRE',      photo: 'players/ivan.webp',    photoCel: null },
  'marc-farreras': { shirtName: 'FARRERAS',    photo: 'players/marc.webp',    photoCel: 'players/marc_cel.webp' },

  // ── Només Split 1 (24/25) ──────────────────────────────────────
  'aron':          { shirtName: 'ARON',        photo: null, photoCel: null },

  // ── Tornen del Split 1 al Split 3 ───────────────────────────────
  'coro':          { shirtName: 'CORO',        photo: 'players/coro.webp',     photoCel: null },
  'lluc':          { shirtName: 'LLUC',        photo: 'players/lluc.webp',     photoCel: null },

  // ── Fitxatges Split 3 (26/27) ───────────────────────────────────
  'joan-ribes':    { shirtName: 'RIBES',       photo: 'players/ribes.webp',    photoCel: null },
  'serginho':      { shirtName: 'SERGINHO',    photo: 'players/serginho.webp', photoCel: null },
};

// Fusiona un roster de temporada amb el registre global.
// `name`, `number`, `shirtName`, `status`, `note` venen sempre de
// l'entrada de temporada — shirtName cau al registre global (PLAYERS)
// només quan l'entrada no en porta (p. ex. un fitxatge nou sense
// dorsal encara decidit). `photo`/`photoCel` surten sempre del
// registre global: una cara no canvia de temporada.
export const resolveRoster = (db) => db.roster.map(entry => {
  const global = entry.id ? PLAYERS[entry.id] : undefined;
  return {
    ...entry,
    shirtName: entry.shirtName || global?.shirtName,
    photo: global?.photo ?? null,
    photoCel: global?.photoCel ?? null,
  };
});
