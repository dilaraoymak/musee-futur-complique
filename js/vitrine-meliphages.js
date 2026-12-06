// =====================================================================
//  LA VITRINE DES MÉLIPHAGES RÉGENTS (salle 2040 – 2050)
// =====================================================================
// creerVitrineMeliphages(THREE, outils, options) : une table en bois avec, dessus, une grande cloche de verre
//   (1,5 m de haut). Dedans, un coin de forêt d'eucalyptus du sud-est de l'Australie (js/eucalyptus.js) : au
//   milieu, un grand eucalyptus avec, dans la fourche, un nid à hauteur des yeux ; autour, huit arbres plus
//   petits ; au sol, la litière de feuilles mortes et des touffes d'herbe sèche.
//   On suit trois méliphages régents, de l'œuf (avant 2026) jusqu'en 2046. Dans les arbres, des adultes : ce
//   sont eux qui chantent, et les jeunes apprennent leur chant en les écoutant.
//   Comme les vitrines, elle a un levier (creerLevier, posé devant la table dans index.html). À chaque cran :
//   la date, un petit texte ; les arbres qu'on coupe tombent (la tronçonneuse au loin, puis un arbre qui
//   craque et tombe), il en reste une souche et de la sciure ; des adultes s'en vont ; puis chacun chante à
//   son tour : une lumière douce sur celui qui chante, et des notes qui sortent de son bec (dorées pour le
//   vrai chant, grises et tordues pour le chant d'un autre oiseau, cassées pour un chant faux ; « … » pour
//   celui qui ne chante plus).
//   options : { largeur, profondeur (de la table, en mètres), epoques: [{ annee, levier, sousTitre, adultes
//   (combien il en reste), abattus (combien d'arbres sont coupés en tout), jeunes (pour chacun des trois :
//   'petit', 'juste', 'imite', 'casse' ou 'muet'), dureeFin }] }. La durée du passage d'une époque à
//   l'autre (epoques[i].duree) est calculée ici, d'après ce qui s'y passe.
//   Repère : le milieu de la table en (0, 0), y = 0 : le sol du musée ; le devant (le côté du levier et du
//   visiteur) vers les z positifs. Les trois jeunes, vus de devant : 1 à gauche, 2 au milieu, 3 à droite.
//   Renvoie { groupe, pointDeVue, montrerEpoque(i), passerLeTemps(de, a, t), animer(dt), oiseaux }.
//   passerLeTemps renvoie aussi les sons à jouer (sons : leurs noms, chacun une seule fois : 'chant#2-1'...)
//   et le volume de ceux qui doivent baisser (niveaux : { tronconneuse: 0.4 }).

function creerVitrineMeliphages(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const epoques = options.epoques;
  const LARGEUR = options.largeur || 2.6, PROFONDEUR = options.profondeur || 1.8;
  const lisse = lisseExpo;
  const groupe = new THREE.Group();
  const M = materiauxEucalyptus(THREE);

  let graine = 2046;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);

  const HAUT_TABLE = 0.78;          // le dessus de la table
  const Y_SOL = 0.86;               // le sol de la maquette
  const HAUT_VERRE = 1.5;           // la hauteur de la cloche de verre

  // =====================================================================
  //  LA TABLE, LE CADRE ET LA CLOCHE DE VERRE (comme la table des rennes, en plus haut)
  // =====================================================================
  const bois = new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 0.55, metalness: 0.05 });
  const boisFonce = materiauCadreExpo(THREE);
  function boite(l, h, p, x, y, z, materiau) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), materiau);
    m.position.set(x, y, z);
    groupe.add(m);
    return m;
  }
  const dl = LARGEUR / 2, dp = PROFONDEUR / 2;
  boite(LARGEUR, 0.05, PROFONDEUR, 0, HAUT_TABLE - 0.025, 0, bois);
  for (const s of [-1, 1]) {
    boite(LARGEUR - 0.2, 0.1, 0.03, 0, HAUT_TABLE - 0.1, s * (dp - 0.1), bois);
    boite(0.03, 0.1, PROFONDEUR - 0.2, s * (dl - 0.1), HAUT_TABLE - 0.1, 0, bois);
    for (const s2 of [-1, 1]) boite(0.08, HAUT_TABLE - 0.05, 0.08, s * (dl - 0.12), (HAUT_TABLE - 0.05) / 2, s2 * (dp - 0.12), bois);
  }
  const R = 0.05, yCadre = Y_SOL + 0.04;
  const iL = dl - R, iP = dp - R;                           // l'intérieur de la maquette (demi-largeur, demi-profondeur)
  for (const s of [-1, 1]) {
    boite(LARGEUR, yCadre - HAUT_TABLE, R, 0, (yCadre + HAUT_TABLE) / 2, s * (dp - R / 2), boisFonce);
    boite(R, yCadre - HAUT_TABLE, PROFONDEUR - 2 * R, s * (dl - R / 2), (yCadre + HAUT_TABLE) / 2, 0, boisFonce);
  }
  const matVerre = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.04,
                                                 depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const [x, z, ry, l] of [[0, dp, 0, LARGEUR], [0, -dp, 0, LARGEUR], [dl, 0, Math.PI / 2, PROFONDEUR], [-dl, 0, Math.PI / 2, PROFONDEUR]]) {
    const vitre = new THREE.Mesh(new THREE.PlaneGeometry(l, HAUT_VERRE), matVerre);
    vitre.position.set(x, yCadre + HAUT_VERRE / 2, z);
    vitre.rotation.y = ry;
    groupe.add(vitre);
  }
  const dessus = new THREE.Mesh(new THREE.PlaneGeometry(LARGEUR, PROFONDEUR).rotateX(-Math.PI / 2), matVerre);
  dessus.position.y = yCadre + HAUT_VERRE;
  groupe.add(dessus);
  const bronze = new THREE.MeshStandardMaterial({ color: 0x5a4630, roughness: 0.35, metalness: 0.6 });
  const a = 0.014;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(a, HAUT_VERRE, a, sx * dl, yCadre + HAUT_VERRE / 2, sz * dp, bronze);
  for (const s of [-1, 1]) {
    boite(LARGEUR + a, a, a, 0, yCadre + HAUT_VERRE, s * dp, bronze);
    boite(a, a, PROFONDEUR + a, s * dl, yCadre + HAUT_VERRE, 0, bronze);
  }

  // =====================================================================
  //  LE SOL DE LA FORÊT : la litière, de petites bosses, de l'herbe sèche
  // =====================================================================
  const XC = -0.06, ZC = -0.16;                             // le pied du grand eucalyptus
  const hauteurSol = (x, z) => 0.012 * Math.sin(x * 7.1 + 1.3) * Math.cos(z * 6.3) + 0.008 * Math.sin(x * 15 + z * 11)
    + 0.03 * Math.exp(-((x - XC) ** 2 + (z - ZC) ** 2) / 0.08);
  {
    const sol = new THREE.PlaneGeometry(2 * iL, 2 * iP, 48, 32).rotateX(-Math.PI / 2);
    const p = sol.attributes.position, uv = sol.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      p.setY(i, hauteurSol(p.getX(i), p.getZ(i)));
      uv.setXY(i, uv.getX(i) * 2 * iL / 0.32, uv.getY(i) * 2 * iP / 0.32);      // (des feuilles mortes à l'échelle)
    }
    sol.computeVertexNormals();
    const mesh = new THREE.Mesh(sol, M.litiere);
    mesh.position.y = Y_SOL;
    groupe.add(mesh);
    // Les touffes d'herbe : deux cartes croisées chacune, toutes en un seul objet
    const touffes = [];
    for (let k = 0; k < 46; k++) {
      const x = entre(-iL + 0.08, iL - 0.08), z = entre(-iP + 0.08, iP - 0.08);
      if (Math.hypot(x - XC, z - ZC) < 0.25) continue;
      const t = entre(0.05, 0.1), r = entre(0, Math.PI);
      for (const d of [0, Math.PI / 2]) {
        touffes.push(new THREE.PlaneGeometry(t, t).translate(0, t / 2, 0).rotateY(r + d)
          .translate(x, Y_SOL + hauteurSol(x, z) - 0.005, z));
      }
    }
    groupe.add(new THREE.Mesh(mergeGeometries(touffes), M.herbe));
  }

  // =====================================================================
  //  LES ARBRES : le grand eucalyptus du nid, et huit autres autour (on les coupe peu à peu)
  // =====================================================================
  // Leurs matières sont coupées net par les vitres et le dessus de la cloche, et sous le sol : rien ne dépasse
  // de la vitrine, même quand un arbre tombe (vitres : les plans des vitres ; ils sont mis à la place de la
  // vitrine dans la salle à la première image, voir couperAuxVitres dans animer)
  const vitres = [[1, 0, 0, dl - 0.012], [-1, 0, 0, dl - 0.012], [0, 0, 1, dp - 0.012], [0, 0, -1, dp - 0.012],
                  [0, -1, 0, yCadre + HAUT_VERRE - 0.012], [0, 1, 0, -(Y_SOL - 0.004)]]
    .map(([x, y, z, c]) => new THREE.Plane(new THREE.Vector3(x, y, z), c));
  const plansMonde = vitres.map((p) => p.clone());
  const MV = Object.fromEntries(Object.entries(M).map(([nom, m]) => {
    const copie = m.clone();
    copie.clippingPlanes = plansMonde;
    return [nom, copie];
  }));
  let vitresPlacees = false;
  function couperAuxVitres() {
    groupe.updateWorldMatrix(true, false);
    vitres.forEach((p, k) => plansMonde[k].copy(p).applyMatrix4(groupe.matrixWorld));
    vitresPlacees = true;
  }
  const central = geometriesEucalyptus(THREE, { hauteur: 1.34, rayon: 0.036, graine: 11, feuillage: 1.15, lambeaux: 4,
                                                perchoir: { longueur: 0.62 } });
  const yPied = Y_SOL + hauteurSol(XC, ZC);
  const arbreCentral = fusionnerEucalyptus(THREE, outils, [{ geometries: central }], MV);
  arbreCentral.position.set(XC, yPied, ZC);
  groupe.add(arbreCentral);
  const versVitrine = (p) => p.clone().add(new THREE.Vector3(XC, yPied, ZC));
  // [x, z, hauteur, direction où il tombe (en radians, 0 : vers la droite)] ; dans l'ordre où on les coupe
  // (assez loin des vitres pour que leur feuillage reste presque entier dedans)
  const PLACES = [
    [-0.92, -0.52, 1.08, 0.2], [0.9, 0.5, 1.0, Math.PI / 2 + 0.3], [0.5, -0.58, 1.2, 0.15],
    [-0.96, 0.46, 0.98, Math.PI / 2 - 0.2], [0.98, -0.16, 1.14, Math.PI + 0.25], [-0.46, -0.6, 1.24, Math.PI - 0.1],
    [-1.0, -0.04, 1.12, -0.3], [0.94, -0.58, 1.18, Math.PI - 0.35],
  ];
  const arbres = PLACES.map(([x, z, h, chute], k) => {
    const g = geometriesEucalyptus(THREE, { hauteur: h, rayon: 0.028 * h, graine: 30 + k * 7, feuillage: 0.95, lambeaux: 2 });
    const y = Y_SOL + hauteurSol(x, z);
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const arbre = fusionnerEucalyptus(THREE, outils, [{ geometries: g, rotation: k * 1.7 }], MV);
    pivot.add(arbre);
    groupe.add(pivot);
    // sa souche (et la sciure autour), qui apparaît quand il est coupé
    const souche = fusionnerEucalyptus(THREE, outils, [{ geometries: geometriesSouche(THREE, { rayon: 0.036 * h, hauteur: 0.08, graine: k }) }], MV);
    souche.position.set(x, y, z);
    const sciure = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26).rotateX(-Math.PI / 2), M.sciure);
    sciure.position.y = 0.008;
    sciure.renderOrder = 1;
    souche.add(sciure);
    groupe.add(souche);
    // (les branches tournent avec l'arbre : les oiseaux s'y posent)
    const tourner = (p) => p.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 1.7).add(new THREE.Vector3(x, y, z));
    return { pivot, souche, chute, branches: g.branches.map((pts) => pts.map(tourner)) };
  });
  // Couper un arbre : u de 0 (debout) à 1 (tombé) ; puis il s'enfonce et disparaît (fin de 0 à 1)
  function reglerArbre(arbre, u, fin) {
    const coupe = u > 0 || fin > 0;
    arbre.souche.visible = coupe;
    arbre.pivot.visible = fin < 0.999;
    const d = new THREE.Vector3(Math.cos(arbre.chute), 0, -Math.sin(arbre.chute));
    const angle = 1.45 * u * u;                              // (il tombe de plus en plus vite)
    arbre.pivot.quaternion.setFromAxisAngle(new THREE.Vector3(d.z, 0, -d.x), angle);
    arbre.pivot.position.y = arbre.souche.position.y - 0.12 * fin;
    arbre.pivot.scale.setScalar(Math.max(0.001, 1 - fin));
  }

  // =====================================================================
  //  LES OISEAUX (une seule petite image pour tous : le noir, le jaune, les écailles...)
  // =====================================================================
  const [cO, xO] = toileExpo(256, 256);
  const zonesAtlas = {
    corps: [0, 0, 128, 128], aile: [128, 0, 128, 64], queue: [128, 64, 128, 64],
    noir: [0, 128, 32, 32], peau: [32, 128, 32, 32], bec: [64, 128, 32, 32], pattes: [96, 128, 32, 32],
    duvet: [128, 128, 64, 64], gosier: [192, 128, 32, 32], oeuf: [128, 192, 64, 64], nid: [0, 160, 128, 96],
  };
  {
    const r = (nom, couleur) => { const [x, y, w, h] = zonesAtlas[nom]; xO.fillStyle = couleur; xO.fillRect(x, y, w, h); };
    // Le corps : le dos noir (avec quelques écailles crème), la poitrine noire écaillée de blanc, le ventre
    // crème marqué de « V » noirs
    r('corps', '#131313');
    for (let y = 18; y < 52; y += 9) for (let x = (y % 2) * 5; x < 128; x += 11) {
      xO.fillStyle = 'rgba(236,226,196,0.45)'; xO.beginPath(); xO.arc(x, y, 2.2, 0, Math.PI); xO.fill();
    }
    for (let y = 56; y < 84; y += 6) for (let x = (y % 12) / 2; x < 128; x += 7) {
      xO.fillStyle = '#e9e2cf'; xO.beginPath(); xO.arc(x, y, 2.4, 0, Math.PI); xO.fill();
    }
    xO.fillStyle = '#ece3c9'; xO.fillRect(0, 84, 128, 44);
    xO.strokeStyle = '#1b1b1b'; xO.lineWidth = 2;
    for (let y = 88; y < 124; y += 8) for (let x = (y % 16) / 2; x < 128; x += 10) {
      xO.beginPath(); xO.moveTo(x - 3, y - 2); xO.lineTo(x, y + 2); xO.lineTo(x + 3, y - 2); xO.stroke();
    }
    // Les ailes : noires, avec un grand panneau jaune vif sur le bas (le bord des plumes), quelques fines
    // lignes noires dedans ; la queue : noire, bordée de jaune
    r('aile', '#141414');
    xO.fillStyle = '#f3c51b'; xO.fillRect(128, 30, 128, 22);
    xO.fillStyle = '#e2ad12'; xO.fillRect(128, 52, 128, 6);
    xO.strokeStyle = 'rgba(20,20,20,0.6)'; xO.lineWidth = 1.5;
    for (let x = 140; x < 256; x += 16) { xO.beginPath(); xO.moveTo(x, 30); xO.lineTo(x - 6, 58); xO.stroke(); }
    r('queue', '#141414');
    xO.fillStyle = '#f3c51b'; xO.fillRect(128, 64, 18, 64); xO.fillRect(238, 64, 18, 64);    // (les deux bords)
    r('noir', '#111111'); r('peau', '#e7d2bd'); r('bec', '#2b2624'); r('pattes', '#6e5c57');
    // Le duvet des petits : gris-brun, ébouriffé
    r('duvet', '#8d857a');
    for (let k = 0; k < 160; k++) {
      xO.fillStyle = alea() < 0.5 ? 'rgba(190,182,170,0.6)' : 'rgba(90,82,74,0.5)';
      xO.fillRect(128 + entre(0, 64), 128 + entre(0, 64), 1.5, entre(2, 5));
    }
    r('gosier', '#f2d34c');
    // L'œuf : chamois rosé, taché de roux
    r('oeuf', '#ecd8c2');
    for (let k = 0; k < 40; k++) {
      xO.fillStyle = alea() < 0.6 ? 'rgba(150,70,40,0.7)' : 'rgba(110,60,50,0.5)';
      xO.beginPath(); xO.arc(128 + entre(0, 64), 192 + entre(0, 64), entre(1, 3), 0, Math.PI * 2); xO.fill();
    }
    // Le nid : des brindilles et de l'écorce entremêlées
    r('nid', '#6b5038');
    for (let k = 0; k < 220; k++) {
      xO.strokeStyle = ['#8a6a4a', '#4a3524', '#a88a62', '#5d4430'][k % 4];
      xO.lineWidth = entre(1, 2.2);
      const x = entre(0, 128), y = entre(160, 256), an = entre(-0.5, 0.5), l = entre(10, 40);
      xO.beginPath(); xO.moveTo(x, y); xO.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); xO.stroke();
    }
  }
  const matOiseaux = new THREE.MeshLambertMaterial({ map: textureExpo(THREE, cO), fog: false });
  const matCoquille = new THREE.MeshLambertMaterial({ map: matOiseaux.map, side: THREE.DoubleSide, fog: false });
  // Les coordonnées de texture d'une forme, ramenées dans sa zone de l'image
  function dans(geo, nom) {
    const [x, y, w, h] = zonesAtlas[nom], uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / 256, 1 - (y + (1 - uv.getY(i)) * h) / 256);
    return geo;
  }
  const sphere = (r, l = 12, h = 9) => new THREE.SphereGeometry(r, l, h);
  const placer = (geo, { s = [1, 1, 1], r = [0, 0, 0], p = [0, 0, 0] }) => {
    geo.scale(...s);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)));
    return geo.translate(...p);
  };

  // Un méliphage adulte (le corps fait 1 de long : le groupe est mis à l'échelle). Les pattes sont en (0, 0, 0),
  // il regarde vers les z positifs.
  function geometriesAdulte() {
    const corps = mergeGeometries([
      placer(dans(sphere(0.5), 'corps'), { s: [0.62, 0.6, 1], r: [-0.5, 0, 0], p: [0, 0.55, 0] }),
      ...[-1, 1].map((c) => placer(dans(sphere(0.5, 8, 6), 'aile'), { s: [0.12, 0.42, 0.95], r: [-0.42, c * 0.08, 0], p: [c * 0.3, 0.62, -0.12] })),
      placer(dans(new THREE.BoxGeometry(0.3, 0.035, 0.85), 'queue'), { r: [-0.42, 0, 0], p: [0, 0.27, -0.72] }),   // (elle descend vers l'arrière)
      ...[-1, 1].map((c) => placer(dans(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 5), 'pattes'), { p: [c * 0.12, 0.16, 0.02] })),
    ]);
    const tete = mergeGeometries([
      placer(dans(sphere(0.27, 10, 8), 'noir'), {}),
      ...[-1, 1].map((c) => placer(dans(sphere(0.12, 8, 6), 'peau'), { s: [0.45, 1, 1.25], p: [c * 0.2, 0.04, 0.05] })),
      ...[-1, 1].map((c) => placer(dans(sphere(0.045, 6, 4), 'noir'), { p: [c * 0.25, 0.05, 0.08] })),
      placer(dans(new THREE.ConeGeometry(0.075, 0.4, 6), 'bec'), { r: [Math.PI / 2 + 0.12, 0, 0], p: [0, -0.01, 0.38] }),
    ]);
    const bec = placer(dans(new THREE.ConeGeometry(0.06, 0.32, 6), 'bec'), { r: [Math.PI / 2 + 0.05, 0, 0], p: [0, -0.02, 0.16] });
    return { corps, tete, bec };
  }
  // Un petit (en duvet, avec un grand bec jaune), et un œuf
  function geometriesPetit() {
    const corps = placer(dans(sphere(0.5, 10, 8), 'duvet'), { s: [0.85, 0.75, 0.95], p: [0, 0.38, 0] });
    const tete = placer(dans(sphere(0.3, 10, 8), 'duvet'), {});
    const bec = mergeGeometries([placer(dans(new THREE.ConeGeometry(0.1, 0.22, 6), 'gosier'), { r: [Math.PI / 2 - 0.5, 0, 0], p: [0, 0.03, 0.3] })]);
    return { corps, tete, bec };
  }
  const GEO_ADULTE = geometriesAdulte(), GEO_PETIT = geometriesPetit();
  const GEO_OEUF = placer(dans(sphere(0.5, 10, 8), 'oeuf'), { s: [0.72, 1, 0.72], p: [0, 0.5, 0] });
  const GEO_COQUILLE = dans(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 'oeuf');

  // Un oiseau : son groupe (posé sur ses pattes), sa tête (qui tourne) et son bec (qui s'ouvre)
  function creerOiseau(geos, taille, { yTete = 0.86, zTete = 0.42 } = {}) {
    const racine = new THREE.Group();
    const corps = new THREE.Mesh(geos.corps, matOiseaux);
    const tete = new THREE.Group();
    tete.position.set(0, yTete, zTete);
    tete.add(new THREE.Mesh(geos.tete, matOiseaux));
    const bec = new THREE.Mesh(geos.bec, matOiseaux);
    bec.position.set(0, -0.04, 0.2);
    tete.add(bec);
    racine.add(corps, tete);
    racine.scale.setScalar(taille);
    groupe.add(racine);
    return { racine, tete, bec, taille, phase: entre(0, 10) };
  }

  // --- Le nid, posé sur la branche presque horizontale du grand eucalyptus (le perchoir), tout près du tronc ;
  // plus loin sur la même branche, la place des trois jeunes quand ils auront grandi ---
  const perchoir = central.perchoir.map(versVitrine);
  const nid = new THREE.Mesh(dans(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.012), new THREE.Vector2(0.03, -0.01), new THREE.Vector2(0.046, 0.004),
    new THREE.Vector2(0.05, 0.02), new THREE.Vector2(0.044, 0.024), new THREE.Vector2(0.036, 0.012),
    new THREE.Vector2(0.022, 0.004), new THREE.Vector2(0.001, 0.002)], 16), 'nid'), matOiseaux);
  // (les oiseaux et leur nid sont agrandis par rapport aux arbres, pour qu'on les voie bien : G)
  const G = 1.7;
  nid.scale.setScalar(G);
  nid.position.copy(pointSurBranche(perchoir, 0.2)).add(new THREE.Vector3(0, 0.034, 0));
  groupe.add(nid);
  const fondNid = nid.position.clone().add(new THREE.Vector3(0, 0.01 * G, 0));

  // --- Les trois jeunes : un œuf, puis un petit dans le nid, puis un jeune sur le perchoir ---
  const jeunes = [0, 1, 2].map((k) => {
    const dansNid = fondNid.clone().add(new THREE.Vector3((k - 1) * 0.022 * G, 0, (k === 1 ? -0.012 : 0.006) * G));
    const oeuf = new THREE.Mesh(GEO_OEUF, matOiseaux);
    oeuf.scale.setScalar(0.018 * G);
    oeuf.position.copy(dansNid);
    oeuf.rotation.set(1.25, 0, (k - 1) * 0.6);
    groupe.add(oeuf);
    const coquilles = [0, 1].map((c) => {
      const m = new THREE.Mesh(GEO_COQUILLE, matCoquille);
      m.scale.setScalar(0.018 * G);
      groupe.add(m);
      return m;
    });
    const petit = creerOiseau(GEO_PETIT, 0.034 * G, { yTete: 0.72, zTete: 0.22 });
    petit.racine.position.copy(dansNid);
    petit.racine.rotation.y = (k - 1) * 0.5;
    const adulte = creerOiseau(GEO_ADULTE, 0.05 * G);
    const surPerchoir = pointSurBranche(perchoir, 0.5 + k * 0.21).add(new THREE.Vector3(0, 0.003, 0));
    return { oeuf, coquilles, dansNid, petit, adulte, surPerchoir };
  });

  // --- Les adultes : deux parents dans le grand eucalyptus, quatre dans les arbres du fond. Ils s'en vont dans
  // cet ordre (il reste toujours les derniers de la liste) ---
  const posesAdultes = [
    { branche: central.branches[0].map(versVitrine), s: 0.35 }, { branche: central.branches[2].map(versVitrine), s: 0.4 },
    { branche: arbres[4].branches[0], s: 0.55 }, { branche: arbres[5].branches[2], s: 0.55 },
    { branche: arbres[6].branches[0], s: 0.5 }, { branche: arbres[7].branches[2], s: 0.55 },
  ];
  const adultes = posesAdultes.map(({ branche, s }) => {
    const o = creerOiseau(GEO_ADULTE, 0.048 * G);
    o.pose = pointSurBranche(branche, s).add(new THREE.Vector3(0, 0.004, 0));
    o.racine.position.copy(o.pose);
    // il regarde vers le devant de la vitrine (vers le visiteur), un peu de côté
    o.lacet = Math.atan2(-o.pose.x * 0.4, 1.2 - o.pose.z * 0.3) + (alea() < 0.5 ? -1 : 1) * entre(0.6, 1.0);   // (de trois quarts)
    o.racine.rotation.y = o.lacet;
    // où il s'envole : vers le haut et vers le fond, au-dessus des arbres (il disparaît avant la vitre)
    o.depart = new THREE.Vector3(o.pose.x * 1.15 + entre(-0.15, 0.15), Y_SOL + 1.42, Math.max(-iP + 0.1, o.pose.z - 0.35));
    return o;
  });

  // =====================================================================
  //  CE QUI SE VOIT QUAND ON CHANTE : la lumière, les notes, la bulle « … »
  // =====================================================================
  const sprite = (canvas, taille, additif = false) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvas ? textureExpo(THREE, canvas) : null, transparent: true, depthWrite: false,
                                                          fog: false, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.scale.setScalar(taille);
    m.visible = false;
    m.renderOrder = 3;
    groupe.add(m);
    return m;
  };
  const [cL, xL] = toileExpo(128, 128);
  {
    const g = xL.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,240,200,0.9)'); g.addColorStop(0.35, 'rgba(255,214,140,0.45)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    xL.fillStyle = g; xL.fillRect(0, 0, 128, 128);
  }
  const lumiere = sprite(cL, 0.2, true);
  // Une note de musique : la tête, la hampe, le crochet. juste : dorée ; imite : grise, la hampe tordue ;
  // casse : rouge sombre, cassée en deux
  function dessinerNote(sorte) {
    const [c, x] = toileExpo(64, 64);
    const couleur = sorte === 'juste' ? '#ffd45a' : sorte === 'imite' ? '#a9b0a4' : '#b0574a';
    x.fillStyle = couleur; x.strokeStyle = 'rgba(40,30,20,0.85)'; x.lineWidth = 3;
    x.beginPath(); x.ellipse(24, 46, 10, 7.5, -0.4, 0, Math.PI * 2); x.fill(); x.stroke();
    x.lineWidth = 5; x.strokeStyle = couleur;
    x.beginPath();
    if (sorte === 'imite') { x.moveTo(33, 44); x.lineTo(30, 32); x.lineTo(37, 24); x.lineTo(31, 14); x.lineTo(36, 6); }
    else if (sorte === 'casse') { x.moveTo(33, 44); x.lineTo(33, 30); x.moveTo(38, 25); x.lineTo(38, 8); }
    else { x.moveTo(33, 44); x.lineTo(33, 8); x.quadraticCurveTo(46, 14, 50, 26); }
    x.stroke();
    return c;
  }
  const texNotes = Object.fromEntries(['juste', 'imite', 'casse'].map((s) => [s, textureExpo(THREE, dessinerNote(s))]));
  const notes = Array.from({ length: 12 }, () => {
    const s = sprite(null, 0.035);
    s.material.map = texNotes.juste;
    return { sprite: s, vie: 0, sorte: 'juste' };
  });
  const [cB, xB] = toileExpo(128, 80);
  {
    xB.fillStyle = 'rgba(250,248,240,0.92)'; xB.strokeStyle = 'rgba(60,50,40,0.6)'; xB.lineWidth = 3;
    xB.beginPath(); xB.roundRect(6, 6, 116, 52, 22); xB.fill(); xB.stroke();
    xB.beginPath(); xB.moveTo(40, 56); xB.lineTo(30, 76); xB.lineTo(58, 57); xB.fill();
    xB.fillStyle = '#6b625a';
    for (const x of [40, 64, 88]) { xB.beginPath(); xB.arc(x, 32, 7, 0, Math.PI * 2); xB.fill(); }
  }
  const bulle = sprite(cB, 0.07);
  bulle.scale.set(0.07, 0.044, 1);

  // =====================================================================
  //  LE DÉROULEMENT D'UN PASSAGE : ce qui arrive, et quand (en secondes)
  // =====================================================================
  const DUREES = { 'chant-long': 5.4, chant: 2.1, petit: 1.7, imite: 2.6, casse: 3.3, muet: 1.9 };
  const presents = (i) => adultes.slice(adultes.length - (i > 0 ? epoques[i].adultes : adultes.length));
  const abattus = (i) => (i > 0 ? epoques[i].abattus || 0 : 0);
  function plan(a) {
    const de = a - 1, nAbattre = abattus(a) - abattus(de);
    let F = a === 1 ? 3.0 : nAbattre ? 1.0 + nAbattre * 0.75 + 1.7 : 2.4;
    if (a === 2) F = Math.max(F, 3.4);
    const chanteurs = [];
    const restent = presents(a);
    if (a === 1) chanteurs.push({ oiseau: adultes[0], type: 'chant-long' });
    else if (restent.length) chanteurs.push({ oiseau: restent[restent.length - 1], type: 'chant' });
    epoques[a].jeunes.forEach((type, k) => chanteurs.push({ oiseau: k, type }));
    let t = F + 0.5;
    for (const c of chanteurs) {
      c.debut = t;
      c.duree = DUREES[type(c)] || 2;
      t += c.duree + 0.4;
      // le son : le vrai chant (en entier ou une phrase), celui des petits, l'une des deux imitations...
      c.son = { 'chant-long': 'chantLong', chant: 'chant', juste: 'chant', petit: 'petit', casse: 'casse',
                imite: (a + (typeof c.oiseau === 'number' ? c.oiseau : 0)) % 2 ? 'imite2' : 'imite1' }[c.type] || null;
    }
    return { F, nAbattre, chanteurs, D: t + 0.4 };
  }
  function type(c) { return c.type === 'juste' ? 'chant' : c.type; }
  const PLANS = epoques.map((e, a) => (a > 0 ? plan(a) : null));
  PLANS.forEach((p, a) => { if (p) epoques[a].duree = p.D; });

  // =====================================================================
  //  TOUT RÉGLER POUR UN MOMENT : l'époque a, ts secondes après le début du passage (Infinity : fini)
  // =====================================================================
  let chanteur = null;                  // { oiseau (l'objet), sorte : 'juste', 'imite', 'casse' ou 'muet', u }
  const oiseauDe = (o) => (typeof o === 'number' ? (epoquesJeunes >= 2 ? jeunes[o].adulte : jeunes[o].petit) : o);
  let epoquesJeunes = 0;
  function etat(a, ts) {
    const de = Math.max(0, a - 1), p = a > 0 ? PLANS[a] : null;
    const passage = ts < Infinity && p;
    // --- Les arbres ---
    arbres.forEach((arbre, k) => {
      if (k < abattus(de)) reglerArbre(arbre, 1, 1);
      else if (k >= abattus(a)) reglerArbre(arbre, 0, 0);
      else {
        const debut = 0.9 + (k - abattus(de)) * 0.75;
        reglerArbre(arbre, passage ? lisse(debut, debut + 1.0, ts) : 1, passage ? lisse(debut + 1.1, debut + 1.7, ts) : 1);
      }
    });
    // --- Les adultes : ceux qui s'en vont s'envolent ---
    const avant = presents(de), apres = presents(a);
    adultes.forEach((o) => {
      const etaitLa = a === 0 || avant.includes(o), resteLa = apres.includes(o) || a === 0;
      let u = resteLa ? 0 : 1;
      if (etaitLa && !resteLa && passage) {
        const i = avant.indexOf(o);
        u = lisse(0.3 + i * 0.25, 1.9 + i * 0.25, ts);
      } else if (!etaitLa) u = 1;
      o.racine.visible = u < 0.98;
      o.racine.position.lerpVectors(o.pose, o.depart, u * u);         // (il prend son élan, puis file)
      o.racine.scale.setScalar(o.taille * (1 - 0.6 * u));
      o.envol = u;
    });
    // --- Les jeunes : œufs, petits, puis jeunes sur le perchoir ---
    epoquesJeunes = a;
    jeunes.forEach((j, k) => {
      let eclos = a >= 1 ? 1 : 0, coquille = a >= 1 ? 1 : 0, grandi = a >= 2 ? 1 : 0, tremble = 0;
      if (passage && a === 1) {
        const casse = 1.6 + k * 0.35;
        tremble = lisse(0.2, 0.5, ts) * (1 - lisse(casse - 0.05, casse, ts));
        eclos = lisse(casse, casse + 0.45, ts);
        coquille = lisse(casse, casse + 0.9, ts);
      }
      if (passage && a === 2) grandi = lisse(0.6 + k * 0.3, 2.6 + k * 0.3, ts);
      // l'œuf
      j.oeuf.visible = eclos < 0.01;
      j.oeuf.rotation.z = (k - 1) * 0.6 + 0.25 * tremble * Math.sin(ts * 38 + k);
      // les deux moitiés de la coquille s'écartent, puis s'enfoncent dans le nid
      j.coquilles.forEach((m, c) => {
        m.visible = coquille > 0.001 && coquille < 0.999;
        const s = c ? 1 : -1;
        m.position.copy(j.dansNid).add(new THREE.Vector3(s * 0.012 * coquille, 0.008 - 0.012 * coquille, 0.004 * coquille).multiplyScalar(G));
        m.rotation.set(c ? 0 : Math.PI, 0, s * 0.9 * coquille);
      });
      // le petit sort de l'œuf ; plus tard il disparaît dans le nid pendant que le jeune grandit
      j.petit.racine.visible = eclos > 0.01 && grandi < 0.99;
      j.petit.racine.scale.setScalar(j.petit.taille * Math.max(0.001, (0.4 + 0.6 * eclos) * (1 - grandi)));
      // le jeune : il grandit dans le nid, puis saute sur le perchoir
      j.adulte.racine.visible = grandi > 0.01;
      const saut = lisse(0.45, 1, grandi);
      j.adulte.racine.position.lerpVectors(j.dansNid, j.surPerchoir, saut);
      j.adulte.racine.position.y += 0.03 * Math.sin(Math.PI * saut);
      j.adulte.racine.scale.setScalar(j.adulte.taille * Math.max(0.001, 0.45 + 0.55 * lisse(0, 0.5, grandi)));
      j.adulte.racine.rotation.y = 0.95 - k * 0.1;          // (un peu de profil : on voit le jaune des ailes)
    });
    // --- Qui chante ---
    chanteur = null;
    if (passage) {
      for (const c of p.chanteurs) {
        if (ts >= c.debut && ts < c.debut + c.duree) {
          const sorte = c.type === 'chant-long' || c.type === 'chant' || c.type === 'petit' ? 'juste' : c.type;
          chanteur = { oiseau: oiseauDe(c.oiseau), sorte, u: (ts - c.debut) / c.duree };
        }
      }
    }
  }

  // =====================================================================
  //  LE POINT DE VUE DE LA CINÉMATIQUE : devant la vitrine, un peu au-dessus du nid ; on voit le nid, le
  //  perchoir et la plupart des arbres autour (la date et le texte en haut de l'écran)
  // =====================================================================
  // (au-dessus du nid, pour voir dedans : les œufs, puis les petits)
  const viser = fondNid.clone().lerp(perchoir[3], 0.45);
  const pointDeVue = {
    position: new THREE.Vector3(viser.x + 0.04, viser.y + 0.5, viser.z + 1.25),
    cible: new THREE.Vector3(viser.x, viser.y - 0.03, viser.z),
    champ: 50,
    compact: true,
    basTexte: 0.27,
    surFond: true,        // tous les textes sur le fond sombre, même les courts (pour bien les lire devant les arbres)
  };

  let horloge = 0, minuterieNotes = 0;
  function montrerEpoque(i) {
    etat(i, Infinity);
  }
  montrerEpoque(0);

  const tete = new THREE.Vector3();
  return {
    groupe,
    pointDeVue,
    montrerEpoque,
    oiseaux: { jeunes, adultes, arbres },
    epoques,
    // Le temps passe de l'époque "de" à l'époque "a" ; t va de 0 (début) à 1 (fin)
    passerLeTemps(de, a, t) {
      const p = PLANS[a], E1 = epoques[de], E2 = epoques[a];
      const ts = t * p.D;
      etat(a, ts);
      // l'année défile pendant que la forêt change ; le texte arrive avec la bonne année
      let annee = E2.etiquette || E2.annee;
      if (E1.annee && ts < p.F) annee = Math.floor(E1.annee + (E2.annee - E1.annee) * Math.min(1, ts / (p.F * 0.85)));
      const sons = [];
      if (p.nAbattre) {
        if (ts >= 0.15) sons.push(`tronconneuse#${a}`);
        if (ts >= 0.9) sons.push(`arbre#${a}`);
      }
      for (const [k, c] of p.chanteurs.entries()) if (c.son && ts >= c.debut) sons.push(`${c.son}#${a}-${k}`);
      return {
        annee: ts > 0.05 ? annee : null,
        sousTitre: ts >= p.F ? E2.sousTitre : '',
        note: null,
        sons,
        niveaux: { tronconneuse: 1 - lisse(p.F - 0.9, p.F + 0.4, ts), arbre: 1 - lisse(p.F + 0.2, p.F + 1.1, ts) },
      };
    },
    animer(dt) {
      horloge += dt;
      if (!vitresPlacees) couperAuxVitres();
      // Les adultes bougent un peu la tête ; les petits tendent le cou
      for (const o of adultes) {
        if (!o.racine.visible) continue;
        o.tete.rotation.y = 0.5 * Math.sin(horloge * 0.7 + o.phase) * Math.sin(horloge * 0.23 + o.phase * 2);
        o.tete.rotation.x = 0;
        o.bec.rotation.x = 0;
        o.racine.rotation.z = o.envol > 0 ? 0.3 * Math.sin(horloge * 30) * o.envol : 0;
      }
      for (const j of jeunes) {
        for (const o of [j.petit, j.adulte]) {
          o.tete.rotation.y = 0.35 * Math.sin(horloge * 0.9 + o.phase);
          o.tete.rotation.x = 0;
          o.bec.rotation.x = 0;
        }
      }
      // Celui qui chante : il lève la tête, son bec s'ouvre et se ferme, une lumière douce l'entoure et des
      // notes s'envolent de son bec. Celui qui ne chante plus baisse la tête : « … »
      lumiere.visible = !!chanteur;
      bulle.visible = !!chanteur && chanteur.sorte === 'muet';
      if (chanteur) {
        const o = chanteur.oiseau;
        o.tete.getWorldPosition(tete);
        groupe.worldToLocal(tete);
        lumiere.position.copy(tete).add(new THREE.Vector3(0, -0.012, 0));
        const bat = 0.75 + 0.25 * Math.sin(horloge * 6);
        lumiere.material.opacity = Math.min(1, chanteur.u * 8, (1 - chanteur.u) * 8) * bat;
        lumiere.scale.setScalar(o.taille * 3.6);
        if (chanteur.sorte === 'muet') {
          o.tete.rotation.x = 0.45;
          o.tete.rotation.y *= 0.3;
          bulle.position.copy(tete).add(new THREE.Vector3(0.02, 0.05, 0));
          bulle.material.opacity = Math.min(1, chanteur.u * 6, (1 - chanteur.u) * 6);
        } else {
          o.tete.rotation.x = -0.35;
          o.tete.rotation.y *= 0.3;
          const vite = chanteur.sorte === 'casse' ? 9 + 6 * Math.sin(horloge * 3.1) : 13;
          o.bec.rotation.x = 0.28 * Math.max(0, Math.sin(horloge * vite)) * (chanteur.sorte === 'casse' && Math.sin(horloge * 2.3) < 0 ? 0 : 1);
          minuterieNotes -= dt;
          if (minuterieNotes <= 0) {
            minuterieNotes = chanteur.sorte === 'casse' ? entre(0.25, 0.6) : 0.22;
            const n = notes.find((x) => x.vie <= 0);
            if (n) {
              n.vie = 1;
              n.sorte = chanteur.sorte;
              n.sprite.material.map = texNotes[chanteur.sorte];
              n.sprite.position.copy(tete).add(new THREE.Vector3(0, 0.01, 0.02));
              n.vx = entre(-0.03, 0.03) + (chanteur.sorte === 'imite' ? entre(-0.04, 0.04) : 0);
              n.vy = entre(0.05, 0.08);
              n.sprite.scale.setScalar(o.taille * (chanteur.sorte === 'juste' ? 0.75 : 0.7));
            }
          }
        }
      }
      for (const n of notes) {
        if (n.vie <= 0) { n.sprite.visible = false; continue; }
        n.vie -= dt / 1.3;
        n.sprite.visible = n.vie > 0;
        n.sprite.position.x += n.vx * dt + (n.sorte === 'imite' ? 0.02 * Math.sin(horloge * 14) * dt : 0);
        n.sprite.position.y += n.vy * dt - (n.sorte === 'casse' ? 0.05 * (1 - n.vie) * dt : 0);
        n.sprite.material.opacity = Math.min(1, n.vie * 2.5);
        n.sprite.material.rotation = n.sorte === 'casse' ? 0.6 * (1 - n.vie) : 0.15 * Math.sin(horloge * 3 + n.vx * 50);
      }
    },
  };
}
