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
  const l = nome === 'curtir' ? telaCurtir(G) : tela(nome, d, G.shizukiUser(G.sender));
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
  if (!/^[0-5]$/.test(t)) return false;
  const G = { sock, msg, from, sender, ...deps }, n = Number(t), d = st.d;
  if (st.nome === 'curtir') return curtir(G, n, stanzaId);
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
      if (espera > 0 && u.viagem) prox = ['passagem', d, '🧳 Você já tem viagem! Curta em *!viajar*. Nova passagem em ' + espera + ' min.'];
      else if (u.reais < total) prox = ['passagem', d, '💸 Faltam ' + R(total - u.reais)];
      else {
        estados.delete(stanzaId);
        u.reais -= total; u.cooldownViagem = Date.now() + 3600000;
        delete u.viagemCom; u.viagem = { i: d.i, fim: Date.now() + 3600000, feitos: [], diversao: 0, lembranca: false, grupo: [sender, ...d.fam].map(key) };
        u.passaporte = u.passaporte || {}; u.passaporte[x.nome] = (u.passaporte[x.nome] || 0) + 1;
        G.salvarShizuki(sender, u);
        for (const j of d.fam) {
          const c = G.shizukiUser(j);
          c.passaporte = c.passaporte || {}; c.passaporte[x.nome] = (c.passaporte[x.nome] || 0) + 1;
          c.viagemCom = sender; delete c.viagem;
          G.salvarShizuki(j, c);
        }
        const quem = [sender, ...d.fam].map(j => '@' + key(j)).join(' ');
        await sock.sendMessage(from, { text: x.e + ' *BOA VIAGEM!*\n\n' + quem + '\n📍 ' + x.nome + '\n🥂 ' + CLASSES[n - 1][0] + '\n💰 ' + R(total) + '\n🛂 Passaporte carimbado!\n\n🎒 Digite *!viajar* pra curtir!', mentions: [sender, ...d.fam] }, { quoted: msg });
        return true;
      }
    }
  }
  if (!prox) return false;
  estados.delete(stanzaId);
  await enviar(G, ...prox);
  return true;
}

const ATIV = [
  '🤿 Mergulhar com golfinhos;🐢 Ver tartarugas;🌅 Pôr do sol no forte',
  '🍫 Tour de chocolate;🎅 Vila do Natal;🫕 Noite de fondue',
  '🐠 Piscinas naturais;⛵ Passeio de jangada;🥥 Água de coco na praia',
  '🏜️ Trilha nas dunas;🏊 Banho nas lagoas;🚙 Passeio de 4x4',
  '🐆 Safári atrás da onça;🎣 Pescaria;🛶 Passeio de canoa',
  '💦 Barco nas cataratas;🦜 Parque das aves;🌉 Tríplice fronteira',
  '🗼 Subir na Torre Eiffel;🥐 Café parisiense;🖼️ Museu do Louvre',
  '🎢 Montanha-russa;🏰 Show de fogos no castelo;📸 Foto com mascotes',
  '🍣 Rodízio de sushi;🌸 Ver as cerejeiras;🎮 Fliperama em Akihabara',
  '🏛️ Visitar o Coliseu;🍕 Pizza italiana;🪙 Moeda na fonte',
  '🏙️ Subir no Burj Khalifa;🐪 Passeio de camelo;🛍️ Compras no mall',
  '🗽 Estátua da Liberdade;🎭 Show na Broadway;🌳 Piquenique no Central Park',
  '🎰 Noite no cassino;🍽️ Jantar com o capitão;🏝️ Parada em ilha',
  '🍷 Degustação a bordo;🏺 Ruínas gregas;💃 Baile de gala',
  '🛖 Bangalô sobre o mar;🐠 Snorkel nos corais;💆 Spa de casal',
  '🐧 Ver pinguins;🧊 Caminhar no gelo;🐋 Observar baleias',
  '🦁 Safári na África;🏯 Muralha da China;🗿 Machu Picchu',
  '🌍 Ver a Terra da janela;🧑‍🚀 Flutuar sem gravidade;🌕 Dar a volta na Lua'
];
const MOMENTOS = ['Todo mundo amou!', 'Rendeu foto pro álbum!', 'Foi inesquecível!', 'Teve crise de riso!', 'Deu vontade de morar aqui!'];
const PERRENGUES = ['Choveu bem na hora, mas valeu.', 'Alguém esqueceu o celular no hotel.', 'A fila estava enorme.'];

function viagemAtual(G) {
  const u = G.shizukiUser(G.sender);
  const host = u.viagemCom || G.sender;
  const h = key(host) === key(G.sender) ? u : G.shizukiUser(host);
  const v = h.viagem;
  return v && v.fim > Date.now() && v.grupo.includes(key(G.sender)) ? { u, h, host, v } : null;
}

function telaCurtir(G) {
  const a = viagemAtual(G);
  if (!a) return ['🧳 A viagem acabou. Digite *!viagens* pra planejar outra.'];
  const v = a.v, x = DEST[v.i], cheios = Math.min(5, Math.floor(v.diversao / 20));
  return ['🌴 ⋅⋅⋅ ' + x.e + ' *' + x.nome + '* ⋅⋅⋅ 🌴', '┊', '┊ 🎉 Diversão ' + '★'.repeat(cheios) + '☆'.repeat(5 - cheios), '┊ ⏳ Restam ' + Math.ceil((v.fim - Date.now()) / 60000) + ' min', '┊',
    ...ATIV[v.i].split(';').map((t, i) => '┊ ' + N(i + 1) + ' ' + t + (v.feitos.includes(i) ? ' ✅' : '')), '┊',
    '┊ ' + N(4) + ' 🎁 Lembrancinha · ' + R(x.preco * 0.05) + (v.lembranca ? ' ✅' : ''), '┊ ' + N(5) + ' 🏠 Voltar pra casa'];
}

async function curtir(G, n, stanzaId) {
  if (n < 1 || n > 5) return false;
  estados.delete(stanzaId);
  const a = viagemAtual(G);
  let aviso;
  if (a) {
    const { u, h, host, v } = a, x = DEST[v.i];
    if (n <= 3) {
      if (v.feitos.includes(n - 1)) aviso = '😅 Esse passeio vocês já fizeram!';
      else {
        const ruim = Math.random() < 0.15;
        const lista = ruim ? PERRENGUES : MOMENTOS;
        v.feitos.push(n - 1);
        v.diversao += ruim ? 15 : 30;
        aviso = (ruim ? '🌧️ ' : '📸 ') + ATIV[v.i].split(';')[n - 1] + ': ' + lista[Math.floor(Math.random() * lista.length)];
        G.salvarShizuki(host, h);
      }
    } else if (n === 4) {
      const preco = Math.floor(x.preco * 0.05);
      if (v.lembranca) aviso = '🎁 A lembrancinha já está na mala!';
      else if (u.reais < preco) aviso = '💸 Saldo insuficiente.';
      else {
        u.reais -= preco;
        u.lembrancas = [...new Set([...(u.lembrancas || []), x.e + ' ' + x.nome])];
        v.lembranca = true; v.diversao += 10;
        G.salvarShizuki(G.sender, u);
        if (u !== h) G.salvarShizuki(host, h);
        aviso = '🎁 Lembrancinha de ' + x.nome + ' guardada!';
      }
    } else if (key(host) !== key(G.sender)) {
      aviso = '🔒 Só quem organizou a viagem pode encerrar.';
    } else {
      v.fim = 0;
      G.salvarShizuki(host, h);
      await G.sock.sendMessage(G.from, { text: '🏠 *DE VOLTA PRA CASA!*\n\n📍 ' + x.nome + '\n📸 Passeios: ' + v.feitos.length + '/3\n🎉 Diversão: ' + Math.min(100, v.diversao) + '%\n\n💜 Até a próxima!' }, { quoted: G.msg });
      return true;
    }
  }
  await enviar(G, 'curtir', { fam: [] }, aviso);
  return true;
}

export async function viajarCmd(G) {
  if (viagemAtual(G)) return enviar(G, 'curtir', { fam: [] });
  await G.sock.sendMessage(G.from, { text: '🧳 Você não está viajando agora.\n\n✈️ Compre sua passagem em *!viagens*' }, { quoted: G.msg });
}
