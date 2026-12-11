// ============================================================
//  js/GameScene.js  ·  La partida
//  Mecánica central: la pelota NO rebota en tu raqueta.
//  Debes pulsar ESPACIO cuando la bola llega a la línea de contacto.
// ============================================================

class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    init(data) {
        data = data || {};
        const ci = (typeof data.chapter === 'number') ? data.chapter : SAVE.chapter;
        this.chapterIdx = Phaser.Math.Clamp(ci, 0, CHAPTERS.length - 1);
        this.chapter = CHAPTERS[this.chapterIdx];

        const mi = (typeof data.match === 'number') ? data.match : SAVE.match;
        this.matchIdx = Phaser.Math.Clamp(mi, 0, this.chapter.matches.length - 1);

        this.cfg = this.chapter.matches[this.matchIdx];
        this.arenaId = this.chapter.arenaId;
        this.arenaData = ARENAS[this.arenaId];
    }

    // ========================================================
    //  CREACIÓN
    // ========================================================
    create() {
        this.cameras.main.setBackgroundColor(BG_CSS);
        // Sin fadeIn de cámara: la escena entra directa desde el fundido negro
        // de la historia, y así el primer fotograma ya es legible.
        this.cameras.main.resetFX();

        // ---- estadísticas persistentes ----
        this.stats = SAVE.stats;
        this.maxSpeed = maxSpeedOf(this.stats);
        this.smashMult = smashMultOf(this.stats);
        this.parryWindow = parryWindowOf(this.stats);

        // ---- estado de la partida ----
        this.state = 'ready';          // ready | serving | playing | point | over
        this.scoreP = 0;
        this.scoreC = 0;
        this.cpuHits = 0;
        this.combo = 0;
        this.perfectCount = 0;
        this.staminaMax = staminaMaxOf(this.stats);
        this.stamina = this.staminaMax;
        this.staminaDrainK = staminaDrainOf(this.stats);
        this.sprinting = false;
        this.exhaustedUntil = 0;
        this.pv = 0;                   // velocidad vertical de la raqueta
        this.moving = false;
        this.slowUntil = 0;
        this.stunUntil = 0;
        this.whiffUntil = 0;
        this.serveDir = -1;
        this.trail = [];
        this.trailColor = NEON.yellow;
        this.fireballs = [];
        this.tutorialCount = 0;
        this.tutorialText = null;
        this.tutorialBg = null;
        // tiempo de reacción del rival (ms): los rápidos reaccionan antes
        this.cpuReact = Math.max(260, 430 - (this.cfg.cpuSpeed - 200) * 0.45);
        this.cpuReactAt = 0;
        this.glare = false;
        this.glareUntil = 0;
        this.glareTimer = Phaser.Math.Between(8000, 11000);

        // viento
        this.wind = { x: 0, y: 0 };
        this.windTarget = { x: 0, y: 0 };
        this.windTimer = 0;
        this.gustUntil = 0;
        this.nextGust = 9000;
        this.gustWarned = false;

        this.arenaCtx = { wind: this.wind, glare: false };

        // ---- escenario ----
        this.arena = new Arena(this, this.arenaId, {});
        this.arena.build();

        // ---- raquetas ----
        this.playerH = PADDLE_H;
        this.player = this.add.image(PLAYER_X, NET_Y, 'paddle')
            .setTint(NEON.cyan)
            .setDisplaySize(PADDLE_W, this.playerH)
            .setDepth(30);
        addGlow(this.player, NEON.cyan, 5);
        // Identidad del jugador: núcleo blanco + contorno blanco. Así su
        // raqueta se distingue SIEMPRE de la del rival, aunque el rival sea
        // cian (HUGO HIELO) o del mismo color que la tuya.
        this.playerCore = this.add.rectangle(PLAYER_X, NET_Y, 5, this.playerH - 10, 0xffffff, 1)
            .setDepth(32);
        addGlow(this.playerCore, NEON.white, 5);
        this.playerRim = this.add.rectangle(PLAYER_X, NET_Y, PADDLE_W - 1, this.playerH - 1)
            .setStrokeStyle(2, NEON.white, 0.9)
            .setDepth(32);

        this.cpuH = Math.round(PADDLE_H * this.cfg.big);
        this.cpu = this.add.image(CPU_X, NET_Y, 'paddle')
            .setTint(this.cfg.color)
            .setDisplaySize(PADDLE_W, this.cpuH)
            .setDepth(30);
        addGlow(this.cpu, this.cfg.color, 5);
        // Franja oscura en el centro de la raqueta rival: refuerza la
        // diferencia con la del jugador (que lleva núcleo blanco).
        this.cpuCore = this.add.rectangle(CPU_X, NET_Y, 5, this.cpuH - 16,
            lerpColor(this.cfg.color, 0x000000, 0.62), 0.9).setDepth(31);

        this.twin = null;
        this.twinH = 0;
        if (this.cfg.twin) {
            this.twinH = Math.round(PADDLE_H * 0.62);
            this.twin = this.add.image(CPU_X - 96, NET_Y, 'paddle')
                .setTint(this.cfg.color)
                .setDisplaySize(PADDLE_W, this.twinH)
                .setDepth(29);
            addGlow(this.twin, this.cfg.color, 4);
        }

        // ---- pelota ----
        this.ball = this.physics.add.image(NET_X, NET_Y, 'ball')
            .setTint(NEON.yellow)
            .setDepth(35);
        this.ball.setBounce(1, 1);
        this.ball.setCollideWorldBounds(true);
        this.ball.body.setCircle(BALL_R);
        addGlow(this.ball, NEON.yellow, 6);
        this.ball.setVisible(false);

        this.physics.world.setBounds(0, COURT.y + COURT_PAD, W, COURT.h - COURT_PAD * 2);
        this.physics.world.setBoundsCollision(false, false, true, true);

        // ---- gráficos auxiliares de la mecánica ESPACIO ----
        this.trailG = this.add.graphics().setDepth(33);
        this.timingG = this.add.graphics().setDepth(46);
        this.timingLabel = plainText(this, PLAYER_X - 75, 502, 'TIMING', 9, NEON.cyan)
            .setDepth(47).setAlpha(0.45);
        this.contactLine = this.add.rectangle(
            CONTACT_X, COURT.y + COURT.h / 2, 2, COURT.h - 46, NEON.cyan, 0.12
        ).setDepth(32);
        this.ring = this.add.circle(CONTACT_X, NET_Y, 30)
            .setStrokeStyle(3, NEON.cyan, 0.9)
            .setDepth(45)
            .setVisible(false);

        this.buildHud();
        this.buildInput();

        // ---- hazards ----
        if (this.arenaId === 'fire') {
            this.scheduleFireball();
        }

        // ---- tutorial primera partida ----
        if (this.chapterIdx === 0 && this.matchIdx === 0) {
            this.tutorialBg = this.add.rectangle(CONTACT_X + 132, 196, 316, 62, 0x04040e, 0.86)
                .setStrokeStyle(2, NEON.gold, 0.55)
                .setDepth(49);
            this.tutorialText = neonText(
                this, CONTACT_X + 132, 196,
                'PULSA ESPACIO\nCUANDO LA BOLA LLEGUE A LA LÍNEA',
                14, NEON.gold, { align: 'center' }
            ).setOrigin(0.5).setDepth(50).setAlpha(0.95);
            this.tweens.add({
                targets: this.tutorialText,
                alpha: 0.45,
                duration: 720,
                yoyo: true,
                repeat: -1
            });
        }

        // ---- primer saque (hacia el jugador, para practicar) ----
        this.time.delayedCall(700, () => {
            if (this.state === 'ready') this.serveBall(-1);
        });

        // ---- limpieza al salir de la escena ----
        this.events.once('shutdown', () => {
            this.fireballs.length = 0;
            this.trail.length = 0;
            this.arena = null;
        });
    }

    // ========================================================
    //  HUD
    // ========================================================
    buildHud() {
        const cfg = this.cfg;
        const chColor = this.chapter.color;
        const D = 60;

        // --- marcador superior -------------------------------------------
        // Panel ancho y opaco para que el marcador nunca se pierda sobre el
        // graderío; el número va en blanco macizo con contorno oscuro grueso.
        neonPanel(this, NET_X, 40, 452, 72, chColor, {
            fill: 0x04040e, fillAlpha: 0.92, depth: D
        });
        this.rivalText = neonText(this, NET_X, 21, cfg.name, 13, cfg.color)
            .setOrigin(0.5).setDepth(D + 1);
        this.scoreText = neonText(this, NET_X, 46, '0 - 0', 38, NEON.white, {
            stroke: '#04040e', strokeThickness: 7,
            shadow: { offsetX: 0, offsetY: 0, color: toCss(NEON.cyan), blur: 16, stroke: true, fill: true }
        }).setOrigin(0.5).setDepth(D + 1);
        this.subText = plainText(
            this, NET_X, 68,
            'CAP. ' + (this.chapterIdx + 1) + ' · PARTIDA ' + (this.matchIdx + 1) +
            '/' + this.chapter.matches.length + ' · ' + this.arenaData.name,
            10, NEON.cyan, { align: 'center' }
        ).setOrigin(0.5).setDepth(D + 1).setAlpha(0.85);

        // --- botón de pausa ----------------------------------------------
        const pauseBg = this.add.rectangle(858, 40, 38, 38, NEON.panel, 0.9)
            .setStrokeStyle(2, NEON.cyan, 0.8)
            .setInteractive({ useHandCursor: true })
            .setDepth(D);
        this.add.rectangle(853, 40, 5, 16, NEON.cyan, 1).setDepth(D + 1);
        this.add.rectangle(863, 40, 5, 16, NEON.cyan, 1).setDepth(D + 1);
        pauseBg.on('pointerdown', () => this.pauseGame());
        pauseBg.on('pointerover', () => pauseBg.setFillStyle(NEON.cyan, 0.25));
        pauseBg.on('pointerout', () => pauseBg.setFillStyle(NEON.panel, 0.9));

        // --- píldora del hazard (banda superior, bajo el marcador) --------
        // Vive entera dentro de la banda superior (y 76..96): no pisa la línea
        // de la cancha y se lee de un vistazo (texto brillante + borde neón).
        const pillY = 86;
        const pillW = 430;
        this.add.rectangle(NET_X, pillY, pillW, 20, 0x04040e, 0.95)
            .setStrokeStyle(2, chColor, 0.85)
            .setDepth(D - 1);
        this.add.rectangle(NET_X, pillY, pillW, 20)
            .setStrokeStyle(7, chColor, 0.16)
            .setDepth(D - 2);

        this.hazardIcon = drawHazardIcon(this, NET_X - pillW / 2 + 22, pillY,
            this.arenaData.icon, chColor, 0.55).setDepth(D + 1);
        this.hazardIcon.setVisible(this.arenaId !== 'grass');

        this.windArrow = this.add.graphics().setDepth(D + 1);
        this.windArrow.fillStyle(NEON.lime, 0.95);
        this.windArrow.beginPath();
        this.windArrow.moveTo(0, -6);
        this.windArrow.lineTo(15, 0);
        this.windArrow.lineTo(0, 6);
        this.windArrow.closePath();
        this.windArrow.fillPath();
        this.windArrow.setPosition(NET_X - pillW / 2 + 22, pillY);
        this.windArrow.setVisible(this.arenaId === 'grass');

        // texto centrado en el hueco que deja el icono, con glow y contorno
        this.hazardText = neonText(this, NET_X + 12, pillY, '', 12, NEON.cyan, {
            stroke: '#04040e', strokeThickness: 3
        }).setOrigin(0.5, 0.5).setDepth(D + 1);

        // --- HUD inferior izquierdo --------------------------------------
        // Bloque completo dentro del canvas: la línea más baja acaba en 610 y
        // quedan 6 px de aire entre la etiqueta y la barra de resistencia.
        this.add.rectangle(152, 582, 300, 84, 0x04040e, 0.94)
            .setStrokeStyle(1, NEON.cyan, 0.32).setDepth(D - 2);
        this.staminaLabel = plainText(this, 16, 548, 'RESISTENCIA', 10, NEON.cyan)
            .setDepth(D).setAlpha(0.95);
        // pista de sprint, a la derecha de la etiqueta
        this.sprintHint = plainText(this, 292, 548, 'SHIFT SPRINT', 10, NEON.ice)
            .setOrigin(1, 0).setDepth(D).setAlpha(0.55);
        this.staminaBar = neonBar(this, 16, 567, 264, 9, NEON.lime).setDepth(D);
        this.staminaBar.setValue(1);
        this.statText = plainText(
            this, 16, 581,
            'VEL ' + this.stats.velocidad + '  FZA ' + this.stats.fuerza +
            '  PAR ' + this.stats.parry + '  RES ' + this.stats.resistencia,
            11, NEON.cyan
        ).setDepth(D).setAlpha(0.95);
        this.speedText = plainText(
            this, 16, 597,
            'raqueta ' + Math.round(this.maxSpeed) + ' px/s · x' + this.smashMult.toFixed(2),
            10, NEON.white
        ).setDepth(D).setAlpha(0.95);

        // --- HUD inferior derecho: poderes del rival ----------------------
        this.add.rectangle(752, 582, 268, 84, 0x04040e, 0.94)
            .setStrokeStyle(1, cfg.color, 0.32).setDepth(D - 2);
        plainText(this, 884, 548, 'PODERES DEL RIVAL', 10, cfg.color)
            .setOrigin(1, 0).setDepth(D).setAlpha(0.95);
        this.powerText = plainText(
            this, 884, 566,
            cfg.powers.map(function (p) { return '· ' + p; }).join('\n'),
            10, cfg.color, { align: 'right' }
        ).setOrigin(1, 0).setDepth(D).setAlpha(0.95);

        // viñeta roja tenue cuando la resistencia está por los suelos
        this.vignette = this.add.rectangle(NET_X, NET_Y, W - 4, H - 4, 0xff0000, 0)
            .setStrokeStyle(26, NEON.red, 1)
            .setDepth(58)
            .setAlpha(0);
    }

    buildInput() {
        this.cursors = this.input.keyboard.createCursorKeys();
        const K = Phaser.Input.Keyboard.KeyCodes;
        this.keyW = this.input.keyboard.addKey(K.W);
        this.keyS = this.input.keyboard.addKey(K.S);
        this.keyP = this.input.keyboard.addKey(K.P);
        this.keyEsc = this.input.keyboard.addKey(K.ESC);
        this.keySpace = this.input.keyboard.addKey(K.SPACE);
        this.keyShift = this.input.keyboard.addKey(K.SHIFT);

        // clic / tap en la mitad izquierda = devolver
        this.input.on('pointerdown', (p) => {
            if (this.state === 'playing' && p.x < NET_X) this.tryReturn();
        });
    }

    // ========================================================
    //  BUCLE
    // ========================================================
    update(time, delta) {
        const dt = Math.min(delta / 1000, 0.05);

        if (this.state === 'over') {
            this.arena.update(dt, this.arenaCtx);
            return;
        }

        if (Phaser.Input.Keyboard.JustDown(this.keyP) ||
            Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
            this.pauseGame();
            return;
        }

        // ESPACIO = devolver la bola (mecánica central)
        if (Phaser.Input.Keyboard.JustDown(this.keySpace)) this.tryReturn();

        this.updateHazards(dt);
        this.updatePlayer(dt);
        this.updateCpu(dt);

        if (this.state === 'playing') {
            this.applyWind(dt);
            this.updateBall();
        }

        this.updateFireballs(dt);
        this.updateTrail();
        this.updateTiming();
        this.updateHudDynamic();

        this.arenaCtx.glare = this.glare;
        this.arena.update(dt, this.arenaCtx);
    }

    // --------------------------------------------------------
    //  JUGADOR: aceleración + fricción (desliza en hielo)
    // --------------------------------------------------------
    updatePlayer(dt) {
        const k = this.cursors;
        let dir = 0;
        if (k.up.isDown || this.keyW.isDown) dir -= 1;
        if (k.down.isDown || this.keyS.isDown) dir += 1;

        const now = this.time.now;
        const slowed = now < this.slowUntil;
        const stunned = now < this.stunUntil;
        const lowStamina = this.stamina < this.staminaMax * 0.2;

        if (stunned) dir = 0;

        // ---- SPRINT: acelerón momentáneo que se paga con aguante ----
        // Solo si te mueves, no estás aturdido, no te has quedado sin aire
        // y queda suficiente barra.
        const exhausted = now < this.exhaustedUntil;
        this.sprinting = !!(this.keyShift && this.keyShift.isDown) &&
            dir !== 0 && !stunned && !slowed && !exhausted &&
            this.stamina > 0;

        let target = this.maxSpeed;
        if (this.sprinting) target *= SPRINT_MULT;
        if (exhausted) target *= 0.55;
        if (lowStamina) target *= 0.6;
        if (slowed) target *= 0.5;
        if (stunned) target = 0;

        // fricción: pasto/fuego pegajosos, hielo resbaladizo
        let damp = 13;
        if (this.arenaId === 'ice') damp = this.glare ? 0.7 : 2.6;

        const accel = target * damp;
        this.pv += dir * accel * dt;
        this.pv -= this.pv * damp * dt;
        this.pv = Phaser.Math.Clamp(this.pv, -target * 1.35, target * 1.35);

        this.player.y += this.pv * dt;

        const half = this.playerH / 2;
        const minY = COURT.y + COURT_PAD + half;
        const maxY = COURT.bottom - COURT_PAD - half;
        if (this.player.y < minY) { this.player.y = minY; this.pv = 0; }
        if (this.player.y > maxY) { this.player.y = maxY; this.pv = 0; }

        // tinte de estado
        if (stunned) this.player.setTint(NEON.red);
        else if (slowed) this.player.setTint(NEON.ice);
        else this.player.setTint(NEON.cyan);
        // el núcleo y el contorno blancos siguen a la raqueta y nunca cambian
        // de color: son la seña de identidad del jugador.
        this.playerCore.y = this.player.y;
        this.playerCore.setVisible(this.player.visible);
        this.playerRim.y = this.player.y;
        this.playerRim.setVisible(this.player.visible);

        // estela de sprint: se ve el esfuerzo
        if (this.sprinting && Math.random() < 0.55) {
            const st = this.add.image(this.player.x + 4, this.player.y + Phaser.Math.Between(-30, 30), 'spark')
                .setTint(NEON.ice).setAlpha(0.55).setScale(0.55).setDepth(27);
            this.tweens.add({
                targets: st, alpha: 0, scaleX: 2.2, scaleY: 0.2, x: st.x - 26,
                duration: 260, onComplete: function () { st.destroy(); }
            });
        }

        // estela de la raqueta en hielo resbaladizo
        if (this.arenaId === 'ice' && Math.abs(this.pv) > 120 && Math.random() < 0.35) {
            const s = this.add.image(this.player.x + 6, this.player.y, 'spark')
                .setTint(NEON.ice).setAlpha(0.5).setScale(0.5).setDepth(28);
            this.tweens.add({
                targets: s, alpha: 0, scale: 0.05, duration: 320,
                onComplete: function () { s.destroy(); }
            });
        }

        // resistencia: moverse cansa, esprintar cansa mucho más, pararse recupera
        const fire = this.arenaId === 'fire';
        const drain = 4.5 * (fire ? 1.8 : 1) * this.staminaDrainK;
        const regen = 9 * (fire ? 0.6 : 1);
        this.moving = (dir !== 0);
        if (this.sprinting) {
            this.stamina -= drain * SPRINT_DRAIN * dt;
            // te has vaciado esprintando: sin aire y sin sprint un momento
            if (this.stamina <= 0) {
                this.stamina = 0;
                this.exhaustedUntil = now + SPRINT_LOCK;
                this.sprinting = false;
                this.combo = 0;
                popupText(this, this.player.x + 70, this.player.y - 40, '¡SIN AIRE!', NEON.red, 20, { rise: 46 });
                screenFlash(this, NEON.red, 0.10, 160);
            }
        } else if (this.moving) {
            this.stamina -= drain * dt;
        } else {
            this.stamina += regen * dt;
        }
        this.stamina = Phaser.Math.Clamp(this.stamina, 0, this.staminaMax);
    }

    // --------------------------------------------------------
    //  RIVAL: sigue la pelota con su velocidad máxima
    // --------------------------------------------------------
    updateCpu(dt) {
        const b = this.ball;
        const vx = b.body.velocity.x;
        const coming = (vx > 0) && this.state === 'playing';
        // tiempo de reacción: el rival no adivina, reacciona tarde
        const reacting = coming && (this.time.now >= this.cpuReactAt);

        let targetY = NET_Y;
        if (coming) {
            if (reacting) {
                const predicted = this.predictBallY(this.cpu.x);
                targetY = Phaser.Math.Linear(b.y, predicted, 0.35);
            } else {
                targetY = this.cpu.y;   // todavía no ha reaccionado
            }
        }

        this.movePaddle(this.cpu, targetY, this.cfg.cpuSpeed * (coming ? 1 : 0.55), dt, this.cpuH);

        this.cpuCore.y = this.cpu.y;

        if (this.twin) {
            const off = (b.y < NET_Y) ? 150 : -150;
            const twinTarget = reacting ? (b.y + off) : this.twin.y;
            this.movePaddle(this.twin, twinTarget, this.cfg.cpuSpeed * 0.78, dt, this.twinH);
        }
    }

    /** Predice la Y de la pelota cuando llegue a la x indicada (con rebotes). */
    predictBallY(targetX) {
        const b = this.ball;
        const vx = b.body.velocity.x;
        if (vx <= 0.001) return b.y;

        const top = COURT.y + COURT_PAD + BALL_R;
        const bot = COURT.bottom - COURT_PAD - BALL_R;
        const span = bot - top;
        if (span <= 0) return b.y;

        let t = (targetX - b.x) / vx;
        if (t < 0) return b.y;

        let y = b.y - top;
        const vy = b.body.velocity.y;
        // posición dentro del "espejo" infinito del rebote
        let pos = y + vy * t;
        const period = span * 2;
        pos = ((pos % period) + period) % period;
        if (pos > span) pos = period - pos;
        return top + pos;
    }

    /** Mueve una raqueta hacia targetY con tope de velocidad. */
    movePaddle(p, targetY, speed, dt, h) {
        const half = h / 2;
        const minY = COURT.y + COURT_PAD + half;
        const maxY = COURT.bottom - COURT_PAD - half;
        const diff = targetY - p.y;
        if (Math.abs(diff) > 10) {
            const step = speed * dt;
            p.y += Phaser.Math.Clamp(diff, -step, step);
        }
        p.y = Phaser.Math.Clamp(p.y, minY, maxY);
    }

    // --------------------------------------------------------
    //  PELOTA
    // --------------------------------------------------------
    applyWind(dt) {
        if (this.arenaId !== 'grass') return;
        const gust = (this.time.now < this.gustUntil) ? 2.2 : 1;
        const v = this.ball.body.velocity;
        v.x += this.wind.x * gust * dt;
        v.y += this.wind.y * gust * dt;
    }

    updateBall() {
        const b = this.ball;

        // ---- redes de seguridad (evitan bloqueos de la física) ----
        const v = b.body.velocity;
        if (Math.abs(v.x) < 80) {
            // el viento no debe dejar la bola rebotando en vertical para siempre
            const sgn = (v.x !== 0) ? Math.sign(v.x) : (b.x < NET_X ? -1 : 1);
            v.x = sgn * 110;
        }
        const sp = Math.sqrt(v.x * v.x + v.y * v.y);
        if (sp > 1100) {
            const k = 1100 / sp;
            v.x *= k;
            v.y *= k;
        }

        // punto para el rival: la bola pasó la zona de contacto sin devolución
        if (b.x < CONTACT_X - 40) {
            this.scorePoint('cpu');
            return;
        }
        // punto para el jugador
        if (b.x > COURT.right + 20) {
            this.scorePoint('player');
            return;
        }
        this.checkCpuHit();
    }

    checkCpuHit() {
        const b = this.ball;
        if (b.body.velocity.x <= 0) return;

        const halfW = PADDLE_W / 2;
        const list = this.twin ? [this.cpu, this.twin] : [this.cpu];

        for (let i = 0; i < list.length; i++) {
            const p = list[i];
            const ph = (p === this.cpu) ? this.cpuH : this.twinH;
            const catchH = Math.min(ph / 2 + BALL_R - 2, 76);
            const overlapX = (b.x + BALL_R >= p.x - halfW) && (b.x - BALL_R <= p.x + halfW);
            if (overlapX && Math.abs(b.y - p.y) <= catchH) {
                this.hitCpu(p, ph);
                return;
            }
        }
    }

    /** Devolución del rival: aquí viven sus poderes de nacimiento. */
    hitCpu(paddle, ph) {
        const b = this.ball;
        const offset = (b.y - paddle.y) / (ph / 2);
        const angle = Phaser.Math.Clamp(offset, -1, 1) * (Math.PI / 4);

        let speed = Math.min(b.body.velocity.length() * 1.05, 780);
        if (speed < 240) speed = 240;

        this.cpuHits++;
        let smash = false;
        if (this.cfg.smashEvery && this.cpuHits % this.cfg.smashEvery === 0) {
            speed = Math.min(speed * this.cfg.smashMult, 950);
            smash = true;
        }

        b.setPosition(paddle.x - 22, b.y);
        b.body.setVelocity(-speed * Math.cos(angle), speed * Math.sin(angle));

        if (smash) {
            b.setTint(NEON.red);
            this.trailColor = NEON.red;
            this.cameras.main.shake(130, 0.008);
            popupText(this, paddle.x - 96, paddle.y - 20, '¡REMATE!', this.cfg.color, 20);
            sparkBurst(this, paddle.x - 14, b.y, this.cfg.color, 8);

            if (this.cfg.freeze) {
                this.slowUntil = this.time.now + 1500;
                popupText(this, this.player.x + 96, this.player.y - 34, '¡CONGELADO!', NEON.ice, 18);
                screenFlash(this, NEON.ice, 0.16, 220);
            }
            if (this.cfg.burn) {
                this.stamina = Math.max(0, this.stamina - 22);
                this.slowUntil = this.time.now + 700;
                popupText(this, this.player.x + 96, this.player.y - 34, '¡QUEMADURA!', NEON.ember, 18);
                screenFlash(this, NEON.ember, 0.14, 200);
            }
        } else {
            b.setTint(NEON.yellow);
            this.trailColor = NEON.yellow;
        }
    }

    // --------------------------------------------------------
    //  MECÁNICA CENTRAL: DEVOLUCIÓN CON ESPACIO
    // --------------------------------------------------------
    tryReturn() {
        if (this.state !== 'playing') return;
        const now = this.time.now;
        if (now < this.whiffUntil) return;

        const b = this.ball;
        const vx = b.body.velocity.x;
        const dist = b.x - CONTACT_X;
        const halfH = this.playerH / 2;
        const offset = (b.y - this.player.y) / halfH;

        // fuera de la zona de golpe
        const inZone = (vx < 0) && (dist <= 86) && (dist >= -40);
        const aligned = Math.abs(b.y - this.player.y) <= halfH + 22;

        if (!inZone || !aligned) {
            // solo se considera fallo si la bola viene hacia ti y está cerca
            if (vx < 0 && dist < 300) this.whiff();
            return;
        }

        // ---- calidad de la devolución ----
        const win = this.parryWindow * (this.stamina < this.staminaMax * 0.2 ? 0.7 : 1);
        const perfect = (Math.abs(dist) <= win) && (Math.abs(offset) <= 0.75);
        const good = (dist >= -16) && (dist <= 46) && (Math.abs(offset) <= 1.05);

        let potencia = 0.62;
        let kind = 'weak';
        if (perfect) { potencia = 1.32; kind = 'perfect'; }
        else if (good) { potencia = 1.00; kind = 'good'; }

        // combo: +4% por acierto, máximo +20%
        if (kind !== 'weak') this.combo = Math.min(this.combo + 1, 5);
        const comboBonus = 1 + this.combo * 0.04;

        const baseSpeed = Math.max(b.body.velocity.length(), 380);
        const speed = Phaser.Math.Clamp(baseSpeed * potencia * this.smashMult * comboBonus, 430, 1000);

        // ---- ángulo ----
        let angle;
        if (kind === 'perfect') {
            // Aim assist: buscamos el punto que el rival NO puede cubrir.
            // Estimamos cuánto puede desplazarse su raqueta antes de que
            // llegue la bola (teniendo en cuenta su tiempo de reacción).
            const tArrive = Math.abs(CPU_X - b.x) / Math.max(speed, 1);
            const catchH = Math.min(this.cpuH / 2 + BALL_R - 2, 76);
            const reach = this.cfg.cpuSpeed * Math.max(0, tArrive - this.cpuReact / 1000) + catchH;
            const minY = COURT.y + 46;
            const maxY = COURT.bottom - 46;
            const lo = this.cpu.y - reach;   // borde superior alcanzable
            const hi = this.cpu.y + reach;   // borde inferior alcanzable
            const upRoom = lo - minY;        // hueco libre arriba
            const downRoom = maxY - hi;      // hueco libre abajo

            let targetY;
            if (upRoom > 4 || downRoom > 4) {
                // hay hueco: disparar al rincón con más espacio
                targetY = (upRoom >= downRoom) ? minY : maxY;
            } else {
                // sin hueco: al rincón más lejano del rival
                targetY = (Math.abs(this.cpu.y - minY) > Math.abs(this.cpu.y - maxY)) ? minY : maxY;
                targetY += Phaser.Math.Between(-40, 40);
            }
            targetY = Phaser.Math.Clamp(targetY, minY, maxY);
            angle = Math.atan2(targetY - b.y, CPU_X - b.x);
        } else {
            angle = Phaser.Math.Clamp(offset, -1, 1) * 0.95;
        }

        // el rival reacciona con retardo a la nueva trayectoria
        this.cpuReactAt = this.time.now + this.cpuReact;

        b.setPosition(CONTACT_X + 8, b.y);
        b.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);

        // ---- feedback ----
        if (kind === 'perfect') {
            this.perfectCount++;
            SAVE.best.perfects = (SAVE.best.perfects || 0) + 1;
            b.setTint(NEON.gold);
            this.trailColor = NEON.gold;
            this.stamina = Math.min(this.staminaMax, this.stamina - 12 + 20);
            popupText(this, CONTACT_X + 62, b.y - 44, '¡PERFECTO!', NEON.gold, 30, { rise: 62 });
            this.cameras.main.shake(120, 0.006);
            screenFlash(this, NEON.gold, 0.12, 150);
            sparkBurst(this, CONTACT_X + 8, b.y, NEON.gold, 12);
        } else if (kind === 'good') {
            b.setTint(NEON.yellow);
            this.trailColor = NEON.yellow;
            this.stamina = Math.max(0, this.stamina - 12);
            popupText(this, CONTACT_X + 58, b.y - 38, '¡BIEN!', NEON.lime, 18, { rise: 46 });
            sparkBurst(this, CONTACT_X + 8, b.y, NEON.lime, 5);
        } else {
            b.setTint(NEON.slate);
            this.trailColor = NEON.slate;
            this.stamina = Math.max(0, this.stamina - 12);
            popupText(this, CONTACT_X + 54, b.y - 34, 'FLOJO', NEON.slate, 16, { rise: 40 });
        }

        // progreso del tutorial
        if (this.tutorialText) {
            this.tutorialCount++;
            if (this.tutorialCount >= 3) {
                const t = this.tutorialText;
                const bg = this.tutorialBg;
                this.tutorialText = null;
                this.tutorialBg = null;
                this.tweens.add({
                    targets: [t, bg], alpha: 0, duration: 400,
                    onComplete: function () { t.destroy(); bg.destroy(); }
                });
            }
        }
    }

    /** Fallo al pulsar ESPACIO fuera de tiempo. */
    whiff() {
        this.whiffUntil = this.time.now + 280;
        this.combo = 0;
        popupText(this, this.player.x + 62, this.player.y - 46, '¡FALLASTE!', NEON.red, 18, { rise: 40 });
    }

    // --------------------------------------------------------
    //  SAQUES, PUNTOS Y FIN
    // --------------------------------------------------------
    serveBall(dir) {
        this.state = 'serving';
        this.ball.setVisible(true);
        this.ball.setTint(NEON.yellow);
        this.trailColor = NEON.yellow;
        this.trail.length = 0;
        this.ball.body.setVelocity(0, 0);
        this.ball.setPosition(NET_X, NET_Y);
        this.combo = 0;

        this.time.delayedCall(620, () => {
            if (this.state !== 'serving') return;
            const angle = Phaser.Math.FloatBetween(-0.32, 0.32);
            const sp = this.cfg.ballStart;
            this.ball.body.setVelocity(dir * sp * Math.cos(angle), sp * Math.sin(angle));
            this.state = 'playing';
        });
    }

    scorePoint(who) {
        if (this.state !== 'playing') return;
        this.state = 'point';
        this.combo = 0;

        if (who === 'player') this.scoreP++;
        else this.scoreC++;

        this.updateScoreText();
        this.ball.body.setVelocity(0, 0);
        this.ball.setVisible(false);
        this.trail.length = 0;
        this.cameras.main.shake(180, 0.009);
        this.arena.cheer(who === 'player' ? 1 : 0.55);

        const px = (who === 'player') ? COURT.right - 60 : COURT.x + 60;
        popupText(this, px, NET_Y, who === 'player' ? '¡PUNTO TUYO!' : 'PUNTO RIVAL',
            who === 'player' ? NEON.lime : NEON.red, 24, { rise: 60 });

        if (this.scoreP >= this.cfg.winScore || this.scoreC >= this.cfg.winScore) {
            this.endMatch(this.scoreP > this.scoreC);
            return;
        }

        this.time.delayedCall(700, () => {
            this.serveDir *= -1;
            this.serveBall(this.serveDir);
        });
    }

    updateScoreText() {
        this.scoreText.setText(this.scoreP + '  -  ' + this.scoreC);
        this.scoreText.setColor(toCss(this.scoreP > this.scoreC ? NEON.lime : NEON.cyan));
    }

    endMatch(win) {
        this.state = 'over';
        this.ball.body.setVelocity(0, 0);
        this.ball.setVisible(false);
        this.trail.length = 0;
        this.trailG.clear();
        this.ring.setVisible(false);
        this.clearFireballs();

        if (win) {
            const isChapterFinal = (this.matchIdx === this.chapter.matches.length - 1);
            const isLastChapter = (this.chapterIdx === CHAPTERS.length - 1);

            // ---- progresión: cada victoria te entrena ----
            SAVE.stats.velocidad = Math.min(STAT_MAX, SAVE.stats.velocidad + 1);
            SAVE.pt += isChapterFinal ? 2 : 1;
            SAVE.best.wins = (SAVE.best.wins || 0) + 1;

            const gainLines = [
                '+1 VELOCIDAD (ahora ' + SAVE.stats.velocidad + '/' + STAT_MAX + ')',
                '+' + (isChapterFinal ? 2 : 1) + ' PUNTO(S) DE ENTRENAMIENTO'
            ];

            let nextScene, nextData, title;

            if (isChapterFinal && isLastChapter) {
                SAVE.completed = true;
                persist();
                title = '¡CAMPEÓN MUNDIAL!';
                this.showVictory(title, gainLines, 'StoryScene', FINAL_STORY);
                return;
            }

            if (isChapterFinal) {
                SAVE.chapter += 1;
                SAVE.match = 0;
                persist();
                title = '¡CAPÍTULO SUPERADO!';
                nextScene = 'UpgradeScene';
                nextData = {
                    title: title,
                    subtitle: this.chapter.name,
                    lines: gainLines,
                    next: 'StoryScene',
                    nextData: chapterIntro(SAVE.chapter)
                };
            } else {
                SAVE.match += 1;
                persist();
                title = '¡VICTORIA!';
                nextScene = 'UpgradeScene';
                nextData = {
                    title: title,
                    subtitle: this.cfg.name + ' derrotado',
                    lines: gainLines,
                    next: 'BracketScene',
                    nextData: { chapter: SAVE.chapter }
                };
            }

            this.showVictory(title, gainLines, nextScene, nextData);
        } else {
            this.showDefeat();
        }
    }

    showVictory(title, lines, nextScene, nextData) {
        const D = 80;
        let done = false;
        const go = () => {
            if (done) return;
            done = true;
            this.scene.start(nextScene, nextData);
        };

        this.add.rectangle(NET_X, NET_Y, W, H, 0x000000, 0.82).setDepth(D);
        neonText(this, NET_X, 118, title, 44, NEON.lime).setOrigin(0.5).setDepth(D + 1);
        neonText(this, NET_X, 172, this.scoreP + '  -  ' + this.scoreC, 34, NEON.cyan)
            .setOrigin(0.5).setDepth(D + 1);
        neonText(this, NET_X, 210, this.cfg.name, 16, this.cfg.color, { fontStyle: 'normal' })
            .setOrigin(0.5).setDepth(D + 1);

        let y = 252;
        for (let i = 0; i < lines.length; i++) {
            neonText(this, NET_X, y, lines[i], 15, NEON.gold, { fontStyle: 'normal' })
                .setOrigin(0.5).setDepth(D + 1);
            y += 24;
        }
        neonText(this, NET_X, y + 6, 'Parry perfectos: ' + this.perfectCount, 13, NEON.cyan,
            { fontStyle: 'normal' }).setOrigin(0.5).setDepth(D + 1).setAlpha(0.85);

        const btn = makeButton(this, NET_X, 396, 'CONTINUAR', go, 320, 56, NEON.lime, { depth: D + 2 });
        btn.setDepth(D + 2);
        plainText(this, NET_X, 442, 'ESPACIO / ENTER', 11, NEON.cyan)
            .setOrigin(0.5).setDepth(D + 1).setAlpha(0.65);

        this.input.keyboard.once('keydown-SPACE', go);
        this.input.keyboard.once('keydown-ENTER', go);
    }

    showDefeat() {
        const D = 80;
        let done = false;

        this.add.rectangle(NET_X, NET_Y, W, H, 0x000000, 0.82).setDepth(D);
        neonText(this, NET_X, 140, 'DERROTA', 52, NEON.red).setOrigin(0.5).setDepth(D + 1);
        neonText(this, NET_X, 200, this.scoreP + '  -  ' + this.scoreC, 32, NEON.cyan)
            .setOrigin(0.5).setDepth(D + 1);
        neonText(this, NET_X, 246, this.cfg.name + ' era demasiado para ti... por ahora.', 15,
            NEON.cyan, { fontStyle: 'normal' }).setOrigin(0.5).setDepth(D + 1);
        neonText(this, NET_X, 272, 'Un aprendiz se levanta y entrena. Nada de tu progreso se pierde.', 13,
            NEON.slate, { fontStyle: 'normal' }).setOrigin(0.5).setDepth(D + 1).setAlpha(0.9);

        makeButton(this, NET_X, 340, 'REINTENTAR', () => {
            if (done) return;
            done = true;
            this.scene.restart({ chapter: this.chapterIdx, match: this.matchIdx });
        }, 320, 56, NEON.orange, { depth: D + 2 });

        makeButton(this, NET_X, 412, 'MENÚ PRINCIPAL', () => {
            if (done) return;
            done = true;
            this.scene.start('MenuScene');
        }, 320, 56, NEON.magenta, { depth: D + 2 });

        plainText(this, NET_X, 470, 'ESPACIO = REINTENTAR', 11, NEON.cyan)
            .setOrigin(0.5).setDepth(D + 1).setAlpha(0.6);

        this.input.keyboard.once('keydown-SPACE', () => {
            if (done) return;
            done = true;
            this.scene.restart({ chapter: this.chapterIdx, match: this.matchIdx });
        });
    }

    pauseGame() {
        if (this.state === 'over') return;
        this.scene.launch('PauseScene', { chapter: this.chapterIdx, match: this.matchIdx });
        this.scene.pause();
    }

    // ========================================================
    //  HAZARDS
    // ========================================================
    updateHazards(dt) {
        const now = this.time.now;

        if (this.arenaId === 'grass') {
            // ---- viento: objetivo nuevo cada 3.8-6.5 s, lerp suave ----
            this.windTimer -= dt * 1000;
            if (this.windTimer <= 0) {
                const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
                const mag = Phaser.Math.FloatBetween(30, 240);
                this.windTarget.x = Math.cos(ang) * mag;
                this.windTarget.y = Math.sin(ang) * mag;
                this.windTimer = Phaser.Math.Between(3800, 6500);
            }
            const k = Math.min(1, dt * 1.5);
            this.wind.x = Phaser.Math.Linear(this.wind.x, this.windTarget.x, k);
            this.wind.y = Phaser.Math.Linear(this.wind.y, this.windTarget.y, k);

            // ---- ráfaga ----
            this.nextGust -= dt * 1000;
            if (this.nextGust <= 600 && !this.gustWarned) {
                this.gustWarned = true;
                popupText(this, NET_X, 190, '¡RÁFAGA!', NEON.gold, 26, { rise: 40 });
            }
            if (this.nextGust <= 0) {
                this.gustUntil = now + 1400;
                this.nextGust = 9000;
                this.gustWarned = false;
                this.cameras.main.shake(90, 0.003);
            }
        } else if (this.arenaId === 'ice') {
            // ---- resbalón ----
            if (this.glare) {
                if (now >= this.glareUntil) {
                    this.glare = false;
                    this.glareTimer = Phaser.Math.Between(8000, 11000);
                }
            } else {
                this.glareTimer -= dt * 1000;
                if (this.glareTimer <= 0) {
                    this.glare = true;
                    this.glareUntil = now + 2500;
                    popupText(this, NET_X, 190, '¡PISTA RESBALADIZA!', NEON.ice, 24, { rise: 40 });
                    screenFlash(this, NEON.ice, 0.18, 260);
                }
            }
        }
    }

    // ---- bolas de fuego ----
    scheduleFireball() {
        const d = Phaser.Math.Between(1500, 2400);
        this.time.delayedCall(d, () => {
            if (this.state === 'over') return;
            this.spawnFireball();
            this.scheduleFireball();
        });
    }

    spawnFireball() {
        if (this.fireballs.length >= 3) return;
        const x = Phaser.Math.Between(COURT.x + 50, COURT.right - 50);
        const img = this.add.image(x, COURT.y - 8, 'fireball')
            .setDepth(48)
            .setScale(Phaser.Math.FloatBetween(0.85, 1.15));
        const shadow = this.add.rectangle(x, COURT.bottom - 8, 26, 6, NEON.ember, 0)
            .setDepth(44);

        this.fireballs.push({
            img: img,
            shadow: shadow,
            vx: Phaser.Math.FloatBetween(-45, 45),
            vy: Phaser.Math.FloatBetween(220, 320)
        });
    }

    updateFireballs(dt) {
        if (this.fireballs.length === 0) return;

        for (let i = this.fireballs.length - 1; i >= 0; i--) {
            const fb = this.fireballs[i];
            fb.img.x += fb.vx * dt;
            fb.img.y += fb.vy * dt;
            fb.img.rotation += dt * 6;

            const prog = Phaser.Math.Clamp((fb.img.y - COURT.y) / COURT.h, 0, 1);
            fb.shadow.x = fb.img.x;
            fb.shadow.alpha = 0.08 + 0.42 * prog;
            fb.shadow.setScale(0.5 + 1.1 * prog, 1);

            let dead = false;

            // impacto en la raqueta del jugador
            if (Math.abs(fb.img.x - this.player.x) < PADDLE_W / 2 + 14 &&
                Math.abs(fb.img.y - this.player.y) < this.playerH / 2 + 14) {
                this.stamina = Math.max(0, this.stamina - 18);
                this.stunUntil = this.time.now + 700;
                this.cameras.main.shake(160, 0.010);
                popupText(this, this.player.x + 84, this.player.y - 34, '¡QUEMADO!', NEON.ember, 20);
                sparkBurst(this, fb.img.x, fb.img.y, NEON.orange, 10);
                dead = true;
            }

            // impacto en la pelota
            if (!dead && this.state === 'playing' &&
                Phaser.Math.Distance.Between(fb.img.x, fb.img.y, this.ball.x, this.ball.y) < 28) {
                const v = this.ball.body.velocity;
                const sp = Math.max(v.length(), 200);
                const ang = Math.atan2(v.y, v.x) + Phaser.Math.FloatBetween(-0.44, 0.44);
                const nsp = Math.min(sp * 1.08, 1000);
                this.ball.body.setVelocity(Math.cos(ang) * nsp, Math.sin(ang) * nsp);
                popupText(this, this.ball.x, this.ball.y - 40, '¡DESVÍO!', NEON.orange, 18);
                sparkBurst(this, fb.img.x, fb.img.y, NEON.orange, 8);
                dead = true;
            }

            // llegó al suelo
            if (!dead && fb.img.y > COURT.bottom - 4) {
                sparkBurst(this, fb.img.x, COURT.bottom - 8, NEON.ember, 9);
                dead = true;
            }

            if (dead) {
                fb.img.destroy();
                fb.shadow.destroy();
                this.fireballs.splice(i, 1);
            }
        }
    }

    clearFireballs() {
        for (let i = 0; i < this.fireballs.length; i++) {
            this.fireballs[i].img.destroy();
            this.fireballs[i].shadow.destroy();
        }
        this.fireballs.length = 0;
    }

    // ========================================================
    //  VISUALES DE TIMING Y HUD DINÁMICO
    // ========================================================
    updateTrail() {
        const b = this.ball;
        if (this.state === 'playing' && b.visible) {
            this.trail.push({ x: b.x, y: b.y });
            if (this.trail.length > 14) this.trail.shift();
        } else if (this.trail.length > 0) {
            this.trail.shift();
        }

        const g = this.trailG;
        g.clear();
        const n = this.trail.length;
        for (let i = 0; i < n; i++) {
            const p = this.trail[i];
            const k = (i + 1) / n;
            g.fillStyle(this.trailColor, 0.05 + 0.30 * k);
            g.fillCircle(p.x, p.y, BALL_R * (0.25 + 0.65 * k));
        }
    }

    updateTiming() {
        const b = this.ball;
        const vx = b.body.velocity.x;
        const dist = b.x - CONTACT_X;
        const incoming = (vx < 0) && (this.state === 'playing');
        const prox = incoming ? Phaser.Math.Clamp(1 - Math.abs(dist) / 340, 0, 1) : 0;

        // línea de contacto
        this.contactLine.setAlpha(0.10 + 0.80 * prox);

        const halfH = this.playerH / 2;
        const offset = (b.y - this.player.y) / halfH;
        const aligned = Math.abs(offset) <= 0.75;
        const win = this.parryWindow * (this.stamina < this.staminaMax * 0.2 ? 0.7 : 1);
        const perfectNow = (Math.abs(dist) <= win) && aligned;

        // anillo que se contrae
        if (incoming && prox > 0.02) {
            this.ring.setVisible(true);
            this.ring.setPosition(CONTACT_X, b.y);
            // se escala (no se cambia el radio: mutar el radio de un Arc no
            // garantiza el redibujado en todas las versiones de Phaser)
            this.ring.setScale((10 + 44 * (1 - prox)) / 30);
            const col = perfectNow ? NEON.gold : (aligned ? NEON.lime : NEON.cyan);
            this.ring.setStrokeStyle(perfectNow ? 4 : 2, col, 0.35 + 0.65 * prox);
        } else {
            this.ring.setVisible(false);
        }

        // barra de timing bajo la raqueta
        const g = this.timingG;
        g.clear();
        const bw = 150;
        const bh = 9;
        const bx = PLAYER_X - bw / 2;
        const by = COURT.bottom - 26;
        const A = 190;    // px lejos
        const B = -150;   // px tarde
        const toT = function (d) {
            return Phaser.Math.Clamp((A - d) / (A - B), 0, 1);
        };

        // panel de fondo: sin él la barra parecía un elemento roto
        g.fillStyle(0x04040e, 0.88);
        g.fillRoundedRect(bx - 5, by - 6, bw + 10, bh + 11, 4);
        g.lineStyle(1, NEON.cyan, 0.28);
        g.strokeRoundedRect(bx - 5, by - 6, bw + 10, bh + 11, 4);

        g.fillStyle(0x05050f, 0.9);
        g.fillRect(bx, by, bw, bh);
        const z0 = toT(win);
        const z1 = toT(-win);
        g.fillStyle(NEON.lime, 0.30);
        g.fillRect(bx + z0 * bw, by, Math.max(2, (z1 - z0) * bw), bh);
        g.lineStyle(1, NEON.lime, 0.55);
        g.strokeRect(bx, by, bw, bh);

        this.timingLabel.setAlpha(0.35 + 0.55 * prox);
        this.timingLabel.setColor(perfectNow ? '#ffc400' : '#00f0ff');

        if (incoming && dist <= A) {
            const t = toT(dist);
            g.fillStyle(perfectNow ? NEON.gold : NEON.cyan, 1);
            g.fillRect(bx + t * bw - 1.5, by - 3, 3, bh + 6);
        }
    }

    updateHudDynamic() {
        // resistencia (la barra se mide sobre el aguante máximo del jugador)
        const ratio = this.stamina / this.staminaMax;
        const col = this.sprinting ? NEON.ice
            : (ratio < 0.2 ? NEON.red : (ratio < 0.5 ? NEON.orange : NEON.lime));
        this.staminaBar.setValue(ratio, col);
        const exhausted = this.time.now < this.exhaustedUntil;
        // etiqueta corta: el panel mide 300 px y el texto largo se salía
        this.staminaLabel.setText(
            this.sprinting ? 'SPRINT' : (exhausted ? 'SIN AIRE' : 'RESISTENCIA')
        );
        this.staminaLabel.setColor(toCss(exhausted ? NEON.red : (this.sprinting ? NEON.ice : NEON.cyan)));
        this.sprintHint.setAlpha(this.sprinting ? 1 : (exhausted ? 0.2 : 0.45));
        if (ratio < 0.2) {
            const pulse = Math.abs(Math.sin(this.time.now / 160));
            this.staminaBar.setAlpha(0.55 + 0.45 * pulse);
            this.vignette.setAlpha(0.10 + 0.16 * pulse);
        } else {
            this.staminaBar.setAlpha(1);
            this.vignette.setAlpha(0);
        }

        // hazard
        if (this.arenaId === 'grass') {
            const mag = Math.sqrt(this.wind.x * this.wind.x + this.wind.y * this.wind.y);
            const ang = Math.atan2(this.wind.y, this.wind.x);
            const inten = Phaser.Math.Clamp(mag / 240, 0, 1);
            this.windArrow.setRotation(ang);
            this.windArrow.setScale(0.45 + 0.95 * inten);
            this.windArrow.setAlpha(0.45 + 0.55 * inten);
            const gust = this.time.now < this.gustUntil;
            this.hazardText.setText(gust ? '¡RÁFAGA! VIENTO ' + Math.round(mag * 2.2) : 'VIENTO ' + Math.round(mag));
            // color aclarado hacia blanco: legible sobre la píldora oscura
            this.hazardText.setColor(toCss(lerpColor(gust ? NEON.gold : NEON.lime, 0xffffff, 0.45)));
        } else if (this.arenaId === 'ice') {
            this.hazardText.setText(this.glare ? '¡PISTA RESBALADIZA!' : 'PISTA ESTABLE · RESBALÓN');
            this.hazardText.setColor(toCss(lerpColor(this.glare ? NEON.gold : NEON.ice, 0xffffff, 0.35)));
            this.hazardIcon.setAlpha(this.glare ? 1 : 0.6);
        } else {
            this.hazardText.setText('BOLAS DE FUEGO ' + this.fireballs.length + '/3 · FATIGA x1.8');
            this.hazardText.setColor(toCss(lerpColor(NEON.orange, 0xffffff, 0.38)));
            this.hazardIcon.setAlpha(0.6 + 0.4 * Math.abs(Math.sin(this.time.now / 260)));
        }
    }

    // ========================================================
    //  (la limpieza se registra en create() vía events.once)
    // ========================================================
}
