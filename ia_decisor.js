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
let _fila = Promise.resolve();
function pedirGroq(msgs, apiKey) {
  const trabalho = _fila.then(() => _pedirGroq(msgs, apiKey)).catch(() => '');
  _fila = trabalho.then(() => {}, () => {});
  return trabalho;
}
async function _pedirGroq(msgs, apiKey) {
  let semRaciocinio = false;
  for (let t = 1; t <= 3; t++) {
    try {
      const corpo = { model: 'openai/gpt-oss-20b', temperature: 0.95, max_tokens: 400, messages: msgs };
      if (!semRaciocinio) corpo.reasoning_effort = 'low';
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo)
      });
      const j = await r.json();
      if (j.error) {
        const em = String(j.error.message || '');
        console.log('IA tentativa', t, 'falhou:', em);
        if (/rate limit/i.test(em)) {
          const m = em.match(/try again in ([0-9.]+)\s*(ms|s)/i);
          let espera = 3000;
          if (m) espera = Math.round(parseFloat(m[1]) * (m[2].toLowerCase() === 'ms' ? 1 : 1000)) + 500;
          espera = Math.min(Math.max(espera, 1000), 12000);
          await new Promise(res => setTimeout(res, espera));
          continue;
        }
        if (!semRaciocinio) { semRaciocinio = true; continue; }
        return '';
      }
      const tx = String((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
      if (tx) return tx;
      console.log('IA tentativa', t, 'resposta vazia');
    } catch (e) {
      console.log('IA tentativa', t, 'erro:', e.message);
      await new Promise(res => setTimeout(res, 1500));
    }
  }
  return '';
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
    {
      const pal = norm(texto).replace(/\bshizuki\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
      while (pal.length && /^(por|favor|pfv|pf)$/.test(pal[0])) pal.shift();
      const verbo = /^(abr[a-z]*|mostr[a-z]*|mand[a-z]*|exib[a-z]*|execut[a-z]*|us[a-z]*|faz[a-z]*|chama|chame|quero|queria|gostaria|pode|poderia|me|ver|libera[a-z]*)$/;
      const _temVerbo = pal.length >= 2 && verbo.test(pal[0]);
      if (nomesComandos.length && (_temVerbo || (pal.length >= 1 && pal.length <= 4))) {
        const stop = new Set(['o', 'a', 'os', 'as', 'de', 'do', 'da', 'dos', 'das', 'pra', 'para', 'um', 'uma', 'por', 'favor', 'pfv', 'me', 'la', 'ai', 'ae', 'aqui', 'e', 'ver']);
        const cand = pal.slice(_temVerbo ? 1 : 0).filter(w => !stop.has(w));
        const mapa = new Map();
        for (const n of nomesComandos) mapa.set(norm(n), n);
        let achou = null;
        for (let tam = 3; tam >= 1 && !achou; tam--) {
          for (let i = 0; i + tam <= cand.length && !achou; i++) {
            const k = cand.slice(i, i + tam).join('');
            if (mapa.has(k) && (_temVerbo || (i === 0 && k.length >= 3))) achou = mapa.get(k);
          }
        }
        if (achou) return { tipo: 'comando', nome: achou };
      }
    }
    if (ctx.conversar === false) return null;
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
    const fatos = u.fatos.length ? 'O que você lembra de quem fala: ' + u.fatos.slice(-6).join('; ') + '. ' : '';

    const _tw = new Set(norm(texto).replace(/[^a-z0-9]+/g, ' ').trim().split(' '));
    const pareceComando = nomesComandos.some(n => n.length >= 3 && _tw.has(norm(n)));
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
      'Se for claramente um pedido para executar uma função do bot: {"tipo":"comando","nome":"X"} com X sendo EXATAMENTE um destes: ' + (pareceComando ? nomesComandos.join(', ') : '(nenhum, responda sempre conversa)') + '. ' +
      'Senão: {"tipo":"conversa","resposta":"...","lembrar":"...","afeto":0} onde "lembrar" é um fato novo e curto sobre QUEM FALA (nome, gosto, problema) ou "", ' +
      'e "afeto" é inteiro de -2 a 2: quanto sua simpatia por quem fala muda agora (carinhoso +1/+2, grosso ou ofendeu quem você ama -1/-2, normal 0). ' +
      'Na dúvida entre comando e conversa, escolha conversa.';

    const msgs = [{ role: 'system', content: sistema }];
    for (const h of u.hist.slice(-4)) msgs.push({ role: h.role, content: String(h.content).slice(0, 220) });
    msgs.push({ role: 'user', content: texto });

    let bruto = await pedirGroq(msgs, apiKey);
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
