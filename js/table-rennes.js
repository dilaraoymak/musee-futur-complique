// =====================================================================
//  LA TABLE DES RENNES (salle 2010 – 2020)
// =====================================================================
// creerTableRennes(THREE, outils, options) : une table carrée en bois avec, au milieu, sous une cloche
//   de verre, la maquette d'un bout d'archipel norvégien (d'après la photo de Didi) :
//   - une grande île de toundra vert foncé et brune, avec des plaques de neige ; derrière, des montagnes
//     de roche grise, dont un grand pic pointu ; à droite, un glacier qui descend dans sa vallée
//     jusqu'à la mer ;
//   - autour, une mer bleu-vert sombre, des îlots, des rochers plats et des petits blocs de glace ;
//   - sur la toundra, 20 rennes du Svalbard (d'après la photo de Didi : trapus, gris et blancs, avec
//     de grands bois brun-rouge), debout ou en train de brouter.
//   Comme les vitrines, elle a un levier (creerLevier, posé devant la table dans index.html). Quand on
//   passe à la deuxième époque (2016) : le glacier fond (on entend la glace, et la mer monte un peu) ;
//   de la glace qui fond sort une bactérie (Bacillus anthracis : une chaîne de bâtonnets, d'après
//   l'image de Didi), qui se réveille et va attaquer trois rennes ; puis ces trois rennes et sept
//   autres tombent et meurent (ils disparaissent).
//   options : { cote (le côté de la table, en mètres), epoques: [{ annee, etiquette, sousTitre }] }
//   Repère : le milieu de la table en (0, 0), y = 0 : le sol du musée ; le devant (le côté du levier
//   et du visiteur) vers les z positifs.
//   Renvoie { groupe, pointDeVue, montrerEpoque(i), passerLeTemps(de, a, t), animer(dt) }.
//   pointDeVue : { position, cible, champ, compact, basTexte } (la caméra de la cinématique du levier ;
//   champ : son ouverture, en degrés ; compact : la date et le texte sont écrits plus petits, en haut de
//   l'écran ; basTexte : le texte est écrit le plus grand possible sans descendre plus bas que cette part
//   de la hauteur de l'écran).
//   passerLeTemps renvoie aussi « son: 'glace' » dès que le glacier commence à
//   fondre (index.html joue alors le bruit de la glace).

function creerTableRennes(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const epoques = options.epoques;
  const COTE = options.cote || 2.2;

  // Nombres "au hasard" mais toujours les mêmes : la maquette ne change pas d'une partie à l'autre
  let graine = 2016;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);
  const lisse = lisseExpo;
  const groupe = new THREE.Group();

  const HAUT_TABLE = 0.78;     // le dessus de la table
  const D = 0.9;               // la demi-largeur de la maquette (elle fait 1,8 m de côté)
  const Y_MER = 0.86;          // la surface de la mer au début, au-dessus du sol du musée
  const MONTEE = 0.02;         // ce que la mer monte quand le glacier fond

  // =====================================================================
  //  LA TABLE, LE CADRE DE LA MAQUETTE ET LA CLOCHE DE VERRE
  // =====================================================================
  const bois = new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 0.55, metalness: 0.05 });
  const boisFonce = materiauCadreExpo(THREE);
  function boite(l, h, p, x, y, z, materiau, parent = groupe) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), materiau);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const c2 = COTE / 2;
  boite(COTE, 0.05, COTE, 0, HAUT_TABLE - 0.025, 0, bois);                                // le plateau
  for (const s of [-1, 1]) {
    boite(COTE - 0.2, 0.1, 0.03, 0, HAUT_TABLE - 0.1, s * (c2 - 0.1), bois);              // la ceinture
    boite(0.03, 0.1, COTE - 0.2, s * (c2 - 0.1), HAUT_TABLE - 0.1, 0, bois);
    for (const s2 of [-1, 1]) {                                                          // les pieds
      boite(0.08, HAUT_TABLE - 0.05, 0.08, s * (c2 - 0.12), (HAUT_TABLE - 0.05) / 2, s2 * (c2 - 0.12), bois);
    }
  }
  // Le cadre de bois sombre autour de la maquette : il dépasse un peu de la mer (même quand elle monte)
  const R = 0.05;
  const yCadre = Y_MER + MONTEE + 0.015;
  for (const s of [-1, 1]) {
    boite(2 * D + 2 * R, yCadre - HAUT_TABLE, R, 0, (yCadre + HAUT_TABLE) / 2, s * (D + R / 2), boisFonce);
    boite(R, yCadre - HAUT_TABLE, 2 * D, s * (D + R / 2), (yCadre + HAUT_TABLE) / 2, 0, boisFonce);
  }
  // La cloche de verre, posée sur le cadre : presque invisible, avec de fines arêtes de bronze
  const hautVerre = 0.6, dV = D + R;
  const matVerre = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.04,
                                                 depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const [x, z, ry] of [[0, dV, 0], [0, -dV, 0], [dV, 0, Math.PI / 2], [-dV, 0, Math.PI / 2]]) {
    const vitre = new THREE.Mesh(new THREE.PlaneGeometry(2 * dV, hautVerre), matVerre);
    vitre.position.set(x, yCadre + hautVerre / 2, z);
    vitre.rotation.y = ry;
    groupe.add(vitre);
  }
  const dessusVerre = new THREE.Mesh(new THREE.PlaneGeometry(2 * dV, 2 * dV).rotateX(-Math.PI / 2), matVerre);
  dessusVerre.position.y = yCadre + hautVerre;
  groupe.add(dessusVerre);
  const bronze = new THREE.MeshStandardMaterial({ color: 0x5a4630, roughness: 0.35, metalness: 0.6 });
  const arete = 0.012;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(arete, hautVerre, arete, sx * dV, yCadre + hautVerre / 2, sz * dV, bronze);
  for (const s of [-1, 1]) {
    boite(2 * dV + arete, arete, arete, 0, yCadre + hautVerre, s * dV, bronze);
    boite(arete, arete, 2 * dV + arete, s * dV, yCadre + hautVerre, 0, bronze);
  }

  // La maquette : son repère a le niveau de départ de la mer en y = 0
  const maquette = new THREE.Group();
  maquette.position.y = Y_MER;
  groupe.add(maquette);

  // =====================================================================
  //  LE GLACIER : SA VALLÉE
  // =====================================================================
  // Le glacier suit une ligne, du haut (s = 0, entre les montagnes du fond) jusqu'à la mer (s = 1).
  // FOND : la hauteur du fond de sa vallée ; SURFACE : celle du dessus de la glace (au milieu) ;
  // LARGEUR : sa demi-largeur. Chaque fois en fonction de s.
  const GLACIER = [[0.47, -0.78], [0.45, -0.55], [0.41, -0.3], [0.45, -0.06], [0.54, 0.13]];
  const longueurs = [0];
  for (let k = 1; k < GLACIER.length; k++) {
    longueurs.push(longueurs[k - 1] + Math.hypot(GLACIER[k][0] - GLACIER[k - 1][0], GLACIER[k][1] - GLACIER[k - 1][1]));
  }
  const LG = longueurs[longueurs.length - 1];
  const FOND = [[0, 0.27], [0.5, 0.12], [0.75, 0.04], [0.88, 0.006], [1, -0.045]];
  const SURFACE = [[0, 0.32], [0.5, 0.165], [0.75, 0.094], [0.88, 0.07], [1, 0.058]];
  const LARGEUR = [[0, 0.17], [0.5, 0.13], [0.75, 0.11], [1, 0.1]];
  function interpoler(tableau, s) {
    for (let k = 1; k < tableau.length; k++) {
      if (s <= tableau[k][0]) {
        const [s1, v1] = tableau[k - 1], [s2, v2] = tableau[k];
        return v1 + (v2 - v1) * (s - s1) / (s2 - s1);
      }
    }
    return tableau[tableau.length - 1][1];
  }
  // Le point de la ligne du glacier le plus proche de (x, z) : sa place s, et la distance d
  function surGlacier(x, z) {
    let s = 0, d = Infinity;
    for (let k = 0; k < GLACIER.length - 1; k++) {
      const [ax, az] = GLACIER[k], [bx, bz] = GLACIER[k + 1];
      const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz;
      const u = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / l2));
      const dk = Math.hypot(x - ax - u * vx, z - az - u * vz);
      if (dk < d) { d = dk; s = (longueurs[k] + u * Math.sqrt(l2)) / LG; }
    }
    return { s, d };
  }
  function pointGlacier(s) {
    const l = s * LG;
    for (let k = 1; k < GLACIER.length; k++) {
      if (l <= longueurs[k] || k === GLACIER.length - 1) {
        const u = (l - longueurs[k - 1]) / (longueurs[k] - longueurs[k - 1]);
        return { x: GLACIER[k - 1][0] + u * (GLACIER[k][0] - GLACIER[k - 1][0]),
                 z: GLACIER[k - 1][1] + u * (GLACIER[k][1] - GLACIER[k - 1][1]) };
      }
    }
    return { x: GLACIER[0][0], z: GLACIER[0][1] };
  }

  // =====================================================================
  //  L'ÎLE, LES MONTAGNES ET LES ÎLOTS
  // =====================================================================
  // L'île : deux ovales un peu cabossés (le grand, et celui du glacier, au fond à droite)
  const OVALES = [[-0.12, -0.2, 0.7, 0.56, 1], [0.42, -0.4, 0.34, 0.4, 4]];
  function qOvale(x, z, [cx, cz, rx, rz, k]) {
    const dx = (x - cx) / rx, dz = (z - cz) / rz, ang = Math.atan2(dz, dx);
    return Math.hypot(dx, dz) / (1 + 0.1 * Math.sin(3 * ang + k) + 0.06 * Math.sin(7 * ang + 2 * k)
                                 + 0.16 * (bruitExpo(x * 6 + k, z * 6) - 0.5));
  }
  // Les montagnes : [x, z, rayon, hauteur, pointe] (plus « pointe » est grand, plus le sommet est pointu)
  const MONTAGNES = [
    [-0.34, -0.5, 0.42, 0.44, 1.3],      // le grand pic pointu (comme sur la photo de Didi)
    [-0.02, -0.64, 0.3, 0.3, 1.1],
    [0.2, -0.74, 0.27, 0.33, 1.15],      // à gauche du haut du glacier
    [0.7, -0.6, 0.24, 0.27, 1.1],        // à droite du haut du glacier
    [-0.7, -0.38, 0.25, 0.17, 1.0],
    [0.64, -0.25, 0.18, 0.13, 1.0],
    [0.2, -0.38, 0.17, 0.11, 1.0],
  ];
  // Les îlots : [x, z, rayon en x, rayon en z, hauteur]
  const ILOTS = [[-0.6, 0.56, 0.13, 0.09, 0.035], [0.04, 0.63, 0.08, 0.06, 0.025], [0.72, 0.52, 0.1, 0.12, 0.05],
                 [-0.78, -0.72, 0.09, 0.07, 0.04], [0.8, -0.02, 0.06, 0.07, 0.03], [-0.25, 0.72, 0.05, 0.04, 0.018]];
  function bosse([x0, z0, rx, rz, haut], x, z) {
    const dx = (x - x0) / rx, dz = (z - z0) / rz, ang = Math.atan2(dz, dx);
    const q = Math.hypot(dx, dz) / (1 + 0.15 * Math.sin(3 * ang + x0 * 7) + 0.08 * Math.sin(5 * ang + z0 * 3));
    if (q >= 1) return -0.004 - 0.08 * lisse(1, 2, q);
    return -0.004 + haut * (1 - q * q) ** 0.7 * (0.85 + 0.3 * bruitExpo(x * 20 + x0 * 5, z * 20, 2));
  }
  // La hauteur du sol au-dessus de la mer (de départ)
  function hauteurBrute(x, z) {
    const q = Math.min(...OVALES.map((o) => qOvale(x, z, o)));
    let h = q < 1
      ? -0.004 + (0.026 + 0.03 * bruitDetailleExpo(x * 4 + 2, z * 4, 2, 3)) * lisse(1, 0.78, q)
      : -0.004 - 0.1 * lisse(1, 1.5, q);
    let montagne = 0;
    for (const [mx, mz, rayon, haut, pointe] of MONTAGNES) {
      const dx = x - mx, dz = z - mz, a = Math.atan2(dz, dx);
      const rr = Math.hypot(dx, dz) / (rayon * (1 + 0.2 * Math.cos(3 * a + mx * 9) + 0.08 * Math.cos(5 * a + mz * 7)));
      if (rr < 1) montagne = Math.max(montagne, haut * (1 - rr) ** pointe * (0.88 + 0.24 * bruitExpo(x * 18, z * 18, 3)));
    }
    h += montagne * lisse(1.02, 0.8, q);
    // La vallée du glacier, creusée dans l'île
    const { s, d } = surGlacier(x, z);
    h = Math.min(h, interpoler(FOND, s) + 0.55 * Math.max(0, d - 0.75 * interpoler(LARGEUR, s)));
    for (const ilot of ILOTS) h = Math.max(h, bosse(ilot, x, z));
    // Rien ne dépasse de l'eau tout au bord de la maquette
    const bord = lisse(D - 0.012, D - 0.1, Math.max(Math.abs(x), Math.abs(z)));
    if (h > -0.03) h = -0.03 + (h + 0.03) * bord;
    return h;
  }

  // =====================================================================
  //  LE SOL : LISSE, AVEC DES COULEURS QUI SE FONDENT LES UNES DANS LES AUTRES
  // =====================================================================
  // Une grille fine dont on soulève chaque point ; la lumière glisse dessus (les normales sont
  // lissées) et chaque point a sa couleur (voir couleurSol) : on ne voit pas de triangles.
  const matSol = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  function terrain(parent, X1, X2, Z1, Z2, pas) {
    const cols = Math.round((X2 - X1) / pas), lignes = Math.round((Z2 - Z1) / pas);
    const dxG = (X2 - X1) / cols, dzG = (Z2 - Z1) / lignes;
    const geo = new THREE.PlaneGeometry(X2 - X1, Z2 - Z1, cols, lignes).rotateX(-Math.PI / 2)
      .translate((X1 + X2) / 2, 0, (Z1 + Z2) / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, hauteurBrute(pos.getX(i), pos.getZ(i)));
    function hauteur(x, z) {
      const fx = (x - X1) / dxG, fz = (z - Z1) / dzG;
      const i = Math.floor(fx), j = Math.floor(fz);
      if (i < 0 || j < 0 || i >= cols || j >= lignes) return hauteurBrute(x, z);
      const u = fx - i, v = fz - j, h = (a, b) => pos.getY((j + b) * (cols + 1) + i + a);
      return u + v <= 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * u + (h(0, 1) - h(0, 0)) * v
                        : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - u) + (h(1, 0) - h(1, 1)) * (1 - v);
    }
    geo.computeVertexNormals();
    // La couleur de chaque point (et combien il est « toundra », pour savoir où mettre les rennes)
    const nrm = geo.attributes.normal;
    const couleurs = new Float32Array(pos.count * 3), toundra = new Float32Array(pos.count);
    const col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      toundra[i] = couleurSol(pos.getX(i), pos.getZ(i), pos.getY(i), nrm.getY(i), col);
      couleurs.set([col.r, col.g, col.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    // On ne garde pas les triangles tout entiers sous l'eau (la mer les cache)
    const index = geo.index.array, garde = [], facettes = [];
    for (let k = 0; k < index.length; k += 3) {
      const [a, b, c] = [index[k], index[k + 1], index[k + 2]];
      const ys = [pos.getY(a), pos.getY(b), pos.getY(c)];
      if (Math.max(...ys) < -0.02) continue;
      garde.push(a, b, c);
      facettes.push({
        x: (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, z: (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3,
        h: (ys[0] + ys[1] + ys[2]) / 3, ny: (nrm.getY(a) + nrm.getY(b) + nrm.getY(c)) / 3,
        toundra: Math.min(toundra[a], toundra[b], toundra[c]),
        sommets: [pos.getX(a), pos.getZ(a), pos.getX(b), pos.getZ(b), pos.getX(c), pos.getZ(c)],
      });
    }
    geo.setIndex(garde);
    parent.add(new THREE.Mesh(geo, matSol));
    return { hauteur, facettes };
  }
  function endroits(ter, nombre, condition, ecart = 0) {
    const liste = [], F = ter.facettes;
    for (let essai = 0; essai < nombre * 200 && liste.length < nombre; essai++) {
      const f = F[Math.floor(alea() * F.length)];
      if (!condition(f)) continue;
      let a = alea(), b = alea();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      const [x0, z0, x1, z1, x2, z2] = f.sommets;
      const x = x0 + (x1 - x0) * a + (x2 - x0) * b, z = z0 + (z1 - z0) * a + (z2 - z0) * b;
      if (ecart && liste.some((q) => Math.hypot(q.x - x, q.z - z) < ecart)) continue;
      liste.push({ x, z, h: ter.hauteur(x, z) });
    }
    return liste;
  }

  // Les couleurs : la toundra vert foncé et brune, les plaques de neige, la roche grise des montagnes,
  // le gravier gris du rivage, et les cailloux du fond de la vallée (on les voit quand la glace a fondu).
  // Elles passent doucement de l'une à l'autre. Renvoie la part de toundra en ce point (de 0 à 1).
  const VERT = new THREE.Color('#3c4828'), OLIVE = new THREE.Color('#4b4c2b'), BRUN = new THREE.Color('#5a4931');
  const ROCHE = new THREE.Color('#5b5650'), ROCHE_CLAIRE = new THREE.Color('#736d64');
  const NEIGE = new THREE.Color('#e8edf0'), MORAINE = new THREE.Color('#77716a'), RIVAGE = new THREE.Color('#6d695e');
  const cTmp = new THREE.Color();
  function couleurSol(x, z, h, ny, c) {
    // La toundra : des taches vertes, olive et brunes, qui se mélangent
    c.copy(VERT).lerp(OLIVE, lisse(0.35, 0.6, bruitDetailleExpo(x * 7 + 1, z * 7, 7, 3)))
      .lerp(BRUN, 0.8 * lisse(0.45, 0.68, bruitDetailleExpo(x * 9 + 4, z * 9, 2, 3)));
    // La roche, sur les pentes raides et en haut des montagnes
    const roche = Math.max(lisse(0.82, 0.66, ny), lisse(0.16, 0.24, h));
    c.lerp(cTmp.copy(ROCHE).lerp(ROCHE_CLAIRE, bruitDetailleExpo(x * 14, z * 14, 3, 3)), roche);
    // La neige : sur les hauts des montagnes, et quelques plaques sur la toundra
    const n = bruitDetailleExpo(x * 6 + 3, z * 6, 1, 3);
    const neigeHaut = lisse(0.28, 0.36, h) * lisse(0.5, 0.7, ny) * lisse(0.42, 0.56, n)
                    + 0.85 * lisse(0.39, 0.44, h) * lisse(0.35, 0.5, ny);
    const seuil = 0.74 - 0.5 * h;
    const neigeBas = lisse(seuil - 0.025, seuil + 0.025, bruitDetailleExpo(x * 11 + 5, z * 11, 4, 3)) * (1 - roche);
    const neige = Math.min(1, Math.max(neigeHaut, neigeBas));
    c.lerp(NEIGE, neige);
    // Les cailloux du fond de la vallée du glacier
    const { s, d } = surGlacier(x, z);
    const moraine = s < 0.995 ? lisse(1.15, 0.95, d / interpoler(LARGEUR, s)) * lisse(-0.014, -0.006, h) : 0;
    c.lerp(MORAINE, moraine);
    // Le gravier du rivage
    const rivage = lisse(0.013, 0.004, h) * (1 - moraine);
    c.lerp(RIVAGE, rivage);
    c.offsetHSL(0, 0, (hasardExpo(Math.round(x * 400), Math.round(z * 400), 9) - 0.5) * 0.025);
    return (1 - roche) * (1 - neige) * (1 - moraine) * (1 - rivage);
  }
  const sol = terrain(maquette, -D, D, -D, D, 0.012);

  // =====================================================================
  //  LA MER
  // =====================================================================
  // Bleu-vert sombre au large, plus clair près des côtes, un peu laiteux devant le glacier (l'eau de
  // fonte), avec de l'écume le long du rivage et des rides qui bougent (comme dans les vitrines)
  const geoMer = new THREE.PlaneGeometry(2 * D, 2 * D, 110, 110).rotateX(-Math.PI / 2);
  const posMer = geoMer.attributes.position;
  const couleursMer = new Float32Array(posMer.count * 3), ecume = new Float32Array(posMer.count);
  const profond = new THREE.Color('#183a45'), moyen = new THREE.Color('#285860'), clair = new THREE.Color('#4a7f7b');
  const laiteux = new THREE.Color('#7a9fa0'), cMer = new THREE.Color();
  const finGlacier = pointGlacier(1);
  for (let i = 0; i < posMer.count; i++) {
    const x = posMer.getX(i), z = posMer.getZ(i), dEau = -hauteurBrute(x, z);
    cMer.copy(clair).lerp(moyen, lisse(0, 0.035, dEau)).lerp(profond, lisse(0.035, 0.09, dEau));
    cMer.lerp(laiteux, 0.4 * lisse(0.35, 0.05, Math.hypot(x - finGlacier.x, z - finGlacier.z)));
    couleursMer.set([cMer.r, cMer.g, cMer.b], i * 3);
    ecume[i] = dEau > -0.01 ? 0.3 * lisse(0.008, 0, dEau) : 0;
  }
  geoMer.setAttribute('color', new THREE.BufferAttribute(couleursMer, 3));
  geoMer.setAttribute('ecume', new THREE.BufferAttribute(ecume, 1));
  const matMer = new THREE.ShaderMaterial({
    uniforms: { temps: { value: 0 } },
    vertexColors: true,
    vertexShader: `
      attribute float ecume;
      varying vec3 vCouleur;
      varying vec2 vXZ;
      varying float vEcume;
      void main() {
        vCouleur = color;
        vXZ = position.xz;
        vEcume = ecume;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float temps;
      varying vec3 vCouleur;
      varying vec2 vXZ;
      varying float vEcume;
      void main() {
        vec2 p = vXZ;
        float a = sin(p.x * 52.0 + temps * 1.4 + sin(p.y * 21.0 + temps * 0.6) * 1.8);
        float b = sin(p.y * 45.0 - temps * 1.1 + sin(p.x * 27.0 - temps * 0.5) * 1.6);
        float vague = a * b;
        vec3 c = vCouleur * (0.93 + 0.1 * vague);
        c += vec3(0.45, 0.55, 0.6) * smoothstep(0.78, 0.98, vague) * 0.06;
        float e = vEcume * (0.7 + 0.3 * sin(temps * 2.0 + p.x * 60.0 + p.y * 50.0));
        c = mix(c, vec3(0.88, 0.92, 0.93), clamp(e, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mer = new THREE.Mesh(geoMer, matMer);
  maquette.add(mer);

  // Des rochers plats dans l'eau, près des côtes (comme sur la photo) : quand la mer monte, ils
  // disparaissent peu à peu sous l'eau
  {
    const pieces = [];
    for (let k = 0, essais = 0; k < 34 && essais < 3000; essais++) {
      const x = entre(-D + 0.06, D - 0.06), z = entre(-D + 0.06, D - 0.06), h = hauteurBrute(x, z);
      if (h > -0.004 || h < -0.03 || Math.hypot(x - finGlacier.x, z - finGlacier.z) < 0.2) continue;
      const r = entre(0.008, 0.024);
      const g = geometrieRocherExpo(THREE, 500 + k, { detail: 1, plat: 0.15, bosses: 0.3 })
        .scale(r, r * entre(0.3, 0.5), r * entre(0.6, 1.1))
        .rotateY(entre(0, Math.PI * 2)).translate(x, entre(0.001, 0.008), z);
      pieces.push(g);
      k++;
    }
    maquette.add(new THREE.Mesh(assemblerExpo(mergeGeometries, pieces),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })));
  }

  // =====================================================================
  //  LA GLACE DU GLACIER
  // =====================================================================
  // Une grille posée sur la vallée : chaque point est soulevé de l'épaisseur de la glace à cet endroit
  // (plus épaisse au milieu, de plus en plus fine vers les bords). Quand le glacier fond (de 0 à 1),
  // la glace s'amincit et son front recule vers les montagnes : on voit alors les cailloux de la vallée.
  const GX1 = 0.2, GX2 = 0.78, GZ1 = -0.89, GZ2 = 0.3, PAS_G = 0.01;
  const geoGlace = new THREE.PlaneGeometry(GX2 - GX1, GZ2 - GZ1, Math.round((GX2 - GX1) / PAS_G), Math.round((GZ2 - GZ1) / PAS_G))
    .rotateX(-Math.PI / 2).translate((GX1 + GX2) / 2, 0, (GZ1 + GZ2) / 2);
  const posG = geoGlace.attributes.position;
  const infoGlace = [];
  const couleursGlace = new Float32Array(posG.count * 3);
  {
    const blanc = new THREE.Color('#dce7ed'), bord = new THREE.Color('#c2d5e0'), crevasse = new THREE.Color('#6f9fba');
    const sale = new THREE.Color('#a9b3b5'), cG = new THREE.Color();
    for (let i = 0; i < posG.count; i++) {
      const x = posG.getX(i), z = posG.getZ(i);
      const { s, d } = surGlacier(x, z);
      const w = interpoler(LARGEUR, s);
      const travers = d < w ? Math.sqrt(1 - (d / w) ** 2) : 0;
      infoGlace.push({ s, sol: sol.hauteur(x, z), epaisseur: Math.max(0, interpoler(SURFACE, s) - interpoler(FOND, s)) * travers ** 0.55 });
      // Les crevasses : des rayures bleues en travers du glacier
      const bleu = lisse(0.7, 1, Math.abs(Math.sin(s * 70 + bruitExpo(x * 30, z * 30) * 3))) * travers;
      cG.copy(blanc).lerp(bord, lisse(0.2, 1, d / w)).lerp(crevasse, 0.8 * bleu).lerp(sale, 0.3 * lisse(0.8, 0.97, s))
        .lerp(bord, 0.4 * bruitExpo(x * 45, z * 45, 5));
      couleursGlace.set([cG.r, cG.g, cG.b], i * 3);
    }
  }
  geoGlace.setAttribute('color', new THREE.BufferAttribute(couleursGlace, 3));
  const glace = new THREE.Mesh(geoGlace, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.45, metalness: 0, emissive: 0x0e161b }));
  maquette.add(glace);
  let fonteReglee = -1;
  function reglerGlacier(fonte) {
    if (Math.abs(fonte - fonteReglee) < 1e-4) return;
    fonteReglee = fonte;
    const sFin = 1 - 0.45 * fonte, amincir = 1 - 0.5 * fonte;
    for (let i = 0; i < posG.count; i++) {
      const g = infoGlace[i];
      const ep = g.epaisseur * amincir * lisse(sFin, sFin - 0.035, g.s);
      posG.setY(i, ep > 0.0015 ? g.sol + ep : g.sol - 0.012);
    }
    posG.needsUpdate = true;
    geoGlace.computeVertexNormals();
    geoGlace.computeBoundingSphere();
  }

  // Les petits blocs de glace qui flottent devant le glacier ; d'autres se détachent quand il fond
  const BLOCS = [];
  for (let essais = 0; BLOCS.length < 44 && essais < 4000; essais++) {
    const enPlus = BLOCS.length >= 20;                     // les 24 derniers se détachent pendant la fonte
    const centre = enPlus ? { x: 0.55, z: 0.15 } : { x: 0.62, z: 0.3 };
    const x = centre.x + entre(-0.3, 0.3), z = centre.z + entre(-0.25, 0.35);
    if (Math.abs(x) > D - 0.04 || Math.abs(z) > D - 0.04 || hauteurBrute(x, z) > -0.012) continue;
    BLOCS.push({ x, z, r: entre(0.006, enPlus ? 0.02 : 0.016), ry: entre(0, Math.PI * 2),
                 vx: entre(-0.004, 0.006), vz: entre(0.001, 0.007), apparition: enPlus ? entre(0.1, 0.48) : -1 });
  }
  const blocsGlace = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.85, 1, 7),
    new THREE.MeshStandardMaterial({ color: 0xeef5f8, roughness: 0.35, emissive: 0x1c2b34 }), BLOCS.length);
  maquette.add(blocsGlace);
  const objet = new THREE.Object3D();
  let tempsCourant = 0, niveauMer = 0;
  function placerBlocs() {
    BLOCS.forEach((b, k) => {
      const la = b.apparition < 0 || tempsCourant >= b.apparition;
      objet.position.set(b.x, niveauMer + 0.0012, b.z);
      objet.rotation.set(0, b.ry, 0);
      const e = la ? 1 : 0.0001;
      objet.scale.set(b.r * e, 0.005 * e, b.r * e * 0.8);
      objet.updateMatrix();
      blocsGlace.setMatrixAt(k, objet.matrix);
    });
    blocsGlace.instanceMatrix.needsUpdate = true;
  }

  // =====================================================================
  //  LES RENNES DU SVALBARD
  // =====================================================================
  // Un renne, tourné vers les x positifs, ses sabots en y = 0 (environ 10 cm de long) : un corps trapu
  // gris, plus clair sous le ventre, une crinière et une croupe blanches, des pattes courtes, une tête
  // grise au museau foncé, et de grands bois brun-rouge (plus petits pour les femelles).
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0);
  function tige(a, b, r1, r2, couleur) {
    v1.set(...a);
    v2.set(...b);
    const g = new THREE.CylinderGeometry(r2, r1, v1.distanceTo(v2), 6, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(HAUT, v2.clone().sub(v1).normalize()));
    g.translate((v1.x + v2.x) / 2, (v1.y + v2.y) / 2, (v1.z + v2.z) / 2);
    return teindreExpo(THREE, g, couleur);
  }
  function boule(x, y, z, rx, ry, rz, couleur, haut = null) {
    const g = new THREE.SphereGeometry(1, 12, 9).scale(rx, ry, rz).translate(x, y, z);
    return haut ? degradeExpo(THREE, g, couleur, haut) : teindreExpo(THREE, g, couleur);
  }
  // La tête, dans son propre repère (l'arrière du crâne en 0, le museau vers les x positifs)
  function tete(tailleBois) {
    const p = [
      boule(0.011, 0, 0, 0.013, 0.0085, 0.0075, '#8f897f', '#b5afa4'),
      boule(0.022, -0.003, 0, 0.0075, 0.006, 0.0058, '#4f4b45'),
    ];
    for (const sz of [-1, 1]) {
      p.push(boule(0.0145, 0.0035, sz * 0.0062, 0.0016, 0.0016, 0.0016, '#151311'));            // les yeux
      p.push(tige([0.003, 0.005, sz * 0.005], [-0.002, 0.01, sz * 0.012], 0.0022, 0.0008, '#8f897f'));   // les oreilles
    }
    if (tailleBois > 0) {
      const k = tailleBois, BOIS = '#7b4a35';
      for (const sz of [-1, 1]) {
        const a = [0.006, 0.007, sz * 0.004];
        const b = [0, 0.007 + 0.02 * k, sz * (0.004 + 0.012 * k)];
        const c = [-0.006 * k, 0.007 + 0.036 * k, sz * (0.004 + 0.019 * k)];
        const d = [0.004 * k, 0.007 + 0.05 * k, sz * (0.004 + 0.022 * k)];
        p.push(tige(a, b, 0.0019, 0.0016, BOIS), tige(b, c, 0.0016, 0.0014, BOIS), tige(c, d, 0.0014, 0.0011, BOIS));
        p.push(tige([0.007, 0.01, sz * 0.006], [0.007 + 0.011 * k, 0.01 + 0.008 * k, sz * 0.007], 0.0012, 0.0007, BOIS));
        p.push(tige(c, [c[0] + 0.012 * k, c[1] + 0.006 * k, c[2]], 0.0011, 0.0007, BOIS));
        p.push(tige(d, [d[0] + 0.006 * k, d[1] + 0.008 * k, d[2] + sz * 0.004 * k], 0.001, 0.0006, BOIS));
        p.push(tige(d, [d[0] - 0.006 * k, d[1] + 0.007 * k, d[2]], 0.001, 0.0006, BOIS));
      }
    }
    return p;
  }
  function geometrieRenne(pose, tailleBois) {
    const p = [
      boule(0, 0.036, 0, 0.032, 0.018, 0.0175, '#ece9e2', '#9a938a'),         // le corps
      boule(-0.022, 0.038, 0, 0.016, 0.016, 0.0165, '#efece6', '#b8b2a7'),    // la croupe
      boule(0.022, 0.039, 0, 0.017, 0.019, 0.016, '#f2efea', '#d3cec5'),      // le poitrail et la crinière
      boule(-0.036, 0.042, 0, 0.004, 0.0035, 0.004, '#f4f2ee'),               // la queue
    ];
    for (const [lx, lz] of [[0.02, 0.009], [0.02, -0.009], [-0.021, 0.009], [-0.021, -0.009]]) {
      p.push(degradeExpo(THREE, new THREE.CylinderGeometry(0.0042, 0.0034, 0.032, 6).translate(lx, 0.016, lz), '#3d3934', '#cfcac1'));
    }
    const P = pose === 'broute'
      ? { cou: [[0.026, 0.044, 0], [0.047, 0.026, 0]], tete: [0.046, 0.024, 0], angle: -1.15 }
      : { cou: [[0.024, 0.046, 0], [0.04, 0.062, 0]], tete: [0.038, 0.062, 0], angle: -0.38 };
    p.push(tige(P.cou[0], P.cou[1], 0.0095, 0.0075, '#e2ded6'));
    const m = new THREE.Matrix4().makeRotationZ(P.angle).setPosition(...P.tete);
    for (const g of tete(tailleBois)) p.push(g.applyMatrix4(m));
    return assemblerExpo(mergeGeometries, p);
  }
  const GEO_RENNES = {
    debout: [geometrieRenne('debout', 1), geometrieRenne('debout', 0.55)],
    broute: [geometrieRenne('broute', 1), geometrieRenne('broute', 0.55)],
  };

  // Où sont les rennes : sur la toundra de l'île (pas sur la neige, pas trop près du glacier)
  let places = endroits(sol, 20, (f) => f.toundra > 0.85 && f.h > 0.032 && f.ny > 0.93 &&
    f.x > -0.7 && f.x < 0.32 && f.z > -0.28 && f.z < 0.32 && surGlacier(f.x, f.z).d > 0.16, 0.085);
  if (places.length < 20) {
    places = places.concat(endroits(sol, 20 - places.length, (f) => f.toundra > 0.6 && f.h > 0.03 &&
      f.ny > 0.9 && surGlacier(f.x, f.z).d > 0.14, 0.06));
  }
  const rennes = places.map((pl, k) => {
    const materiau = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    const broute = k % 3 !== 0;
    const mesh = new THREE.Mesh(GEO_RENNES[broute ? 'broute' : 'debout'][k % 4 === 1 ? 1 : 0], materiau);
    mesh.rotation.order = 'YXZ';
    // Vus de profil depuis le levier, ou un peu de biais
    const ry = (alea() < 0.5 ? 0 : Math.PI) + entre(-0.7, 0.7);
    maquette.add(mesh);
    return { mesh, materiau, x: pl.x, z: pl.z, y: pl.h, ry, role: 'vivant' };
  });

  // =====================================================================
  //  LA BACTÉRIE (Bacillus anthracis)
  // =====================================================================
  // Une chaîne de quatre bâtonnets aux bouts arrondis (d'après l'image de Didi), en violet pour bien la
  // voir sur la toundra, avec des taches plus claires et plus sombres à l'intérieur, et un halo violet
  // quand elle est réveillée.
  const [toileB, cB] = toileExpo(256, 128);
  {
    const g = cB.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#5a2a8c');
    g.addColorStop(0.3, '#a35be0');
    g.addColorStop(0.7, '#a35be0');
    g.addColorStop(1, '#5a2a8c');
    cB.fillStyle = g;
    cB.fillRect(0, 0, 256, 128);
    let gr = 11;
    const al = () => { gr = (gr * 16807) % 2147483647; return (gr - 1) / 2147483646; };
    for (let k = 0; k < 9; k++) {
      cB.fillStyle = `rgba(${200 + 40 * al()}, ${120 + 40 * al()}, 255, 0.8)`;
      cB.beginPath();
      cB.ellipse(al() * 256, 30 + al() * 68, 10 + 16 * al(), 8 + 10 * al(), al() * 3, 0, Math.PI * 2);
      cB.fill();
    }
    for (let k = 0; k < 14; k++) {
      cB.fillStyle = 'rgba(48, 18, 80, 0.85)';
      cB.beginPath();
      cB.arc(al() * 256, 25 + al() * 78, 2 + 4 * al(), 0, Math.PI * 2);
      cB.fill();
    }
  }
  const texBacterie = textureExpo(THREE, toileB);
  const matBacterie = new THREE.MeshStandardMaterial({ map: texBacterie, emissiveMap: texBacterie, emissive: 0xffffff,
                                                       emissiveIntensity: 0, roughness: 0.4 });
  const bacterie = new THREE.Group();
  bacterie.visible = false;
  maquette.add(bacterie);
  const corps = new THREE.Group();          // les bâtonnets (ils grandissent un peu en se réveillant)
  bacterie.add(corps);
  const RAYON_CELLULE = 0.006, PAS_CELLULES = 0.023, NB_CELLULES = 4;
  const geoCellule = new THREE.CapsuleGeometry(RAYON_CELLULE, 0.0125, 4, 12).rotateZ(Math.PI / 2);
  const cellules = [];
  for (let k = 0; k < NB_CELLULES; k++) {
    const cellule = new THREE.Mesh(geoCellule, matBacterie);
    corps.add(cellule);
    cellules.push(cellule);
  }
  const [toileHalo, cH] = toileExpo(128, 128);
  {
    const g = cH.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(210, 140, 255, 0.95)');
    g.addColorStop(0.45, 'rgba(160, 80, 255, 0.4)');
    g.addColorStop(1, 'rgba(120, 50, 230, 0)');
    cH.fillStyle = g;
    cH.fillRect(0, 0, 128, 128);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: textureExpo(THREE, toileHalo), transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  halo.scale.set(0.28, 0.28, 1);
  halo.position.y = 0.008;
  bacterie.add(halo);

  // Où dort la bactérie : dans la glace, près du front du glacier (elle est libérée quand il fond)
  const DEPART = pointGlacier(0.75);
  DEPART.y = sol.hauteur(DEPART.x, DEPART.z);
  // Les rennes qui vont mourir : les trois plus proches de la bactérie, qu'elle attaque (dans l'ordre
  // du chemin le plus court), puis les sept plus proches de ces trois-là (l'épidémie)
  const CIBLES = [], MALADES = [];
  {
    const restants = rennes.slice();
    const prendre = (distance) => {
      restants.sort((a, b) => distance(a) - distance(b));
      return restants.shift();
    };
    let ici = DEPART;
    for (let k = 0; k < 3; k++) {
      const r = prendre((q) => Math.hypot(q.x - ici.x, q.z - ici.z));
      CIBLES.push(r);
      ici = r;
    }
    MALADES.push(...CIBLES);
    for (let k = 0; k < 7; k++) {
      MALADES.push(prendre((q) => Math.min(...CIBLES.map((c) => Math.hypot(q.x - c.x, q.z - c.z)))));
    }
  }
  // Le moment de chaque chose, pendant le passage à 2016 (t de 0 à 1)
  const MOMENTS = {
    fonte: [0.04, 0.5], mer: [0.06, 0.55],
    sortie: [0.29, 0.37], eveil: [0.37, 0.45],
    trajets: [[0.45, 0.52], [0.545, 0.6], [0.625, 0.68]],       // vers chacun des trois rennes attaqués
    morsure: 0.025,
    contagion: [0.71, 0.77],
    chutes: [0.775, 0.875],
    fin: [0.86, 0.93],                                         // la bactérie s'en va
  };
  // Où la bactérie s'arrête pour attaquer : juste à côté du renne, du côté d'où elle arrive
  const ARRETS = [];
  {
    let ici = DEPART;
    for (const r of CIBLES) {
      const dx = ici.x - r.x, dz = ici.z - r.z, l = Math.hypot(dx, dz) || 1;
      ici = { x: r.x + 0.062 * dx / l, z: r.z + 0.062 * dz / l };
      ARRETS.push(ici);
    }
  }
  CIBLES.forEach((r, k) => { r.role = 'cible'; r.attaque = MOMENTS.trajets[k][1]; r.malade = r.attaque; });
  MALADES.forEach((r, k) => {
    if (k >= 3) {
      r.role = 'contagion';
      r.malade = MOMENTS.contagion[0] + (MOMENTS.contagion[1] - MOMENTS.contagion[0]) * (k - 3) / 6;
    }
    r.chute = MOMENTS.chutes[0] + (MOMENTS.chutes[1] - MOMENTS.chutes[0]) * k / 9;
  });

  // =====================================================================
  //  TOUT RÉGLER POUR UN MOMENT t (de 0 : avant, à 1 : en 2016, tout est fini)
  // =====================================================================
  const MALADE = new THREE.Color(0.8, 0.52, 0.46), BLANC = new THREE.Color(1, 1, 1), ROUGE = new THREE.Color(0.55, 0.06, 0.03);
  const bact = { eveil: 0, morsure: 0 };
  function etat(t) {
    tempsCourant = t;
    reglerGlacier(lisse(MOMENTS.fonte[0], MOMENTS.fonte[1], t));
    niveauMer = MONTEE * lisse(MOMENTS.mer[0], MOMENTS.mer[1], t);
    mer.position.y = niveauMer;
    placerBlocs();

    // La bactérie : elle sort de la glace, se réveille, puis va d'un renne à l'autre
    bacterie.visible = t >= MOMENTS.sortie[0] && t < MOMENTS.fin[1];
    bact.eveil = lisse(MOMENTS.eveil[0], MOMENTS.eveil[1], t);
    let x = DEPART.x, z = DEPART.z, vers = ARRETS[0];
    bact.morsure = 0;
    MOMENTS.trajets.forEach(([t1, t2], k) => {
      if (t < t1) return;
      const de = k ? ARRETS[k - 1] : DEPART, a = ARRETS[k], u = lisse(t1, t2, t);
      x = de.x + (a.x - de.x) * u;
      z = de.z + (a.z - de.z) * u;
      vers = u < 1 ? a : CIBLES[k];
      if (t >= t2 && t < t2 + MOMENTS.morsure) bact.morsure = Math.sin(Math.PI * (t - t2) / MOMENTS.morsure);
    });
    const sortie = lisse(MOMENTS.sortie[0], MOMENTS.sortie[1], t);
    bacterie.position.set(x, sol.hauteur(x, z) + 0.002 + 0.012 * (sortie - 1) + 0.002 * sortie, z);
    if (vers) bacterie.rotation.y = Math.atan2(-(vers.z - z), vers.x - x);
    corps.scale.setScalar((1 + 0.2 * bact.eveil) * (1 - lisse(MOMENTS.fin[0], MOMENTS.fin[1], t)));
    corps.position.x = 0.01 * bact.morsure;
    matBacterie.color.setRGB(0.72, 0.68, 0.76).lerp(BLANC, bact.eveil);

    // Les rennes
    for (const r of rennes) {
      let malade = 0, eclair = 0, chute = 0, fin = 0;
      if (r.role !== 'vivant') {
        malade = lisse(r.malade, r.malade + 0.02, t);
        if (r.attaque) eclair = lisse(r.attaque - 0.003, r.attaque + 0.004, t) * lisse(r.attaque + 0.035, r.attaque + 0.008, t);
        chute = lisse(r.chute, r.chute + 0.022, t);
        fin = lisse(r.chute + 0.065, r.chute + 0.1, t);
      }
      r.materiau.color.copy(BLANC).lerp(MALADE, 0.9 * malade);
      r.materiau.emissive.copy(ROUGE).multiplyScalar(0.9 * eclair + 0.12 * malade);
      r.mesh.visible = fin < 0.999;
      r.mesh.position.set(r.x, r.y + 0.015 * chute - 0.01 * fin, r.z);
      r.mesh.rotation.set(1.5 * chute, r.ry, 0);
      r.mesh.scale.setScalar(Math.max(0.001, 1 - fin));
    }
  }

  // Le point de vue de la cinématique : devant la table et bien au-dessus, en plongée : on voit presque
  // toute la maquette (le bord de devant de la cloche passe tout en bas de l'écran, sur la mer), et
  // au-dessus des montagnes il reste de la place pour la date et le texte (compact : ils sont écrits plus
  // petits, en haut de l'écran)
  const pointDeVue = {
    position: new THREE.Vector3(0.02, Y_MER + 1.7, 1.45),
    cible: new THREE.Vector3(0.05, Y_MER, -0.25),
    champ: 46,
    compact: true,
    basTexte: 0.235,          // le texte s'arrête là (le sommet de la montagne est à 24,7 % de la hauteur)
  };

  let horloge = 0;
  const avant = (i) => i <= 0;
  function montrerEpoque(i) {
    etat(avant(i) ? 0 : 1);
  }
  montrerEpoque(0);

  return {
    groupe,
    pointDeVue,
    montrerEpoque,
    // Le temps passe de l'époque "de" à l'époque "a" ; t va de 0 (début) à 1 (fin). Renvoie l'année à
    // afficher (elle apparaît tout de suite), son sous-titre, et le son à jouer.
    passerLeTemps(de, a, t) {
      const E2 = epoques[a];
      etat(avant(a) ? 0 : t);
      const montre = t > 0.012;
      return {
        annee: montre ? E2.etiquette || E2.annee : null,
        sousTitre: montre ? E2.sousTitre : '',
        note: null,
        son: t >= MOMENTS.fonte[0] ? 'glace' : null,
      };
    },
    animer(dt) {
      horloge += dt;
      matMer.uniforms.temps.value = horloge;
      // Les blocs de glace dérivent doucement (ils font demi-tour au bord ou contre une côte)
      for (const b of BLOCS) {
        const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt;
        if (Math.abs(nx) > D - 0.03 || Math.abs(nz) > D - 0.03 || hauteurBrute(nx, nz) > -0.006 - niveauMer) {
          b.vx = -b.vx;
          b.vz = -b.vz;
        } else {
          b.x = nx;
          b.z = nz;
        }
        b.ry += dt * 0.05 * Math.sign(b.vx || 1);
      }
      placerBlocs();
      // La bactérie : endormie, elle ne bouge pas ; réveillée, elle ondule et son halo bat
      if (bacterie.visible) {
        const ondule = bact.eveil, bat = 0.5 + 0.5 * Math.sin(horloge * 5);
        cellules.forEach((cellule, k) => {
          const phase = horloge * 9 - k * 1.2;
          cellule.position.set((k - (NB_CELLULES - 1) / 2) * PAS_CELLULES, RAYON_CELLULE, 0.006 * ondule * Math.sin(phase));
          cellule.rotation.y = -0.35 * ondule * Math.cos(phase);
        });
        matBacterie.emissiveIntensity = ondule * (0.35 + 0.3 * bat + 0.4 * bact.morsure);
        halo.material.opacity = ondule * (0.5 + 0.3 * bat + 0.4 * bact.morsure) * corps.scale.x;
      }
    },
  };
}
