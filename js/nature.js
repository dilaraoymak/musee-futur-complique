// =====================================================================
//  LA NATURE AUTOUR DU MUSÉE : herbe, fleurs, cailloux, plantes, étang et animaux
// =====================================================================
// creerNature(THREE, outils, options) renvoie { groupe, animer(dt, positionJoueur) }.
//   options : { alea, distanceClairiere(x, z), libre(x, z), etang: { x, z, rayon }, nombres,
//               largeur (demi-largeur de la clairière), zDebut, zFin, zVisible }
//   zVisible (facultatif) : l'herbe, les fleurs, les cailloux et les plantes plus loin que ça (z plus petit : loin le
//   long du bâtiment, où on ne va jamais) ne sont pas posés ; ils comptent quand même, pour que la prairie reste aussi
//   dense devant le musée.

function creerNature(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const { alea, distanceClairiere, libre, etang, nombres } = options;
  const groupe = new THREE.Group();
  const modele = new THREE.Object3D();
  const teinte = new THREE.Color();

  // ----- Outils -----
  function canvasTexture(taille, dessin) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = taille;
    dessin(canvas.getContext('2d'), taille);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
  // Donne une seule couleur à toute une forme (pour pouvoir assembler des morceaux de couleurs différentes)
  function colorer(geo, couleur) {
    const c = new THREE.Color(couleur);
    const n = geo.attributes.position.count;
    const couleurs = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) couleurs.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    return geo;
  }
  function placer(mesh, i, x, y, z, echelle, angle, echelleY = echelle) {
    modele.position.set(x, y, z);
    modele.rotation.set(0, angle, 0);
    modele.scale.set(echelle, echelleY, echelle);
    modele.updateMatrix();
    mesh.setMatrixAt(i, modele.matrix);
  }
  const dansEtang = (x, z, marge = 0) => Math.hypot(x - etang.x, z - etang.z) < etang.rayon + marge;
  const cache = (z) => options.zVisible !== undefined && z < options.zVisible;
  // Un point au hasard dans la prairie (souvent devant le musée, là où se trouve le joueur)
  function pointPrairie(marge = 0) {
    for (let essai = 0; essai < 60; essai++) {
      const x = (alea() - 0.5) * 2 * options.largeur;
      const z = alea() < 0.6 ? alea() * options.zFin : options.zDebut + alea() * (options.zFin - options.zDebut);
      if (distanceClairiere(x, z) > marge || !libre(x, z) || dansEtang(x, z, 0.7)) continue;
      return [x, z];
    }
    return [options.largeur * 0.8, options.zFin * 0.8];
  }
  const herbeDouble = (texture) => new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.45, side: THREE.DoubleSide });

  // =====================================================================
  //  HERBE DE LA PRAIRIE
  // =====================================================================
  const texGazon = canvasTexture(128, (ctx, t) => {
    for (let i = 0; i < 160; i++) {
      const x = 4 + Math.random() * (t - 8), h = 40 + Math.random() * 85;
      ctx.strokeStyle = `hsl(${75 + Math.random() * 35}, ${40 + Math.random() * 25}%, ${28 + Math.random() * 25}%)`;
      ctx.lineWidth = 1.5 + Math.random() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, t);
      ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 10, t - h / 2, x + (Math.random() - 0.5) * 26, t - h);
      ctx.stroke();
    }
  });
  const geoGazon = mergeGeometries([0, 1, 2].map((k) => new THREE.PlaneGeometry(0.6, 0.32).translate(0, 0.16, 0).rotateY(k * Math.PI / 3)));
  const gazon = new THREE.InstancedMesh(geoGazon, herbeDouble(texGazon), nombres.nbGazon);
  let nGazon = 0;
  for (let i = 0; i < nombres.nbGazon; i++) {
    const [x, z] = pointPrairie(2);
    const echelle = 0.7 + alea() * 0.8, angle = alea() * Math.PI, echelleY = 0.6 + alea() * 0.9;
    teinte.setRGB(0.85 + alea() * 0.25, 0.9 + alea() * 0.2, 0.7 + alea() * 0.2);
    if (cache(z)) continue;
    placer(gazon, nGazon, x, 0, z, echelle, angle, echelleY);
    gazon.setColorAt(nGazon++, teinte);
  }
  gazon.count = nGazon;
  groupe.add(gazon);

  // =====================================================================
  //  FLEURS (en petits groupes, comme dans un vrai pré)
  // =====================================================================
  const tige = (h) => colorer(new THREE.CylinderGeometry(0.006, 0.008, h, 4).translate(0, h / 2, 0), 0x4f7a2a);
  const feuille = (h) => colorer(new THREE.SphereGeometry(0.03, 6, 4).scale(0.5, 0.15, 1.4).translate(0.02, h * 0.3, 0.03), 0x4a7a28);
  const especesFleurs = [
    { nom: 'marguerite', geo: (h) => [colorer(new THREE.CylinderGeometry(0.045, 0.04, 0.008, 12).translate(0, h, 0), 0xffffff),
                                      colorer(new THREE.SphereGeometry(0.016, 8, 6).scale(1, 0.6, 1).translate(0, h + 0.006, 0), 0xf5c518)] },
    { nom: "bouton d'or", geo: (h) => [colorer(new THREE.SphereGeometry(0.024, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, h + 0.02, 0), 0xffd21a)] },
    { nom: 'coquelicot', geo: (h) => [colorer(new THREE.ConeGeometry(0.045, 0.04, 8, 1, true).rotateX(Math.PI).translate(0, h + 0.02, 0), 0xe0221a),
                                      colorer(new THREE.SphereGeometry(0.01, 6, 4).translate(0, h + 0.012, 0), 0x1a1a1a)] },
    { nom: 'bleuet', geo: (h) => [0, 1, 2, 3, 4].map((k) => colorer(new THREE.SphereGeometry(0.014, 6, 4)
                                      .translate(Math.cos(k * 1.26) * 0.018, h + 0.01, Math.sin(k * 1.26) * 0.018), 0x3d6be0)) },
    { nom: 'violette', geo: (h) => [colorer(new THREE.CylinderGeometry(0.01, 0.016, 0.09, 6).translate(0, h + 0.045, 0), 0x8a4fc8)] },
    { nom: 'trèfle rose', geo: (h) => [colorer(new THREE.SphereGeometry(0.022, 8, 6).translate(0, h + 0.015, 0), 0xe58ab4)] },
  ];
  especesFleurs.forEach((espece) => {
    const variantes = [0.18, 0.3].map((h) => {
      const morceaux = [tige(h), feuille(h), ...espece.geo(h)];
      return mergeGeometries(morceaux.map((g) => g.toNonIndexed()));
    });
    const parVariante = Math.floor(nombres.nbFleurs / especesFleurs.length / variantes.length);
    variantes.forEach((geo) => {
      const fleurs = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), parVariante);
      let i = 0, n = 0;
      while (i < parVariante) {
        const [cx, cz] = pointPrairie(1);      // un petit groupe de fleurs
        const taille = 8 + Math.floor(alea() * 25);
        for (let k = 0; k < taille && i < parVariante; k++) {
          const x = cx + (alea() - 0.5) * 2.5, z = cz + (alea() - 0.5) * 2.5;
          if (!libre(x, z) || dansEtang(x, z, 0.3)) continue;
          const echelle = 0.8 + alea() * 0.6, angle = alea() * Math.PI * 2;
          i++;
          if (!cache(z)) placer(fleurs, n++, x, 0, z, echelle, angle);
        }
      }
      fleurs.count = n;
      groupe.add(fleurs);
    });
  });

  // =====================================================================
  //  CAILLOUX
  // =====================================================================
  const geoCaillou = new THREE.DodecahedronGeometry(1, 0);
  const matCaillou = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
  function semerCailloux(nombre, choisir) {
    const cailloux = new THREE.InstancedMesh(geoCaillou, matCaillou, nombre);
    let n = 0;
    for (let i = 0; i < nombre; i++) {
      const [x, z, taille] = choisir();
      modele.position.set(x, taille * 0.15, z);
      modele.rotation.set(alea() * 3, alea() * 3, alea() * 3);
      modele.scale.set(taille * (0.8 + alea() * 0.5), taille * (0.45 + alea() * 0.3), taille * (0.8 + alea() * 0.5));
      modele.updateMatrix();
      const g = 0.45 + alea() * 0.3;
      teinte.setRGB(g * (1 + alea() * 0.12), g, g * (0.9 + alea() * 0.1));
      if (cache(z)) continue;
      cailloux.setMatrixAt(n, modele.matrix);
      cailloux.setColorAt(n++, teinte);
    }
    cailloux.count = n;
    groupe.add(cailloux);
  }
  semerCailloux(nombres.nbCailloux, () => { const [x, z] = pointPrairie(6); return [x, z, 0.03 + Math.pow(alea(), 3) * 0.25]; });

  // =====================================================================
  //  PLANTES : rosettes de feuilles dans le pré, fougères sous les arbres
  // =====================================================================
  const feuillesRosette = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    feuillesRosette.push(colorer(new THREE.SphereGeometry(0.06, 6, 3).scale(0.45, 0.12, 1.6)   // (des feuilles toutes plates : peu de facettes suffisent)
      .translate(0, 0.02, 0.09).rotateX(-0.35).rotateY(a), k % 2 ? 0x3f7a2c : 0x4c8a34));
  }
  const plantes = new THREE.InstancedMesh(mergeGeometries(feuillesRosette), new THREE.MeshLambertMaterial({ vertexColors: true }), nombres.nbPlantes);
  let nPlantes = 0;
  for (let i = 0; i < nombres.nbPlantes; i++) {
    const [x, z] = pointPrairie(3);
    const echelle = 0.7 + alea() * 1.3, angle = alea() * Math.PI * 2;
    if (!cache(z)) placer(plantes, nPlantes++, x, 0, z, echelle, angle);
  }
  plantes.count = nPlantes;
  groupe.add(plantes);

  const texFougere = canvasTexture(128, (ctx, t) => {
    ctx.strokeStyle = '#3d6b25'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(t / 2, t); ctx.quadraticCurveTo(t / 2 + 10, t / 2, t / 2 + 4, 4); ctx.stroke();
    for (let y = t - 10; y > 8; y -= 7) {   // les folioles
      const l = (y / t) * 46;
      ctx.strokeStyle = `hsl(${95 + Math.random() * 15}, 50%, ${25 + Math.random() * 12}%)`;
      ctx.lineWidth = 4;
      const xc = t / 2 + 8 * (1 - y / t);
      ctx.beginPath(); ctx.moveTo(xc, y); ctx.lineTo(xc - l, y - 8); ctx.moveTo(xc, y); ctx.lineTo(xc + l, y - 8); ctx.stroke();
    }
  });
  const geoFougere = mergeGeometries([0, 1, 2].map((k) => new THREE.PlaneGeometry(0.9, 0.75).translate(0, 0.37, 0).rotateY(k * Math.PI / 3)));
  const fougeres = new THREE.InstancedMesh(geoFougere, herbeDouble(texFougere), nombres.nbFougeres);
  let nFougeres = 0;
  for (let i = 0; i < nombres.nbFougeres; i++) {
    let x, z;
    for (let essai = 0; essai < 30; essai++) {   // sous les arbres, près de la lisière
      x = (alea() - 0.5) * 2 * (options.largeur + 25);
      z = options.zDebut - 20 + alea() * (options.zFin - options.zDebut + 45);
      const d = distanceClairiere(x, z);
      if (d > 0.5 && d < 25) break;
    }
    const echelle = 0.8 + alea() * 0.8, angle = alea() * Math.PI;
    if (!cache(z)) placer(fougeres, nFougeres++, x, 0, z, echelle, angle);
  }
  fougeres.count = nFougeres;
  groupe.add(fougeres);

  // =====================================================================
  //  L'ÉTANG
  // =====================================================================
  const formeEtang = (echelle) => {
    const forme = new THREE.Shape();
    for (let k = 0; k <= 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      const r = etang.rayon * echelle * (1 + 0.1 * Math.sin(3 * a + 1) + 0.06 * Math.sin(5 * a + 2));
      if (k === 0) forme.moveTo(Math.cos(a) * r, Math.sin(a) * r); else forme.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    return new THREE.ShapeGeometry(forme, 1).rotateX(-Math.PI / 2);
  };
  const etangGroupe = new THREE.Group();
  etangGroupe.position.set(etang.x, 0, etang.z);
  groupe.add(etangGroupe);
  const berge = new THREE.Mesh(formeEtang(1.18), new THREE.MeshStandardMaterial({ color: 0x5a4a34, roughness: 1 }));
  berge.position.y = 0.012;
  const eau = new THREE.Mesh(formeEtang(1), new THREE.MeshStandardMaterial({ color: 0x2c5a5c, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.92 }));
  eau.position.y = 0.03;
  etangGroupe.add(berge, eau);

  // Nénuphars (certains avec une fleur rose)
  const nenuphars = [];
  const matNenuphar = new THREE.MeshStandardMaterial({ color: 0x3f7a32, roughness: 0.6, side: THREE.DoubleSide });
  for (let k = 0; k < 11; k++) {
    const a = alea() * Math.PI * 2, r = alea() * etang.rayon * 0.72;
    const taille = 0.22 + alea() * 0.12;
    const feuilleN = new THREE.Mesh(new THREE.CircleGeometry(taille, 16, 0.3, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2), matNenuphar);
    feuilleN.position.set(Math.cos(a) * r, 0.04, Math.sin(a) * r);
    feuilleN.rotation.y = alea() * Math.PI * 2;
    etangGroupe.add(feuilleN);
    if (k % 3 === 0) {
      const fleur = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.07, 8, 1, true).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0xf2a9c8, side: THREE.DoubleSide }));
      fleur.position.set(feuilleN.position.x + 0.05, 0.08, feuilleN.position.z);
      etangGroupe.add(fleur);
    }
    nenuphars.push(new THREE.Vector3(etang.x + feuilleN.position.x, 0.045, etang.z + feuilleN.position.z));
  }

  // Roseaux et massettes au bord de l'eau
  {
    const morceaux = [];
    for (let groupeRoseaux = 0; groupeRoseaux < 12; groupeRoseaux++) {
      const a = alea() * Math.PI * 2;
      const r = etang.rayon * (0.95 + alea() * 0.15) * (1 + 0.1 * Math.sin(3 * a + 1));
      for (let k = 0; k < 9; k++) {
        const x = Math.cos(a) * r + (alea() - 0.5) * 0.6, z = -Math.sin(a) * r + (alea() - 0.5) * 0.6;
        const h = 0.7 + alea() * 0.8;
        const roseau = colorer(new THREE.CylinderGeometry(0.008, 0.014, h, 4).translate(0, h / 2, 0), 0x5e8a34);
        roseau.rotateX((alea() - 0.5) * 0.25).rotateZ((alea() - 0.5) * 0.25).translate(x, 0, z);
        morceaux.push(roseau);
        if (k % 3 === 0) morceaux.push(colorer(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 6).translate(x, h - 0.12, z), 0x6b4022));
      }
    }
    etangGroupe.add(new THREE.Mesh(mergeGeometries(morceaux), new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  // Grosses pierres autour de l'étang
  semerCailloux(16, () => {
    const a = alea() * Math.PI * 2;
    const r = etang.rayon * (1.05 + alea() * 0.2) * (1 + 0.1 * Math.sin(3 * a + 1));
    return [etang.x + Math.cos(a) * r, etang.z - Math.sin(a) * r, 0.18 + alea() * 0.3];
  });

  // Ronds dans l'eau (quand une grenouille saute)
  const ondes = [];
  for (let k = 0; k < 10; k++) {
    const onde = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xd8eef0, transparent: true, opacity: 0, depthWrite: false }));
    onde.position.y = 0.035;
    groupe.add(onde);
    ondes.push({ mesh: onde, age: 1 });
  }
  let prochaineOnde = 0;
  function faireOnde(x, z) {
    const o = ondes[prochaineOnde];
    prochaineOnde = (prochaineOnde + 1) % ondes.length;
    o.mesh.position.x = x; o.mesh.position.z = z;
    o.age = 0;
  }

  // =====================================================================
  //  GRENOUILLES
  // =====================================================================
  const matPeau = (c, r = 0.45) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  function creerGrenouille() {
    const g = new THREE.Group();
    const vert = matPeau(0x4f8f36), ventre = matPeau(0xc2cf8a), noir = matPeau(0x111111, 0.2);
    const corps = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10).scale(1, 0.6, 1.25), vert);
    corps.position.y = 0.045;
    g.add(corps);
    for (const s of [-1, 1]) {
      const oeil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), vert);
      oeil.position.set(s * 0.035, 0.085, 0.05);
      const pupille = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), noir);
      pupille.position.set(s * 0.04, 0.092, 0.065);
      const patteArriere = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.07, 4, 8), vert);
      patteArriere.position.set(s * 0.065, 0.025, -0.04);
      patteArriere.rotation.set(Math.PI / 2.4, 0, s * 0.5);
      const patteAvant = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.04, 4, 6), vert);
      patteAvant.position.set(s * 0.045, 0.02, 0.06);
      g.add(oeil, pupille, patteArriere, patteAvant);
    }
    const gorge = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), ventre);
    gorge.position.set(0, 0.03, 0.075);
    g.add(gorge);
    g.scale.setScalar(1.7);   // un peu plus grandes que nature, pour bien les voir
    groupe.add(g);
    return { modele: g, gorge };
  }
  const rives = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + 0.3;
    const r = etang.rayon * 1.04 * (1 + 0.1 * Math.sin(3 * a + 1) + 0.06 * Math.sin(5 * a + 2));
    rives.push(new THREE.Vector3(etang.x + Math.cos(a) * r, 0.015, etang.z - Math.sin(a) * r));
  }
  const places = [...nenuphars, ...rives];
  const grenouilles = [];
  for (let k = 0; k < nombres.nbGrenouilles; k++) {
    const g = creerGrenouille();
    const place = k * 2 % places.length;
    g.modele.position.copy(places[place]);
    g.modele.rotation.y = alea() * Math.PI * 2;
    grenouilles.push({ ...g, place, attente: 1 + alea() * 5, saut: null, coassement: 0 });
  }

  // =====================================================================
  //  LAPINS
  // =====================================================================
  function creerLapin() {
    const g = new THREE.Group();
    const f = 0.85 + Math.random() * 0.3;
    const pelage = matPeau(new THREE.Color(0x9b7b5b).multiplyScalar(f), 0.9);
    const blanc = matPeau(0xf2eee6, 0.9), noir = matPeau(0x111111, 0.2), rose = matPeau(0xe39aa0, 0.6);
    const corps = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10).scale(0.85, 0.8, 1.25), pelage);
    corps.position.y = 0.16;
    const tete = new THREE.Group();
    tete.position.set(0, 0.28, 0.16);
    tete.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10).scale(1, 0.95, 1.1), pelage));
    for (const s of [-1, 1]) {
      const oreille = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 4, 8).scale(1, 1, 0.5), pelage);
      oreille.position.set(s * 0.035, 0.14, -0.03);
      oreille.rotation.set(-0.25, 0, s * 0.15);
      const oeil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), noir);
      oeil.position.set(s * 0.05, 0.02, 0.07);
      tete.add(oreille, oeil);
    }
    const nez = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), rose);
    nez.position.set(0, -0.005, 0.1);
    tete.add(nez);
    const queue = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), blanc);
    queue.position.set(0, 0.18, -0.19);
    g.add(corps, tete, queue);
    for (const s of [-1, 1]) {
      const patteArriere = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8).scale(0.7, 0.5, 1.6), pelage);
      patteArriere.position.set(s * 0.08, 0.03, -0.06);
      const patteAvant = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.06, 4, 6), pelage);
      patteAvant.position.set(s * 0.05, 0.04, 0.12);
      g.add(patteArriere, patteAvant);
    }
    groupe.add(g);
    return { modele: g, tete };
  }
  const solLapin = (x, z) => libre(x, z) && !dansEtang(x, z, 1) && distanceClairiere(x, z) < 1;
  const lapins = [];
  for (let k = 0; k < nombres.nbLapins; k++) {
    const l = creerLapin();
    const [x, z] = pointPrairie(0);
    l.modele.position.set(x, 0, z);
    l.modele.rotation.y = alea() * Math.PI * 2;
    lapins.push({ ...l, cible: null, pause: alea() * 3, saut: null, temps: alea() * 10 });
  }

  // =====================================================================
  //  OISEAUX ET PAPILLONS
  // =====================================================================
  function creerOiseau() {
    const g = new THREE.Group();
    const plumes = matPeau(0x2d2b30, 0.8);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(0.7, 0.6, 1.8), plumes));
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), plumes);
    tete.position.set(0, 0.03, 0.17);
    g.add(tete);
    const bec = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.05, 5).rotateX(Math.PI / 2), matPeau(0xe0a020));
    bec.position.set(0, 0.03, 0.24);
    g.add(bec);
    const ailes = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      const aile = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.16).translate(s * 0.21, 0, 0), plumes);
      pivot.add(aile);
      g.add(pivot);
      return pivot;
    });
    g.scale.setScalar(2);
    groupe.add(g);
    return { modele: g, ailes };
  }
  const volees = [
    { centre: new THREE.Vector3(0, 26, -15), rayon: 32, vitesse: 0.18 },
    { centre: new THREE.Vector3(14, 20, 25), rayon: 18, vitesse: -0.27 },
  ];
  const oiseaux = [];
  for (let k = 0; k < nombres.nbOiseaux; k++) {
    oiseaux.push({ ...creerOiseau(), volee: volees[k % 2], decalage: alea() * 0.9, ecart: (alea() - 0.5) * 6, hauteur: (alea() - 0.5) * 4, phase: alea() * 10 });
  }

  const papillons = [];
  const couleursPapillons = [0xffffff, 0xffe14a, 0xff9a2a, 0x5aa8ff, 0xf0a0e0];
  for (let k = 0; k < nombres.nbPapillons; k++) {
    const g = new THREE.Group();
    const m = new THREE.MeshLambertMaterial({ color: couleursPapillons[k % couleursPapillons.length], side: THREE.DoubleSide });
    const ailes = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      pivot.add(new THREE.Mesh(new THREE.CircleGeometry(0.035, 8).scale(1, 1.3, 1).rotateX(-Math.PI / 2).translate(s * 0.035, 0, 0), m));
      g.add(pivot);
      return pivot;
    });
    groupe.add(g);
    const [x, z] = pointPrairie(0);
    papillons.push({ modele: g, ailes, ancre: new THREE.Vector3(x, 0, z), a: 0.3 + alea() * 0.4, b: 0.5 + alea() * 0.6, phase: alea() * 10 });
  }

  // =====================================================================
  //  ANIMATIONS
  // =====================================================================
  let temps = 0;
  const avant = new THREE.Vector3();

  function animer(dt, joueur) {
    temps += dt;

    // Ronds dans l'eau
    for (const o of ondes) {
      if (o.age >= 1) continue;
      o.age += dt * 0.7;
      const s = 0.1 + o.age * 0.9;
      o.mesh.scale.set(s, 1, s);
      o.mesh.material.opacity = (1 - o.age) * 0.6;
    }
    if (Math.random() < dt * 0.4) {   // de temps en temps, un petit rond tout seul (un insecte)
      const a = Math.random() * Math.PI * 2, r = Math.random() * etang.rayon * 0.8;
      faireOnde(etang.x + Math.cos(a) * r, etang.z + Math.sin(a) * r);
    }

    // Grenouilles : elles attendent, coassent, puis sautent d'un nénuphar à l'autre
    for (const g of grenouilles) {
      if (g.saut) {
        g.saut.t += dt / 0.6;
        const t = Math.min(1, g.saut.t);
        g.modele.position.lerpVectors(g.saut.de, g.saut.vers, t);
        g.modele.position.y += Math.sin(Math.PI * t) * 0.45;
        if (t >= 1) {
          if (g.place < nenuphars.length) faireOnde(g.modele.position.x, g.modele.position.z);
          g.saut = null;
          g.attente = 2 + Math.random() * 6;
        }
        continue;
      }
      g.attente -= dt;
      if (g.coassement > 0) {
        g.coassement -= dt;
        g.gorge.scale.setScalar(1 + Math.abs(Math.sin(temps * 14)) * 0.8);
      } else {
        g.gorge.scale.setScalar(1);
        if (Math.random() < dt * 0.15) g.coassement = 1.2;
      }
      if (g.attente <= 0) {
        const occupees = new Set(grenouilles.map((x) => x.place));
        const libres = places.map((_, i) => i).filter((i) => !occupees.has(i) && places[i].distanceTo(g.modele.position) < 3.5);
        if (!libres.length) { g.attente = 2; continue; }
        g.place = libres[Math.floor(Math.random() * libres.length)];
        const vers = places[g.place];
        g.modele.rotation.y = Math.atan2(vers.x - g.modele.position.x, vers.z - g.modele.position.z);
        if (g.place >= nenuphars.length || Math.random() < 0.5) faireOnde(g.modele.position.x, g.modele.position.z);
        g.saut = { de: g.modele.position.clone(), vers: vers.clone(), t: 0 };
      }
    }

    // Lapins : ils grignotent, puis partent en petits bonds (et se sauvent si on s'approche)
    for (const l of lapins) {
      l.temps += dt;
      const p = l.modele.position;
      const procheJoueur = joueur && Math.hypot(p.x - joueur.x, p.z - joueur.z) < 4.5;
      if (l.saut) {
        l.saut.t += dt / 0.28;
        const t = Math.min(1, l.saut.t);
        p.x = l.saut.de.x + (l.saut.vers.x - l.saut.de.x) * t;
        p.z = l.saut.de.z + (l.saut.vers.z - l.saut.de.z) * t;
        p.y = Math.sin(Math.PI * t) * 0.22;
        l.modele.rotation.x = Math.sin(Math.PI * 2 * t) * -0.25;
        if (t >= 1) {
          l.saut = null;
          p.y = 0;
          l.modele.rotation.x = 0;
          if (!l.cible || Math.hypot(l.cible.x - p.x, l.cible.z - p.z) < 0.4) { l.cible = null; l.pause = 1 + Math.random() * 4; }
        }
      } else if (l.cible) {
        // Encore un bond vers la cible
        const dx = l.cible.x - p.x, dz = l.cible.z - p.z, d = Math.hypot(dx, dz);
        const pas = Math.min(procheJoueur ? 0.8 : 0.45, d);
        const vers = new THREE.Vector3(p.x + dx / d * pas, 0, p.z + dz / d * pas);
        if (!solLapin(vers.x, vers.z)) { l.cible = null; l.pause = 0.3; continue; }
        l.modele.rotation.y = Math.atan2(dx, dz);
        l.saut = { de: p.clone(), vers, t: 0 };
      } else {
        l.pause -= dt;
        l.tete.rotation.x = 0.35 + Math.sin(l.temps * 9) * 0.08;   // il grignote
        if (l.pause <= 0 || procheJoueur) {
          l.tete.rotation.x = 0;
          for (let essai = 0; essai < 10; essai++) {
            let angle = Math.random() * Math.PI * 2;
            if (procheJoueur) angle = Math.atan2(p.x - joueur.x, p.z - joueur.z) + (Math.random() - 0.5);
            const distance = 2 + Math.random() * 5;
            const x = p.x + Math.sin(angle) * distance, z = p.z + Math.cos(angle) * distance;
            if (solLapin(x, z)) { l.cible = new THREE.Vector3(x, 0, z); break; }
          }
          if (!l.cible) l.pause = 1;
        }
      }
    }

    // Oiseaux : ils tournent dans le ciel, battent des ailes ou planent
    for (const o of oiseaux) {
      const v = o.volee;
      const a = temps * v.vitesse + o.decalage;
      const r = v.rayon + o.ecart;
      o.modele.position.set(v.centre.x + Math.cos(a) * r, v.centre.y + o.hauteur + Math.sin(temps * 0.7 + o.phase) * 1.5, v.centre.z + Math.sin(a) * r);
      avant.set(-Math.sin(a) * Math.sign(v.vitesse), 0, Math.cos(a) * Math.sign(v.vitesse));
      o.modele.rotation.set(0, Math.atan2(avant.x, avant.z), -Math.sign(v.vitesse) * 0.25);
      const plane = Math.sin(temps * 0.6 + o.phase) > 0.4;
      const battement = plane ? 0.08 : Math.sin(temps * 11 + o.phase) * 0.6;
      o.ailes[0].rotation.z = -battement;
      o.ailes[1].rotation.z = battement;
    }

    // Papillons : ils voltigent au-dessus des fleurs
    for (const p of papillons) {
      const t = temps + p.phase;
      p.modele.position.set(
        p.ancre.x + Math.sin(t * p.a) * 1.5 + Math.sin(t * 2.3) * 0.2,
        0.45 + Math.sin(t * p.b) * 0.25 + Math.abs(Math.sin(t * 6)) * 0.08,
        p.ancre.z + Math.cos(t * p.a * 0.8) * 1.5);
      p.modele.rotation.y = t * p.a;
      const battement = Math.sin(t * 28) * 1.0;
      p.ailes[0].rotation.z = battement;
      p.ailes[1].rotation.z = -battement;
    }
  }

  return { groupe, animer };
}
