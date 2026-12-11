// ============================================================
//  js/scenes.js  ·  BootScene, MenuScene, StoryScene,
//  BracketScene, UpgradeScene y PauseScene
// ============================================================

/** Reinicia el progreso en memoria y en disco. */
function resetProgress() {
    const d = defaultSave();
    SAVE.chapter = d.chapter;
    SAVE.match = d.match;
    SAVE.pt = d.pt;
    SAVE.stats.velocidad = 0;
    SAVE.stats.fuerza = 0;
    SAVE.stats.parry = 0;
    SAVE.best.wins = 0;
    SAVE.best.perfects = 0;
    SAVE.completed = false;
    persist();
}

/** Texto de ayuda "CÓMO JUGAR". */
function howToPlayData() {
    return {
        title: 'CÓMO JUGAR',
        subtitle: 'Sin poderes. Solo técnica.',
        color: NEON.cyan,
        lines: [
            'Muévete con ↑ / ↓ o W / S.',
            'La pelota NO rebota en tu raqueta: pulsa ESPACIO (o clic) cuando la bola llegue a la línea neón.',
            'Cuanto más ajustado el tiempo, mejor la devolución: PERFECTO > BIEN > FLOJO.',
            'Un PERFECTO devuelve la bola más fuerte y la envía al lado contrario del rival.',
            'SPRINT: mantén SHIFT para un latigazo (2,8x más rápido). Vacía la RESISTENCIA 14x más rápido y, al quedarte a cero, te deja SIN AIRE 1,6 s.',
            'Cada victoria sube +1 tu VELOCIDAD y te da puntos de entrenamiento (PT).',
            'Gasta los PT en FUERZA, PARRY o RESISTENCIA: pegar más fuerte, acertar más fácil o aguantar más.',
            'P / ESC para pausar.'
        ],
        button: 'VOLVER',
        nextScene: 'MenuScene',
        nextData: {}
    };
}

// ============================================================
//  BOOT — genera todas las texturas (cero assets externos)
// ============================================================
class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    preload() {
        const g = this.make.graphics({ x: 0, y: 0, add: false });

        // raqueta 16 x 104
        g.fillStyle(0xffffff, 1);
        g.fillRoundedRect(0, 0, 16, 104, 7);
        g.generateTexture('paddle', 16, 104);
        g.clear();

        // pelota 20 x 20
        g.fillStyle(0xffffff, 1);
        g.fillCircle(10, 10, 10);
        g.generateTexture('ball', 20, 20);
        g.clear();

        // chispa 8 x 8
        g.fillStyle(0xffffff, 1);
        g.fillCircle(4, 4, 4);
        g.generateTexture('spark', 8, 8);
        g.clear();

        // bola de fuego 28 x 28 (coloreada, sin tint)
        g.fillStyle(0xff4d00, 1);
        g.fillCircle(14, 14, 14);
        g.fillStyle(0xff9a00, 1);
        g.fillCircle(14, 14, 10);
        g.fillStyle(0xfff200, 1);
        g.fillCircle(14, 14, 5);
        g.generateTexture('fireball', 28, 28);
        g.clear();

        // fragmento 10 x 10
        g.fillStyle(0xffffff, 1);
        g.fillTriangle(5, 0, 10, 10, 0, 10);
        g.generateTexture('shard', 10, 10);

        g.destroy();
    }

    create() {
        // Captura de teclas a nivel de Phaser (sustituye al viejo listener
        // global con preventDefault, que impedía a Phaser ver ESPACIO y flechas).
        this.input.keyboard.addCapture([
            Phaser.Input.Keyboard.KeyCodes.SPACE,
            Phaser.Input.Keyboard.KeyCodes.UP,
            Phaser.Input.Keyboard.KeyCodes.DOWN,
            Phaser.Input.Keyboard.KeyCodes.ENTER
        ]);

        this.scene.start('MenuScene');
    }
}

// ============================================================
//  MENÚ PRINCIPAL
// ============================================================
class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
    }

    create() {
        this.cameras.main.setBackgroundColor(BG_CSS);

        // fondo: arena decorativa del capítulo actual
        const arenaId = ARENA_ORDER[Phaser.Math.Clamp(SAVE.chapter, 0, 2)];
        this.bgArena = new Arena(this, arenaId, { decorative: true });
        this.bgArena.build();

        // oscurecer para que el texto respire
        this.add.rectangle(W / 2, H / 2, W, H, 0x05050f, 0.70).setDepth(10);

        // pelota decorativa
        const deco = this.add.image(150, 96, 'ball').setTint(NEON.yellow).setDepth(12).setScale(1.3);
        addGlow(deco, NEON.yellow, 6);
        this.tweens.add({
            targets: deco, x: 750, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
        });
        this.tweens.add({
            targets: deco, y: 70, duration: 620, yoyo: true, repeat: -1, ease: 'Quad.easeOut'
        });

        // títulos
        neonText(this, W / 2, 136, 'EL APRENDIZ', 68, NEON.cyan).setOrigin(0.5).setDepth(20);
        neonText(this, W / 2, 190, 'PING-PONG NEÓN · TORNEO MUNDIAL', 19, NEON.magenta)
            .setOrigin(0.5).setDepth(20);

        // botones
        let y = 262;
        makeButton(this, W / 2, y, 'NUEVO JUEGO', () => {
            resetProgress();
            this.scene.start('StoryScene', Object.assign({}, GAME_INTRO, { nextData: chapterIntro(0) }));
        }, 340, 56, NEON.lime, { depth: 22 });

        y += 68;
        if (hasProgress()) {
            makeButton(this, W / 2, y, 'CONTINUAR · CAP. ' + (SAVE.chapter + 1), () => {
                this.scene.start('BracketScene', { chapter: SAVE.chapter });
            }, 340, 56, NEON.yellow, { depth: 22 });
            y += 68;
        }

        makeButton(this, W / 2, y, 'CÓMO JUGAR', () => {
            this.scene.start('StoryScene', howToPlayData());
        }, 340, 56, NEON.cyan, { depth: 22 });

        // panel de estadísticas (todo el texto dentro del marco 560×68)
        const py = 492;
        neonPanel(this, W / 2, py, 560, 68, NEON.cyan, {
            fill: NEON.panel, fillAlpha: 0.92, depth: 20
        });
        plainText(this, 186, py - 12, 'VEL ' + SAVE.stats.velocidad +
            '  FZA ' + SAVE.stats.fuerza +
            '  PAR ' + SAVE.stats.parry +
            '  RES ' + SAVE.stats.resistencia,
            16, NEON.cyan, { stroke: '#04040e', strokeThickness: 4 }
        ).setOrigin(0, 0.5).setDepth(21);
        plainText(this, 186, py + 14, 'entrenamiento total ' + totalTraining() + '/' + (STAT_MAX * STAT_INFO.length),
            11, NEON.white
        ).setOrigin(0, 0.5).setDepth(21).setAlpha(0.92);
        plainText(this, 714, py - 12, 'PT DISPONIBLES: ' + SAVE.pt, 16,
            SAVE.pt > 0 ? NEON.gold : NEON.white, { stroke: '#04040e', strokeThickness: 4 }
        ).setOrigin(1, 0.5).setDepth(21);
        plainText(this, 714, py + 14, SAVE.completed ? 'torneo completado' : 'progreso guardado',
            11, NEON.white
        ).setOrigin(1, 0.5).setDepth(21).setAlpha(0.92);

        // lema y pie
        neonText(this, W / 2, 556, 'Sin talento. Sin poderes. Solo esfuerzo.', 17, NEON.magenta)
            .setOrigin(0.5).setDepth(21);
        plainText(this, W / 2, 600, 'ESPACIO devolver · ↑↓/WS mover · SHIFT sprint · P/ESC pausa', 12, NEON.white)
            .setOrigin(0.5).setDepth(21).setAlpha(0.9);

        // ENTER: continuar si hay progreso, empezar de cero si no lo hay
        this.input.keyboard.once('keydown-ENTER', () => {
            if (hasProgress()) {
                this.scene.start('BracketScene', { chapter: SAVE.chapter });
                return;
            }
            resetProgress();
            this.scene.start('StoryScene', Object.assign({}, GAME_INTRO, { nextData: chapterIntro(0) }));
        });
    }
}

// ============================================================
//  HISTORIA / INTRO DE CAPÍTULO / FINAL (escena genérica)
// ============================================================
class StoryScene extends Phaser.Scene {
    constructor() {
        super('StoryScene');
    }

    init(data) {
        this.d = data || GAME_INTRO;
    }

    create() {
        const d = this.d;
        this.cameras.main.setBackgroundColor(BG_CSS);
        this.cameras.main.fadeIn(200, 0, 0, 0);

        // fondo con marco neón
        this.add.rectangle(W / 2, H / 2, W, H, 0x05050f, 1);
        neonFrame(this, W / 2, H / 2, 800, 596, d.color).setDepth(1);

        neonText(this, W / 2, 78, d.title, 42, d.color).setOrigin(0.5).setDepth(3);
        if (d.subtitle) {
            neonText(this, W / 2, 126, d.subtitle, 20, NEON.cyan, { fontStyle: 'normal' })
                .setOrigin(0.5).setDepth(3).setAlpha(0.95);
        }
        neonDivider(this, W / 2, 158, 520, d.color);

        let y = 186;
        const lines = d.lines || [];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const isHead = (line.indexOf(':') === line.length - 1);
            const t = this.add.text(W / 2, y, line, {
                fontFamily: FONT,
                fontSize: '18px',
                fontStyle: isHead ? 'bold' : 'normal',
                color: isHead ? toCss(d.color) : '#e6e8ff',
                align: 'center',
                wordWrap: { width: 660 }
            }).setOrigin(0.5, 0).setAlpha(0).setDepth(3);
            this.tweens.add({ targets: t, alpha: 1, duration: 340, delay: 160 + i * 260 });
            y += t.height + 10;
            if (y > 520) break;
        }

        let done = false;
        const go = () => {
            if (done) return;
            done = true;
            this.cameras.main.fadeOut(180, 0, 0, 0);
            this.time.delayedCall(180, () => {
                this.scene.start(d.nextScene || 'MenuScene', d.nextData || {});
            });
        };

        const btn = makeButton(this, W / 2, 566, d.button || 'CONTINUAR', go, 340, 54, d.color, { depth: 4 });
        btn.setDepth(4);
        plainText(this, W / 2, 606, 'ENTER / ESPACIO / CLIC', 11, NEON.cyan)
            .setOrigin(0.5).setDepth(3).setAlpha(0.6);

        this.input.keyboard.once('keydown-ENTER', go);
        this.input.keyboard.once('keydown-SPACE', go);
        this.input.once('pointerdown', go);
    }
}

// ============================================================
//  BRACKET — cuadro del torneo del capítulo
// ============================================================
class BracketScene extends Phaser.Scene {
    constructor() {
        super('BracketScene');
    }

    init(data) {
        data = data || {};
        const ci = (typeof data.chapter === 'number') ? data.chapter : SAVE.chapter;
        this.chapterIdx = Phaser.Math.Clamp(ci, 0, CHAPTERS.length - 1);
        this.chapter = CHAPTERS[this.chapterIdx];
        this.arenaData = ARENAS[this.chapter.arenaId];
    }

    create() {
        this.cameras.main.setBackgroundColor(BG_CSS);

        // Fundido de entrada con un rectángulo + tween (siempre termina).
        // (El fadeIn de cámara podía quedarse a medias y dejar un velo negro.)
        const fade = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 1)
            .setDepth(200).setScrollFactor(0);
        this.tweens.add({
            targets: fade, alpha: 0, duration: 240, ease: 'Quad.easeOut',
            onComplete: function () { fade.destroy(); }
        });

        this.bgArena = new Arena(this, this.chapter.arenaId, { decorative: true });
        this.bgArena.build();
        this.add.rectangle(W / 2, H / 2, W, H, 0x05050f, 0.80).setDepth(10);

        const ch = this.chapter;
        const ar = this.arenaData;

        // ---------- cabecera ----------
        plainText(this, 60, 34, 'CAPÍTULO ' + (this.chapterIdx + 1), 13, ch.color)
            .setDepth(20).setAlpha(0.9);
        neonText(this, 60, 52, ch.name, 32, ch.color).setDepth(20);
        plainText(this, 60, 94, ar.name + '  ·  ' + ar.hazardDesc, 13, NEON.cyan)
            .setDepth(20).setAlpha(0.85);
        drawHazardIcon(this, 40, 60, ar.icon, ch.color, 1.0).setDepth(20);
        neonDivider(this, W / 2, 118, 800, ch.color).setDepth(19);

        // ---------- tarjetas de rival ----------
        const cardX = 306;
        const cardW = 452;
        const ys = [166, 268, 370];
        this.cardObjects = [];

        for (let i = 0; i < ch.matches.length; i++) {
            const m = ch.matches[i];
            const y = ys[i];
            const defeated = (i < SAVE.match) || (SAVE.chapter > this.chapterIdx);
            const current = (i === SAVE.match) && (SAVE.chapter === this.chapterIdx);

            const alpha = defeated ? 0.45 : 1;
            const col = defeated ? NEON.slate : m.color;

            const card = neonPanel(this, cardX, y, cardW, 84, col, {
                fill: NEON.panel, fillAlpha: current ? 0.95 : 0.80, depth: 21
            });
            card.setAlpha(alpha);

            // número / check
            plainText(this, cardX - cardW / 2 + 22, y - 30,
                defeated ? '✓' : String(i + 1), 22, defeated ? NEON.lime : col)
                .setDepth(22).setAlpha(alpha);

            neonText(this, cardX - cardW / 2 + 52, y - 32, m.name, 20, col)
                .setDepth(22).setAlpha(alpha);
            plainText(this, cardX - cardW / 2 + 52, y - 4, m.powers.join(' · '), 11, NEON.white)
                .setDepth(22).setAlpha(alpha * 0.9);
            plainText(this, cardX - cardW / 2 + 52, y + 16,
                'A ' + m.winScore + ' puntos  ·  raqueta x' + m.big.toFixed(2) +
                '  ·  velocidad ' + m.cpuSpeed, 10, NEON.cyan)
                .setDepth(22).setAlpha(alpha * 0.9);

            // etiqueta de estado (dentro de la tarjeta, con pastilla oscura)
            let tagTxt = '';
            let tagCol = NEON.slate;
            if (current) { tagTxt = 'SIGUIENTE'; tagCol = NEON.gold; }
            else if (defeated) { tagTxt = '✓ DERROTADO'; tagCol = NEON.lime; }
            else { tagTxt = 'BLOQUEADO'; tagCol = NEON.slate; }

            // La pastilla se queda DENTRO de la tarjeta (borde inferior en
            // y + 42): su base acaba en y + 35, 7 px por encima del borde.
            const tagW = tagTxt.length * 7.6 + 18;
            const tagX = cardX + cardW / 2 - 16 - tagW / 2;
            const tagY = y + 26;
            this.add.rectangle(tagX, tagY, tagW, 18, 0x04040e, 0.92)
                .setStrokeStyle(1, tagCol, current ? 0.95 : 0.55)
                .setDepth(22).setAlpha(defeated && !current ? 0.75 : 1);
            const tag = neonText(this, tagX, tagY, tagTxt, 11, tagCol)
                .setOrigin(0.5).setDepth(23)
                .setAlpha(current ? 1 : (defeated ? 0.9 : 0.75));
            if (current) {
                this.tweens.add({
                    targets: tag, alpha: 0.35, duration: 620, yoyo: true, repeat: -1
                });
                // borde pulsante
                const pulse = this.add.rectangle(cardX, y, cardW, 84)
                    .setStrokeStyle(3, NEON.gold, 1).setDepth(22);
                this.tweens.add({
                    targets: pulse, alpha: 0.15, duration: 720, yoyo: true, repeat: -1
                });
            }

            this.cardObjects.push(card);
        }

        // conector vertical del bracket
        const g = this.add.graphics().setDepth(19);
        g.lineStyle(2, ch.color, 0.35);
        g.lineBetween(64, ys[0], 64, ys[ys.length - 1]);
        for (let i = 0; i < ys.length; i++) {
            g.lineBetween(64, ys[i], cardX - cardW / 2, ys[i]);
            g.fillStyle(ch.color, 0.8);
            g.fillCircle(64, ys[i], 3);
        }

        // ---------- panel lateral de estadísticas ----------
        const px = 716;
        neonPanel(this, px, 256, 292, 320, NEON.cyan, {
            fill: 0x04040e, fillAlpha: 0.94, depth: 21
        });
        plainText(this, px, 126, 'TU ENTRENAMIENTO', 13, NEON.cyan)
            .setOrigin(0.5).setDepth(22).setAlpha(0.95);
        neonDivider(this, px, 146, 220, NEON.cyan).setDepth(22);

        for (let i = 0; i < STAT_INFO.length; i++) {
            const info = STAT_INFO[i];
            const sy = 176 + i * 54;
            const lvl = SAVE.stats[info.key];
            plainText(this, px - 122, sy - 12, info.name, 13, info.color).setDepth(22);
            plainText(this, px + 122, sy - 12, lvl + '/' + STAT_MAX, 13, info.color)
                .setOrigin(1, 0).setDepth(22);
            // barra de 12 segmentos (dentro del panel: 594 → 832)
            for (let s = 0; s < STAT_MAX; s++) {
                const segW = 18;
                const sx = px - 122 + s * (segW + 2);
                const on = s < lvl;
                this.add.rectangle(sx + segW / 2, sy + 12, segW, 8, on ? info.color : 0x24244e, 1)
                    .setStrokeStyle(1, on ? info.color : 0x3a3a70, on ? 0.9 : 0.75)
                    .setDepth(22);
            }
        }

        plainText(this, px, 344, 'PT DISPONIBLES: ' + SAVE.pt, 15,
            SAVE.pt > 0 ? NEON.gold : NEON.white).setOrigin(0.5).setDepth(22).setAlpha(0.95);

        const trainBtn = makeButton(this, px, 384, 'ENTRENAR', () => {
            this.scene.start('UpgradeScene', {
                title: 'ENTRENAMIENTO',
                subtitle: 'El talento no se entrena. El esfuerzo sí.',
                lines: [],
                next: 'BracketScene',
                nextData: { chapter: this.chapterIdx }
            });
        }, 210, 46, NEON.gold, { depth: 23, fontSize: 17 });
        trainBtn.setEnabled(SAVE.pt > 0);

        // ---------- botón principal ----------
        makeButton(this, cardX, 470, 'JUGAR PARTIDA', () => {
            this.scene.start('StoryScene', rivalIntro(this.chapterIdx, SAVE.match));
        }, 340, 56, ch.color, { depth: 23 });

        plainText(this, cardX, 512, 'El talento no se entrena. El esfuerzo sí.', 12, NEON.magenta)
            .setOrigin(0.5).setDepth(22).setAlpha(0.85);

        // volver al menú (pastilla oscura para que se lea sobre el fondo)
        // x = 826 → el texto acaba en 853 y la pastilla en 878 (holgura real).
        this.add.rectangle(826, 44, 104, 28, 0x04040e, 0.88)
            .setStrokeStyle(1, NEON.magenta, 0.6).setDepth(22);
        const back = plainText(this, 826, 44, 'MENÚ ✕', 13, NEON.magenta)
            .setOrigin(0.5).setDepth(23).setAlpha(0.95)
            .setInteractive({ useHandCursor: true });
        back.on('pointerover', () => back.setAlpha(1));
        back.on('pointerout', () => back.setAlpha(0.95));
        back.on('pointerdown', () => this.scene.start('MenuScene'));

        this.input.keyboard.once('keydown-ENTER', () => {
            this.scene.start('StoryScene', rivalIntro(this.chapterIdx, SAVE.match));
        });
    }
}

// ============================================================
//  ENTRENAMIENTO — gastar Puntos de Entrenamiento
// ============================================================
class UpgradeScene extends Phaser.Scene {
    constructor() {
        super('UpgradeScene');
    }

    init(data) {
        data = data || {};
        this.title = data.title || 'ENTRENAMIENTO';
        this.subtitle = data.subtitle || 'El talento no se entrena. El esfuerzo sí.';
        this.lines = data.lines || [];
        this.next = data.next || 'BracketScene';
        this.nextData = data.nextData || { chapter: SAVE.chapter };
        this.warned = false;
    }

    create() {
        this.cameras.main.setBackgroundColor(BG_CSS);
        this.cameras.main.fadeIn(200, 0, 0, 0);
        this.add.rectangle(W / 2, H / 2, W, H, 0x05050f, 1);
        neonFrame(this, W / 2, H / 2, 830, 606, NEON.gold).setDepth(1);

        neonText(this, W / 2, 62, this.title, 38, NEON.gold).setOrigin(0.5).setDepth(3);
        neonText(this, W / 2, 104, this.subtitle, 15, NEON.cyan, { fontStyle: 'normal' })
            .setOrigin(0.5).setDepth(3).setAlpha(0.9);

        // resumen de la victoria
        if (this.lines.length > 0) {
            plainText(this, W / 2, 130, this.lines.join('   ·   '), 12, NEON.lime)
                .setOrigin(0.5).setDepth(3).setAlpha(0.95);
        }

        neonDivider(this, W / 2, 152, 700, NEON.gold).setDepth(2);

        // ---------- filas de estadísticas ----------
        this.rows = [];
        const rowYs = [182, 262, 342, 422];
        for (let i = 0; i < STAT_INFO.length; i++) {
            const info = STAT_INFO[i];
            const y = rowYs[i];

            neonPanel(this, W / 2, y, 720, 68, info.color, {
                fill: NEON.panel, fillAlpha: 0.85, depth: 4
            });

            plainText(this, 118, y - 24, info.name, 18, info.color).setDepth(6);
            plainText(this, 118, y - 2, info.desc, 10, NEON.slate).setDepth(6).setAlpha(0.9);

            // 12 segmentos
            const segs = [];
            for (let s = 0; s < STAT_MAX; s++) {
                const segW = 22;
                const sx = 118 + s * (segW + 3);
                const r = this.add.rectangle(sx + segW / 2, y + 19, segW, 11, 0x1a1a3a, 0.8)
                    .setDepth(6);
                segs.push(r);
            }

            const effectText = plainText(this, 722, y - 11, statEffectText(info.key, SAVE.stats[info.key]),
                11, NEON.cyan).setOrigin(1, 0.5).setDepth(6);
            const valueText = plainText(this, 722, y + 11, SAVE.stats[info.key] + ' / ' + STAT_MAX,
                12, info.color).setOrigin(1, 0.5).setDepth(6);

            const btn = makeButton(this, 768, y, '+', () => this.spend(info.key), 58, 48, info.color,
                { depth: 7, fontSize: 28 });

            this.rows.push({
                key: info.key, info: info, segs: segs,
                effectText: effectText, valueText: valueText, btn: btn
            });
        }

        // ---------- contador de PT ----------
        this.ptText = neonText(this, W / 2, 476, '', 20, NEON.gold).setOrigin(0.5).setDepth(5);
        this.warnText = plainText(this, W / 2, 498, '', 12, NEON.red).setOrigin(0.5).setDepth(5);

        // ---------- botones ----------
        this.contBtn = makeButton(this, W / 2, 540, 'CONTINUAR', () => this.tryContinue(),
            340, 56, NEON.lime, { depth: 7 });

        const back = plainText(this, W / 2, 592, 'VOLVER AL CUADRO', 12, NEON.cyan)
            .setOrigin(0.5).setDepth(5).setAlpha(0.8).setInteractive({ useHandCursor: true });
        back.on('pointerover', () => back.setAlpha(1));
        back.on('pointerout', () => back.setAlpha(0.8));
        back.on('pointerdown', () => this.scene.start(this.next, this.nextData));

        this.refresh();
    }

    /** Gasta 1 PT en la estadística indicada. */
    spend(key) {
        if (SAVE.pt <= 0) {
            this.warnText.setText('No te quedan Puntos de Entrenamiento.');
            return;
        }
        if (SAVE.stats[key] >= STAT_MAX) {
            this.warnText.setText('Esa estadística ya está al máximo (12).');
            return;
        }
        SAVE.stats[key] += 1;
        SAVE.pt -= 1;
        persist();
        this.warned = false;
        this.refresh();

        let col = NEON.gold;
        for (let i = 0; i < this.rows.length; i++) {
            if (this.rows[i].key === key) col = this.rows[i].info.color;
        }
        popupText(this, 768, 344, '+1', col, 20, { rise: 30, duration: 600 });
    }

    /** Refresca barras, textos y estado de los botones. */
    refresh() {
        for (let i = 0; i < this.rows.length; i++) {
            const row = this.rows[i];
            const lvl = SAVE.stats[row.key];
            for (let s = 0; s < row.segs.length; s++) {
                const on = s < lvl;
                row.segs[s].setFillStyle(on ? row.info.color : 0x1a1a3a, on ? 1 : 0.8);
            }
            row.effectText.setText(statEffectText(row.key, lvl));
            row.valueText.setText(lvl + ' / ' + STAT_MAX);
            const can = (SAVE.pt > 0) && (lvl < STAT_MAX);
            row.btn.setEnabled(can);
        }

        this.ptText.setText('PT DISPONIBLES: ' + SAVE.pt);
        this.ptText.setColor(toCss(SAVE.pt > 0 ? NEON.gold : NEON.slate));
        this.contBtn.setText(SAVE.pt > 0 ? 'CONTINUAR SIN ENTRENAR' : 'CONTINUAR');
        this.contBtn.setAccent(SAVE.pt > 0 ? NEON.orange : NEON.lime);
        if (SAVE.pt === 0) this.warnText.setText('');
    }

    tryContinue() {
        if (SAVE.pt > 0 && !this.warned) {
            this.warned = true;
            this.warnText.setText('Te quedan ' + SAVE.pt + ' puntos sin usar. Pulsa otra vez para continuar.');
            return;
        }
        this.scene.start(this.next, this.nextData);
    }
}

// ============================================================
//  PAUSA (overlay sobre GameScene)
// ============================================================
class PauseScene extends Phaser.Scene {
    constructor() {
        super('PauseScene');
    }

    init(data) {
        data = data || {};
        this.chapterIdx = (typeof data.chapter === 'number') ? data.chapter : SAVE.chapter;
        this.matchIdx = (typeof data.match === 'number') ? data.match : SAVE.match;
    }

    create() {
        this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.74).setDepth(1);
        neonFrame(this, W / 2, H / 2, 460, 420, NEON.cyan).setDepth(2);

        neonText(this, W / 2, 190, 'PAUSA', 56, NEON.cyan).setOrigin(0.5).setDepth(3);
        plainText(this, W / 2, 236, 'El aprendiz respira.', 13, NEON.slate)
            .setOrigin(0.5).setDepth(3).setAlpha(0.9);

        makeButton(this, W / 2, 296, 'CONTINUAR', () => this.resumeGame(), 300, 54, NEON.lime, { depth: 4 });
        makeButton(this, W / 2, 362, 'REINICIAR PARTIDA', () => {
            this.scene.stop('GameScene');
            this.scene.start('GameScene', { chapter: this.chapterIdx, match: this.matchIdx });
            this.scene.stop();
        }, 300, 54, NEON.orange, { depth: 4 });
        makeButton(this, W / 2, 428, 'MENÚ PRINCIPAL', () => {
            this.scene.stop('GameScene');
            this.scene.start('MenuScene');
            this.scene.stop();
        }, 300, 54, NEON.magenta, { depth: 4 });

        plainText(this, W / 2, 490, 'P o ESC para continuar', 12, NEON.cyan)
            .setOrigin(0.5).setDepth(3).setAlpha(0.65);

        const K = Phaser.Input.Keyboard.KeyCodes;
        this.keyP = this.input.keyboard.addKey(K.P);
        this.keyEsc = this.input.keyboard.addKey(K.ESC);
    }

    update() {
        if (Phaser.Input.Keyboard.JustDown(this.keyP) ||
            Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
            this.resumeGame();
        }
    }

    resumeGame() {
        this.scene.resume('GameScene');
        this.scene.stop();
    }
}
