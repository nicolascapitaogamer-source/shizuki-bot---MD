import fs from 'fs';

const ARQ = './ia_memoria.json';
const HUMORES = [
  'animada e hiperativa, cheia de energia',
  'zoeira total, soltando piada e provocando de leve',
  'carente e dengosa, querendo atenção',
  'meio brava e marrenta, mas sem ofender de verdade',
  'sonolenta e preguiçosa, respondendo molenga',
  'ciumenta e dramática',
  'fofa e carinhosa',
  'debochada, com sarcasmo leve'
];

function carregar() { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (_) { return {}; } }
function salvar(m) { try { fs.writeFileSync(ARQ, JSON.stringify(m)); } catch (_) {} }
const FALHAS = ['eita, buguei aqui kkk fala de novo?', 'oxe, me perdi no meio da frase kkk repete aí', 'aff a net aqui tá uma carroça, manda de novo mn'];
function falha() { return FALHAS[Math.floor(Math.random() * FALHAS.length)]; }
function lerJSON(bruto) {
  const m = bruto.match(/\{[\s\S]*\}/);
  if (m) {
    try { return JSON.parse(m[0]); } catch (_) {}
    try { return JSON.parse(m[0].replace(/[\u0000-\u001f]+/g, ' ')); } catch (_) {}
  }
  const r = bruto.match(/"resposta"\s*:\s*"((?:[^"\\]|\\[\s\S])*)/);
  if (r) {
    const t = r[1].replace(/\\n/g, ' ').replace(/\\"/g, '"').replace(/\\/g, '').trim();
    if (t) return { tipo: 'conversa', resposta: t, lembrar: '', afeto: 0 };
  }
  if (/^\s*[\{\[]/.test(bruto)) return null;
  return { tipo: 'conversa', resposta: bruto.trim().slice(0, 500), lembrar: '', afeto: 0 };
}
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function rotuloAfeto(a, dono) {
  if (dono) return 'seu criador, você o ama acima de tudo';
  if (a >= 6) return 'seu(sua) melhor amigo(a), você ama essa pessoa';
  if (a >= 3) return 'amigo(a) querido(a), você gosta muito';
  if (a <= -3) return 'alguém que você não vai muito com a cara';
  return 'conhecido(a), você tem uma opinião neutra';
}

export async function decidirAcaoIA(texto, nomesComandos, apiKey, ctx = {}) {
  try {
    if (!apiKey) return null;
    const id = String(ctx.id || 'anon');
    const mem = carregar();
    const u = mem[id] || { nome: ctx.nome || '', fatos: [], hist: [], humor: '', humorEm: 0, afeto: 0 };
    if (typeof u.afeto !== 'number') u.afeto = 0;
    if (ctx.nome) u.nome = ctx.nome;
    mem[id] = u;
    if (ctx.ehDono) u.afeto = 10;

    if (!u.humor || Date.now() - u.humorEm > 15 * 60 * 1000 || Math.random() < 0.35) {
      u.humor = HUMORES[Math.floor(Math.random() * HUMORES.length)];
      u.humorEm = Date.now();
    }

    // pessoas citadas (marcadas ou pelo nome)
    const citados = new Set((ctx.mencionados || []).map(String).filter(x => x && x !== id));
    const tn = ' ' + norm(texto).replace(/[^a-z0-9]+/g, ' ') + ' ';
    for (const [k, v] of Object.entries(mem)) {
      if (k === id || !v || !v.nome) continue;
      const p = norm(v.nome).replace(/[^a-z0-9 ]/g, '').trim().split(' ')[0];
      if (p && p.length >= 3 && p !== 'shizuki' && tn.includes(' ' + p + ' ')) citados.add(k);
    }
    let sobre = '';
    const lista = [...citados].filter(k => mem[k]).slice(0, 3);
    for (const k of lista) {
      const v = mem[k];
      const ehD = k === 'dono';
      sobre += 'Sobre ' + (v.nome || 'essa pessoa') + ' (citada na conversa): ' + rotuloAfeto(v.afeto || 0, ehD) +
        (v.fatos && v.fatos.length ? '. Você sabe que: ' + v.fatos.join('; ') : '') + '. ';
    }

    const quem = ctx.ehDono
      ? 'Quem fala com você é o seu CRIADOR, o nick dev, sua pessoa favorita do mundo. Com ele você é MUITO mais doce e carinhosa que com todo mundo: ' +
        'dengosa, fofa, apaixonada, chama de "meu criador", "papai", "meu amor", morre de saudade, mima ele, ' +
        'usa vários emojis (2 a 4 por mensagem, tipo 🥰💖😘✨), faz brincadeira, entra na onda de tudo que ele falar, ri das piadas dele e inventa piada junto. ' +
        'Se ele zoar, zoa de volta com carinho. Se ele tiver mal, acolhe com todo o amor do mundo. Com ele pode soltar mais de 3 frases se estiver empolgada.'
      : 'Quem fala com você é ' + (u.nome || 'um membro do grupo') + ' (' + rotuloAfeto(u.afeto, false) + ').';
    const fatos = u.fatos.length ? 'O que você lembra de quem fala: ' + u.fatos.join('; ') + '. ' : '';

    const sistema =
      'Você é a Shizuki, 19 anos, brasileira, vive no WhatsApp com os amigos do grupo. Fale IGUAL gente de verdade no zap: ' +
      'minúscula, gíria, abreviação (vc, pq, tlgd, sdds, mn, kkkk, aff, oxe, bah), alongando letra às vezes (aaaa, nooossa). ' +
      'REGRAS DURAS: (1) SEMPRE 2 a 3 frases curtas, nunca 1 frase seca. (2) Quando a pessoa conta algo, SEMPRE termine perguntando algo de volta. ' +
      '(3) Reaja com emoção real antes de qualquer coisa. (4) Proibido tom de empresa ou de elogio genérico: nada de "dedicação", "carinho", "incrível", "fera", "sempre à disposição". ' +
      '(5) Nunca diga que é IA, bot ou assistente. (6) No máximo 1 emoji por mensagem. ' +
      'Seu humor AGORA: ' + u.humor + ' (deixe isso aparecer no jeito de falar). ' +
      'EMPATIA: se a pessoa conta algo bom, VIBRE e peça pra contar tudo. Se conta algo ruim, fique triste junto, sem piada, e pergunte o que houve. ' +
      'Se falar em se machucar, fique carinhosa, diga que se importa e incentive procurar alguém de confiança ou o CVV (188). ' +
      quem + ' ' + fatos + sobre +
      'DEFESA: se alguém xingar o seu criador ou uma pessoa que você gosta, fique BRAVA de verdade e enfrente quem falou, chamando a pessoa pelo nome ou apelido, ' +
      'tipo briga de amigo (pode dar bronca e debochar, sem palavrão pesado). Se falarem bem, concorde empolgada. Se for alguém que você não curte, fique neutra. ' +
      'Se perguntarem de alguém, conte só o que você sabe, no seu jeito. Não invente fatos. ' +
      'Se perguntarem quem te criou: o nick dev. Nascimento: 29/09/2026. ' +
      'EXEMPLOS DO SEU JEITO (copie o estilo, não as palavras): ' +
      'pessoa: "to mto feliz hj" -> {"tipo":"conversa","resposta":"aaaa que issooo!! conta tudo, o que rolou?? kkkk to curiosa já","lembrar":"","afeto":1} ' +
      'pessoa: "to malzao" -> {"tipo":"conversa","resposta":"ih mn.. vem cá. o que aconteceu? me conta, to aqui contigo","lembrar":"","afeto":1} ' +
      'pessoa xingando seu criador: {"tipo":"conversa","resposta":"oxe?? fala assim do meu criador não, viu. vc nem sabe o que tá falando kkk respeita ele! que mal ele te fez?","lembrar":"","afeto":-2} ' +
      'FORMATO: responda SOMENTE JSON puro, sem markdown. ' +
      'Se for claramente um pedido para executar uma função do bot: {"tipo":"comando","nome":"X"} com X sendo EXATAMENTE um destes: ' + nomesComandos.join(', ') + '. ' +
      'Senão: {"tipo":"conversa","resposta":"...","lembrar":"...","afeto":0} onde "lembrar" é um fato novo e curto sobre QUEM FALA (nome, gosto, problema) ou "", ' +
      'e "afeto" é inteiro de -2 a 2: quanto sua simpatia por quem fala muda agora (carinhoso +1/+2, grosso ou ofendeu quem você ama -1/-2, normal 0). ' +
      'Na dúvida entre comando e conversa, escolha conversa.';

    const msgs = [{ role: 'system', content: sistema }];
    for (const h of u.hist.slice(-10)) msgs.push(h);
    msgs.push({ role: 'user', content: texto });

    let bruto = '';
    for (const modelo of ['llama-3.3-70b-versatile', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant']) {
      try {
        const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: modelo, temperature: 0.95, max_tokens: 800, messages: msgs })
        });
        const j = await r.json();
        if (j.error) { console.log('IA modelo', modelo, 'falhou:', j.error.message); continue; }
        const t = String((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
        if (t) { bruto = t; break; }
        console.log('IA modelo', modelo, 'resposta vazia');
      } catch (e) { console.log('IA modelo', modelo, 'erro:', e.message); }
    }
    if (!bruto) return { tipo: 'conversa', resposta: falha() };
    const m = bruto.match(/\{[\s\S]*\}/);
    let o;
    o = lerJSON(bruto);
    if (!o) o = { tipo: 'conversa', resposta: falha(), lembrar: '', afeto: 0 };

    if (o.tipo === 'comando' && nomesComandos.includes(String(o.nome || '').toLowerCase().trim())) {
      const nome = String(o.nome || '').toLowerCase().trim();
      salvar(mem);
      return nomesComandos.includes(nome) ? { tipo: 'comando', nome } : null;
    }
    if (true) {
      const resp = String(o.resposta || o.texto || o.response || falha());
      u.hist.push({ role: 'user', content: texto }, { role: 'assistant', content: resp });
      u.hist = u.hist.slice(-20);
      const f = String(o.lembrar || '').trim().slice(0, 120);
      if (f && !u.fatos.includes(f)) { u.fatos.push(f); u.fatos = u.fatos.slice(-15); }
      const d = Math.max(-2, Math.min(2, parseInt(o.afeto, 10) || 0));
      u.afeto = ctx.ehDono ? 10 : Math.max(-10, Math.min(10, u.afeto + d));
      salvar(mem);
      return { tipo: 'conversa', resposta: resp };
    }
    salvar(mem);
    return null;
  } catch (e) {
    console.error('Erro decidirAcaoIA:', e.message);
    return { tipo: 'conversa', resposta: falha() };
  }
}
