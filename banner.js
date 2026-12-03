const R = '\x1b[0m';
const NEG = '\x1b[1m';
const cor = (n) => '\x1b[38;5;' + n + 'm';
const BRANCO = cor(15);
const VERDE = cor(46);
const VERDE_ESC = cor(34);
const CINZA = cor(250);
const GRAD = [120, 84, 48, 41, 35];
const LARG = 44;

const FONTE = {
  S: ['█████', '█    ', '█████', '    █', '█████'],
  H: ['█   █', '█   █', '█████', '█   █', '█   █'],
  I: ['█████', '  █  ', '  █  ', '  █  ', '█████'],
  Z: ['█████', '   █ ', '  █  ', ' █   ', '█████'],
  U: ['█   █', '█   █', '█   █', '█   █', '█████'],
  K: ['█   █', '█  █ ', '███  ', '█  █ ', '█   █'],
  B: ['████ ', '█   █', '████ ', '█   █', '████ '],
  O: ['█████', '█   █', '█   █', '█   █', '█████'],
  T: ['█████', '  █  ', '  █  ', '  █  ', '  █  '],
  M: ['█   █', '██ ██', '█ █ █', '█   █', '█   █'],
  D: ['████ ', '█   █', '█   █', '█   █', '████ '],
  '-': ['     ', '     ', '█████', '     ', '     '],
  ' ': ['   ', '   ', '   ', '   ', '   ']
};

function desenhar(texto) {
  const linhas = ['', '', '', '', ''];
  for (const ch of texto) {
    const g = FONTE[ch] || FONTE[' '];
    for (let i = 0; i < 5; i++) linhas[i] += g[i] + ' ';
  }
  return linhas;
}

function imprimirTexto(texto) {
  const linhas = desenhar(texto);
  for (let i = 0; i < linhas.length; i++) {
    console.log(NEG + cor(GRAD[i]) + linhas[i] + R);
  }
}

function secao(titulo) {
  console.log('');
  console.log(VERDE + '◆ ' + R + NEG + BRANCO + titulo + R + ' ' + VERDE_ESC + '─'.repeat(Math.max(0, LARG - titulo.length - 3)) + R);
}

function caixa(titulo, pares) {
  const t = ' ' + titulo + ' ';
  console.log(VERDE + '┌─' + R + NEG + BRANCO + t + R + VERDE + '─'.repeat(Math.max(0, LARG - 1 - t.length)) + '┐' + R);
  for (const [rotulo, valor, corValor] of pares) {
    const txt = ' ' + rotulo.padEnd(10) + valor;
    const folga = ' '.repeat(Math.max(0, LARG - txt.length));
    console.log(VERDE + '│' + R + ' ' + CINZA + rotulo.padEnd(10) + R + (corValor || BRANCO) + valor + R + folga + VERDE + '│' + R);
  }
  console.log(VERDE + '└' + '─'.repeat(LARG) + '┘' + R);
}

export function banner() {
  console.log('');
  imprimirTexto('SHIZUKI');
  imprimirTexto('BOT - MD');
  console.log(VERDE_ESC + '─'.repeat(LARG + 2) + R);
  console.log(BRANCO + '  Shizuki Bot - MD' + R + CINZA + '  •  WhatsApp' + R);
}

export function conectando(msg) {
  secao('CONEXÃO');
  console.log(VERDE + '▸ ' + R + BRANCO + (msg || 'Conectando...') + R);
}

export function conectado(numero) {
  console.log('');
  caixa('CONECTADO COM SUCESSO', [
    ['Status', '● Online', VERDE],
    ['Número', String(numero || '').split(':')[0].split('@')[0]],
    ['Bot', 'Shizuki Bot - MD']
  ]);
  console.log(CINZA + 'Aguardando mensagens...' + R);
}

export function aviso(msg) {
  console.log(cor(226) + '! ' + R + BRANCO + msg + R);
}
