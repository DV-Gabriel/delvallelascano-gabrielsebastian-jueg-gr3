// ============================================================
//  js/ui.js  ·  Helpers visuales neón reutilizables
//  Texto, paneles, botones, barras, popups, partículas y flashes.
//  Todo con Graphics / Rectangle / Text: cero assets externos.
// ============================================================

/** Convierte un entero de color a cadena CSS '#rrggbb'. */
function toCss(c) {
    return '#' + ((c >>> 0) & 0xffffff).toString(16).padStart(6, '0');
}

/** Interpola dos colores enteros (0xRRGGBB). */
function lerpColor(a, b, t) {
    const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    const r = Math.round(ar + (br - ar) * t);
    const g = Math.round(ag + (bg - ag) * t);
    const bl = Math.round(ab + (bb - ab) * t);
    return (r << 16) | (g << 8) | bl;
}

/** Oscurece (f < 1) o aclara (f > 1) un color. */
function shade(c, f) {
    const r = Math.min(255, Math.round(((c >> 16) & 255) * f));
    const g = Math.min(255, Math.round(((c >> 8) & 255) * f));
    const b = Math.min(255, Math.round((c & 255) * f));
    return (r << 16) | (g << 8) | b;
}

/** Añade glow de post-proceso si el renderer lo soporta (WebGL). */
function addGlow(obj, color, strength) {
    if (obj && obj.preFX && typeof obj.preFX.addGlow === 'function') {
        try {
            obj.preFX.addGlow(color, strength === undefined ? 4 : strength, 0, false, 0.1, 16);
        } catch (e) {
            /* sin FX */
        }
    }
    return obj;
}

/**
 * Texto neón con sombra del mismo color (efecto glow).
 * @param {Phaser.Scene} scene
 * @param {number} x
 * @param {number} y
 * @param {string} str
 * @param {number} size  tamaño en px
 * @param {number} color color entero
 * @param {object} [extra] overrides de estilo Phaser
 * @returns {Phaser.GameObjects.Text}
 */
function neonText(scene, x, y, str, size, color, extra) {
    const base = {
        fontFamily: FONT,
        fontSize: size + 'px',
        fontStyle: 'bold',
        color: toCss(color),
        shadow: { offsetX: 0, offsetY: 0, color: toCss(color), blur: 12, stroke: true, fill: true }
    };
    return scene.add.text(x, y, str, Object.assign(base, extra || {}));
}

/** Texto sin glow (para textos largos y secundarios). */
function plainText(scene, x, y, str, size, color, extra) {
    const base = {
        fontFamily: FONT,
        fontSize: size + 'px',
        color: toCss(color)
    };
    return scene.add.text(x, y, str, Object.assign(base, extra || {}));
}

/**
 * Panel rectangular con borde neón de 3 capas. Devuelve un Container
 * centrado en (x, y) para que el depth se aplique a todas las capas.
 */
function neonPanel(scene, x, y, w, h, color, opts) {
    opts = opts || {};
    const c = scene.add.container(x, y);
    const fill = (opts.fill === undefined) ? NEON.panel : opts.fill;
    const fa = (opts.fillAlpha === undefined) ? 0.88 : opts.fillAlpha;

    if (opts.solid !== false) {
        c.add(scene.add.rectangle(0, 0, w, h, fill, fa));
    }
    c.add(scene.add.rectangle(0, 0, w, h).setStrokeStyle(12, color, 0.10));
    c.add(scene.add.rectangle(0, 0, w, h).setStrokeStyle(5, color, 0.22));
    c.add(scene.add.rectangle(0, 0, w, h).setStrokeStyle(2, color, 1));

    if (opts.depth !== undefined) c.setDepth(opts.depth);
    c.panelW = w;
    c.panelH = h;
    return c;
}

/** Marco neón sin relleno (3 capas), centrado en (x, y). */
function neonFrame(scene, x, y, w, h, color) {
    scene.add.rectangle(x, y, w, h).setStrokeStyle(12, color, 0.10);
    scene.add.rectangle(x, y, w, h).setStrokeStyle(5, color, 0.22);
    return scene.add.rectangle(x, y, w, h).setStrokeStyle(2, color, 1);
}

/**
 * Botón neón interactivo. Devuelve un Container con .bg / .txt /
 * .setEnabled(bool) / .setText(str) / .setDepth().
 */
function makeButton(scene, x, y, label, onClick, w, h, color, opts) {
    opts = opts || {};
    w = w || 300;
    h = h || 54;
    color = (color === undefined) ? NEON.cyan : color;

    const c = scene.add.container(x, y);
    const glow = scene.add.rectangle(0, 0, w, h).setStrokeStyle(12, color, 0.10);
    const bg = scene.add.rectangle(0, 0, w, h, NEON.panel, 0.95).setStrokeStyle(3, color);
    bg.setInteractive({ useHandCursor: true });
    const txt = neonText(scene, 0, 0, label, opts.fontSize || 22, color).setOrigin(0.5);

    c.add([glow, bg, txt]);

    c.enabled = true;
    c.bg = bg;
    c.txt = txt;
    c.baseColor = color;

    bg.on('pointerover', function () {
        if (!c.enabled) return;
        bg.setFillStyle(color, 0.30);
        c.setScale(1.035);
    });
    bg.on('pointerout', function () {
        if (!c.enabled) return;
        bg.setFillStyle(NEON.panel, 0.95);
        c.setScale(1);
    });
    bg.on('pointerdown', function () {
        if (!c.enabled) return;
        c.setScale(1);
        onClick();
    });

    c.setEnabled = function (on) {
        c.enabled = !!on;
        if (bg.input) bg.input.enabled = !!on;
        c.setAlpha(on ? 1 : 0.32);
        return c;
    };
    c.setText = function (s) {
        txt.setText(s);
        return c;
    };
    c.setAccent = function (col) {
        c.baseColor = col;
        bg.setStrokeStyle(3, col);
        txt.setColor(toCss(col));
        return c;
    };

    if (opts.depth !== undefined) c.setDepth(opts.depth);
    return c;
}

/**
 * Barra de progreso neón horizontal.
 * Devuelve un Container con .setValue(0..1, colorOpcional).
 */
function neonBar(scene, x, y, w, h, color) {
    const c = scene.add.container(x, y);
    const glow = scene.add.rectangle(0, 0, w, h).setOrigin(0, 0).setStrokeStyle(6, color, 0.12);
    const bg = scene.add.rectangle(0, 0, w, h, 0x05050f, 0.80).setOrigin(0, 0).setStrokeStyle(1, color, 0.45);
    const fill = scene.add.rectangle(0, 0, w, h, color, 1).setOrigin(0, 0);

    c.add([glow, bg, fill]);
    c.barW = w;
    c.barH = h;
    c.fillRect = fill;

    c.setValue = function (v, col) {
        const p = Phaser.Math.Clamp(v, 0, 1);
        fill.scaleX = Math.max(0.0001, p);
        if (col !== undefined) {
            fill.setFillStyle(col, 1);
            glow.setStrokeStyle(6, col, 0.12);
        }
        return c;
    };
    return c;
}

/** Popup de texto flotante que sube y se desvanece. */
function popupText(scene, x, y, msg, color, size, opts) {
    opts = opts || {};
    const t = neonText(scene, x, y, msg, size || 22, color).setOrigin(0.5);
    t.setDepth(opts.depth === undefined ? 62 : opts.depth);
    const rise = opts.rise === undefined ? 56 : opts.rise;
    const dur = opts.duration === undefined ? 900 : opts.duration;
    scene.tweens.add({
        targets: t,
        y: y - rise,
        alpha: 0,
        duration: dur,
        ease: 'Cubic.easeOut',
        onComplete: function () { t.destroy(); }
    });
    return t;
}

/** Explosión de chispas (6-12 sprites con tween, se autodestruyen). */
function sparkBurst(scene, x, y, color, count, opts) {
    opts = opts || {};
    const n = count || 8;
    const tex = opts.texture || 'spark';
    for (let i = 0; i < n; i++) {
        const s = scene.add.image(x, y, tex);
        s.setTint(color);
        s.setDepth(opts.depth === undefined ? 56 : opts.depth);
        s.setScale(Phaser.Math.FloatBetween(0.45, 1.15));
        const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const d = Phaser.Math.Between(24, 82);
        scene.tweens.add({
            targets: s,
            x: x + Math.cos(a) * d,
            y: y + Math.sin(a) * d,
            alpha: 0,
            scale: 0.08,
            duration: Phaser.Math.Between(280, 540),
            ease: 'Quad.easeOut',
            onComplete: function () { s.destroy(); }
        });
    }
}

/** Flash de pantalla completo de un color (breve). */
function screenFlash(scene, color, alpha, duration) {
    const r = scene.add.rectangle(W / 2, H / 2, W, H, color, alpha === undefined ? 0.30 : alpha);
    r.setDepth(95);
    scene.tweens.add({
        targets: r,
        alpha: 0,
        duration: duration === undefined ? 220 : duration,
        onComplete: function () { r.destroy(); }
    });
    return r;
}

/** Línea horizontal decorativa con degradado simulado. Devuelve la capa fina. */
function neonDivider(scene, x, y, w, color) {
    scene.add.rectangle(x, y, w, 3, color, 0.12);
    return scene.add.rectangle(x, y, w, 1, color, 0.55);
}

/** Icono de hazard dibujado con Graphics (viento / escarcha / llama). */
function drawHazardIcon(scene, x, y, kind, color, scale) {
    const s = scale || 1;
    const g = scene.add.graphics({ x: x, y: y });
    g.setScale(s);

    if (kind === 'wind') {
        g.lineStyle(2, color, 0.95);
        g.beginPath();
        g.moveTo(-14, -5);
        g.lineTo(6, -5);
        g.strokePath();
        g.beginPath();
        g.arc(6, -5, 4, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(120), false);
        g.strokePath();
        g.beginPath();
        g.moveTo(-14, 3);
        g.lineTo(2, 3);
        g.strokePath();
        g.beginPath();
        g.arc(2, 3, 3.5, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(90), false);
        g.strokePath();
    } else if (kind === 'snow') {
        g.lineStyle(2, color, 0.95);
        for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i;
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
            g.strokePath();
        }
        g.fillStyle(color, 0.9);
        g.fillCircle(0, 0, 3);
    } else {
        // llama
        g.fillStyle(color, 0.95);
        g.beginPath();
        g.moveTo(0, -14);
        g.lineTo(7, -2);
        g.lineTo(4, 4);
        g.lineTo(9, 6);
        g.lineTo(0, 14);
        g.lineTo(-9, 6);
        g.lineTo(-4, 2);
        g.lineTo(-7, -3);
        g.closePath();
        g.fillPath();
        g.fillStyle(0xfff200, 0.85);
        g.fillCircle(0, 6, 3.5);
    }
    return g;
}
