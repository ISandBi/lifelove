# Prototipo web de MISTLETOE

Dos personas en el mismo apartamento, cada una con su cámara, desde el navegador. Gratis: Node + three.js.

```bash
cd game/web-prototype
npm install
npm start                 # http://localhost:8080
```

Abre `http://localhost:8080/?room=demo` en **dos pestañas** (o dos navegadores). Moverse: WASD o flechas. `E`: usar la lámpara (hay que estar cerca).

```bash
npm test                  # prueba del servidor (sin navegador)
```

Para jugar con otra persona fuera de tu red hace falta publicar el servidor (aún sin decidir dónde; ver documentación).

## Cómo está hecho
- `world.js`: reglas del mundo. El cliente pide, el servidor decide.
- `server.js`: HTTP estático + WebSocket, salas de 2 personas, 20 actualizaciones por segundo.
- `client/`: escena three.js; la cámara sigue a tu propio personaje.
