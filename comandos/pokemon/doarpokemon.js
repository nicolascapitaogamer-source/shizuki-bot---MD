import { getParceiro } from '../../escola_pokemon/escola_core.js';

const MAX_TIME = 4;

export default {
  nomes: ["doarpokemon", "doar"],
  async executar(__x) {
    const { pokeUser, salvarPokeUser, pokeBatalhaDB, chaveBatalha, isGroup, sock, from, msg, sender } = Object.assign({}, __x.utils, __x);
    const args = __x.args || [];
    const resp = t => sock.sendMessage(from, { text: t }, { quoted: msg });

    if (!isGroup) return resp('❌ Só em grupos!');
    const alvo = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const nome = args.filter(a => !a.startsWith('@')).join(' ').trim().toLowerCase();

    if (!alvo || !nome) return resp('❌ Use: *!doarpokemon @pessoa <pokémon>*\n💡 Ex: !doarpokemon @joao Ekans');
    if (alvo === sender) return resp('🤨 Você não pode doar um Pokémon para si mesmo!');

    const u1 = pokeUser(sender);
    const u2 = pokeUser(alvo);
    if (!u1.time.length) return resp('⚠️ Você ainda não tem Pokémon!');

    const nm = p => (p.nome || p.name || '').toLowerCase();
    let idx = u1.time.findIndex(p => nm(p) === nome);
    if (idx === -1) idx = u1.time.findIndex(p => nm(p).startsWith(nome));
    if (idx === -1) idx = u1.time.findIndex(p => nm(p).includes(nome));
    if (idx === -1) return resp(`❌ Você não tem nenhum *${nome}* no seu time.`);

    const poke = u1.time[idx];
    const nomeReal = poke.nome || poke.name;

    let parceiro = null;
    try { parceiro = await getParceiro(sender); } catch (e) {}
    if (parceiro && parceiro.toLowerCase() === nomeReal.toLowerCase()) {
      return resp(`❌ *${nomeReal}* é seu parceiro! Troque de parceiro antes de doar.`);
    }

    const bt = pokeBatalhaDB()[chaveBatalha(from)];
    if (bt && (bt.j1 === sender || bt.j2 === sender)) {
      return resp('⚔️ Você está numa batalha! Termine ou use *!desistir* antes de doar.');
    }

    if (u2.time.length >= MAX_TIME) {
      return resp(`❌ O time da pessoa está cheio (${u2.time.length}/${MAX_TIME})!`);
    }

    u1.time.splice(idx, 1);
    u2.time.push(poke);
    salvarPokeUser(sender, u1);
    salvarPokeUser(alvo, u2);

    await sock.sendMessage(from, {
      text: `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃     🎁 𝐃𝐎𝐀𝐂̧𝐀̃𝐎 🎁     ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯
┃
┃ 💝 @${sender.split('@')[0]} doou
┃ *${nomeReal}* (Nv.${poke.nivel || 1}) para
┃ @${alvo.split('@')[0]}!
┃
┃ 🐾 Cuide bem dele!
┃
┃ 📦 Seu time: ${u1.time.length}/${MAX_TIME}
┃ 📦 Time dele(a): ${u2.time.length}/${MAX_TIME}
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`,
      mentions: [sender, alvo]
    }, { quoted: msg });
  }
};
