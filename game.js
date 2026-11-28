// ============================================================
//  EL APRENDIZ - Ping-Pong NEON | Torneo Mundial - Phaser 3
//  Escenas: Boot -> Menú -> Historia -> Juego (+ Pausa)
//  Controles: ↑/↓ o W/S mover | P o ESC pausar | ENTER/ESPACIO continuar
// ============================================================

// ---------- Paleta neón ----------
const NEON = {
    bg: 0x07071a, panel: 0x0d0d2b,
    cyan: 0x00f0ff, magenta: 0xff2bd6, lime: 0x39ff14, yellow: 0xfff200,
    orange: 0xff6a00, purple: 0xb026ff, ice: 0x7fdcff, red: 0xff2a2a
};
const BG_CSS = '#07071a';
const BALL_COLOR = NEON.yellow;
const toCss = (c) => '#' + c.toString(16).padStart(6, '0');

// ---------- Constantes ----------
const BALL_MAX_SPEED = 780;
const SMASH_MAX_SPEED = 950;

// ---------- Niveles: cada rival nació con poderes; tú solo mejoras tu velocidad ----------
const LEVELS = [
    { name: 'TITO TORPE', round: 'Octavos de final', color: NEON.lime,
      cpuSpeed: 210, ballStart: 330, playerSpeed: 380, winScore: 5,
      big: 1.3, smashEvery: 0, smashMult: 1, freeze: false, twin: false,
      powers: ['Raqueta algo grande'],
      story: 'Es el rival más amable del torneo, pero nació con una raqueta enorme.' },
    { name: 'LOLA RAYO', round: 'Cuartos de final', color: NEON.orange,
      cpuSpeed: 245, ballStart: 345, playerSpeed: 420, winScore: 5,
      big: 1.4, smashEvery: 5, smashMult: 1.5, freeze: false, twin: false,
      powers: ['Raqueta grande', 'Remate fuerte cada 5 golpes'],
      story: 'Sus remates caen como rayos. Aprende a leer su ritmo.' },
    { name: 'HUGO HIELO', round: 'Semifinal', color: NEON.ice,
      cpuSpeed: 275, ballStart: 360, playerSpeed: 460, winScore: 6,
      big: 1.5, smashEvery: 4, smashMult: 1.55, freeze: true, twin: false,
      powers: ['Raqueta grande', 'Remate congelante: te ralentiza'],
      story: 'Su remate te deja casi inmóvil un instante. No te quedes quieto.' },
    { name: 'GEMELAS ECO', round: 'Pre-final', color: NEON.purple,
      cpuSpeed: 300, ballStart: 375, playerSpeed: 500, winScore: 6,
      big: 1.3, smashEvery: 5, smashMult: 1.55, freeze: false, twin: true,
      powers: ['Dos raquetas (gemelas)', 'Remate fuerte cada 5 golpes'],
      story: 'Son dos y juegan como una. Busca el hueco entre las dos raquetas.' },
    { name: 'CAMPEÓN NOVA', round: 'GRAN FINAL', color: NEON.red,
      cpuSpeed: 330, ballStart: 390, playerSpeed: 540, winScore: 7,
      big: 1.7, smashEvery: 3, smashMult: 1.6, freeze: true, twin: false,
      powers: ['Raqueta gigante', 'Remate cada 3 golpes', 'Remate congelante'],
      story: 'El campeón mundial. Tiene todo el talento que a ti te falta.' }
];

// ---------- Historia ----------
const INTRO = {
    title: 'EL APRENDIZ',
    subtitle: 'Torneo Mundial Neón',
    color: NEON.cyan,
    lines: [
        'Naciste sin talento para el ping-pong.',
        'Los demás nacieron con poderes: raquetas gigantes, remates imparables...',
        'Tú no puedes invocar nada. Solo tienes lo que ellos no: ESFUERZO.',
        'Cada victoria te entrena y te hace más veloz. Nada más.',
        'Objetivo: ganar los 5 niveles y convertirte en campeón mundial.'
    ],
    button: 'EMPEZAR EL TORNEO',
    nextScene: 'StoryScene',
    nextData: null            // se completa al iniciar (introData(1))
};

const ENDING = {
    title: '¡CAMPEÓN MUNDIAL!',
    subtitle: 'El esfuerzo venció al talento',
    color: NEON.yellow,
    lines: [
        'Sin poderes. Sin talento natural.',
        'Solo entrenamiento, constancia y mucha práctica.',
        'Demostraste que quien se esfuerza puede vencer incluso a los campeones.',
        'Gracias por jugar.'
    ],
    button: 'MENÚ PRINCIPAL',
    nextScene: 'MenuScene',
    nextData: {}
};

function introData(n) {
    const L = LEVELS[n - 1];
    const prev = n > 1 ? LEVELS[n - 2].playerSpeed : null;
    const lines = [
        L.story,
        'PODERES DEL RIVAL:',
        ...L.powers.map(p => '• ' + p),
        prev
            ? 'TU ÚNICA MEJORA: velocidad ' + prev + ' → ' + L.playerSpeed
            : 'TU VELOCIDAD: ' + L.playerSpeed + ' (sin poderes)',
        'Gana ' + L.winScore + ' puntos para avanzar.'
    ];
    return {
        title: 'NIVEL ' + n + ' / ' + LEVELS.length,
        subtitle: L.round + ' · ' + L.name,
        color: L.color, lines,
        button: '¡A JUGAR!',
        nextScene: 'GameScene',
        nextData: { level: n }
    };
}

// ---------- Progreso guardado ----------
function getSaved() {
    try { return parseInt(localStorage.getItem('ppn_level'), 10) || 1; } catch (e) { return 1; }
}
function setSaved(n) {
    try { localStorage.setItem('ppn_level', String(n)); } catch (e) { /* sin almacenamiento */ }
}

// ---------- Utilidades de estilo neón ----------
function addGlow(obj, color, strength = 4) {
    if (obj.preFX) obj.preFX.addGlow(color, strength, 0, false, 0.1, 16);
    return obj;
}

function neonText(scene, x, y, str, size, color, extra = {}) {
    return scene.add.text(x, y, str, Object.assign({
        fontFamily: 'monospace', fontSize: size + 'px', fontStyle: 'bold', color: toCss(color),
        shadow: { offsetX: 0, offsetY: 0, color: toCss(color), blur: 12, stroke: true, fill: true }
    }, extra));
}

function neonRect(scene, x, y, w, h, color) {
    scene.add.rectangle(x, y, w, h).setStrokeStyle(14, color, 0.12);
    scene.add.rectangle(x, y, w, h).setStrokeStyle(6, color, 0.25);
    return scene.add.rectangle(x, y, w, h).setStrokeStyle(2, color, 1);
}

function makeButton(scene, x, y, label, onClick, w = 300, h = 54, color = NEON.cyan) {
    const bg = scene.add.rectangle(x, y, w, h, NEON.panel)
        .setStrokeStyle(3, color).setInteractive({ useHandCursor: true });
    const txt = neonText(scene, x, y, label, 22, color).setOrigin(0.5);
    bg.on('pointerover', () => bg.setFillStyle(color, 0.3));
    bg.on('pointerout', () => bg.setFillStyle(NEON.panel, 1));
    bg.on('pointerdown', onClick);
    return { bg, txt };
}

// ============================================================
//  BOOT
// ============================================================
class BootScene extends Phaser.Scene {
    constructor() { super('BootScene'); }
    preload() {
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xffffff, 1);
        g.fillRoundedRect(0, 0, 16, 100, 7);
        g.generateTexture('paddle', 16, 100);
        g.clear();
        g.fillStyle(0xffffff, 1);
        g.fillCircle(10, 10, 10);
        g.generateTexture('ball', 20, 20);
        g.destroy();
    }
    create() { this.scene.start('MenuScene'); }
}

// ============================================================
//  MENÚ PRINCIPAL
// ============================================================
class MenuScene extends Phaser.Scene {
    constructor() { super('MenuScene'); }

    create() {
        this.cameras.main.setBackgroundColor(BG_CSS);
        neonRect(this, 400, 300, 780, 580, NEON.cyan);

        const deco = this.add.image(130, 110, 'ball').setScale(1.4).setTint(BALL_COLOR);
        addGlow(deco, BALL_COLOR, 6);
        this.tweens.add({ targets: deco, x: 670, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: deco, y: 80, duration: 350, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });

        neonText(this, 400, 150, 'EL APRENDIZ', 68, NEON.cyan).setOrigin(0.5);
        neonText(this, 400, 208, 'Torneo Mundial Neón', 24, NEON.magenta).setOrigin(0.5);

        makeButton(this, 400, 285, 'NUEVO JUEGO', () => this.newGame(), 320, 54, NEON.lime);

        const saved = getSaved();
        if (saved > 1) {
            makeButton(this, 400, 352, 'CONTINUAR · NIVEL ' + saved, () => {
                this.scene.start('StoryScene', introData(saved));
            }, 320, 54, NEON.yellow);
        }

        const t = { fontStyle: 'normal', align: 'center' };
        neonText(this, 400, 440, 'Sin talento. Sin poderes. Solo esfuerzo.', 22, NEON.magenta, t).setOrigin(0.5);
        neonText(this, 400, 478, '5 rivales con poderes naturales te esperan.', 18, NEON.cyan, t).setOrigin(0.5);
        neonText(this, 400, 506, 'Cada victoria mejora una sola cosa: tu velocidad.', 18, NEON.cyan, t).setOrigin(0.5);
        neonText(this, 400, 568, '↑ / ↓ o W / S para mover  |  P o ESC para pausar', 14, NEON.cyan, t).setOrigin(0.5);

        this.input.keyboard.once('keydown-ENTER', () => this.newGame());
    }

    newGame() {
        setSaved(1);
        this.scene.start('StoryScene', Object.assign({}, INTRO, { nextData: introData(1) }));
    }
}

// ============================================================
//  HISTORIA / INTRO DE NIVEL / FINAL (escena genérica)
// ============================================================
class StoryScene extends Phaser.Scene {
    constructor() { super('StoryScene'); }
    init(data) { this.d = data; }

    create() {
        const d = this.d;
        this.cameras.main.setBackgroundColor(BG_CSS);
        neonRect(this, 400, 300, 780, 580, d.color);

        neonText(this, 400, 80, d.title, 44, d.color, { align: 'center' }).setOrigin(0.5);
        neonText(this, 400, 130, d.subtitle, 24, NEON.cyan, { align: 'center', fontStyle: 'normal' }).setOrigin(0.5);

        let y = 190;
        d.lines.forEach((line, i) => {
            const isHead = line.endsWith(':');
            const t = this.add.text(400, y, line, {
                fontFamily: 'monospace', fontSize: '20px', color: isHead ? toCss(d.color) : '#e6e8ff',
                fontStyle: isHead ? 'bold' : 'normal', align: 'center', wordWrap: { width: 640 }
            }).setOrigin(0.5, 0).setAlpha(0);
            this.tweens.add({ targets: t, alpha: 1, duration: 400, delay: 250 + i * 350 });
            y += t.height + 14;
        });

        const go = () => this.scene.start(d.nextScene, d.nextData);
        makeButton(this, 400, 535, d.button, go, 340, 54, d.color);
        this.input.keyboard.once('keydown-ENTER', go);
        this.input.keyboard.once('keydown-SPACE', go);
    }
}

// ============================================================
//  JUEGO
// ============================================================
class GameScene extends Phaser.Scene {
    constructor() { super('GameScene'); }

    init(data) {
        this.level = (data && data.level) || 1;
        this.cfg = LEVELS[this.level - 1];
    }

    create() {
        const cfg = this.cfg;
        setSaved(Math.max(getSaved(), this.level));
        this.cameras.main.setBackgroundColor(BG_CSS);

        this.scorePlayer = 0;
        this.scoreCpu = 0;
        this.cpuHits = 0;
        this.slowUntil = 0;
        this.onEnter = null;
        this.state = 'serving';        // 'serving' | 'playing' | 'over'

        // Cancha (el borde toma el color del rival)
        neonRect(this, 400, 300, 780, 580, cfg.color);
        for (let y = 20; y < 600; y += 40) this.add.rectangle(400, y, 4, 20, NEON.magenta, 0.55);

        // Tú (sin poderes)
        this.player = this.physics.add.image(40, 300, 'paddle').setTint(NEON.cyan);
        // Rival principal con su raqueta de nacimiento
        this.cpu = this.physics.add.image(760, 300, 'paddle').setTint(cfg.color);
        this.cpu.setScale(1, cfg.big);
        this.paddles = [this.player, this.cpu];

        // Gemela (solo algunos rivales)
        this.twin = null;
        if (cfg.twin) {
            this.twin = this.physics.add.image(690, 300, 'paddle').setTint(cfg.color).setScale(1, 0.6);
            this.paddles.push(this.twin);
        }
        this.paddles.forEach(p => {
            p.setImmovable(true);
            p.setCollideWorldBounds(true);
            addGlow(p, p === this.player ? NEON.cyan : cfg.color, 5);
        });

        // Pelota
        this.ball = this.physics.add.image(400, 300, 'ball').setTint(BALL_COLOR);
        this.ball.setBounce(1);
        this.ball.setCollideWorldBounds(true);
        addGlow(this.ball, BALL_COLOR, 6);
        this.physics.world.setBoundsCollision(false, false, true, true);
        this.paddles.forEach(p => this.physics.add.collider(this.ball, p, this.hitPaddle, null, this));

        // Controles
        this.cursors = this.input.keyboard.createCursorKeys();
        const K = Phaser.Input.Keyboard.KeyCodes;
        this.keyW = this.input.keyboard.addKey(K.W);
        this.keyS = this.input.keyboard.addKey(K.S);
        this.keyP = this.input.keyboard.addKey(K.P);
        this.keyEsc = this.input.keyboard.addKey(K.ESC);
        this.keySpace = this.input.keyboard.addKey(K.SPACE);

        // HUD
        this.scoreText = neonText(this, 400, 32, '0  -  0', 46, NEON.cyan).setOrigin(0.5);
        neonText(this, 400, 70, 'NIVEL ' + this.level + ' · ' + cfg.name, 16, cfg.color,
            { fontStyle: 'normal' }).setOrigin(0.5);
        const small = { fontStyle: 'normal', shadow: { offsetX: 0, offsetY: 0, color: '#000000', blur: 0, stroke: false, fill: false } };
        this.speedText = neonText(this, 25, 565, 'VELOCIDAD ' + cfg.playerSpeed, 15, NEON.cyan, small).setOrigin(0, 1);
        neonText(this, 775, 565, cfg.powers.join('\n'), 15, cfg.color,
            Object.assign({ align: 'right' }, small)).setOrigin(1, 1);

        // Botón de pausa
        const pauseBg = this.add.rectangle(755, 32, 44, 44, NEON.panel)
            .setStrokeStyle(2, NEON.cyan).setInteractive({ useHandCursor: true }).setDepth(20);
        this.add.rectangle(747, 32, 6, 20, NEON.cyan).setDepth(21);
        this.add.rectangle(763, 32, 6, 20, NEON.cyan).setDepth(21);
        pauseBg.on('pointerdown', () => this.pauseGame());

        this.serveBall(Math.random() < 0.5 ? 1 : -1);
    }

    update() {
        if (Phaser.Input.Keyboard.JustDown(this.keyP) || Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
            if (this.state !== 'over') this.pauseGame();
        }
        if (this.state === 'over' && Phaser.Input.Keyboard.JustDown(this.keySpace) && this.onEnter) {
            this.onEnter();
            return;
        }

        // Jugador (si te congelan, te mueves más lento)
        const slowed = this.time.now < this.slowUntil;
        const speed = this.cfg.playerSpeed * (slowed ? 0.45 : 1);
        this.player.setTint(slowed ? NEON.ice : NEON.cyan);
        this.player.setVelocityY(0);
        if (this.cursors.up.isDown || this.keyW.isDown) this.player.setVelocityY(-speed);
        else if (this.cursors.down.isDown || this.keyS.isDown) this.player.setVelocityY(speed);

        // Rival
        if (this.state !== 'over') {
            const coming = this.ball.body.velocity.x > 0;
            this.follow(this.cpu, coming ? this.ball.y : 300);
            if (this.twin) {
                const off = this.ball.y < 300 ? 140 : -140;   // cubre el otro lado de la cancha
                this.follow(this.twin, coming ? this.ball.y + off : 300);
            }
        }

        if (this.state === 'playing') {
            if (this.ball.x < 0) this.scorePoint('cpu');
            else if (this.ball.x > 800) this.scorePoint('player');
        }
    }

    follow(paddle, target) {
        const diff = target - paddle.y;
        paddle.setVelocityY(Math.abs(diff) > 15 ? (diff > 0 ? this.cfg.cpuSpeed : -this.cfg.cpuSpeed) : 0);
    }

    serveBall(dir) {
        this.state = 'serving';
        this.ball.setVelocity(0, 0);
        this.ball.setPosition(400, 300);
        this.time.delayedCall(700, () => {
            if (this.state !== 'serving') return;
            const angle = Phaser.Math.FloatBetween(-0.4, 0.4);
            this.ball.setVelocity(
                dir * this.cfg.ballStart * Math.cos(angle),
                this.cfg.ballStart * Math.sin(angle)
            );
            this.state = 'playing';
        });
    }

    // ---------- Golpe: aquí aparecen los poderes del rival ----------
    hitPaddle(ball, paddle) {
        const isPlayer = paddle === this.player;
        const offset = (ball.y - paddle.y) / (paddle.displayHeight / 2);
        const angle = Phaser.Math.Clamp(offset, -1, 1) * (Math.PI / 4);
        let speed = Math.min(ball.body.velocity.length() * 1.05, BALL_MAX_SPEED);
        ball.setTint(BALL_COLOR);

        if (!isPlayer && this.cfg.smashEvery) {
            this.cpuHits++;
            if (this.cpuHits % this.cfg.smashEvery === 0) {
                speed = Math.min(speed * this.cfg.smashMult, SMASH_MAX_SPEED);
                ball.setTint(NEON.red);
                this.cameras.main.shake(120, 0.008);
                this.popup(paddle.x - 90, paddle.y, '¡REMATE!', this.cfg.color);
                if (this.cfg.freeze) {
                    this.slowUntil = this.time.now + 1600;
                    this.popup(this.player.x + 90, this.player.y, '¡CONGELADO!', NEON.ice);
                }
            }
        }

        const dir = isPlayer ? 1 : -1;
        ball.setVelocity(dir * speed * Math.cos(angle), speed * Math.sin(angle));
    }

    popup(x, y, msg, color) {
        const t = neonText(this, x, y, msg, 22, color).setOrigin(0.5).setDepth(15);
        this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 1000, onComplete: () => t.destroy() });
    }

    // ---------- Puntos y fin de partida ----------
    scorePoint(who) {
        if (who === 'player') this.scorePlayer++;
        else this.scoreCpu++;
        this.scoreText.setText(this.scorePlayer + '  -  ' + this.scoreCpu);
        this.cameras.main.shake(150, 0.01);
        this.ball.setTint(BALL_COLOR);

        if (this.scorePlayer >= this.cfg.winScore || this.scoreCpu >= this.cfg.winScore) {
            this.endMatch(this.scorePlayer > this.scoreCpu);
        } else {
            this.serveBall(who === 'player' ? -1 : 1);
        }
    }

    endMatch(win) {
        this.state = 'over';
        this.ball.setVelocity(0, 0);
        this.ball.setPosition(400, 300);
        const last = this.level === LEVELS.length;
        const items = [this.add.rectangle(400, 300, 800, 600, 0x000000, 0.75)];
        let title, sub, label, action, color;

        if (win) {
            title = last ? '¡GANASTE EL TORNEO!' : '¡NIVEL SUPERADO!';
            sub = last ? 'Eres el campeón mundial' : 'Entrenaste duro: tu velocidad aumenta';
            label = last ? 'VER FINAL' : 'SIGUIENTE RIVAL';
            color = NEON.lime;
            if (last) {
                setSaved(1);
                action = () => this.scene.start('StoryScene', ENDING);
            } else {
                setSaved(this.level + 1);
                action = () => this.scene.start('StoryScene', introData(this.level + 1));
            }
        } else {
            title = 'DERROTA';
            sub = 'No pasa nada: un aprendiz se levanta y entrena';
            label = 'REINTENTAR';
            color = NEON.red;
            action = () => this.scene.restart({ level: this.level });
        }
        this.onEnter = action;

        items.push(neonText(this, 400, 170, title, 52, color).setOrigin(0.5));
        items.push(neonText(this, 400, 232, this.scorePlayer + '  -  ' + this.scoreCpu, 36, NEON.cyan).setOrigin(0.5));
        items.push(neonText(this, 400, 280, sub, 18, NEON.cyan, { fontStyle: 'normal' }).setOrigin(0.5));
        const b1 = makeButton(this, 400, 350, label, action, 320, 54, color);
        const b2 = makeButton(this, 400, 420, 'MENÚ PRINCIPAL', () => this.scene.start('MenuScene'), 320, 54, NEON.magenta);
        items.push(b1.bg, b1.txt, b2.bg, b2.txt);
        items.forEach(o => o.setDepth(31));
    }

    pauseGame() {
        this.scene.launch('PauseScene', { level: this.level });
        this.scene.pause();
    }
}

// ============================================================
//  PAUSA
// ============================================================
class PauseScene extends Phaser.Scene {
    constructor() { super('PauseScene'); }
    init(data) { this.level = data.level; }

    create() {
        this.add.rectangle(400, 300, 800, 600, 0x000000, 0.72);
        neonText(this, 400, 150, 'PAUSA', 72, NEON.cyan).setOrigin(0.5);

        makeButton(this, 400, 260, 'CONTINUAR', () => this.resumeGame(), 300, 54, NEON.lime);
        makeButton(this, 400, 330, 'REINICIAR NIVEL', () => {
            this.scene.stop('GameScene');
            this.scene.start('GameScene', { level: this.level });
            this.scene.stop();
        }, 300, 54, NEON.orange);
        makeButton(this, 400, 400, 'MENÚ PRINCIPAL', () => {
            this.scene.stop('GameScene');
            this.scene.start('MenuScene');
            this.scene.stop();
        }, 300, 54, NEON.magenta);

        neonText(this, 400, 470, 'P o ESC para continuar', 18, NEON.cyan, { fontStyle: 'normal' }).setOrigin(0.5);

        const K = Phaser.Input.Keyboard.KeyCodes;
        this.keyP = this.input.keyboard.addKey(K.P);
        this.keyEsc = this.input.keyboard.addKey(K.ESC);
    }

    update() {
        if (Phaser.Input.Keyboard.JustDown(this.keyP) || Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
            this.resumeGame();
        }
    }

    resumeGame() {
        this.scene.resume('GameScene');
        this.scene.stop();
    }
}

// ============================================================
//  CONFIGURACIÓN
// ============================================================
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: BG_CSS,
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [BootScene, MenuScene, StoryScene, GameScene, PauseScene]
};
const game = new Phaser.Game(config);
