# Prototipo web de MISTLETOE

Dos personas en el mismo apartamento, cada una con su cámara, desde el navegador. Gratis: Node + three.js.

```bash
cd game/web-prototype
npm install
npm start                 # http://localhost:8080
```

Abre `http://localhost:8080/?room=demo` en **dos pestañas** (o dos navegadores).

- Moverte: WASD o flechas (relativo a la cámara). Arrastrar con el ratón: girar la cámara. Rueda: zoom. `E`: lámpara (hay que estar cerca).
- Si tu PC va lenta, añade `&calidad=baja` (sin brillo ni sombras suaves).
- Si el puerto 8080 está ocupado (Windows PowerShell): `$env:PORT=3000; npm start`.

```bash
npm test                  # prueba del servidor (sin navegador)
```

Para jugar con otra persona fuera de tu red hace falta publicar el servidor (aún sin decidir dónde; ver documentación).

## Cómo está hecho
- `world.js`: reglas del mundo. El cliente pide, el servidor decide.
- `server.js`: HTTP estático + WebSocket, salas de 2 personas, 20 actualizaciones por segundo.
- `client/layout.js`: distribución del apartamento; la usan el servidor (colisiones con los muebles) y el cliente (dibujo).
- `client/main.js`: escena three.js con materiales PBR, luz de luna con sombras, chimenea y velas con parpadeo, árbol con luces, nieve y brillo (bloom). Todo procedural: no usa archivos de arte externos.
