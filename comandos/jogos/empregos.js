// Gerado de index.js (case 'empregos', linha 6866)
export default {
  nomes: ["empregos"],
  async executar(__x) {
    const { textoListaEmpregos, sock, from, msg, sender, shizukiUser } = Object.assign({}, __x.utils, __x); let __u; try { __u = shizukiUser(sender); } catch (e) { console.log("[empregos] sem usuario:", e.message); }
    {
{
            await sock.sendMessage(from, { text: textoListaEmpregos(__u) }, { quoted: msg });
          }
          return
    }
  }
};
