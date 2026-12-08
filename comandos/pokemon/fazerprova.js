import { abrirLista, escolher } from '../../sistemas/prova.js';

export default {
  nomes: ['fazerprova'],
  async executar(__x) {
    const { shizukiUser, salvarShizuki, acharEmprego, SHIZUKI_DATA, isGroup, sender, msg, sock, from, args } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const u = shizukiUser(sender);
    const a = (args || []).join(' ').trim();
    if (a && !/^\d+$/.test(a)) {
      const emp = acharEmprego(a);
      if (!emp) return sock.sendMessage(from, { text: '⚠️ Vaga não encontrada! Use *!fazerprova* pra ver a lista.' }, { quoted: msg });
      return escolher(sock, from, msg, sender, u, emp, salvarShizuki);
    }
    return abrirLista(sock, from, msg, sender, u, SHIZUKI_DATA, parseInt(a) || 1);
  }
};
