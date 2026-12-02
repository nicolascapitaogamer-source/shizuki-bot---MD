import fs from 'fs';
import { getParceiro } from '../../escola_pokemon/escola_core.js';

const pokePath = './pokemon_users.json';

export default {
  nomes: ["abandonar", "soltar"],
  async executar(__x) {
    const { from, sock, msg, sender } = Object.assign({}, __x.utils, __x);
    const args = __x.args || [];
    const nome = args.join(' ').trim().toLowerCase();

    if (!nome) {
      await sock.sendMessage(from, { text: '❌ Use: *!abandonar <pokémon>*\n💡 Ex: !abandonar Ekans' }, { quoted: msg });
      return;
    }

    let db;
    try { db = JSON.parse(fs.readFileSync(pokePath, 'utf8')); }
    catch (e) { await sock.sendMessage(from, { text: '❌ Erro ao ler seus Pokémon.' }, { quoted: msg }); return; }

    const time = (db[sender] || {}).time || [];
    if (time.length === 0) {
      await sock.sendMessage(from, { text: '⚠️ Você ainda não tem Pokémon!' }, { quoted: msg });
      return;
    }

    const nm = p => (p.nome || p.name || '').toLowerCase();
    let idx = time.findIndex(p => nm(p) === nome);
    if (idx === -1) idx = time.findIndex(p => nm(p).startsWith(nome));
    if (idx === -1) idx = time.findIndex(p => nm(p).includes(nome));
    if (idx === -1) {
      await sock.sendMessage(from, { text: `❌ Você não tem nenhum *${nome}* no seu time.` }, { quoted: msg });
      return;
    }

    const alvo = time[idx];
    const nomeReal = alvo.nome || alvo.name;

    let parceiro = null;
    try { parceiro = await getParceiro(sender); } catch (e) {}
    if (parceiro && parceiro.toLowerCase() === nomeReal.toLowerCase()) {
      await sock.sendMessage(from, { text: `❌ *${nomeReal}* é seu parceiro! Troque de parceiro antes de abandonar.` }, { quoted: msg });
      return;
    }

    time.splice(idx, 1);
    db[sender].time = time;
    fs.writeFileSync(pokePath, JSON.stringify(db, null, 2));

    await sock.sendMessage(from, {
      text: `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃     😢 𝐀𝐁𝐀𝐍𝐃𝐎𝐍𝐎 😢     ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯
┃
┃ Você abandonou *${nomeReal}*...
┃ Ele te olhou uma última vez
┃ e sumiu na floresta. 🌧️
┃
┃ 💔 Ele não é mais seu Pokémon.
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
    }, { quoted: msg });
  }
};
