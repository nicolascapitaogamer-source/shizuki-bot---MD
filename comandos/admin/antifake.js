// Gerado de index.js (case 'antifake', linha 9596)
export default {
  nomes: ["antifake"],
  async executar(__x) {
    const { getAdminFlag, carregarJSON, salvarJSON, isGroup, from, sender, isDono, sock, msg, args } = Object.assign({}, __x.utils, __x);
    {
{
            if (!isGroup) return
            const gm = await globalThis.__getGroupMetadata(from);
            const ehAdm = !!getAdminFlag(gm.participants, sender);
            if (!ehAdm && !isDono) { await sock.sendMessage(from, { text: '🚫 Apenas admins!' }, { quoted: msg }); return }
            const db = carregarJSON('./antifake.json');
            db[from] = db[from] || {};
            const sub = (args[0] || '').toLowerCase();
            if (sub === 'on') db[from].ativo = true;
            else if (sub === 'off') db[from].ativo = false;
            else db[from].ativo = !db[from].ativo;
            salvarJSON('./antifake.json', db);
            await sock.sendMessage(from, {
              text: db[from].ativo
                ? `╭━━━〔 🚫 𝐀𝐍𝐓𝐈-𝐅𝐀𝐊𝐄 〕━━━╮\n┃\n┃ ✅ *Ativado~* ✨\n┃\n┃ 🚫 Números fake serão\n┃    *removidos* na entrada!\n┃\n╰━━━━━━━━━━━━━━━━━━╯`
                : `╭━━━〔 🚫 𝐀𝐍𝐓𝐈-𝐅𝐀𝐊𝐄 〕━━━╮\n┃\n┃ 💤 *Desativado~*\n┃\n╰━━━━━━━━━━━━━━━━━━╯`
            }, { quoted: msg });

            // VARREDURA: remove quem já está no grupo
            if (db[from].ativo) {
              const so = (j) => String(j || '').split('@')[0].split(':')[0].replace(/\D/g, '');
              const cfgFn = __x.utils?.carregarConfig || __x.carregarConfig;
              if (!cfgFn) { await sock.sendMessage(from, { text: '⚠️ Não li a lista de líderes. Ninguém foi removido.' }); return }
              const cfg = cfgFn();
              const protegidos = new Set([sock.user?.id, sock.user?.lid, sender, globalThis.__NUM_DONO, cfg.numeroDono, cfg.lid1, cfg.lid2, ...(cfg.lideres || [])].map(so).filter(n => n.length > 5));
              const alvos = [];
              for (const p of gm.participants) {
                if (p.admin) continue;
                let pn = p.phoneNumber || (String(p.id).endsWith('@s.whatsapp.net') ? p.id : '');
                if (!pn && String(p.id).endsWith('@lid')) {
                  try { pn = await sock.signalRepository.lidMapping.getPNForLID(p.id); } catch (e) {}
                }
                const numero = so(pn);
                if (!numero || numero.startsWith('55')) continue;
                if ([p.id, p.lid, pn].some(j => protegidos.has(so(j)))) continue;
                alvos.push(p.id);
              }
              let ok = 0;
              for (const jid of alvos) {
                try {
                  const r = await sock.groupParticipantsUpdate(from, [jid], 'remove');
                  if (!r?.[0]?.status || String(r[0].status) === '200') ok++;
                } catch (e) { console.log('[ANTIFAKE] erro:', e.message); }
                await new Promise(res => setTimeout(res, 2000));
              }
              await sock.sendMessage(from, { text: '🧹 *ANTI-FAKE*\n\nDe fora do Brasil: ' + alvos.length + '\nRemovidos: ' + ok });
            }
          }
          return
    }
  }
};
