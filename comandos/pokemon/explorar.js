import fs from 'fs';

const ARQ = './pokemon_economia.json';
const CD = 30 * 60 * 1000;

function ler() {
  try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch { return {}; }
}
function gravar(d) { fs.writeFileSync(ARQ, JSON.stringify(d, null, 2)); }

const LOCAIS = [
  { nome: 'Floresta de Viridian', emoji: '🌲', min: 20, max: 60 },
  { nome: 'Caverna Escura', emoji: '🕳️', min: 30, max: 90 },
  { nome: 'Praia de Cinnabar', emoji: '🏖️', min: 25, max: 70 },
  { nome: 'Montanha Lunar', emoji: '⛰️', min: 40, max: 120 }
];

export default {
  nomes: ["explorar", "explore"],
  async executar(__x) {
    const { pokeUser, salvarPokeUser, sock, from, msg, sender } = Object.assign({}, __x.utils, __x);
    const resp = t => sock.sendMessage(from, { text: t }, { quoted: msg });

    const eco = ler();
    const e = eco[sender] || {};
    const agora = Date.now();
    const passou = agora - (e.ultimoExplorar || 0);

    if (passou < CD) {
      const min = Math.ceil((CD - passou) / 60000);
      return resp(`⏳ Você está cansado de explorar!\nDescanse mais *${min} min*.`);
    }

    const local = LOCAIS[Math.floor(Math.random() * LOCAIS.length)];
    const ganho = local.min + Math.floor(Math.random() * (local.max - local.min + 1));

    const u = pokeUser(sender);
    u.pokecoins = (u.pokecoins || 0) + ganho;

    let extra = '';
    if (Math.random() < 0.2) {
      u.cosmeticos = u.cosmeticos || {};
      u.cosmeticos.berry = (u.cosmeticos.berry || 0) + 1;
      extra = '\n┃ 🍓 *Item achado:* 1 Berry!';
    }
    salvarPokeUser(sender, u);

    e.ultimoExplorar = agora;
    eco[sender] = e;
    gravar(eco);

    return resp(`╭━━━〔 🧭 𝐄𝐗𝐏𝐋𝐎𝐑𝐀𝐂̧𝐀̃𝐎 〕━━━╮
┃
┃ ${local.emoji} *Local:* ${local.nome}
┃ 💰 *Você achou:* ${ganho} PokéCoins${extra}
┃
┃ ⏳ _Próxima exploração em 30 min._
┃
╰━━━━━━━━━━━━━━━━━━━━━━╯`);
  }
};
