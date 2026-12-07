import { crimeFinal, presoMin, caixaProcurado, caixaPreso } from '../../sistemas/crime_policia.js';
import { abrirDinamica } from '../../sistemas/pos_crime.js';
import { vidaAtual } from '../../sistemas/hospital.js';

export default {
  nomes: ["assaltar"],
  async executar(__x) {
    const { shizukiUser, checarCooldown, salvarShizuki, formatarReais, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const resp = t => sock.sendMessage(from, { text: t, mentions: [sender] }, { quoted: msg });
    const u = shizukiUser(sender);
    const pm = presoMin(u);
    if (vidaAtual(u) <= 0) return resp('💀 Você está desmaiado! Vá ao hospital: *!consulta* ou *!internar*');
    if (pm) return resp(caixaPreso(u));
    const cd = checarCooldown(u.ultimoAssaltar, 30 * 60 * 1000);
    if (!cd.ok) return resp(`⏰ Aguarde *${cd.minutos} min*!`);
    const locais = [
      { nome: '🏚️ Casa abandonada', min: 100, max: 500, chance: 30 },
      { nome: '🏪 Loja de bairro', min: 500, max: 2000, chance: 40 },
      { nome: '🏦 Banco pequeno', min: 2000, max: 5000, chance: 20 },
      { nome: '🏛️ Banco Central', min: 5000, max: 15000, chance: 10 }
    ];
    let r = Math.random() * 100, acum = 0, local = locais[0];
    for (const l of locais) { acum += l.chance; if (r <= acum) { local = l; break; } }
    u.ultimoAssaltar = Date.now();
    const sucesso = Math.random() < 0.5;
    let ganho = 0;
    let enviarOk = null;
    if (sucesso) {
      ganho = local.min + Math.floor(Math.random() * (local.max - local.min));
      u.reais = (u.reais || 0) + ganho;
      salvarShizuki(sender, u);
      enviarOk = () => resp(`╭━━━〔 🏦 𝐀𝐒𝐒𝐀𝐋𝐓𝐎! 〕━━━╮\n┃\n┃ 🔫 Você assaltou:\n┃ ${local.nome}\n┃\n┃ 💰 Levou: *${formatarReais(ganho)}*\n┃\n╰━━━━━━━━━━━━━━━━━━╯`);
    }
    const pegou = await crimeFinal({ sock, from, msg, sender, u, salvarShizuki, tipo: 'assalto', sucesso, ganho, resumo: sucesso ? '🔫 Local: ' + local.nome + ' • *' + formatarReais(ganho) + '*' : null });
    if (!pegou) { if (sucesso) await abrirDinamica(sock, from, msg, sender, u, 'assalto', ganho, { local: local.nome, resumo: '🔫 Local: ' + local.nome }); else await resp(caixaProcurado(u)); }
  }
};
