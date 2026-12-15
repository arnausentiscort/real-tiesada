// Jornada 6 · 20/10/2026 · Real Tiesada 8-9 FC Lucky
// Marcador d'apuntamelo.com (partit 381627); minut exacte i assistències de l'Arnau.
// Golejadors nostres pel dorsal: #2 Marti C. → Coro, #18 Sergi M. → Serginho,
// #10 Pau I. → Pau Ibañez. Canvis, tirs i aturades de l'Arnau amb el mode partit.
// Corregit el 21/10: en Chengzhi no va jugar. Era en Serginho (15:37-15:38 era
// un clic d'anada i tornada, i de 17:32 a 24:49 hi constava en Chengzhi, però en
// Serginho marca al 18'). 14:45+14:48 i 41:35+41:38 eren un sol canvi cadascun,
// i el de les 19:12 (en Coro surt i torna als 18 s) també era un clic de més.
export default {
  id: "s3-j6-fc-lucky",
  jornada: "Jornada 6",
  opponent: "FC Lucky",
  result: "8 - 9",
  date: "20 Oct 2026",
  youtubeId: "_4OKL5z8_mQ",
  altVideos: [{ youtubeId: "NUW8lv3oouo", label: "El de l'FC Lucky" }],
  vimeoId: null,
  idealMinutesPerPlayer: 37,
  savesManual: { "Joan Ribes": 5 },
  shots: { "Serginho": [{ time: "00:39", onTarget: false, post: true }, { time: "04:43", onTarget: true }, { time: "08:00", onTarget: true }, { time: "43:49", onTarget: false, post: true }], "Coro": [{ time: "05:56", onTarget: false }, { time: "06:58", onTarget: false }], "Ivan Mico": [{ time: "12:22", onTarget: true }], "Roger Miro": [{ time: "15:50", onTarget: true }], "Arnau Sentis": [{ time: "32:27", onTarget: true }] },
  keyPasses: { "Pau Ibañez": [{ time: "07:50" }, { time: "12:23" }], "Coro": [{ time: "08:00" }], "Ivan Mico": [{ time: "32:27" }] },
  dribbles: {},
  defense: { "Joan Medina": [{ time: "00:59", type: "recPos" }, { time: "06:11", type: "despeig" }, { time: "07:15", type: "despeig" }, { time: "29:03", type: "recPos" }, { time: "42:44", type: "recPos" }], "Roger Miro": [{ time: "01:19", type: "despeig" }, { time: "12:57", type: "recPos" }, { time: "18:00", type: "recAccio" }, { time: "20:05", type: "despeig" }, { time: "22:30", type: "recAccio" }, { time: "33:35", type: "recPos" }, { time: "37:17", type: "presio" }, { time: "42:30", type: "despeig" }], "Paco Montero": [{ time: "01:54", type: "recPos" }, { time: "04:16", type: "despeig" }, { time: "04:30", type: "despeig" }, { time: "05:27", type: "recPos" }, { time: "09:28", type: "recPos" }, { time: "10:34", type: "despeig" }, { time: "10:43", type: "recPos" }, { time: "19:14", type: "recAccio" }, { time: "25:40", type: "despeig" }, { time: "27:05", type: "recPos" }, { time: "29:03", type: "presio" }, { time: "36:58", type: "despeig" }, { time: "37:17", type: "recPos" }, { time: "42:55", type: "recAccio" }], "Serginho": [{ time: "02:26", type: "recPos" }, { time: "03:23", type: "recPos" }, { time: "04:48", type: "recPos" }, { time: "08:04", type: "recAccio" }, { time: "18:43", type: "recAccio" }, { time: "24:17", type: "recPos" }, { time: "48:43", type: "recPos" }], "Arnau Sentis": [{ time: "02:37", type: "presio" }, { time: "04:48", type: "presio" }, { time: "18:18", type: "despeig" }, { time: "25:10", type: "presio" }, { time: "28:15", type: "despeig" }], "Ivan Mico": [{ time: "05:12", type: "despeig" }, { time: "07:41", type: "recAccio" }, { time: "14:13", type: "despeig" }, { time: "23:47", type: "despeig" }, { time: "27:16", type: "recAccio" }, { time: "31:17", type: "recPos" }, { time: "36:34", type: "despeig" }, { time: "37:30", type: "despeig" }, { time: "46:43", type: "recAccio" }], "Pau Ibañez": [{ time: "07:50", type: "recPos" }, { time: "21:47", type: "recPos" }, { time: "24:17", type: "presio" }, { time: "25:48", type: "presio" }, { time: "27:16", type: "presio" }, { time: "34:46", type: "despeig" }, { time: "46:18", type: "perdua" }, { time: "47:51", type: "despeig" }], "Coro": [{ time: "19:06", type: "despeig" }, { time: "20:45", type: "recPos" }, { time: "22:17", type: "recPos" }, { time: "36:27", type: "recPos" }, { time: "37:09", type: "despeig" }, { time: "40:36", type: "recPos" }] },
  events: {
    substitutions: [
      { time: "00:00", goalkeeper: "Joan Ribes", onPitch: ["Arnau Sentis","Paco Montero","Serginho","Ivan Mico","Roger Miro","Joan Medina"] },
      { time: "05:17", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Serginho","Ivan Mico","Roger Miro","Joan Medina","Coro"] },
      { time: "06:34", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Serginho","Ivan Mico","Joan Medina","Coro","Pau Ibañez"] },
      { time: "08:20", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Serginho","Ivan Mico","Coro","Pau Ibañez","Arnau Sentis"] },
      { time: "09:15", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Ivan Mico","Coro","Pau Ibañez","Arnau Sentis","Roger Miro"] },
      { time: "14:45", goalkeeper: "Joan Ribes", onPitch: ["Ivan Mico","Coro","Pau Ibañez","Arnau Sentis","Roger Miro","Joan Medina"] },
      { time: "15:35", goalkeeper: "Joan Ribes", onPitch: ["Coro","Pau Ibañez","Arnau Sentis","Roger Miro","Joan Medina","Serginho"] },
      { time: "17:32", goalkeeper: "Joan Ribes", onPitch: ["Coro","Arnau Sentis","Roger Miro","Joan Medina","Serginho","Paco Montero"] },
      { time: "19:30", goalkeeper: "Joan Ribes", onPitch: ["Coro","Roger Miro","Joan Medina","Serginho","Paco Montero","Ivan Mico"] },
      { time: "21:31", goalkeeper: "Joan Ribes", onPitch: ["Coro","Roger Miro","Serginho","Paco Montero","Ivan Mico","Pau Ibañez"] },
      { time: "24:49", goalkeeper: "Joan Ribes", onPitch: ["Coro","Paco Montero","Ivan Mico","Pau Ibañez","Serginho","Arnau Sentis"] },
      { time: "25:12", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Ivan Mico","Pau Ibañez","Serginho","Arnau Sentis","Joan Medina"] },
      { time: "28:51", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Pau Ibañez","Serginho","Arnau Sentis","Joan Medina","Roger Miro"] },
      { time: "29:29", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Serginho","Arnau Sentis","Joan Medina","Roger Miro","Coro"] },
      { time: "29:49", goalkeeper: "Joan Ribes", onPitch: ["Paco Montero","Serginho","Arnau Sentis","Roger Miro","Coro","Ivan Mico"] },
      { time: "32:52", goalkeeper: "Joan Ribes", onPitch: ["Serginho","Arnau Sentis","Roger Miro","Coro","Ivan Mico","Pau Ibañez"] },
      { time: "34:56", goalkeeper: "Joan Ribes", onPitch: ["Serginho","Roger Miro","Coro","Ivan Mico","Pau Ibañez","Joan Medina"] },
      { time: "35:34", goalkeeper: "Joan Ribes", onPitch: ["Roger Miro","Coro","Ivan Mico","Pau Ibañez","Joan Medina","Paco Montero"] },
      { time: "39:01", goalkeeper: "Joan Ribes", onPitch: ["Coro","Ivan Mico","Pau Ibañez","Joan Medina","Paco Montero","Arnau Sentis"] },
      { time: "39:42", goalkeeper: "Joan Ribes", onPitch: ["Ivan Mico","Pau Ibañez","Joan Medina","Paco Montero","Arnau Sentis","Serginho"] },
      { time: "41:35", goalkeeper: "Joan Ribes", onPitch: ["Pau Ibañez","Joan Medina","Paco Montero","Arnau Sentis","Serginho","Coro"] },
      { time: "43:09", goalkeeper: "Joan Ribes", onPitch: ["Pau Ibañez","Paco Montero","Arnau Sentis","Serginho","Coro","Ivan Mico"] },
      { time: "48:56", goalkeeper: null, onPitch: [], _isBreak: true },
    ],
    cards: [],
    goals: [
      { time: "00:21", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Arnau Sentis","Paco Montero","Serginho","Ivan Mico","Roger Miro","Joan Medina"],
        notes: "Matias L. #10, des del mig del camp." },

      { time: "01:55", type: "favor", scorer: "Serginho", assist: "Paco Montero", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: { x: 402, y: 150 },
        onPitch: ["Arnau Sentis","Paco Montero","Serginho","Ivan Mico","Roger Miro","Joan Medina"],
        notes: "" },

      { time: "08:25", type: "favor", scorer: "Coro", assist: "Serginho", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Paco Montero","Serginho","Ivan Mico","Coro","Pau Ibañez","Arnau Sentis"],
        notes: "" },

      { time: "08:45", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Paco Montero","Serginho","Ivan Mico","Coro","Pau Ibañez","Arnau Sentis"],
        notes: "Matias L. #10, des del mig del camp." },

      { time: "12:55", type: "favor", scorer: "Coro", assist: "Arnau Sentis", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Paco Montero","Ivan Mico","Coro","Pau Ibañez","Arnau Sentis","Roger Miro"],
        notes: "" },

      { time: "14:30", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Paco Montero","Ivan Mico","Coro","Pau Ibañez","Arnau Sentis","Roger Miro"],
        notes: "Matias L. #10. Recuperen i no saltem." },

      { time: "17:17", type: "favor", scorer: "Serginho", assist: "Coro", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Coro","Pau Ibañez","Arnau Sentis","Roger Miro","Joan Medina","Serginho"],
        notes: "" },

      { time: "22:25", type: "favor", scorer: "Pau Ibañez", assist: null, goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Coro","Roger Miro","Serginho","Paco Montero","Ivan Mico","Pau Ibañez"],
        notes: "De penal." },

      { time: "29:33", type: "favor", scorer: "Coro", assist: "Serginho", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Paco Montero","Serginho","Arnau Sentis","Joan Medina","Roger Miro","Coro"],
        notes: "De cap. No surt al vídeo de YouTube; n'hi ha clips a Instagram." },

      { time: "29:35", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Paco Montero","Serginho","Arnau Sentis","Joan Medina","Roger Miro","Coro"],
        notes: "Matias L. #10, des del mig del camp." },

      { time: "30:09", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Paco Montero","Serginho","Arnau Sentis","Roger Miro","Coro","Ivan Mico"],
        notes: "Mirko L. #9." },

      { time: "31:50", type: "favor", scorer: "Coro", assist: "Serginho", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Paco Montero","Serginho","Arnau Sentis","Roger Miro","Coro","Ivan Mico"],
        notes: "Jugada assajada." },

      { time: "38:20", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Roger Miro","Coro","Ivan Mico","Pau Ibañez","Joan Medina","Paco Montero"],
        notes: "Matias L. #10, el cinquè seu." },

      { time: "39:14", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Coro","Ivan Mico","Pau Ibañez","Joan Medina","Paco Montero","Arnau Sentis"],
        notes: "Mirko L. #9." },

      { time: "41:30", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Ivan Mico","Pau Ibañez","Joan Medina","Paco Montero","Arnau Sentis","Serginho"],
        notes: "Franco I. #91." },

      { time: "42:50", type: "contra", goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Pau Ibañez","Joan Medina","Paco Montero","Arnau Sentis","Serginho","Coro"],
        notes: "Franco I. #91." },

      { time: "44:56", type: "favor", scorer: "Serginho", assist: null, goalkeeper: "Joan Ribes",
        zone: null, shotPos: null, assistPos: null, conductPos: null, goalPos: null,
        onPitch: ["Pau Ibañez","Paco Montero","Arnau Sentis","Serginho","Coro","Ivan Mico"],
        notes: "De falta." },
    ],
    retransmissio: [
      { time: "07:55", type: "bona", text: "Molt bona jugada: pas clau d'en Pau i en Medina xuta a l'aire", players: ["Pau Ibañez", "Joan Medina"], videoUrl: "https://www.youtube.com/watch?v=_4OKL5z8_mQ&t=467s", photo: null, photoHover: null },
      { time: "08:00", type: "bona", text: "Pas clau d'en Coro i xut a porta d'en Serginho", players: ["Coro", "Serginho"], videoUrl: "https://www.youtube.com/watch?v=_4OKL5z8_mQ&t=477s", photo: null, photoHover: null },
      { time: "12:22", type: "bona", text: "Pas clau d'en Pau i xut a porta d'en Ivan", players: ["Pau Ibañez", "Ivan Mico"], videoUrl: "https://www.youtube.com/watch?v=_4OKL5z8_mQ&t=739s", photo: null, photoHover: null },
      { time: "32:27", type: "bona", text: "Pas clau d'en Ivan i xut a porta d'en Sentis", players: ["Ivan Mico", "Arnau Sentis"], videoUrl: "https://www.youtube.com/watch?v=_4OKL5z8_mQ&t=1944s", photo: null, photoHover: null },
    ],
  },
};
