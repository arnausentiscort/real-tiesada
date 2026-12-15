// Jornada 2 · 22/09/2026 · Star Warros FC 3-2 Real Tiesada
// Resultat i golejadors rivals d'apuntamelo.com (partit 378409); els canvis,
// els gols i les accions són de l'Arnau. Les 19 alineacions són reals.
// Corregit l'11/10: el Paco entra pel Coro al 19:24 i no surt fins al 33:33
// (abans hi faltava aquest canvi i un tall de 12 s al 24:48 el treia del camp).
// El partit acaba al 50:00, confirmat amb el vídeo, que dura 50:16.
export default {
  id: "s3-j2-star-warros",
  jornada: "Jornada 2",
  opponent: "Star Warros FC",
  result: "2 - 3",
  date: "22 Set 2026",
  youtubeId: "4anLj1OHBtk",
  vimeoId: null,
  idealMinutesPerPlayer: 27,
  savesManual: {},
  shots: { "Serginho": [{ time: "20:40", onTarget: false }, { time: "33:27", onTarget: true }, { time: "44:51", onTarget: false }], "Joan Medina": [{ time: "21:01", onTarget: false }], "Arnau Sentis": [{ time: "28:45", onTarget: false }], "Coro": [{ time: "41:46", onTarget: false }], "Roi Seoane": [{ time: "27:05", onTarget: false }] },
  keyPasses: { "Paco Montero": [{ time: "20:40" }, { time: "33:27" }], "Marc Farreras": [{ time: "21:01" }], "Roger Miro": [{ time: "27:05" }, { time: "28:45" }], "Arnau Sentis": [{ time: "44:51" }] },
  dribbles: { "Marc Farreras": [{ time: "21:00" }], "Coro": [{ time: "47:13" }] },
  defense: { "Paco Montero": [{ time: "00:11", type: "recAccio" }, { time: "00:44", type: "recAccio" }, { time: "04:50", type: "recPos" }, { time: "07:53", type: "recPos" }, { time: "08:04", type: "salvada" }, { time: "08:04", type: "recAccio" }, { time: "08:56", type: "despeig" }, { time: "19:37", type: "recPos" }, { time: "20:31", type: "recPos" }, { time: "24:17", type: "recPos" }, { time: "25:51", type: "recPos" }, { time: "26:25", type: "recPos" }, { time: "28:24", type: "recPos" }, { time: "31:14", type: "recAccio" }], "Joan Medina": [{ time: "00:17", type: "presio" }, { time: "00:44", type: "presio" }, { time: "01:28", type: "despeig" }, { time: "01:47", type: "recPos" }], "Lluc": [{ time: "02:10", type: "despeig" }, { time: "03:06", type: "despeig" }, { time: "03:16", type: "despeig" }, { time: "05:48", type: "despeig" }, { time: "10:42", type: "despeig" }, { time: "15:27", type: "recAccio" }, { time: "29:46", type: "recPos" }, { time: "33:31", type: "recAccio" }, { time: "48:30", type: "despeig" }], "Arnau Sentis": [{ time: "06:00", type: "recPos" }, { time: "12:27", type: "recPos" }, { time: "15:47", type: "presio" }, { time: "43:32", type: "recPos" }], "Pau Ibañez": [{ time: "08:31", type: "perdua" }, { time: "23:38", type: "presio" }, { time: "39:54", type: "despeig" }], "Serginho": [{ time: "09:17", type: "despeig" }, { time: "15:16", type: "despeig" }, { time: "38:38", type: "recAccio" }], "Roi Seoane": [{ time: "09:24", type: "despeig" }, { time: "12:21", type: "despeig" }, { time: "41:27", type: "recPos" }], "Coro": [{ time: "11:38", type: "recAccio" }, { time: "12:04", type: "recAccio" }, { time: "35:03", type: "recAccio" }, { time: "35:42", type: "recPos" }, { time: "37:08", type: "despeig" }, { time: "38:38", type: "presio" }, { time: "39:51", type: "recPos" }, { time: "42:39", type: "despeig" }, { time: "43:28", type: "recPos" }, { time: "46:10", type: "despeig" }, { time: "47:38", type: "despeig" }, { time: "48:20", type: "recPos" }], "Chengzhi Li": [{ time: "17:50", type: "recAccio" }, { time: "18:15", type: "recPos" }, { time: "19:14", type: "recPos" }, { time: "20:01", type: "recPos" }, { time: "23:35", type: "recPos" }, { time: "23:58", type: "recPos" }], "Marc Farreras": [{ time: "18:21", type: "perdua" }, { time: "21:02", type: "recPos" }, { time: "22:35", type: "despeig" }, { time: "24:17", type: "despeig" }, { time: "37:23", type: "salvada" }, { time: "40:12", type: "despeig" }], "Roger Miro": [{ time: "20:09", type: "recPos" }], "Ivan Mico": [{ time: "25:51", type: "presio" }] },
  events: {
    substitutions: [
      { time: "00:00", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Paco Montero","Arnau Sentis","Pau Ibañez","Joan Medina","Ivan Mico"] },
      { time: "08:16", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Paco Montero","Pau Ibañez","Joan Medina","Ivan Mico","Serginho"] },
      { time: "09:00", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Paco Montero","Pau Ibañez","Roi Seoane","Serginho"] },
      { time: "10:30", goalkeeper: "Joan Ribes", onPitch: ["Coro","Lluc","Roger Miro","Roi Seoane","Serginho"] },
      { time: "12:13", goalkeeper: "Joan Ribes", onPitch: ["Roger Miro","Arnau Sentis","Coro","Lluc","Roi Seoane","Serginho"] },
      { time: "16:26", goalkeeper: "Joan Ribes", onPitch: ["Roger Miro","Coro","Roi Seoane","Serginho","Chengzhi Li","Marc Farreras"] },
      { time: "18:39", goalkeeper: "Joan Ribes", onPitch: ["Roger Miro","Coro","Serginho","Chengzhi Li","Marc Farreras","Joan Medina"] },
      { time: "19:24", goalkeeper: "Joan Ribes", onPitch: ["Roger Miro","Paco Montero","Serginho","Chengzhi Li","Marc Farreras","Joan Medina"] },
      { time: "20:54", goalkeeper: "Joan Ribes", onPitch: ["Chengzhi Li","Marc Farreras","Joan Medina","Ivan Mico","Pau Ibañez","Paco Montero"] },
      { time: "25:00", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Arnau Sentis","Roi Seoane","Roger Miro","Paco Montero","Ivan Mico"] },
      { time: "30:29", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Roger Miro","Paco Montero","Ivan Mico","Chengzhi Li","Joan Medina"] },
      { time: "32:00", goalkeeper: "Joan Ribes", onPitch: ["Lluc","Roger Miro","Paco Montero","Chengzhi Li","Joan Medina","Serginho"] },
      { time: "33:33", goalkeeper: "Joan Ribes", onPitch: ["Roger Miro","Chengzhi Li","Joan Medina","Serginho","Marc Farreras","Coro"] },
      { time: "34:47", goalkeeper: "Joan Ribes", onPitch: ["Chengzhi Li","Joan Medina","Serginho","Marc Farreras","Coro","Pau Ibañez"] },
      { time: "39:40", goalkeeper: "Joan Ribes", onPitch: ["Serginho","Marc Farreras","Coro","Pau Ibañez","Roi Seoane","Arnau Sentis"] },
      { time: "42:34", goalkeeper: "Joan Ribes", onPitch: ["Serginho","Coro","Pau Ibañez","Roi Seoane","Arnau Sentis","Lluc"] },
      { time: "43:22", goalkeeper: "Joan Ribes", onPitch: ["Serginho","Coro","Roi Seoane","Arnau Sentis","Lluc","Roger Miro"] },
      { time: "46:40", goalkeeper: "Joan Ribes", onPitch: ["Serginho","Coro","Arnau Sentis","Lluc","Roger Miro","Ivan Mico"] },
      { time: "47:00", goalkeeper: "Joan Ribes", onPitch: ["Serginho","Coro","Lluc","Roger Miro","Ivan Mico","Paco Montero"] },
      { time: "50:00", goalkeeper: null, onPitch: [], _isBreak: true },
    ],
    cards: [
      { time: "16:26", color: "yellow", player: "Coro" },
    ],
    goals: [
      { time: "13:00", type: "favor", scorer: "Roger Miro", assist: null, goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roger Miro","Arnau Sentis","Coro","Lluc","Roi Seoane","Serginho"],
        notes: "Ens avancem: rebuig d'una falta que remata en Miró." },

      { time: "17:00", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Chengzhi Li","Serginho","Roi Seoane","Roger Miro","Coro","Marc Farreras"],
        notes: "Empaten de seguida, de falta directa. Jan C. #21." },

      { time: "18:26", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roger Miro","Coro","Marc Farreras","Chengzhi Li","Serginho","Roi Seoane"],
        notes: "En Farreras l'embolica al darrere, en Joan atura la primera però ens fan el rebuig. Miquel M. #4." },

      { time: "39:05", type: "favor", scorer: "Chengzhi Li", assist: "Pau Ibañez", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Chengzhi Li","Serginho","Marc Farreras","Joan Medina","Pau Ibañez","Coro"],
        notes: "Gol d'en Chengzhi amb assistència d'en Pau Ibañez: tornem a empatar quan quedava poc." },

      { time: "40:35", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Pau Ibañez","Marc Farreras","Serginho","Coro","Arnau Sentis","Roi Seoane"],
        notes: "Un minut i mig després ens el fan i ja no hi som a temps. Fèlix M. #9, MVP del partit." },
    ],
    retransmissio: [
      { time: "09:00", type: "tactica", text: "Ens quedem amb cinc de camp", players: [], videoUrl: "https://www.youtube.com/watch?v=4anLj1OHBtk&t=537s", photo: null, photoHover: null },
      { time: "13:00", type: "bona", text: "Gol d'en Miró al rebuig d'una falta", players: ["Roger Miro"], videoUrl: "https://www.youtube.com/watch?v=4anLj1OHBtk&t=777s", photo: null, photoHover: null },
      { time: "16:26", type: "dolenta", text: "Groga per al Coro", players: ["Coro"], videoUrl: "https://www.youtube.com/watch?v=4anLj1OHBtk&t=983s", photo: null, photoHover: null },
      { time: "18:26", type: "dolenta", text: "En Joan atura la primera, però el rebuig se'ns escapa", players: ["Joan Ribes","Marc Farreras"], videoUrl: "https://www.youtube.com/watch?v=4anLj1OHBtk&t=1103s", photo: null, photoHover: null },
      { time: "33:27", type: "bona", text: "Xut a porta d'en Serginho amb la passada clau d'en Paco Montero", players: ["Serginho","Paco Montero"], videoUrl: "https://www.youtube.com/watch?v=4anLj1OHBtk&t=2004s", photo: null, photoHover: null },
      { time: "39:05", type: "bona", text: "Gol d'en Chengzhi, servit pel Pau Ibañez", players: ["Chengzhi Li","Pau Ibañez"], videoUrl: "https://www.youtube.com/watch?v=4anLj1OHBtk&t=2342s", photo: null, photoHover: null },
    ],
  },
};
