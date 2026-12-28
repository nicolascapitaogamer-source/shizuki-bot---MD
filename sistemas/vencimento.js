const FILE = './alugueis.json';
const DONO = 'nick dev', NUM = '+55 19 98895-3961';
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const horaBR = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
const utc = s => { const [a, m, d] = String(s).split('-').map(Number); return Date.UTC(a, m - 1, d); };
const dias = (de, ate) => Math.round((utc(ate) - utc(de)) / 86400000);
const br = s => String(s).split('-').reverse().join('/');
const plural = n => n + (n === 1 ? ' dia' : ' dias');
const key = j => String(j || '').split('@')[0].split(':')[0];
const FIM = '┃\n╰━━━━━━━━━━━━━━━━━━━━╯';

function cardVenc(nome, info) {
  const falta = dias(hoje(), info.expira);
  const total = Math.max(1, dias(info.inicio || hoje(), info.expira));
  const cheios = Math.max(0, Math.min(10, Math.round(Math.max(0, falta) / total * 10)));
  const barra = '▰'.repeat(cheios) + '▱'.repeat(10 - cheios);
  const quando = falta < 0 ? '❌ *Vencido há ' + plural(-falta) + '*' : falta === 0 ? '⚠️ *Vence hoje!*' : '*' + plural(falta) + '*';
  return '╭━━━〔 📅 𝐕𝐄𝐍𝐂𝐈𝐌𝐄𝐍𝐓𝐎 📅 〕━━━╮\n┃\n┃ 🏷️ Grupo\n┃ ┗━ *' + nome + '*\n┃\n┃ ⏳ Faltam\n┃ ┗━ ' + quando + '\n┃\n┃ 🗓️ Vence em\n┃ ┗━ *' + br(info.expira) + '*\n┃\n┃ ' + barra + '  ' + Math.max(0, falta) + ' de ' + total + ' dias\n┃\n┃ 💜 Quer renovar? Fale com o\n┃ ┗━ *' + DONO + '*\n' + FIM;
}

function cardAviso(admins, falta, expira) {
  const quando = falta === 0 ? '*hoje* (' + br(expira) + ')' : '*' + plural(falta) + '* (' + br(expira) + ')';
  return '╭━━━〔 ⏰ 𝐀𝐋𝐔𝐆𝐔𝐄𝐋 𝐀𝐂𝐀𝐁𝐀𝐍𝐃𝐎 ⏰ 〕━━━╮\n┃\n┃ 🌸 Oii, ' + admins.map(j => '@' + key(j)).join(' ') + '!\n┃\n┃ ⚠️ O aluguel deste grupo vence em\n┃ ┗━ ' + quando + '\n┃\n┃ 💜 Esperamos que vocês tenham tido\n┃ ┗━ uma *ótima experiência* com a\n┃    Shizuki!\n┃\n┃ 🔁 Deseja renovar? Fale com o\n┃ ┗━ *' + DONO + '*\n┃\n┃ 📲 *' + NUM + '*\n' + FIM;
}

export async function vencimentoCmd(X) {
  const { sock, from, msg, carregarJSON } = X;
  const info = carregarJSON(FILE)[from];
  if (!info || !info.expira) return sock.sendMessage(from, { text: '╭━━━〔 📅 𝐕𝐄𝐍𝐂𝐈𝐌𝐄𝐍𝐓𝐎 📅 〕━━━╮\n┃\n┃ ℹ️ Este grupo não tem aluguel\n┃ ┗━ ativo no momento.\n┃\n┃ 💜 Quer alugar? Fale com o\n┃ ┗━ *' + DONO + '*\n┃ 📲 *' + NUM + '*\n' + FIM }, { quoted: msg });
  let nome = info.nome;
  try { nome = (await globalThis.__getGroupMetadata(from)).subject || nome; } catch (e) {}
  if (info.permanente) return sock.sendMessage(from, { text: '╭━━━〔 📅 𝐕𝐄𝐍𝐂𝐈𝐌𝐄𝐍𝐓𝐎 📅 〕━━━╮\n┃\n┃ 🏷️ *' + (nome || 'Grupo') + '*\n┃\n┃ ♾️ Aluguel *permanente*\n' + FIM }, { quoted: msg });
  return sock.sendMessage(from, { text: cardVenc(nome || 'Grupo', info) }, { quoted: msg });
}

export async function verificarVencimentos(sock, deps) {
  if (horaBR() < 10) return;
  const db = deps.carregarJSON(FILE);
  let mudou = false;
  for (const [gid, info] of Object.entries(db)) {
    if (!info?.expira || !gid.endsWith('@g.us')) continue;
    const falta = dias(hoje(), info.expira);
    if (![3, 1, 0].includes(falta)) continue;
    info.avisados = info.avisados || [];
    if (info.avisados.includes(falta)) continue;
    try {
      const gm = await sock.groupMetadata(gid);
      const eu = [key(sock.user?.id), key(sock.user?.lid)].filter(Boolean);
      const admins = (gm.participants || []).filter(p => p.admin && !eu.includes(key(p.id)) && !eu.includes(key(p.lid)) && !eu.includes(key(p.phoneNumber))).map(p => p.id);
      await sock.sendMessage(gid, { text: cardAviso(admins, falta, info.expira), mentions: admins });
      info.avisados.push(falta);
      mudou = true;
    } catch (e) { console.error('[vencimento] falhou em', gid, e?.message || e); }
  }
  if (mudou) deps.salvarJSON(FILE, db);
}
