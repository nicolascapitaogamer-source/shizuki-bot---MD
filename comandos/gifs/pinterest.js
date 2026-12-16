const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const embaralhar = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

async function viaPinterest(q) {
  const dados = JSON.stringify({ options: { query: q, scope: 'pins', rs: 'typed' }, context: {} });
  const url = 'https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=' + encodeURIComponent('/search/pins/?q=' + q) + '&data=' + encodeURIComponent(dados);
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'application/json, text/javascript, */*; q=0.01', 'X-Requested-With': 'XMLHttpRequest', 'X-Pinterest-AppState': 'active' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('pinterest HTTP ' + r.status);
  const j = await r.json();
  const res = j?.resource_response?.data?.results || [];
  return res.map(p => p?.images?.orig?.url || p?.images?.['736x']?.url).filter(Boolean);
}

async function viaBing(q) {
  const url = 'https://www.bing.com/images/search?q=' + encodeURIComponent(q) + '&form=HDRSC2&first=1&safeSearch=Moderate';
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('bing HTTP ' + r.status);
  const html = await r.text();
  const urls = [...html.matchAll(/murl&quot;:&quot;(.*?)&quot;/g)].map(m => m[1].replace(/&amp;/g, '&'));
  return urls.filter(u => /^https?:\/\//.test(u));
}

async function viaApi(q, X) {
  const chave = X.apiBronxys?.getApiKey?.() || X.config?.apiKey;
  if (!chave) throw new Error('sem chave da API');
  const r = await fetch('https://api.bronxyshost.com.br/api-bronxys/pinterest?nome=' + encodeURIComponent(q) + '&apikey=' + chave, { signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('api HTTP ' + r.status);
  const d = await r.json();
  if (!Array.isArray(d)) throw new Error('api resposta inesperada');
  return d.map(i => typeof i === 'string' ? i : (i.url || i.link)).filter(Boolean);
}

async function baixarImg(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Referer': 'https://www.pinterest.com/' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  if (!String(r.headers.get('content-type') || '').startsWith('image/')) throw new Error('não é imagem');
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 5000 || buf.length > 8 * 1024 * 1024) throw new Error('tamanho inválido');
  return buf;
}

export default {
  nomes: ["pinterest"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    const { args, sock, from, sender, msg } = X;
    const dizer = text => sock.sendMessage(from, { text, mentions: [sender] }, { quoted: msg });
    const busca = args.join(' ').trim();
    if (!busca) return dizer('╭─────────────────────╮\n   📌 𝐏𝐈𝐍𝐓𝐄𝐑𝐄𝐒𝐓 📌\n╰─────────────────────╯\n\n⚠️ Oii @' + sender.split('@')[0] + ', digite o que quer buscar!\n💡 Exemplo: !pinterest naruto');
    await dizer('🔍 Buscando imagens de *' + busca + '*...');

    const fontes = [['pinterest', () => viaPinterest(busca)], ['bing', () => viaBing(busca)], ['api', () => viaApi(busca, X)]];
    for (const [nome, buscar] of fontes) {
      try {
        const urls = embaralhar(await buscar()).slice(0, 5);
        if (!urls.length) { console.error('[pinterest] ' + nome + ': sem resultados'); continue; }
        for (const u of urls) {
          try {
            const buf = await baixarImg(u);
            const legenda = '📌━━━『 𝐏𝐈𝐍𝐓𝐄𝐑𝐄𝐒𝐓 』━━━📌\n┃\n┃ 🔍 Busca: *' + busca + '*\n┃ 🖼️ Fonte: ' + nome + '\n┃\n┃ 💜 _Aqui está sua inspiração!_\n┃ 🔁 Mande de novo pra ver outra\n┃\n┗━━━━━━━━━━━━━━━━━📌';
            await sock.sendMessage(from, { image: buf, caption: legenda, mentions: [sender] }, { quoted: msg });
            console.log('[pinterest] ok via ' + nome);
            return;
          } catch (e) { console.error('[pinterest] ' + nome + ' imagem falhou:', e.message); }
        }
      } catch (e) { console.error('[pinterest] ' + nome + ' falhou:', e.message); }
    }
    await dizer('❌ Não consegui buscar imagens de *' + busca + '* agora. Tente de novo em instantes.');
  }
};
