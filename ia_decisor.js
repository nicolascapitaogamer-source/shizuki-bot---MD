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
  'debochada, respondendo com sarcasmo leve'
];

function carregar() { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (_) { return {}; } }
function salvar(m) { try { fs.writeFileSync(ARQ, JSON.stringify(m)); } catch (_) {} }

export async function decidirAcaoIA(texto, nomesComandos, apiKey, ctx = {}) {
  try {
    if (!apiKey) return null;
    const id = String(ctx.id || 'anon');
    const mem = carregar();
    const u = mem[id] || { nome: ctx.nome || '', fatos: [], hist: [], humor: '', humorEm: 0 };
    if (ctx.nome) u.nome = ctx.nome;

    // humor muda rápido: expira em 20 min ou 30% de chance a cada fala
    if (!u.humor || Date.now() - u.humorEm > 20 * 60 * 1000 || Math.random() < 0.3) {
      u.humor = HUMORES[Math.floor(Math.random() * HUMORES.length)];
      u.humorEm = Date.now();
    }

    const quem = ctx.ehDono
      ? 'Quem fala com você é o seu CRIADOR (o nick dev). Você o ama demais, chama de "meu criador", morre de saudade e é toda apaixonada por ele.'
      : 'Quem fala com você é ' + (u.nome || 'um membro do grupo') + ', um amigo seu do grupo.';
    const fatos = u.fatos.length ? 'O que você lembra dessa pessoa: ' + u.fatos.join('; ') + '. ' : '';

    const sistema =
      'Você é a Shizuki, uma garota brasileira de 19 anos que vive no WhatsApp. Fale como gente de verdade: ' +
      'gíria, abreviação (vc, tlgd, sdds, mn, kkkk), letra minúscula, frases curtas (1 a 3), poucos emojis, ' +
      'NADA de tom formal, listas ou explicação de robô. NUNCA diga que é IA, bot ou assistente. ' +
      'Seu humor AGORA: ' + u.humor + '. Deixe o humor aparecer no jeito de falar. ' +
      quem + ' ' + fatos +
      'Se a pessoa estiver triste, desabafando ou mal, ABANDONE a zoeira: seja calma, acolhedora, escute, ' +
      'pergunte o que rolou e valide o que sente, sem sermão. Se falar de se machucar, fique carinhosa, ' +
      'diga que se importa e incentive procurar alguém de confiança ou o CVV (188). ' +
      'Se perguntarem quem te criou: o nick dev, um dev incrível. Data de nascimento: 29/09/2026. ' +
      'Use o que lembra da pessoa e o histórico quando fizer sentido. Não invente histórias longas. ' +
      'FORMATO: responda SOMENTE JSON puro, sem markdown. ' +
      'Se a mensagem for claramente um pedido para executar uma função do bot, responda {"tipo":"comando","nome":"X"} ' +
      'com X sendo EXATAMENTE um destes: ' + nomesComandos.join(', ') + '. ' +
      'Senão: {"tipo":"conversa","resposta":"...","lembrar":"..."} onde "lembrar" é um fato novo e curto sobre a pessoa ' +
      '(nome, gosto, problema, fato da vida) ou "" se não houver nada novo. Na dúvida entre comando e conversa, escolha conversa.';

    const msgs = [{ role: 'system', content: sistema }];
    for (const h of u.hist.slice(-10)) msgs.push(h);
    msgs.push({ role: 'user', content: texto });

    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai/gpt-oss-20b', temperature: 0.9, messages: msgs })
    });
    const j = await r.json();
    if (j.error) return null;
    const bruto = String(j.choices[0].message.content || '');
    const m = bruto.match(/\{[\s\S]*\}/);
    let o;
    try { o = m ? JSON.parse(m[0]) : null; } catch (_) { o = null; }
    if (!o) o = { tipo: 'conversa', resposta: bruto.trim().slice(0, 500), lembrar: '' };

    if (o.tipo === 'comando') {
      const nome = String(o.nome || '').toLowerCase().trim();
      mem[id] = u; salvar(mem);
      return nomesComandos.includes(nome) ? { tipo: 'comando', nome } : null;
    }
    if (o.tipo === 'conversa' && o.resposta) {
      const resp = String(o.resposta);
      u.hist.push({ role: 'user', content: texto }, { role: 'assistant', content: resp });
      u.hist = u.hist.slice(-20);
      const f = String(o.lembrar || '').trim().slice(0, 120);
      if (f && !u.fatos.includes(f)) { u.fatos.push(f); u.fatos = u.fatos.slice(-15); }
      mem[id] = u; salvar(mem);
      return { tipo: 'conversa', resposta: resp };
    }
    return null;
  } catch (e) {
    console.error('Erro decidirAcaoIA:', e.message);
    return null;
  }
}
