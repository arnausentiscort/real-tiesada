// Jornada 1 · 15/09/2026 · Real Tiesada 5-7 Polanco FC
// Minuts i alineacions dels gols anotats pel Pau al grup (18/09); els
// golejadors rivals surten d'apuntamelo.com. El registre de canvis és el
// seu també: 21 alineacions reals, no derivades, i el partit acaba al 48:28.
// Única inconsistència coneguda: el gol del 41:13 el va anotar amb els cinc
// de camp que al registre no entren fins al 41:18. Cinc segons de marge.
export default {
  id: "s3-j1-polanco",
  jornada: "Jornada 1",
  opponent: "Polanco FC",
  result: "5 - 7",
  date: "15 Set 2026",
  youtubeId: "jazavaezNic",
  vimeoId: null,
  idealMinutesPerPlayer: 34,
  savesManual: {},
  shots: {
    "Arnau Sentis": [{ time: "15:07", onTarget: true }, { time: "35:40", onTarget: true }],
    "Coro":         [{ time: "32:07", onTarget: true }, { time: "34:30", onTarget: false, post: true }, { time: "36:59", onTarget: false, post: true }],
    "Pau Ibañez":   [{ time: "35:15", onTarget: false }],
    "Serginho":     [{ time: "36:55", onTarget: true }],
  },
  keyPasses: {
    "Chengzhi Li": [{ time: "15:07" }, { time: "35:40" }],
    "Pau Ibañez":  [{ time: "36:55" }],
  },
  dribbles: {
    "Coro": [{ time: "32:07" }, { time: "34:30" }],
  },
  defense: { "Roger Miro": [{ time: "00:55", type: "despeig" }, { time: "06:06", type: "recPos" }, { time: "11:01", type: "presio" }, { time: "28:25", type: "despeig" }, { time: "30:05", type: "despeig" }, { time: "34:09", type: "recPos" }], "Marc Farreras": [{ time: "01:41", type: "presio" }, { time: "07:15", type: "despeig" }, { time: "09:09", type: "despeig" }, { time: "10:17", type: "recPos" }, { time: "23:41", type: "salvadaGol" }, { time: "36:40", type: "recPos" }], "Serginho": [{ time: "02:30", type: "despeig" }, { time: "04:35", type: "recPos" }, { time: "06:55", type: "despeig" }, { time: "11:26", type: "recPos" }, { time: "14:28", type: "despeig" }, { time: "25:44", type: "recPos" }, { time: "44:15", type: "recPos" }, { time: "47:38", type: "presio" }], "Roi Seoane": [{ time: "02:49", type: "recAccio" }, { time: "03:55", type: "despeig" }, { time: "44:15", type: "presio" }], "Coro": [{ time: "04:50", type: "recAccio" }, { time: "06:51", type: "despeig" }, { time: "11:01", type: "recPos" }, { time: "11:06", type: "recPos" }, { time: "11:26", type: "presio" }, { time: "14:08", type: "despeig" }, { time: "14:37", type: "recPos" }, { time: "31:04", type: "recPos" }, { time: "31:45", type: "recPos" }, { time: "40:28", type: "recPos" }, { time: "42:25", type: "recAccio" }, { time: "47:38", type: "despeig" }], "Arnau Sentis": [{ time: "06:51", type: "presio" }, { time: "16:36", type: "recPos" }, { time: "24:38", type: "despeig" }, { time: "32:06", type: "recPos" }, { time: "35:41", type: "presio" }, { time: "46:23", type: "despeig" }], "Ivan Mico": [{ time: "12:42", type: "despeig" }, { time: "13:17", type: "salvada" }, { time: "15:42", type: "recPos" }, { time: "16:36", type: "presio" }, { time: "18:35", type: "salvada" }, { time: "21:32", type: "despeig" }], "Pau Ibañez": [{ time: "23:36", type: "despeig" }, { time: "36:40", type: "presio" }, { time: "45:45", type: "recPos" }], "Joan Medina": [{ time: "29:53", type: "recPos" }, { time: "32:06", type: "presio" }, { time: "47:31", type: "despeig" }, { time: "47:53", type: "salvada" }], "Chengzhi Li": [{ time: "33:27", type: "despeig" }, { time: "33:58", type: "recPos" }, { time: "35:41", type: "recAccio" }, { time: "42:25", type: "recPos" }, { time: "43:24", type: "recAccio" }] },
  events: {
    substitutions: [
      { time: "00:00", goalkeeper: "Pau Ibañez",  onPitch: ["Chengzhi Li", "Coro", "Marc Farreras", "Roger Miro", "Roi Seoane", "Serginho"] },
      { time: "05:57", goalkeeper: "Pau Ibañez",  onPitch: ["Arnau Sentis", "Coro", "Marc Farreras", "Roger Miro", "Roi Seoane", "Serginho"] },
      { time: "10:21", goalkeeper: "Pau Ibañez",  onPitch: ["Arnau Sentis", "Coro", "Ivan Mico", "Roger Miro", "Roi Seoane", "Serginho"] },
      { time: "11:44", goalkeeper: "Pau Ibañez",  onPitch: ["Arnau Sentis", "Coro", "Ivan Mico", "Roger Miro", "Joan Medina", "Serginho"] },
      { time: "11:59", goalkeeper: "Pau Ibañez",  onPitch: ["Arnau Sentis", "Coro", "Ivan Mico", "Chengzhi Li", "Joan Medina", "Serginho"] },
      { time: "14:49", goalkeeper: "Pau Ibañez",  onPitch: ["Arnau Sentis", "Coro", "Ivan Mico", "Chengzhi Li", "Joan Medina", "Marc Farreras"] },
      { time: "15:20", goalkeeper: "Coro",        onPitch: ["Arnau Sentis", "Pau Ibañez", "Ivan Mico", "Chengzhi Li", "Joan Medina", "Marc Farreras"] },
      { time: "19:30", goalkeeper: "Joan Medina", onPitch: ["Arnau Sentis", "Pau Ibañez", "Ivan Mico", "Chengzhi Li", "Coro", "Marc Farreras"] },
      { time: "20:43", goalkeeper: "Joan Medina", onPitch: ["Roi Seoane", "Pau Ibañez", "Ivan Mico", "Roger Miro", "Serginho", "Marc Farreras"] },
      { time: "22:17", goalkeeper: "Joan Medina", onPitch: ["Roi Seoane", "Pau Ibañez", "Arnau Sentis", "Roger Miro", "Serginho", "Marc Farreras"] },
      { time: "25:30", goalkeeper: "Joan Medina", onPitch: ["Roi Seoane", "Pau Ibañez", "Arnau Sentis", "Roger Miro", "Serginho", "Ivan Mico"] },
      { time: "26:56", goalkeeper: "Ivan Mico",   onPitch: ["Roi Seoane", "Chengzhi Li", "Roger Miro", "Arnau Sentis", "Serginho", "Joan Medina"] },
      { time: "30:48", goalkeeper: "Ivan Mico",   onPitch: ["Coro", "Chengzhi Li", "Roger Miro", "Arnau Sentis", "Serginho", "Joan Medina"] },
      { time: "33:40", goalkeeper: "Ivan Mico",   onPitch: ["Coro", "Chengzhi Li", "Roger Miro", "Arnau Sentis", "Serginho", "Marc Farreras"] },
      { time: "34:27", goalkeeper: "Ivan Mico",   onPitch: ["Coro", "Chengzhi Li", "Roger Miro", "Arnau Sentis", "Pau Ibañez", "Marc Farreras"] },
      { time: "36:29", goalkeeper: "Ivan Mico",   onPitch: ["Coro", "Chengzhi Li", "Roger Miro", "Serginho", "Pau Ibañez", "Marc Farreras"] },
      { time: "41:18", goalkeeper: "Ivan Mico",   onPitch: ["Coro", "Chengzhi Li", "Roger Miro", "Serginho", "Roi Seoane"] },
      { time: "42:00", goalkeeper: "Ivan Mico",   onPitch: ["Arnau Sentis", "Coro", "Chengzhi Li", "Roger Miro", "Serginho", "Roi Seoane"] },
      { time: "42:55", goalkeeper: "Ivan Mico",   onPitch: ["Arnau Sentis", "Coro", "Chengzhi Li", "Pau Ibañez", "Serginho", "Roi Seoane"] },
      { time: "46:30", goalkeeper: "Ivan Mico",   onPitch: ["Arnau Sentis", "Coro", "Joan Medina", "Pau Ibañez", "Serginho", "Roi Seoane"] },
      { time: "48:28", goalkeeper: null, onPitch: [], _isBreak: true },
    ],
    cards: [],
    goals: [
      { time: "07:20", type: "contra", goalkeeper: "Pau Ibañez",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Arnau Sentis", "Coro", "Marc Farreras", "Roger Miro", "Roi Seoane", "Serginho"],
        notes: "Primer gol encaixat. David H. #16." },

      { time: "07:54", type: "favor", scorer: "Serginho", assist: "Marc Farreras", goalkeeper: "Pau Ibañez",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Arnau Sentis", "Coro", "Marc Farreras", "Roger Miro", "Roi Seoane", "Serginho"],
        notes: "Empatem de seguida, amb els mateixos al camp: gol d'en Serginho amb assistència d'en Farreras." },

      { time: "09:24", type: "contra", goalkeeper: "Pau Ibañez",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Marc Farreras", "Arnau Sentis", "Serginho", "Roi Seoane", "Roger Miro", "Coro"],
        notes: "Segon gol encaixat. David H. #16." },

      { time: "11:30", type: "contra", goalkeeper: "Pau Ibañez",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Arnau Sentis", "Roi Seoane", "Ivan Mico", "Serginho", "Coro", "Roger Miro"],
        notes: "Tercer gol encaixat. Daniel I. #96." },

      { time: "20:45", type: "contra", goalkeeper: "Joan Medina",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roi Seoane", "Ivan Mico", "Roger Miro", "Pau Ibañez", "Marc Farreras", "Serginho"],
        notes: "Quart gol encaixat: ens el fan mentre fem els canvis. Aitor R. #42." },

      { time: "26:55", type: "contra", goalkeeper: "Joan Medina",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roi Seoane", "Pau Ibañez", "Arnau Sentis", "Roger Miro", "Serginho", "Ivan Mico"],
        notes: "Cinquè gol encaixat. Daniel I. #96." },

      { time: "28:28", type: "contra", goalkeeper: "Ivan Mico",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Arnau Sentis", "Chengzhi Li", "Roger Miro", "Joan Medina", "Serginho", "Roi Seoane"],
        notes: "Sisè gol encaixat, amb els mateixos al camp. Christian A. #27." },

      { time: "32:49", type: "favor", scorer: "Serginho", assist: "Arnau Sentis", goalkeeper: "Ivan Mico",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Coro", "Chengzhi Li", "Roger Miro", "Joan Medina", "Serginho", "Arnau Sentis"],
        notes: "Segon gol nostre: Serginho amb assistència de l'Arnau Sentis." },

      { time: "39:40", type: "favor", scorer: "Marc Farreras", assist: "Pau Ibañez", goalkeeper: "Ivan Mico",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Coro", "Marc Farreras", "Pau Ibañez", "Serginho", "Roger Miro", "Chengzhi Li"],
        notes: "Gol d'en Farreras amb assistència d'en Pau Ibañez." },

      { time: "41:13", type: "favor", scorer: "Roi Seoane", assist: "Roger Miro", goalkeeper: "Ivan Mico",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roger Miro", "Roi Seoane", "Coro", "Chengzhi Li", "Serginho"],
        notes: "Gol d'en Roi amb assistència d'en Miró. Jugàvem amb sis: cinc de camp i porter." },

      { time: "41:40", type: "contra", goalkeeper: "Ivan Mico",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roger Miro", "Roi Seoane", "Coro", "Chengzhi Li", "Serginho"],
        notes: "Setè gol encaixat, mig minut després del nostre i amb els mateixos sis. Daniel I. #96." },

      { time: "43:25", type: "favor", scorer: "Serginho", assist: "Arnau Sentis", goalkeeper: "Ivan Mico",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Serginho", "Arnau Sentis", "Pau Ibañez", "Roi Seoane", "Coro", "Chengzhi Li"],
        notes: "Cinquè i últim gol nostre: Serginho, altre cop amb assistència de l'Arnau Sentis." },
    ],
    retransmissio: [
      { time: "01:28", type: "bona", text: "Sergiño chuta i roi para el chute", players: ["Roi Seoane", "Serginho"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=87s" },
      { time: "15:07", type: "bona", text: "Rematada de cap de l'Arnau Sentis, amb la passada clau d'en Chengzhi Li des de lluny", players: ["Arnau Sentis", "Chengzhi Li"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=904s", photo: null, photoHover: null },
      { time: "23:40", type: "bona", text: "Paradón d'en Medina", players: ["Joan Medina"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=1417s", photo: null, photoHover: null },
      { time: "32:07", type: "bona", text: "Gran jugada individual d'en Coro que acaba en xut a porta", players: ["Coro"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=1924s", photo: null, photoHover: null },
      { time: "34:30", type: "bona", text: "Gran acció d'en Coro: regateja un rival i acaba xutant al pal", players: ["Coro"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=2067s", photo: null, photoHover: null },
      { time: "35:15", type: "bona", text: "Xut fora d'en Pau Ibañez", players: ["Pau Ibañez"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=2112s", photo: null, photoHover: null },
      { time: "35:40", type: "bona", text: "En Chengzhi Li recupera la pilota al mig i li fa la passada de la mort a l'Arnau Sentis, que xuta al cos del porter", players: ["Chengzhi Li", "Arnau Sentis"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=2137s", photo: null, photoHover: null },
      { time: "36:55", type: "bona", text: "Xut a porta d'en Serginho amb la passada clau d'en Pau Ibañez", players: ["Serginho", "Pau Ibañez"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=2212s", photo: null, photoHover: null },
      { time: "36:59", type: "bona", text: "Xut al pal d'en Coro des de molt lluny de l'àrea", players: ["Coro"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=2216s", photo: null, photoHover: null },
      { time: "43:08", type: "bona", text: "molt bona jugada colectiva que ningu pot rematar", players: [], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=2587s" },
      { time: "48:14", type: "bona", text: "qui sap que pasa en aquesta jugada pero medina fa un salt molt divertit", players: ["Joan Medina"], videoUrl: "https://www.youtube.com/watch?v=jazavaezNic&t=2893s" },
    ],
  },
};
