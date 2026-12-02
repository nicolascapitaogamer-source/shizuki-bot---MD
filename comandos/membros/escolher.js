import { enviarTurno } from '../../escola_pokemon/batalha_pvp.js';

function achar(time, termo) {
  if (/^\d+$/.test(termo)) return time[parseInt(termo, 10) - 1];
  return time.find(p => p.nome.toLowerCase() === termo) || time.find(p => p.nome.toLowerCase().startsWith(termo));
}

export default {
  nomes: ["escolher"],
  async executar(__x) {
    const { pokeBatalhaDB, chaveBatalha, pokeUser, salvarPokeBatalha, emojiRaridade, isGroup, from, sock, msg, args, sender } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return
    const db = pokeBatalhaDB();
    const bt = db[chaveBatalha(from)];
    if (!bt) { await sock.sendMessage(from, { text: '❌ Nenhuma batalha aguardando escolha!' }, { quoted: msg }); return }

    const termo = args.join(' ').trim().toLowerCase();
    if (!termo) { await sock.sendMessage(from, { text: '⚠️ Diga o pokémon! Ex: !escolher pikachu ou !escolher 2' }, { quoted: msg }); return }

    const u1 = pokeUser(bt.j1);
    const u2 = pokeUser(bt.j2);

    if (bt.fase === 'escolha1' && sender === bt.j1) {
      const poke = achar(u1.time, termo);
      if (!poke) { await sock.sendMessage(from, { text: '❌ Você não tem esse pokémon!' }, { quoted: msg }); return }
      if (poke.hp <= 0) { await sock.sendMessage(from, { text: `💀 *${poke.nome}* está desmaiado! Escolha outro.` }, { quoted: msg }); return }
      bt.p1 = { ...poke, emo: emojiRaridade(poke.raridade) };
      bt.fase = 'escolha2';
      salvarPokeBatalha(db);

      const lista2 = u2.time.map((p, i) => `┃ ${i + 1}. ${emojiRaridade(p.raridade)} ${p.nome} (Nv.${p.nivel}) ❤️ ${p.hpMax}`).join('\n');
      await sock.sendMessage(from, {
        text: `╭━━━〔 ⚔️ 𝐄𝐒𝐂𝐎𝐋𝐇𝐀 〕━━━╮\n┃\n` +
              `┃ ✅ @${bt.j1.split('@')[0]} escolheu ${bt.p1.emo} *${poke.nome}*!\n┃\n` +
              `┃ 🎒 *@${bt.j2.split('@')[0]}, sua vez de escolher:*\n┃\n${lista2}\n┃\n` +
              `┃ 💡 Use: *!escolher <nome ou número>*\n┃\n` +
              `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`,
        mentions: [bt.j1, bt.j2]
      }, { quoted: msg });
    } else if (bt.fase === 'escolha2' && sender === bt.j2) {
      const poke = achar(u2.time, termo);
      if (!poke) { await sock.sendMessage(from, { text: '❌ Você não tem esse pokémon!' }, { quoted: msg }); return }
      if (poke.hp <= 0) { await sock.sendMessage(from, { text: `💀 *${poke.nome}* está desmaiado! Escolha outro.` }, { quoted: msg }); return }
      bt.p2 = { ...poke, emo: emojiRaridade(poke.raridade) };
      bt.fase = 'luta';
      bt.vez = 1;
      bt.turno = 1;
      bt.defendendo = {};

      const intro = `╭━━━〔 🔥 𝐁𝐀𝐓𝐀𝐋𝐇𝐀 𝐈𝐍𝐈𝐂𝐈𝐀𝐃𝐀 〕━━━╮\n┃\n` +
                    `┃ ⚡ @${bt.j1.split('@')[0]} 🆚 @${bt.j2.split('@')[0]}\n` +
                    `┃ ${bt.p1.emo} ${bt.p1.nome} 🆚 ${bt.p2.emo} ${bt.p2.nome}\n┃\n` +
                    `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;
      await enviarTurno(sock, from, bt, intro, msg, () => salvarPokeBatalha(db));
    } else {
      await sock.sendMessage(from, { text: '⏳ Não é sua vez de escolher ou a batalha não está nessa fase!' }, { quoted: msg });
    }
  }
};
