const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0];
const R = n => 'R$ ' + Math.floor(n || 0).toLocaleString('pt-BR');
const N = n => n + '\uFE0F\u20E3';
const D = (c, t) => t.split(';').map(x => { const [e, nome, preco] = x.split('|'); return { c, e, nome, preco: Number(preco) }; });
const CATS = ['🇧🇷 Pelo Brasil', '🌍 Internacionais', '🥂 Luxo & Cruzeiros'];
const DEST = [
  ...D(0, '🏖️|Fernando de Noronha|6000;🎄|Gramado|3000;🌊|Maragogi|3500;🏜️|Lençóis Maranhenses|4000;🐊|Pantanal|4500;💦|Foz do Iguaçu|2800'),
  ...D(1, '🗼|Paris|18000;🏰|Orlando em Família|25000;🗻|Tóquio|28000;🏛️|Roma|16000;🏙️|Dubai|35000;🗽|Nova York|22000'),
  ...D(2, '🛳️|Cruzeiro no Caribe|60000;🚢|Cruzeiro no Mediterrâneo|90000;🐠|Resort nas Maldivas|150000;🧊|Expedição à Antártida|300000;🌐|Volta ao Mundo|1500000;🚀|Turismo Espacial|20000000')
];
const CLASSES = [['Conforto', 1], ['Executiva', 2], ['Primeira classe', 4]];
const tem = (u, id) => (u.itens || []).some(x => (x.id || x) === id);
const custo = (u, d, mult, pessoas) => {
  const desc = d.c === 2 && tem(u, 'iate') || d.c === 1 && (tem(u, 'jato') || tem(u, 'jatosupersonico'));
  return Math.floor(d.preco * mult * pessoas * (desc ? 0.8 : 1));
};

function tela(nome, d, u) {
  if (nome === 'menu') return ['✈️ ⋅⋅⋅ 𝐒𝐇𝐈𝐙𝐔𝐊𝐈 𝐓𝐎𝐔𝐑𝐒 ⋅⋅⋅ 🌴', '┊', '┊ 💵 ' + R(u.reais), '┊ 🛂 Carimbos: ' + Object.keys(u.passaporte || {}).length + '/' + DEST.length, '┊ 👨‍👩‍👧 Viajantes: ' + (d.fam.length + 1), '┊', ...CATS.map((c, i) => '┊ ' + N(i + 1) + ' ' + c), '┊', '┊ _Leve a família: !viagens @pessoa_'];
  if (nome === 'lista') {
    const l = DEST.filter(x => x.c === d.cat);
    return [CATS[d.cat] + ' • ' + (d.p + 1) + '/2', '┊', ...l.slice(d.p * 3, d.p * 3 + 3).map((x, i) => '┊ ' + N(i + 1) + ' ' + x.e + ' ' + x.nome + ' · ' + R(x.preco)), '┊', '┊ _Preço por pessoa_', '┊ ' + N(4) + ' Outra página  ' + N(0) + ' Voltar'];
  }
  const x = DEST[d.i], n = d.fam.length + 1;
  return ['🎫 ┈ 𝐏𝐀𝐒𝐒𝐀𝐆𝐄𝐌 ┈ 🎫', '┊', '┊ ' + x.e + ' *' + x.nome + '*', '┊ 👥 ' + n + ' viajante(s)', '┊', ...CLASSES.map(([c, m], i) => '┊ ' + N(i + 1) + ' ' + c + ' · ' + R(custo(u, x, m, n))), '┊', '┊ ' + N(0) + ' Voltar'];
}

async function enviar(G, nome, d, aviso) {
  const l = tela(nome, d, G.shizukiUser(G.sender));
  if (aviso) l.splice(1, 0, aviso);
  const env = await G.sock.sendMessage(G.from, { text: l.join('\n'), mentions: [G.sender, ...d.fam] }, { quoted: G.msg });
  estados.set(env.key.id, { nome, d, dono: key(G.sender), exp: Date.now() + 180000 });
  for (const [k, v] of estados) if (v.exp < Date.now()) estados.delete(k);
}

export async function viagensCmd(G) {
  const u = G.shizukiUser(G.sender);
  const marcados = G.msg.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
  const todos = new Map([u.casado, ...marcados].filter(j => typeof j === 'string').map(j => [key(j), j]));
  todos.delete(key(G.sender));
  await enviar(G, 'menu', { fam: [...todos.values()].slice(0, 5) });
}

export async function tratarViagens(sock, msg, from, sender, text, stanzaId, deps) {
  const st = stanzaId && estados.get(stanzaId);
  if (!st || st.dono !== key(sender) || st.exp < Date.now()) return false;
  const t = String(text || '').trim();
  if (!/^[0-4]$/.test(t)) return false;
  const G = { sock, msg, from, sender, ...deps }, n = Number(t), d = st.d;
  let prox;
  if (st.nome === 'menu' && n >= 1 && n <= 3) prox = ['lista', { fam: d.fam, cat: n - 1, p: 0 }];
  else if (st.nome === 'lista') {
    if (n === 0) prox = ['menu', { fam: d.fam }];
    else if (n === 4) prox = ['lista', { ...d, p: 1 - d.p }];
    else prox = ['passagem', { ...d, i: DEST.indexOf(DEST.filter(x => x.c === d.cat)[d.p * 3 + n - 1]) }];
  } else if (st.nome === 'passagem') {
    if (n === 0) prox = ['lista', d];
    else if (n <= 3) {
      const u = G.shizukiUser(sender), x = DEST[d.i], total = custo(u, x, CLASSES[n - 1][1], d.fam.length + 1);
      const espera = Math.ceil(((u.cooldownViagem || 0) - Date.now()) / 60000);
      if (espera > 0) prox = ['passagem', d, '🧳 Desfaça as malas! Volte em ' + espera + ' min.'];
      else if (u.reais < total) prox = ['passagem', d, '💸 Faltam ' + R(total - u.reais)];
      else {
        estados.delete(stanzaId);
        u.reais -= total; u.cooldownViagem = Date.now() + 3600000;
        u.passaporte = u.passaporte || {}; u.passaporte[x.nome] = (u.passaporte[x.nome] || 0) + 1;
        G.salvarShizuki(sender, u);
        for (const j of d.fam) {
          const c = G.shizukiUser(j);
          c.passaporte = c.passaporte || {}; c.passaporte[x.nome] = (c.passaporte[x.nome] || 0) + 1;
          G.salvarShizuki(j, c);
        }
        const quem = [sender, ...d.fam].map(j => '@' + key(j)).join(' ');
        await sock.sendMessage(from, { text: x.e + ' *BOA VIAGEM!*\n\n' + quem + '\n📍 ' + x.nome + '\n🥂 ' + CLASSES[n - 1][0] + '\n💰 ' + R(total) + '\n🛂 Passaporte carimbado!', mentions: [sender, ...d.fam] }, { quoted: msg });
        return true;
      }
    }
  }
  if (!prox) return false;
  estados.delete(stanzaId);
  await enviar(G, ...prox);
  return true;
}
