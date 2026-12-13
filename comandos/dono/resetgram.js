import fs from 'fs';
const key = j => String(j || '').split('@')[0].split(':')[0];
export default {
  nomes: ["resetgram"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    const dizer = text => X.sock.sendMessage(X.from, { text }, { quoted: X.msg });
    if (!X.isDono) return dizer('🚫 Só o dono.');
    const F = './shizuki_insta.json';
    let db;
    try { db = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { return dizer('📭 Ainda não existe nenhuma conta.'); }
    const k = key(X.sender);
    if (!db.contas[k]) return dizer('😕 Você não tem conta no Shizugram.');
    delete db.contas[k];
    db.posts = db.posts.filter(p => p.k !== k && p.alvo !== k);
    for (const c of Object.values(db.contas)) c.sig = c.sig.filter(x => x !== k);
    fs.writeFileSync(F, JSON.stringify(db));
    return dizer('🗑️ Sua conta do Shizugram foi apagada. Use *!shizugram* pra criar outra.');
  }
};
