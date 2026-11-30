export default {
  nomes: ["totalcmd"],
  async executar(__x) {
    const { sock, from, msg } = Object.assign({}, __x.utils, __x);

    const mapa = globalThis.__comandos || {};
    const totalApelidos = Object.keys(mapa).length;
    const arquivosUnicos = new Set(Object.values(mapa).map(c => c.pasta + '|' + (c.nomes ? c.nomes[0] : '')));
    const totalComandos = arquivosUnicos.size;

    await sock.sendMessage(from, {
      text: `╭━━━〔 📊 𝐓𝐎𝐓𝐀𝐋 𝐃𝐄 𝐂𝐎𝐌𝐀𝐍𝐃𝐎𝐒 📊 〕━━━╮\n┃\n┃ 🤖 Comandos únicos: *${totalComandos}*\n┃ 🏷️ Com apelidos: *${totalApelidos}*\n┃\n╰━━━━━━━━━━━━━━━━━━━╯\n\n🌸 Shizuki Bot - MD 🌸`
    }, { quoted: msg });
  }
};
