const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
process.chdir(__dirname);
let h = fs.readFileSync('Index.html', 'utf8');
if (h.includes('sangueFx')) { console.log('JA APLICADO'); process.exit(); }

const codigo = `/* ========== SANGUE DOS INIMIGOS ========== */
const sangueFx = (() => {
  const N = 240, rnd = (a, b) => a + Math.random() * (b - a);
  const tela = pintar => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    pintar(c.getContext('2d'));
    return new THREE.CanvasTexture(c);
  };
  const bola = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const formas = [0, 1, 2].map(() => tela(g => { // mancha irregular com respingos
    g.fillStyle = '#fff';
    for (let i = 0; i < 14; i++) bola(g, 64 + rnd(-18, 18), 64 + rnd(-18, 18), rnd(9, 22));
    for (let i = 0; i < 22; i++) { const a = rnd(0, 7), d = rnd(32, 60); bola(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, rnd(1, 4)); }
  }));
  const nevoa = tela(g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });

  // gotas
  const gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4),
    new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: 0x140000 }), N);
  gotas.frustumCulled = false;
  cena.add(gotas);
  const lista = Array.from({ length: N }, () => ({ viva: false, p: new THREE.Vector3(), v: new THREE.Vector3(), chao: 0, r: 0, cor: new THREE.Color() }));
  const aux = new THREE.Object3D(), frente = new THREE.Vector3(0, 0, 1), dirAux = new THREE.Vector3();
  const nada = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < N; i++) { gotas.setMatrixAt(i, nada); gotas.setColorAt(i, lista[i].cor); }

  // marcas no chão
  const plano = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const criarMarcas = n => Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(plano, new THREE.MeshStandardMaterial({ map: formas[i % 3], transparent: true, depthWrite: false,
      roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.visible = false; cena.add(m);
    return { m, t: 0, dura: 0, tam: 0, cresce: 0, espera: 0 };
  });
  const respingos = criarMarcas(48), pocas = criarMarcas(6);
  const nuvens = Array.from({ length: 8 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nevoa, transparent: true, depthWrite: false }));
    s.visible = false; cena.add(s);
    return { s, t: 0, tam: 0 };
  });
  let iG = 0, iR = 0, iP = 0, iN = 0;

  function marcar(m, x, y, z, cor, tam, dura, cresce, espera) {
    m.m.position.set(x, y + rnd(0.015, 0.035), z);
    m.m.rotation.y = rnd(0, 7);
    m.m.material.color.copy(cor);
    Object.assign(m, { t: 0, tam, dura, cresce, espera });
    m.m.visible = false;
  }

  function ferir(ini, C, forte, letal) {
    // esqueleto e golem: sangue escuro e em menor quantidade
    const seco = C.tipo === 'esqueleto' || C.tipo === 'golem';
    const cor = seco ? 0x300506 : 0x5e0509, qtd = seco ? 0.6 : 1;
    const h = heroi.raiz.position, p = ini.pos;
    let dx = p.x - h.x, dz = p.z - h.z;
    const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; // o jato sai para longe de quem bateu
    const chao = chaoY(p.x, p.z), alt = chao + Math.min(2.2, 1.25 * C.escala);
    const x = p.x - dx * C.raio * 0.4, z = p.z - dz * C.raio * 0.4;
    const n = Math.round((letal ? 34 : forte ? 22 : 12) * qtd), f = letal || forte ? 1.3 : 1;
    for (let i = 0; i < n; i++) {
      const g = lista[iG = (iG + 1) % N], frenteV = rnd(1, 3.6) * f * (i % 5 ? 1 : -0.4), lado = rnd(-1.1, 1.1);
      g.viva = true; g.chao = chao; g.r = rnd(0.014, 0.034);
      g.p.set(x, alt + rnd(-0.15, 0.15), z);
      g.v.set(dx * frenteV - dz * lado, rnd(-0.3, 2.6), dz * frenteV + dx * lado);
      g.cor.setHex(cor); gotas.setColorAt(iG, g.cor);
    }
    gotas.instanceColor.needsUpdate = true;
    const nv = nuvens[iN = (iN + 1) % nuvens.length];
    nv.t = 0.22; nv.tam = (forte || letal ? 0.85 : 0.55) * qtd;
    nv.s.position.set(x, alt, z); nv.s.material.color.setHex(cor);
    if (letal) marcar(pocas[iP = (iP + 1) % pocas.length], p.x + dx * 0.5, chao, p.z + dz * 0.5, new THREE.Color(cor), 1.7 * C.escala * qtd, 24, 4, 0.9);
  }

  function atualizar(dt) {
    let mudou = false;
    for (let i = 0; i < N; i++) {
      const g = lista[i];
      if (!g.viva) continue;
      mudou = true;
      g.v.y -= 11 * dt;
      g.p.addScaledVector(g.v, dt);
      if (g.p.y <= g.chao) {
        g.viva = false; gotas.setMatrixAt(i, nada);
        if (Math.random() < 0.35) marcar(respingos[iR = (iR + 1) % respingos.length], g.p.x, g.chao, g.p.z, g.cor, rnd(0.12, 0.34), 14, 0.12, 0);
        continue;
      }
      const vel = g.v.length();
      aux.position.copy(g.p);
      aux.quaternion.setFromUnitVectors(frente, dirAux.copy(g.v).divideScalar(vel || 1));
      aux.scale.set(g.r, g.r, g.r * (1 + vel * 0.55)); // estica na direção do voo
      aux.updateMatrix(); gotas.setMatrixAt(i, aux.matrix);
    }
    if (mudou) gotas.instanceMatrix.needsUpdate = true;
    for (const lote of [respingos, pocas]) for (const m of lote) {
      if (!m.dura) continue;
      if (m.espera > 0) { m.espera -= dt; continue; }
      m.t += dt;
      if (m.t >= m.dura) { m.dura = 0; m.m.visible = false; continue; }
      const k = Math.min(1, m.t / m.cresce), s = m.tam * (0.3 + 0.7 * (1 - (1 - k) * (1 - k)));
      m.m.visible = true; m.m.scale.set(s, 1, s);
      m.m.material.opacity = 0.9 * Math.min(1, (m.dura - m.t) / 4);
    }
    for (const n of nuvens) {
      n.t = Math.max(0, n.t - dt);
      n.s.visible = n.t > 0;
      if (!n.s.visible) continue;
      const k = n.t / 0.22;
      n.s.scale.setScalar(n.tam * (1.4 - k)); n.s.material.opacity = k * 0.7;
    }
  }

  function limpar() {
    for (let i = 0; i < N; i++) { lista[i].viva = false; gotas.setMatrixAt(i, nada); }
    gotas.instanceMatrix.needsUpdate = true;
    for (const m of [...respingos, ...pocas]) { m.dura = 0; m.m.visible = false; }
    for (const n of nuvens) { n.t = 0; n.s.visible = false; }
  }
  return { ferir, atualizar, limpar };
})();

`;

function trocar(alvo, novo) {
  if (h.split(alvo).length !== 2) throw new Error('Trecho nao encontrado ou repetido: ' + alvo);
  h = h.replace(alvo, () => novo);
}
const fn = 'function criarImpacto(x, y, z, forte = false, palha = false) {';
trocar(fn, codigo + fn);
const hit = 'e.peso = forte ? 1.5 : 1;';
trocar(hit, hit + '\n    sangueFx.ferir(inimigo, C, forte, e.vida <= dano);');
trocar('efx.atualizar(dt);', 'efx.atualizar(dt);\n  sangueFx.atualizar(dt);');
const rein = 'inimigos.forEach(i => i.reiniciar?.());';
h = h.split(rein).join('sangueFx.limpar(); ' + rein); // morte e descanso na fogueira

const js = h.split('<script type="module">')[1].split('</script>')[0];
const tmp = path.join(os.tmpdir(), 'jogo_check.mjs');
fs.writeFileSync(tmp, js);
cp.execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' });
fs.copyFileSync('Index.html', 'Index.backup.html');
fs.writeFileSync('Index.html', h);
console.log('OK');
