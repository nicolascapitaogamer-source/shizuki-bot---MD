import { makeWASocket, useMultiFileAuthState, fetchLatestWaWebVersion, downloadContentFromMessage, DisconnectReason } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import readline from 'readline';
import fs from 'fs';
import path from 'path';

const PASTA_BASE = './gifs';
const NUMERO_DONO = '5519988953961';
if (!fs.existsSync(PASTA_BASE)) fs.mkdirSync(PASTA_BASE, { recursive: true });

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const perguntar = (txt) => new Promise((res) => rl.question(txt, res));

async function main() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_capturador');
  const { version } = await fetchLatestWaWebVersion();
  const sock = makeWASocket({ version, logger: pino({ level: 'silent' }), auth: state, browser: ['Mac OS', 'Chrome', '20.0.04'], connectTimeoutMs: 60000, defaultQueryTimeoutMs: 60000 });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async (u) => {
    const { connection, lastDisconnect, qr } = u;
    if (qr && !sock.authState.creds.registered) {
      try {
        const num = await perguntar('Digite seu numero com DDD (ex: 554791023047): ');
        const numLimpo = num.replace(/[^0-9]/g, '');
        const code = await sock.requestPairingCode(numLimpo);
        console.log('============================');
        console.log(' SEU PROJETO: ' + code);
        console.log('============================');
      } catch (err) {
        console.error('Erro ao pedir codigo:', err.message);
        try { sock.end(undefined); } catch (e) {}
        setTimeout(() => main(), 5000);
        return;
      }
    }
    if (connection === 'open') {
      console.log('CAPTURADOR ONLINE!');
      console.log('Manda o video/imagem no PV com a legenda (ex: beijo)');
    }
    if (connection === 'close') {
      const shouldReconnect = (lastDisconnect?.error instanceof Boom) ? lastDisconnect.error.output?.statusCode !== DisconnectReason.loggedOut : true;
      if (shouldReconnect) { setTimeout(() => main(), 2000); } else { process.exit(1); }
    }
  });
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;
      const from = msg.key.remoteJid;
      if (from.endsWith('@g.us')) continue;
      let caption = (msg.message.videoMessage?.caption || msg.message.imageMessage?.caption || msg.message.documentMessage?.caption || msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim().toLowerCase();
      caption = caption.replace(/[^a-z0-9_]/g, '');
      if (!caption) {
        await sock.sendMessage(from, { text: 'Atencao! Manda a figurinha com a legenda (ex: beijo)' });
        continue;
      }
      const msgAny = msg.message;
      let tipo = null; let conteudo = null; let ext = 'mp4';
      if (msgAny.videoMessage) { tipo = 'video'; conteudo = msgAny.videoMessage; ext = 'mp4'; }
      else if (msgAny.imageMessage) { tipo = 'image'; conteudo = msgAny.imageMessage; ext = 'gif'; }
      else if (msgAny.documentMessage) {
        const mime = msgAny.documentMessage.mimetype || '';
        if (mime === 'image/gif') { tipo = 'document'; conteudo = msgAny.documentMessage; ext = 'gif'; }
        else if (mime.startsWith('video/')) { tipo = 'document'; conteudo = msgAny.documentMessage; ext = 'mp4'; }
      }
      if (!tipo) {
        await sock.sendMessage(from, { text: 'Erro! Manda video, imagem ou GIF para eu salvar.' });
        continue;
      }
      try {
        const stream = await downloadContentFromMessage(conteudo, tipo);
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        const pastaComando = path.join(PASTA_BASE, caption);
        if (!fs.existsSync(pastaComando)) fs.mkdirSync(pastaComando, { recursive: true });
        let n = 1; let nomeArq;
        do { nomeArq = path.join(pastaComando, caption + n + '.' + ext); n++; } while (fs.existsSync(nomeArq));
        fs.writeFileSync(nomeArq, buffer);
        const total = fs.readdirSync(pastaComando).length;
        console.log('Salvo: ' + nomeArq);
        await sock.sendMessage(from, { text: 'Salvo: ' + path.basename(nomeArq) + ' (Total: ' + total + ')' });
      } catch (e) {
        console.error('Erro ao baixar:', e.message);
        await sock.sendMessage(from, { text: 'Erro ao*salvar: ' + e.message });
      }
    }
  });
}
main();
