import { DATABASE_S3 } from '../seasons/s3/index.js';
import { awardById } from './premis.js';

const jornada = (m) => (m.jornada || '').replace('Jornada ', 'J');
const c = (match, time, title, players, tag) => ({ match: `s3-${match}`, time, title, players, tag });

const POOLS = {
  passada: [
    c('j12-fc-manguito', '27:31', 'Coro la obre per a Chengzhi i míssil', ['Coro', 'Chengzhi Li'], 'Gol'),
    c('j12-fc-manguito', '26:25', 'Serginho treu de banda i sombrerito de Coro', ['Serginho', 'Coro'], 'Gol'),
    c('j12-fc-manguito', '12:11', 'Sentis la juga ràpid per a Coro', ['Arnau Sentis', 'Coro'], 'Gol'),
    c('j12-fc-manguito', '51:27', 'Coro per a Miró, el 6-6', ['Coro', 'Roger Miro'], 'Gol'),
    c('j12-fc-manguito', '51:59', 'Medina per a Coro, el 7-6', ['Joan Medina', 'Coro'], 'Gol'),
    c('j12-fc-manguito', '34:03', 'Ivan troba Sentis a l’esquena de tothom', ['Ivan Mico', 'Arnau Sentis'], 'Xut a porta'),
    c('j12-fc-manguito', '07:39', 'La jugada històrica: Pau per a Coro', ['Pau Ibañez', 'Coro'], 'Al pal'),
    c('j12-fc-manguito', '08:00', 'Medina per a Chengzhi, xut al pal', ['Joan Medina', 'Chengzhi Li'], 'Al pal'),
    c('j9-gola-seca-fc', '35:59', 'Pau per a Lluc, el 3-1', ['Pau Ibañez', 'Lluc'], 'Gol'),
    c('j9-gola-seca-fc', '43:56', 'Pau la posa per a Serginho', ['Pau Ibañez', 'Serginho'], 'Gol'),
    c('j9-gola-seca-fc', '47:18', 'Lluc per a Miró', ['Lluc', 'Roger Miro'], 'Gol'),
    c('j9-gola-seca-fc', '45:53', 'Lluc deixa Miró sol davant del porter', ['Lluc', 'Roger Miro'], 'Xut a porta'),
    c('j11-star-warros-fc', '42:54', 'Pau per a Coro', ['Pau Ibañez', 'Coro'], 'Gol'),
    c('j7-pozito-murcia', '30:28', 'Paco per a Chengzhi, des de fora', ['Paco Montero', 'Chengzhi Li'], 'Gol'),
    c('j6-fc-lucky', '31:50', 'La jugada assajada, Serginho per a Coro', ['Serginho', 'Coro'], 'Gol'),
    c('j2-star-warros', '39:05', 'Pau per a Chengzhi, l’empat al final', ['Pau Ibañez', 'Chengzhi Li'], 'Gol'),
    c('j1-polanco', '41:13', 'Miró per a Roi, jugant amb sis', ['Roger Miro', 'Roi Seoane'], 'Gol'),
  ],
  parada: [
    c('j12-fc-manguito', '14:01', 'El paradón a córner', ['Joan Ribes'], 'Ribes'),
    c('j12-fc-manguito', '07:00', 'Des del seu propi camp', ['Joan Ribes'], 'Ribes'),
    c('j12-fc-manguito', '07:27', 'Córner que ens rematen i Ribes atura segur', ['Joan Ribes'], 'Ribes'),
    c('j9-gola-seca-fc', '21:00', 'Ribes es vesteix d’heroi, en dues accions', ['Joan Ribes'], 'Ribes'),
    c('j9-gola-seca-fc', '27:07', 'De porteria a porteria, com un gat', ['Joan Ribes'], 'Ribes'),
    c('j7-pozito-murcia', '07:49', 'Doble aturada en tres segons', ['Joan Ribes'], 'Ribes'),
    c('j11-star-warros-fc', '38:42', 'Dues aturades seguides', ['Joan Ribes'], 'Ribes'),
    c('j1-polanco', '23:40', 'El paradón d’en Medina', ['Joan Medina'], 'Medina'),
  ],
};

export const REVIEW_AWARDS = Object.keys(POOLS);

export function reviewPool(awardId) {
  const chosen = new Set((awardById(awardId)?.candidates || []).map((x) => `${x.match} ${x.time}`));
  return POOLS[awardId].map((x) => {
    const m = DATABASE_S3.matches.find((mm) => mm.id === x.match);
    const key = `${x.match} ${x.time}`;
    return { ...x, key, label: `${jornada(m)} · ${m.opponent} · ${x.time}`, chosen: chosen.has(key) };
  });
}
