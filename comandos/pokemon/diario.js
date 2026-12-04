import fs from 'fs';

const ARQ = './pokemon_economia.json';
const DIA = 24 * 60 * 60 * 1000;

function ler() {
  try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch { return {}; }
}
function gravar(d) { fs.writeFileSync(ARQ, JSON.stringify(d, null, 2)); }

export default {
  nomes: ["diario", "daily"],
  async executar(__x) {
    const { pokeUser, salvarPokeUser, sock, from, msg, sender } = Object.assign({}, __x.utils, __x);
    const resp = t => sock.sendMessage(from, { text: t }, { quoted: msg });

    const eco = ler();
    const e = eco[sender] || { ultimoDiario: 0, streak: 0 };
    const agora = Date.now();
    const passou = agora - e.ultimoDiario;

    if (passou < DIA) {
      const falta = DIA - passou;
      const h = Math.floor(falta / 3600000);
      const m = Math.floor((falta % 3600000) / 60000);
      return resp(`⏳ Você já pegou o diário hoje!\nVolte em *${h}h ${m}min*.`);
    }

    // passou de 48h = perdeu a sequência
    e.streak = (passou < DIA * 2 && e.ultimoDiario) ? Math.min(e.streak + 1, 30) : 1;
    e.ultimoDiario = agora;

    const base = 100;
    const bonus = (e.streak - 1) * 20;
    const total = base + bonus;

    const u = pokeUser(sender);
    u.pokecoins = (u.pokecoins || 0) + total;
    salvarPokeUser(sender, u);

    eco[sender] = e;
    gravar(eco);

    return resp(`╭━━━〔 🎁 𝐃𝐈𝐀́𝐑𝐈𝐎 〕━━━╮
┃
┃ 💰 *Base:* ${base} PokéCoins
┃ 🔥 *Sequência:* ${e.streak} dia(s)
┃ ➕ *Bônus:* ${bonus} PokéCoins
┃
┃ ✅ *Total:* +${total} PokéCoins
┃
┃ 💡 _Volte em 24h pra manter a sequência._
┃
╰━━━━━━━━━━━━━━━━━━━━━╯`);
  }
};
