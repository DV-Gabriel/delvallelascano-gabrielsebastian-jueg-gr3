# EL APRENDIZ — Ping-Pong Neón

Juego de ping-pong neón narrativo hecho con **Phaser 3.80.1** (copia local incluida).
Sin build step, sin npm, sin módulos ES: **abre `index.html` con doble clic** (`file://`) y juega.

> Naciste sin talento. Tus rivales nacieron con poderes: raquetas gigantes, remates
> congelantes, gemelas que juegan como una. Tú no puedes invocar nada.
> Tu única arma es el **entrenamiento**: cada victoria te hace más rápido.

---

## Cómo jugar

| Acción | Tecla |
|---|---|
| Mover la raqueta | `↑` / `↓` o `W` / `S` |
| **Esprintar** | mantener `SHIFT` mientras te mueves |
| **Devolver** | `ESPACIO` (o clic en la mitad izquierda) |
| Pausa | `P` o `ESC` |
| Continuar en menús | `ENTER` / `ESPACIO` / clic |

### La mecánica central
**La pelota NO rebota en tu raqueta.** Cuando la bola llega a la línea neón
(`x = 118`) tienes que pulsar `ESPACIO`. La calidad depende del momento exacto:

- **¡PERFECTO!** → la devolución sale más fuerte y se dirige al rincón que el rival
  no puede cubrir. Además te devuelve resistencia.
- **¡BIEN!** → devolución normal.
- **FLOJO** → la bola sale lenta y el rival la castiga.
- **¡FALLASTE!** → pulsaste fuera de tiempo (280 ms de penalización).

Tres ayudas visuales te dicen cuándo pulsar:

1. La **línea de contacto** se ilumina cuando la bola se acerca.
2. Un **anillo** se contrae sobre el punto de impacto (se pone dorado en la ventana perfecta).
3. Una **barra de timing** bajo tu raqueta muestra la bola avanzando hacia la zona verde.

---

## Estructura

```
index.html            carga Phaser (local, con respaldo CDN) y los 6 scripts en orden
js/data.js            layout, paleta, ARENAS, CHAPTERS, estadísticas, guardado
js/ui.js              helpers neón: texto, paneles, botones, barras, popups, chispas
js/arena.js           clase Arena: graderíos, público, cancha, ambiente y hazards
js/GameScene.js       la partida (mecánica ESPACIO, rivales, hazards, HUD)
js/scenes.js          BootScene, MenuScene, StoryScene, BracketScene, UpgradeScene, PauseScene
js/main.js            configuración de Phaser + arranque (SIEMPRE el último)
js/phaser.min.js      motor Phaser 3.80.1 vendorizado (permite jugar sin internet)
```

Orden de `<script>` obligatorio: `data → ui → arena → GameScene → scenes → main`.
Todo son scripts clásicos que declaran clases/funciones globales.

### Cero assets externos
Todas las texturas (`paddle`, `ball`, `spark`, `fireball`, `shard`) se generan con
`Graphics.generateTexture` en `BootScene`. El resto se dibuja con `Graphics`,
`Rectangle`, `Arc` y `Text`.

---

## Contenido

### 3 capítulos × 3 partidas = 9 rivales

| Cap. | Torneo | Escenario | Hazard | Rivales |
|---|---|---|---|---|
| 1 | TORNEO DE PRIMAVERA | PRADERA DE NEÓN | **VIENTO** cambiante + ráfagas | TITO TORPE · LOLA RAYO · GEMELAS ECO |
| 2 | COPA GLACIAR | PISTA CONGELADA | **RESBALÓN** (la raqueta patina) | BRUJA ESCARCHA · HUGO HIELO · REINA GLACIAL |
| 3 | TORNEO DEL VOLCÁN | COLISEO DE FUEGO | **BOLAS DE FUEGO + FATIGA ×1.8** | IGNIS · VOLKÁN · CAMPEÓN NOVA |

### Progresión
- Cada **victoria** → `+1 VELOCIDAD` y `+1 Punto de Entrenamiento` (`+2` si es final de capítulo).
- Los PT se gastan en **ENTRENAMIENTO** sobre `VELOCIDAD`, `FUERZA`, `PARRY` o `RESISTENCIA` (máx. 12 cada una).
- Derivados: `velocidad raqueta = 430 + vel·22 px/s`, `potencia = 1.00 + fza·0.07`,
  `ventana perfecta = 34 + par·4 px`, `aguante = 100 + res·12` y `gasto = 1 − res·0.025`
  (con RES al máximo gastas un 30 % menos).

### Sprint
Mantén `SHIFT` mientras te mueves: la raqueta va **2.8× más rápida** (430 → 1204 px/s),
pero el aguante se gasta **14× más rápido**: con la barra llena aguantas ~1.6 s de sprint
seguido (un dash corto cuesta ~19 puntos, un 19 % de la barra). Si la vacías esprintando te
quedas **SIN AIRE** 1.6 s (velocidad ×0.55 y sprint bloqueado). La etiqueta del HUD pasa a
`RESISTENCIA · SPRINT` (azul) o `RESISTENCIA · SIN AIRE` (rojo).

### Guardado
`localStorage` con la clave `aprendiz_neon_v2`:
`{ v, chapter, match, pt, stats, best, completed }`. Si el navegador bloquea el
almacenamiento el juego sigue funcionando en memoria.

---

## Hazards

- **VIENTO (pradera)**: el vector cambia cada 3.8–6.5 s (magnitud 0–240 px/s²) y
  empuja la pelota. Cada ~9 s llega una **RÁFAGA** (×2.2 durante 1.4 s) avisada
  0.6 s antes. El indicador del HUD es una flecha que rota y crece con la fuerza.
- **RESBALÓN (hielo)**: la raqueta usa un modelo de aceleración/fricción con muy
  poca fricción, así que **se desliza**. Cada 8–11 s la pista se vuelve casi
  ingobernable durante 2.5 s (`¡PISTA RESBALADIZA!`).
- **BOLAS DE FUEGO (volcán)**: caen cada 1.5–2.4 s (máx. 3 en pantalla) con sombra
  de aviso. Si te dan: aturdimiento 0.7 s y −18 de resistencia. Si dan a la pelota:
  desvío de ±25° y +8 % de velocidad. Aquí la fatiga se agota ×1.8 y se recupera ×0.6.

---

## Notas técnicas

- Canvas 900 × 640, `Phaser.Scale.FIT` + `CENTER_BOTH`, física `arcade` sin gravedad.
- La pelota solo rebota en los bordes superior/inferior de la cancha:
  `world.setBounds(0, 112, 900, 416)` con `setBoundsCollision(false, false, true, true)`.
- El jugador es un `Image` sin cuerpo físico (se mueve a mano con aceleración/fricción);
  el rival se resuelve con colisión AABB manual, lo que evita tunneling y bloqueos.
- El graderío se dibuja **una sola vez** por partida: un `Graphics` por fila de
  público (~90–110 espectadores) para poder animarlo barato en `cheer()`.
- La estela de la pelota son 14 posiciones redibujadas en un único `Graphics`.
- Las teclas se capturan con `keyboard.addCapture` (nunca con un `preventDefault` global:/n  Phaser descarta los eventos ya marcados como `defaultPrevented`).
- `Imagenes/` contiene los mockups de diseño de los tres escenarios.

## Créditos

Diseño y código: equipo del proyecto *EL APRENDIZ*.
Motor: [Phaser 3](https://phaser.io/).
