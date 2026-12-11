// ============================================================
//  js/arena.js  ·  Clase Arena
//  Estadio completo: graderío estructurado (filas, butacas,
//  público sentado, pasillos, barandillas), fondo del escenario
//  y cancha con marcación. Todo se dibuja UNA vez con Graphics.
// ============================================================

class Arena {
    /**
     * @param {Phaser.Scene} scene
     * @param {string} arenaId  'grass' | 'ice' | 'fire'
     * @param {object} [opts]   { decorative:boolean }
     */
    constructor(scene, arenaId, opts) {
        this.scene = scene;
        this.id = ARENAS[arenaId] ? arenaId : 'grass';
        this.data = ARENAS[this.id];
        this.pal = this.data.palette;
        this.opts = opts || {};
        this.decorative = !!this.opts.decorative;

        this.crowdRows = [];     // un Graphics por fila de público
        this.slotRows = [];      // posiciones de cada fila (para el público)
        this.ambient = [];       // luciérnagas / nieve / brasas
        this.blades = [];        // briznas de césped (viento)
        this.flashes = [];       // flashes de cámara
        this.glareRect = null;   // brillo de hielo
        this.lavaRect = null;    // pulso de lava
    }

    /** Construye todo el escenario. */
    build() {
        this.buildSky();
        this.buildSilhouettes();
        this.buildStands();
        this.buildCrowd();
        this.buildRails();
        this.buildCourt();
        this.buildNet();
        if (!this.decorative) {
            this.buildAmbient();
            this.buildBlades();
        }
        this.buildFlashes();
        return this;
    }

    // --------------------------------------------------------
    //  FONDO
    // --------------------------------------------------------
    buildSky() {
        const p = this.pal;
        const g = this.scene.add.graphics().setDepth(-100);
        g.fillGradientStyle(p.skyTop, p.skyTop, p.skyBot, p.skyBot, 1);
        g.fillRect(0, 0, W, H);

        // halo del horizonte
        g.fillStyle(p.edge, 0.06);
        g.fillEllipse(W / 2, 26, W * 1.2, 90);
        g.fillStyle(p.edge, 0.09);
        g.fillEllipse(W / 2, 26, W * 0.7, 44);
        this.skyG = g;
    }

    buildSilhouettes() {
        const p = this.pal;
        const g = this.scene.add.graphics().setDepth(-95);

        if (this.id === 'grass') {
            for (let i = 0; i < 6; i++) {
                g.fillStyle(lerpColor(p.skyBot, 0x000000, 0.12 + i * 0.07), 1);
                g.fillEllipse(Phaser.Math.Between(-120, W + 120), 32 + i * 3,
                    Phaser.Math.Between(280, 560), Phaser.Math.Between(70, 130));
            }
            for (let i = 0; i < 18; i++) {
                const x = Phaser.Math.Between(8, W - 8);
                const y = Phaser.Math.Between(14, 34);
                const hgt = Phaser.Math.Between(14, 24);
                g.fillStyle(NEON.lime, 0.10);
                g.fillTriangle(x, y - hgt, x - 9, y + 4, x + 9, y + 4);
                g.lineStyle(1, NEON.lime, 0.45);
                g.strokeTriangle(x, y - hgt, x - 9, y + 4, x + 9, y + 4);
            }
        } else if (this.id === 'ice') {
            for (let i = 0; i < 8; i++) {
                const x = Phaser.Math.Between(-40, W + 40);
                const base = 36;
                const peak = Phaser.Math.Between(-16, 12);
                const half = Phaser.Math.Between(50, 110);
                g.fillStyle(lerpColor(p.skyBot, 0x000000, 0.18), 1);
                g.fillTriangle(x - half, base, x, peak, x + half, base);
                g.lineStyle(1, NEON.ice, 0.35);
                g.strokeTriangle(x - half, base, x, peak, x + half, base);
            }
            for (let i = 0; i < 16; i++) {
                const x = Phaser.Math.Between(0, W);
                const hgt = Phaser.Math.Between(8, 22);
                g.fillStyle(NEON.ice, 0.14);
                g.fillTriangle(x - 6, 0, x + 6, 0, x, hgt);
                g.lineStyle(1, NEON.ice, 0.45);
                g.strokeTriangle(x - 6, 0, x + 6, 0, x, hgt);
            }
        } else {
            g.fillStyle(lerpColor(p.skyBot, 0x000000, 0.28), 1);
            g.fillTriangle(-60, 40, 300, -10, 620, 40);
            g.fillTriangle(520, 40, 790, -4, 990, 40);
            g.fillStyle(NEON.ember, 0.75);
            g.fillTriangle(262, 6, 300, -10, 338, 6);
            for (let i = 0; i < 7; i++) {
                const x = Phaser.Math.Between(200, 400);
                g.lineStyle(Phaser.Math.Between(1, 3), NEON.ember, Phaser.Math.FloatBetween(0.25, 0.6));
                g.beginPath();
                g.moveTo(x, 6);
                let cx = x, cy = 6;
                for (let k = 0; k < 3; k++) {
                    cx += Phaser.Math.Between(-24, 24);
                    cy += Phaser.Math.Between(6, 12);
                    g.lineTo(cx, cy);
                }
                g.strokePath();
            }
            for (let i = 0; i < 10; i++) {
                g.fillStyle(0x2a0f08, 0.45);
                g.fillCircle(Phaser.Math.Between(250, 350), Phaser.Math.Between(-16, 4), Phaser.Math.Between(10, 22));
            }
        }
    }

    // --------------------------------------------------------
    //  GRADERÍO
    // --------------------------------------------------------
    buildStands() {
        const p = this.pal;
        const g = this.scene.add.graphics().setDepth(-62);

        // muro trasero: fondo profundo detrás de todo el graderío
        g.fillStyle(shade(p.standDark, 0.42), 1);
        g.fillRect(0, 0, W, 30);
        g.fillRect(0, 540, W, 100);
        g.fillRect(0, 30, 70, 510);
        g.fillRect(830, 30, 70, 510);

        // arriba (4 filas) / abajo (4 filas) / laterales (16 filas)
        this.bandH(g, 30, 100, 4, true);
        this.bandH(g, 540, 640, 4, false);
        this.bandV(g, 0, 70, 11, true);
        this.bandV(g, 830, 900, 11, false);

        this.standsG = g;
    }

    /** ¿Esta butaca cae dentro de un pasillo/escalera? */
    isAisle(pos, every, width) {
        const rel = ((pos - 26) % every + every) % every;
        return rel < width;
    }

    /**
     * Banda horizontal de graderío con filas en perspectiva.
     * @param {Phaser.GameObjects.Graphics} g
     * @param {number} y0 borde exterior
     * @param {number} y1 borde interior (junto a la cancha)
     * @param {number} rows
     * @param {boolean} isTop true si la banda está arriba
     */
    bandH(g, y0, y1, rows, isTop) {
        const p = this.pal;
        const h = y1 - y0;
        const rowH = h / rows;
        const step = 22;                 // separación regular entre butacas
        const seatW = 15;
        const seatH = Math.min(7, rowH * 0.40);
        const aisleEvery = 132;          // pasillo/escalera cada ~132 px
        const aisleW = 26;

        for (let i = 0; i < rows; i++) {
            // i = 0 es la fila del fondo
            const ry = isTop ? (y0 + i * rowH) : (y1 - (i + 1) * rowH);
            const t = (rows === 1) ? 1 : i / (rows - 1);
            const col = lerpColor(shade(p.standDark, 1.45), p.standLight, 0.15 + 0.85 * t);

            // losa de la fila
            g.fillStyle(col, 1);
            g.fillRect(0, ry, W, rowH);
            // sombra en la parte alta de la fila (volumen de grada)
            g.fillStyle(0x000000, 0.26);
            g.fillRect(0, ry, W, rowH * 0.34);
            // labio frontal iluminado
            g.fillStyle(lerpColor(p.edge, 0xffffff, 0.30), 0.85);
            g.fillRect(0, ry + rowH - 2, W, 1);
            g.fillStyle(0x000000, 0.45);
            g.fillRect(0, ry + rowH - 1, W, 1);

            // pasillos / escaleras
            for (let ax = 26; ax < W; ax += aisleEvery) {
                g.fillStyle(shade(p.standDark, 0.62), 1);
                g.fillRect(ax, ry, aisleW, rowH);
                g.fillStyle(p.edge, 0.16);
                for (let s = 1; s < 3; s++) {
                    g.fillRect(ax + 2, ry + Math.round(s * rowH / 3), aisleW - 4, 1);
                }
            }

            // butacas + separadores
            for (let sx = 6; sx < W - 8; sx += step) {
                if (this.isAisle(sx, aisleEvery, aisleW)) continue;
                const idx = Math.round(sx / step);
                const base = (idx % 2 === 0) ? p.seatA : p.seatB;
                const seatCol = lerpColor(base, p.standLight, 0.20);
                const sy = ry + rowH - seatH - 2;
                g.fillStyle(seatCol, 1);
                g.fillRect(sx, sy, seatW, seatH);
                // respaldo iluminado
                g.fillStyle(lerpColor(seatCol, 0xffffff, 0.55), 0.55);
                g.fillRect(sx, sy, seatW, 1);
                // separador de 2 px entre butacas
                g.fillStyle(lerpColor(col, 0x000000, 0.65), 0.95);
                g.fillRect(sx + seatW, sy - 1, 2, seatH + 1);
            }

            // público de esta fila (70-80 % de butacas ocupadas)
            const slots = [];
            for (let sx = 6; sx < W - 8; sx += step) {
                if (this.isAisle(sx, aisleEvery, aisleW)) continue;
                if (Math.random() < 0.20) continue;         // butaca vacía
                slots.push({
                    x: sx + seatW / 2,
                    y: ry + rowH - 2,
                    s: 0.76 + 0.24 * t
                });
            }
            this.slotRows.push(slots);
        }
    }

    /**
     * Banda vertical de graderío (gradas laterales).
     * Se construye igual que las bandas superior/inferior: filas horizontales
     * de butacas con el público sentado DENTRO de cada fila, barandilla por
     * fila y una escalera central. Así deja de leerse como "confeti".
     * @param {Phaser.GameObjects.Graphics} g
     * @param {number} x0 borde exterior
     * @param {number} x1 borde interior (junto a la cancha)
     * @param {number} rows número de filas
     * @param {boolean} isLeft true si la banda está a la izquierda
     */
    bandV(g, x0, x1, rows, isLeft) {
        const p = this.pal;
        const w = x1 - x0;
        const yTop = 100;
        const yBot = 540;
        const rowH = (yBot - yTop) / rows;

        const aisleW = 14;               // escalera central de la banda
        const mid = (x0 + x1) / 2;
        const ax0 = mid - aisleW / 2;
        const ax1 = mid + aisleW / 2;
        const inAisle = function (px) { return (px > ax0 - 6) && (px < ax1 + 6); };

        // ---- peldaños: bandas horizontales alternas (se lee como grada) ----
        for (let i = 0; i < rows; i++) {
            const ry = yTop + i * rowH;
            const t = (rows === 1) ? 1 : i / (rows - 1);
            const light = (i % 2 === 0);
            // los peldaños alternan tono teñido del neón del escenario:
            // así se leen las filas a simple vista, sin parecer "confeti".
            const col = light
                ? lerpColor(p.standDark, p.edge, 0.10 + 0.06 * t)
                : shade(p.standDark, 0.90);

            // huella del peldaño
            g.fillStyle(col, 1);
            g.fillRect(x0, ry, w, rowH - 2);
            // contrahuella (sombra vertical)
            g.fillStyle(0x000000, 0.55);
            g.fillRect(x0, ry + rowH - 3, w, 3);
            // labio iluminado del peldaño
            g.fillStyle(lerpColor(p.edge, 0xffffff, 0.35), 0.38);
            g.fillRect(x0, ry, w, 1);
        }

        // ---- escalera central ----
        g.fillStyle(shade(p.standDark, 0.6), 1);
        g.fillRect(ax0, yTop, aisleW, yBot - yTop);
        for (let i = 0; i < rows; i++) {
            const ry = yTop + i * rowH;
            g.fillStyle(p.edge, 0.22);
            g.fillRect(ax0 + 1, ry, aisleW - 2, 1);
        }
        g.fillStyle(p.edge, 0.45);
        g.fillRect(ax0, yTop, 1, yBot - yTop);
        g.fillRect(ax1 - 1, yTop, 1, yBot - yTop);

        // ---- luz de la cancha sobre el borde interior ----
        g.fillStyle(lerpColor(p.edge, 0xffffff, 0.45), 0.10);
        g.fillRect(isLeft ? (x1 - 8) : x0, yTop, 8, yBot - yTop);
        g.fillStyle(p.edge, 0.55);
        g.fillRect(isLeft ? (x1 - 1) : x0, yTop, 1, yBot - yTop);

        // ---- banco + público sentado sobre cada peldaño ----
        for (let i = 0; i < rows; i++) {
            const ry = yTop + i * rowH;
            const t = (rows === 1) ? 1 : i / (rows - 1);
            const benchY = ry + rowH - 12;
            const slots = [];

            for (let px = x0 + 11; px <= x1 - 9; px += 13) {
                if (inAisle(px)) continue;
                // butaca del banco
                g.fillStyle(lerpColor(p.seatA, p.standLight, 0.12 + 0.2 * t), 1);
                g.fillRect(px - 5, benchY + 1, 10, 5);
                g.fillStyle(lerpColor(p.edge, 0xffffff, 0.35), 0.30);
                g.fillRect(px - 5, benchY + 1, 10, 1);

                if (Math.random() < 0.45) continue;      // butaca vacía (grada más limpia)
                slots.push({ x: px, y: benchY + 1, s: 0.95 + 0.14 * t });
            }
            this.slotRows.push(slots);
        }
    }

    // --------------------------------------------------------
    //  PÚBLICO
    // --------------------------------------------------------
    buildCrowd() {
        const p = this.pal;

        for (let r = 0; r < this.slotRows.length; r++) {
            const slots = this.slotRows[r];
            if (!slots.length) continue;
            const g = this.scene.add.graphics().setDepth(-56);

            for (let i = 0; i < slots.length; i++) {
                const sl = slots[i];
                const raw = p.crowd[Phaser.Math.Between(0, p.crowd.length - 1)];
                // 55 % apagados (integran la grada), 45 % vivos (dan chispa)
                const col = (Math.random() < 0.34)
                    ? raw
                    : lerpColor(raw, p.standDark, 0.45);
                this.drawPerson(g, sl.x + Phaser.Math.Between(-1, 1), sl.y, sl.s, col);

                // cartel / bandera ocasional
                if (Math.random() < 0.09) {
                    const s = sl.s;
                    g.fillStyle(lerpColor(raw, 0xffffff, 0.55), 0.95);
                    g.fillRect(sl.x + 4 * s, sl.y - 23 * s, 9 * s, 6 * s);
                    g.fillStyle(col, 1);
                    g.fillRect(sl.x + 4 * s, sl.y - 17 * s, 1.5 * s, 10 * s);
                }
            }
            this.crowdRows.push(g);
        }
    }

    /** Dibuja un espectador sentado: cuerpo, brazos y cabeza. */
    drawPerson(g, x, baseY, s, col) {
        const bw = 8 * s;
        const bh = 11 * s;
        const hr = 3.2 * s;
        const top = baseY - bh;

        // cuerpo
        g.fillStyle(col, 1);
        g.fillRoundedRect(x - bw / 2, top, bw, bh, 2.4 * s);
        // brazos
        g.fillStyle(lerpColor(col, 0x000000, 0.35), 1);
        g.fillRect(x - bw / 2 - 1.7 * s, top + bh * 0.20, 1.7 * s, bh * 0.55);
        g.fillRect(x + bw / 2, top + bh * 0.20, 1.7 * s, bh * 0.55);
        // cabeza (silueta oscura para que se lea la persona)
        g.fillStyle(lerpColor(col, 0x000000, 0.72), 1);
        g.fillCircle(x, top - hr * 0.55, hr);
    }

    /** Barandillas frontales con postes entre la grada y la cancha. */
    buildRails() {
        const p = this.pal;
        const g = this.scene.add.graphics().setDepth(-54);

        // --- superior ---
        g.lineStyle(3, p.edge, 0.55);
        g.lineBetween(0, 99, W, 99);
        g.lineStyle(1, p.edge, 0.95);
        g.lineBetween(0, 100, W, 100);
        for (let x = 12; x < W; x += 64) {
            g.fillStyle(p.edge, 0.75);
            g.fillRect(x, 90, 2, 10);
        }

        // --- inferior ---
        g.lineStyle(3, p.edge, 0.55);
        g.lineBetween(0, 541, W, 541);
        g.lineStyle(1, p.edge, 0.95);
        g.lineBetween(0, 540, W, 540);
        for (let x = 12; x < W; x += 64) {
            g.fillStyle(p.edge, 0.75);
            g.fillRect(x, 540, 2, 10);
        }

        // --- laterales ---
        for (const side of [0, 1]) {
            const x = side === 0 ? 70 : 830;
            const dir = side === 0 ? -1 : 1;
            g.lineStyle(3, p.edge, 0.55);
            g.lineBetween(x - dir * 1, 100, x - dir * 1, 540);
            g.lineStyle(1, p.edge, 0.95);
            g.lineBetween(x, 100, x, 540);
            for (let y = 112; y < 540; y += 64) {
                g.fillStyle(p.edge, 0.75);
                g.fillRect(x - (dir < 0 ? 10 : 0), y, 10, 2);
            }
        }

        this.railG = g;
    }

    // --------------------------------------------------------
    //  CANCHA
    // --------------------------------------------------------
    buildCourt() {
        const p = this.pal;
        const g = this.scene.add.graphics().setDepth(-50);
        const x = COURT.x, y = COURT.y, w = COURT.w, h = COURT.h;

        // ---- superficie ----
        g.fillStyle(p.floorA, 1);
        g.fillRect(x, y, w, h);

        if (this.id === 'grass') {
            // franjas de corte finas
            const band = 26;
            for (let i = 0; i * band < h; i++) {
                g.fillStyle(i % 2 === 0 ? p.floorA : p.floorB, 1);
                g.fillRect(x, y + i * band, w, band);
            }
            // textura de césped
            for (let i = 0; i < 900; i++) {
                const px = Phaser.Math.Between(x + 2, COURT.right - 3);
                const py = Phaser.Math.Between(y + 2, COURT.bottom - 3);
                const bright = Math.random() < 0.5;
                g.fillStyle(bright ? 0xffffff : 0x000000, 0.05);
                g.fillRect(px, py, 2, Phaser.Math.Between(2, 4));
            }
            // brillo de reflector
            g.fillStyle(0xffffff, 0.045);
            g.fillEllipse(NET_X, y + 40, w * 0.9, 160);
        } else if (this.id === 'ice') {
            g.fillStyle(p.floorA, 1);
            g.fillRect(x, y, w, h);
            // vetas de hielo
            g.fillStyle(0xffffff, 0.05);
            g.fillEllipse(NET_X, y + 90, w * 0.95, 200);
            g.fillStyle(0xffffff, 0.035);
            g.fillEllipse(NET_X, y + h - 80, w * 0.8, 150);

            // grietas ramificadas y brillantes (pocas, largas y con halo)
            for (let i = 0; i < 10; i++) {
                let cx = Phaser.Math.Between(x + 30, COURT.right - 30);
                let cy = Phaser.Math.Between(y + 30, COURT.bottom - 30);
                const pts = [{ x: cx, y: cy }];
                const nseg = Phaser.Math.Between(3, 5);
                for (let k = 0; k < nseg; k++) {
                    cx = Phaser.Math.Clamp(cx + Phaser.Math.Between(-46, 46), x + 12, COURT.right - 12);
                    cy = Phaser.Math.Clamp(cy + Phaser.Math.Between(-34, 34), y + 12, COURT.bottom - 12);
                    pts.push({ x: cx, y: cy });
                }
                const stroke = (width, color, alpha) => {
                    g.lineStyle(width, color, alpha);
                    g.beginPath();
                    g.moveTo(pts[0].x, pts[0].y);
                    for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
                    g.strokePath();
                };
                stroke(9, 0x9fe8ff, 0.10);     // halo frío
                stroke(3, 0xd8f6ff, 0.35);     // cuerpo de la grieta
                stroke(1, 0xffffff, 0.75);     // brillo especular
                // ramificaciones cortas
                for (let b = 0; b < 2 && pts.length; b++) {
                    const b0 = pts[Phaser.Math.Between(1, pts.length - 1)];
                    g.lineStyle(1, 0xd8f6ff, 0.30);
                    g.lineBetween(b0.x, b0.y,
                        Phaser.Math.Clamp(b0.x + Phaser.Math.Between(-30, 30), x + 8, COURT.right - 8),
                        Phaser.Math.Clamp(b0.y + Phaser.Math.Between(-24, 24), y + 8, COURT.bottom - 8));
                }
            }
            // escarcha en las esquinas
            for (let i = 0; i < 40; i++) {
                g.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.04, 0.12));
                g.fillCircle(
                    Phaser.Math.Between(x, COURT.right),
                    Phaser.Math.Between(y, COURT.bottom),
                    Phaser.Math.Between(2, 6)
                );
            }
        } else {
            // placas de piedra: base + losas alternas (unas más claras y otras
            // más oscuras) para que el suelo no se lea como un rectángulo plano
            g.fillStyle(p.floorA, 1);
            g.fillRect(x, y, w, h);
            const plateW = 74, plateH = 46;
            for (let py2 = y; py2 < COURT.bottom; py2 += plateH) {
                for (let px2 = x; px2 < COURT.right; px2 += plateW) {
                    const idx = (Math.round((px2 - x) / plateW) + Math.round((py2 - y) / plateH));
                    const light = (idx % 2 === 0);
                    g.fillStyle(light ? lerpColor(p.floorB, 0xff6a00, 0.10)
                                      : lerpColor(p.floorA, 0x000000, 0.30), 0.55);
                    g.fillRect(px2 + 1, py2 + 1, plateW - 2, plateH - 2);
                    // junta de la losa
                    g.fillStyle(0x000000, 0.55);
                    g.fillRect(px2, py2, plateW, 1);
                    g.fillRect(px2, py2, 1, plateH);
                }
            }
            // grietas de lava: halo ancho + cuerpo naranja + núcleo incandescente
            for (let i = 0; i < 6; i++) {
                let cx = Phaser.Math.Between(x + 30, COURT.right - 30);
                let cy = Phaser.Math.Between(y + 30, COURT.bottom - 30);
                const pts = [{ x: cx, y: cy }];
                const nseg = Phaser.Math.Between(3, 5);
                for (let k = 0; k < nseg; k++) {
                    cx = Phaser.Math.Clamp(cx + Phaser.Math.Between(-64, 64), x + 14, COURT.right - 14);
                    cy = Phaser.Math.Clamp(cy + Phaser.Math.Between(-48, 48), y + 14, COURT.bottom - 14);
                    pts.push({ x: cx, y: cy });
                }
                const stroke = (width, color, alpha) => {
                    g.lineStyle(width, color, alpha);
                    g.beginPath();
                    g.moveTo(pts[0].x, pts[0].y);
                    for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
                    g.strokePath();
                };
                stroke(15, 0xff3a00, 0.09);
                stroke(8, 0xff5a00, 0.24);
                stroke(5, 0xff8a00, 0.85);
                stroke(2.2, 0xffd24a, 1);
                // brasas incandescentes en los vértices
                for (let k = 0; k < pts.length; k++) {
                    g.fillStyle(0xffe27a, 0.55);
                    g.fillCircle(pts[k].x, pts[k].y, Phaser.Math.Between(1, 2));
                }
            }
            // brasas sobre la piedra
            for (let i = 0; i < 50; i++) {
                g.fillStyle(NEON.orange, Phaser.Math.FloatBetween(0.15, 0.5));
                g.fillCircle(
                    Phaser.Math.Between(x, COURT.right),
                    Phaser.Math.Between(y, COURT.bottom),
                    Phaser.Math.Between(1, 3)
                );
            }
        }

        // ---- marcación de la cancha ----
        const ix = x + 24;
        const iy = y + 20;
        const iw = w - 48;
        const ih = h - 40;
        const line = p.line;

        // doble borde
        g.lineStyle(3, line, 0.75);
        g.strokeRect(ix, iy, iw, ih);
        g.lineStyle(1, line, 0.45);
        g.strokeRect(ix + 6, iy + 6, iw - 12, ih - 12);

        // líneas de servicio (cuadrícula 3x3, como el mockup)
        g.lineStyle(2, line, 0.42);
        g.lineBetween(ix, iy + ih * 0.28, ix + iw, iy + ih * 0.28);
        g.lineBetween(ix, iy + ih * 0.72, ix + iw, iy + ih * 0.72);
        g.lineBetween(ix + iw * 0.26, iy, ix + iw * 0.26, iy + ih);
        g.lineBetween(ix + iw * 0.74, iy, ix + iw * 0.74, iy + ih);

        // círculo central
        g.lineStyle(2, line, 0.5);
        g.strokeCircle(NET_X, NET_Y, 78);
        g.fillStyle(line, 0.8);
        g.fillCircle(NET_X, NET_Y, 4);

        // esquinas resaltadas
        g.lineStyle(4, p.edge, 0.85);
        const cs = 30;
        g.lineBetween(ix, iy, ix + cs, iy);
        g.lineBetween(ix, iy, ix, iy + cs);
        g.lineBetween(ix + iw, iy, ix + iw - cs, iy);
        g.lineBetween(ix + iw, iy, ix + iw, iy + cs);
        g.lineBetween(ix, iy + ih, ix + cs, iy + ih);
        g.lineBetween(ix, iy + ih, ix, iy + ih - cs);
        g.lineBetween(ix + iw, iy + ih, ix + iw - cs, iy + ih);
        g.lineBetween(ix + iw, iy + ih, ix + iw, iy + ih - cs);

        // viñeta suave: hunde los bordes de la cancha para dar profundidad
        for (let i = 0; i < 4; i++) {
            g.lineStyle(44 - i * 9, 0x000000, 0.055);
            g.strokeRect(x + 10 + i * 13, y + 10 + i * 13, w - 20 - i * 26, h - 20 - i * 26);
        }

        // borde neón de 3 capas
        g.lineStyle(16, p.edge, 0.12);
        g.strokeRect(x, y, w, h);
        g.lineStyle(7, p.edge, 0.35);
        g.strokeRect(x, y, w, h);
        g.lineStyle(3, p.edge, 1);
        g.strokeRect(x, y, w, h);

        this.courtG = g;

        // overlays de hazard
        if (this.id === 'ice') {
            this.glareRect = this.scene.add.rectangle(
                x + w / 2, y + h / 2, w - 6, h - 6, 0xd8f6ff, 0
            ).setDepth(-46);
        } else if (this.id === 'fire') {
            this.lavaRect = this.scene.add.rectangle(
                x + w / 2, y + h / 2, w - 6, h - 6, NEON.ember, 0.05
            ).setDepth(-46);
        }
    }

    buildNet() {
        const g = this.scene.add.graphics().setDepth(-48);
        const y0 = COURT.y + 14;
        const y1 = COURT.bottom - 14;

        // halo
        g.lineStyle(14, NEON.magenta, 0.10);
        g.lineBetween(NET_X, y0, NET_X, y1);
        g.lineStyle(5, NEON.magenta, 0.30);
        g.lineBetween(NET_X, y0, NET_X, y1);

        // red discontinua magenta brillante
        for (let y = y0; y < y1; y += 24) {
            g.fillStyle(NEON.magenta, 1);
            g.fillRect(NET_X - 2, y, 4, 14);
            g.fillStyle(0xffffff, 0.75);
            g.fillRect(NET_X - 1, y + 3, 2, 8);
        }
        // topes
        g.fillStyle(NEON.magenta, 1);
        g.fillRect(NET_X - 6, y0 - 5, 12, 5);
        g.fillRect(NET_X - 6, y1, 12, 5);

        this.netG = g;
    }

    // --------------------------------------------------------
    //  AMBIENTE
    // --------------------------------------------------------
    buildAmbient() {
        const scene = this.scene;

        if (this.id === 'grass') {
            // luciérnagas
            for (let i = 0; i < 46; i++) {
                const x = Phaser.Math.Between(6, W - 6);
                const y = Phaser.Math.Between(6, H - 6);
                const s = scene.add.image(x, y, 'spark')
                    .setTint(Phaser.Math.RND.pick([NEON.lime, 0x9dffbc, NEON.yellow]))
                    .setDepth(-43)
                    .setScale(Phaser.Math.FloatBetween(0.45, 1.0))
                    .setAlpha(Phaser.Math.FloatBetween(0.55, 1));
                scene.tweens.add({
                    targets: s,
                    x: x + Phaser.Math.Between(-70, 70),
                    y: y + Phaser.Math.Between(-52, 52),
                    duration: Phaser.Math.Between(2200, 4800),
                    yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
                    delay: Phaser.Math.Between(0, 1600)
                });
                scene.tweens.add({
                    targets: s, alpha: 0.25,
                    duration: Phaser.Math.Between(700, 1700),
                    yoyo: true, repeat: -1
                });
                this.ambient.push(s);
            }
        } else if (this.id === 'ice') {
            // nieve menuda y abundante
            for (let i = 0; i < 80; i++) {
                const x = Phaser.Math.Between(0, W);
                const s = scene.add.image(x, Phaser.Math.Between(-40, H), 'spark')
                    .setTint(0xffffff)
                    .setDepth(-43)
                    .setAlpha(Phaser.Math.FloatBetween(0.45, 0.95))
                    .setScale(Phaser.Math.FloatBetween(0.34, 0.72));
                scene.tweens.add({
                    targets: s, y: H + 24,
                    duration: Phaser.Math.Between(5200, 11000),
                    repeat: -1,
                    delay: Phaser.Math.Between(0, 5200),
                    onRepeat: function () {
                        s.x = Phaser.Math.Between(0, W);
                        s.y = -20;
                    }
                });
                scene.tweens.add({
                    targets: s, x: x + Phaser.Math.Between(-46, 46),
                    duration: Phaser.Math.Between(2400, 4200),
                    yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
                });
                this.ambient.push(s);
            }
        } else {
            // brasas ascendentes
            for (let i = 0; i < 52; i++) {
                const x = Phaser.Math.Between(0, W);
                const s = scene.add.image(x, Phaser.Math.Between(0, H), 'spark')
                    .setTint(Phaser.Math.RND.pick([NEON.ember, NEON.orange, NEON.yellow]))
                    .setDepth(-43)
                    .setAlpha(Phaser.Math.FloatBetween(0.6, 1))
                    .setScale(Phaser.Math.FloatBetween(0.4, 0.85));
                scene.tweens.add({
                    targets: s, y: -20,
                    duration: Phaser.Math.Between(3400, 7600),
                    repeat: -1,
                    delay: Phaser.Math.Between(0, 4000),
                    onRepeat: function () {
                        s.x = Phaser.Math.Between(0, W);
                        s.y = H + 16;
                    }
                });
                scene.tweens.add({
                    targets: s, x: x + Phaser.Math.Between(-34, 34),
                    duration: Phaser.Math.Between(1800, 3200),
                    yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
                });
                this.ambient.push(s);
            }
        }
    }

    /** Briznas de césped en los bordes (se inclinan con el viento). */
    buildBlades() {
        if (this.id !== 'grass') return;
        const scene = this.scene;
        for (let i = 0; i < 20; i++) {
            let x, y;
            if (i < 8) {
                x = Phaser.Math.Between(6, W - 6);
                y = 8;
            } else if (i < 14) {
                x = Phaser.Math.Between(6, W - 6);
                y = 636;
            } else {
                x = (i % 2 === 0) ? Phaser.Math.Between(3, 8) : Phaser.Math.Between(W - 8, W - 3);
                y = Phaser.Math.Between(150, 500);
            }
            const hgt = Phaser.Math.Between(9, 18);
            const b = scene.add.rectangle(x, y, 3, hgt, lerpColor(NEON.lime, 0x0a2f1e, 0.30), 0.9)
                .setOrigin(0.5, 1)
                .setDepth(-44);
            this.blades.push(b);
        }
    }

    /** Flashes de cámara del público. */
    buildFlashes() {
        const scene = this.scene;
        for (let i = 0; i < 6; i++) {
            const c = scene.add.circle(
                Phaser.Math.Between(60, W - 60),
                Phaser.Math.Between(40, 96),
                5, 0xffffff, 0
            ).setDepth(-53);
            this.flashes.push(c);
            this.scheduleFlash(c, Phaser.Math.Between(600, 4200));
        }
    }

    scheduleFlash(c, delay) {
        const scene = this.scene;
        scene.tweens.add({
            targets: c,
            alpha: { from: 0, to: 0.95 },
            duration: 60, yoyo: true, repeat: -1,
            repeatDelay: Phaser.Math.Between(1800, 5200),
            delay: delay,
            onRepeat: function () {
                c.x = Phaser.Math.Between(60, W - 60);
                c.y = Phaser.Math.Between(38, 96);
            }
        });
    }

    // --------------------------------------------------------
    //  INTERACCIÓN
    // --------------------------------------------------------
    /** Reacción del público al puntuar (salto de fila completa). */
    cheer(intensity) {
        const k = (intensity === undefined) ? 1 : intensity;
        for (let i = 0; i < this.crowdRows.length; i++) {
            const g = this.crowdRows[i];
            this.scene.tweens.killTweensOf(g);
            g.y = 0;
            this.scene.tweens.add({
                targets: g,
                y: -11 * k,
                duration: 150,
                yoyo: true,
                repeat: 1,
                delay: Phaser.Math.Between(0, 170),
                ease: 'Quad.easeOut'
            });
        }
        for (let i = 0; i < this.flashes.length; i++) {
            const c = this.flashes[i];
            if (Math.random() < 0.6) {
                this.scene.tweens.add({
                    targets: c,
                    alpha: { from: 1, to: 0 },
                    duration: 140
                });
            }
        }
    }

    /**
     * Animaciones dependientes del estado.
     * @param {number} dt segundos
     * @param {object} ctx { wind:{x,y}, glare:boolean }
     */
    update(dt, ctx) {
        ctx = ctx || {};

        if (this.id === 'grass') {
            const w = ctx.wind ? (ctx.wind.x / 240) : 0;
            const rot = Phaser.Math.Clamp(w, -1, 1) * 0.55;
            for (let i = 0; i < this.blades.length; i++) {
                this.blades[i].rotation = rot;
            }
        } else if (this.id === 'ice') {
            if (this.glareRect) {
                const target = ctx.glare ? 0.18 : 0;
                this.glareRect.alpha += (target - this.glareRect.alpha) * Math.min(1, dt * 6);
            }
        } else {
            if (this.lavaRect) {
                const t = this.scene.time.now / 1000;
                this.lavaRect.alpha = 0.08 + 0.09 * Math.sin(t * 2.2);
            }
        }
    }

    /** Limpieza explícita. */
    destroy() {
        const scene = this.scene;
        const all = this.crowdRows.concat(this.ambient, this.blades, this.flashes);
        for (let i = 0; i < all.length; i++) {
            scene.tweens.killTweensOf(all[i]);
            all[i].destroy();
        }
        if (this.glareRect) { scene.tweens.killTweensOf(this.glareRect); this.glareRect.destroy(); }
        if (this.lavaRect) { scene.tweens.killTweensOf(this.lavaRect); this.lavaRect.destroy(); }
        this.crowdRows.length = 0;
        this.ambient.length = 0;
        this.blades.length = 0;
        this.flashes.length = 0;
        this.slotRows.length = 0;
    }
}
