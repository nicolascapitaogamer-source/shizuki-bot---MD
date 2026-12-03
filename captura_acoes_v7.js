import { makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, downloadContentFromMessage } from '@whiskeysockets/baileys';
import pino from 'pino';
import fs from 'fs';

const PASTA = './acoes_imagens';
if (!fs.existsSync(PASTA)) fs.mkdirSync(PASTA);

async function iniciar() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_captura');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    auth: state,
    browser: ['Ubuntu', 'Chrome', '20.0.04']
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      if (!msg.message) continue;
      const from = msg.key.remoteJid;
      if (from.endsWith('@g.us')) continue;

      const vid = msg.message.videoMessage;
      const img = msg.message.imageMessage;
      let legenda = '', tipo = '', ext = '';

      if (vid) { legenda = (vid.caption || '').trim().toLowerCase(); tipo = 'video'; ext = 'mp4'; }
      else if (img) { legenda = (img.caption || '').trim().toLowerCase(); tipo = 'image'; ext = 'jpg'; }
      else continue;

      if (!legenda) continue;

      console.log('Recebi:', tipo, 'legenda:', legenda);
      try {
        const stream = await downloadContentFromMessage(vid || img, tipo);
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        const nomeArq = legenda + '.' + ext;
        fs.writeFileSync(PASTA + '/' + nomeArq, buffer);
        console.log('✅ Salvo:', nomeArq);
        await sock.sendMessage(from, { text: '✅ *' + legenda + '* salva!' });
      } catch (e) { console.error('Erro:', e.message); }
    }
  });

  sock.ev.on('connection.update', ({ connection }) => {
    if (connection === 'open') console.log('\n✅ CAPTURADOR CONECTADO!');
    if (connection === 'close') console.log('\n❌ Conexão fechada.');
  });
}
iniciar();
