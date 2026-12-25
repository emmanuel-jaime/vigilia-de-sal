# Vigilia de Sal

RPG de fantasía oscura por turnos, con personajes ilustrados en 2D. Diez guardianes separan al último peregrino del trono del eclipse.

**[Jugar en el navegador](https://emmanuel-jaime.github.io/vigilia-de-sal/)**

También podés descargar index.html y abrirlo sin conexión. Elegí una clase y usá los botones o las teclas 1 a 4. Leé la intención rival antes de actuar. Si caés, el viaje empieza de nuevo. La partida se guarda sola en el navegador; para empezar otra, usá «Abandonar partida» dentro de «Cómo jugar».

Los personajes, emblemas y escenarios son dibujos hechos por código. `tinta()` les da el acabado: pocos tonos planos, borde tembloroso y sombras que se funden con el fondo negro. No requiere dependencias externas para jugar.

Se puede jugar entero con teclado y lector de pantalla. Si el sistema tiene activada la opción de reducir movimiento, la escena queda quieta.

## Desarrollo

Cada personaje es una función de `FIG` en index.html, dibujada en una caja de 700 × 900 y mirando a la derecha. `POSE` vale 1 cuando ataca. Los modelos 3D anteriores, con su archivo de Blender, están en el historial, en el commit `2506afb`.

Para comprobar las rutas de victoria y derrota, las habilidades de clases y guardianes, las recompensas y el guardado en una instalación de Node.js, ejecutá `node test.cjs`. GitHub también las corre solo con cada cambio.
