# Servidor de señalización

## Probar en local
```
npm install
npm start
```
Queda escuchando en `ws://localhost:8080`.

## Desplegarlo gratis (recomendado: Render)
1. Sube esta carpeta a un repositorio de GitHub.
2. En https://render.com crea un "Web Service" nuevo, conéctalo al repo.
3. Build command: `npm install`  ·  Start command: `npm start`
4. Render te da una URL tipo `https://tu-app.onrender.com`. Tu app Android
   debe conectarse a `wss://tu-app.onrender.com` (wss, no ws, porque Render
   ya da HTTPS/TLS automático).

Alternativas igual de válidas: Railway, Fly.io, o un VPS propio (Oracle
Cloud free tier) corriendo `node index.js` con pm2 y nginx como proxy TLS.

## Notas
- Este servidor NO transporta audio, solo mensajes de control (muy poco
  tráfico). El audio va directo entre los dos teléfonos, o via un servidor
  TURN si la red móvil lo requiere (ver TURN_SETUP.md).
- No hay base de datos: los usuarios están "registrados" mientras tengan
  la app abierta con conexión activa. Es suficiente para llamar entre
  contactos que ya se conocen por su número.
