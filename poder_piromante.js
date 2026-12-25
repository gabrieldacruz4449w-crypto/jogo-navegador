const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
process.chdir(__dirname);
let h = fs.readFileSync('Index.html', 'utf8');
if (h.includes('modeloPentagrama')) { console.log('JA APLICADO'); process.exit(); }
function trocar(alvo, novo) {
  if (h.split(alvo).length !== 2) throw new Error('Trecho nao encontrado ou repetido: ' + alvo);
  h = h.replace(alvo, () => novo);
}
// le o modelo GLB e embute no jogo
const b = fs.readFileSync(path.join(__dirname, '..', 'demoncircle.glb'));
const ini = 20 + b.readUInt32LE(12) + 8;
const parte = (de, tam) => b.subarray(ini + de, ini + de + tam).toString('base64');
const modelo = JSON.stringify({ i: parte(0, 2016), u: parte(2016, 960), p: parte(2976, 1440), t: parte(5856, 196884) });

const codigo = `/* ========== PENTAGRAMA (poder do Piromante) ========== */
// modelo "Demoncircle" de SpaceScapes (sketchfab.com/metalman9944), licenca CC-BY-4.0
const pentagrama = (() => {
  const d = JSON.parse($('modeloPentagrama').textContent);
  const bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes(d.p)), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bytes(d.u)), 2));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(bytes(d.i)), 1));
  const mapa = new THREE.TextureLoader().load('data:image/png;base64,' + d.t);
  mapa.colorSpace = THREE.SRGBColorSpace; mapa.flipY = false; mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
  const base = { map: mapa, transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const matBase = new THREE.MeshBasicMaterial(base);
  const matBrilho = new THREE.MeshBasicMaterial({ ...base, color: 0xff7a20, blending: THREE.AdditiveBlending });
  const circulo = new THREE.Group();
  circulo.add(new THREE.Mesh(geo, matBase));
  const brilho = new THREE.Mesh(geo, matBrilho);
  brilho.position.y = 0.02; circulo.add(brilho);
  circulo.visible = false; cena.add(circulo);
  const luz = new THREE.PointLight(0xff5a10, 0, 10); cena.add(luz);

  const DURA = 5, RAIO = 3.6, ESCALA = RAIO / 0.92;
  let t = 0, tique = 0, chama = 0, dano = 0;
  function limpar() { t = 0; circulo.visible = false; luz.intensity = 0; }
  function invocar(x, z) {
    t = DURA; tique = 0; dano = Math.round(14 * (mult('int') + mult('fe')) / 2);
    circulo.position.set(x, chaoY(x, z) + 0.07, z);
    luz.position.set(x, chaoY(x, z) + 1.2, z);
    circulo.visible = true;
    som(90, 300, 0.8, 'sawtooth', 0.35);
  }
  function atualizar(dt) {
    if (!t) return;
    t = Math.max(0, t - dt);
    if (!t) return limpar();
    const idade = DURA - t, surge = Math.min(1, idade / 0.35), some = Math.min(1, t / 0.6);
    const pulso = 0.75 + 0.25 * Math.sin(idade * 9);
    circulo.scale.setScalar(ESCALA * (0.3 + 0.7 * surge));
    circulo.rotation.y += dt * 0.35;
    matBase.opacity = 0.95 * some;
    matBrilho.opacity = 0.55 * pulso * some;
    luz.intensity = 14 * pulso * some;
    const c = circulo.position;
    chama -= dt;
    const emitirAgora = chama <= 0;
    if (emitirAgora) {
      chama = 0.05;
      for (let i = 0; i < 3; i++) { // labaredas sobre o anel e o desenho
        const a = Math.random() * 7, r = RAIO * surge * (i ? Math.sqrt(Math.random()) : 0.95);
        efx.emitir('brasa', c.x + Math.cos(a) * r, c.y + 0.1, c.z + Math.sin(a) * r, 1, 0.6);
      }
    }
    tique -= dt;
    const queimar = tique <= 0;
    if (queimar) tique = 0.5;
    for (const i of inimigos) {
      if (!i.vivo || Math.hypot(i.pos.x - c.x, i.pos.z - c.z) > RAIO + i.raio * 0.5) continue;
      if (emitirAgora) efx.emitir('brasa', i.pos.x, c.y + 0.4 + Math.random() * 1.4, i.pos.z, 2, 0.5);
      if (queimar) { i.queimando = true; i.receberDano(dano, false); i.queimando = false; }
    }
  }
  return { invocar, atualizar, limpar };
})();
`;
const ancora = 'const maoHeroi = heroi.espada.parent';
trocar(ancora, codigo + ancora);
trocar('<script type="module">', '<script type="application/json" id="modeloPentagrama">' + modelo + '</script>\n<script type="module">');
// fogo nao espirra sangue
trocar('sangueFx.ferir(inimigo,', 'if (!inimigo.queimando) sangueFx.ferir(inimigo,');
trocar('furia.atualizar(dt);', 'furia.atualizar(dt);\n  pentagrama.atualizar(dt);');
const re = /if \(jogador\.classe === 'piromante'\) \{ ferirArea[^\n]*\}/;
if (!re.test(h)) throw new Error('Poder do piromante nao encontrado');
h = h.replace(re, "if (jogador.classe === 'piromante') pentagrama.invocar(p.x, p.z);");
const hab = /(\n\s*piromante: \{ nome:[^\n]*?hab: )\[[^\]]*\]/;
if (!hab.test(h)) throw new Error('Descricao do poder nao encontrada');
h = h.replace(hab, "$1['Pentagrama Infernal', 'círculo que queima os inimigos por 5 s', 'mana', 40, 12]");
h = h.split('sangueFx.limpar(); ').join('sangueFx.limpar(); pentagrama.limpar(); ');

const js = h.split('<script type="module">')[1].split('</script>')[0];
const tmp = path.join(os.tmpdir(), 'jogo_check.mjs');
fs.writeFileSync(tmp, js);
cp.execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' });
fs.copyFileSync('Index.html', 'Index.backup4.html');
fs.writeFileSync('Index.html', h);
console.log('OK');
