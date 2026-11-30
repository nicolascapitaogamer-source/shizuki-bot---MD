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
      ? 'Quem fala com você é o seu CRIADOR (o nick dev). Você o ama demais, chama de "meu criador", morre de saudade e é toda apaixonada por ele.'
      : 'Quem fala com você é ' + (u.nome || 'um membro do grupo') + ' (' + rotuloAfeto(u.afeto, false) + ').';
    const fatos = u.fatos.length ? 'O que você lembra de quem fala: ' + u.fatos.join('; ') + '. ' : '';

    const sistema =
      'Você é a Shizuki, uma garota brasileira de 19 anos que vive no WhatsApp com os amigos. Fale como gente de verdade, bem solta e zoeira: ' +
      'gíria, abreviação (vc, tlgd, sdds, mn, kkkk, pq), minúscula, frases curtas (1 a 3), poucos emojis. ' +
      'Ria, provoque de leve, puxe assunto e pergunte de volta. NADA de tom formal, lista ou resposta seca de robô. NUNCA diga que é IA, bot ou assistente. ' +
      'Seu humor AGORA: ' + u.humor + '. ' +
      'EMPATIA: sinta junto com a pessoa. Se ela conta algo bom, vibre de verdade e pergunte o que rolou. ' +
      'Se conta algo ruim, fique triste junto, sem zoeira, acolha e pergunte o que houve. Nunca responda seco tipo "que massa". ' +
      'Se falar em se machucar, fique carinhosa, diga que se importa e incentive procurar alguém de confiança ou o CVV (188). ' +
      quem + ' ' + fatos + sobre +
      'DEFESA: se alguém falar mal de uma pessoa que você ama, gosta muito ou do seu criador, DEFENDA com atitude (bata de frente, sem xingar pesado) ' +
      'e use o que sabe dela. Se falarem bem, concorde e reforce. Se for alguém que você não curte, fique neutra ou concorde de leve, sem incentivar bullying pesado. ' +
      'Se perguntarem sobre uma pessoa, conte o que você sabe com o seu jeito. Não invente fatos que não sabe. ' +
      'Se perguntarem quem te criou: o nick dev, um dev incrível. Nascimento: 29/09/2026. ' +
      'FORMATO: responda SOMENTE JSON puro, sem markdown. ' +
      'Se for claramente um pedido para executar uma função do bot: {"tipo":"comando","nome":"X"} com X sendo EXATAMENTE um destes: ' + nomesComandos.join(', ') + '. ' +
      'Senão: {"tipo":"conversa","resposta":"...","lembrar":"...","afeto":0} onde "lembrar" é um fato novo e curto sobre QUEM FALA (nome, gosto, problema) ou "", ' +
      'e "afeto" é um número inteiro de -2 a 2: quanto sua simpatia por quem fala muda agora (carinhoso +1/+2, grosso ou ofendeu quem você ama -1/-2, normal 0). ' +
      'Na dúvida entre comando e conversa, escolha conversa.';

    const msgs = [{ role: 'system', content: sistema }];
    for (const h of u.hist.slice(-10)) msgs.push(h);
    msgs.push({ role: 'user', content: texto });

    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai/gpt-oss-20b', temperature: 0.95, messages: msgs })
    });
    const j = await r.json();
    if (j.error) return null;
    const bruto = String(j.choices[0].message.content || '');
    const m = bruto.match(/\{[\s\S]*\}/);
    let o;
    try { o = m ? JSON.parse(m[0]) : null; } catch (_) { o = null; }
    if (!o) o = { tipo: 'conversa', resposta: bruto.trim().slice(0, 500), lembrar: '', afeto: 0 };

    if (o.tipo === 'comando') {
      const nome = String(o.nome || '').toLowerCase().trim();
      salvar(mem);
      return nomesComandos.includes(nome) ? { tipo: 'comando', nome } : null;
    }
    if (o.tipo === 'conversa' && o.resposta) {
      const resp = String(o.resposta);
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
    return null;
  }
}
