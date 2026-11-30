export default {
  nomes: ["ia", "shizuki"],
  async executar(__x) {
    const { chamarGroq, args, sock, from, msg, carregarJSON, salvarJSON, isGroup } = Object.assign({}, __x.utils, __x);

    const primeiro = (args[0] || '').toLowerCase();

    if (isGroup && (primeiro === 'on' || primeiro === 'off')) {
      const db = carregarJSON('./ia_chat.json') || {};
      db[from] = (primeiro === 'on');
      salvarJSON('./ia_chat.json', db);
      await sock.sendMessage(from, {
        text: primeiro === 'on'
          ? '╭━━━〔 🌸 𝐈𝐀 𝐀𝐓𝐈𝐕𝐀𝐃𝐀 🌸 〕━━━╮\n┃\n┃ ✅ A Shizuki volta a responder\n┃    sempre que for mencionada!\n┃\n╰━━━━━━━━━━━━━━━━━━━╯\n\n🌸 Shizuki Bot - MD 🌸'
          : '╭━━━〔 🔒 𝐈𝐀 𝐃𝐄𝐒𝐀𝐓𝐈𝐕𝐀𝐃𝐀 🔒 〕━━━╮\n┃\n┃ 💤 A Shizuki não vai mais responder\n┃    sozinha quando mencionada.\n┃ 💡 Use *!ia <texto>* normalmente.\n┃\n╰━━━━━━━━━━━━━━━━━━━╯\n\n🌸 Shizuki Bot - MD 🌸'
      }, { quoted: msg });
      return;
    }

    const textoIA = args.join(' ').trim();

    if (!textoIA) {
      await sock.sendMessage(from, {
        text: '╭━━━〔 🌸 𝐈𝐍𝐓𝐄𝐋𝐈𝐆𝐄̂𝐍𝐂𝐈𝐀 𝐀𝐑𝐓𝐈𝐅𝐈𝐂𝐈𝐀𝐋 🌸 〕━━━╮\n' +
          '┃\n' +
          '┃ O que você quer que eu faça? 💜\n' +
          '┃\n' +
          '┃ 💬 *Conversar comigo*\n' +
          '┃    !ia oi, tudo bem?\n' +
          '┃\n' +
          '┃ 🗣️ *Me chamar no meio da conversa*\n' +
          '┃    Shizuki, abra o menu\n' +
          '┃    Oi Shizuki, tudo bem?\n' +
          '┃\n' +
          '┃ ⚙️ *Ligar/desligar esse modo*\n' +
          '┃    !ia on\n' +
          '┃    !ia off\n' +
          '┃\n' +
          '╰━━━━━━━━━━━━━━━━━━━╯\n\n' +
          '🌸 Shizuki Bot - MD 🌸'
      }, { quoted: msg });
      return;
    }

    await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } });

    const respostaIA = await chamarGroq(textoIA);

    if (respostaIA) {
      await sock.sendMessage(from, { text: '🌸 *Shizuki:* ' + respostaIA }, { quoted: msg });
    } else {
      await sock.sendMessage(from, { text: '⚠️ Ocorreu um erro ao falar com a IA. Tente novamente mais tarde.' }, { quoted: msg });
    }
  }
};
