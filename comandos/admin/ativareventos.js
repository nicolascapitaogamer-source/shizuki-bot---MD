// Gerado de index.js (case 'ativareventos', linha 7326)
export default {
  nomes: ["ativareventos"],
  async executar(__x) {
    const { getAdminFlag, carregarJSON, salvarJSON, isGroup, sock, from, msg, sender, isDono } = Object.assign({}, __x.utils, __x);
    {
{
            if (!isGroup) { await sock.sendMessage(from, { text: '❌ Só em grupos!' }, { quoted: msg }); return }
            const gm = await globalThis.__getGroupMetadata(from);
            const ehAdm = !!getAdminFlag(gm.participants, sender);
            if (!ehAdm && !isDono) { await sock.sendMessage(from, { text: '🚫 Só admins!' }, { quoted: msg }); return }
            const db = carregarJSON('./shizuki_eventos.json');
            db[from] = db[from] || {};
            db[from].ativo = true;
            db[from].ultimoEvento = 0;
            salvarJSON('./shizuki_eventos.json', db);
            await sock.sendMessage(from, { text: '╭━━━〔 🚨 𝐄𝐕𝐄𝐍𝐓𝐎𝐒 𝐋𝐈𝐆𝐀𝐃𝐎𝐒 🚨 〕━━━╮\n┃\n┃ 🚧 Blitz e encostamentos\n┃ 🕶️ Ladrões e assaltos\n┃ 🏦 Alarmes de banco e golpes\n┃ 🐕 Achados e perdidos\n┃ 🏅 Ajude a polícia e ganhe prêmios\n┃\n┃ 📖 *Como usar:*\n┃ 1️⃣ Espere um evento aparecer\n┃ 2️⃣ Marque a mensagem dele\n┃ 3️⃣ Responda só 1, 2 ou 3\n┃\n┃ 🔕 Desligar: *!desativareventos*\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯' }, { quoted: msg });
          }
          return
    }
  }
};
