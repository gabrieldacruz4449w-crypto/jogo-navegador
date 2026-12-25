const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
process.chdir(__dirname);
let h = fs.readFileSync('Index.html', 'utf8');
if (h.includes('const furia')) { console.log('JA APLICADO'); process.exit(); }
function trocar(alvo, novo) {
  if (h.split(alvo).length !== 2) throw new Error('Trecho nao encontrado ou repetido: ' + alvo);
  h = h.replace(alvo, () => novo);
}

const codigo = `/* ========== FURIA DOS DOIS MACHADOS (poder do Guerreiro) ========== */
const furia = (() => {
  const escudo3d = cavaleiro3d.find(m => m.parent === heroi.bracoE.cotovelo);
  const bracoDir = cavaleiro3d.find(m => m.parent === heroi.bracoD.cotovelo);
  // antebraco esquerdo: copia espelhada do direito (sem a peca solta que fica atras dele)
  const g = bracoDir.geometry.clone(), pos = g.attributes.position, ind = g.index.array, novo = [];
  for (let i = 0; i < ind.length; i += 3) {
    const t = [ind[i], ind[i + 1], ind[i + 2]];
    if (t.every(v => pos.getZ(v) > -0.13)) novo.push(t[0], t[2], t[1]);
  }
  for (let i = 0; i < pos.count; i++) pos.setX(i, -pos.getX(i));
  g.setIndex(novo); g.computeVertexNormals();
  const antebraco = malha(g, bracoDir.material, -0.47, -1.32, 0, heroi.bracoE.cotovelo);
  antebraco.castShadow = true;
  const costas = new THREE.Group();
  costas.position.set(0, 0.33, -0.3); costas.rotation.y = 1.134;
  heroi.torso.add(costas);
  const machado = new THREE.Group(); machado.add(arma3d('machado'));
  heroi.bracoE.mao.add(machado);
  antebraco.visible = machado.visible = false;

  const eu = { t: 0 };
  let tempoF = 0, golpes = 0;
  function guardarEscudo(sim) {
    if (sim) { costas.add(escudo3d); escudo3d.position.set(-0.43, -1.14, 0.115); }
    else { heroi.bracoE.cotovelo.add(escudo3d); escudo3d.position.set(-0.47, -1.32, 0); }
    antebraco.visible = machado.visible = sim;
  }
  eu.ligar = () => { eu.t = 6; tempoF = 0; golpes = 0; jogador.defendendo = false; guardarEscudo(true); avisar('FURIA DOS DOIS MACHADOS'); };
  function acertar() {
    const p = heroi.raiz.position, giro = heroi.raiz.rotation.y;
    const dano = Math.round(armaAtual.dano[0] * 0.6 * mult('forca'));
    som(golpes % 2 ? 460 : 560, 90, 0.14, 'triangle');
    for (const ini of inimigos) {
      if (!ini.vivo) continue;
      const dx = ini.pos.x - p.x, dz = ini.pos.z - p.z, d = Math.hypot(dx, dz), dif = Math.atan2(dx, dz) - giro;
      if (d > 2.4 + ini.raio || Math.cos(dif) < 0.2) continue;
      ini.receberDano(dano, false);
      const k = d > 0 ? Math.max(0, d - ini.raio) / d : 0;
      criarImpacto(p.x + dx * k, 1.45, p.z + dz * k, false, ini.treino);
    }
  }
  // fase 0..1: levanta o machado, desce com forca e segura embaixo
  const altura = f => f < 0.55 ? suave(f / 0.55) : f < 0.75 ? 1 - suave((f - 0.55) / 0.2) : 0;
  eu.atualizar = dt => {
    if (!eu.t) return;
    eu.t = Math.max(0, eu.t - dt);
    if (!eu.t || jogador.morto || jogador.classe !== 'guerreiro') { eu.t = 0; guardarEscudo(false); return; }
    jogador.defendendo = false;
    if (esquiva.ativa) return;
    tempoF += dt;
    const p = heroi.raiz.position;
    if ((jogador.vel || 0) < 0.5) { // parado: vira para o inimigo mais proximo
      let alvo = null, menor = 3.5;
      for (const i of inimigos) { const d = Math.hypot(i.pos.x - p.x, i.pos.z - p.z); if (i.vivo && d < menor) { alvo = i; menor = d; } }
      if (alvo) {
        const dif = Math.atan2(alvo.pos.x - p.x, alvo.pos.z - p.z) - heroi.raiz.rotation.y;
        heroi.raiz.rotation.y += Math.atan2(Math.sin(dif), Math.cos(dif)) * Math.min(1, 10 * dt);
      }
    }
    while (tempoF >= 0.46 + 0.32 * golpes) { acertar(); golpes++; }
    const fase = (tempoF / 0.64) % 1;
    for (const [braco, lado, f] of [[heroi.bracoD, -1, fase], [heroi.bracoE, 1, (fase + 0.5) % 1]]) {
      const a = altura(f);
      braco.ombro.rotation.set(-0.5 - 2.1 * a, 0, lado * (0.15 + 0.3 * a));
      braco.cotovelo.rotation.x = -0.2 - 0.8 * a;
      (lado < 0 ? heroi.espada : machado).rotation.x = 1.9 - 0.6 * a;
    }
    heroi.torso.rotation.y = Math.sin(fase * Math.PI * 2) * 0.3;
    heroi.torso.rotation.x = 0.15;
  };
  return eu;
})();
`;
const ancora = 'const maoHeroi = heroi.espada.parent';
trocar(ancora, codigo + ancora);
trocar('animarHeroi(dt, tempo);\n  atualizarCamera(dt);', 'animarHeroi(dt, tempo);\n  furia.atualizar(dt);\n  atualizarCamera(dt);');
trocar('jogador.stamina -= custo - armaAtual.custo; comecarGolpe(2); ataque.mult = 3;', 'jogador.stamina -= custo; furia.ligar();');
trocar("['Golpe Devastador', 'um golpe com o triplo de dano', 'stamina', 45, 6]",
  "['Fúria dos Dois Machados', 'guarda o escudo e ataca com dois machados por 6 s', 'stamina', 45, 16]");
trocar('function iniciarAtaque() {', 'function iniciarAtaque() {\n  if (furia.t > 0) return;');
trocar('if (jogador.defendendo) {\n    const dif', 'if (jogador.defendendo && !furia.t) {\n    const dif');

const js = h.split('<script type="module">')[1].split('</script>')[0];
const tmp = path.join(os.tmpdir(), 'jogo_check.mjs');
fs.writeFileSync(tmp, js);
cp.execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' });
fs.copyFileSync('Index.html', 'Index.backup3.html');
fs.writeFileSync('Index.html', h);
console.log('OK');
