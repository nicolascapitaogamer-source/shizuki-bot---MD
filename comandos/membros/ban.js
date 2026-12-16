// Gerado de index.js (case 'ban', linha 13038)
export default {
  nomes: ["ban","kick"],
  async executar(__x) {
    const { isGroup, sock, from, msg } = Object.assign({}, __x.utils, __x);
    {
{
            if (!isGroup) { await sock.sendMessage(from, { text: '❌ Este comando só pode ser usado em grupos!' }, { quoted: msg }); return }
            
            const alvo = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg.message?.extendedTextMessage?.contextInfo?.participant;
            if (!alvo) { await sock.sendMessage(from, { text: '❌ Marque ou responda alguém.' }, { quoted: msg }); return }

            try {
              let ehCriador = false;
              try {
                const id1 = j => String(j || '').split('@')[0].split(':')[0];
                ehCriador = !!globalThis.__senderEhCriador?.(alvo);
                if (!ehCriador) {
                  const gmB = await globalThis.__getGroupMetadata(from);
                  const pB = (gmB.participants || []).find(x => [x.id, x.lid, x.phoneNumber].some(j => j && id1(j) === id1(alvo)));
                  if (pB) ehCriador = [pB.id, pB.lid, pB.phoneNumber].some(j => j && globalThis.__senderEhCriador?.(j));
                }
              } catch (e) {}
              if (ehCriador) { const quem = msg.key.participant || msg.key.remoteJid; await sock.sendMessage(from, { text: '┏━━━━━━━━━━━━━━━━━━┓\n┃ 🚫 Você não pode banir o meu\n┃ 👑 *Nick Dev*, o meu criador! 💜\n┗━━━━━━━━━━━━━━━━━━┛', mentions: [quem] }, { quoted: msg }); return }
              await sock.groupParticipantsUpdate(from, [alvo], 'remove');
              await sock.sendMessage(from, { text: `🚫 *Usuário removido.*\n\n> @${alvo.split('@')[0]}, você foi removido(a) do grupo. Respeite as regras!`, mentions: [alvo] });
            } catch (err) {
              console.error('Erro no comando !ban:', err);
              await sock.sendMessage(from, { text: '❌ Ocorreu um erro. Certifique-se de que o bot é ADM.' }, { quoted: msg });
            }
          }
          return
    }
  }
};
