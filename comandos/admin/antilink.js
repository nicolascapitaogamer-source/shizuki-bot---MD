export default {
  nomes: ["antilink"],
  async executar(__x) {
    const { getAdminFlag, modDB, FILE_ANTILINK, salvarModDB, isGroup, sock, from, msg, sender, isDono, args } = Object.assign({}, __x.utils, __x);
    if (!isGroup) { await sock.sendMessage(from, { text: '❌ Só em grupos!' }, { quoted: msg }); return }
    const gm = await globalThis.__getGroupMetadata(from);
    const ehAdm = !!getAdminFlag(gm.participants, sender);
    if (!ehAdm && !isDono) { await sock.sendMessage(from, { text: '🚫 Apenas admins!' }, { quoted: msg }); return }

    const db = modDB(FILE_ANTILINK);
    db[from] = db[from] || {};
    const sub = (args[0] || '').toLowerCase();
    const T = '╭━━━〔 🔗 𝐀𝐍𝐓𝐈-𝐋𝐈𝐍𝐊 〕━━━╮\n┃\n';
    const F = '┃\n╰━━━━━━━━━━━━━━━━━━╯';

    if (sub === 'on') { db[from].ativo = true; db[from].modo = 'todos'; }
    else if (sub === 'gp') { db[from].ativo = true; db[from].modo = 'gp'; }
    else if (sub === 'off') { db[from].ativo = false; }
    else {
      const on = !!db[from].ativo, modo = db[from].modo || 'todos';
      await sock.sendMessage(from, { text: T + '┃ 📡 Status: ' + (on ? '🟢 *LIGADO*' : '🔴 *DESLIGADO*') + '\n' + (on ? '┃ 🎯 Modo: *' + (modo === 'gp' ? 'só links de grupo' : 'todos os links') + '*\n' : '') + '┃\n┃ *!antilink on* ➜ todos os links\n┃ *!antilink gp* ➜ só links de grupo\n┃ *!antilink off* ➜ desligar\n' + F }, { quoted: msg });
      return;
    }
    salvarModDB(FILE_ANTILINK, db);

    const txt = db[from].ativo
      ? T + '┃ ✅ *ATIVADO!*\n┃ 🎯 Modo: *' + (db[from].modo === 'gp' ? 'só links de grupo' : 'todos os links') + '*\n┃\n┃ 🚫 O link é *deletado*.\n┃ ⚠️ Autor ganha *+1 adv* (3 = banido).\n┃ 👑 Adms e dono estão livres.\n' + F
      : T + '┃ ❌ *DESATIVADO!*\n┃\n┃ 💜 Agora todos podem mandar links.\n' + F;
    await sock.sendMessage(from, { text: txt }, { quoted: msg });
  }
};
