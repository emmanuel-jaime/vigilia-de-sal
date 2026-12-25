# Vigilia de Sal

RPG de fantasía oscura en 3D por turnos. Diez guardianes separan al último peregrino del trono del eclipse.

**[Jugar en el navegador](https://emmanuel-jaime.github.io/vigilia-de-sal/)**

También podés descargar index.html y abrirlo sin conexión. Elegí una clase, arrastrá sobre la escena para rotar la cámara y usá los botones o las teclas 1 a 4. Leé la intención rival antes de actuar. Si caés, el viaje empieza de nuevo. La partida se guarda sola en el navegador; para empezar otra, usá «Abandonar partida» dentro de «Cómo jugar».

La escena se construye con geometría tridimensional procedural, proyección en perspectiva y sombreado por cara. No requiere dependencias externas para jugar.

Se puede jugar entero con teclado y lector de pantalla. Si el sistema tiene activada la opción de reducir movimiento, la escena queda quieta.

## Desarrollo

El archivo Vigilia.blend contiene las cinco clases y los diez guardianes en tres filas para editar en Blender. Es una copia de las mallas del juego. Modificar esta copia no cambia automáticamente los modelos procedurales de index.html. Para rehacerla después de cambiar los modelos, ejecutá `blender -b --factory-startup -P exportar_blend.py`, que reemplaza el archivo entero.

Para comprobar las rutas de victoria y derrota, las habilidades de clases y guardianes, las recompensas y el guardado en una instalación de Node.js, ejecutá `node test.cjs`. GitHub también las corre solo con cada cambio.
