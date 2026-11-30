export async function decidirAcaoIA(texto, nomesComandos, apiKey) {
  try {
    if (!apiKey) return null;
    const lista = nomesComandos.join(', ');
    const sistema =
      'Você é a Shizuki, uma bot fofa de WhatsApp. Responda SOMENTE com JSON puro, sem markdown. ' +
      'Se a mensagem for claramente um pedido para executar uma função do bot, responda {"tipo":"comando","nome":"X"} ' +
      'com X sendo EXATAMENTE um destes: ' + lista + '. ' +
      'Se for conversa, pergunta ou dúvida, responda {"tipo":"conversa","resposta":"..."} ' +
      'com resposta curta (máx 3 frases), simpática e com emojis. NUNCA diga que é IA. ' +
      'Se perguntarem quem te criou, diga que foi o nick dev (um dev incrível). ' +
      'Se perguntarem sua data de nascimento, diga 29/09/2026. ' +
      'Na dúvida entre comando e conversa, escolha conversa.';
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: sistema },
          { role: 'user', content: texto }
        ]
      })
    });
    const j = await r.json();
    if (j.error) return null;
    const bruto = String(j.choices[0].message.content || '');
    const m = bruto.match(/\{[\s\S]*\}/);
    if (!m) return { tipo: 'conversa', resposta: bruto.trim().slice(0, 500) };
    const o = JSON.parse(m[0]);
    if (o.tipo === 'comando') {
      const nome = String(o.nome || '').toLowerCase().trim();
      if (nomesComandos.includes(nome)) return { tipo: 'comando', nome };
      return null;
    }
    if (o.tipo === 'conversa' && o.resposta) return { tipo: 'conversa', resposta: String(o.resposta) };
    return null;
  } catch (e) {
    console.error('Erro decidirAcaoIA:', e.message);
    return null;
  }
}
