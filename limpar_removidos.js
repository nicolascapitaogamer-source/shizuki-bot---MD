import fs from 'fs';
import path from 'path';

// Arquivos que foram removidos do repositório e o updater não apaga.
const REMOVIDOS = [
  'membros/candidatos', 'membros/eleicao', 'membros/enviarproposta', 'membros/minhaspropostas',
  'membros/votar', 'membros/meuvoto', 'membros/avaliar', 'membros/resultado', 'membros/minhasleis',
  'membros/renunciar', 'admin/candidatar', 'dono/propostas', 'dono/verproposta', 'dono/rejeitarproposta',
  'dono/iniciareleicao', 'dono/fasedaeleicao', 'dono/encerrareleicao', 'dono/cancelareleicao',
  'dono/pularfase', 'dono/proporlei', 'dono/removerpresidente', 'dono/darmandato', 'dono/estendermandato',
  'dono/leispendentes', 'dono/rejeitarlei', 'jogos/presidente', 'jogos/presidentes',
  'pokemon/aprovarproposta', 'pokemon/aprovarlei', 'membros/menushizuki'
];

export function limparRemovidos(base = './comandos') {
  let n = 0;
  for (const r of REMOVIDOS) {
    const f = path.join(base, r + '.js');
    try { if (fs.existsSync(f)) { fs.unlinkSync(f); n++; } } catch (e) { console.log('Falha ao apagar', f, e.message); }
  }
  if (n) console.log(`[limpeza] ${n} comandos removidos apagados`);
}
