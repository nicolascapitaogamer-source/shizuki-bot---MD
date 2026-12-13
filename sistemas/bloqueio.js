import { lerBloq, salvarBloq } from './bloqueio_db.js';
import { comandosDaSecao } from './menu_shizuki.js';
const key = j => String(j || '').split('@')[0].split(':')[0];
const PROTEGIDOS = ['bloquear', 'desbloquear', 'bloqueados', 'blockcmdg', 'unblockcmdg', 'menudono'];
const eSecao = s => ['secao', 'seção', 'seçao', 'secão'].includes(String(s || '').toLowerCase());

export async function bloqCmd(X, modo) {
  const { sock, from, msg, sender } = X;
  const dizer = text => sock.sendMessage(from, { text }, { quoted: msg });
  let lider = false;
  try { lider = (X.carregarConfig?.().lideres || []).some(l => l && key(l) === key(sender)); } catch (e) {}
  if (!X.isDono && !lider) return dizer('🚫 Só o dono e os líderes podem usar este comando.');
  const canon = c => (X.canonicoCmd ? X.canonicoCmd(c) : c);
  const a = X.args || [], db = lerBloq();

  if (modo === 'lista') {
    const c = Object.entries(db.cmds), s = Object.entries(db.secoes);
    if (!c.length && !s.length) return dizer('✅ Nenhum comando ou seção bloqueado.');
    const l = ['╭━━━〔 🔒 𝐁𝐋𝐎𝐐𝐔𝐄𝐀𝐃𝐎𝐒 〕━━━╮', '┃'];
    s.forEach(([n, x]) => l.push('┃ 📂 Seção *' + n + '*', '┃    📝 ' + x.motivo));
    c.forEach(([n, m]) => l.push('┃ ❌ *!' + n + '*', '┃    📝 ' + (m || 'sem motivo')));
    l.push('┃', '╰━━━━━━━━━━━━━━━━━━╯');
    return dizer(l.join('\n'));
  }

  const sec = eSecao(a[0]);
  const alvo = sec ? String(a[1] || '').replace(/\D/g, '') : canon(String(a[0] || '').toLowerCase().replace(/^[^a-z0-9]+/, ''));
  if (!alvo) return dizer(modo === 'bloquear'
    ? '⚠️ Use:\n*!bloquear banco manutenção*\n*!bloquear secao 4 em reforma*'
    : '⚠️ Use:\n*!desbloquear banco*\n*!desbloquear secao 4*');

  if (modo === 'desbloquear') {
    const tinha = sec ? db.secoes[alvo] : db.cmds[alvo] !== undefined;
    if (!tinha) return dizer('ℹ️ Isso não está bloqueado.');
    if (sec) delete db.secoes[alvo]; else delete db.cmds[alvo];
    salvarBloq(db);
    return dizer('🔓 *' + (sec ? 'Seção ' + alvo : '!' + alvo) + '* liberado pra todo mundo.');
  }

  const motivo = a.slice(sec ? 2 : 1).join(' ').trim().slice(0, 150) || 'sem motivo informado';
  if (sec) {
    const cmds = comandosDaSecao(alvo);
    if (!cmds) return dizer('❌ Seção inválida. Use um número do menu (1 a 10).');
    db.secoes[alvo] = { motivo, cmds: [...new Set(cmds.map(canon))].filter(c => !PROTEGIDOS.includes(c)) };
  } else {
    if (PROTEGIDOS.includes(alvo)) return dizer('⚠️ Esse comando não pode ser bloqueado.');
    db.cmds[alvo] = motivo;
  }
  salvarBloq(db);
  return dizer('🔒 *' + (sec ? 'Seção ' + alvo : '!' + alvo) + '* bloqueado pra todos os grupos.\n📝 Motivo: ' + motivo);
}
