import { crimeFinal, presoMin, caixaProcurado, caixaPreso } from '../../sistemas/crime_policia.js';
import { abrirDinamica } from '../../sistemas/pos_crime.js';
import { vidaAtual } from '../../sistemas/hospital.js';

export default {
  nomes: ["sequestrar"],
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
    if (!alvo) return resp('⚠️ Marque a pessoa!\n\nEx: !sequestrar @pessoa');
    if (alvo === sender) return resp('😅 Não pode sequestrar a si mesmo!');
    const uAlvo = shizukiUser(alvo);
    if (uAlvo.vipprotecao && uAlvo.vipprotecao.expira > Date.now()) return resp('🛡️ A proteção VIP dessa pessoa bloqueou o sequestro!');
    const cd = checarCooldown(u.ultimoSequestrar, 30 * 60 * 1000);
    if (!cd.ok) return resp(`⏰ Aguarde *${cd.minutos} min*!`);
    u.ultimoSequestrar = Date.now();
    const sucesso = Math.random() < 0.5;
    let ganho = 0;
    let enviarOk = null;
    if (sucesso) {
      ganho = Math.max(100, Math.min(Math.floor((uAlvo.reais || 0) * 0.3), 5000));
      u.reais = (u.reais || 0) + ganho; uAlvo.reais = Math.max(0, (uAlvo.reais || 0) - ganho);
      salvarShizuki(alvo, uAlvo);
      salvarShizuki(sender, u);
      enviarOk = () => resp(`╭━━━〔 😈 𝐒𝐄𝐐𝐔𝐄𝐒𝐓𝐑𝐎! 〕━━━╮\n┃\n┃ 🚗 Você sequestrou @${alvo.split('@')[0]}!\n┃ 💰 Resgate: *${formatarReais(ganho)}*\n┃\n╰━━━━━━━━━━━━━━━━━━╯`, [alvo]);
    }
    const pegou = await crimeFinal({ sock, from, msg, sender, u, salvarShizuki, tipo: 'sequestro', sucesso, ganho, resumo: sucesso ? '🚗 Sequestrou @' + alvo.split('@')[0] + ' • resgate *' + formatarReais(ganho) + '*' : null, mencoes: [alvo] });
    if (!pegou) { if (sucesso) await abrirDinamica(sock, from, msg, sender, u, 'sequestro', ganho, { alvo, resumo: '🚗 Você sequestrou @' + alvo.split('@')[0] }); else await resp(caixaProcurado(u)); }
  }
};
