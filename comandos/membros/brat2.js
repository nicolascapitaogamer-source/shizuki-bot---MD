// !brat2 - brat animado (uma palavra por vez, em loop)
import fs from 'fs';
import { execFile } from 'child_process';

const CORES = ['verde', 'roxo', 'rosa', 'vermelho', 'laranja'];

function ff(args) {
  return new Promise((res, rej) => execFile('ffmpeg', args, (e, so, se) => (e ? rej(new Error(String(se || e.message).slice(-300))) : res())));
}

export default {
  nomes: ["brat2"],
  async executar(__x) {
    const { criarBrat, criarStickerTk, montarMarca, msg, args, sock, from, isGroup, pushName } = Object.assign({}, __x.utils, __x);
    const q = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const partes = [...(args || [])];
    let cor = null;
    if (partes.length && CORES.includes(String(partes[0]).toLowerCase())) cor = String(partes.shift()).toLowerCase();
    const texto = (partes.join(' ') || q?.conversation || q?.extendedTextMessage?.text || '').trim().toLowerCase();

    if (!texto) {
      await sock.sendMessage(from, {
        text: '╭━━━〔 🎞️ 𝐂𝐎𝐌𝐎 𝐔𝐒𝐀𝐑 𝐎 𝐁𝐑𝐀𝐓𝟐 〕━━━╮\n┃\n┃ 🐾 *Uso correto:*\n┃ *!brat2 <texto>*\n┃ *!brat2 <cor> <texto>*\n┃\n┃ 💡 *Exemplos:*\n┃ !brat2 oi bom dia povo\n┃ !brat2 roxo oi gente 😂\n┃\n┃ ✨ A figurinha mostra uma palavra\n┃ por vez e repete em loop.\n┃\n┃ 🎨 *Cores:* verde, roxo, rosa,\n┃ vermelho, laranja\n┃\n┃ ⚠️ Máximo: 12 palavras\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━╯'
      }, { quoted: msg });
      return;
    }
    const palavras = texto.split(/\s+/).filter(Boolean);
    if (texto.length > 200 || palavras.length > 12) {
      await sock.sendMessage(from, { text: '⚠️ Máximo de 12 palavras e 200 caracteres!' }, { quoted: msg });
      return;
    }

    const id = Date.now() + '_' + Math.floor(Math.random() * 1000);
    const arqs = [];
    const lista = `./tmp_b2_${id}.txt`;
    const saida = `./tmp_b2_${id}.webp`;
    try {
      let txt = '';
      for (let i = 0; i < palavras.length; i++) {
        const img = await criarBrat(palavras.slice(0, i + 1).join(' '), cor);
        const f = `tmp_b2_${id}_${i}.jpg`;
        fs.writeFileSync(f, img);
        arqs.push(f);
        const dur = i === palavras.length - 1 ? 0.9 : 0.7;
        txt += `file '${f}'\nduration ${dur}\n`;
      }
      txt += `file '${arqs[arqs.length - 1]}'\n`;
      fs.writeFileSync(lista, txt);

      const base = ['-y', '-f', 'concat', '-safe', '0', '-i', lista];
      const fim = ['-vcodec', 'libwebp', '-lossless', '0', '-compression_level', '4', '-q:v', '45', '-loop', '0', '-an', saida];
      try { await ff([...base, '-fps_mode', 'vfr', ...fim]); }
      catch (e1) { await ff([...base, '-vf', 'fps=10', ...fim]); }

      const fig = await criarStickerTk(fs.readFileSync(saida), true, ...(await montarMarca(sock, from, isGroup, pushName)));
      await sock.sendMessage(from, { sticker: fig }, { quoted: msg });
    } catch (err) {
      console.error('Erro no brat2:', err);
      await sock.sendMessage(from, { text: '❌ Não consegui criar o brat animado.' }, { quoted: msg });
    } finally {
      for (const f of [...arqs, lista, saida]) { try { fs.unlinkSync(f); } catch (e) {} }
    }
  }
};
