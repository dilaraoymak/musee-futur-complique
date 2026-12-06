// =====================================================================
//  LA VITRINE DES ALBATROS DE TRISTAN (salle 1990 – 2000)
// =====================================================================
// creerVitrineAlbatros(THREE, outils, options) : comme la vitrine des lions de mer (même vitre, même
//   plaque, même ciel peint, même mer, même levier : voir creerFondVitrine dans js/expositions.js),
//   mais avec l'île de Gough, d'après la photo de Didi : une île très verte, presque sans plage, avec
//   des falaises de roche sombre au bord de l'eau, un grand piton de roche (couvert de mousse en haut),
//   de l'herbe haute partout, des buissons et quelques petits arbres seulement ; à gauche, un rocher
//   seul dans la mer. Au loin, d'autres îles vertes.
//   Dessus, des albatros de Tristan (le corps et la tête blancs, le dos et les ailes sombres, le long
//   bec rose) couvent sur leur nid, et d'autres planent au-dessus.
//   Avec le levier :
//   - vers 1900 : des albatros partout ;
//   - 2004 : il y en a beaucoup moins. Pendant que le temps passe, un grand bateau de pêche à la
//     palangre (d'après la photo de Didi, avec sa longue ligne de flotteurs) traverse lentement derrière
//     l'île, de droite à gauche, puis reste à gauche de l'île (la pêche est toujours là) ; ensuite, plein
//     de petites souris noires arrivent sur l'île (elles restent là), avec un petit texte à droite de
//     l'île ; et de petits déchets arrivent peu à peu, sur l'île et surtout dans l'eau ;
//   - 2010 : un peu plus d'albatros qu'en 2004 (3400 à 4800 recensés) ; le bateau et les souris sont
//     toujours là, et il y a encore plus de déchets.
//   options : comme creerVitrineIle, et epoques : [{ annee, etiquette, sousTitre, albatros, volants,
//             bateau, souris, dechets, note, momentNote }] (albatros : combien sont posés ; volants :
//             combien volent ; bateau : le bateau est là (il arrive pendant le passage à cette époque) ;
//             dechets : la part des déchets qui sont là, de 0 à 1 ; note : le petit texte écrit à
//             droite de l'île à partir du moment momentNote du passage à cette époque).
//   Renvoie { groupe, pointDeVue, ancreNote, montrerEpoque(i), passerLeTemps(de, a, t), animer(dt) }.

function creerVitrineAlbatros(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const { epaisseurMur: e, profondeur: P, largeurEnclos: W } = options;
  const epoques = options.epoques;

  // Nombres "au hasard" mais toujours les mêmes : l'île ne change pas d'une partie à l'autre
  let graine = 2004;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);
  const auHasard = (liste) => liste[Math.floor(alea() * liste.length)];
  const lisse = lisseExpo;

  // La vitre, la plaque, la petite salle, la mer, le jour et la nuit (avec, au loin, des îles vertes)
  const fond = creerFondVitrine(THREE, options, alea, {
    iles: [[60, 560, 78], [700, 180, 22], [1330, 640, 92]],
    couleurIles: 'rgba(92, 122, 96, 0.82)',
  });
  const { groupe, suivreJour, dessinerAnnee, textureNuages, yMer } = fond;

  // =====================================================================
  //  L'ÎLE
  // =====================================================================
  // Elle est large (on la voit de côté, comme sur la photo) et peu profonde : derrière elle, il reste de
  // la mer pour que les bateaux passent. Ses mesures sont en mètres, depuis son centre (xIle, 0).
  const xIle = -1.55;
  const RAV = 0.72, RAR = 0.45, RZ = 1.72;        // demi-largeurs : vers la vitre, vers le fond, sur les côtés
  const bordIle = (ang) => 1 + 0.1 * Math.sin(3 * ang + 0.5) + 0.06 * Math.sin(5 * ang + 1.9) + 0.04 * Math.sin(9 * ang + 0.7);
  function formeIle(x, z) {
    const rx = x > 0 ? RAV : RAR;
    const ang = Math.atan2(z / RZ, x / rx);
    return Math.hypot(x / rx, z / RZ) / bordIle(ang);          // 0 au centre, 1 sur le rivage
  }
  // Le grand piton de roche (la « tête » de la photo), un plus petit devant, une bosse rocheuse à
  // droite, et le rocher seul dans la mer, à gauche : [x, z, hauteur, rayon]
  const PITONS = [[0.02, -0.28, 0.72, 0.27], [0.3, 0.32, 0.3, 0.17], [0.32, -0.95, 0.2, 0.16]];
  const ROCHER_SEUL = { x: 0.5, z: 2.2, h: 0.36, r: 0.17 };
  function hauteurBrute(x, z) {
    // Le rocher seul, dans la mer
    const dr = Math.hypot(x - ROCHER_SEUL.x, z - ROCHER_SEUL.z) / (ROCHER_SEUL.r * (0.85 + 0.3 * bruitExpo(x * 30, z * 30, 4)));
    const rocherSeul = dr < 1 ? ROCHER_SEUL.h * (1 - dr ** 4) ** 0.45 : -0.14;
    const s = formeIle(x, z);
    if (s >= 1) return Math.max(rocherSeul, -Math.min(0.14, 0.4 * (s - 1)));
    // Des collines vertes, qui montent vers une crête au fond
    let h = 0.4 * (1 - s * s) ** 0.75 + 0.07 * Math.exp(-(((x - 0.05) / 0.3) ** 2)) * (1 - s);
    h += 0.07 * (bruitDetailleExpo(x * 3 + 5, z * 3 + 1, 2, 2) - 0.5);
    // Les pitons : des bords presque droits et cabossés, le dessus arrondi
    for (const [px, pz, ph, pr] of PITONS) {
      const d = Math.hypot(x - px, z - pz) / (pr * (0.8 + 0.4 * bruitExpo(x * 25 + px * 9, z * 25, 6)));
      if (d < 1) h += ph * (1 - d ** 4) ** 0.5 * (0.9 + 0.1 * bruitExpo(x * 14, z * 14, 3));
    }
    // Au bord de l'eau, une falaise de roche sombre : le sol monte d'un coup
    return Math.max(rocherSeul, h * lisse(1.0, 0.9, s) - 0.02 * lisse(0.96, 1.0, s));
  }

  const ile = new THREE.Group();
  ile.position.set(xIle, yMer, 0);
  groupe.add(ile);

  // Le sol : une grille dont on soulève chaque point, dessinée en facettes de couleur
  const X1 = -0.62, X2 = 0.82, Z1 = -2.05, Z2 = 2.5, COLS = 84, LIGNES = 250;
  const dxG = (X2 - X1) / COLS, dzG = (Z2 - Z1) / LIGNES;
  const geoGrille = new THREE.PlaneGeometry(X2 - X1, Z2 - Z1, COLS, LIGNES).rotateX(-Math.PI / 2)
    .translate((X1 + X2) / 2, 0, (Z1 + Z2) / 2);
  const posG = geoGrille.attributes.position;
  for (let i = 0; i < posG.count; i++) posG.setY(i, hauteurBrute(posG.getX(i), posG.getZ(i)));
  // La hauteur exacte du sol dessiné (sur ses facettes), pour y poser les albatros, les souris...
  function hauteurIle(x, z) {
    const fx = (x - X1) / dxG, fz = (z - Z1) / dzG;
    const i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= COLS || j >= LIGNES) return hauteurBrute(x, z);
    const u = fx - i, v = fz - j, h = (a, b) => posG.getY((j + b) * (COLS + 1) + i + a);
    return u + v <= 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * u + (h(0, 1) - h(0, 0)) * v
                      : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - u) + (h(1, 0) - h(1, 1)) * (1 - v);
  }
  // Le sol est lisse : la lumière glisse dessus (les normales sont calculées avant de séparer les facettes)
  geoGrille.computeVertexNormals();
  const geoIle = geoGrille.toNonIndexed();
  const pf = geoIle.attributes.position, nf = geoIle.attributes.normal, nFacettes = pf.count / 3;
  const palette = (liste) => liste.map((hex) => new THREE.Color(hex));
  const VERTS = palette(['#5c8c35', '#679a3a', '#4f7f2e', '#76a443', '#83ad4a', '#5b8a33', '#6d9940']);
  const HERBE_SECHE = palette(['#97a04c', '#a5a95a', '#8c9846']);
  const ROCHE = palette(['#3f3c39', '#48443f', '#35322f', '#4d4842']);
  const rocheMouillee = new THREE.Color('#292726'), fondMer = new THREE.Color('#3a4a4c');
  const facNy = new Float32Array(nFacettes), facH = new Float32Array(nFacettes), facVert = new Uint8Array(nFacettes);
  const couleursIle = new Float32Array(pf.count * 3);
  const col = new THREE.Color(), tmp = new THREE.Color();
  for (let f = 0; f < nFacettes; f++) {
    const k = f * 3;
    const x = (pf.getX(k) + pf.getX(k + 1) + pf.getX(k + 2)) / 3, z = (pf.getZ(k) + pf.getZ(k + 1) + pf.getZ(k + 2)) / 3;
    const h = (pf.getY(k) + pf.getY(k + 1) + pf.getY(k + 2)) / 3, ny = nf.getY(k);
    const n1 = hasardExpo(f, 3, 7), n2 = hasardExpo(f, 5, 11);
    const tache = bruitDetailleExpo(x * 2.6 + 40, z * 2.6 - 13, 0, 3);
    // La roche sombre là où c'est raide ; l'herbe partout ailleurs (même sur le haut des pitons)
    const vert = h > 0.025 && (ny > 0.62 || (ny > 0.45 && tache > 0.42 && n1 > 0.35));
    // Les couleurs changent doucement, par grandes taches (et juste un tout petit peu d'une facette à l'autre)
    const nuance = bruitDetailleExpo(x * 4 + 11, z * 4 - 3, 1, 2);
    if (vert) {
      col.copy(VERTS[1]).lerp(VERTS[2], lisse(0.35, 0.7, nuance)).lerp(VERTS[4], lisse(0.6, 0.3, nuance) * 0.6);
      col.lerp(HERBE_SECHE[0], lisse(0.58, 0.75, tache));
      col.multiplyScalar(0.97 + 0.06 * n1);
    } else {
      col.copy(ROCHE[0]).lerp(ROCHE[3], nuance).multiplyScalar((0.96 + 0.08 * n2) * (0.8 + 0.2 * Math.min(1, ny + 0.4)));
      col.lerp(rocheMouillee, lisse(0.04, 0.0, h));
    }
    col.lerp(fondMer, lisse(-0.005, -0.04, h));
    for (let s = 0; s < 3; s++) couleursIle.set([col.r, col.g, col.b], (k + s) * 3);
    facNy[f] = ny; facH[f] = h; facVert[f] = vert ? 1 : 0;
  }
  geoIle.setAttribute('color', new THREE.BufferAttribute(couleursIle, 3));
  ile.add(new THREE.Mesh(geoIle, suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false }))));

  // Des endroits au hasard sur les facettes qui respectent une condition ({ ny, h, vert, x, z })
  function endroits(nombre, condition, ecart = 0) {
    const liste = [];
    for (let essai = 0; essai < nombre * 80 && liste.length < nombre; essai++) {
      const f = Math.floor(alea() * nFacettes);
      let a = alea(), b = alea();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      const k = f * 3;
      const x = pf.getX(k) + (pf.getX(k + 1) - pf.getX(k)) * a + (pf.getX(k + 2) - pf.getX(k)) * b;
      const z = pf.getZ(k) + (pf.getZ(k + 1) - pf.getZ(k)) * a + (pf.getZ(k + 2) - pf.getZ(k)) * b;
      if (!condition({ ny: facNy[f], h: facH[f], vert: facVert[f] === 1, x, z })) continue;
      if (ecart && liste.some((p) => Math.hypot(p.x - x, p.z - z) < ecart)) continue;
      liste.push({ x, z, h: hauteurIle(x, z), ny: facNy[f] });
    }
    return liste;
  }
  const objet = new THREE.Object3D();
  function matrice(x, y, z, ex, ey, ez, ry = alea() * Math.PI * 2, rx = 0, rz = 0) {
    objet.position.set(x, y, z);
    objet.rotation.set(rx, ry, rz);
    objet.scale.set(ex, ey, ez);
    objet.updateMatrix();
    return objet.matrix.clone();
  }
  const matCouleurs = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, fog: false }));
  const loinDesPitons = (p, marge) => PITONS.every(([px, pz, , pr]) => Math.hypot(p.x - px, p.z - pz) > pr + marge);

  // L'herbe haute (des touffes) : presque partout sur le vert
  const piecesTouffe = [];
  for (let k = 0; k < 6; k++) {
    const brin = degradeExpo(THREE, new THREE.ConeGeometry(0.0045, 0.04, 3).translate(0, 0.02, 0), '#3f6d22', '#a9c45c');
    piecesTouffe.push(brin.rotateZ(entre(0.12, 0.4)).rotateY((k / 6) * Math.PI * 2 + entre(-0.3, 0.3)));
  }
  const placesTouffes = endroits(650, (p) => p.vert);
  const touffes = new THREE.InstancedMesh(assemblerExpo(mergeGeometries, piecesTouffe), matCouleurs, placesTouffes.length);
  placesTouffes.forEach((p, i) => { const k = entre(0.55, 1.0); touffes.setMatrixAt(i, matrice(p.x, p.h - 0.003, p.z, k, k * entre(0.7, 1.1), k)); });
  ile.add(touffes);

  // Des buissons et des fougères, d'un vert plus sombre
  const placesBuissons = endroits(220, (p) => p.vert && p.ny > 0.55);
  const buissons = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
    suivreJour(new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, fog: false })), placesBuissons.length);
  const vertsBuissons = ['#3f6b27', '#4b7a2c', '#557f30', '#36602a', '#5f8a35'];
  placesBuissons.forEach((p, i) => {
    const r = entre(0.016, 0.04);
    buissons.setMatrixAt(i, matrice(p.x, p.h + r * 0.1, p.z, r * entre(1, 1.4), r * entre(0.55, 0.8), r));
    buissons.setColorAt(i, tmp.set(auHasard(vertsBuissons)).multiplyScalar(entre(0.85, 1.1)));
  });
  ile.add(buissons);

  // Quelques petits arbres seulement (au tronc tordu, au feuillage sombre et serré), plutôt en bas
  const piecesArbre = [
    teindreExpo(THREE, new THREE.CylinderGeometry(0.06, 0.1, 0.55, 6).rotateZ(0.18).translate(0.04, 0.27, 0), '#5a4330'),
    teindreExpo(THREE, new THREE.DodecahedronGeometry(0.34, 0).scale(1.2, 0.7, 1.1).translate(0.12, 0.62, 0), '#2f5a26'),
    teindreExpo(THREE, new THREE.DodecahedronGeometry(0.26, 0).scale(1.1, 0.75, 1).translate(-0.12, 0.52, 0.1), '#3a6a2c'),
    teindreExpo(THREE, new THREE.DodecahedronGeometry(0.22, 0).scale(1, 0.8, 1.1).translate(0.05, 0.78, -0.08), '#44743a'),
  ];
  const placesArbres = endroits(24, (p) => p.vert && p.ny > 0.75 && p.h > 0.05 && p.h < 0.3 && loinDesPitons(p, 0.08), 0.12);
  const arbres = new THREE.InstancedMesh(assemblerExpo(mergeGeometries, piecesArbre), matCouleurs, placesArbres.length);
  placesArbres.forEach((p, i) => { const k = entre(0.09, 0.15); arbres.setMatrixAt(i, matrice(p.x, p.h - 0.005, p.z, k, k * entre(0.85, 1.15), k)); });
  ile.add(arbres);

  // Des blocs de roche sombre au pied des falaises, au bord de l'eau
  const rochers = [];
  const formes = [0, 1, 2, 3].map((g) => geometrieRocherExpo(THREE, 70 + g, { detail: 1, plat: 0.75, bosses: 0.3 }));
  const matRoche = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, color: 0x8a8580, fog: false }));
  const parForme = formes.map(() => []);
  for (let k = 0; k < 70; k++) {
    const ang = entre(0, Math.PI * 2), rx = Math.cos(ang) > 0 ? RAV : RAR, b = bordIle(ang) * entre(0.97, 1.05);
    const x = Math.cos(ang) * rx * b, z = Math.sin(ang) * RZ * b, r = entre(0.025, 0.065);
    rochers.push({ x, z, r });
    parForme[k % formes.length].push(matrice(x, r * 0.15, z, r * entre(0.9, 1.4), r * entre(0.6, 1), r));
  }
  formes.forEach((geo, g) => {
    const m = new THREE.InstancedMesh(geo, matRoche, parForme[g].length);
    parForme[g].forEach((mat, i) => m.setMatrixAt(i, mat));
    ile.add(m);
  });

  // =====================================================================
  //  LES ALBATROS
  // =====================================================================
  // Un albatros qui couve, posé sur son nid (une petite butte de terre et d'herbe), long de 1, le bec
  // vers les x positifs : le corps et la tête blancs, les ailes repliées sombres sur le dos, la queue
  // sombre, le long bec rose au bout jaune clair, les yeux noirs.
  function geometrieAlbatros() {
    const boule = (r, sx, sy, sz, x, y, z, hex, d = 10) =>
      teindreExpo(THREE, new THREE.SphereGeometry(r, d, Math.round(d * 0.7)).scale(sx, sy, sz).translate(x, y, z), hex);
    return assemblerExpo(mergeGeometries, [
      teindreExpo(THREE, new THREE.CylinderGeometry(0.4, 0.55, 0.16, 10).translate(0, 0.08, 0), '#5b5232'),   // le nid
      boule(0.5, 1, 0.52, 0.56, 0, 0.36, 0, '#f4f2ec', 12),                // le corps
      boule(0.5, 0.86, 0.3, 0.64, -0.1, 0.5, 0, '#3a312b', 12),           // les ailes repliées
      boule(0.5, 0.36, 0.16, 0.36, -0.52, 0.42, 0, '#2f2722'),             // la queue
      boule(0.19, 1.1, 1, 1, 0.42, 0.64, 0, '#f8f7f3'),                    // la tête
      teindreExpo(THREE, new THREE.ConeGeometry(0.065, 0.36, 8).rotateZ(-Math.PI / 2).translate(0.72, 0.6, 0), '#eba2a0'),
      boule(0.035, 1, 1, 1, 0.89, 0.58, 0, '#ddc98e', 6),                 // le bout du bec
      boule(0.028, 1, 1, 1, 0.52, 0.69, 0.15, '#141414', 6),              // les yeux
      boule(0.028, 1, 1, 1, 0.52, 0.69, -0.15, '#141414', 6),
    ]);
  }
  // Les albatros posés : sur l'herbe, pas trop serrés, pas sur les pitons. Le rang dit quand ils
  // disparaissent (les plus grands rangs d'abord).
  const NB_ALBATROS = Math.max(...epoques.map((ep) => ep.albatros || 0));
  const placesAlbatros = endroits(NB_ALBATROS, (p) => p.vert && p.ny > 0.7 && p.h > 0.06 && loinDesPitons(p, 0.04), 0.075);
  const TAILLE_ALBATROS = 0.068;
  const albatros = new THREE.InstancedMesh(geometrieAlbatros(), matCouleurs, placesAlbatros.length);
  const posesAlbatros = placesAlbatros.map((p) => {
    const k = TAILLE_ALBATROS * entre(0.9, 1.1);
    return { x: p.x, y: p.h - 0.004, z: p.z, k, ry: entre(0, Math.PI * 2), montre: -1 };
  });
  // Les rangs au hasard (le mélange est toujours le même)
  const rangs = posesAlbatros.map((_, i) => i);
  for (let i = rangs.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [rangs[i], rangs[j]] = [rangs[j], rangs[i]]; }
  posesAlbatros.forEach((a, i) => { a.rang = rangs[i]; });
  // Montre un albatros plus ou moins (1 : bien là ; 0 : parti). Il grandit ou rapetisse sur son nid.
  function reglerAlbatros(i, f) {
    const a = posesAlbatros[i];
    if (a.montre === f) return;
    a.montre = f;
    const k = a.k * f;
    albatros.setMatrixAt(i, matrice(a.x, a.y, a.z, k, k, k, a.ry));
    albatros.instanceMatrix.needsUpdate = true;
  }
  ile.add(albatros);

  // Des albatros qui planent au-dessus de l'île, ailes longues et fines, en battant à peine des ailes
  const matPlume = suivreJour(new THREE.MeshBasicMaterial({ color: 0xf2f1ec, side: THREE.DoubleSide, fog: false }));
  const matPlumeSombre = suivreJour(new THREE.MeshBasicMaterial({ color: 0x3a322c, side: THREE.DoubleSide, fog: false }));
  const geoAile = new THREE.BufferGeometry();          // une aile : de l'épaule (0) au bout (z = 1)
  geoAile.setAttribute('position', new THREE.Float32BufferAttribute([0.2, 0, 0, -0.18, 0, 0, -0.04, 0, 1, 0.2, 0, 0, -0.04, 0, 1, 0.06, 0, 0.98], 3));
  geoAile.computeVertexNormals();
  const geoBordAile = new THREE.BufferGeometry();      // le bord de l'aile et le bout, sombres
  geoBordAile.setAttribute('position', new THREE.Float32BufferAttribute([-0.18, 0.002, 0, -0.1, 0.002, 0, -0.04, 0.002, 1, -0.1, 0.002, 0, 0.0, 0.002, 1, -0.04, 0.002, 1, 0.02, 0.002, 0.72, 0.06, 0.002, 0.98, -0.04, 0.002, 1], 3));
  geoBordAile.computeVertexNormals();
  const NB_VOLANTS = Math.max(...epoques.map((ep) => ep.volants || 0));
  const volants = [];
  for (let k = 0; k < NB_VOLANTS; k++) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6).scale(1, 0.28, 0.3), matPlume));
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), matPlume);
    tete.position.set(0.5, 0.04, 0);
    const bec = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 6).rotateZ(-Math.PI / 2),
      suivreJour(new THREE.MeshBasicMaterial({ color: 0xeba2a0, fog: false })));
    bec.position.set(0.7, 0.02, 0);
    m.add(tete, bec);
    const ailes = [-1, 1].map((c) => {
      const aile = new THREE.Group();
      aile.add(new THREE.Mesh(geoAile, matPlume), new THREE.Mesh(geoBordAile, matPlumeSombre));
      aile.scale.set(1, 1, c * 1.7);
      m.add(aile);
      return aile;
    });
    m.scale.setScalar(entre(0.075, 0.09));
    ile.add(m);
    volants.push({ m, ailes, rang: k, angle: entre(0, Math.PI * 2), vitesse: entre(0.18, 0.3) * (alea() < 0.5 ? -1 : 1),
                   rx: entre(0.3, 0.55), rz: entre(0.9, 1.5), haut: entre(1.0, 1.7), phase: entre(0, 6) });
  }
  function animerVolants(dt, temps) {
    for (const o of volants) {
      if (!o.m.visible) continue;
      o.angle += o.vitesse * dt;
      o.m.position.set(0.1 + o.rx * Math.cos(o.angle), o.haut + 0.05 * Math.sin(temps * 0.5 + o.phase), o.rz * Math.sin(o.angle));
      const vx = -o.rx * Math.sin(o.angle) * Math.sign(o.vitesse), vz = o.rz * Math.cos(o.angle) * Math.sign(o.vitesse);
      o.m.rotation.set(-0.3 * Math.sign(o.vitesse), Math.atan2(-vz, vx), 0);
      const battement = 0.12 * Math.sin(temps * 2.2 + o.phase) + 0.08;   // il plane, les ailes un peu relevées
      o.ailes[0].rotation.x = battement;
      o.ailes[1].rotation.x = -battement;
    }
  }

  // =====================================================================
  //  LES SOURIS
  // =====================================================================
  // Une petite souris (longue de 1, le museau vers les x positifs) : noire (pour bien la voir sur
  // l'herbe), deux oreilles, le bout du nez rose, et une longue queue fine. Elles ne font rien : elles
  // sont là.
  function geometrieSouris() {
    const boule = (r, sx, sy, sz, x, y, z, hex) =>
      teindreExpo(THREE, new THREE.SphereGeometry(r, 8, 6).scale(sx, sy, sz).translate(x, y, z), hex);
    return assemblerExpo(mergeGeometries, [
      boule(0.5, 1, 0.55, 0.62, 0, 0.27, 0, '#141416'),
      boule(0.24, 1.25, 1, 1, 0.5, 0.3, 0, '#19191b'),
      boule(0.06, 1, 1, 1, 0.8, 0.28, 0, '#c98a8a'),
      boule(0.11, 0.5, 1, 1, 0.45, 0.52, 0.14, '#3a3034'),
      boule(0.11, 0.5, 1, 1, 0.45, 0.52, -0.14, '#3a3034'),
      teindreExpo(THREE, new THREE.CylinderGeometry(0.03, 0.012, 1.0, 5).rotateZ(Math.PI / 2 - 0.25).translate(-0.95, 0.2, 0), '#2a2426'),
    ]);
  }
  const NB_SOURIS = 100;
  const placesSouris = endroits(NB_SOURIS, (p) => p.vert && p.ny > 0.6 && loinDesPitons(p, 0.02), 0.03);
  const souris = new THREE.InstancedMesh(geometrieSouris(), matCouleurs, placesSouris.length);
  const posesSouris = placesSouris.map((p) => ({ x: p.x, y: p.h - 0.002, z: p.z, k: entre(0.034, 0.042), ry: entre(0, Math.PI * 2),
                                                moment: entre(0, 1), montre: -1 }));
  function reglerSouris(i, f) {
    const s = posesSouris[i];
    if (s.montre === f) return;
    s.montre = f;
    souris.setMatrixAt(i, matrice(s.x, s.y, s.z, s.k * f, s.k * f, s.k * f, s.ry));
    souris.instanceMatrix.needsUpdate = true;
  }
  ile.add(souris);

  // =====================================================================
  //  LES BATEAUX DE PÊCHE À LA PALANGRE
  // =====================================================================
  // D'après la photo de Didi : la coque rouge en bas, une bande verte, le haut blanc avec ses hublots ;
  // la cabine blanche au milieu, deux cheminées bleues à rayure rouge, des mâts avec leurs antennes,
  // une grue à l'avant, des caisses vertes et jaunes et des bouées orange sur le pont. Long de 1, l'avant
  // vers les x positifs, la ligne de flottaison en y = 0.
  function geometrieBateau() {
    const pieces = [];
    // La coque : trois bandes (rouge, verte, blanche) qui se resserrent à l'avant et remontent un peu
    const bande = (y1, y2, hex) => {
      const g = new THREE.BoxGeometry(1, y2 - y1, 0.2, 12, 1, 1).translate(0, (y1 + y2) / 2, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i);
        p.setZ(i, p.getZ(i) * (1 - 0.92 * lisse(0.18, 0.5, x)) * (1 - 0.15 * lisse(0.0, -0.06, y)));
        p.setY(i, y + 0.05 * lisse(0.05, 0.5, x));
      }
      return teindreExpo(THREE, g, hex);
    };
    pieces.push(bande(-0.06, 0.0, '#8e3a24'), bande(0.0, 0.045, '#1d6b46'), bande(0.045, 0.125, '#efefea'));
    const boite = (lx, ly, lz, x, y, z, hex) => teindreExpo(THREE, new THREE.BoxGeometry(lx, ly, lz).translate(x, y, z), hex);
    const tube = (r, h, x, y, z, hex, rz = 0) =>
      teindreExpo(THREE, new THREE.CylinderGeometry(r, r, h, 8).rotateZ(rz).translate(x, y, z), hex);
    pieces.push(boite(0.9, 0.012, 0.17, -0.02, 0.128, 0, '#2f5a45'));                 // le pont
    for (const x of [-0.3, -0.18, -0.06, 0.06, 0.18]) pieces.push(tube(0.008, 0.01, x, 0.09, 0.101, '#2a2a2a', Math.PI / 2));   // hublots
    pieces.push(boite(0.22, 0.1, 0.15, -0.08, 0.185, 0, '#f4f4f0'));                 // la cabine
    pieces.push(boite(0.14, 0.03, 0.152, -0.04, 0.215, 0, '#203038'));               // ses fenêtres
    pieces.push(boite(0.17, 0.012, 0.16, -0.08, 0.241, 0, '#e6e6e1'));               // son toit
    for (const z of [-0.05, 0.05]) {                                                  // les cheminées
      pieces.push(tube(0.018, 0.12, -0.2, 0.2, z, '#2c5ea8'), tube(0.0185, 0.015, -0.2, 0.22, z, '#c9302c'));
    }
    pieces.push(tube(0.005, 0.32, -0.06, 0.39, 0, '#f2f2f2'), boite(0.005, 0.006, 0.1, -0.06, 0.5, 0, '#f2f2f2'));   // le grand mât
    pieces.push(tube(0.004, 0.2, 0.27, 0.27, 0, '#f2f2f2'));                         // le mât avant
    pieces.push(tube(0.004, 0.3, 0.17, 0.25, 0, '#e8e8e8', -1.0));                   // la grue
    pieces.push(boite(0.16, 0.05, 0.12, 0.17, 0.158, 0, '#4f9a3c'), boite(0.07, 0.03, 0.1, 0.12, 0.198, 0, '#d8c83a'));   // les caisses
    for (const z of [-0.04, 0.04]) {
      pieces.push(teindreExpo(THREE, new THREE.SphereGeometry(0.022, 8, 6).translate(0.33, 0.165, z), '#f07a24'));          // les bouées
    }
    pieces.push(boite(0.16, 0.04, 0.13, -0.34, 0.152, 0, '#1d1d1f'));                // des sacs noirs à l'arrière
    return assemblerExpo(mergeGeometries, pieces);
  }
  const geoBateau = geometrieBateau();
  // Un seul grand palangrier. Son chemin longe le mur arrondi du ciel, derrière l'île : u = 1 à droite de
  // l'île (là où il arrive), u = 0 à gauche. Pendant le passage à 2004, il traverse lentement de droite à
  // gauche, puis il reste à gauche de l'île (U_REPOS) : la pêche est toujours là.
  // Derrière lui, la palangre : une longue ligne de petits flotteurs orange.
  const chemin = (u) => {
    const th = Math.PI * (0.17 + 0.66 * u);
    return { x: -e - 0.95 * P * Math.sin(th), z: 0.95 * (W / 2) * Math.cos(th) };
  };
  const U_REPOS = 0.1, TAILLE_BATEAU = 0.6, NB_FLOTTEURS = 22;
  const matBateau = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, transparent: true, fog: false }));
  const bateau = new THREE.Mesh(geoBateau, matBateau);
  groupe.add(bateau);
  const flotteurs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 6, 4),
    suivreJour(new THREE.MeshStandardMaterial({ color: 0xf07a24, roughness: 0.5, transparent: true, fog: false })), NB_FLOTTEURS);
  groupe.add(flotteurs);
  const ligne = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NB_FLOTTEURS * 3), 3)),
    new THREE.LineBasicMaterial({ color: 0x20262a, transparent: true, fog: false }));
  groupe.add(ligne);
  // Place le bateau à l'endroit u de son chemin, tourné vers la gauche. apparition : de 0 (il arrive, loin
  // et effacé) à 1 (bien là). u = null : il n'est pas là.
  function placerBateau(u, apparition = 1) {
    const la = u !== null;
    bateau.visible = flotteurs.visible = ligne.visible = la;
    if (!la) return;
    const p = chemin(u), q = chemin(u - 0.01);
    bateau.scale.setScalar(TAILLE_BATEAU * (0.6 + 0.4 * apparition));
    bateau.position.set(p.x, yMer - 0.006, p.z);
    bateau.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x);
    matBateau.opacity = flotteurs.material.opacity = ligne.material.opacity = apparition;
    const pos = ligne.geometry.attributes.position;
    for (let n = 0; n < NB_FLOTTEURS; n++) {
      const w = chemin(Math.min(1, u + 0.025 + n * 0.016)), y = yMer + 0.002;
      pos.setXYZ(n, w.x, y, w.z);
      flotteurs.setMatrixAt(n, matrice(w.x, y, w.z, 1, 1, 1, 0));
    }
    pos.needsUpdate = true;
    flotteurs.instanceMatrix.needsUpdate = true;
  }

  // =====================================================================
  //  LES DÉCHETS
  // =====================================================================
  // Avec le temps, de petits déchets arrivent : quelques-uns sur l'île, et surtout dans l'eau autour.
  // Des bouteilles, des sachets, des canettes, des morceaux de filet de pêche, du polystyrène et des
  // bidons. Chaque sorte : une forme (longue d'environ 1), sa taille, combien sur l'île et dans l'eau.
  const SORTES_DECHETS = [
    { forme: () => assemblerExpo(mergeGeometries, [
        teindreExpo(THREE, new THREE.CylinderGeometry(0.17, 0.17, 0.78, 10).rotateZ(Math.PI / 2), '#a9d4e4'),
        teindreExpo(THREE, new THREE.CylinderGeometry(0.175, 0.175, 0.22, 10).rotateZ(Math.PI / 2).translate(-0.05, 0, 0), '#d8402f'),
        teindreExpo(THREE, new THREE.CylinderGeometry(0.08, 0.13, 0.14, 8).rotateZ(Math.PI / 2).translate(0.46, 0, 0), '#a9d4e4'),
        teindreExpo(THREE, new THREE.CylinderGeometry(0.085, 0.085, 0.07, 8).rotateZ(Math.PI / 2).translate(0.56, 0, 0), '#2a5fb0')]),
      taille: [0.042, 0.058], ile: 4, eau: 20 },                                                       // une bouteille
    { forme: () => {
        const g = new THREE.IcosahedronGeometry(0.5, 1);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const k = 0.75 + 0.5 * hasardExpo(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50), Math.round(p.getZ(i) * 50));
          p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.32, p.getZ(i) * k * 0.85);
        }
        g.computeVertexNormals();
        return teindreExpo(THREE, g, '#ffffff');
      },
      taille: [0.05, 0.068], ile: 3, eau: 15, couleurs: ['#eeeeea', '#d9e9f3', '#5d8fcf'] },        // un sachet
    { forme: () => assemblerExpo(mergeGeometries, [
        teindreExpo(THREE, new THREE.CylinderGeometry(0.22, 0.22, 0.6, 10).rotateZ(Math.PI / 2), '#c8302c'),
        teindreExpo(THREE, new THREE.CylinderGeometry(0.2, 0.2, 0.62, 10).rotateZ(Math.PI / 2).scale(1.0, 0.5, 0.5).translate(0, 0, 0), '#c0c4c8')]),
      taille: [0.026, 0.034], ile: 3, eau: 9 },                                                       // une canette
    { forme: () => teindreExpo(THREE, new THREE.TorusKnotGeometry(0.28, 0.05, 40, 5, 2, 3).scale(1, 0.4, 1), '#ffffff'),
      taille: [0.055, 0.075], ile: 2, eau: 12, couleurs: ['#3f8f4a', '#e07a2a', '#2f6fa8'] },          // un morceau de filet
    { forme: () => teindreExpo(THREE, new THREE.BoxGeometry(1, 0.35, 0.6), '#efefe9'),
      taille: [0.035, 0.052], ile: 1, eau: 10 },                                                        // du polystyrène
    { forme: () => assemblerExpo(mergeGeometries, [
        teindreExpo(THREE, new THREE.BoxGeometry(0.7, 0.9, 0.42), '#e8c23a'),
        teindreExpo(THREE, new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8).translate(0.2, 0.52, 0), '#2a2a2a')]),
      taille: [0.03, 0.04], ile: 1, eau: 6 },                                                        // un bidon
  ];
  // Un endroit dans l'eau : dans la petite salle (pas trop près du ciel peint), autour de l'île (le plus
  // souvent devant elle et sur ses côtés, près du rivage, là où on les voit)
  function placeDansLEau() {
    for (let essai = 0; essai < 200; essai++) {
      const devant = alea() < 0.7;
      const xg = devant ? entre(-e - 0.12, xIle + 0.2) : entre(-e - 0.15, -e - P * 0.9);
      const z = entre(-W / 2 * 0.9, W / 2 * 0.9);
      const dedans = ((xg + e) / (P * 0.9)) ** 2 + (z / (W / 2 * 0.9)) ** 2 < 1;
      const h = hauteurIle(xg - xIle, z);
      if (!dedans || h > -0.012) continue;
      if (h < -0.11 && alea() < 0.55) continue;                         // plutôt près du rivage
      return { x: xg - xIle, z };
    }
    return null;
  }
  const dechets = [];          // { maillage, i, x, y, z, k, rx, ry, rz, flotte, phase, moment }
  for (const sorte of SORTES_DECHETS) {
    const surIle = endroits(sorte.ile, (p) => p.vert && p.ny > 0.6 && loinDesPitons(p, 0.03));
    const places = surIle.map((p) => ({ x: p.x, y: p.h + 0.002, z: p.z, flotte: false }));
    for (let n = 0; n < sorte.eau; n++) {
      const p = placeDansLEau();
      if (p) places.push({ x: p.x, y: 0.003, z: p.z, flotte: true });
    }
    const maillage = new THREE.InstancedMesh(sorte.forme(), matCouleurs, places.length);
    places.forEach((p, i) => {
      if (sorte.couleurs) maillage.setColorAt(i, tmp.set(auHasard(sorte.couleurs)));   // (la forme est blanche)
      dechets.push({ maillage, i, ...p, k: entre(...sorte.taille), rx: entre(-0.3, 0.3), ry: entre(0, Math.PI * 2),
                     rz: entre(-0.3, 0.3), phase: entre(0, 6), montre: -1 });
    });
    ile.add(maillage);
  }
  // L'ordre dans lequel ils arrivent (le premier : rang 0), au hasard
  const ordreDechets = dechets.map((_, i) => i);
  for (let i = ordreDechets.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [ordreDechets[i], ordreDechets[j]] = [ordreDechets[j], ordreDechets[i]]; }
  ordreDechets.forEach((d, rang) => { dechets[d].rang = rang; });
  // Montre un déchet plus ou moins (1 : bien là ; 0 : pas là). bouge : sa petite hauteur sur les vagues.
  function reglerDechet(d, f, bouge = 0) {
    if (d.montre === f && !bouge) return;
    d.montre = f;
    d.maillage.setMatrixAt(d.i, matrice(d.x, d.y + bouge, d.z, d.k * f, d.k * f, d.k * f, d.ry, d.rx + bouge * 6, d.rz));
    d.maillage.instanceMatrix.needsUpdate = true;
  }
  const nbDechets = (i) => Math.round((epoques[i].dechets || 0) * dechets.length);

  // =====================================================================
  //  LA MER
  // =====================================================================
  // D'un bleu profond (l'Atlantique Sud), un peu plus clair au pied des falaises, avec de l'écume
  // le long du rivage et autour des blocs de roche
  const matMer = fond.ajouterMer((xg, z) => {
    const x = xg - xIle;
    const d = -hauteurIle(x, z) / 1.7;
    let ecume = lisse(0.012, 0.0015, d);
    for (const p of rochers) ecume = Math.max(ecume, lisse(p.r * 1.8, p.r * 1.0, Math.hypot(x - p.x, z - p.z)));
    return { profondeur: d, ecume };
  }, { clair: '#2b8fa3', moyen: '#1f6f98' });

  // =====================================================================
  //  LE TEMPS QUI PASSE
  // =====================================================================
  const { couleurDuJour, eclairer, BLANC } = fond;
  const lumiere = new THREE.Color();
  let vitesseTemps = 1, horloge = 0;
  const nbAlbatros = (i) => epoques[i].albatros ?? NB_ALBATROS;
  const nbVolants = (i) => epoques[i].volants ?? NB_VOLANTS;

  // Le point de vue de la cinématique : juste derrière la vitre, un peu au-dessus de la mer ; il regarde
  // l'île de face, en plongeant un peu (on voit aussi la mer derrière, où passent les bateaux)
  const plongee = 0.42;
  const posVue = new THREE.Vector3(-e + 0.08, yMer + 1.3, 0);
  const pointDeVue = {
    position: posVue,
    cible: posVue.clone().add(new THREE.Vector3(-Math.cos(plongee), -Math.sin(plongee), 0)),
  };

  function montrerEpoque(i) {
    const n = nbAlbatros(i), nv = nbVolants(i);
    posesAlbatros.forEach((a, k) => reglerAlbatros(k, a.rang < n ? 1 : 0));
    for (const o of volants) o.m.visible = o.rang < nv;
    posesSouris.forEach((s, k) => reglerSouris(k, epoques[i].souris ? 1 : 0));
    placerBateau(epoques[i].bateau ? U_REPOS : null);
    const nd = nbDechets(i);
    for (const d of dechets) reglerDechet(d, d.rang < nd ? 1 : 0);
    eclairer(BLANC);
    vitesseTemps = 1;
    dessinerAnnee(epoques[i].etiquette || epoques[i].annee, epoques[i].sousTitre);
  }
  montrerEpoque(0);

  return {
    groupe,
    pointDeVue,
    montrerEpoque,
    // ancreNote : un point sur le côté droit de l'île (vu de la vitre), à côté duquel index.html écrit
    // le petit texte sur les souris
    ancreNote: new THREE.Vector3(xIle + 0.25, yMer + 0.22, -1.35),
    // Le temps passe de l'époque "de" à l'époque "a" ; t va de 0 (début) à 1 (fin). Les jours et les
    // nuits défilent ; les albatros en trop s'en vont un par un (ou de nouveaux arrivent) ; le bateau
    // passe ; les déchets et les souris arrivent. Renvoie l'année à afficher, son sous-titre, et le
    // petit texte (note) à écrire à côté de l'île.
    passerLeTemps(de, a, t) {
      const E1 = epoques[de], E2 = epoques[a];
      // Les albatros
      const nDe = nbAlbatros(de), nA = nbAlbatros(a), bas = Math.min(nDe, nA), hautN = Math.max(nDe, nA);
      posesAlbatros.forEach((al, k) => {
        if (al.rang < bas) return reglerAlbatros(k, 1);
        if (al.rang >= hautN) return reglerAlbatros(k, 0);
        const ordre = nDe > nA ? hautN - 1 - al.rang : al.rang - bas;      // dans quel ordre ils changent
        const moment = 0.1 + 0.72 * (ordre + 0.5) / (hautN - bas);
        const f = lisse(moment - 0.035, moment + 0.04, t);
        reglerAlbatros(k, Math.round(20 * (nDe > nA ? 1 - f : f)) / 20);
      });
      const vDe = nbVolants(de), vA = nbVolants(a);
      for (const o of volants) o.m.visible = o.rang < (t < 0.5 ? vDe : vA);
      // Le bateau traverse lentement, de droite à gauche, puis reste à gauche de l'île
      if (E1.bateau) placerBateau(U_REPOS);
      else if (E2.bateau) {
        const avance = Math.min(1, Math.max(0, (t - 0.04) / 0.88));
        placerBateau(1 - avance * (1 - U_REPOS), lisse(0.04, 0.14, t));
      } else placerBateau(null);
      // Les déchets arrivent peu à peu, chacun à son moment
      const dDe = nbDechets(de), dA = nbDechets(a);
      for (const d of dechets) {
        if (d.rang < dDe) { reglerDechet(d, 1); continue; }
        if (d.rang >= dA) { reglerDechet(d, 0); continue; }
        const moment = 0.2 + 0.7 * (d.rang - dDe + 0.5) / (dA - dDe);
        reglerDechet(d, Math.round(10 * lisse(moment - 0.03, moment + 0.03, t)) / 10);
      }
      // Les souris arrivent après le passage du bateau
      posesSouris.forEach((s, k) => {
        if (E1.souris) return reglerSouris(k, 1);
        if (!E2.souris) return reglerSouris(k, 0);
        reglerSouris(k, Math.round(10 * lisse(0.5 + 0.26 * s.moment, 0.53 + 0.26 * s.moment, t)) / 10);
      });
      // Les jours et les nuits
      const force = lisse(0, 0.1, t) * lisse(1, 0.86, t);
      // Peu de jours et de nuits (environ un toutes les 2 secondes) : sinon, ça clignote
      const nbJours = Math.min(5, Math.max(2, Math.round(2 + 0.05 * (E2.annee - E1.annee))));
      couleurDuJour((t * nbJours) % 1, lumiere);
      eclairer(lumiere.lerp(BLANC, 1 - force));
      vitesseTemps = 1 + 20 * force;
      const p = Math.min(1, Math.max(0, (t - 0.06) / 0.84));
      const annee = Math.floor(E1.annee + (E2.annee - E1.annee) * p + 1e-6);
      const sousTitre = annee === E2.annee ? E2.sousTitre : E1.sousTitre;
      const texte = annee === E2.annee ? E2.etiquette || annee : annee === E1.annee ? E1.etiquette || annee : annee;
      dessinerAnnee(texte, sousTitre);
      // Le petit texte à droite de l'île, quand les souris arrivent
      const note = E2.note && t >= (E2.momentNote ?? 0.5) ? E2.note : null;
      return { annee: texte, sousTitre, note };
    },
    animer(dt) {
      horloge += dt * vitesseTemps;
      matMer.uniforms.temps.value = horloge;
      textureNuages.offset.x = (textureNuages.offset.x + dt * (0.0015 + 0.05 * (vitesseTemps - 1) / 20)) % 1;
      animerVolants(dt * Math.min(vitesseTemps, 3), horloge);
      // Le bateau se balance un peu sur les vagues, et les déchets qui flottent aussi
      if (bateau.visible) bateau.rotation.x = 0.04 * Math.sin(horloge * 1.8);
      for (const d of dechets) {
        if (d.flotte && d.montre > 0) reglerDechet(d, d.montre, 0.0025 * Math.sin(horloge * 1.6 + d.phase));
      }
    },
  };
}

// =====================================================================
//  LE GYROPHARE (au plafond de la salle 1990 – 2000)
// =====================================================================
// creerGyrophare(THREE) : une lampe d'urgence comme sur la photo de Didi : un socle noir, et un dôme
//   rouge transparent où l'on voit l'ampoule et son miroir. Il est accroché au plafond (y = 0 : le
//   plafond), le dôme vers le bas. Il est éteint au début ; il s'allume pendant l'alerte de la salle.
//   Allumé, le dôme brille, le miroir tourne, et une lumière rouge tourne autour de lui (la salle garde sa
//   lumière normale) : deux faisceaux rouges qui ne portent pas loin, qu'on voit aussi un peu dans l'air,
//   et une lueur rouge sur le plafond tout autour, qui bat avec eux.
//   Renvoie { groupe, allumer(oui), regler(k), animer(dt), lumieres } : regler(k) allume (k > 0) avec
//   une force de 0 à 1 (pour allumer en douceur) ; lumieres : ses lampes (des « modèles » : voir la
//   réserve de lumières dans index.html).
function creerGyrophare(THREE) {
  const groupe = new THREE.Group();
  const noir = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.45, metalness: 0.2, fog: false });
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.17, 40), noir);
  socle.position.y = -0.085;
  const rebord = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.32, 0.03, 40), noir);
  rebord.position.y = -0.185;
  groupe.add(socle, rebord);
  // Le dôme : un cylindre qui se resserre un peu, fermé par un bout arrondi
  const rouge = new THREE.MeshStandardMaterial({ color: 0xc0140f, roughness: 0.18, metalness: 0, transparent: true,
                                                 opacity: 0.78, emissive: 0xff2010, emissiveIntensity: 0, fog: false });
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.36, 40, 1, true), rouge);
  dome.position.y = -0.38;
  const bout = new THREE.Mesh(new THREE.SphereGeometry(0.27, 40, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rouge);
  bout.scale.y = 0.45;
  bout.position.y = -0.56;
  groupe.add(dome, bout);
  // Dedans : l'ampoule et le miroir qui tourne autour d'elle
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffd9c2, emissive: 0xff5030, emissiveIntensity: 0.1, fog: false }));
  ampoule.position.y = -0.4;
  const miroir = new THREE.Group();
  const reflecteur = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 24, 1, true, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide, fog: false }));
  miroir.add(reflecteur);
  miroir.position.y = -0.4;
  groupe.add(ampoule, miroir);

  // Les lumières rouges : deux faisceaux opposés qui tournent avec le miroir, et une lueur tout autour
  const ROUGE = 0xff1e0e, FAISCEAU = 260, LUEUR = 60;
  const faisceaux = [];
  // Ce qu'on voit des faisceaux dans l'air : un cône rouge, léger, qui s'efface en s'éloignant
  const [toile, ctx] = (() => {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 128;
    return [c, c.getContext('2d')];
  })();
  const degrade = ctx.createLinearGradient(0, 0, 0, 128);
  degrade.addColorStop(0, '#ffffff');
  degrade.addColorStop(0.35, '#6a6a6a');
  degrade.addColorStop(1, '#000000');
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, 4, 128);
  const fondu = new THREE.CanvasTexture(toile);
  const matRayon = new THREE.MeshBasicMaterial({ color: ROUGE, alphaMap: fondu, transparent: true, opacity: 0.4,
                                                 blending: THREE.AdditiveBlending, depthWrite: false,
                                                 side: THREE.DoubleSide, fog: false });
  const rayons = [];
  for (const sens of [1, -1]) {
    const direction = new THREE.Vector3(sens * 4.2, -1.5, 0);
    const spot = new THREE.SpotLight(ROUGE, 0, 9, 0.42, 0.55, 1.5);
    spot.position.set(0, 0, 0);                  // au milieu du miroir, à la hauteur de l'ampoule
    spot.target.position.copy(direction);
    miroir.add(spot, spot.target);
    faisceaux.push(spot);
    const longueur = direction.length();
    const rayon = new THREE.Mesh(new THREE.ConeGeometry(longueur * Math.tan(0.36), longueur, 32, 1, true)
      .translate(0, -longueur / 2, 0), matRayon);
    rayon.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), direction.clone().normalize());
    rayon.visible = false;
    miroir.add(rayon);
    rayons.push(rayon);
  }
  const lueur = new THREE.PointLight(ROUGE, 0, 4.5, 1.5);
  lueur.position.y = -0.75;
  groupe.add(lueur);

  let allume = false, force = 0, temps = 0;
  function regler(k) {
    force = Math.max(0, Math.min(1, k));
    allume = force > 0;
    ampoule.material.emissiveIntensity = allume ? 3 * force : 0.1;
    for (const rayon of rayons) rayon.visible = allume;
    matRayon.opacity = 0.4 * force;
    for (const spot of faisceaux) spot.intensity = FAISCEAU * force;
    if (!allume) {
      lueur.intensity = 0;
      rouge.emissiveIntensity = 0;
    }
  }
  return {
    groupe,
    lumieres: [...faisceaux, lueur],
    allumer(oui = true) { regler(oui ? 1 : 0); },
    regler,
    animer(dt) {
      if (!allume) return;
      temps += dt;
      miroir.rotation.y = temps * 5;
      const battement = Math.max(0, Math.cos(temps * 10));   // deux faisceaux : deux éclats par tour
      rouge.emissiveIntensity = (0.5 + 0.5 * battement) * force;
      lueur.intensity = LUEUR * (0.35 + 0.65 * battement) * force;
    },
  };
}
