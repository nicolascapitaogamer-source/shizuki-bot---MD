import { lerGrupo, diaBR } from '../../sistemas/stats_grupo.js';

const PERIODOS = {
  hoje: { dias: 1, nome: 'Hoje' },
  semana: { dias: 7, nome: 'Últimos 7 dias' },
  mes: { dias: 30, nome: 'Últimos 30 dias' },
  total: { dias: 0, nome: 'Desde o início da contagem' }
};
const num = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');

export default {
  nomes: ["topmembros"],
  async executar(__x) {
    const { getAdminFlag, isGroup, from, sender, isDono, sock, msg } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const resp = (t, m) => sock.sendMessage(from, { text: t, mentions: m || [] }, { quoted: msg });

    const gm = await globalThis.__getGroupMetadata(from);
    const ehAdm = !!getAdminFlag(gm.participants, sender);
    if (!ehAdm && !isDono) return resp('🚫 Apenas admins!');

    const arg = String((__x.args || [])[0] || 'semana').toLowerCase().replace('mês', 'mes');
    const per = PERIODOS[arg] || PERIODOS.semana;
    const corte = per.dias ? diaBR(per.dias - 1) : null;

    const meu = [num(sock.user?.id), num(sock.user?.lid)].filter(Boolean);
    const G = lerGrupo(from);

    const lista = gm.participants
      .filter(p => !meu.includes(num(p.id)) && !meu.includes(num(p.lid)))
      .map(p => {
        const d = G[p.id] || (p.lid && G[p.lid]) || null;
        let n = 0;
        if (d) n = corte ? Object.entries(d.dias).reduce((s, [dia, q]) => s + (dia >= corte ? q : 0), 0) : d.total;
        return { id: p.id, n };
      })
      .filter(r => r.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 10);

    if (!lista.length) return resp(`📊 Ainda sem mensagens contadas (${per.nome}).\n\n_A contagem por grupo começou agora. Volte depois de algumas conversas._`);

    const totalGrupo = lista.reduce((s, r) => s + r.n, 0);
    const max = lista[0].n;
    const med = ['🥇', '🥈', '🥉'];
    const barra = n => { const c = Math.max(1, Math.round((n / max) * 10)); return '█'.repeat(c) + '░'.repeat(10 - c); };

    const linhas = lista.map((r, i) =>
      `┃ ${med[i] || `*${i + 1}º*`} @${num(r.id)}\n┃    ${barra(r.n)} *${r.n}*`
    ).join('\n┃\n');

    const txt = `╭━━━〔 🏆 𝐌𝐀𝐈𝐒 𝐀𝐓𝐈𝐕𝐎𝐒 〕━━━╮
┃
┃ 📅 *${per.nome}*
┃ 💬 *${totalGrupo}* msgs (top ${lista.length})
┃
${linhas}
┃
┃ 💡 _!topmembros hoje | semana | mes | total_
╰━━━━━━━━━━━━━━━━━━━━╯`;
    return resp(txt, lista.map(r => r.id));
  }
};
