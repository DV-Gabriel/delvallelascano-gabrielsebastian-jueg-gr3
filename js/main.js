// ============================================================
//  js/main.js  ·  Configuración de Phaser y arranque
//  SIEMPRE se carga al final (necesita todas las clases).
// ============================================================

const config = {
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    backgroundColor: BG_CSS,
    pixelArt: false,
    roundPixels: true,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 0 },
            debug: false
        }
    },
    scene: [
        BootScene,
        MenuScene,
        StoryScene,
        BracketScene,
        UpgradeScene,
        GameScene,
        PauseScene
    ]
};

// Arranque del juego
const game = new Phaser.Game(config);

// NOTA: no se registra ningún listener global de teclado con preventDefault().
// Phaser descarta los eventos cuyo `defaultPrevented` ya es true, así que un
// listener global en window dejaba ESPACIO y las flechas inservibles.
// La captura de teclas la hace Phaser vía `addCapture` (ver BootScene).
