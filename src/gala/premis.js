// ── Gala del Tiesador d'Or · 12/12/2026 ─────────────────────────
// Les jugades candidates són una PROPOSTA: l'Arnau les tria.
// Una jugada = partit + minut de la web (inici de la jugada). El clip
// comença `pre` segons abans i dura `len` segons (es poden canviar per jugada).

export const GALA = {
  title: "Tiesador d'Or",
  date: '2026-12-12T21:00:00',
  dateLabel: 'Dissabte 12 de desembre',
  seasonId: 's3',
};

export const CLIP_PRE = 3;
export const CLIP_LEN = 14;

// Qui vota i qui pot ser votat: el roster del Split 3 que ha jugat
export const VOTERS = [
  'Joan Ribes', 'Coro', 'Lluc', 'Joan Medina', 'Pau Ibañez', 'Paco Montero', 'Roger Miro',
  'Serginho', 'Chengzhi Li', 'Roi Seoane', 'Arnau Sentis', 'Marc Farreras', 'Oriol Tomas', 'Ivan Mico',
];

// Qui no serà a la festa: no pot presentar
export const ABSENTS = [];

const play = (id, match, time, title, players = [], extra = {}) => ({ id, match, time, title, players, ...extra });

export const AWARDS = [
  {
    id: 'tiesador-or', kind: 'player', format: 'top3', finalists: 5,
    name: "Tiesador d'Or", desc: 'El millor de la temporada',
  },
  {
    id: 'gol', kind: 'play', format: 'top3', finalists: 3,
    name: 'Gol de la temporada', desc: 'El gol que encara recordem',
    candidates: [
      play('gol-j9-lluc',     's3-j9-gola-seca-fc',  '35:59', 'Lluc defensa i marca el 3-1', ['Lluc']),
      play('gol-j9-coro',     's3-j9-gola-seca-fc',  '31:36', 'El golàs d\'en Coro', ['Coro']),
      play('gol-j12-coro',    's3-j12-fc-manguito',  '52:08', 'Coro sentencia el 7-6', ['Coro', 'Joan Medina']),
      play('gol-j11-sergi',   's3-j11-star-warros-fc', '45:27', 'Serginho empata a Star Warros', ['Serginho']),
      play('gol-j1-roi',      's3-j1-polanco',       '41:13', 'Roi contra el Polanco', ['Roi Seoane', 'Roger Miro']),
      play('gol-j7-marc',     's3-j7-pozito-murcia', '48:04', 'Farreras al Pozito', ['Marc Farreras', 'Pau Ibañez']),
    ],
  },
  {
    id: 'fitxatge', kind: 'player', format: 'single', finalists: 4,
    name: "Fitxatge de l'any", desc: 'Els nous i els que han tornat',
    pool: ['Joan Ribes', 'Serginho', 'Coro', 'Lluc'],
  },
  {
    id: 'millorat', kind: 'player', format: 'top3', finalists: 5,
    name: 'El més millorat', desc: 'Qui ha fet el salt aquest split',
  },
  {
    id: 'mur', kind: 'play', format: 'top3', finalists: 3,
    name: 'El Mur', desc: 'La millor defensa de la temporada',
    candidates: [
      play('mur-j9-medina',   's3-j9-gola-seca-fc', '00:40', 'Medina, defensa per decisió pròpia', ['Joan Medina']),
      play('mur-j9-ivan',     's3-j9-gola-seca-fc', '41:42', 'Quatre, amb cardio', ['Ivan Mico']),
      play('mur-j9-ivan-2',   's3-j9-gola-seca-fc', '22:17', 'Quatre recupera la posició', ['Ivan Mico']),
      play('mur-j10-sentis',  's3-j10-polanco-fc',  '12:21', 'Sentis salva sota pals', ['Arnau Sentis']),
      play('mur-j7-sentis',   's3-j7-pozito-murcia', '28:51', 'Salvada sota pals', ['Arnau Sentis']),
      play('mur-j12-medina',  's3-j12-fc-manguito', '44:42', 'Medina talla la passada', ['Joan Medina']),
    ],
  },
  {
    id: 'queixa', kind: 'player', format: 'single', finalists: 5,
    name: 'Rei de la queixa', desc: 'Sempre té alguna cosa a dir',
  },
  {
    id: 'excusa', kind: 'player', format: 'single', finalists: 5,
    name: "Excusa d'or", desc: 'La pitjor excusa per no venir',
  },
  {
    id: 'ultim', kind: 'player', format: 'single', finalists: 5,
    name: "Sempre l'últim", desc: 'El que arriba quan ja hem escalfat',
  },
  {
    id: 'anima', kind: 'player', format: 'single', finalists: 5,
    name: 'Ànima del vestidor', desc: 'Sense ell, no seria el mateix',
  },
  {
    id: 'fallada', kind: 'play', format: 'top3', finalists: 3,
    name: "La fallada de l'any", desc: 'La que havia d\'entrar',
    candidates: [
      play('fall-j9-miro',    's3-j9-gola-seca-fc', '45:53', 'Miró sol davant del porter', ['Roger Miro']),
      play('fall-j1-sentis',  's3-j1-polanco',      '35:40', 'La passada de la mort, al cos del porter', ['Arnau Sentis']),
      play('fall-j12-sentis', 's3-j12-fc-manguito', '37:23', "L'empalmada de cada setmana", ['Arnau Sentis']),
      play('fall-j12-ivan',   's3-j12-fc-manguito', '34:03', 'La jugada que ningú es creu', ['Ivan Mico', 'Arnau Sentis']),
      play('fall-j9-melo',    's3-j9-gola-seca-fc', '05:17', 'El melonàs', ['Marc Farreras', 'Arnau Sentis']),
      play('fall-j12-sortida','s3-j12-fc-manguito', '10:56', 'El passe enrere de por', ['Ivan Mico', 'Joan Ribes']),
    ],
  },
];

export const awardById = (id) => AWARDS.find(a => a.id === id);

// Candidats d'un premi de jugador (els que no són de `pool` poden ser tothom)
export const playerPool = (award) => award.pool || VOTERS;
