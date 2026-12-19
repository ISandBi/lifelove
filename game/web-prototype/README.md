# Prototipo web de MISTLETOE

Dos personas en la misma casa (5 habitaciones: sala y cocina, dormitorio, baño, estudio y cine, recibidor), cada una con su cámara, desde el navegador. Gratis: Node + three.js.

```bash
cd game/web-prototype
npm install
npm start                 # http://localhost:8080
```

Abre `http://localhost:8080/?room=demo` en **dos pestañas** (o dos navegadores).

- Moverte: WASD o flechas (relativo a la cámara). Arrastrar con el ratón: girar la cámara. Rueda: zoom. `E`: encender/apagar lo que tengas cerca (lámpara, chimenea, luces del árbol, lámparas del dormitorio, tele, escritorio).
- Si tu PC va lenta, añade `&calidad=baja` (sin brillo ni sombras suaves).
- Si el puerto 8080 está ocupado (Windows PowerShell): `$env:PORT=3000; npm start`.

```bash
npm test                  # prueba del servidor (sin navegador)
```

Para jugar con otra persona fuera de tu red hace falta publicar el servidor (aún sin decidir dónde; ver documentación).

## Cómo está hecho
- `world.js`: reglas del mundo. El cliente pide, el servidor decide.
- `server.js`: HTTP estático + WebSocket, salas de 2 personas, 20 actualizaciones por segundo.
- `client/layout.js`: plano de la casa (muros con puertas y ventanas, muebles, objetos usables); lo usan el servidor (colisiones y `E`) y el cliente (dibujo).
- `client/house.js`: suelos, muros, marcos, cortinas; los muros que tapan al personaje bajan (vista de casa de muñecas).
- `client/rooms.js`: muebles y luces de cada habitación. `client/character.js`: personajes con articulaciones, cara, pelo y animación de caminar. `client/util.js`: ayudas de dibujo.
- `client/main.js`: escena (cielo, nieve, luna, red, cámara) three.js con materiales PBR, luz de luna con sombras, chimenea y velas con parpadeo, árbol con luces, nieve y brillo (bloom). Todo procedural: no usa archivos de arte externos.

## Para pruebas
`?room=` debe tener 4 a 16 letras o números. `?cam=x,y,z,tx,ty,tz` cámara libre, `&fade=0` sin bajar muros, `&encender=tv,desk` fuerza luces encendidas (solo visual).
