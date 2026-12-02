export default {
  nomes: ["batalhapokemon"],
  async executar(__x) {
    const { pokeUser, pokeBatalhaDB, chaveBatalha, salvarPokeBatalha, emojiRaridade, isGroup, sock, from, msg, sender } = Object.assign({}, __x.utils, __x);
    if (!isGroup) { await sock.sendMessage(from, { text: '❌ Só em grupos!' }, { quoted: msg }); return }
    const ctx = msg.message.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0];

    if (!alvo) { await sock.sendMessage(from, { text: '⚠️ Marque alguém! Ex: !batalhapokemon @pessoa' }, { quoted: msg }); return }
    if (alvo === sender) { await sock.sendMessage(from, { text: '🤨 Você não pode batalhar consigo mesmo!' }, { quoted: msg }); return }

    const u1 = pokeUser(sender);
    const u2 = pokeUser(alvo);
    if (u1.time.length === 0) { await sock.sendMessage(from, { text: '❌ Você não tem pokémons!' }, { quoted: msg }); return }
    if (u2.time.length === 0) { await sock.sendMessage(from, { text: '❌ Essa pessoa não tem pokémons!' }, { quoted: msg }); return }

    const db = pokeBatalhaDB();
    const atual = db[chaveBatalha(from)];
    if (atual && Date.now() - (atual.inicio || 0) < 15 * 60 * 1000) {
      await sock.sendMessage(from, { text: '⚠️ Já tem uma batalha rolando neste grupo!\n💡 Quem está nela pode usar *!desistir*.' }, { quoted: msg });
      return
    }
    db[chaveBatalha(from)] = { j1: sender, j2: alvo, p1: null, p2: null, fase: 'escolha1', inicio: Date.now() };
    salvarPokeBatalha(db);

    const lista = u1.time.map((p, i) => `┃ ${i + 1}. ${emojiRaridade(p.raridade)} ${p.nome} (Nv.${p.nivel}) ❤️ ${p.hpMax}`).join('\n');

    await sock.sendMessage(from, {
      text: `╭━━━〔 ⚔️ 𝐃𝐔𝐄𝐋𝐎 𝐏𝐎𝐊𝐄́𝐌𝐎𝐍 〕━━━╮\n┃\n` +
            `┃ 🔥 @${sender.split('@')[0]} desafiou @${alvo.split('@')[0]}!\n┃\n` +
            `┃ 🎒 *@${sender.split('@')[0]}, escolha seu pokémon:*\n┃\n${lista}\n┃\n` +
            `┃ 💡 Use: *!escolher <nome ou número>*\n┃\n` +
            `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`,
      mentions: [sender, alvo]
    }, { quoted: msg });
  }
};
