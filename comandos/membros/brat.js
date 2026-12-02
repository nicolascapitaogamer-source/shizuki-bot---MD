// Gerado de index.js (case 'brat'), com cores e sugestao de uso
export default {
  nomes: ["brat"],
  async executar(__x) {
    const { criarBrat, criarSticker, montarMarca, msg, args, sock, from, isGroup, pushName } = Object.assign({}, __x.utils, __x);
    {
      const CORES = ['verde', 'roxo', 'rosa', 'vermelho', 'laranja'];
      const qBrat = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
      const partes = [...(args || [])];
      let cor = null;
      if (partes.length && CORES.includes(String(partes[0]).toLowerCase())) {
        cor = String(partes.shift()).toLowerCase();
      }
      const textoBrat = (partes.join(' ') || qBrat?.conversation || qBrat?.extendedTextMessage?.text || '').trim().toLowerCase();

      if (!textoBrat) {
        await sock.sendMessage(from, {
          text: '╭━━━〔 🟩 𝐂𝐎𝐌𝐎 𝐔𝐒𝐀𝐑 𝐎 𝐁𝐑𝐀𝐓 〕━━━╮\n┃\n┃ 🐾 *Uso correto:*\n┃ *!brat <texto>*\n┃ *!brat <cor> <texto>*\n┃\n┃ 💡 *Exemplos:*\n┃ !brat oi\n┃ !brat roxo oi gente\n┃ _(ou marque uma mensagem e mande_\n┃ _!brat rosa)_\n┃\n┃ 🎨 *Cores:*\n┃ 🟢 verde\n┃ 🟣 roxo\n┃ 🌸 rosa\n┃ 🔴 vermelho\n┃ 🟠 laranja\n┃\n┃ ⚪ Sem cor: fundo branco\n┃\n┃ 🎞️ *Quer animado?*\n┃ Use *!brat2 <texto>*\n┃ _(uma palavra por vez, em loop)_\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━╯'
        }, { quoted: msg });
        return;
      }

      if (textoBrat.length > 200) {
        await sock.sendMessage(from, { text: '⚠️ O texto pode ter no máximo 200 caracteres!' }, { quoted: msg });
        return;
      }

      try {
        const imgBrat = await criarBrat(textoBrat, cor);
        const figBrat = await criarSticker(imgBrat, false, ...(await montarMarca(sock, from, isGroup, pushName)));
        await sock.sendMessage(from, { sticker: figBrat }, { quoted: msg });
      } catch (err) {
        console.error('Erro ao criar brat:', err);
        await sock.sendMessage(from, { text: '❌ Não consegui criar o brat.' }, { quoted: msg });
      }
    }
  }
};
