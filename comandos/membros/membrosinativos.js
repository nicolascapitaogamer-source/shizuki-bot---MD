import { lerGrupo, diaBR } from '../../sistemas/stats_grupo.js';

const num = j => String(j || '').split('@')[0].split(':')[0];
const emo = n => n === 10 ? '🔟' : String(n).split('').map(d => d + '\uFE0F\u20E3').join('');

export default {
  nomes: ["membrosinativos"],
  async executar(__x) {
    const { carregarJSON, FILE_STATS, isGroup, sock, from, msg } = Object.assign({}, __x.utils, __x);
    if (!isGroup) { await sock.sendMessage(from, { text: '❌ Só em grupos!' }, { quoted: msg }); return; }

    const arg = String((__x.args || [])[0] || 'total').toLowerCase().replace('mês', 'mes');
    const modo = ['hoje', 'mes', 'total'].includes(arg) ? arg : 'total';
    const titulo = { hoje: 'Não falaram hoje', mes: 'Sem falar nos últimos 30 dias', total: 'Sem falar há 3+ dias' }[modo];
    const corte = modo === 'hoje' ? diaBR(0) : diaBR(29);

    const gm = await globalThis.__getGroupMetadata(from);
    const stats = carregarJSON(FILE_STATS);
    const G = lerGrupo(from);
    const meu = [num(sock.user?.id), num(sock.user?.lid)].filter(Boolean);
    const lista = [];

    for (const p of gm.participants) {
      if (meu.includes(num(p.id)) || (p.lid && meu.includes(num(p.lid)))) continue;
      const ult = stats[p.id]?.ultimaMsg || 0;
      const dias = ult ? Math.floor((Date.now() - ult) / 86400000) : 0;
      if (modo === 'total') {
        if (ult && dias >= 3) lista.push({ jid: p.id, dias });
      } else {
        const d = G[p.id] || (p.lid && G[p.lid]) || null;
        const falou = d && Object.entries(d.dias).some(([dia, q]) => dia >= corte && q > 0);
        if (!falou) lista.push({ jid: p.id, dias });
      }
    }
    lista.sort((a, b) => b.dias - a.dias);

    const linha = '✦•┈┈┈┈┈┈┈┈┈•✦';
    const top = lista.slice(0, 10);
    let txt = linha + '\n   😴 *𝐎𝐒 𝐒𝐔𝐌𝐈𝐃𝐎𝐒* 😴\n' + linha + '\n\n📅 _' + titulo + '_\n';
    if (!lista.length) txt += '\n✅ Ninguém sumido! Grupo tá vivo!\n';
    else {
      txt += '👥 ' + emo(lista.length) + (lista.length === 1 ? ' membro' : ' membros') + '\n\n';
      top.forEach((r, i) => {
        txt += emo(i + 1) + ' @' + num(r.jid) + '\n';
        if (r.dias > 0) txt += '      ╰ ⏳ ' + r.dias + (r.dias === 1 ? ' dia' : ' dias') + ' sem falar\n';
      });
      if (lista.length > 10) txt += '➕ mais ' + (lista.length - 10) + '\n';
    }
    txt += '\n' + linha + '\n💡 _!membrosinativos hoje | mes | total_';
    await sock.sendMessage(from, { text: txt, mentions: top.map(r => r.jid) }, { quoted: msg });
  }
};
