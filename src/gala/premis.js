// ── Gala del Tieso d'Or · 12/12/2026 ─────────────────────────
// Les jugades candidates són una PROPOSTA: l'Arnau les tria.
// Una jugada = partit + minut de la web (inici de la jugada). El clip
// comença `pre` segons abans i dura `len` segons (es poden canviar per jugada).

export const GALA = {
  title: "Tieso d'Or",
  date: '2026-12-12T21:00:00',
  dateLabel: 'Dissabte 12 de desembre',
  seasonId: 's3',
};

export const CLIP_PRE = 6;
export const CLIP_LEN = 25;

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
    id: 'xinada', kind: 'play', format: 'top3', finalists: 3,
    name: "Xinada de l'any", desc: 'El pique més calent de la temporada',
    candidates: [
      play('xin-j8-sergi',    's3-j8-josefas-fc',      '33:53', 'La tangana de Serginho amb el Josefas', ['Serginho']),
      play('xin-j11-miro',    's3-j11-star-warros-fc', '41:09', 'La vermella de Miró', ['Roger Miro']),
      play('xin-j11-pau',     's3-j11-star-warros-fc', '37:25', 'Pau, calent com mai', ['Pau Ibañez']),
      play('xin-j12-sergi',   's3-j12-fc-manguito',    '45:50', 'Serginho contra el 10', ['Serginho']),
      play('xin-j7-coro',     's3-j7-pozito-murcia',   '47:09', "La xinada d'en Coro", ['Coro', 'Pau Ibañez']),
    ],
  },
  {
    id: 'cagada', kind: 'play', format: 'top3', finalists: 3,
    name: 'La gran cagada', desc: 'La que ens va costar un gol',
    candidates: [
      play('cag-j2-farreras', 's3-j2-star-warros',     '18:26', "Farreras l'embolica al darrere", ['Marc Farreras', 'Joan Ribes']),
      play('cag-j10-medina',  's3-j10-polanco-fc',     '25:36', 'El gol en pròpia de Medina', ['Joan Medina']),
      play('cag-j1-medina',   's3-j1-polanco',         '26:55', 'Medina sota pals contra el Polanco', ['Joan Medina']),
      play('cag-j12-miro',    's3-j12-fc-manguito',    '35:28', 'Miró i el bot de la pilota', ['Roger Miro']),
      play('cag-j6-ribes',    's3-j6-fc-lucky',        '08:45', 'Des del mig del camp, i Ribes no hi arriba', ['Joan Ribes']),
      play('cag-j1-ivan',     's3-j1-polanco',         '41:40', 'Marquem i ens la tornen en mig minut', ['Ivan Mico']),
      play('cag-j12-banda',   's3-j12-fc-manguito',    '43:33', 'El saque de banda de Medina', ['Joan Medina']),
    ],
  },
  {
    id: 'fallada', kind: 'play', format: 'top3', finalists: 3,
    name: "Com l'has fallat?", desc: 'La que havia d\'entrar sí o sí',
    candidates: [
      play('fall-j9-miro',    's3-j9-gola-seca-fc',    '45:53', 'Miró sol davant del porter', ['Roger Miro', 'Lluc']),
      play('fall-j1-sentis',  's3-j1-polanco',         '35:40', 'La passada de la mort, al cos del porter', ['Arnau Sentis', 'Chengzhi Li']),
      play('fall-j6-medina',  's3-j6-fc-lucky',        '07:55', 'Medina xuta a la lluna', ['Joan Medina', 'Pau Ibañez']),
      play('fall-j12-coro',   's3-j12-fc-manguito',    '14:31', 'Coro sol i fora', ['Coro', 'Pau Ibañez']),
      play('fall-j11-pau',    's3-j11-star-warros-fc', '23:48', 'Pau decideix no xutar', ['Pau Ibañez']),
    ],
  },
  {
    id: 'tieso-tiesos', kind: 'player', format: 'single', finalists: 5,
    name: 'Tieso de Tiesos', desc: 'Dins i fora del camp',
  },
  {
    id: 'parada', kind: 'play', format: 'top3', finalists: 3,
    name: 'Quina parada!', desc: 'La mà que ens va salvar',
    candidates: [
      play('par-j12-ribes',   's3-j12-fc-manguito',    '14:01', 'El paradón a córner', ['Joan Ribes']),
      play('par-j9-ribes',    's3-j9-gola-seca-fc',    '21:00', 'Ribes es vesteix d\'heroi', ['Joan Ribes']),
      play('par-j9-gat',      's3-j9-gola-seca-fc',    '27:07', 'Com un gat', ['Joan Ribes']),
      play('par-j12-lluny',   's3-j12-fc-manguito',    '07:00', 'Des del seu propi camp', ['Joan Ribes']),
      play('par-j1-medina',   's3-j1-polanco',         '23:40', "El paradón d'en Medina", ['Joan Medina']),
    ],
  },
  {
    id: 'mur', kind: 'play', format: 'top3', finalists: 3,
    name: 'El Mur', desc: 'Per aquí no passa ningú',
    candidates: [
      play('mur-j9-medina',   's3-j9-gola-seca-fc',    '00:40', 'Medina, defensa per decisió pròpia', ['Joan Medina']),
      play('mur-j12-ivan',    's3-j12-fc-manguito',    '45:27', 'Ivan a lo Puyol', ['Ivan Mico']),
      play('mur-j10-sentis',  's3-j10-polanco-fc',     '12:21', 'Sentis salva sota pals', ['Arnau Sentis']),
      play('mur-j9-lluc',     's3-j9-gola-seca-fc',    '15:32', 'La segada de Lluc', ['Lluc', 'Oriol Tomas']),
      play('mur-j9-oriol',    's3-j9-gola-seca-fc',    '33:52', 'Oriol i Medina tanquen la porta', ['Oriol Tomas', 'Joan Medina', 'Serginho']),
    ],
  },
  {
    id: 'passada', kind: 'play', format: 'top3', finalists: 3,
    name: 'La passada màgica', desc: 'La que deixa el gol fet',
    candidates: [
      play('pas-j12-sentis',  's3-j12-fc-manguito',    '12:11', 'Sentis la juga ràpid per a Coro', ['Arnau Sentis', 'Coro', 'Roger Miro']),
      play('pas-j9-pau',      's3-j9-gola-seca-fc',    '43:56', 'Pau la posa per a Serginho', ['Pau Ibañez', 'Serginho']),
      play('pas-j7-paco',     's3-j7-pozito-murcia',   '30:28', 'Paco per a Chengzhi', ['Paco Montero', 'Chengzhi Li']),
      play('pas-j12-roi',     's3-j12-fc-manguito',    '11:14', 'El superpasse de Roi', ['Roi Seoane', 'Pau Ibañez', 'Coro']),
      play('pas-j1-miro',     's3-j1-polanco',         '41:13', 'Miró per a Roi', ['Roger Miro', 'Roi Seoane']),
      play('pas-j6-assajada', 's3-j6-fc-lucky',        '31:50', 'La jugada assajada', ['Serginho', 'Coro']),
    ],
  },
  {
    id: 'gol', kind: 'play', format: 'top3', finalists: 3,
    name: 'El golàs', desc: 'El gol que encara recordem',
    candidates: [
      play('gol-j9-lluc',     's3-j9-gola-seca-fc',    '35:59', 'Lluc defensa i marca el 3-1', ['Lluc', 'Pau Ibañez']),
      play('gol-j9-coro',     's3-j9-gola-seca-fc',    '31:36', "El golàs d'en Coro", ['Coro']),
      play('gol-j12-coro',    's3-j12-fc-manguito',    '26:25', 'El sombrerito de Coro', ['Coro', 'Serginho']),
      play('gol-j12-cheng',   's3-j12-fc-manguito',    '27:31', 'El míssil de Chengzhi', ['Chengzhi Li', 'Coro']),
      play('gol-j11-sergi',   's3-j11-star-warros-fc', '45:27', 'Serginho empata a Star Warros', ['Serginho']),
      play('gol-j7-marc',     's3-j7-pozito-murcia',   '48:04', 'Farreras al Pozito', ['Marc Farreras', 'Pau Ibañez']),
    ],
  },
  {
    id: 'jugada', kind: 'play', format: 'top3', finalists: 3,
    name: "La jugada de l'any", desc: "No la guanya ningú: la guanya l'equip",
    candidates: [
      play('jug-j12-historica', 's3-j12-fc-manguito',  '07:39', 'La jugada històrica', ['Joan Medina', 'Serginho', 'Pau Ibañez', 'Coro']),
      play('jug-j9-esplendor',  's3-j9-gola-seca-fc',  '32:33', 'Real Tiesada en esplendor', ['Arnau Sentis', 'Coro']),
      play('jug-j9-paret',      's3-j9-gola-seca-fc',  '06:57', 'La paret de Coro i Medina', ['Coro', 'Joan Medina']),
      play('jug-j12-ivan',      's3-j12-fc-manguito',  '32:38', 'Ivan la comença i l\'acaba', ['Ivan Mico', 'Arnau Sentis']),
      play('jug-j12-drac',      's3-j12-fc-manguito',  '36:48', 'La fúria del drac', ['Joan Ribes', 'Chengzhi Li', 'Roi Seoane']),
    ],
  },
  {
    id: 'tieso-or', kind: 'player', format: 'top3', finalists: 5,
    name: "Tieso d'Or", desc: "El millor jugador de l'equip",
  },
];

export const awardById = (id) => AWARDS.find(a => a.id === id);

// Candidats d'un premi de jugador (els que no són de `pool` poden ser tothom)
export const playerPool = (award) => award.pool || VOTERS;
