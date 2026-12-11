// ============================================================
//  EL APRENDIZ — PING-PONG NEÓN · TORNEO MUNDIAL
//  js/data.js  ·  Constantes, paleta, arenas, capítulos, stats y guardado
//  Script clásico: declara globales (sin import/export)
// ============================================================

// ------------------------------------------------------------
//  1. LAYOUT Y CONSTANTES GLOBALES
// ------------------------------------------------------------
const W = 900;                       // ancho del canvas
const H = 640;                       // alto del canvas

const COURT = { x: 70, y: 100, w: 760, h: 440 };
COURT.right = COURT.x + COURT.w;     // 830
COURT.bottom = COURT.y + COURT.h;    // 540

const NET_X = 450;                   // red (x central)
const NET_Y = 320;                   // centro vertical de la cancha
const PLAYER_X = 108;                // raqueta del jugador
const CPU_X = 792;                   // raqueta del rival
const CONTACT_X = PLAYER_X + 10;     // 118 · línea de devolución con ESPACIO

const PADDLE_W = 16;                 // ancho de raqueta
const PADDLE_H = 104;                // alto base de raqueta
const BALL_R = 10;                   // radio de la pelota

const COURT_PAD = 12;                // margen interior para rebotes arriba/abajo
const FONT = "'Lucida Console', 'Courier New', monospace";
const BG_CSS = '#07071a';

const SAVE_KEY = 'aprendiz_neon_v2';

// ------------------------------------------------------------
//  2. PALETA NEÓN
// ------------------------------------------------------------
const NEON = {
    bg: 0x07071a,
    panel: 0x0d0d2b,
    cyan: 0x00f0ff,
    magenta: 0xff2bd6,
    lime: 0x39ff14,
    yellow: 0xfff200,
    orange: 0xff6a00,
    purple: 0xb026ff,
    ice: 0x7fdcff,
    red: 0xff2a2a,
    gold: 0xffc400,
    ember: 0xff4d00,
    white: 0xffffff,
    slate: 0x9fb6c8
};

// ------------------------------------------------------------
//  3. ARENAS — 3 escenarios, cada uno con su graderío y su hazard
// ------------------------------------------------------------
const ARENAS = {
    // ---------------------------- PRADERA ----------------------------
    grass: {
        id: 'grass',
        name: 'PRADERA DE NEÓN',
        subtitle: 'Donde el viento juega en contra de todos',
        hazard: 'VIENTO',
        hazardDesc: 'VIENTO CAMBIANTE Y RÁFAGAS',
        icon: 'wind',
        palette: {
            skyTop: 0x04140e,
            skyBot: 0x0e3a24,
            standDark: 0x0c2a1c,
            standLight: 0x226b46,
            seatA: 0x1f6b40,
            seatB: 0x2b8c54,
            edge: NEON.lime,
            floorA: 0x1b6339,
            floorB: 0x237a46,
            line: 0x9dffbc,
            crowd: [NEON.lime, NEON.cyan, NEON.yellow, 0x2b8c54, 0x7dffb0, 0xffffff]
        }
    },

    // ---------------------------- HIELO ------------------------------
    ice: {
        id: 'ice',
        name: 'PISTA CONGELADA',
        subtitle: 'Aquí el que frena, pierde',
        hazard: 'RESBALÓN',
        hazardDesc: 'PISTA RESBALADIZA',
        icon: 'snow',
        palette: {
            skyTop: 0x04121f,
            skyBot: 0x0d3350,
            standDark: 0x0c2340,
            standLight: 0x235a88,
            seatA: 0x1d527a,
            seatB: 0x2a6f9e,
            edge: NEON.ice,
            floorA: 0x1a5378,
            floorB: 0x20648e,
            line: 0xe6fbff,
            crowd: [NEON.cyan, NEON.white, NEON.ice, 0x2a6f9e, 0x7fdcff]
        }
    },

    // ---------------------------- FUEGO ------------------------------
    fire: {
        id: 'fire',
        name: 'COLISEO DE FUEGO',
        subtitle: 'El aire quema y las piernas pesan',
        hazard: 'LLUVIA DE FUEGO',
        hazardDesc: 'BOLAS DE FUEGO + FATIGA',
        icon: 'flame',
        palette: {
            skyTop: 0x1a0505,
            skyBot: 0x45120a,
            standDark: 0x24120c,
            standLight: 0x552b13,
            seatA: 0x4a1e0c,
            seatB: 0x6b2c10,
            edge: NEON.orange,
            floorA: 0x45291e,
            floorB: 0x543225,
            line: 0xffb060,
            crowd: [NEON.orange, NEON.red, NEON.yellow, 0x6b2c10, 0xffb060]
        }
    }
};

const ARENA_ORDER = ['grass', 'ice', 'fire'];

// ------------------------------------------------------------
//  4. CAPÍTULOS Y RIVALES (3 capítulos × 3 partidas)
// ------------------------------------------------------------
const CHAPTERS = [
    // ======================= CAPÍTULO 1 =======================
    {
        id: 1,
        name: 'TORNEO DE PRIMAVERA',
        arenaId: 'grass',
        color: NEON.lime,
        tagline: 'Donde todo aprendiz da su primer paso.',
        intro: [
            'Torneo de Primavera. El primer escalón de una escalera muy larga.',
            'Naciste sin talento para el ping-pong. Lo sabes desde que eras niño.',
            'Aquí todos nacieron con algo: raquetas enormes, remates imposibles...',
            'Tú no puedes invocar nada. Solo tienes entrenamiento y ganas.',
            'El viento de esta pradera no ayuda a nadie. Empecemos.'
        ],
        matches: [
            {
                name: 'TITO TORPE',
                color: NEON.lime,
                big: 1.35,
                cpuSpeed: 200,
                ballStart: 330,
                winScore: 5,
                smashEvery: 0,
                smashMult: 1,
                freeze: false,
                twin: false,
                burn: false,
                powers: ['Raqueta grande'],
                story: 'El rival más amable del torneo... pero nació con una raqueta enorme.'
            },
            {
                name: 'LOLA RAYO',
                color: NEON.yellow,
                big: 1.30,
                cpuSpeed: 235,
                ballStart: 350,
                winScore: 5,
                smashEvery: 4,
                smashMult: 1.45,
                freeze: false,
                twin: false,
                burn: false,
                powers: ['Raqueta grande', 'Remate cada 4 golpes'],
                story: 'Sus remates caen como rayos. Aprende a leer su ritmo.'
            },
            {
                name: 'GEMELAS ECO',
                color: NEON.purple,
                big: 1.25,
                cpuSpeed: 250,
                ballStart: 365,
                winScore: 6,
                smashEvery: 5,
                smashMult: 1.40,
                freeze: false,
                twin: true,
                burn: false,
                powers: ['Dos raquetas', 'Remate cada 5 golpes'],
                story: 'Son dos y juegan como una. Busca el hueco entre las dos raquetas.'
            }
        ]
    },

    // ======================= CAPÍTULO 2 =======================
    {
        id: 2,
        name: 'COPA GLACIAR',
        arenaId: 'ice',
        color: NEON.ice,
        tagline: 'El hielo no perdona a los que dudan.',
        intro: [
            'Copa Glaciar. Aquí el suelo no perdona ni un paso en falso.',
            'Brujas, gigantes y reinas del hielo te esperan en la pista.',
            'Cada frenada se paga: la raqueta patina y tú patinas con ella.',
            'Sigues sin poderes. Pero ya no eres el mismo aprendiz de primavera.'
        ],
        matches: [
            {
                name: 'BRUJA ESCARCHA',
                color: NEON.ice,
                big: 1.35,
                cpuSpeed: 250,
                ballStart: 360,
                winScore: 5,
                smashEvery: 5,
                smashMult: 1.45,
                freeze: true,
                twin: false,
                burn: false,
                powers: ['Raqueta grande', 'Remate congelante'],
                story: 'Su remate te deja casi inmóvil un instante. No te quedes quieto.'
            },
            {
                name: 'HUGO HIELO',
                color: NEON.purple,
                big: 1.45,
                cpuSpeed: 275,
                ballStart: 375,
                winScore: 6,
                smashEvery: 3,
                smashMult: 1.50,
                freeze: true,
                twin: false,
                burn: false,
                powers: ['Raqueta grande', 'Remate cada 3 golpes', 'Congelación'],
                story: 'Un muro de hielo con brazos. Golpea cada tres bolas como si fuera la última.'
            },
            {
                name: 'REINA GLACIAL',
                color: NEON.purple,
                big: 1.60,
                cpuSpeed: 290,
                ballStart: 385,
                winScore: 6,
                smashEvery: 4,
                smashMult: 1.55,
                freeze: true,
                twin: false,
                burn: false,
                powers: ['Raqueta gigante', 'Remate congelante cada 4'],
                story: 'Dicen que nunca ha perdido en su pista. Nadie ha aguantado su ritmo.'
            }
        ]
    },

    // ======================= CAPÍTULO 3 =======================
    {
        id: 3,
        name: 'TORNEO DEL VOLCÁN',
        arenaId: 'fire',
        color: NEON.orange,
        tagline: 'La última prueba: fuego, fatiga y el campeón.',
        intro: [
            'Torneo del Volcán. La última prueba del torneo mundial.',
            'Arena caliente, aire denso, piernas cansadas antes de empezar.',
            'La fatiga llega antes y se va mucho más despacio que en otras pistas.',
            'Si el talento fuera suficiente, el campeón ya habría ganado.',
            'Pero el campeón nunca entrenó como tú.'
        ],
        matches: [
            {
                name: 'IGNIS',
                color: NEON.orange,
                big: 1.40,
                cpuSpeed: 285,
                ballStart: 385,
                winScore: 6,
                smashEvery: 3,
                smashMult: 1.50,
                freeze: false,
                twin: false,
                burn: true,
                powers: ['Raqueta grande', 'Remate cada 3 golpes'],
                story: 'Un aprendiz de lava. Golpea rápido, pero se calienta demasiado.'
            },
            {
                name: 'VOLKÁN',
                color: NEON.red,
                big: 1.55,
                cpuSpeed: 300,
                ballStart: 400,
                winScore: 6,
                smashEvery: 3,
                smashMult: 1.55,
                freeze: false,
                twin: false,
                burn: true,
                powers: ['Raqueta gigante', 'Remates de lava'],
                story: 'Cada bola que devuelve quema. Si te toca, te quedas sin aire.'
            },
            {
                name: 'CAMPEÓN NOVA',
                color: NEON.yellow,
                big: 1.70,
                cpuSpeed: 320,
                ballStart: 415,
                winScore: 7,
                smashEvery: 3,
                smashMult: 1.60,
                freeze: false,
                twin: false,
                burn: true,
                powers: ['Raqueta gigante', 'Remate cada 3', 'Aura de lava'],
                story: 'El campeón mundial. Tiene todo el talento que a ti te falta.'
            }
        ]
    }
];

// ------------------------------------------------------------
//  5. TEXTOS DE HISTORIA
// ------------------------------------------------------------
const GAME_INTRO = {
    title: 'EL APRENDIZ',
    subtitle: 'PING-PONG NEÓN · TORNEO MUNDIAL',
    color: NEON.cyan,
    lines: [
        'Naciste sin talento para el ping-pong.',
        'Los demás nacieron con poderes: raquetas gigantes, remates imposibles, aliento congelante...',
        'Tú no puedes invocar nada. Solo tienes lo que ellos no entrenan: ESFUERZO.',
        'Cada victoria te entrena y te hace más veloz. Nada más. Nada menos.',
        'Tres torneos. Nueve rivales. Una sola forma de ganar: entrenar.'
    ],
    button: 'EMPEZAR EL TORNEO',
    nextScene: 'StoryScene',
    nextData: null // se rellena en MenuScene con chapterIntro(0)
};

const FINAL_STORY = {
    title: '¡CAMPEÓN MUNDIAL!',
    subtitle: 'El esfuerzo venció al talento',
    color: NEON.gold,
    lines: [
        'Sin poderes. Sin talento natural. Sin atajos.',
        'Solo entrenamiento, constancia y muchísimas pelotas perdidas.',
        'Los rivales nacieron con dones. Tú te los fabricaste, uno por uno.',
        'Demostraste que el esfuerzo también es un poder.',
        'Gracias por jugar, aprendiz.'
    ],
    button: 'MENÚ PRINCIPAL',
    nextScene: 'MenuScene',
    nextData: {}
};

/** Construye los datos de la StoryScene de introducción de un capítulo. */
function chapterIntro(idx) {
    const ch = CHAPTERS[idx];
    const ar = ARENAS[ch.arenaId];
    return {
        title: ch.name,
        subtitle: 'CAPÍTULO ' + (idx + 1) + ' · ' + ar.name,
        color: ch.color,
        lines: ch.intro,
        button: 'VER EL CUADRO',
        nextScene: 'BracketScene',
        nextData: { chapter: idx }
    };
}

/** Construye la StoryScene previa a una partida (intro del rival). */
function rivalIntro(ci, mi) {
    const ch = CHAPTERS[ci];
    const m = ch.matches[mi];
    const ar = ARENAS[ch.arenaId];
    return {
        title: 'PARTIDA ' + (mi + 1) + ' / ' + ch.matches.length,
        subtitle: m.name,
        color: m.color,
        lines: [
            m.story,
            'PODERES DEL RIVAL:',
            '• ' + m.powers.join('\n• '),
            'ESCENARIO: ' + ar.name + ' — ' + ar.hazardDesc,
            'Gana ' + m.winScore + ' puntos para avanzar.'
        ],
        button: '¡A JUGAR!',
        nextScene: 'GameScene',
        nextData: { chapter: ci, match: mi }
    };
}

// ------------------------------------------------------------
//  6. ESTADÍSTICAS DEL JUGADOR (derivados)
// ------------------------------------------------------------
const STAT_MAX = 12;

// Velocidad base de la raqueta. Se subió de 340 a 430 px/s: con 340 el
// primer rival (bola a 330 px/s) era injusto para un jugador sin entrenar.
const SPEED_BASE = 430;
const SPEED_PER_LEVEL = 22;

function maxSpeedOf(stats) {
    return SPEED_BASE + stats.velocidad * SPEED_PER_LEVEL;
}
function smashMultOf(stats) {
    return 1.00 + stats.fuerza * 0.07;
}
function parryWindowOf(stats) {
    return 34 + stats.parry * 4;
}

// ---- RESISTENCIA: tamaño de la barra de aguante y coste del esfuerzo ----
const STAMINA_BASE = 100;
const STAMINA_PER_LEVEL = 12;      // nivel 12 -> 244 de aguante

function staminaMaxOf(stats) {
    return STAMINA_BASE + stats.resistencia * STAMINA_PER_LEVEL;
}
/** Multiplicador de gasto: a más resistencia, menos te cuesta cada esfuerzo. */
function staminaDrainOf(stats) {
    return 1 - stats.resistencia * 0.025;   // nivel 12 -> gastas un 30 % menos
}

// ---- SPRINT: acelerón brutal a cambio de aguante ----
// Es un latigazo, no un modo de movimiento: casi el triple de velocidad
// durante menos de dos segundos. Si vacías la barra te quedas sin aire.
const SPRINT_MULT = 2.80;          // multiplicador de velocidad
const SPRINT_DRAIN = 14.0;         // el aguante se gasta 14x más rápido
const SPRINT_LOCK = 1600;          // ms sin poder esprintar al quedarte a cero

/** Texto corto con el efecto numérico de una estadística. */
function statEffectText(key, level) {
    const fake = { velocidad: 0, fuerza: 0, parry: 0, resistencia: 0 };
    fake[key] = level;
    if (key === 'velocidad') return 'Velocidad: ' + maxSpeedOf(fake) + ' px/s';
    if (key === 'fuerza') return 'Potencia: x' + smashMultOf(fake).toFixed(2);
    if (key === 'resistencia') return 'Aguante: ' + staminaMaxOf(fake) + ' pts';
    return 'Ventana de parry: ' + parryWindowOf(fake) + ' px';
}

const STAT_INFO = [
    { key: 'velocidad', name: 'VELOCIDAD', short: 'VEL', color: NEON.cyan, desc: 'Te mueves más rápido por la pista.' },
    { key: 'fuerza', name: 'FUERZA', short: 'FZA', color: NEON.orange, desc: 'Tus devoluciones salen más potentes.' },
    { key: 'parry', name: 'PARRY', short: 'PAR', color: NEON.gold, desc: 'Ventana de devolución perfecta más amplia.' },
    { key: 'resistencia', name: 'RESISTENCIA', short: 'RES', color: NEON.lime, desc: 'Más aguante: esprintas más tiempo y te recuperas antes.' }
];

// ------------------------------------------------------------
//  7. GUARDADO (localStorage con try/catch)
// ------------------------------------------------------------
function clampInt(v, lo, hi, dflt) {
    const n = parseInt(v, 10);
    if (!isFinite(n)) return dflt;
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
}

function defaultSave() {
    return {
        v: 2,
        chapter: 0,
        match: 0,
        pt: 0,
        stats: { velocidad: 0, fuerza: 0, parry: 0, resistencia: 0 },
        best: { wins: 0, perfects: 0 },
        completed: false
    };
}

function loadSave() {
    const def = defaultSave();
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return def;
        const o = JSON.parse(raw);
        if (!o || typeof o !== 'object') return def;
        const s = o.stats || {};
        def.chapter = clampInt(o.chapter, 0, CHAPTERS.length - 1, 0);
        def.match = clampInt(o.match, 0, CHAPTERS[def.chapter].matches.length - 1, 0);
        def.pt = clampInt(o.pt, 0, 99, 0);
        def.stats.velocidad = clampInt(s.velocidad, 0, STAT_MAX, 0);
        def.stats.fuerza = clampInt(s.fuerza, 0, STAT_MAX, 0);
        def.stats.parry = clampInt(s.parry, 0, STAT_MAX, 0);
        def.stats.resistencia = clampInt(s.resistencia, 0, STAT_MAX, 0);
        def.completed = !!o.completed;
        if (o.best && typeof o.best === 'object') {
            def.best.wins = clampInt(o.best.wins, 0, 9999, 0);
            def.best.perfects = clampInt(o.best.perfects, 0, 9999, 0);
        }
        return def;
    } catch (e) {
        return def;
    }
}

function saveGame(obj) {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(obj));
    } catch (e) {
        /* almacenamiento bloqueado: el juego sigue funcionando en memoria */
    }
}

function resetSave() {
    try {
        localStorage.removeItem(SAVE_KEY);
    } catch (e) {
        /* nada */
    }
    return defaultSave();
}

/** Estado global vivo del progreso (se muta y se persiste con persist()). */
const SAVE = loadSave();

/** Persiste el estado global actual. */
function persist() {
    saveGame(SAVE);
}

/** ¿Hay progreso real que continuar? */
function hasProgress() {
    return SAVE.chapter > 0 || SAVE.match > 0 || SAVE.pt > 0 ||
        totalTraining() > 0 || SAVE.completed;
}

/** Nivel total de entrenamiento (para el menú). */
function totalTraining() {
    let t = 0;
    for (let i = 0; i < STAT_INFO.length; i++) t += SAVE.stats[STAT_INFO[i].key] || 0;
    return t;
}
