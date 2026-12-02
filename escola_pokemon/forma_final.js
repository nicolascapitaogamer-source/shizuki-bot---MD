import fs from 'fs';

const ORDEM = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'];
const INFO = {
  comum: ['⚪', 'Comum'], incomum: ['🟢', 'Incomum'], raro: ['🔵', 'Raro'],
  epico: ['🟣', 'Épico'], lendario: ['🟡', 'Lendário'], mitico: ['🔴', 'Mítico']
};

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function subirRaridade(r) {
  const i = ORDEM.indexOf(norm(r));
  if (i === -1) return r;
  return ORDEM[Math.min(i + 1, ORDEM.length - 1)];
}

function lerDados() {
  const raw = JSON.parse(fs.readFileSync('./pokemon_data.json', 'utf8'));
  const arr = Array.isArray(raw) ? raw : (raw.pokemon || Object.values(raw).find(Array.isArray) || []);
  let evo = {};
  try { evo = JSON.parse(fs.readFileSync('./evolucoes_pokemon.json', 'utf8')); } catch (e) {}
  return { arr, evo };
}

function montarLinha(nomeBase) {
  try {
    const { arr, evo } = lerDados();
    const atual = arr.find(p => norm(p.nome) === norm(nomeBase));
    if (!atual) return null;
    const prev = {};
    for (const [de, para] of Object.entries(evo)) for (const x of para) prev[x] = Number(de);
    let raiz = atual.id;
    while (prev[raiz] !== undefined) raiz = prev[raiz];
    const cadeia = [raiz];
    while (evo[cadeia[cadeia.length - 1]] && evo[cadeia[cadeia.length - 1]][0] !== undefined) cadeia.push(evo[cadeia[cadeia.length - 1]][0]);
    const nomes = cadeia.map(id => (arr.find(p => p.id === id) || {}).nome || '?');
    return { nomes, estagio: cadeia.indexOf(atual.id) + 1, total: cadeia.length, raridadeData: atual.raridade };
  } catch (e) { return null; }
}

export function montarFormaFinal(nomeAtual, pokeDB = {}) {
  const base = String(nomeAtual).split(' (')[0];
  const info = montarLinha(base);
  const rar = norm(pokeDB.raridade || (info && info.raridadeData) || '');
  const [emo, rotulo] = INFO[rar] || ['❔', 'Desconhecida'];
  const L = [];
  L.push('╭━━━〔 🏆 𝐅𝐎𝐑𝐌𝐀 𝐅𝐈𝐍𝐀𝐋 〕━━━╮', '┃');
  L.push(`┃ 🐉 *${nomeAtual}* • Nv.${pokeDB.nivel || 1}`);
  L.push(`┃ 💎 *Raridade:* ${emo} ${rotulo}`, '┃');
  if (info && info.total > 1) {
    const linha = info.nomes.map(n => norm(n) === norm(base) ? `*${n}* ⭐` : n).join(' ➜ ');
    L.push('┃ 🧬 *Linha evolutiva:*', `┃ ${linha}`, '┃');
    L.push(`┃ 📊 *Estágio:* ${info.estagio} de ${info.total}`);
    L.push('┃ ✅ *Evolução completa!*', '┃');
  } else {
    L.push('┃ 🧬 *Linha evolutiva:*', `┃ *${nomeAtual}* ⭐ (sem evolução)`, '┃');
    L.push('┃ ✅ *Já está na forma final!*', '┃');
  }
  L.push('┃ 💡 _Ele já alcançou todo o seu', '┃ potencial. Agora é só treinar', '┃ e batalhar!_', '┃');
  L.push('┃ 🎒 _A Pedra de Evolução não', '┃ foi consumida._', '┃');
  L.push('╰━━━━━━━━━━━━━━━━━━━━━━━━━━━╯');
  return L.join('\n');
}
