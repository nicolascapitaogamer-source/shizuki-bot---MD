import { crimeFinal, presoMin, caixaProcurado, caixaPreso } from '../../sistemas/crime_policia.js';
import { abrirDinamica } from '../../sistemas/pos_crime.js';
import { vidaAtual } from '../../sistemas/hospital.js';

export default {
  nomes: ["roubar"],
  async executar(__x) {
    const { shizukiUser, checarCooldown, salvarShizuki, formatarReais, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const resp = (t, m) => sock.sendMessage(from, { text: t, mentions: m || [] }, { quoted: msg });
    const u = shizukiUser(sender);
    const pm = presoMin(u);
    if (vidaAtual(u) <= 0) return resp('💀 Você está desmaiado! Vá ao hospital: *!consulta* ou *!internar*');
    if (pm) return resp(caixaPreso(u));
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!alvo) return resp('⚠️ Marque a pessoa!\n\nEx: !roubar @pessoa');
    if (alvo === sender) return resp('😅 Não pode roubar a si mesmo!');
    const uAlvo = shizukiUser(alvo);
    if (uAlvo.vipprotecao && uAlvo.vipprotecao.expira > Date.now()) return resp('🛡️ A proteção VIP dessa pessoa bloqueou o roubo!');
    const cd = checarCooldown(u.ultimoRoubar, 30 * 60 * 1000);
    if (!cd.ok) return resp(`⏰ Aguarde *${cd.minutos} min*!`);
    if ((uAlvo.reais || 0) < 50) return resp('💸 Essa pessoa tá falida!');
    u.ultimoRoubar = Date.now();
    const sucesso = Math.random() < 0.5;
    let ganho = 0;
    let enviarOk = null;
    if (sucesso) {
      ganho = Math.max(50, Math.min(Math.floor(uAlvo.reais * 0.1), 500));
      u.reais = (u.reais || 0) + ganho; uAlvo.reais -= ganho;
      salvarShizuki(alvo, uAlvo);
      salvarShizuki(sender, u);
      enviarOk = () => resp(`╭━━━〔 💰 𝐑𝐎𝐔𝐁𝐎! 〕━━━╮\n┃\n┃ 🕶️ Você roubou *${formatarReais(ganho)}*\n┃    de @${alvo.split('@')[0]}!\n┃\n╰━━━━━━━━━━━━━━━━━╯`, [alvo]);
    }
    const pegou = await crimeFinal({ sock, from, msg, sender, u, salvarShizuki, tipo: 'roubo', sucesso, ganho, resumo: sucesso ? '🕶️ Roubou *' + formatarReais(ganho) + '* de @' + alvo.split('@')[0] : null, mencoes: [alvo] });
    if (!pegou) { if (sucesso) await abrirDinamica(sock, from, msg, sender, u, 'roubo', ganho, { alvo, resumo: '🕶️ Você roubou @' + alvo.split('@')[0] }); else await resp(caixaProcurado(u)); }
  }
};
