import { abrirLista, escolher } from '../../sistemas/prova.js';

const nz = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const ALIAS = { policia: 'policial', pm: 'policial', bombeiros: 'bombeiro', ambulancia: 'paramedico', samu: 'paramedico', socorrista: 'paramedico', dev: 'programador', doutor: 'medico', vet: 'veterinario', lixeiro: 'reciclador', faxineiro: 'gari', garcom: 'atendente', chef: 'cozinheiro' };

export default {
  nomes: ['fazerprova'],
  async executar(__x) {
    const { shizukiUser, salvarShizuki, acharEmprego, SHIZUKI_DATA, isGroup, sender, msg, sock, from, args } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const u = shizukiUser(sender);
    const a = (args || []).join(' ').trim();
    if (a && !/^\d+$/.test(a)) {
      const q = nz(a);
      const emp = acharEmprego(a) || acharEmprego(ALIAS[q]) || (q.length >= 3 ? SHIZUKI_DATA.empregos.find(e => nz(e.id).startsWith(q) || nz(e.nome).startsWith(q)) : null);
      if (!emp) return sock.sendMessage(from, { text: '⚠️ Vaga não encontrada! Use *!fazerprova* pra ver a lista.' }, { quoted: msg });
      return escolher(sock, from, msg, sender, u, emp, salvarShizuki);
    }
    return abrirLista(sock, from, msg, sender, u, SHIZUKI_DATA, parseInt(a) || 1);
  }
};
