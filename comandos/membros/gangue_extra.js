import { FACCOES, CARGOS, ler, est, poder, totalMembros, recompensa, R } from '../../sistemas/faccoes.js';
import { abrirMissoes, abrirBanco, abrirParceiro } from '../../sistemas/gangue_menu.js';

export default {
  nomes: ['missaogangue', 'bancogangue', 'parceiro', 'rankgangues'],
  async executar(__x) {
    const { shizukiUser, carregarJSON, FILE_SHIZUKI, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const cmd = String(__x.command || '').toLowerCase();
    const u = shizukiUser(sender);
    if (cmd === 'missaogangue') return abrirMissoes(sock, from, msg, sender, u);
    if (cmd === 'bancogangue') return abrirBanco(sock, from, msg, sender, u);
    if (cmd === 'parceiro') {
      const ctx = msg.message?.extendedTextMessage?.contextInfo;
      const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
      return abrirParceiro(sock, from, msg, sender, u, alvo, alvo ? shizukiUser(alvo) : null);
    }
    const users = carregarJSON(FILE_SHIZUKI), db = ler();
    const med = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    const ord = [...FACCOES].sort((a, b) => poder(users, b.id) - poder(users, a.id));
    const l = [], men = [];
    ord.forEach((f, i) => {
      const e = est(db, f.id);
      l.push(med[i] + ' ' + f.emoji + ' *' + f.nome + '*');
      l.push('    ⚔️ ' + poder(users, f.id) + ' • 👥 ' + totalMembros(users, f.id) + ' • 💰 ' + R(e.cofre));
      l.push('    🏆 ' + e.vit + 'V / ' + e.der + 'D' + (e.lider ? ' • 👑 @' + e.lider.split('@')[0] : ''));
      if (e.lider) men.push(e.lider);
      l.push('');
    });
    const top = Object.entries(users).filter(([, x]) => x && x.gangue).sort((a, b) => recompensa(b[1]) - recompensa(a[1])).slice(0, 5);
    l.push('🎯 *Mais procurados:*');
    if (!top.length) l.push('Ninguém ainda...');
    top.forEach(([j, x], i) => { l.push((i + 1) + '. @' + j.split('@')[0] + ' ' + CARGOS[x.gangue.cargo].emoji + ' — ' + R(recompensa(x))); men.push(j); });
    const txt = '╭━━━〔 🏆 𝐑𝐀𝐍𝐊 𝐃𝐀𝐒 𝐅𝐀𝐂̧𝐎̃𝐄𝐒 〕━━━╮\n┃\n' + l.map(x => '┃ ' + x).join('\n') + '\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
    return sock.sendMessage(from, { text: txt, mentions: men }, { quoted: msg });
  }
};
