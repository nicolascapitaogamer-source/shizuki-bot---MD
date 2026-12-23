import * as BQ from '@whiskeysockets/baileys';
import fs from 'fs';
const F = './shizuki_rgtake.json';
const key = j => String(j || '').split('@')[0].split(':')[0];
const ler = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { return {}; } };

export async function rgtakeCmd(X) {
  const { sock, from, msg, sender, args } = X;
  const dizer = text => sock.sendMessage(from, { text }, { quoted: msg });
  const db = ler(), k = key(sender);
  const nome = args.join(' ').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!nome) {
    return dizer('╭━━━〔 🏷️ 𝐑𝐆𝐓𝐀𝐊𝐄 🏷️ 〕━━━╮\n┃\n┃ 🏷️ Sua marca\n┃ ┗━ *' + (db[k] || 'nenhuma ainda') + '*\n┃\n┃ ✍️ Registrar\n┃ ┗━ *!rgtake seu nome*\n┃\n┃ 🎨 Usar\n┃ ┗━ responda uma figurinha com *T* ou *t*\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯');
  }
  db[k] = nome;
  fs.writeFileSync(F, JSON.stringify(db));
  return dizer('╭━━━〔 🏷️ 𝐌𝐀𝐑𝐂𝐀 𝐒𝐀𝐋𝐕𝐀 🏷️ 〕━━━╮\n┃\n┃ ✨ *' + nome + '*\n┃ ┗━ Sua nova marca\n┃\n┃ 🎨 Responda uma figurinha com\n┃ ┗━ *T* ou *t* pra marcar!\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯');
}

export async function tCmd(X) {
  const { sock, from, msg, sender, downloadContentFromMessage, criarStickerTk, criarSticker } = X;
  const dizer = text => sock.sendMessage(from, { text }, { quoted: msg });
  const marca = ler()[key(sender)];
  if (!marca) return dizer('🏷️ Você ainda não tem marca.\n\nRegistre com: *!rgtake seu nome*');
  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  const fig = (ctx?.quotedMessage || msg.message)?.stickerMessage;
  if (!fig) return dizer('⚠️ Responda uma *figurinha* com *!t* pra colocar a sua marca!');
  try {
    const stream = await downloadContentFromMessage(fig, 'sticker');
    let buf = Buffer.from([]);
    for await (const c of stream) buf = Buffer.concat([buf, c]);
    const anim = fig.isAnimated === true || (buf.length > 16 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.includes(Buffer.from('ANIM')));
    let nova;
    try { nova = await criarStickerTk(buf, anim, marca, ''); }
    catch (e) { nova = await criarSticker(buf, anim, marca, ''); }
    await sock.sendMessage(from, { sticker: nova }, { quoted: msg });
  } catch (e) {
    console.error('Erro no !t:', e.message);
    await dizer('❌ Não consegui processar a figurinha.');
  }
}

export async function tratarT(sock, msg, from, sender, text, stanzaId, deps) {
  if (!/^[Tt]$/.test(String(text || '').trim())) return false;
  const c = msg.message?.extendedTextMessage?.contextInfo;
  if (!c?.quotedMessage?.stickerMessage) return false;
  const dl = BQ.downloadContentFromMessage || BQ.default?.downloadContentFromMessage;
  await tCmd({ sock, from, msg, sender, downloadContentFromMessage: dl, criarStickerTk: deps.criarStickerTk, criarSticker: deps.criarSticker });
  return true;
}
