import fs from 'fs';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { PASTA, arquivo, arquivoFoto } from '../../sistemas/gift.js';

export default {
  nomes: ['gift'],
  async executar(__x) {
    const { sock, from, msg, args, isDono } = Object.assign({}, __x.utils, __x);
    const dizer = (text) => sock.sendMessage(from, { text }, { quoted: msg });
    if (!isDono) return dizer('🚫 Só o dono.');
    const cmd = String(args[0] || '').toLowerCase().replace(/^[^\p{L}\p{N}]+/u, '');
    const mod = (globalThis.__comandos || {})[cmd];
    if (!mod) return dizer('⚠️ Marque uma foto ou GIF e mande *!gift minhadupla*\nPra tirar: *!gift minhadupla off*');
    const nomes = mod.nomes || [cmd];
    const apagar = () => nomes.forEach(n => { fs.rmSync(arquivo(n), { force: true }); fs.rmSync(arquivoFoto(n), { force: true }); fs.rmSync('./gifs/' + n, { recursive: true, force: true }); });
    if (String(args[1] || '').toLowerCase() === 'off') {
      apagar();
      return dizer('🗑️ Mídia removida do *!' + cmd + '*');
    }
    const m = msg.message?.ephemeralMessage?.message || msg.message;
    let q = m?.extendedTextMessage?.contextInfo?.quotedMessage;
    q = q?.ephemeralMessage?.message || q;
    const video = m?.videoMessage || q?.videoMessage;
    const foto = m?.imageMessage || q?.imageMessage;
    const midia = video || foto;
    if (!midia) return dizer('⚠️ Marque uma *foto, GIF ou vídeo curto*.');
    if (Number(midia.fileLength || 0) > 8 * 1024 * 1024) return dizer('⚠️ Máximo de 8 MB.');
    const partes = [];
    for await (const p of await downloadContentFromMessage(midia, video ? 'video' : 'image')) partes.push(p);
    fs.mkdirSync(PASTA, { recursive: true });
    const dados = Buffer.concat(partes);
    apagar();
    nomes.forEach(n => fs.writeFileSync(video ? arquivo(n) : arquivoFoto(n), dados));
    return dizer('✅ ' + (video ? 'GIF' : 'Foto') + ' no *!' + cmd + '*');
  }
};
