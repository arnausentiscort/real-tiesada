// Jornada 5 · 13/10/2026 · Inafumaybeben 6-2 Real Tiesada
// Marcador i golejadors d'apuntamelo.com (partit 380449), només amb el minut;
// canvis, accions i aturades de l'Arnau amb el mode partit. Acaba al 48:22.
// Golejadors nostres: #22 i #2 a apuntamelo → Paco Montero i Coro pel dorsal.
// El 17:20, 23:30, 29:58 i 47:07 són els temps reals del vídeo (l'Arnau,
// 14/10): a cadascun hi queia un canvi dins del minut d'apuntamelo. La resta
// de gols només tenen el minut d'apuntamelo, sense cap canvi a prop.
// Corregit el 14/10: al 36:59 i al 40:24 hi havia dos canvis de "tornada"
// (en Miró i en Paco tornaven a entrar al cap d'un minut) que eren clics
// equivocats. Reals: 36:11 Miró→Medina, 39:20 Paco→Ibáñez, 40:47 Farreras→Coro.
export default {
  id: "s3-j5-inafumaybeben",
  jornada: "Jornada 5",
  opponent: "Inafumaybeben",
  result: "2 - 6",
  date: "13 Oct 2026",
  youtubeId: "E-5-KSM_zqs",
  vimeoId: null,
  idealMinutesPerPlayer: 26,
  savesManual: { "Joan Ribes": 5 },
  shots: { "Serginho": [{ time: "05:08", onTarget: false }, { time: "28:58", onTarget: true }, { time: "48:09", onTarget: false }], "Marc Farreras": [{ time: "12:35", onTarget: false }], "Ivan Mico": [{ time: "15:23", onTarget: false }], "Roi Seoane": [{ time: "20:47", onTarget: true }], "Chengzhi Li": [{ time: "21:55", onTarget: true }, { time: "36:03", onTarget: false }], "Arnau Sentis": [{ time: "11:59", onTarget: false }, { time: "27:15", onTarget: true }, { time: "32:06", onTarget: true }], "Roger Miro": [{ time: "34:14", onTarget: true }], "Joan Medina": [{ time: "39:47", onTarget: false }], "Pau Ibañez": [{ time: "41:18", onTarget: true }, { time: "48:11", onTarget: true }] },
  keyPasses: { "Arnau Sentis": [{ time: "42:03" }], "Chengzhi Li": [{ time: "15:23" }], "Marc Farreras": [{ time: "20:47" }], "Lluc": [{ time: "21:55" }], "Ivan Mico": [{ time: "34:14" }, { time: "39:47" }], "Roger Miro": [{ time: "36:03" }] },
  dribbles: {},
  defense: { "Paco Montero": [{ time: "01:15", type: "despeig" }, { time: "25:30", type: "recPos" }, { time: "31:16", type: "recPos" }, { time: "33:11", type: "despeig" }, { time: "33:38", type: "recPos" }, { time: "35:57", type: "recPos" }, { time: "38:28", type: "despeig" }], "Roger Miro": [{ time: "02:18", type: "recPos" }, { time: "06:23", type: "despeig" }, { time: "07:09", type: "despeig" }, { time: "10:50", type: "presio" }, { time: "13:56", type: "despeig" }, { time: "14:53", type: "recPos" }, { time: "14:56", type: "recAccio" }, { time: "27:17", type: "recPos" }, { time: "28:07", type: "recAccio" }], "Coro": [{ time: "04:39", type: "recPos" }, { time: "07:01", type: "despeig" }, { time: "07:35", type: "despeig" }, { time: "24:58", type: "despeig" }, { time: "29:25", type: "despeig" }, { time: "29:59", type: "salvadaGol" }, { time: "41:10", type: "recPos" }, { time: "42:26", type: "recPos" }], "Ivan Mico": [{ time: "10:50", type: "recPos" }, { time: "14:40", type: "recPos" }, { time: "46:06", type: "despeig" }, { time: "46:13", type: "recPos" }, { time: "46:58", type: "recPos" }], "Joan Medina": [{ time: "13:32", type: "recPos" }, { time: "14:20", type: "recPos" }, { time: "14:36", type: "recAccio" }, { time: "38:11", type: "despeig" }], "Chengzhi Li": [{ time: "13:32", type: "presio" }, { time: "45:24", type: "recPos" }], "Arnau Sentis": [{ time: "14:40", type: "presio" }, { time: "32:51", type: "recPos" }], "Marc Farreras": [{ time: "15:28", type: "recPos" }, { time: "20:50", type: "recPos" }, { time: "34:47", type: "recPos" }, { time: "40:34", type: "despeig" }], "Lluc": [{ time: "16:02", type: "despeig" }, { time: "16:27", type: "recAccio" }, { time: "16:43", type: "despeig" }, { time: "22:29", type: "despeig" }, { time: "36:30", type: "recPos" }, { time: "36:54", type: "recAccio" }, { time: "37:43", type: "salvada" }, { time: "37:47", type: "despeig" }, { time: "41:10", type: "presio" }, { time: "41:28", type: "recPos" }, { time: "41:58", type: "recPos" }, { time: "43:47", type: "recAccio" }, { time: "45:24", type: "presio" }], "Pau Ibañez": [{ time: "17:01", type: "recPos" }, { time: "20:06", type: "despeig" }], "Serginho": [{ time: "32:39", type: "recAccio" }] },
  events: {
    substitutions: [
      { time: "00:00", goalkeeper: "Joan Ribes", onPitch: ["Roi Seoane","Pau Ibañez","Roger Miro","Coro","Paco Montero","Serginho"] },
      { time: "07:23", goalkeeper: "Joan Ribes", onPitch: ["Roi Seoane","Roger Miro","Coro","Paco Montero","Serginho","Arnau Sentis"] },
      { time: "09:03", goalkeeper: "Joan Ribes", onPitch: ["Roi Seoane","Roger Miro","Paco Montero","Serginho","Arnau Sentis","Lluc"] },
      { time: "09:48", goalkeeper: "Joan Ribes", onPitch: ["Roi Seoane","Roger Miro","Serginho","Arnau Sentis","Ivan Mico","Marc Farreras"] },
      { time: "11:27", goalkeeper: "Joan Ribes", onPitch: ["Roger Miro","Serginho","Arnau Sentis","Ivan Mico","Marc Farreras","Joan Medina"] },
      { time: "12:16", goalkeeper: "Joan Ribes", onPitch: ["Roger Miro","Arnau Sentis","Ivan Mico","Marc Farreras","Joan Medina","Chengzhi Li"] },
      { time: "15:17", goalkeeper: "Joan Ribes", onPitch: ["Arnau Sentis","Ivan Mico","Marc Farreras","Joan Medina","Chengzhi Li","Lluc"] },
      { time: "16:45", goalkeeper: "Joan Ribes", onPitch: ["Ivan Mico","Marc Farreras","Joan Medina","Chengzhi Li","Lluc","Pau Ibañez"] },
      { time: "19:21", goalkeeper: "Joan Ribes", onPitch: ["Marc Farreras","Joan Medina","Chengzhi Li","Lluc","Pau Ibañez","Roi Seoane"] },
      { time: "22:52", goalkeeper: "Joan Ribes", onPitch: ["Marc Farreras","Joan Medina","Lluc","Pau Ibañez","Roi Seoane","Paco Montero"] },
      { time: "23:49", goalkeeper: "Joan Ribes", onPitch: ["Marc Farreras","Lluc","Roi Seoane","Paco Montero","Coro","Serginho"] },
      { time: "24:05", goalkeeper: "Joan Ribes", onPitch: ["Roi Seoane","Paco Montero","Coro","Serginho","Roger Miro","Arnau Sentis"] },
      { time: "30:49", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Coro","Serginho","Roger Miro","Arnau Sentis","Ivan Mico"] },
      { time: "33:18", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Coro","Serginho","Roger Miro","Ivan Mico","Marc Farreras"] },
      { time: "33:43", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Serginho","Roger Miro","Ivan Mico","Marc Farreras","Lluc"] },
      { time: "35:05", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Roger Miro","Ivan Mico","Marc Farreras","Lluc","Chengzhi Li"] },
      { time: "36:11", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Ivan Mico","Marc Farreras","Lluc","Chengzhi Li","Joan Medina"] },
      { time: "39:20", goalkeeper: "Joan Ribes", onPitch: ["Joan Medina","Lluc","Marc Farreras","Chengzhi Li","Ivan Mico","Pau Ibañez"] },
      { time: "40:47", goalkeeper: "Joan Ribes", onPitch: ["Joan Medina","Lluc","Chengzhi Li","Ivan Mico","Pau Ibañez","Coro"] },
      { time: "40:59", goalkeeper: "Joan Ribes", onPitch: ["Joan Medina","Lluc","Chengzhi Li","Pau Ibañez","Coro","Serginho"] },
      { time: "42:00", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Chengzhi Li","Pau Ibañez","Coro","Serginho","Arnau Sentis"] },
      { time: "45:13", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Chengzhi Li","Pau Ibañez","Serginho","Arnau Sentis","Ivan Mico"] },
      { time: "46:07", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Pau Ibañez","Serginho","Arnau Sentis","Ivan Mico","Roger Miro"] },
      { time: "47:32", goalkeeper: "Joan Ribes", onPitch: ["Pau Ibañez","Serginho","Arnau Sentis","Ivan Mico","Roger Miro","Marc Farreras"] },
      { time: "48:22", goalkeeper: null, onPitch: [], _isBreak: true },
    ],
    cards: [],
    goals: [
      { time: "01:00", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roi Seoane","Pau Ibañez","Roger Miro","Coro","Paco Montero","Serginho"],
        notes: "Al primer minut. Jorge D. #3." },

      { time: "17:20", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Ivan Mico","Marc Farreras","Joan Medina","Chengzhi Li","Lluc","Pau Ibañez"],
        notes: "Brais M. #81." },

      { time: "23:30", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Marc Farreras","Joan Medina","Lluc","Pau Ibañez","Roi Seoane","Paco Montero"],
        notes: "Lorenzo C. #9." },

      { time: "27:00", type: "favor", scorer: "Paco Montero", assist: null, goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roi Seoane","Paco Montero","Coro","Serginho","Roger Miro","Arnau Sentis"],
        notes: "De penal." },

      { time: "29:00", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roi Seoane","Paco Montero","Coro","Serginho","Roger Miro","Arnau Sentis"],
        notes: "Jorge D. #3, el segon seu." },

      { time: "29:58", type: "favor", scorer: "Coro", assist: null, goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roi Seoane","Paco Montero","Coro","Serginho","Roger Miro","Arnau Sentis"],
        notes: "" },

      { time: "45:00", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Lluc","Chengzhi Li","Pau Ibañez","Coro","Serginho","Arnau Sentis"],
        notes: "Alvaro M. #41." },

      { time: "47:07", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Lluc","Pau Ibañez","Serginho","Arnau Sentis","Ivan Mico","Roger Miro"],
        notes: "Brais M. #81, MVP del partit." },
    ],
    retransmissio: [
      { time: "01:44", type: "clip", text: "Intenten un xut des del mig del camp planejat pero no surt be", players: ["Roi Seoane", "Serginho"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=103s" },
      { time: "04:10", type: "bona", text: "sergi es china en rao per una falta que no ha fet", players: ["Serginho"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=249s" },
      { time: "05:27", type: "bona", text: "Paradon d'en Ribes que li donen als collons", players: ["Joan Ribes"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=326s" },
      { time: "11:59", type: "bona", text: "Bolea fofa de sentis", players: ["Arnau Sentis"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=718s" },
      { time: "15:42", type: "bona", text: "Aturada d'en Ribes", players: ["Joan Ribes"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=939s", photo: null, photoHover: null },
      { time: "17:09", type: "bona", text: "Aturada d'en Ribes", players: ["Joan Ribes"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=1026s", photo: null, photoHover: null },
      { time: "25:23", type: "bona", text: "sentis es rellisca", players: ["Arnau Sentis"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=1522s" },
      { time: "25:45", type: "clip", text: "PENAAAL", players: ["Paco Montero"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=1542s", photo: null, photoHover: null },
      { time: "33:22", type: "bona", text: "Aturada d'en Ribes", players: ["Joan Ribes"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=1999s", photo: null, photoHover: null },
      { time: "33:41", type: "bona", text: "sergi es menja el terra", players: ["Serginho"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=2020s" },
      { time: "36:59", type: "dolenta", text: "Penal a en Medina que no xiulen", players: ["Joan Medina"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=2216s", photo: null, photoHover: null },
      { time: "37:03", type: "bona", text: "Aturada d'en Ribes", players: ["Joan Ribes"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=2220s", photo: null, photoHover: null },
      { time: "42:03", type: "bona", text: "Sentis la juga al espai per fer un pase a la olla", players: ["Arnau Sentis"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=2522s" },
      { time: "42:11", type: "bona", text: "vaselina trista de pau", players: ["Pau Ibañez"], videoUrl: "https://www.youtube.com/watch?v=E-5-KSM_zqs&t=2530s" },
    ],
  },
};
