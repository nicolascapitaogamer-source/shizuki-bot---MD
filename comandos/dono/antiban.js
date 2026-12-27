import { ativar, desativar, getStatus } from '../../sistemas/antiban.js';

export default {
  nomes: ['antiban'],
  async executar(__x) {
    const { sock, from, msg, args, isDono } = Object.assign({}, __x.utils, __x);
    const dizer = (text) => sock.sendMessage(from, { text }, { quoted: msg });
    if (!isDono) return dizer('🚫 Só o dono.');
    const op = String(args[0] || '').toLowerCase();
    if (op === 'on') { ativar(); return dizer('╭━━〔 🛡️ 𝐀𝐍𝐓𝐈-𝐁𝐀𝐍 〕━━╮\n┃ ✅ Ativado\n┃ ⏱️ 2️⃣0️⃣ msgs/min por chat\n┃ ⚠️ Reduz o risco, mas\n┃    não garante\n╰━━━━━━━━━━━━━━╯'); }
    if (op === 'off') { desativar(); return dizer('🔓 Anti-Ban desativado.'); }
    const s = getStatus();
    return dizer('🛡️ *Anti-Ban: ' + (s.ativo ? 'ATIVO' : 'INATIVO') + '*\nPausado: ' + (s.pausado ? s.motivo : 'não') + '\nEnvios no último minuto: ' + s.enviadasUltimoMinuto + '\nRisco: ' + s.risco + '/100\n\nUse: !antiban on | off');
  }
};
