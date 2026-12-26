# Real Tiesada FC — Claude Code Context

## Qui som
App d'estadístiques internes per a l'equip amateur **Real Tiesada FC**.
- Temporada activa: **Split 3 (set 2026 – feb 2027)**. Els splits duren uns 6 mesos: S1 oct–des 2025, S2 feb–jul 2026 — *Dimarts 1a Lliga* al Velòdrom, format **futbol 7**
- Lliga de 18 jornades, en juguem 16 (descansem la J4 i la J13)
- Font de dades oficials: https://apuntamelo.com/grupo/9/26/0/910/0/4414/0
- Splits anteriors (futbol sala, 2a Lliga Sant Ignasi): Split 1 24/25, Split 2 25/26
- Usuari: **Arnau Sentis** (jugador dorsal 8 i desenvolupador de l'app)

---

## Regles fonamentals
- La UI és **sempre en català**
- No tocar `data.js` sense llegir-lo primer — conté les dades reals de l'equip
- L'equip es diu **Real Tiesada** (mai "Tiesada" sol)
- Al Split 2 el rival habitual era **Touchlas FC** (amb s final)
- No afegir comentaris innecessaris al codi
- No crear fitxers README ni documentació extra

---

## Disseny (desembre 2026)
- Peces comunes a `src/components/ui.jsx` (`Capcalera`, `H2`, `Pestanyes`, `Boto`, `Cara`, `Foto`, `Resultat`, `Ratlles`…): fes-les servir abans d'inventar-ne
- **Aspecte (triat per l'Arnau, 26/12/2026): pàgina negra, dades en fitxes blanques (`.targeta`) i franja vermella del partit (`.franja`).** Els valors són variables a `src/index.css`; `.fosc` és per a Gala, Jugades, Admin i cromos. Tot bloc de dades nou va dins d'una `.targeta`, mai una dins d'una altra. Al mòbil, dens: molta informació a la vista i lletra continguda
- Colors a `tailwind.config.js` (`ink`, `crema`, `sorra`, `pols`, `ratlla`, `gold`, `garnet`, `garnet-clar`). Res de hex solts. `ratlla` ja porta transparència: mai `ratlla/70`
- Lletra: `font-sans` per llegir, `font-display` per a títols, noms i xifres
- **Verd (`verd`) = victòria o a favor, vermell (`garnet-clar`) = derrota o en contra, ambre (`empat`) = empat** (demanat per l'Arnau, 24/12/2026: el primer redisseny ho tenia en daurat i es perdien). L'accent és el vermell: `gold` és el nom antic i ara val vermell, menys dins de `.fosc`.
- Cromos de la plantilla: marc i nota d'or (≥85), plata (≥75) o bronze (≥65) amb `nivell()`; nom del color de la posició (`POS`), tots dos a `plantilla/dades.js`
- L'equip ha de reconèixer la web: menú de sis (Stats, Plantilla, Classificació, Calendari, Rivals, Tàctica) i els tres splits a la vista, l'actual en grana. No ho simplifiquis.
- Marcadors amb `–` i decimals amb coma
- Files amb `border-t border-ratlla`, no targetes dins de targetes. Sense emojis com a icones (només `lucide-react`)
- `npm run prova` (port 5199): còpia local on l'Admin **no** escriu a GitHub
- El que hi havia abans i les direccions descartades: `arxiu/2026-12-acabat/ARXIU.md`

---

## Colors del projecte

| Nom | Pàgina negra | Fitxa blanca | Per a què |
|---|---|---|---|
| `gold` | `#FF7A68` | `#B01C16` | Accent, enllaços, actiu |
| `verd` | `#56D092` | `#127042` | Victòria, a favor |
| `garnet-clar` | `#FF7A68` | `#BE241A` | Derrota, en contra |
| `empat` | `#F0BE5A` | `#966200` | Empat |
| `garnet` | `#C0392B` | `#C0392B` | Botó principal |

## Stack tècnic
- **React 18** + **Vite** + **Tailwind CSS 3**
- **GitHub Pages** (base path: `/real-tiesada/`) — `BASE = import.meta.env.BASE_URL`
- Routing per hash sense llibreria (`src/router.js`) — el hash és l'única font de veritat
- Dades estàtiques a `src/data.js`
- Votació MVP via **Supabase**
- Dependències: `@supabase/supabase-js`, `lucide-react`, `gh-pages`

---

## Credencials i tokens

### GitHub
```
Usuari:  arnausentiscort
Repo:    https://github.com/arnausentiscort/real-tiesada.git
Token:   [vegeu .claude/settings.local.json o demana a l'Arnau — Classic PAT, scope: repo]
```

### Supabase
```
URL:   https://pibacoitanqebynhvpnc.supabase.co
Key:   [anon key a src/components/MvpVoting.jsx línia 7 — no posar aquí per seguretat]
Taula: mvp_votes (columns: id, match_id, voter_id, player_name, created_at)
```

---

## Comandes

```bash
npm run dev      # Servidor local amb hot reload (port 5173)
npm run build    # Build producció → dist/
npm run deploy   # Build + deploy a GitHub Pages (gh-pages -d dist)
```

### Importar un partit (apuntamelo + YouTube)
```bash
npm run importar              # l'últim partit jugat que encara no tenim
npm run importar -- 7         # una jornada concreta
npm run importar -- --prova   # ensenya què faria sense escriure
npm run rivals                # només els rivals (l'importar ja ho fa sol al final)
```
`scripts/importar-partit.mjs` llegeix l'API d'apuntamelo (`obtenerPartidosEquipo`, `obtenerInfoPartido`,
`obtenerPlantillaEquipo`, `obtenerClasEquipo`; equip 32161) i el feed RSS del canal de YouTube.
Golejadors pel dorsal del roster. Crea el fitxer del partit, el registra a l'índex i refà la classificació.
`--força` sobreescriu un partit que ja hi és (es perden els canvis apuntats).
**Rutina setmanal (decidit per l'Arnau, 21/12/2026):** cada dimecres a primera hora l'Arnau dona el nostre resultat nou.
Llavors: `npm run importar` (que al final també fa `npm run rivals`: classificació, partits de la lliga, escuts i
golejadors de la pestanya Rivals) i pujar-ho. Si no hi ha partit nostre aquella setmana (descans), igualment `npm run rivals`.

### Vista prèvia per compartir jugades
`npm run og` (`scripts/og.mjs`, fa servir l'Edge) genera `public/og/<jugada>.png` + `public/og/web.png`
i `public/j/<jugada>/index.html` (etiquetes og: i redirecció a `#/tactica/<jugada>`).
El botó «Enviar al grup» comparteix `/j/<jugada>/`. **Cal tornar-lo a passar si es canvia o s'afegeix una jugada.**

## Deploy complet (git + GitHub Pages)
```bash
cd "C:/Users/arnau/Projectes/real-tiesada/real-tiesada"
git -c credential.helper= pull --rebase origin main
git add <fitxers>
git commit -m "descripció del canvi"
git -c credential.helper= push https://arnausentiscort:TOKEN@github.com/arnausentiscort/real-tiesada.git main
```
**Mai `--force` a `main`**: l'Admin i «Pissarra de l'equip» hi pugen canvis directament i es perdrien. Primer, `pull`.
Pujar a `main` ja publica la web sola (`.github/workflows/deploy.yml`): no cal `npm run deploy`.
**Important**: usar sempre `git -c credential.helper=` per evitar que el gestor de credencials de Windows intercepti el token.

## URL producció
https://arnausentiscort.github.io/real-tiesada/

---

## Arquitectura de fitxers

```
real-tiesada/
├── public/
│   ├── escut.svg                  ← Logo de l'equip
│   ├── favicon.svg
│   ├── players/                   ← Fotos jugadors (nom exacte en minúscules .png)
│   │   ├── arnau.png / arnau_cel.png
│   │   ├── roger.png / roger_cel.png
│   │   ├── pau.png   / pau_cel.png
│   │   ├── oriol.png / oriol_cel.png
│   │   ├── paco.png  / paco_cel.png
│   │   ├── andreu.png/ andreu_cel.png
│   │   ├── chenghy.png / chengzhi_cel.png   ← atenció: chenghy (no chengzhi) per la foto normal
│   │   └── marc.png  / marc_cel.png
│   └── gallery/                   ← Fotos i vídeos de moments del partit
│       ├── j3-oriol-pi-1.jpg / j3-oriol-pi-2.jpg
│       ├── j3-paco-ivan-1.jpg / j3-paco-ivan-2.jpg
│       ├── j3-roi-passa-1.jpg / j3-roi-passa-2.jpg
│       └── j3-gol-chengzhi.mp4
├── src/
│   ├── data.js                    ← TOTES les dades estàtiques
│   ├── data_s1.js                 ← Dades Split 1 (temporada anterior 24/25)
│   ├── utils.js                   ← calcGlobalStats, calcMatchStats, calcGoalkeeperStints, formatTime, calcMatchRating (nota del partit /10)
│   ├── index.css                  ← Animacions globals (fadeIn, slideUp, goalPop, bigRipple, netBurst...)
│   ├── main.jsx
│   ├── App.jsx                    ← Navegació principal (view state, SeasonToggle, navs)
│   └── components/
│       ├── ui.jsx                 ← Peces comunes
│       ├── inici/Inici.jsx        ← Portada (dades a src/portada.js)
│       ├── Squad.jsx, plantilla/  ← Plantilla i fitxa de jugador a pàgina sencera
│       ├── Compare.jsx            ← Cara a cara
│       ├── MatchDetail.jsx, partit/ ← Partit: Crònica, Jugadors, Minuts, imatge per al grup
│       ├── Clasificacion, Calendari, Rivals
│       ├── Dades.jsx, dades/      ← Estadístiques per pestanyes (càlculs a src/junts.js)
│       ├── GoalHeatmap, Galeria, MvpPage, MvpVoting ← S'hi entra pel peu de Dades
│       ├── Pissarra.jsx           ← Tàctica: pestanyes Jugades / Pissarra
│       ├── Entrenaments, DrillPlayer, TacticalBoard, pitch/FieldLines
│       ├── jugades/               ← Vídeos per jugador amb marques (Supabase)
│       ├── gala/                  ← Gala del Tieso d'Or
│       ├── Split1Dashboard.jsx    ← Split 1
│       ├── AdminPanel.jsx, admin/ ← Admin
│       ├── ExportExcel.jsx        ← Export a .xlsx
│       └── LoadingScreen, VictoryOverlay, Confetti
```

---

## Navegació (router.js + App.jsx)

El hash de la URL és l'única font de veritat. `parseHash()` el converteix en
una ruta i `App` escolta `hashchange`, així el botó enrere del navegador
funciona i qualsevol pantalla és enllaçable.

| Hash | Vista |
|------|-------|
| `#/` (o cap) | Inici |
| `#/plantilla` | Squad |
| `#/plantilla/<nom>` | Fitxa del jugador oberta, enllaçable |
| `#/cara-a-cara/<nom>/<nom>` | Compare · dos jugadors |
| `#/classificacio` | Clasificacion |
| `#/calendari` | Calendari |
| `#/mvp` | MvpPage |
| `#/mapa` | GoalHeatmap |
| `#/galeria` | Galeria |
| `#/tactica` | Pissarra · pestanya Jugades |
| `#/tactica/pissarra` | Pissarra · pestanya Pissarra |
| `#/tactica/<drillId>` | Jugada concreta, enllaçable |
| `#/partit/<matchId>` | MatchDetail |

Per navegar des d'un component: `goTo('/tactica')` de `src/router.js`
(mai `setState` — trencaria l'enrere del navegador).

`#/partit/<id>` busca el partit a **totes** les temporades amb
`findMatchById()` i canvia la temporada activa sola si cal.

Nav (ordre): Stats, Plantilla, Classificació, Calendari, Rivals, Tàctica. Les dades (`Dades.jsx` amb `dins`) són a Stats: tretze apartats plegables amb títol (`APARTATS`), un sota l'altre, i un botó «Totes les estadístiques» a dalt. L'Arnau no les trobava en pestanyes (24/12/2026): no les hi tornis. `#/dades` també va.
Al mòbil, una jugada oberta i la pissarra ocupen tota la pantalla (`ple` a `App.jsx`): sense capçalera ni menú, se'n surt amb la fletxa. Han de cabre senceres en 360×600.
A Tailwind no van `max-md:` ni `min-[…]:` (hi ha una pantalla `raw`): fes servir `mob:` (mòbil) i `tel:` (≥380 px).
Canviar de split et deixa a la mateixa pantalla si existeix al split nou; si no, a Inici.

**Càrrega diferida**: `AdminPanel` i `xlsx` (dins `ExportExcel`) no entren al
bundle inicial — es descarreguen en obrir l'admin o en prémer Exportar Excel.
No els tornis a importar de forma estàtica.

**Admin**: triple clic al logo → `showAdmin = true` → `<AdminPanel />`

**Confetti**: s'activa 4 s quan obrim un partit guanyat (goals[0] > goals[1]).

---

## Forma, cara a cara i fitxes

- `src/forma.js`: `teamForm` (nota per jornada), `playerForm` (atac en gols equivalents, o % d'aturades del porter), `together`
- `FormChart.jsx` és el gràfic comú; `TeamForm`, `PlayerForm` i `Compare` el fan servir
- **Un partit són 50 min**: `pauses` només descompta el que el vídeo passa de 50 (`pauseShare` a `utils.js`). Decidit per l'Arnau, 23/12/2026
- Marques de Jugades: `supabase/jugades_codi.sql` demana un codi per canviar-les; sense executar-lo es desa com abans
- Fotos de jugadors: la web fa servir els `.webp`; els `.png`/`.jpg` són els originals

---

## data.js — estructura completa

```javascript
DATABASE = {
  teamName: "Real Tiesada",

  nextMatch: {
    opponent: string,
    date: string (ISO "2026-04-27T21:45:00"),
    dateLabel: string ("27 Abr 2026 · 21:45h"),
    location: string ("St. Ignasi Sala 2"),
    jornada: string ("Jornada 8"),
    isHome: boolean,
  },

  calendar: [{ date, dateLabel, jornada, opponent, location, isHome }],

  roster: [{
    name: string,           // "Arnau Sentis" — format complet sempre
    number: number,
    shirtName: string,      // "SENTIS" — majúscules, és el nom al dorsal
    position: string,       // "Porter" | "Defensa" | "Migcampista" | "Davanter"
    photo: string | null,   // "players/arnau.png" (relatiu a public/)
    photoCel: string | null,// "players/arnau_cel.png"
  }],

  matches: [{
    id: string,             // "j1-vikings"
    jornada: string,        // "Jornada 1"
    opponent: string,
    result: string,         // "4 - 5" (nosaltres - rival)
    date: string,           // "23 Feb 2026"
    youtubeId: string|null,
    vimeoId: string|null,
    idealMinutesPerPlayer: number,
    goalkeeperMinutes: { "Nom Jugador": minutes },  // minuts a porteria
    fieldMinutes: { "Nom Jugador": minutes },        // minuts en camp
    savesManual: { "Nom Jugador": N },              // aturades manuals
    shots:     { "Nom Jugador": [{ time, onTarget }] },
    keyPasses: { "Nom Jugador": [{ time }] },
    dribbles:  { "Nom Jugador": [{ time }] },
    events: {
      substitutions: [{ time, goalkeeper, onPitch: [...noms] }],
      cards: [{ time, color, player }],
      goals: [{
        time: "MM:SS",
        type: "favor" | "contra",
        scorer: string,         // només si favor
        assist: string | null,
        goalkeeper: string,     // qui estava a porteria
        onPitch: [string],      // jugadors de camp en aquell moment
        shotPos: { x, y },     // coordenades camp SVG (viewBox 0,0,800,420)
        assistPos: { x, y } | null,
        conductPos: { x, y } | null,
        goalPos: { x, y },     // coordenades porteria SVG (viewBox 0,0,300,200)
        zone: string,
        notes: string,
      }],
      retransmissio: [{
        time: string,           // "12:34"
        type: "bona" | "dolenta" | "tactica" | "clip",
        text: string,
        players: [string],
        videoUrl: string | null,
        photo: string | null,   // "gallery/nom-1.jpg"
        photoHover: string | null,
      }],
    }
  }]
}
```

### Convencions de coordenades
- **Camp SVG**: viewBox `0,0,800,420` — porteria rival a la dreta (`x≈782, y=210`)
- **Porteria SVG**: viewBox `0,0,300,200` — porteria al centre dreta
- Temps dels gols: format `"MM:SS"` (ex: `"13:45"`)
- `type: 'favor'` = gol a favor, `type: 'contra'` = gol en contra

---

## Plantilla Split 2 (25/26)

| # | Nom | Dorsal | Posició | Foto |
|---|-----|--------|---------|------|
| 4 | Ivan Mico | QUATRE | Defensa | ❌ |
| 8 | Arnau Sentis | SENTIS | Migcampista | ✅ |
| 9 | Roger Miro | MIRÓ | Davanter | ✅ |
| 10 | Pau Ibañez | IBÁÑEZ | Defensa | ✅ |
| 11 | Joan Medina | MEDINA | Porter | ❌ |
| 12 | Chengzhi Li | CHENGZHI LI | Davanter | ✅ (chenghy.png) |
| 21 | Oriol Tomas | ORIOL TOMAS | Migcampista | ✅ |
| 22 | Paco Montero | GABARRI | Davanter | ✅ |
| 24 | Roi Seoane | ROI | Defensa | ❌ |
| 77 | Marc Farreras | FARRERAS | Davanter | ✅ |
| 80 | Andreu Cases | TELICO | Migcampista | ✅ |

---

## Partits jugats (Split 2 · 25/26)

| Jornada | Rival | Resultat | Vídeo |
|---------|-------|----------|-------|
| J1 | Vikings | 4-5 (D) | Vimeo: 1167919011 |
| J2 | Ensaimada | 2-9 (D) | — |
| J3 | Uruks | 2-5 (D) | YouTube: X9w3f1w47YA |
| J4 | Touchlas FC | 2-5 (D) | YouTube: tokKRGjQP1Q |
| J5 | Dgeneración X | 1-3 (D) | — |
| J6 | Fabbas FC | ? | — |
| J7 | Great Spirit | ? | — |

Propers: J8 Vietkong (27 Abr), J9 Vikings (04 Mai), J10 Ensaimada (11 Mai)...

---

## Split 3 (26/27) — temporada en curs

Dades a `src/seasons/s3/index.js`; cada partit al seu fitxer a `src/seasons/s3/matches/`.

| Jornada | Rival | Resultat |
|---------|-------|----------|
| J1 · 15 Set | Polanco FC | 5-7 (D) |

Propers: J2 Star Warros (22 Set), J3 FC Manguito (29 Set), J5 Inafumaybeben (13 Oct)...

Altes al roster respecte al Split 2: Joan Ribes (porter), Serginho, i el retorn de
Coro i Lluc del Split 1. Baixa: Andreu Cases. Lesionat: Oriol Tomas.

**Àlies**: "Lopa" al WhatsApp de l'equip és en **Pau Ibañez**.

---

## TacticalBoard.jsx — Notes tècniques

- SVG portrait: `VB_W=400, VB_H=660`, camp `F={x:20, y:30, w:360, h:600}` (a `pitch/FieldLines.jsx`)
- Radi token SVG: `R=15` (mòbil ×1.2), radi token banquillo: `BR=20px` — fitxes petites perquè no xoquin amb els rivals
- 3 modes: `fs5` (Sala 5v5), `f7` (Futbol 7), `f11` (Futbol 11)
- `fieldPlayers`: `[{name, x, y}]` — x,y en coordenades SVG
- `rivalPos`: `[{x,y}]` — tokens rivals (cercles vermells)
- Drag banquillo: pointer capture → ghost `position:fixed` → detecta drop sobre SVG via `getBoundingClientRect()`
- Conversió coords: `((clientX - rect.left) / rect.width) * VB_W`
- Bottom = nosaltres (y≈630), Top = rival (y≈30)
- **Suplents** (botó 🔵): arrossegar de la banqueta (o un altre titular) damunt d'un titular → `sub` del jugador,
  fitxa blava petita al costat. ⇄ Canviar intercanvia titulars i suplents. Tocar un suplent el treu
  Si el suplent és titular, es mou de casella i la seva queda buida (cercle discontinu) per poder desfer
  Doble toc a un titular (sense arrossegar) el treu del camp; si tenia suplent, entra ell
- Futbol 7 arrenca en **2-2-2**. Botó **Atac / Defensa** (`PHASE_F7`): atac = pilota al nostre porter i
  rivals marcant-nos; defensa = sacada del porter rival, ells en 2-3-1 i nosaltres home a home en 2-3-1
- Repartiment per rols: `position` + `altPositions` del roster (Split 3). Canviar atac/defensa
  usa `assignSlots` (rol + proximitat; el porter sempre a porteria)
- Deixar anar un de la banqueta damunt d'un titular (o amb el camp ple) obre la tria
  **Substituir / Suplent** amb el titular marcat. Titular damunt d'un altre titular (sense mode 🔵): **Intercanviar posicions / Suplent**

---

## Jugades animades — Notes tècniques

- Dades a `src/drills.js`: cada jugada té `steps[]` amb posicions en **% del camp**
  (x 0=esquerra 100=dreta, y 0=porteria rival 100=porteria pròpia)
- `buildTimeline()` converteix els steps en segments (`dur` de transició + `hold` de pausa)
- `DrillPlayer` interpola posicions amb easing i mostra les fletxes del step d'origen
- Fletxes: `run` daurat · `pass` blanc discontinu · `press` grana · `carry` verd ·
  `opt` verd ple (cap a un espai) · `no` vermell discontinu (moviment que no)
- **Frase de cada fase**: curta, damunt del camp i gran; `*així*` surt subratllat en daurat.
  L'Arnau: "les frases de sota no les llegeix ningú" → mai paràgrafs
- Per fase: `rects` (espais en verd), `roles` (canviar noms de rol quan canvia el sistema).
  Per jugada: `view: { y: [des de, fins a] }` (enquadrament), `tokenScale` (fitxes petites),
  `featured: true` (★ clau, primer de la seva secció)
- Catàleg en seccions: **Defensa** (`defensa` + `pressio`), **Atac**, **Jugades assajades** (`abp`)
- Gravadora (botó 🎥 a la pissarra): captura fases → `withAutoArrows()` genera les fletxes soles
- Jugades gravades → `localStorage` (`rt:drills:v1`, a `src/drillStore.js`).
  Per publicar-les a tot l'equip: exportar JSON i enganxar-lo a `DRILLS` de `src/drills.js`

---

## GoalHeatmap.jsx — Notes tècniques

- Animació bifàsica: Fase 1 = shotPos → porteria (Bézier, 600ms), Fase 2 = shot → gol rival (430ms)
- Ripple a porteria: 4 cercles concèntrics amb `bigRipple`/`netBurst` keyframes (definits a `index.css`)
- `useGoalBallAnimation`: inici `{x:150, y:100}`, paràbola amb control point `y: min(p0.y,p1.y) - 90`
- Mida pilota disminueix durant vol: `r = 9 - rawT * 2` (efecte perspectiva)

---

## Panel Admin

- **Accés**: triple clic al logo (dins d'1 segon entre clics)
- Treballa **sempre sobre la temporada activa**: viu dins del `SeasonProvider`
  i en treu plantilla, calendari, partits i format (`useSeason()`)
- S'adapta sol al format: els selectors de camp són `format.fieldPlayers`
  (4 a sala, 6 a futbol 7), el camp i la porteria surten de `format.pitch`/
  `format.goal`, i la graella de zones A1..D6 es calcula sobre la mida real
- **Un partit = un fitxer**. El panel genera un mòdul `export default {...}`:
  - Partit nou → escriu `<matchesDir>/<id sense prefix>.js` **i** registra
    l'import + l'entrada a `matches` de l'índex de temporada
  - Editar → només reescriu el fitxer del partit
  - Rutes per temporada a `SEASON_PATHS` (`admin/model.js`)
- L'id d'un partit nou és `<temporada>-j<jornada>-<rival>`; el fitxer és
  aquest id sense el prefix (`s3-j2-star-warros` → `j2-star-warros.js`)
- La jornada i el rival es pre-omplen amb la primera del calendari que
  encara no té partit — així no es tornen a numerar malament
- Permet afegir jugadors de camp com a porters esporàdics (secció aturades)
- Token GitHub per pujar canvis directament des del panel
- **Revisió** abans de pujar (`reviewMatch`): temps, canvis, final, gols contra el
  resultat i gols/accions de gent que no era al camp. Amb errors demana confirmació
- La **alineació dels gols surt sola** del canvi vigent (`lineupAt`); `_manual` marca
  els que es van desar diferents a mà (J1 41:13, J3 24:40) i no es toquen
- **L'Arnau treballa només amb clics de ratolí**, de fons i sense les mans al teclat (24/12/2026). Tot s'ha de poder fer clicant, amb botons grans i sempre al mateix lloc; no ensenyis tecles. La crònica té frases d'un clic (`frases()`)
- **Mode partit** (`admin/Apuntar.jsx`): apuntar mirant el vídeo de YouTube. Cada
  botó agafa el minut del vídeo; les tecles encara van, però són opcionals: tecles G gol, E en contra, Q W xut a porta o fora, P passa clau, R regat, A aturada, C canvi, K porter, T targeta, M crònica.
  Esborrany a `localStorage` (`rt:live:<id>`), s'esborra en pujar
  Clicar un canvi, un gol o el final de la llista l'edita **sobre si mateix** (no
  n'afegeix un altre): minut ("on és el vídeo"), golejador, assistència i alineació.
  Franja sota el vídeo amb els gols i canvis al seu minut; vora taronja = gol sense alineació
  Avisa en taronja dels
  canvis que es desfan en menys d'un minut (clic equivocat?) i dels gols amb el golejador fora del camp
- `videoOffset` (opcional, en segons) = on comença el partit dins del vídeo. Els salts
  de la crònica el tenen en compte. Sense el camp, el vídeo i el partit van junts
- Funcions de temps compartides a `admin/matchTime.js` (`normTime`, `toSec`, `lineupAt`)

---

## Regles de decisió

Quan hi hagi dubte sobre què fer:
1. **Canvis de dades** → llegir primer el fitxer de la temporada que toca
   (`src/seasons/s3/index.js` i `src/seasons/s3/matches/` per a l'actual,
   `data.js` per al Split 2) abans de tocar res
2. **Component nou** → seguir els patrons dels existents (GoalHeatmap com a
   referència de layout + animacions)
3. **Estils** → classes de Tailwind, mai CSS cru fora de les animacions d'`index.css`
4. **Noms de jugadors** → sempre el nom complet exacte del roster
5. **Idioma** → català, excepte claus d'API i literals de codi
6. **Operacions de Git** → sempre `git -c credential.helper=`

---

## Convencions de codi

- Noms de jugadors sempre en format complet: `"Arnau Sentis"` (mai "Arnau" sol)
- `shirtName` és el nom al dorsal: SENTIS, MIRÓ, GABARRI, MEDINA, IBÁÑEZ...
- Rutes de fotos relatives a `public/`: `"players/arnau.png"` (no `/players/...`)
- **GitHub Pages és case-sensitive** (Linux): els noms de fitxer han de coincidir exactament
- Quan es fa `git mv` per reanomenar, fer en dos passos: `git mv fitxer tmp && git mv tmp fitxer_final`
- `git -c credential.helper=` sempre per evitar interferències del Windows Credential Manager
