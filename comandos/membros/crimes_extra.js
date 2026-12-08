import { crimeFinal, presoMin, caixaProcurado, caixaPreso } from '../../sistemas/crime_policia.js';
import { abrirDinamica } from '../../sistemas/pos_crime.js';
import { vidaAtual } from '../../sistemas/hospital.js';

const C = {
  furtarcarro: { tipo: 'carro', ch: 0.55, g: [800, 3000], txt: '🚗 Você furtou um carro' },
  contrabando: { tipo: 'contrabando', ch: 0.5, g: [1500, 5000], txt: '📦 Você passou uma carga ilegal' },
  hackear: { tipo: 'hack', ch: 0.5, alvo: true, pct: 0.12, min: 100, max: 1500, txt: '💻 Você hackeou' },
  incendio: { tipo: 'incendio', ch: 0.45, g: [2000, 6000], txt: '🔥 Você tocou fogo num prédio a mando' },
  golpe: { tipo: 'golpe', ch: 0.55, alvo: true, pct: 0.15, min: 100, max: 2000, txt: '🎭 Você aplicou um golpe em' }
};

export default {
  nomes: ['furtarcarro', 'contrabando', 'hackear', 'incendio', 'golpe'],
  async executar(__x) {
    const { shizukiUser, checarCooldown, salvarShizuki, formatarReais, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const cmd = String(__x.command || '').toLowerCase();
    const c = C[cmd]; if (!c) return;
    const resp = (t, m) => sock.sendMessage(from, { text: t, mentions: m || [] }, { quoted: msg });
    const u = shizukiUser(sender);
    if (vidaAtual(u) <= 0) return resp('💀 Você está desmaiado! Vá ao hospital: *!consulta* ou *!internar*');
    if (presoMin(u)) return resp(caixaPreso(u));
    let alvo = null, uAlvo = null;
    if (c.alvo) {
      const ctx = msg.message?.extendedTextMessage?.contextInfo;
      alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
      if (!alvo) return resp('⚠️ Marque a pessoa!\n\nEx: !' + cmd + ' @pessoa');
      if (alvo === sender) return resp('😅 Não dá pra fazer isso consigo mesmo!');
      uAlvo = shizukiUser(alvo);
      if (uAlvo.vipprotecao && uAlvo.vipprotecao.expira > Date.now()) return resp('🛡️ A proteção VIP dessa pessoa bloqueou o crime!');
      if ((uAlvo.reais || 0) < 50) return resp('💸 Essa pessoa tá falida!');
    }
    const campo = 'ultimo_' + c.tipo;
    const cd = checarCooldown(u[campo], 10 * 60 * 1000);
    if (!cd.ok) return resp('⏰ Aguarde *' + cd.minutos + ' min*!');
    u[campo] = Date.now();
    const sucesso = Math.random() < c.ch;
    let ganho = 0;
    if (sucesso) {
      if (c.alvo) {
        ganho = Math.min(uAlvo.reais || 0, Math.max(c.min, Math.min(Math.floor((uAlvo.reais || 0) * c.pct), c.max)));
        uAlvo.reais = (uAlvo.reais || 0) - ganho; salvarShizuki(alvo, uAlvo);
      } else ganho = Math.floor(c.g[0] + Math.random() * (c.g[1] - c.g[0]));
      u.reais = (u.reais || 0) + ganho;
    }
    salvarShizuki(sender, u);
    const resumo = c.txt + (alvo ? ' @' + alvo.split('@')[0] : '') + (sucesso ? ' • *' + formatarReais(ganho) + '*' : '');
    const pegou = await crimeFinal({ sock, from, msg, sender, u, salvarShizuki, tipo: c.tipo, sucesso, ganho, resumo: sucesso ? resumo : null, mencoes: alvo ? [alvo] : [] });
    if (!pegou) { if (sucesso) await abrirDinamica(sock, from, msg, sender, u, c.tipo, ganho, { alvo, resumo }); else await resp(caixaProcurado(u)); }
  }
};
