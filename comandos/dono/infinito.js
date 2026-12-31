import { alternarInfinito } from '../../sistemas/infinito.js';

export default {
  nomes: ['infinitomenucity', 'infinitomenupokemon'],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    const { sock, from, msg, sender, isDono, command } = X;
    const dizer = (text, mentions) => sock.sendMessage(from, { text, mentions }, { quoted: msg });
    if (!isDono) return dizer('🚫 Só o dono.');
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant || sender;
    const poke = String(command).toLowerCase() === 'infinitomenupokemon';
    const u = poke ? X.pokeUser(alvo) : X.shizukiUser(alvo);
    const ligou = alternarInfinito(poke ? 'poke' : 'city', alvo, u);
    (poke ? X.salvarPokeUser : X.salvarShizuki)(alvo, u);
    return dizer('╭━━〔 ♾️ ' + (poke ? '𝐏𝐎𝐊𝐄́𝐌𝐎𝐍' : '𝐌𝐄𝐍𝐔𝐂𝐈𝐓𝐘') + ' 〕━━╮\n┃ 👤 @' + alvo.split('@')[0] + '\n┃ ' + (ligou ? '✅ Infinito ligado' : '🔒 Desligado, saldo antigo voltou') + '\n╰━━━━━━━━━━━━╯', [alvo]);
  }
};
