// Gerado de index.js (case 'criador', linha 11054)
export default {
  nomes: ["criador","owner"],
  async executar(__x) {
    const { NUMERO_CRIADOR, sock, from, msg } = Object.assign({}, __x.utils, __x);
    {
// CRIADOR-V2
const d = Object.assign({}, __x.utils, __x);
const bot = d.carregarConfig?.().nomeBot || d.config?.nomeBot || d.CONF?.nomeBot || 'Shizuki Bot - MD';
const linha = '✦ ━━━━━━━━━━━━ ✦';
const texto = linha + '\n  👑 *𝐌𝐄𝐔 𝐂𝐑𝐈𝐀𝐃𝐎𝐑* 👑\n' + linha +
  '\n\n💻 *nick dev*\n╰➤ _Desenvolvedor da Shizuki_' +
  '\n\n📲 *Fale comigo*\n╰➤ https://wa.me/' + NUMERO_CRIADOR +
  '\n\n🤖 *Bot*\n╰➤ ' + bot +
  '\n\n' + linha + '\n  💜 _Feito com carinho_ 💜';
await sock.sendMessage(from, { text: texto }, { quoted: msg });
          return
    }
  }
};
