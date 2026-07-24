/**
 * Servidor de señalización para app de llamadas por datos móviles (WebRTC).
 *
 * Cada teléfono se conecta por WebSocket y se registra con su número de
 * teléfono. El servidor solo intercambia mensajes de control (quién llama
 * a quién, ofertas/respuestas SDP, candidatos ICE). El audio en sí viaja
 * directo entre los dos teléfonos (peer-to-peer) o vía TURN si hace falta,
 * nunca pasa por este servidor.
 *
 * Deploy gratis en Render / Railway / Fly.io, o en un VPS (ej. Oracle Cloud
 * free tier). Solo necesita un puerto HTTP/WS abierto (usa wss:// en
 * producción, detrás de un proxy con TLS).
 */

const express = require('express');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Mapa: número de teléfono (string, normalizado) -> conexión WebSocket
const registeredUsers = new Map();

function normalizePhone(phone) {
  // Deja solo dígitos y el "+" inicial si existe
  return String(phone).trim().replace(/(?!^\+)[^\d]/g, '');
}

function send(ws, obj) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(obj));
  }
}

wss.on('connection', (ws) => {
  ws.phone = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (e) {
      return; // mensaje inválido, se ignora
    }

    switch (msg.type) {
      // El cliente se registra con su número al conectar
      case 'register': {
        const phone = normalizePhone(msg.phone);
        if (!phone) return;
        ws.phone = phone;
        registeredUsers.set(phone, ws);
        send(ws, { type: 'registered', phone });
        console.log(`[registro] ${phone} conectado`);
        break;
      }

      // Iniciar llamada: A llama a B, mandamos oferta SDP
      case 'call': {
        const to = normalizePhone(msg.to);
        const target = registeredUsers.get(to);
        if (!target) {
          send(ws, { type: 'unavailable', to });
          return;
        }
        send(target, {
          type: 'incoming_call',
          from: ws.phone,
          sdp: msg.sdp,
        });
        break;
      }

      // B acepta y manda su respuesta SDP de vuelta a A
      case 'answer': {
        const to = normalizePhone(msg.to);
        const target = registeredUsers.get(to);
        send(target, {
          type: 'call_answered',
          from: ws.phone,
          sdp: msg.sdp,
        });
        break;
      }

      // Intercambio de candidatos ICE en ambos sentidos
      case 'ice_candidate': {
        const to = normalizePhone(msg.to);
        const target = registeredUsers.get(to);
        send(target, {
          type: 'ice_candidate',
          from: ws.phone,
          candidate: msg.candidate,
        });
        break;
      }

      // Colgar o rechazar llamada
      case 'hangup': {
        const to = normalizePhone(msg.to);
        const target = registeredUsers.get(to);
        send(target, { type: 'hangup', from: ws.phone });
        break;
      }

      case 'reject': {
        const to = normalizePhone(msg.to);
        const target = registeredUsers.get(to);
        send(target, { type: 'rejected', from: ws.phone });
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    if (ws.phone) {
      registeredUsers.delete(ws.phone);
      console.log(`[registro] ${ws.phone} desconectado`);
    }
  });
});

app.get('/', (req, res) => {
  res.send(`Servidor de señalización activo. Usuarios conectados: ${registeredUsers.size}`);
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Servidor de señalización escuchando en puerto ${PORT}`);
});
