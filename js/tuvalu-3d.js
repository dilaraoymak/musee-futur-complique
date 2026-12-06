// =====================================================================
//  TUVALU EN 3D : L'HISTOIRE DE L'ÎLE, À TRAVERS LA BAIE VITRÉE DE LA SALLE DE TUVALU
// =====================================================================
// La même histoire que le tableau peint (js/galerie-disparus.js, TEXTES_TUVALU, 42 s en boucle), mais jouée dans un
// petit monde en 3D qu'on regarde à travers la grande baie vitrée de la salle de Tuvalu (js/salle-tuvalu.js), d'assez
// haut, comme un oiseau, depuis le haut d'une dune, de l'autre côté d'un chenal :
//   - le calme : l'île basse, ses cocotiers, la case au toit de chaume, les maisons au toit de tôle et leurs cuves,
//     l'église, les fosses de taro ; le lagon turquoise derrière, les autres îlots de l'atoll à l'horizon ; la mer ;
//     devant, notre dune de sable qui descend vers l'eau ;
//   - une tempête (le ciel s'assombrit, il pleut, des éclairs) et une grande marée : l'eau monte sur la plage, les
//     fosses de taro, le bas des maisons ; deux habitants marchent dans l'eau jusqu'à un bateau, et partent ;
//   - l'eau redescend : le sable reste mouillé, le taro jaunit, le sel blanchit la terre ;
//   - une deuxième tempête, une deuxième crue : les trois derniers habitants partent à leur tour ;
//   - l'eau redescend : l'île est toujours là, mais vide ; les fenêtres sont condamnées, la végétation a bruni ;
//     puis une brume de mer passe, et l'histoire recommence.
// C'est une vraie fenêtre : le petit monde a sa propre scène, filmée à chaque image depuis l'œil du joueur, à travers
// le cadre de la vitre (ce qu'on voit change quand on se déplace : on voit plus bas en s'approchant, plus à gauche en
// allant à droite...). L'image est posée sur la vitre. La vitre est « penchée » dans ce monde (inclinaison) : en
// regardant droit devant soi, on voit l'île d'en haut, comme un oiseau.
// Pour les petits ordinateurs : tout est très simple (quelques centaines de triangles par objet, les cocotiers et
// les buissons en « instances »), et le petit monde n'est filmé que si on voit la vitre.
//   options : { largeur, hauteur (la vitre), bas (du sol de la salle au bas de la vitre), resolution (la largeur de
//               l'image, en pixels), largeurLegende (le bandeau de la légende, sur le verre), vue: { cible (le point de l'île qu'on voit au milieu de la vitre), distance (de
//               la vitre à ce point), inclinaison (en radians), cap (en radians : vient-on de la droite ?) } }
//   Repère du groupe : la vitre est dans le plan (x, y), son milieu en (0, 0, 0), tournée vers les z positifs (la salle).
// Renvoie { groupe, animer(dt, oeil, voir), montrer(t, oeil), infos: { tempete, eclair, brume, texte } }.

function creerBaieTuvalu(THREE, renderer, { largeur = 6.4, hauteur = 3.2, bas = 0.35, resolution = 1280, reflets = null,
                                            largeurLegende = 3.3, vue = {} } = {}) {
  const lisse = lisseExpo;
  let g = 9157;
  const alea = () => { g = (g * 16807) % 2147483647; return (g - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);
  const couleur = (c) => new THREE.Color(c);

  // =====================================================================
  //  LA MAQUETTE
  // =====================================================================
  const scene = new THREE.Scene();
  const CIEL_CALME = couleur(0x8fc9e4), CIEL_ORAGE = couleur(0x3a4450), BRUME = couleur(0xd9e2e6);
  scene.background = CIEL_CALME.clone();
  scene.fog = new THREE.Fog(CIEL_CALME.clone(), 45, 170);
  const ciel = new THREE.HemisphereLight(0xd8ecf8, 0x6b5a3a, 1.15);
  const soleil = new THREE.DirectionalLight(0xfff1d6, 2.3);
  soleil.position.set(-12, 22, 9);
  scene.add(ciel, soleil);

  // --- L'île : une bande de terre très basse (14 m de demi-longueur, 3,4 m de demi-largeur), qui descend en pente
  // douce sous l'eau. e : 0 au milieu, 1 au bord ---
  const LX = 14, LZ = 3.4;
  const bordIle = (x, z) => Math.pow(Math.abs(x) / LX, 4) + Math.pow(z / LZ, 2);
  // (la hauteur de l'eau : la mer habituelle ; la plage et le bas de l'île noyés ; toute l'île sous l'eau, jusqu'au bas
  // des maisons — le sol de l'île est à 0,8 environ)
  const NIVEAUX = [0.0, 0.55, 0.92];
  function hauteurIle(x, z) {
    const b = 1 - bordIle(x, z);
    if (b <= 0) return z > 0 ? -0.08 - 3.4 * Math.min(1, -b * 0.8)     // (côté océan : de plus en plus profond)
                             : -0.08 - 0.6 * Math.min(1, -b * 1.4);     // (côté lagon : peu profond)
    return 0.95 * Math.pow(b, 0.55) - 0.08 + 0.06 * b * Math.sin(x * 1.3) * Math.sin(z * 2.1 + 1);
  }

  // --- Où est la baie vitrée dans ce petit monde : elle regarde la cible (le milieu du village) depuis le côté de
  // l'océan, un peu par la droite (cap), d'assez haut ; elle est penchée vers le bas (inclinaison) : ce qu'on voit
  // droit devant soi, à travers elle, descend de cet angle, comme le regard d'un oiseau ---
  const V = { cible: [0.5, 0, 0.6], distance: 15, inclinaison: 0.35, cap: 0.3, ...vue };
  const st = Math.sin(V.inclinaison), ct = Math.cos(V.inclinaison), sp = Math.sin(V.cap), cp = Math.cos(V.cap);
  const VN = new THREE.Vector3(ct * sp, st, ct * cp);              // la normale de la vitre (vers la salle)
  const VR = new THREE.Vector3(cp, 0, -sp);                         // sa droite (à plat)
  const VU = new THREE.Vector3(-st * sp, ct, -st * cp);             // son haut (penché)
  const VC = new THREE.Vector3(...V.cible).addScaledVector(VN, V.distance);     // son milieu
  const versIle = new THREE.Matrix4().makeBasis(VR, VU, VN).setPosition(VC);   // du repère de la vitre à celui de l'île
  const piedVitre = VC.clone().addScaledVector(VU, -(hauteur / 2 + bas));      // le sol de la salle, au pied de la vitre
  const AVANT = new THREE.Vector3(-sp, 0, -cp);                     // vers l'île, à plat
  // Notre dune, sous la vitre : a, vers la droite ; d, vers l'île (à plat), depuis le pied de la vitre. En haut, elle
  // continue le sol de la salle ; puis son flanc descend vers l'eau (le bord de l'eau ondule) ; un haut-fond de sable
  // (l'eau y est claire), puis le chenal, profond, jusqu'à l'île
  function hauteurDune(a, d) {
    const yHaut = piedVitre.y - 0.1 - Math.max(0, d) * Math.tan(V.inclinaison);
    const eau = 5.2 + 1.1 * Math.sin(a * 0.19 + 1.3) + 0.6 * Math.sin(a * 0.47);
    const flanc = 1 - lisse(0.5, eau, d);
    const y = Math.min(yHaut, (piedVitre.y - 0.1) * Math.pow(flanc, 1.4)) + 0.05 * Math.sin(a * 1.7 + d * 0.9) * flanc;
    return y - 0.55 * lisse(eau - 0.3, eau + 3, d) - 2.9 * lisse(eau + 3, eau + 6.5, d);
  }
  const surDune = (a, d) => piedVitre.clone().addScaledVector(VR, a).addScaledVector(AVANT, d).setY(hauteurDune(a, d));
  const SABLE = couleur(0xd9c79b), SABLE_MOUILLE = couleur(0xa69472), SABLE_FOND = couleur(0xc9b88e), PROFOND = couleur(0x15435c);
  const HERBE = couleur(0x4f7d37), HERBE_SECHE = couleur(0x8c7d48), HERBE_2 = couleur(0x3f6c2e);
  const terrain = (() => {
    const geo = new THREE.PlaneGeometry(60, 12, 120, 30).rotateX(-Math.PI / 2);
    const p = geo.attributes.position, n = p.count;
    const couleurs = new Float32Array(n * 3);
    const nature = new Float32Array(n);                         // 0 : sable, 1 : végétation (et entre les deux)
    const varie = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), z = p.getZ(i), h = hauteurIle(x, z);
      p.setY(i, h);
      nature[i] = Math.min(1, Math.max(0, (h - 0.26) / 0.14));
      varie[i] = alea();
    }
    geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    const c = new THREE.Color(), herbe = new THREE.Color(), sable = new THREE.Color();
    // (les couleurs : le sable, mouillé ou non ; la végétation, verte ou brunie)
    mesh.userData.colorier = (mouille, brunie) => {
      for (let i = 0; i < n; i++) {
        const h = p.getY(i);
        herbe.copy(varie[i] < 0.5 ? HERBE : HERBE_2).lerp(HERBE_SECHE, brunie * (0.6 + 0.4 * varie[i]));
        if (h < 0) sable.copy(SABLE_FOND).lerp(PROFOND, Math.min(1, -h / 2.5));
        else sable.copy(SABLE).lerp(SABLE_MOUILLE, h < NIVEAUX[2] ? mouille : 0);
        c.copy(sable).lerp(herbe, nature[i]);
        couleurs[i * 3] = c.r; couleurs[i * 3 + 1] = c.g; couleurs[i * 3 + 2] = c.b;
      }
      geo.attributes.color.needsUpdate = true;
    };
    mesh.userData.colorier(0, 0);
    return mesh;
  })();
  scene.add(terrain);
  // Notre dune (sous la baie vitrée) : du sable sec, mouillé au bord de l'eau, puis le fond sableux qui s'enfonce
  const dune = (() => {
    const geo = new THREE.PlaneGeometry(56, 16, 112, 48);              // (a de -28 à 28 ; d de -2 à 14)
    const p = geo.attributes.position, n = p.count;
    const couleurs = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = p.getX(i), d = p.getY(i) + 6, w = surDune(a, d), y = w.y;
      p.setXYZ(i, w.x, y, w.z);
      if (y > 0.25) c.copy(SABLE).lerp(SABLE_MOUILLE, 0.12 * alea());
      else if (y > -0.05) c.copy(SABLE_MOUILLE);
      else c.copy(SABLE_FOND).lerp(PROFOND, Math.min(1, -y / 2.5));
      c.toArray(couleurs, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  })();
  scene.add(dune);
  // Le fond du lagon (derrière l'île, peu profond, sableux) et le fond de l'océan (devant, profond et sombre)
  const fondLagon = new THREE.Mesh(new THREE.PlaneGeometry(120, 34).rotateX(-Math.PI / 2),
                                   new THREE.MeshStandardMaterial({ color: 0xbfae84, roughness: 1 }));
  fondLagon.position.set(0, -0.7, -22);
  const fondOcean = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
                                   new THREE.MeshStandardMaterial({ color: 0x0d3a55, roughness: 1 }));
  fondOcean.position.y = -3.5;
  scene.add(fondLagon, fondOcean);
  // Les autres îlots de l'atoll, au loin, de l'autre côté du lagon
  {
    const ilots = [];
    for (let k = 0; k < 9; k++) {
      const x = -60 + k * 15 + entre(-4, 4), z = -39 + entre(-3, 3);
      const sable = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(entre(3, 6), 0.35, entre(1.2, 2)).translate(x, -0.15, z);
      ilots.push(sable);
    }
    const vert = [];
    for (let k = 0; k < 40; k++) {
      const x = -62 + alea() * 124, z = -39 + entre(-1.5, 1.5);
      vert.push(new THREE.SphereGeometry(entre(0.6, 1.2), 7, 5).scale(1.4, 0.9, 1).translate(x, entre(0.3, 0.7), z));
    }
    for (const [geos, c] of [[ilots, 0xd6c49a], [vert, 0x3f6a33]]) {
      scene.add(new THREE.Mesh(outilsFusion(geos), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })));
    }
  }

  // --- L'eau : une grande surface qui monte et descend, avec des vaguelettes qui glissent, un peu transparente
  // (on voit le sable sous le lagon) ; l'écume le long de la côte ---
  const texVagues = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(120,170,200,0.55)'; x.lineWidth = 2;
    for (let k = 0; k < 70; k++) {
      const px = entre(0, 256), py = entre(0, 256), l = entre(12, 34);
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 3, px + l, py); x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 40);
    return t;
  })();
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x2f93b4, map: texVagues, transparent: true, opacity: 0.74, roughness: 0.18,
                                     metalness: 0.05 }));
  scene.add(eau);
  // L'écume : un anneau qui suit la côte (la forme de l'île à cette hauteur d'eau)
  const ecume = (() => {
    const pts = [], N = 96;
    for (let k = 0; k <= N; k++) {
      const phi = k / N * Math.PI * 2, s = Math.sin(phi), cc = Math.cos(phi);
      const c4 = Math.sign(cc) * Math.pow(Math.max(0, 1 - s * s), 0.25);
      pts.push([LX * c4, LZ * s]);
    }
    const pos = [], uv = [], idx = [];
    pts.forEach(([x, z], k) => {
      pos.push(x * 0.99, 0, z * 0.95, x * 1.03, 0, z * 1.16);          // (le bord intérieur, le bord extérieur)
      uv.push(k / 8, 0, k / 8, 1);
      if (k < pts.length - 1) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    // (une image : blanche contre la terre, qui s'efface vers le large, avec des trous comme de l'écume)
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const x = c.getContext('2d');
    const d = x.createLinearGradient(0, 0, 0, 64);
    d.addColorStop(0, 'rgba(255,255,255,0.95)'); d.addColorStop(0.35, 'rgba(240,248,255,0.55)'); d.addColorStop(1, 'rgba(240,248,255,0)');
    x.fillStyle = d; x.fillRect(0, 0, 128, 64);
    x.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 90; k++) { x.beginPath(); x.arc(entre(0, 128), entre(10, 64), entre(2, 6), 0, Math.PI * 2); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false,
                                                             side: THREE.DoubleSide }));
  })();
  scene.add(ecume);

  // --- Les fosses de taro (deux grands carrés de feuilles, un peu creusés) ---
  const VERT_TARO = couleur(0x4a8f38), BRUN_TARO = couleur(0xa88a48);
  const matTaro = new THREE.MeshStandardMaterial({ color: VERT_TARO.clone(), roughness: 0.9 });
  for (const [x, z] of [[-9.6, 0.3], [-3.6, -1.5]]) {
    const y = hauteurIle(x, z);
    const fosse = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 1.3), matTaro);
    fosse.position.set(x, y + 0.02, z);
    scene.add(fosse);
    const feuilles = [];                                                // les grandes feuilles
    for (let k = 0; k < 14; k++) {
      feuilles.push(new THREE.ConeGeometry(0.16, 0.36, 5).rotateX(Math.PI).translate(x + entre(-0.95, 0.95), y + 0.25, z + entre(-0.5, 0.5)));
    }
    scene.add(new THREE.Mesh(outilsFusion(feuilles), matTaro));
  }

  // --- Les maisons : la case au toit de chaume, deux maisons au toit de tôle (et leurs cuves d'eau de pluie),
  // l'église et son clocher. Les fenêtres, et les planches qui les condamnent à la fin ---
  const mat = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const matBoisCase = mat(0x9a7a52), matChaume = mat(0xb89a5c), matTole = mat(0x8e9396, 0.55), matRouille = mat(0x8a5a3a, 0.7);
  const matFenetre = mat(0x2a3440, 0.4), matPlanche = mat(0x7a5a3a), matCuve = mat(0xd8dcd8, 0.5);
  const planches = [];
  const maisons = new THREE.Group();
  const poser = (objet, x, z, angle = 0) => { objet.position.set(x, hauteurIle(x, z), z); objet.rotation.y = angle; maisons.add(objet); return objet; };
  function fenetres(groupe, l, h, p, nb, y) {
    for (let k = 0; k < nb; k++) {
      const fx = -l / 2 + (k + 1) * l / (nb + 1);
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.02), matFenetre);
      f.position.set(fx, y, p / 2 + 0.011);
      groupe.add(f);
      const planche = new THREE.Group();                                  // deux planches en croix
      for (const a of [0.5, -0.5]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.02), matPlanche);
        b.rotation.z = a;
        planche.add(b);
      }
      planche.position.set(fx, y, p / 2 + 0.03);
      planche.visible = false;
      groupe.add(planche);
      planches.push(planche);
    }
  }
  // la case traditionnelle (fale) : des poteaux, un toit de chaume en pyramide
  const fale = new THREE.Group();
  for (const [px, pz] of [[-0.8, -0.55], [0.8, -0.55], [-0.8, 0.55], [0.8, 0.55]]) {
    const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6), matBoisCase);
    poteau.position.set(px, 0.37, pz);
    fale.add(poteau);
  }
  const sol = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.3), matBoisCase);
  sol.position.y = 0.12;
  const toitCase = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.9, 4).rotateY(Math.PI / 4).scale(1.15, 1, 0.85), matChaume);
  toitCase.position.y = 1.15;
  fale.add(sol, toitCase);
  poser(fale, -6.4, -0.5, 0.15);
  // une maison au toit de tôle (un toit à deux pans), avec sa cuve
  function maisonTole(x, z, angle, couleurMurs) {
    const m = new THREE.Group();
    const L = 1.9, H = 0.95, P = 1.3;
    const murs = new THREE.Mesh(new THREE.BoxGeometry(L, H, P), mat(couleurMurs));
    murs.position.y = H / 2;
    const forme = new THREE.Shape();
    forme.moveTo(-P / 2 - 0.15, 0); forme.lineTo(0, 0.55); forme.lineTo(P / 2 + 0.15, 0); forme.closePath();
    const toit = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: L + 0.25, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-(L + 0.25) / 2, 0, 0), matTole);
    toit.position.y = H;
    const tache = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25).rotateX(-Math.PI / 2 + 0.7), matRouille);   // un peu de rouille
    tache.position.set(0.4, H + 0.3, 0.2);
    const porte = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.55, 0.02), matPlanche);
    porte.position.set(-0.55, 0.28, P / 2 + 0.011);
    m.add(murs, toit, tache, porte);
    fenetres(m, L - 0.4, H, P, 2, 0.58);
    const cuve = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.75, 12), matCuve);
    cuve.position.set(L / 2 + 0.45, 0.37, 0.15);
    m.add(cuve);
    return poser(m, x, z, angle);
  }
  maisonTole(-1.6, 0.3, -0.08, 0xd8c6a2);
  maisonTole(2.4, -0.9, 0.12, 0xa9c2c4);
  // l'église et son clocher
  {
    const e = new THREE.Group();
    const nef = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.5), mat(0xece6da));
    nef.position.y = 0.65;
    const forme = new THREE.Shape();
    forme.moveTo(-0.9, 0); forme.lineTo(0, 0.75); forme.lineTo(0.9, 0); forme.closePath();
    const toit = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 2.8, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-1.4, 0, 0), mat(0x8c3b32, 0.7));
    toit.position.y = 1.3;
    const tour = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4, 0.7), mat(0xece6da));
    tour.position.set(-1.55, 1.2, 0);
    const fleche = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 4).rotateY(Math.PI / 4), mat(0x8c3b32, 0.7));
    fleche.position.set(-1.55, 2.85, 0);
    const croix = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), mat(0xf4efe2));
    croix.position.set(-1.55, 3.45, 0);
    e.add(nef, toit, tour, fleche, croix);
    fenetres(e, 2.2, 1.3, 1.5, 3, 0.8);
    poser(e, 6.6, 0.1, -0.05);
  }
  scene.add(maisons);
  // le linge qui sèche entre deux poteaux, une pirogue à balancier sur la plage
  {
    const corde = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.01, 0.01), mat(0xeeeeee));
    corde.position.set(0.4, hauteurIle(0.4, 1.6) + 0.7, 1.6);
    scene.add(corde);
    ['#d9534f', '#f0ad4e', '#5bc0de', '#ffffff'].forEach((c, k) => {
      const linge = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.3), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide }));
      linge.position.set(-0.2 + k * 0.38, corde.position.y - 0.16, 1.6);
      scene.add(linge);
    });
  }
  const pirogue = new THREE.Group();
  {
    const coque = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 2.0, 8, 1).rotateZ(Math.PI / 2).scale(1, 0.6, 1), mat(0x6b4a2e));
    const balancier = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6).rotateZ(Math.PI / 2), mat(0x8a6a44));
    balancier.position.z = 0.7;
    const bras = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.75), mat(0x8a6a44));
    bras.position.z = 0.35;
    pirogue.add(coque, balancier, bras);
    pirogue.position.set(-11.2, hauteurIle(-11.2, 2.4) + 0.08, 2.4);
    pirogue.rotation.y = 0.3;
    scene.add(pirogue);
  }

  // --- Les cocotiers (en « instances » : un tronc courbé et une couronne de palmes chacun) et les buissons ---
  const occupe = [[-6.4, -0.5, 1.6], [-1.6, 0.3, 1.6], [2.4, -0.9, 1.6], [6.6, 0.1, 2.2], [-9.6, 0.3, 1.5], [-3.6, -1.5, 1.4], [0.4, 1.6, 1]];
  const libre = (x, z) => bordIle(x, z) < 0.8 && occupe.every(([ox, oz, r]) => Math.hypot(x - ox, z - oz) > r);
  const places = [];
  while (places.length < 30) {
    const x = entre(-13, 13), z = entre(-3, 3);
    if (libre(x, z)) places.push([x, z]);
  }
  // (et quatre sur notre dune, de chaque côté de la vue, penchés vers l'extérieur : a, d, taille, penchés à droite ?)
  for (const [a, d, taille, droite] of [[-7.2, 1.2, 1.4, false], [-9.4, 3.4, 1.2, false], [7.6, 1.6, 1.45, true], [10.2, 3.8, 1.15, true]]) {
    const w = surDune(a, d);
    places.push([w.x, w.z, w.y - 0.05, taille, droite ? V.cap : Math.PI + V.cap]);
  }
  const geoTronc = (() => {
    const geo = new THREE.CylinderGeometry(0.06, 0.1, 2.6, 6, 6).translate(0, 1.3, 0);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.08 * y * y); }   // courbé
    geo.computeVertexNormals();
    return geo;
  })();
  const geoCouronne = (() => {
    const palmes = [];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      const palme = new THREE.ConeGeometry(0.16, 1.3, 4).rotateZ(-Math.PI / 2).scale(1, 0.25, 1).translate(0.65, 0, 0)
        .rotateZ(-0.45).rotateY(a);
      palmes.push(palme);
    }
    const g = outilsFusion(palmes);
    return g.translate(0.54, 2.6, 0);
  })();
  function outilsFusion(geos) {                                        // (assemble des géométries non indexées)
    const pos = [], nor = [];
    for (const geo of geos) {
      const ni = geo.index ? geo.toNonIndexed() : geo;
      pos.push(...ni.attributes.position.array);
      ni.computeVertexNormals();
      nor.push(...ni.attributes.normal.array);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return out;
  }
  const PALME = couleur(0x3f7a2c), PALME_SECHE = couleur(0x9a8340);
  const matTronc = mat(0x7a6047), matCouronne = new THREE.MeshStandardMaterial({ color: PALME.clone(), roughness: 0.8, side: THREE.DoubleSide });
  const troncs = new THREE.InstancedMesh(geoTronc, matTronc, places.length);
  const couronnes = new THREE.InstancedMesh(geoCouronne, matCouronne, places.length);
  const cocotiers = places.map(([x, z, y, taille, angle]) => ({ x, z, y: y ?? hauteurIle(x, z), angle: angle ?? entre(0, Math.PI * 2),
                                                                taille: taille ?? entre(0.8, 1.15), phase: entre(0, 6) }));
  scene.add(troncs, couronnes);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  function placerCocotiers(t, vent) {
    cocotiers.forEach((c, k) => {
      e3.set((0.015 + 0.06 * vent) * Math.sin(t * (1.1 + 1.6 * vent) + c.phase), c.angle, (0.015 + 0.06 * vent) * Math.cos(t * 1.3 + c.phase));
      q.setFromEuler(e3);
      m4.compose(v3.set(c.x, c.y, c.z), q, s3.setScalar(c.taille));
      troncs.setMatrixAt(k, m4);
      couronnes.setMatrixAt(k, m4);
    });
    troncs.instanceMatrix.needsUpdate = couronnes.instanceMatrix.needsUpdate = true;
  }
  {
    const buissons = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.45, 0), mat(0x3d6b2c), 46);
    let k = 0;
    while (k < 46) {
      const x = entre(-13.5, 13.5), z = entre(-3.2, 3.2);
      if (!libre(x, z)) continue;
      m4.compose(v3.set(x, hauteurIle(x, z) + 0.15, z), q.identity(), s3.set(entre(0.7, 1.4), entre(0.5, 0.9), entre(0.7, 1.3)));
      buissons.setMatrixAt(k++, m4);
    }
    scene.add(buissons);
    // (et des touffes d'herbe de dune et quelques buissons sur notre dune, surtout sur les côtés)
    const herbes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 0), mat(0x6f8a3c), 22);
    for (let j = 0; j < 22; j++) {
      const cote = j % 2 ? 1 : -1, a = cote * entre(3.5, 12), d = entre(0.6, 3.6);
      m4.compose(surDune(a, d), q.identity(), s3.set(entre(0.8, 1.8), entre(0.35, 0.7), entre(0.8, 1.6)));
      herbes.setMatrixAt(j, m4);
    }
    scene.add(herbes);
  }

  // --- Le sel qui blanchit la terre : des taches blanches posées au sol ---
  const texSel = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const r = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    r.addColorStop(0, 'rgba(245,242,232,0.95)'); r.addColorStop(0.6, 'rgba(240,236,224,0.6)'); r.addColorStop(1, 'rgba(240,236,224,0)');
    x.fillStyle = r; x.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 300; k++) { x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(entre(10, 118), entre(10, 118), 2, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const matSel = new THREE.MeshBasicMaterial({ map: texSel, transparent: true, opacity: 0, depthWrite: false });
  for (let k = 0; k < 16; k++) {
    let x, z;
    do { x = entre(-12.5, 12.5); z = entre(-2.8, 2.8); } while (bordIle(x, z) > 0.85);
    const tache = new THREE.Mesh(new THREE.PlaneGeometry(entre(1.2, 2.6), entre(0.8, 1.6)).rotateX(-Math.PI / 2).rotateY(entre(0, 3)), matSel);
    tache.position.set(x, hauteurIle(x, z) + 0.03, z);
    scene.add(tache);
  }

  // --- Les habitants (cinq petits personnages) : le groupe A (2) part à la première crue, le groupe B (3) à la
  // deuxième ; chacun marche jusqu'au bateau, avec un baluchon ---
  const peau = mat(0x8a5a3a);
  const ATTENTE = new THREE.Vector3(3.4, 0, 4.2);                         // là où le bateau les attend (au milieu du tableau)
  const ARRIVEE = new THREE.Vector3(3.2, 0, 2.75);                        // là où ils montent dans le bateau (dans l'eau)
  const habitants = [
    ['A', -1.0, 1.3, 0xd9534f], ['A', -0.2, 1.1, 0x337ab7],
    ['B', 2.0, 0.5, 0xf0ad4e], ['B', 3.0, 0.4, 0x5cb85c], ['B', 5.4, 1.4, 0xffffff],
  ].map(([groupe, x, z, c], k) => {
    const h = new THREE.Group();
    const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.5, 8), mat(c));
    corps.position.y = 0.4;
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), peau);
    tete.position.y = 0.76;
    const jambes = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.2, 6), mat(0x2b2b33));
    jambes.position.y = 0.1;
    const baluchon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(0xc9a56e));
    baluchon.position.set(0.12, 0.62, -0.12);
    baluchon.visible = false;
    h.add(corps, tete, jambes, baluchon);
    scene.add(h);
    return { mesh: h, baluchon, groupe, x, z, phase: k * 1.7 };
  });

  // --- Les deux bateaux à moteur : ils arrivent (d'en bas à droite), attendent devant le village, puis s'en vont le
  // long de la côte vers la gauche, de plus en plus petits, et sortent du tableau ---
  const texSillage = (() => {                                            // (un sillage d'écume : large et pâle au loin,
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; //  étroit et blanc contre le bateau, à droite)
    const x = c.getContext('2d');
    for (let k = 0; k < 128; k++) {
      const f = k / 127, demi = 5 + 25 * (1 - f);
      const d = x.createLinearGradient(0, 32 - demi, 0, 32 + demi);
      d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.5, `rgba(255,255,255,${0.9 * f * f})`); d.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = d; x.fillRect(k, 32 - demi, 1, 2 * demi);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const bateaux = [0, 1].map(() => {
    const b = new THREE.Group();
    const forme = new THREE.Shape();
    forme.moveTo(-1.1, 0.2); forme.lineTo(1.0, 0.2); forme.lineTo(1.35, 0.42); forme.lineTo(-1.15, 0.42); forme.closePath();
    const coque = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 0.8, bevelEnabled: false }).translate(0, -0.2, -0.4), mat(0xf2f2ee, 0.5));
    const bande = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.82), mat(0x2f5f8f));
    bande.position.y = 0.17;
    const cabine = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.6), mat(0xe8e2d4));
    cabine.position.set(-0.4, 0.42, 0);
    const moteur = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), mat(0x333333));
    moteur.position.set(-1.25, 0.2, 0);
    const passagers = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), peau);
      p.position.set(0.15 + k * 0.28, 0.48, (k % 2 ? 0.15 : -0.15));
      passagers.add(p);
    }
    passagers.visible = false;
    const sillage = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.1).rotateX(-Math.PI / 2).translate(-2.75, 0.2, 0),
      new THREE.MeshBasicMaterial({ map: texSillage, transparent: true, opacity: 0, depthWrite: false }));
    sillage.renderOrder = 1;                                             // (après l'eau, juste au-dessus)
    b.add(coque, bande, cabine, moteur, passagers, sillage);
    b.visible = false;
    scene.add(b);
    return { mesh: b, passagers, sillage };
  });

  // --- La pluie : des traits qui tombent en biais ---
  const NB_GOUTTES = 600;
  const gouttes = new Float32Array(NB_GOUTTES * 6);
  const departGouttes = [];
  for (let k = 0; k < NB_GOUTTES; k++) departGouttes.push([entre(-26, 26), entre(0, 16), entre(-14, 20)]);
  const geoPluie = new THREE.BufferGeometry();
  geoPluie.setAttribute('position', new THREE.BufferAttribute(gouttes, 3));
  // (les gouttes ne marquent pas la profondeur, et passent après l'eau : sinon, même invisibles, elles « perçaient »
  // la mer et on voyait le sable du fond à travers, en traits figés, après la tempête)
  const pluie = new THREE.LineSegments(geoPluie, new THREE.LineBasicMaterial({ color: 0xaebccb, transparent: true, opacity: 0,
                                                                                depthWrite: false }));
  pluie.frustumCulled = false;
  pluie.renderOrder = 2;
  pluie.visible = false;
  scene.add(pluie);
  let chute = 0;
  function placerPluie(dt, force) {
    chute += dt * (14 + 6 * force);
    for (let k = 0; k < NB_GOUTTES; k++) {
      const [x, y0, z] = departGouttes[k];
      const y = ((y0 - chute) % 16 + 16) % 16;
      const i = k * 6;
      gouttes[i] = x + y * 0.12; gouttes[i + 1] = y; gouttes[i + 2] = z;
      gouttes[i + 3] = x + (y + 0.7) * 0.12 + 0.08; gouttes[i + 4] = y + 0.7; gouttes[i + 5] = z;
    }
    geoPluie.attributes.position.needsUpdate = true;
  }

  // =====================================================================
  //  LA VITRE : le petit monde filmé depuis l'œil du joueur, à travers le cadre de la vitre ; la légende de
  //  l'histoire, écrite sur le verre (en bas) ; un léger reflet de la salle sur le verre
  // =====================================================================
  const groupe = new THREE.Group();
  const H_IMAGE = Math.round(resolution * hauteur / largeur);
  const image = new THREE.WebGLRenderTarget(resolution, H_IMAGE, { type: THREE.HalfFloatType, samples: 4 });
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur),
                               new THREE.MeshBasicMaterial({ map: image.texture, toneMapped: false, fog: false }));
  groupe.add(vitre);
  const reflet = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), new THREE.MeshStandardMaterial({
    color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.04, metalness: 1, envMap: reflets, envMapIntensity: 1,
    depthWrite: false, fog: false }));
  reflet.position.z = 0.004;
  reflet.renderOrder = 21;
  groupe.add(reflet);
  // la légende : un bandeau sombre et transparent, écrit en blanc sur le verre, en bas, au milieu
  const LL = Math.min(largeur * 0.72, largeurLegende), HL = 0.3;                // (entre les deux montants de la baie)
  const cL = document.createElement('canvas'); cL.width = 2048; cL.height = Math.round(2048 * HL / LL);
  const xL = cL.getContext('2d');
  const texLegende = new THREE.CanvasTexture(cL); texLegende.colorSpace = THREE.SRGBColorSpace;
  const legende = new THREE.Mesh(new THREE.PlaneGeometry(LL, HL),
                                 new THREE.MeshBasicMaterial({ map: texLegende, transparent: true, depthWrite: false, fog: false }));
  legende.position.set(0, -hauteur / 2 + 0.36, 0.006);
  legende.renderOrder = 22;
  groupe.add(legende);
  let texteMontre = null;
  function ecrire(texte) {
    if (texte === texteMontre) return;
    texteMontre = texte;
    const W = cL.width, Hc = cL.height, r = Hc / 2;
    xL.clearRect(0, 0, W, Hc);
    xL.fillStyle = 'rgba(14,20,26,0.55)';
    xL.beginPath(); xL.moveTo(r, 0); xL.lineTo(W - r, 0); xL.arc(W - r, r, r, -Math.PI / 2, Math.PI / 2);
    xL.lineTo(r, Hc); xL.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); xL.fill();
    // (la taille des lettres : la plus grande qui tient dans le bandeau)
    let taille = Math.round(Hc * 0.42);
    const police = () => `italic ${taille}px Georgia, "Times New Roman", serif`;
    xL.font = police();
    while (xL.measureText(texte).width > W - 1.6 * r && taille > 20) { taille -= 2; xL.font = police(); }
    xL.fillStyle = '#f6f1e4';
    xL.textAlign = 'center'; xL.textBaseline = 'middle';
    xL.fillText(texte, W / 2, Hc * 0.53);
    texLegende.needsUpdate = true;
  }

  // La caméra : à l'œil du joueur, mais dans le petit monde ; tournée comme la vitre ; son cadre est celui de la
  // vitre (et sa limite la plus proche est la vitre elle-même : rien de ce petit monde ne passe dans la salle)
  const camera = new THREE.PerspectiveCamera();
  camera.quaternion.setFromRotationMatrix(versIle);
  const inverse = new THREE.Matrix4(), oeilVitre = new THREE.Vector3();
  function filmer(oeil) {
    groupe.updateWorldMatrix(true, false);
    inverse.copy(groupe.matrixWorld).invert();
    oeilVitre.copy(oeil).applyMatrix4(inverse);                        // l'œil, dans le repère de la vitre
    const z = Math.max(0.05, oeilVitre.z);
    camera.projectionMatrix.makePerspective(-largeur / 2 - oeilVitre.x, largeur / 2 - oeilVitre.x,
                                            hauteur / 2 - oeilVitre.y, -hauteur / 2 - oeilVitre.y, z, z + 400);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.position.copy(oeilVitre).setZ(z).applyMatrix4(versIle);
    camera.updateMatrixWorld();
    const avant = renderer.getRenderTarget();
    renderer.setRenderTarget(image);
    renderer.render(scene, camera);
    renderer.setRenderTarget(avant);
  }

  // =====================================================================
  //  TOUT RÉGLER POUR UN MOMENT t DE LA BOUCLE (de 0 à 42 s) — le même minutage que le tableau peint
  // =====================================================================
  const DUREE = 42;
  function niveauEau(t) {                                                // (NIVEAUX : tout en haut, avec l'île)
    const de = (a, b, v1, v2) => v1 + (v2 - v1) * lisse(a, b, t);
    if (t < 6) return NIVEAUX[0];
    if (t < 10) return de(6, 10, NIVEAUX[0], NIVEAUX[1]);
    if (t < 16) return de(10, 13, NIVEAUX[1], NIVEAUX[2]);
    if (t < 24) return de(16, 21, NIVEAUX[2], NIVEAUX[0]);
    if (t < 31) return de(24, 28, NIVEAUX[0], NIVEAUX[2]);
    return de(31, 35, NIVEAUX[2], NIVEAUX[0]);
  }
  const ECLAIRS = [7.6, 8.4, 11.9, 25.6, 26.3, 29.1];
  const infos = { tempete: 0, eclair: 0, brume: 1, texte: '' };
  let derniers = { mouille: -1, brunie: -1 };
  const c1 = new THREE.Color();
  function etat(t, dt) {
    const tempete = lisse(4.5, 7, t) * (1 - lisse(14, 17, t)) + lisse(22.5, 25, t) * (1 - lisse(29, 32, t));
    // le ciel, la brume, la lumière (et les éclairs) ; entre deux tours, une brume de mer passe et cache tout
    const brume = Math.max(lisse(39.5, 41.5, t), 1 - lisse(0, 1.4, t));
    scene.background.copy(CIEL_CALME).lerp(CIEL_ORAGE, tempete).lerp(BRUME, brume);
    scene.fog.color.copy(scene.background);
    scene.fog.near = (45 - 28 * tempete) * (1 - brume) + brume; scene.fog.far = (170 - 80 * tempete) * (1 - brume) + 12 * brume;
    const eclair = ECLAIRS.reduce((m, te) => Math.max(m, t >= te && t < te + 0.18 ? 1 - (t - te) / 0.18 : 0), 0) * tempete;
    ciel.intensity = 1.15 - 0.55 * tempete + 2.2 * eclair;
    soleil.intensity = 2.3 - 1.8 * tempete;
    pluie.visible = tempete > 0.01;                                      // (hors des tempêtes : plus de pluie du tout)
    pluie.material.opacity = 0.42 * tempete;
    if (pluie.visible) placerPluie(dt, tempete);
    // l'eau, ses vaguelettes, l'écume
    const niveau = niveauEau(t) + (0.02 + 0.05 * tempete) * Math.sin(t * 2.3);
    eau.position.y = niveau;
    texVagues.offset.x = (texVagues.offset.x + dt * (0.01 + 0.04 * tempete)) % 1;
    texVagues.offset.y = (texVagues.offset.y + dt * (0.006 + 0.02 * tempete)) % 1;
    eau.material.color.copy(c1.set(0x2f93b4)).lerp(c1.set(0x3d6f80), tempete * 0.7);
    const b = Math.pow((niveau + 0.08) / 0.95, 1 / 0.55), eBord = Math.max(0.05, 1 - b);
    ecume.position.y = niveau + 0.01;
    ecume.scale.set(Math.pow(eBord, 0.25), 1, Math.sqrt(eBord));
    ecume.material.opacity = (0.3 + 0.25 * tempete) * (1 - lisse(0.55, 0.85, niveau));   // (plus d'écume : l'île est sous l'eau)
    ecume.material.map.offset.x = (ecume.material.map.offset.x + dt * (0.05 + 0.15 * tempete)) % 1;
    // le sable mouillé, la végétation qui brunit, le taro qui jaunit, le sel, l'abandon
    const mouille = Math.max(lisse(16, 19, t) * (1 - lisse(21, 26, t)), lisse(31, 34, t) * (1 - lisse(36, 40, t)), tempete * 0.6);
    const brunie = 0.35 * lisse(17, 21, t) + 0.65 * lisse(31, 35, t);
    if (Math.abs(mouille - derniers.mouille) > 0.02 || Math.abs(brunie - derniers.brunie) > 0.02) {
      terrain.userData.colorier(mouille, brunie);
      derniers = { mouille, brunie };
    }
    matTaro.color.copy(VERT_TARO).lerp(BRUN_TARO, lisse(17, 21, t));
    matCouronne.color.copy(PALME).lerp(PALME_SECHE, brunie);
    matSel.opacity = Math.max(0.5 * lisse(17, 21, t), 0.9 * lisse(31, 35, t));
    const condamne = t >= 33;
    for (const p of planches) p.visible = condamne;
    matChaume.color.set(0xb89a5c).lerp(c1.set(0x6e5c3c), lisse(32, 35, t));
    // les cocotiers au vent
    placerCocotiers(t, tempete);
    // les habitants : le groupe A part vers le bateau (12 → 14,2), le groupe B plus tard (27 → 29,2)
    for (const h of habitants) {
      const [d0, d1] = h.groupe === 'A' ? [12, 14.2] : [27, 29.2];
      const u = lisse(d0, d1, t);
      h.mesh.visible = t < d1;
      h.baluchon.visible = t > d0 - 0.5;
      const x = h.x + (ARRIVEE.x - h.x) * u, z = h.z + (ARRIVEE.z - h.z) * u;
      const enMarche = u > 0 && u < 1;
      h.mesh.position.set(x, hauteurIle(x, z) + (enMarche ? 0.04 * Math.abs(Math.sin(t * 9 + h.phase)) : 0), z);
      h.mesh.rotation.y = enMarche ? Math.atan2(ARRIVEE.x - h.x, ARRIVEE.z - h.z) : h.phase;
    }
    // les bateaux : ils arrivent (2 s), attendent devant le village, leurs passagers montent, puis ils s'en vont vers
    // la gauche, le long de la côte (la proue, vers -x, suit le chemin)
    bateaux.forEach((bt, k) => {
      const [arrive, part, fin] = k === 0 ? [10.6, 14.4, 19.5] : [25.6, 29.4, 34.5];
      const visible = t >= arrive && t < fin;
      bt.mesh.visible = visible;
      if (!visible) return;
      const venue = lisse(arrive, arrive + 2, t), u = lisse(part, fin, t);
      bt.passagers.visible = t >= part - 0.3;
      const x = ATTENTE.x + 10 * (1 - venue) - 24 * u * u, z = ATTENTE.z + 2.6 * (1 - venue) + 0.6 * u * u;
      bt.mesh.position.set(x, niveauEau(t) - 0.08 + (0.03 + 0.05 * tempete) * Math.sin(t * 3 + k), z);
      bt.mesh.rotation.set((0.03 + 0.05 * tempete) * Math.sin(t * 2.4 + k), Math.PI - 0.255 * (1 - venue) + 0.025 * u,
                           (0.03 + 0.06 * tempete) * Math.sin(t * 1.9 + k));
      bt.sillage.material.opacity = 0.6 * Math.max(Math.min(1, u * 6), 1 - venue);
    });
    // la légende, et ce que la salle doit savoir (pour s'assombrir pendant la tempête, briller aux éclairs...)
    let texte = TEXTES_TUVALU[0][1];
    for (const [debut, phrase] of TEXTES_TUVALU) if (t >= debut) texte = phrase;
    ecrire(texte);
    Object.assign(infos, { tempete, eclair, brume, texte });
  }

  // L'histoire avance environ 30 fois par seconde ; la vue, elle, est refaite à chaque image (elle suit le joueur)
  let temps = 0, depuis = 1;
  return {
    groupe, infos,
    animer(dt, oeil, voir = true) {
      temps = (temps + dt) % DUREE;
      depuis += dt;
      if (depuis >= 1 / 30) { etat(temps, depuis); depuis = 0; }
      if (voir) filmer(oeil);                                          // (on ne filme que si on voit la vitre)
    },
    // (pour vérifier : montre le moment t de l'histoire, en secondes, vu depuis oeil)
    montrer(t, oeil) {
      temps = t % DUREE;
      etat(temps, 0);
      filmer(oeil);
    },
  };
}
