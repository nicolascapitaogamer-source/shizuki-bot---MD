// Gerado de index.js (case 'dormir', linha 7010)
export default {
  nomes: ["dormir"],
  async executar(__x) {
    const { shizukiUser, checarCooldown, SHIZUKI_DATA, salvarShizuki, sender, sock, from, msg } = Object.assign({}, __x.utils, __x);
    {
{
            const u = shizukiUser(sender);
            const __pm = globalThis.__presoMin ? globalThis.__presoMin(u) : 0; if (__pm) { await sock.sendMessage(from, { text: "⛓️ Você está preso! Faltam *" + __pm + " min*.\n💡 !fianca | !fugir" }, { quoted: msg }); return }
            const cd = checarCooldown(u.ultimoSono, SHIZUKI_DATA.cooldownDormir);
            if (!cd.ok) {
              const h = Math.floor(cd.minutos / 60);
              const m = cd.minutos % 60;
              await sock.sendMessage(from, { text: `😴 Você já dormiu!\n\nAguarde *${cd.minutos} min* pra dormir de novo.` }, { quoted: msg });
              return
            }
            u.energia = 100;
            u.ultimoSono = Date.now();
            salvarShizuki(sender, u);
            await sock.sendMessage(from, {
              text: `╭━━━〔 😴 𝐃𝐎𝐑𝐌𝐈𝐍𝐃𝐎 😴 〕━━━╮\n┃\n┃ 💤 Zzz...\n┃ ⚡ Energia: *100/100*\n┃\n┃ ⏰ Próximo sono em 10 min\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯`,
              mentions: [sender]
            }, { quoted: msg });
          }
          return
    }
  }
};
