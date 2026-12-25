# Vigilia de Sal

RPG de fantasía oscura por turnos, con personajes ilustrados en 2D. Diez guardianes separan al último peregrino del trono del eclipse.

**[Jugar en el navegador](https://emmanuel-jaime.github.io/vigilia-de-sal/)**

También podés descargar index.html y abrirlo sin conexión. Elegí una clase y usá los botones o las teclas 1 a 5. Leé la intención rival antes de actuar. Si caés, el viaje empieza de nuevo. La partida se guarda sola en el navegador; para empezar otra, usá «Abandonar partida» dentro de «Cómo jugar».

**Clases.** Cada una tiene cuatro habilidades propias: golpe, defensa, técnica (1 de furia) y especial (2 de furia). El Verdugo es la excepción: su técnica cuesta vida y da furia.

**Mapa.** Antes de cada guardián hay dos paradas y vos elegís el camino. El mapa se arma al azar en cada partida:

| Parada | Probabilidad base | Qué hay |
| --- | --- | --- |
| Pelea | 30% | Un peregrino caído; suelta sal y, a veces, un frasco o un objeto |
| Evento | 30% | Uno de siete lugares; 1 de cada 5 veces es una emboscada |
| Hoguera | 13% | Curarse o afilar el arma |
| Mercader | 15% | Se paga con sal; como mucho uno por tramo; trae dos objetos |
| Cofre | 12% | Sal o un objeto, con riesgo |

En el primer tramo no hay hogueras ni mercaderes. Cada opción muestra sus probabilidades antes de elegir, y fuera de combate la vida nunca baja de 1.

**Objetos.** Hay quince, cinco por espacio: arma, armadura y amuleto. Salen de cofres, caídos, eventos, el mercader y tres de los guardianes. Se lleva uno de cada tipo; al cambiarlo, el anterior se vende. Tocá sus dibujos en la parte de abajo para ver qué hace cada uno.

Los personajes, emblemas y escenarios son dibujos hechos por código. `tinta()` les da el acabado: pocos tonos planos, borde tembloroso y sombras que se funden con el fondo negro. No requiere dependencias externas para jugar.

Se puede jugar entero con teclado y lector de pantalla. Si el sistema tiene activada la opción de reducir movimiento, la escena queda quieta.

## Desarrollo

Cada personaje es una función de `FIG` en index.html, dibujada en una caja de 700 × 900 y mirando a la derecha. `POSE` vale 1 cuando ataca. Los modelos 3D anteriores, con su archivo de Blender, están en el historial, en el commit `2506afb`.

El camino, los eventos y sus probabilidades están en `kinds`, `AMBUSH` y `places`; las habilidades, en `skills` y `play()`; los objetos, en `objects`, con su dibujo en `RELICS` (`obj-` más su id). El azar sale de una semilla guardada con la partida, así que recargar no cambia un resultado.

Para comprobar las rutas de victoria y derrota, las habilidades de clases y guardianes, el mapa, las probabilidades de cada evento, los objetos, las recompensas y el guardado en una instalación de Node.js, ejecutá `node test.cjs`. GitHub también las corre solo con cada cambio.
