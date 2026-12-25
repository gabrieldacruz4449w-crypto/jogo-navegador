const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
process.chdir(__dirname);
let h = fs.readFileSync('Index.html', 'utf8');
if (!h.includes('sangueFx')) throw new Error('Este arquivo nao tem o sistema de sangue');
function trocar(alvo, novo) {
  if (h.split(alvo).length !== 2) throw new Error('Trecho nao encontrado ou repetido: ' + alvo);
  h = h.replace(alvo, () => novo);
}
// 1) a bola de fogo segue a direcao em que o monge esta virado (antes mirava no jogador na hora do disparo)
trocar('vx: Math.sin(mira + desvio) * 9', 'vx: Math.sin(yaw + desvio) * 9');
trocar('vz: Math.cos(mira + desvio) * 9', 'vz: Math.cos(yaw + desvio) * 9');
trocar(', mira = Math.atan2(h.x - x, h.z - z);', ';');
// 2) area de acerto mais justa e parede bloqueia o disparo
trocar('const acertou = !jogador.morto && Math.hypot(h.x - p.x, h.z - p.z) < 0.6 && Math.abs(p.y - h.y - 1.1) < 1.2;',
  'const parede = !dentro(p.x, p.z) || obstaculos.some(o => o.r > 0.6 && Math.hypot(p.x - o.x, p.z - o.z) < o.r);\n' +
  '    const acertou = !parede && !jogador.morto && Math.hypot(h.x - p.x, h.z - p.z) < 0.52 && Math.abs(p.y - h.y - 1.1) < 0.95;');
trocar('|| obstaculos.some(o => o.r > 0.6 && Math.hypot(p.x - o.x, p.z - o.z) < o.r)) {', '|| parede) {');
// 3) soltar o controle de volume nao reinicia mais a fala
trocar("$('iVol').onchange = () => { if (!filme.pausa) falar(filme.i); };", '');

const js = h.split('<script type="module">')[1].split('</script>')[0];
const tmp = path.join(os.tmpdir(), 'jogo_check.mjs');
fs.writeFileSync(tmp, js);
cp.execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' });
fs.copyFileSync('Index.html', 'Index.backup2.html');
fs.writeFileSync('Index.html', h);
console.log('OK');
