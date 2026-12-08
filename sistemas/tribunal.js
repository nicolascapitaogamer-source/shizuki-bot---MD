import { procuradoAtual, nivelProcurado, prender } from './crime_policia.js';

const MIN = 60000;
const NUM = ['1️⃣', '2️⃣', '3️⃣'];
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const num = j => String(j).split('@')[0];
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const box = (t, l) => '╭━━━〔 ' + t + ' 〕━━━╮\n┃\n' + l.map(x => '┃ ' + x).join('\n') + '\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
const barra = n => '🟦'.repeat(n) + '⬜'.repeat(10 - n);
const CRIMES = { roubo: 'Roubo', assalto: 'Assalto', sequestro: 'Sequestro', carro: 'Furto de carro', contrabando: 'Contrabando', hack: 'Hackeamento', incendio: 'Incêndio criminoso', golpe: 'Golpe' };
const JUIZES = ['Dra. Hoshino', 'Dr. Nakamura', 'Juíza Sato', 'Dr. Takeda'];
const DEFESAS = [
  { e: '⚖️', n: 'Defensor público', ch: 30 },
  { e: '💼', n: 'Advogado caro', ch: 60 },
  { e: '🗣️', n: 'Se defender sozinho', ch: 20 }
];
const custoAdv = u => Math.min(20000, Math.max(2000, Math.floor((u.reais || 0) * 0.15)));

export async function abrirTribunal(sock, from, msg, sender, u, tipo, ganho = 0) {
  const juiz = JUIZES[Math.floor(Math.random() * JUIZES.length)];
  const [ne, nn] = nivelProcurado(procuradoAtual(u));
  const d = ['grátis • chance baixa', 'custa ' + R(custoAdv(u)) + ' • chance alta', 'arriscado • pena maior se perder'];
  const ops = DEFESAS.flatMap((x, i) => [NUM[i] + ' ' + x.e + ' *' + x.n + '*', '    ' + d[i]]);
  const txt = box('📜 𝐌𝐀𝐍𝐃𝐀𝐃𝐎 𝐃𝐄 𝐏𝐑𝐈𝐒𝐀̃𝐎', [
    '👮 A polícia te levou ao fórum.',
    '📋 Crime: *' + (CRIMES[tipo] || tipo) + '*',
    '🏛️ Juiz(a): *' + juiz + '*',
    ne + ' Procurado: *' + procuradoAtual(u) + '%* (' + nn + ')', '',
    'Marque esta mensagem e', 'responda só o número:', '',
    ...ops, '', '⏳ _Você tem 5 minutos._'
  ]);
  const env = await sock.sendMessage(from, { text: txt, mentions: [sender] }, { quoted: msg });
  estados.set(env.key.id, { dono: key(sender), tipo, ganho, juiz, exp: Date.now() + 5 * MIN });
}

export async function tratarTribunal(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki }) {
  if (!stanzaId) return false;
  const e = estados.get(stanzaId);
  if (!e || key(sender) !== e.dono) return false;
  const t = String(text || '').trim();
  if (!/^[123]$/.test(t)) return false;
  const fala = (x, m = []) => sock.sendMessage(from, { text: x, mentions: m }, { quoted: msg });
  if (Date.now() > e.exp) { estados.delete(stanzaId); await fala('⌛ O julgamento foi adiado. Essa chance passou.'); return true; }
  try {
    const u = shizukiUser(sender), i = Number(t) - 1, D = DEFESAS[i];
    let custo = 0;
    if (i === 1) {
      custo = custoAdv(u);
      if ((u.reais || 0) < custo) { await fala('💸 O advogado cobra *' + R(custo) + '* e você tem *' + R(u.reais) + '*. Escolha outra defesa.'); return true; }
    }
    estados.delete(stanzaId);
    u.reais = (u.reais || 0) - custo;
    const crime = CRIMES[e.tipo] || e.tipo;
    const quadro = (p, linha) => box('⚖️ 𝐓𝐑𝐈𝐁𝐔𝐍𝐀𝐋', ['🏛️ Processo de @' + num(sender), '📋 ' + crime, '', barra(p) + ' ' + p * 10 + '%', '', linha]);
    const frames = [
      [1, '🏛️ O tribunal está lotado...'],
      [3, '🚪 Você entra algemado pelo corredor.'],
      [4, '👨‍⚖️ *' + e.juiz + '* entra na sala.'],
      [6, '📜 O juiz lê o mandado e folheia o processo...'],
      [8, '🔍 As provas são analisadas.'],
      [9, '🗣️ ' + D.e + ' ' + D.n + ' faz a defesa...'],
      [10, '🔨 O juiz levanta o martelo...']
    ];
    const env = await sock.sendMessage(from, { text: quadro(frames[0][0], frames[0][1]), mentions: [sender] }, { quoted: msg });
    for (const [p, linha] of frames.slice(1)) {
      await sleep(2200);
      try { await sock.sendMessage(from, { text: quadro(p, linha), edit: env.key, mentions: [sender] }); } catch (_) {}
    }
    await sleep(1800);

    const reinc = (u.histPrisao || []).filter(x => Date.now() - x < 21600000).length;
    const chAbs = Math.max(5, Math.min(85, D.ch - procuradoAtual(u) * 0.25 - reinc * 8));
    const r = Math.random() * 100;
    const l = [];
    if (r < chAbs) {
      u.procurado = Math.max(0, procuradoAtual(u) - 10); u.procuradoEm = Date.now();
      l.push('🕊️ *ABSOLVIDO!*', '', '👨‍⚖️ "Falta de provas. Está liberado."', '🔎 Procurado -10%');
    } else if (r < chAbs + 25) {
      const min = prender(u, e.tipo, 0.3);
      l.push('⚖️ *PENA REDUZIDA*', '', '👨‍⚖️ "Réu primário em bom comportamento."', '⛓️ Pena: *' + min + ' min*', '💵 Fiança: *' + R(u.preso.fianca) + '*');
    } else {
      const min = prender(u, e.tipo, i === 2 ? 0.75 : 0.6);
      const conf = Math.min(u.reais || 0, Math.floor((e.ganho || 0) * 0.5));
      u.reais = (u.reais || 0) - conf;
      l.push('🔨 *CULPADO!*', '', '👨‍⚖️ "Cumpra a sua pena."', '⛓️ Pena: *' + min + ' min*', '💵 Fiança: *' + R(u.preso.fianca) + '*');
      if (conf) l.push('💸 Bens confiscados: *' + R(conf) + '*');
      l.push('', '💡 *!cadeia* • *!fugir* • *!fianca*');
    }
    if (custo) l.push('', '💼 Honorários: *' + R(custo) + '*');
    l.push('💰 Saldo: *' + R(u.reais) + '*');
    salvarShizuki(sender, u);
    await fala(box('🔨 𝐒𝐄𝐍𝐓𝐄𝐍𝐂̧𝐀', l), [sender]);
  } catch (err) {
    console.log('[tribunal]', err.stack);
    await fala('⚠️ Erro no tribunal: ' + err.message);
  }
  return true;
}
