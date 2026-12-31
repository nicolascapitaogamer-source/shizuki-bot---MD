import fs from 'fs';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { PASTA, arquivo } from '../../sistemas/gift.js';

export default {
  nomes: ['gift'],
  async executar(__x) {
    const { sock, from, msg, args, isDono } = Object.assign({}, __x.utils, __x);
    const dizer = (text) => sock.sendMessage(from, { text }, { quoted: msg });
    if (!isDono) return dizer('🚫 Só o dono.');
    const cmd = String(args[0] || '').toLowerCase().replace(/^[^\p{L}\p{N}]+/u, '');
    const mod = (globalThis.__comandos || {})[cmd];
    if (!mod) return dizer('⚠️ Use: marque um GIF e mande *!gift minhadupla*\nPra tirar: *!gift minhadupla off*');
    const nomes = mod.nomes || [cmd];
    if (String(args[1] || '').toLowerCase() === 'off') {
      nomes.forEach(n => fs.rmSync(arquivo(n), { force: true }));
      return dizer('🗑️ GIF removido do *!' + cmd + '*');
    }
    const m = msg.message?.ephemeralMessage?.message || msg.message;
    let q = m?.extendedTextMessage?.contextInfo?.quotedMessage;
    q = q?.ephemeralMessage?.message || q;
    const video = m?.videoMessage || q?.videoMessage;
    if (!video) return dizer('⚠️ Marque um *GIF ou vídeo curto*.');
    if (Number(video.fileLength || 0) > 8 * 1024 * 1024) return dizer('⚠️ Máximo de 8 MB.');
    const partes = [];
    for await (const p of await downloadContentFromMessage(video, 'video')) partes.push(p);
    fs.mkdirSync(PASTA, { recursive: true });
    const dados = Buffer.concat(partes);
    nomes.forEach(n => fs.writeFileSync(arquivo(n), dados));
    return dizer('✅ GIF colocado no *!' + cmd + '*');
  }
};
