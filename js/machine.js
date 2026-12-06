// =====================================================================
//  LA MACHINE À VOYAGER DANS LE TEMPS (d'après les dessins de Didi)
// =====================================================================
// Dehors : une grosse chaudière avec deux portes (une devant, une derrière), un grand sablier
// sur le toit, une cheminée qui fume, une horloge, des engrenages et des câbles rouge / bleu / vert.
// Dedans : un pupitre plein de boutons, d'écrans et de cadrans, avec le gros bouton rouge.
//
// Dans le repère de la machine : la porte d'entrée regarde vers +z, la porte de sortie vers -z,
// et le pupitre est sur le côté gauche (vers -x) quand on entre.

// Les couleurs de chaque partie : change-les ici
const COULEURS_MACHINE = {
  corps: 0xe0b04e,      // or métallique
  portes: 0x3b2416,     // brun foncé
  tuyaux: 0x4f6378,     // bleu ardoise : cheminée et tuyaux
  toit: 0x8a5f26,       // toit et socle : un or plus sombre, pour bien voir les bords
  laiton: 0x93652a,     // engrenages, cerclages, sablier : un laiton vieilli, plus foncé que l'or du corps
  cuivre: 0xb5673a,
};

function creerMachine(THREE, options = {}) {
  const texteBouton = options.texteBouton || ['VOYAGER', "JUSQU'EN 2100"];
  const C = COULEURS_MACHINE;
  const groupe = new THREE.Group();
  const R = 1.6;          // rayon du corps
  const SOCLE = 0.15;
  const HAUT = 3.3;       // hauteur du corps
  const HPORTE = 2.3;
  const DEMI = 0.36;      // demi-angle de l'ouverture d'une porte
  const TOP = SOCLE + HAUT;
  const Y_PUPITRE = SOCLE + 0.85;
  const THETA_PUPITRE = -Math.PI / 2;   // le pupitre est du côté -x

  // ----- Matériaux -----
  const std = (couleur, reglages = {}) => new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.5, ...reglages });
  const mat = {
    corps: std(C.corps, { metalness: 0.95, roughness: 0.3 }),
    portes: std(C.portes, { metalness: 0.1, roughness: 0.6, side: THREE.DoubleSide }),
    tuyaux: std(C.tuyaux, { metalness: 0.45, roughness: 0.4 }),
    toit: std(C.toit, { metalness: 0.9, roughness: 0.35 }),
    laiton: std(C.laiton, { metalness: 0.85, roughness: 0.28 }),
    cuivre: std(C.cuivre, { metalness: 0.8, roughness: 0.3 }),
    acier: std(0x2e2b30, { metalness: 0.7, roughness: 0.35 }),
    acierDouble: std(0x3a3532, { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }),
    trait: std(0x141414, { roughness: 0.7 }),
    bois: std(0x6b4426, { roughness: 0.7 }),
    verre: std(0xdfeef5, { transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }),
    sable: std(0xe2c66c, { roughness: 0.9 }),
    rouge: std(0xe01a10, { emissive: 0x6a0500, roughness: 0.15, metalness: 0.1 }),
  };

  // ----- Outils -----
  const ajouter = (geo, materiau, x = 0, y = 0, z = 0, parent = groupe) => {
    const m = new THREE.Mesh(geo, materiau);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // Un point sur le corps : theta = angle autour de la machine (0 = devant, PI = derrière)
  const surCorps = (theta, y, r = R) => new THREE.Vector3(r * Math.sin(theta), y, r * Math.cos(theta));
  // Un objet posé contre la paroi, tourné vers l'extérieur (ou vers le centre si versCentre)
  function surParoi(objet, theta, y, r, versCentre = false) {
    objet.position.copy(surCorps(theta, y, r));
    objet.rotation.y = theta + (versCentre ? Math.PI : 0);
    groupe.add(objet);
    return objet;
  }
  // Un anneau horizontal (ou un morceau)
  function anneau(rayon, y, thetaDebut = 0, thetaLongueur = Math.PI * 2, epaisseur = 0.022, materiau = mat.trait) {
    const geo = new THREE.TorusGeometry(rayon, epaisseur, 6, 64, thetaLongueur).rotateX(Math.PI / 2);
    geo.rotateY(thetaDebut + thetaLongueur - Math.PI / 2);
    return ajouter(geo, materiau, 0, y, 0);
  }
  function tube(points, rayon, materiau, parent = groupe) {
    return ajouter(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, rayon, 8), materiau, 0, 0, 0, parent);
  }
  function canvasTexture(largeur, hauteur, dessin) {
    const canvas = document.createElement('canvas');
    canvas.width = largeur; canvas.height = hauteur;
    const ctx = canvas.getContext('2d');
    if (dessin) dessin(ctx, largeur, hauteur);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, texture };
  }
  function texteCentre(ctx, lignes, l, h, taille, couleur, police = '"Segoe UI", Arial, sans-serif', gras = 'bold') {
    ctx.fillStyle = couleur;
    ctx.font = `${gras} ${taille}px ${police}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lignes.forEach((ligne, i) => ctx.fillText(ligne, l / 2, h / 2 + (i - (lignes.length - 1) / 2) * taille * 1.15));
  }
  // Une boîte dont seule la face avant (+z) porte une image
  function panneau(largeur, hauteur, profondeur, face, cote = mat.trait) {
    return new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, profondeur), [cote, cote, cote, cote, face, cote]);
  }
  // Un engrenage plat avec des dents et des rayons
  function engrenage(rayon, nbDents, epaisseur) {
    const forme = new THREE.Shape();
    const dent = rayon * 0.18;
    for (let i = 0; i < nbDents; i++) {
      const a = (i / nbDents) * Math.PI * 2, pas = (Math.PI * 2) / nbDents;
      [[a, rayon - dent], [a + pas * 0.15, rayon], [a + pas * 0.45, rayon], [a + pas * 0.6, rayon - dent]].forEach(([ang, r], j) => {
        const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
        if (i === 0 && j === 0) forme.moveTo(x, y); else forme.lineTo(x, y);
      });
    }
    forme.closePath();
    for (let k = 0; k < 6; k++) {   // les trous entre les rayons
      const a1 = (k / 6) * Math.PI * 2 + 0.18, a2 = ((k + 1) / 6) * Math.PI * 2 - 0.18;
      const trou = new THREE.Path();
      trou.absarc(0, 0, rayon * 0.68, a1, a2, false);
      trou.absarc(0, 0, rayon * 0.25, a2, a1, true);
      forme.holes.push(trou);
    }
    return new THREE.ExtrudeGeometry(forme, { depth: epaisseur, bevelEnabled: false, curveSegments: 6 });
  }

  const engrenages = [];   // { mesh, vitesse } : ils tournent tous
  function ajouterEngrenage(theta, y, rayon, sens, materiau, r = R + 0.04, versCentre = false) {
    const support = surParoi(new THREE.Group(), theta, y, r, versCentre);
    const roue = ajouter(engrenage(rayon, Math.max(8, Math.round(rayon * 30)), 0.05), materiau, 0, 0, 0, support);
    ajouter(new THREE.CylinderGeometry(rayon * 0.2, rayon * 0.2, 0.1, 16).rotateX(Math.PI / 2), mat.laiton, 0, 0, 0.04, support);
    engrenages.push({ mesh: roue, vitesse: sens / rayon });
  }

  const leds = [];          // tout ce qui clignote
  function ajouterLed(couleur, position, rayon, forme = 'boule') {
    const m = new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.8, roughness: 0.3 });
    const geo = forme === 'boule' ? new THREE.SphereGeometry(rayon, 12, 8) : new THREE.CylinderGeometry(rayon, rayon * 1.1, rayon * 0.8, 16);
    const led = ajouter(geo, m, position.x, position.y + (forme === 'boule' ? 0 : rayon * 0.4), position.z);
    leds.push(m);
    return led;
  }

  // =====================================================================
  //  L'EXTÉRIEUR
  // =====================================================================
  // Socle et toit
  ajouter(new THREE.CylinderGeometry(R + 0.12, R + 0.2, SOCLE, 48), mat.toit, 0, SOCLE / 2, 0);
  anneau(R + 0.2, 0.01, 0, Math.PI * 2, 0.03, mat.laiton);
  ajouter(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.12, 48), mat.toit, 0, TOP + 0.06, 0);
  anneau(R + 0.06, TOP + 0.12, 0, Math.PI * 2, 0.035, mat.laiton);

  // Corps : en bas deux morceaux (entre les deux portes), en haut un anneau complet
  const arcCote = Math.PI - 2 * DEMI;
  for (const debut of [DEMI, Math.PI + DEMI]) {
    ajouter(new THREE.CylinderGeometry(R, R, HPORTE, 32, 1, true, debut, arcCote), mat.corps, 0, SOCLE + HPORTE / 2, 0);
  }
  ajouter(new THREE.CylinderGeometry(R, R, HAUT - HPORTE, 48, 1, true), mat.corps, 0, SOCLE + HPORTE + (HAUT - HPORTE) / 2, 0);
  // Cerclages en laiton
  for (const y of [SOCLE + HPORTE + 0.03, TOP - 0.06]) {
    ajouter(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.08, 48, 1, true), mat.laiton, 0, y, 0);
  }
  for (const debut of [DEMI, Math.PI + DEMI]) {
    ajouter(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.08, 32, 1, true, debut, arcCote), mat.laiton, 0, SOCLE + 0.3, 0);
  }

  // Plaques au-dessus des portes : « ANNÉE ACTUELLE » et l'année
  const inscription = canvasTexture(1024, 180, (ctx, l, h) => {
    ctx.fillStyle = '#2b2838'; ctx.fillRect(0, 0, l, h);
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, l - 12, h - 12);
    // La taille des lettres s'adapte pour que toute l'inscription tienne dans la plaque
    let taille = 110;
    ctx.font = `bold ${taille}px Georgia, serif`;
    while (ctx.measureText('ANNÉE ACTUELLE').width > l - 90) ctx.font = `bold ${--taille}px Georgia, serif`;
    texteCentre(ctx, ['ANNÉE ACTUELLE'], l, h, taille, '#e3b860', 'Georgia, serif');
  });
  const plaqueAnnee = canvasTexture(512, 192);

  // Les deux portes : elles tournent autour de leur charnière
  const portes = [];
  for (const centre of [0, Math.PI]) {
    // Encadrement en laiton
    for (const s of [-1, 1]) {
      surParoi(new THREE.Mesh(new THREE.BoxGeometry(0.08, HPORTE, 0.14), mat.laiton), centre + s * DEMI, SOCLE + HPORTE / 2, R - 0.02);
    }
    // Le linteau, en haut de l'encadrement : un arc en laiton qui traverse toute l'épaisseur du mur.
    // Sans lui, de l'intérieur, on voyait dehors par une fente entre le haut de la porte et la paroi.
    const linteau = new THREE.Shape();
    const rDedans = R - 0.09, rDehors = R + 0.05, nbPas = 16;
    for (let i = 0; i <= nbPas; i++) {
      const theta = centre - DEMI - 0.04 + (2 * DEMI + 0.08) * i / nbPas;
      linteau[i === 0 ? 'moveTo' : 'lineTo'](rDehors * Math.sin(theta), -rDehors * Math.cos(theta));
    }
    for (let i = nbPas; i >= 0; i--) {
      const theta = centre - DEMI - 0.04 + (2 * DEMI + 0.08) * i / nbPas;
      linteau.lineTo(rDedans * Math.sin(theta), -rDedans * Math.cos(theta));
    }
    ajouter(new THREE.ExtrudeGeometry(linteau, { depth: 0.12, bevelEnabled: false }).rotateX(-Math.PI / 2),
            mat.laiton, 0, SOCLE + HPORTE - 0.008, 0);
    // Plaques
    const p1 = surParoi(panneau(1.25, 0.22, 0.04, new THREE.MeshStandardMaterial({ map: inscription.texture, roughness: 0.4 })), centre, SOCLE + HPORTE + 0.77, R + 0.03);
    const p2 = surParoi(panneau(0.8, 0.3, 0.04, new THREE.MeshStandardMaterial({ map: plaqueAnnee.texture })), centre, SOCLE + HPORTE + 0.42, R + 0.03);
    p1.material[0] = p1.material[1] = p1.material[2] = p1.material[3] = p1.material[5] = mat.laiton;
    // LED rouge, bleue, verte à gauche de la plaque
    [0xff2222, 0x2266ff, 0x22dd44].forEach((c, i) => ajouterLed(c, surCorps(centre - 0.5 + i * 0.1, SOCLE + HPORTE + 0.42, R + 0.03), 0.045));

    const charniere = surCorps(centre + DEMI, 0);
    const pivot = new THREE.Group();
    pivot.position.set(charniere.x, 0, charniere.z);
    groupe.add(pivot);
    const contenu = new THREE.Group();
    contenu.position.set(-charniere.x, 0, -charniere.z);
    pivot.add(contenu);
    ajouter(new THREE.CylinderGeometry(R + 0.015, R + 0.015, HPORTE - 0.02, 12, 1, true, centre - DEMI, 2 * DEMI), mat.portes, 0, SOCLE + HPORTE / 2, 0, contenu);
    // Hublot rond
    const hublot = new THREE.Group();
    hublot.position.copy(surCorps(centre, SOCLE + 1.65, R + 0.03));
    hublot.rotation.y = centre;
    contenu.add(hublot);
    ajouter(new THREE.TorusGeometry(0.2, 0.035, 8, 24), mat.laiton, 0, 0, 0, hublot);
    ajouter(new THREE.CircleGeometry(0.2, 24), std(0x24223a, { emissive: 0x3a3570, roughness: 0.1, side: THREE.DoubleSide }), 0, 0, 0, hublot);
    // Poignée et rivets
    const poignee = surCorps(centre - DEMI + 0.1, SOCLE + 1.05, R + 0.07);
    ajouter(new THREE.SphereGeometry(0.06, 14, 10), mat.laiton, poignee.x, poignee.y, poignee.z, contenu);
    for (const y of [0.35, 0.9, 1.45, 2.0]) {
      for (const s of [-1, 1]) {
        const p = surCorps(centre + s * (DEMI - 0.06), SOCLE + y, R + 0.03);
        ajouter(new THREE.SphereGeometry(0.022, 8, 6), mat.laiton, p.x, p.y, p.z, contenu);
      }
    }
    portes.push(pivot);
  }

  // Horloge avec chiffres romains, sur le côté droit
  const horloge = surParoi(new THREE.Group(), 1.0, SOCLE + 2.25, R + 0.05);
  const cadran = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#fbf8ef'; ctx.fillRect(0, 0, 256, 256);
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((chiffre, i) => {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = '#111';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(chiffre, 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96);
    });
  });
  ajouter(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 32).rotateX(Math.PI / 2), mat.trait, 0, 0, 0, horloge);
  ajouter(new THREE.CircleGeometry(0.39, 32), new THREE.MeshStandardMaterial({ map: cadran.texture }), 0, 0, 0.027, horloge);   // cadran bien droit
  ajouter(new THREE.TorusGeometry(0.41, 0.05, 8, 32), mat.laiton, 0, 0, 0.02, horloge);
  const aiguilleHeures = new THREE.Group(), aiguilleMinutes = new THREE.Group();
  aiguilleHeures.position.z = aiguilleMinutes.position.z = 0.04;
  horloge.add(aiguilleHeures, aiguilleMinutes);
  ajouter(new THREE.BoxGeometry(0.03, 0.17, 0.01), mat.trait, 0, 0.085, 0, aiguilleHeures);
  ajouter(new THREE.BoxGeometry(0.02, 0.27, 0.01), mat.trait, 0, 0.135, 0, aiguilleMinutes);
  aiguilleHeures.rotation.z = -Math.PI / 2;

  // Tuyaux en bas à droite
  const tuyaux = surParoi(new THREE.Group(), 1.35, 0, R);
  for (const y of [SOCLE + 0.7, SOCLE + 1.05]) {
    ajouter(new THREE.CylinderGeometry(0.07, 0.07, 0.38, 12).rotateX(Math.PI / 2), mat.tuyaux, 0, y, 0.19, tuyaux);
    ajouter(new THREE.TorusGeometry(0.08, 0.02, 6, 16), mat.laiton, 0, y, 0.06, tuyaux);
    ajouter(new THREE.SphereGeometry(0.085, 12, 8), mat.tuyaux, 0, y, 0.38, tuyaux);
  }
  ajouter(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 12), mat.tuyaux, 0, SOCLE + 0.875, 0.38, tuyaux);
  ajouter(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), mat.laiton, 0, SOCLE + 0.875, 0.38, tuyaux);

  // Cheminée sur le côté gauche
  const cheminee = surParoi(new THREE.Group(), -1.25, 0, R);
  ajouter(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 12).rotateX(Math.PI / 2), mat.tuyaux, 0, SOCLE + 0.8, 0.2, cheminee);
  ajouter(new THREE.SphereGeometry(0.16, 12, 8), mat.tuyaux, 0, SOCLE + 0.8, 0.42, cheminee);
  ajouter(new THREE.CylinderGeometry(0.16, 0.16, 3.35, 16), mat.tuyaux, 0, SOCLE + 0.8 + 1.675, 0.42, cheminee);
  for (const y of [SOCLE + 1.6, SOCLE + 2.8, SOCLE + 4.05]) {
    ajouter(new THREE.TorusGeometry(0.17, 0.03, 6, 20).rotateX(Math.PI / 2), mat.laiton, 0, y, 0.42, cheminee);
  }
  for (let y = SOCLE + 1.0; y < SOCLE + 4.0; y += 0.16) {   // les rivets
    for (const a of [-0.6, 0.6]) {
      ajouter(new THREE.SphereGeometry(0.018, 6, 4), mat.trait, Math.sin(a) * 0.165, y, 0.42 + Math.cos(a) * 0.165, cheminee);
    }
  }
  cheminee.updateMatrix();
  const sortieFumee = new THREE.Vector3(0, SOCLE + 4.25, 0.42).applyMatrix4(cheminee.matrix);
  const positionCheminee = new THREE.Vector3(0, 0, 0.42).applyMatrix4(cheminee.matrix);

  // Câbles rouge, bleu, vert sur le toit et sur le côté gauche
  const couleursCables = [0xe02020, 0x1f5fe0, 0x1fbf3a].map((c) => std(c, { roughness: 0.4 }));
  couleursCables.forEach((materiau, i) => {
    const t = -1.0 + i * 0.13;
    const depart = surCorps(t, TOP - 0.4, R + 0.01);
    const arrivee = surCorps(t + 0.12, TOP + 0.12, R - 0.45);
    tube([depart, surCorps(t, TOP - 0.05, R + 0.22), surCorps(t + 0.05, TOP + 0.38, R - 0.05), arrivee], 0.03, materiau);
    ajouter(new THREE.TorusGeometry(0.045, 0.015, 6, 12).rotateX(Math.PI / 2), mat.laiton, arrivee.x, TOP + 0.125, arrivee.z);
    surParoi(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.015, 6, 12), mat.laiton), t, TOP - 0.4, R + 0.01);

    const y = SOCLE + 0.55 + i * 0.22;
    const bas = surCorps(-0.7, y, R + 0.01);
    tube([bas, surCorps(-0.8, y + 0.08, R + 0.25), surCorps(-0.92, y + 0.3, R + 0.1), surCorps(-0.9, y + 0.42, R)], 0.028, materiau);
    surParoi(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), mat.laiton), -0.7, y, R + 0.01);
  });

  // Engrenages un peu partout autour de la machine
  [
    [-1.75, 1.75, 0.42, 1, mat.laiton], [-2.12, 2.45, 0.26, -1, mat.cuivre], [-1.6, 0.75, 0.22, -1, mat.cuivre],
    [0.72, 0.75, 0.24, 1, mat.laiton], [1.0, 1.55, 0.13, -1, mat.cuivre],
    [2.25, 2.45, 0.38, 1, mat.laiton], [2.45, 1.3, 0.22, -1, mat.cuivre], [1.75, 0.85, 0.3, 1, mat.laiton],
    [-2.45, 2.6, 0.3, -1, mat.laiton], [-2.0, 0.75, 0.2, 1, mat.cuivre], [1.75, 2.75, 0.2, -1, mat.cuivre],
    [-0.68, 1.95, 0.22, 1, mat.laiton], [0.62, 2.05, 0.17, -1, mat.cuivre],
    [Math.PI + 0.68, 1.95, 0.22, -1, mat.laiton], [Math.PI - 0.62, 2.05, 0.17, 1, mat.cuivre],
  ].forEach(([theta, y, rayon, sens, materiau]) => ajouterEngrenage(theta, SOCLE + y, rayon, sens, materiau));

  // Grand sablier sur le toit
  const sablier = new THREE.Group();
  sablier.position.y = TOP + 0.12;
  sablier.scale.setScalar(2.1);
  groupe.add(sablier);
  ajouter(new THREE.CylinderGeometry(0.4, 0.42, 0.08, 24), mat.bois, 0, 0.04, 0, sablier);
  ajouter(new THREE.CylinderGeometry(0.42, 0.4, 0.08, 24), mat.bois, 0, 1.0, 0, sablier);
  for (const y of [0.085, 0.955]) ajouter(new THREE.TorusGeometry(0.41, 0.015, 6, 32).rotateX(Math.PI / 2), mat.laiton, 0, y, 0, sablier);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ajouter(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 8), mat.laiton, Math.cos(a) * 0.34, 0.52, Math.sin(a) * 0.34, sablier);
  }
  const profilSablier = [[0.02, 0.08], [0.27, 0.11], [0.29, 0.25], [0.17, 0.43], [0.04, 0.52], [0.17, 0.61], [0.29, 0.79], [0.27, 0.93], [0.02, 0.96]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  ajouter(new THREE.LatheGeometry(profilSablier, 24), mat.verre, 0, 0, 0, sablier);
  ajouter(new THREE.ConeGeometry(0.22, 0.24, 20).rotateX(Math.PI), mat.sable, 0, 0.7, 0, sablier);
  ajouter(new THREE.ConeGeometry(0.2, 0.1, 20), mat.sable, 0, 0.14, 0, sablier);
  ajouter(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), mat.sable, 0, 0.42, 0, sablier);   // le filet de sable

  // Fumée qui sort de la cheminée
  const fumees = [];
  {
    const { texture } = canvasTexture(64, 64, (ctx) => {
      const degrade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      degrade.addColorStop(0, 'rgba(240,240,240,1)');
      degrade.addColorStop(1, 'rgba(240,240,240,0)');
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, 64, 64);
    });
    for (let i = 0; i < 16; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0 }));
      groupe.add(sprite);
      fumees.push({ sprite, age: i / 16, derive: Math.random() * Math.PI * 2 });
    }
  }

  // =====================================================================
  //  L'INTÉRIEUR (style steampunk, d'après l'image de Didi)
  // =====================================================================
  // Parois en plaques de métal rivetées
  const parois = canvasTexture(1024, 256, (ctx) => {
    ctx.fillStyle = '#5e4c3b'; ctx.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(30,20,12,0.15)' : 'rgba(200,150,90,0.08)';
      ctx.fillRect(Math.random() * 1024, Math.random() * 256, 3, 3);
    }
    ctx.strokeStyle = '#1d150e'; ctx.lineWidth = 6;
    let x = 0;
    while (x < 1024) {
      const largeur = 110 + Math.random() * 90, coupe = 70 + Math.random() * 120;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x, 256);
      ctx.moveTo(x, coupe); ctx.lineTo(x + largeur, coupe + (Math.random() - 0.5) * 50);
      ctx.stroke();
      ctx.fillStyle = '#d9a64a';
      for (let y = 14; y < 256; y += 32) {
        ctx.beginPath(); ctx.arc(x + 12, y, 4, 0, Math.PI * 2); ctx.fill();
      }
      x += largeur;
    }
  });
  const matParois = new THREE.MeshStandardMaterial({ map: parois.texture, side: THREE.BackSide, roughness: 0.5, metalness: 0.4 });
  // Les morceaux du bas montent un peu derrière l'anneau du haut : comme ils n'ont pas le même nombre
  // de facettes, leurs bords ne tombaient pas pile l'un sur l'autre et laissaient voir dehors par une fente.
  // (Ils sont 5 mm plus loin que l'anneau, pour que les deux ne se disputent pas le même endroit.)
  for (const debut of [DEMI, Math.PI + DEMI]) {
    ajouter(new THREE.CylinderGeometry(R - 0.035, R - 0.035, HPORTE + 0.08, 32, 1, true, debut, arcCote), matParois, 0, SOCLE + (HPORTE + 0.08) / 2, 0);
  }
  ajouter(new THREE.CylinderGeometry(R - 0.04, R - 0.04, HAUT - HPORTE, 48, 1, true), matParois, 0, SOCLE + HPORTE + (HAUT - HPORTE) / 2, 0);

  // Sol en grille et plafond sombre avec un anneau lumineux
  const grille = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#18161a'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#4a4548';
    for (let i = 0; i < 256; i += 32) { ctx.fillRect(i, 0, 8, 256); ctx.fillRect(0, i, 256, 8); }
  });
  grille.texture.wrapS = grille.texture.wrapT = THREE.RepeatWrapping;
  grille.texture.repeat.set(4, 4);
  ajouter(new THREE.CircleGeometry(R - 0.03, 48).rotateX(-Math.PI / 2), std(0xffffff, { map: grille.texture, metalness: 0.6 }), 0, SOCLE + 0.01, 0);
  ajouter(new THREE.CircleGeometry(R - 0.03, 48).rotateX(Math.PI / 2), mat.acier, 0, TOP - 0.02, 0);
  const matAnneauLumineux = new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffc070, emissiveIntensity: 1.5 });
  ajouter(new THREE.TorusGeometry(0.55, 0.03, 8, 48).rotateX(Math.PI / 2), matAnneauLumineux, 0, TOP - 0.08, 0);

  // Lumières : une chaude au plafond, une bleue près du cœur de la machine
  const lumiere = new THREE.PointLight(0xffc98a, 5, 4.5, 2);
  lumiere.position.set(0, TOP - 0.5, 0);
  groupe.add(lumiere);

  // Grands engrenages et tuyaux en cuivre sur la paroi d'en face (derrière soi quand on regarde le pupitre)
  ajouterEngrenage(Math.PI / 2 - 0.35, SOCLE + 2.1, 0.6, 1, mat.laiton, R - 0.12, true);
  ajouterEngrenage(Math.PI / 2 + 0.45, SOCLE + 1.4, 0.38, -1, mat.cuivre, R - 0.12, true);
  ajouterEngrenage(Math.PI / 2 + 0.25, SOCLE + 2.75, 0.28, -1, mat.laiton, R - 0.12, true);
  for (const theta of [Math.PI / 2 - 0.85, Math.PI / 2 + 0.85]) {
    const bas = surCorps(theta, SOCLE, R - 0.12);
    ajouter(new THREE.CylinderGeometry(0.06, 0.06, HAUT, 12), mat.cuivre, bas.x, SOCLE + HAUT / 2, bas.z);
  }

  // ----- Le pupitre arrondi -----
  const RINT = 0.75, REXT = R - 0.05, ARC = 2.0;
  const surPupitre = (theta, r, dy = 0) => surCorps(THETA_PUPITRE + theta, Y_PUPITRE + dy, r);
  ajouter(new THREE.RingGeometry(RINT, REXT, 48, 1, THETA_PUPITRE - ARC / 2 - Math.PI / 2, ARC).rotateX(-Math.PI / 2), mat.acierDouble, 0, Y_PUPITRE, 0);
  ajouter(new THREE.CylinderGeometry(RINT, RINT, Y_PUPITRE - SOCLE, 48, 1, true, THETA_PUPITRE - ARC / 2, ARC), mat.acierDouble, 0, SOCLE + (Y_PUPITRE - SOCLE) / 2, 0);
  for (const s of [-1, 1]) {
    surParoi(new THREE.Mesh(new THREE.BoxGeometry(0.03, Y_PUPITRE - SOCLE, REXT - RINT), mat.acierDouble), THETA_PUPITRE + s * ARC / 2, SOCLE + (Y_PUPITRE - SOCLE) / 2, (RINT + REXT) / 2);
  }
  anneau(RINT, Y_PUPITRE, THETA_PUPITRE - ARC / 2, ARC, 0.035, mat.laiton);
  anneau(RINT, SOCLE + 0.1, THETA_PUPITRE - ARC / 2, ARC, 0.03, mat.laiton);
  for (const s of [-0.7, -0.35, 0.35, 0.7]) {
    surParoi(new THREE.Mesh(new THREE.BoxGeometry(0.03, Y_PUPITRE - SOCLE, 0.02), mat.laiton), THETA_PUPITRE + s, SOCLE + (Y_PUPITRE - SOCLE) / 2, RINT - 0.01, true);
  }

  // Grand panneau sombre derrière le pupitre, contre la paroi
  ajouter(new THREE.CylinderGeometry(R - 0.09, R - 0.09, TOP - 0.1 - Y_PUPITRE, 32, 1, true, THETA_PUPITRE - ARC / 2 - 0.05, ARC + 0.1),
    std(0x2b2622, { metalness: 0.7, roughness: 0.35, side: THREE.BackSide }), 0, Y_PUPITRE + (TOP - 0.1 - Y_PUPITRE) / 2, 0);

  // La plaque en laiton sur le devant du pupitre : elle dit toujours la même chose
  const plaqueBouton = canvasTexture(1024, 320, (ctx, l, h) => {
    const degrade = ctx.createLinearGradient(0, 0, l, h);
    degrade.addColorStop(0, '#e9c47a'); degrade.addColorStop(0.5, '#c9973f'); degrade.addColorStop(1, '#e2b766');
    ctx.fillStyle = degrade; ctx.fillRect(0, 0, l, h);
    ctx.strokeStyle = '#7a5520'; ctx.lineWidth = 14; ctx.strokeRect(12, 12, l - 24, h - 24);
    texteCentre(ctx, texteBouton, l, h, 92, '#3a2610', 'Georgia, serif');
  });
  surParoi(panneau(0.58, 0.19, 0.03, new THREE.MeshStandardMaterial({ map: plaqueBouton.texture, metalness: 0.5, roughness: 0.35 }), mat.laiton),
    THETA_PUPITRE, Y_PUPITRE - 0.2, RINT - 0.08, true);

  // Le gros bouton rouge, avec son anneau jaune et noir
  const bouton = new THREE.Group();
  bouton.position.copy(surPupitre(0, 1.0));
  groupe.add(bouton);
  const rayures = canvasTexture(512, 32, (ctx) => {
    ctx.fillStyle = '#f2c400'; ctx.fillRect(0, 0, 512, 32);
    ctx.fillStyle = '#111';
    for (let x = -32; x < 512; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 32); ctx.lineTo(x + 16, 32); ctx.lineTo(x + 32, 0); ctx.lineTo(x + 16, 0); ctx.fill();
    }
  });
  ajouter(new THREE.CylinderGeometry(0.25, 0.27, 0.07, 32, 1, false), [new THREE.MeshStandardMaterial({ map: rayures.texture }), mat.acier, mat.acier], 0, 0.035, 0, bouton);
  ajouter(new THREE.CylinderGeometry(0.2, 0.21, 0.05, 32), mat.laiton, 0, 0.095, 0, bouton);
  const dome = ajouter(new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1), mat.rouge, 0, 0.11, 0, bouton);

  // Le cœur de la machine : un tube de verre avec une lumière bleue, devant un hublot qui montre l'espace
  const galaxie = canvasTexture(512, 512, (ctx) => {
    const fond = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
    fond.addColorStop(0, '#6a5ad8'); fond.addColorStop(0.4, '#2a2470'); fond.addColorStop(1, '#070616');
    ctx.fillStyle = fond; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random()})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
    }
    for (let bras = 0; bras < 3; bras++) {   // les bras de la galaxie
      for (let i = 0; i < 500; i++) {
        const t = i / 500, a = bras * (Math.PI * 2 / 3) + t * 5;
        const r = 10 + t * 200;
        ctx.fillStyle = `rgba(${200 + Math.random() * 55},${150 + Math.random() * 80},255,${0.5 * (1 - t)})`;
        ctx.beginPath();
        ctx.arc(256 + Math.cos(a) * r + (Math.random() - 0.5) * 20, 256 + Math.sin(a) * r + (Math.random() - 0.5) * 20, 1 + Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  // Le hublot est plié pour épouser la paroi ronde : tout plat, ses bords traversaient le mur
  // et l'anneau doré ressortait dehors, à côté de la cheminée
  const DISTANCE_HUBLOT = R - 0.12;
  const courber = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const angle = p.getX(i) / DISTANCE_HUBLOT, rayon = DISTANCE_HUBLOT - p.getZ(i);   // z va vers le centre
      p.setXYZ(i, rayon * Math.sin(angle), p.getY(i), DISTANCE_HUBLOT - rayon * Math.cos(angle));
    }
    geo.computeVertexNormals();
    return geo;
  };
  const hublotEspace = surParoi(new THREE.Group(), THETA_PUPITRE, SOCLE + 2.55, DISTANCE_HUBLOT, true);
  ajouter(courber(new THREE.CircleGeometry(0.55, 40)), new THREE.MeshBasicMaterial({ map: galaxie.texture }), 0, 0, 0, hublotEspace);
  const matAnneauBleu = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, emissive: 0x3a8cff, emissiveIntensity: 2 });
  ajouter(courber(new THREE.TorusGeometry(0.58, 0.025, 8, 48)), matAnneauBleu, 0, 0, 0.01, hublotEspace);
  ajouter(courber(new THREE.TorusGeometry(0.66, 0.05, 8, 48)), mat.laiton, 0, 0, 0.01, hublotEspace);

  const coeur = new THREE.Group();
  coeur.position.copy(surPupitre(0, 1.42));
  groupe.add(coeur);
  const hauteurCoeur = TOP - Y_PUPITRE - 0.05;
  ajouter(new THREE.CylinderGeometry(0.15, 0.16, 0.16, 20), mat.laiton, 0, 0.08, 0, coeur);
  ajouter(new THREE.CylinderGeometry(0.13, 0.13, hauteurCoeur - 0.3, 20, 1, true), mat.verre, 0, 0.16 + (hauteurCoeur - 0.3) / 2, 0, coeur);
  const matCoeur = new THREE.MeshStandardMaterial({ color: 0x6fb8ff, emissive: 0x2f7fff, emissiveIntensity: 1.6 });
  const tige = ajouter(new THREE.CylinderGeometry(0.045, 0.045, hauteurCoeur - 0.3, 12), matCoeur, 0, 0.16 + (hauteurCoeur - 0.3) / 2, 0, coeur);
  for (let i = 0; i < 4; i++) {
    ajouter(new THREE.TorusGeometry(0.13, 0.02, 6, 20).rotateX(Math.PI / 2), i % 2 ? matAnneauBleu : mat.laiton, 0, 0.45 + i * 0.4, 0, coeur);
  }
  ajouter(new THREE.CylinderGeometry(0.2, 0.16, 0.2, 20), mat.laiton, 0, hauteurCoeur - 0.05, 0, coeur);
  const lumiereCoeur = new THREE.PointLight(0x5aa8ff, 2.5, 3, 2);
  lumiereCoeur.position.set(0, 1.0, 0);
  coeur.add(lumiereCoeur);
  // Gros câbles rouge et bleu : ils sortent du haut du cœur et rentrent dans le plafond,
  // en s'écartant vers le milieu de la machine (sans passer devant les cadrans ni les écrans)
  {
    const versCentre = new THREE.Vector3(-coeur.position.x, 0, -coeur.position.z).normalize();
    const cote = new THREE.Vector3(-versCentre.z, 0, versCentre.x);
    const yHaut = TOP - 0.12;
    for (const [angle, couleur] of [[-0.9, 0xc0442a], [-0.3, 0x2a4fc0], [0.3, 0xc0442a], [0.9, 0x2a4fc0]]) {
      const direction = versCentre.clone().multiplyScalar(Math.cos(angle)).addScaledVector(cote, Math.sin(angle));
      const point = (distance, y) => coeur.position.clone().addScaledVector(direction, distance).setY(y);
      const arrivee = point(0.62, TOP - 0.02);
      tube([point(0.17, yHaut), point(0.32, TOP - 0.3), point(0.52, TOP - 0.2), arrivee], 0.04, std(couleur, { roughness: 0.4 }));
      ajouter(new THREE.TorusGeometry(0.055, 0.018, 6, 16).rotateX(Math.PI / 2), mat.laiton, arrivee.x, TOP - 0.03, arrivee.z);
    }
  }

  // Écrans
  function ecran(theta, y, largeur, hauteur, dessin, inclinaison = 0) {
    const tex = canvasTexture(Math.round(largeur * 800), Math.round(hauteur * 800), dessin);
    const face = new THREE.MeshStandardMaterial({ map: tex.texture, emissive: 0xffffff, emissiveMap: tex.texture, emissiveIntensity: 0.9 });
    const support = surParoi(new THREE.Group(), theta, y, R - 0.15, true);
    support.rotateX(inclinaison);
    support.add(new THREE.Mesh(new THREE.BoxGeometry(largeur + 0.06, hauteur + 0.06, 0.05), mat.laiton));
    const vitre = panneau(largeur, hauteur, 0.02, face);
    vitre.position.z = 0.02;
    support.add(vitre);
    face.userData.redessiner = () => { dessin(tex.ctx, tex.canvas.width, tex.canvas.height); tex.texture.needsUpdate = true; };
    return face;
  }
  const fondEcran = (ctx, l, h) => {
    ctx.fillStyle = '#081a2a'; ctx.fillRect(0, 0, l, h);
    ctx.strokeStyle = 'rgba(80,170,255,0.15)'; ctx.lineWidth = 1;
    for (let x = 0; x < l; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(l, y); ctx.stroke(); }
  };
  let anneeActuelle = '1800';
  const ecrans = [
    // « ANNÉE CIBLE 2100 » avec une horloge
    ecran(THETA_PUPITRE + 0.62, SOCLE + 2.2, 0.5, 0.38, (ctx, l, h) => {
      fondEcran(ctx, l, h);
      ctx.fillStyle = '#bfe4ff'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center'; ctx.fillText('ANNÉE CIBLE', l / 2, 34);
      ctx.strokeStyle = '#bfe4ff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(l / 2, h * 0.45, 62, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(l / 2 + Math.sin(a) * 52, h * 0.45 - Math.cos(a) * 52); ctx.lineTo(l / 2 + Math.sin(a) * 60, h * 0.45 - Math.cos(a) * 60); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(l / 2, h * 0.45); ctx.lineTo(l / 2 + 30, h * 0.45 - 20); ctx.moveTo(l / 2, h * 0.45); ctx.lineTo(l / 2 - 8, h * 0.45 - 45); ctx.stroke();
      ctx.font = 'bold 60px Arial'; ctx.fillStyle = '#ffffff'; ctx.fillText('2100', l / 2, h - 28);
    }),
    // Galaxie et liste des années : l'année où l'on se trouve est surlignée
    ecran(THETA_PUPITRE - 0.62, SOCLE + 2.2, 0.5, 0.38, (ctx, l, h) => {
      fondEcran(ctx, l, h);
      ctx.fillStyle = '#e9c47a'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('ANNÉE ACTUELLE', l / 2, 30);
      for (let i = 0; i < 400; i++) {
        const t = i / 400, a = (i % 2) * Math.PI + t * 6, r = 6 + t * 90;
        ctx.fillStyle = `rgba(150,190,255,${1 - t})`;
        ctx.fillRect(l * 0.33 + Math.cos(a) * r, h * 0.58 + Math.sin(a) * r * 0.7, 3, 3);
      }
      const actuelle = parseInt(anneeActuelle, 10);
      [actuelle - 100, actuelle - 50, actuelle, actuelle + 50, actuelle + 100].forEach((annee, i) => {
        const y = 68 + i * 48;
        if (annee === actuelle) { ctx.fillStyle = '#e9c47a'; ctx.fillRect(l - 140, y - 22, 120, 40); ctx.fillStyle = '#081a2a'; }
        else ctx.fillStyle = '#bfe4ff';
        ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center'; ctx.fillText(String(annee), l - 80, y + 9);
      });
    }),
    // Globe orange
    ecran(THETA_PUPITRE + 0.98, SOCLE + 2.85, 0.45, 0.34, (ctx, l, h) => {
      ctx.fillStyle = '#140c04'; ctx.fillRect(0, 0, l, h);
      ctx.strokeStyle = '#ff9a2a'; ctx.lineWidth = 2;
      const cx = l / 2, cy = h / 2, r = h * 0.38;
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(cx, cy, r * Math.cos(i * 0.4), r, 0, 0, Math.PI * 2); ctx.stroke(); }
      for (let i = -3; i <= 3; i++) { const y = cy + r * Math.sin(i * 0.4); ctx.beginPath(); ctx.ellipse(cx, y, r * Math.cos(i * 0.4), 6, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#ff9a2a'; ctx.font = '16px Arial';
      for (let i = 0; i < 6; i++) ctx.fillText('— — — —', 14, 30 + i * 40);
    }, 0.15),
    // Tunnel du temps
    ecran(THETA_PUPITRE - 0.98, SOCLE + 2.85, 0.45, 0.34, (ctx, l, h) => {
      fondEcran(ctx, l, h);
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        ctx.beginPath(); ctx.ellipse(l / 2, 30 + t * (h - 60), 20 + Math.pow(1 - Math.abs(t - 0.5) * 2, 3) * 0 + Math.abs(t - 0.5) * 220, 10, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }, 0.15),
    // Courbe
    ecran(THETA_PUPITRE + 0.5, SOCLE + 1.4, 0.32, 0.2, (ctx, l, h) => {
      fondEcran(ctx, l, h);
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = 0; x <= l; x += 8) ctx.lineTo(x, h * 0.7 - Math.abs(Math.sin(x * 0.03) * Math.cos(x * 0.011)) * h * 0.5);
      ctx.stroke();
    }, -0.3),
    // Carte du monde
    ecran(THETA_PUPITRE - 0.5, SOCLE + 1.4, 0.32, 0.2, (ctx, l, h) => {
      fondEcran(ctx, l, h);
      ctx.fillStyle = '#7fa8c8';
      for (const [x, y, rx, ry] of [[0.2, 0.35, 0.12, 0.15], [0.27, 0.72, 0.06, 0.18], [0.5, 0.3, 0.08, 0.1], [0.53, 0.62, 0.07, 0.17], [0.72, 0.35, 0.16, 0.14], [0.85, 0.75, 0.06, 0.06]]) {
        ctx.beginPath(); ctx.ellipse(x * l, y * h, rx * l, ry * h, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#ff8a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0.5 * l, 0.3 * h); ctx.quadraticCurveTo(0.6 * l, 0.05 * h, 0.75 * l, 0.35 * h); ctx.stroke();
    }, -0.3),
  ];

  const ecranAnnees = ecrans[1];

  // Les quatre petits écrans à vagues (du dessin de Didi)
  for (let i = 0; i < 4; i++) {
    ecrans.push(ecran(THETA_PUPITRE + (i < 2 ? 0.2 + i * 0.13 : -0.2 - (i - 2) * 0.13), SOCLE + 1.15, 0.14, 0.11, (ctx, l, h) => {
      ctx.fillStyle = '#0c2a1c'; ctx.fillRect(0, 0, l, h);
      ctx.strokeStyle = '#5dff9a'; ctx.lineWidth = 5; ctx.beginPath();
      for (let x = 0; x <= l; x += 4) ctx.lineTo(x, h / 2 + Math.sin(x * 0.12 + i) * h * 0.25);
      ctx.stroke();
    }, -0.4));
  }

  // Cadrans à aiguille
  const aiguillesCadrans = [];
  const faceCadran = canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#f6f1e3'; ctx.beginPath(); ctx.arc(64, 64, 64, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48); ctx.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58); ctx.stroke();
    }
  });
  const matCadran = new THREE.MeshStandardMaterial({ map: faceCadran.texture, transparent: true, emissive: 0xffeedd, emissiveMap: faceCadran.texture, emissiveIntensity: 0.3 });
  for (const [dt, y, r] of [[0.3, 1.75, 0.1], [-0.3, 1.75, 0.1], [1.0, 2.15, 0.12], [-1.0, 2.15, 0.12], [0.95, 1.45, 0.09], [-0.95, 1.45, 0.09]]) {
    const support = surParoi(new THREE.Group(), THETA_PUPITRE + dt, SOCLE + y, R - 0.13, true);
    ajouter(new THREE.CircleGeometry(r, 24), matCadran, 0, 0, 0.01, support);
    ajouter(new THREE.TorusGeometry(r, 0.018, 6, 24), mat.laiton, 0, 0, 0.01, support);
    const aiguille = new THREE.Group();
    aiguille.position.z = 0.02;
    support.add(aiguille);
    ajouter(new THREE.BoxGeometry(0.01, r * 0.8, 0.005), mat.trait, 0, r * 0.4, 0, aiguille);
    aiguille.rotation.z = Math.random() * 2 - 1;
    aiguillesCadrans.push(aiguille);
  }

  // Une LED posée sur un petit objet du pupitre
  function ajouterLedDans(parent, couleur, x, y, z, rayon) {
    const m = new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.8, roughness: 0.3 });
    ajouter(new THREE.SphereGeometry(rayon, 10, 8), m, x, y, z, parent);
    leds.push(m);
  }

  // Rangée d'interrupteurs à bascule, chacun avec son voyant (à gauche du gros bouton)
  {
    const support = surParoi(new THREE.Group(), THETA_PUPITRE + 0.45, Y_PUPITRE, 1.12, true);
    ajouter(new THREE.BoxGeometry(0.31, 0.01, 0.13), mat.laiton, 0, 0.005, 0, support);
    ajouter(new THREE.BoxGeometry(0.3, 0.025, 0.12), mat.acier, 0, 0.0125, 0, support);
    const rouge = std(0xc81e1e, { roughness: 0.4 });
    for (let k = 0; k < 4; k++) {
      const x = -0.105 + k * 0.07;
      const levier = new THREE.Group();
      levier.position.set(x, 0.025, 0.01);
      levier.rotation.x = k % 2 ? 0.45 : -0.45;
      support.add(levier);
      ajouter(new THREE.CylinderGeometry(0.007, 0.009, 0.06, 8), mat.laiton, 0, 0.03, 0, levier);
      ajouter(new THREE.SphereGeometry(0.014, 10, 8), k % 2 ? rouge : mat.trait, 0, 0.062, 0, levier);
      ajouterLedDans(support, k % 2 ? 0xff2a2a : 0x22dd44, x, 0.032, -0.04, 0.01);
    }
  }

  // Grosse molette sur un cadran gradué
  const molette = new THREE.Group();
  {
    const support = surParoi(new THREE.Group(), THETA_PUPITRE + 0.75, Y_PUPITRE, 1.0, true);
    ajouter(new THREE.CircleGeometry(0.085, 24).rotateX(-Math.PI / 2), matCadran, 0, 0.004, 0, support);
    ajouter(new THREE.TorusGeometry(0.085, 0.01, 6, 24).rotateX(Math.PI / 2), mat.laiton, 0, 0.005, 0, support);
    molette.position.y = 0.005;
    support.add(molette);
    ajouter(new THREE.CylinderGeometry(0.045, 0.05, 0.045, 20), mat.acier, 0, 0.0225, 0, molette);
    ajouter(new THREE.CylinderGeometry(0.03, 0.035, 0.015, 20), mat.laiton, 0, 0.052, 0, molette);
    ajouter(new THREE.BoxGeometry(0.008, 0.01, 0.07), std(0xffffff), 0, 0.048, 0.035, molette);
  }

  // Petit clavier à 9 touches (à droite du gros bouton)
  {
    const support = surParoi(new THREE.Group(), THETA_PUPITRE - 0.55, Y_PUPITRE, 1.12, true);
    ajouter(new THREE.BoxGeometry(0.18, 0.008, 0.18), mat.laiton, 0, 0.004, 0, support);
    ajouter(new THREE.BoxGeometry(0.17, 0.02, 0.17), mat.acier, 0, 0.01, 0, support);
    const touche = std(0xe8e2d0, { roughness: 0.5 });
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) ajouter(new THREE.BoxGeometry(0.038, 0.018, 0.038), touche, -0.05 + j * 0.05, 0.028, -0.05 + i * 0.05, support);
    }
    ajouterLedDans(support, 0x22dd44, -0.04, 0.025, -0.1, 0.01);
    ajouterLedDans(support, 0xffb020, 0, 0.025, -0.1, 0.01);
    ajouterLedDans(support, 0xff2a2a, 0.04, 0.025, -0.1, 0.01);
  }

  // Tuyaux rouge, bleu, vert (du dessin de Didi) : ils partent du pupitre, rentrent dans la paroi
  // et ressortent de l'autre côté, à l'extérieur de la machine, avant de plonger dans le sol
  couleursCables.forEach((materiau, i) => {
    const t = -0.72 - i * 0.08;
    const theta = THETA_PUPITRE + t;
    const yMur = Y_PUPITRE + 0.26;
    const base = surPupitre(t, 1.3);
    tube([base, surPupitre(t, 1.3, 0.13), surPupitre(t, 1.38, 0.23), surCorps(theta, yMur, 1.5), surCorps(theta, yMur, R + 0.02)], 0.032, materiau);
    ajouter(new THREE.TorusGeometry(0.045, 0.014, 6, 14).rotateX(Math.PI / 2), mat.laiton, base.x, base.y + 0.01, base.z);
    surParoi(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 14), mat.laiton), theta, yMur, R - 0.1, true);
    // Dehors
    tube([surCorps(theta, yMur, R - 0.05), surCorps(theta, yMur, R + 0.18), surCorps(theta, yMur - 0.25, R + 0.3),
      surCorps(theta, SOCLE + 0.3, R + 0.34), surCorps(theta, -0.05, R + 0.36)], 0.032, materiau);
    surParoi(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 14), mat.laiton), theta, yMur, R + 0.01);
  });

  // Tubes de verre remplis de liquide lumineux (orange, bleu, vert)
  const liquides = [];
  [0xff8a20, 0x3a9bff, 0x3aff7a].forEach((couleur, i) => {
    const p = surPupitre(0.8 + i * 0.07, 1.4);
    ajouter(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 16, 1, true), mat.verre, p.x, p.y + 0.17, p.z);
    const m = new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 1.5, transparent: true, opacity: 0.85 });
    ajouter(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 16), m, p.x, p.y + 0.13, p.z);
    ajouter(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 16), mat.laiton, p.x, p.y + 0.025, p.z);
    ajouter(new THREE.CylinderGeometry(0.03, 0.06, 0.06, 16), mat.laiton, p.x, p.y + 0.35, p.z);
    liquides.push(m);
  });

  // Fiche de notes (du dessin de Didi)
  const fiche = canvasTexture(256, 160, (ctx) => {
    ctx.fillStyle = '#fffdf3'; ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    for (let y = 35; y < 150; y += 28) {
      ctx.beginPath();
      for (let x = 20; x < 236; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.2 + y) * 4);
      ctx.stroke();
    }
  });
  const ficheMesh = ajouter(new THREE.PlaneGeometry(0.26, 0.16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: fiche.texture }));
  ficheMesh.position.copy(surPupitre(-0.38, 0.9, 0.005));
  ficheMesh.rotation.y = THETA_PUPITRE - 0.38 + Math.PI;

  // Plein de petits boutons, voyants et molettes partout sur le pupitre
  {
    const occupes = [
      [0, 1.0, 0.3], [0, 1.42, 0.2],                      // gros bouton et cœur
      [-0.38, 0.9, 0.16], [-0.55, 1.12, 0.13],            // fiche et clavier
      [-0.72, 1.32, 0.08], [-0.8, 1.32, 0.08], [-0.88, 1.32, 0.08], [-0.8, 1.48, 0.12],   // tuyaux
      [0.45, 1.12, 0.17], [0.75, 1.0, 0.11],              // interrupteurs et molette
      [0.87, 1.4, 0.14], [0.6, 0.82, 0.08],               // tubes lumineux et petites LED
    ];
    const libre = (t, r, taille) => occupes.every(([t2, r2, d]) => {
      const a = surPupitre(t, r), b = surPupitre(t2, r2);
      return a.distanceTo(b) > d + taille;
    });
    const couleurs = [0xff2a2a, 0x22dd44, 0x2a7bff, 0xffb020, 0xff2a2a, 0x2a7bff];
    let graine = 7;
    const hasard = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
    for (let essai = 0, n = 0; essai < 400 && n < 45; essai++) {
      const t = (hasard() - 0.5) * (ARC - 0.15);
      const r = RINT + 0.07 + hasard() * (REXT - RINT - 0.1);
      const taille = 0.03 + hasard() * 0.03;
      if (!libre(t, r, taille + 0.02)) continue;
      occupes.push([t, r, taille]);
      const p = surPupitre(t, r);
      const genre = hasard();
      if (genre < 0.45) ajouterLed(couleurs[n % couleurs.length], p, taille, 'poussoir');
      else if (genre < 0.75) {
        ajouter(new THREE.CylinderGeometry(taille * 0.7, taille * 0.8, taille * 1.6, 12), mat.acier, p.x, p.y + taille * 0.8, p.z);
        ajouter(new THREE.CylinderGeometry(taille * 0.3, taille * 0.3, taille * 0.4, 8), mat.laiton, p.x, p.y + taille * 1.7, p.z);
      } else {
        ajouter(new THREE.CylinderGeometry(taille * 1.2, taille * 1.2, 0.015, 16), mat.laiton, p.x, p.y + 0.008, p.z);
        ajouterLed(couleurs[(n + 3) % couleurs.length], new THREE.Vector3(p.x, p.y + 0.02, p.z), taille * 0.7);
      }
      n++;
    }
    // Les trois petites LED magenta, jaune et violette (du dessin de Didi)
    [0xff33cc, 0xffdd22, 0x9933ff].forEach((c, i) => ajouterLed(c, surPupitre(0.55 + i * 0.05, 0.82, 0.02), 0.02));
  }

  // =====================================================================
  //  ANIMATIONS
  // =====================================================================
  let temps = 0, minuteurLed = 0;
  const couleurLumiere = new THREE.Color();
  const blancChaud = new THREE.Color(0xffc98a);

  function animer(dt, intensite) {
    temps += dt;

    // Fumée
    for (const f of fumees) {
      f.age += dt * (0.25 + intensite * 0.6);
      if (f.age > 1) f.age -= 1;
      const t = f.age;
      f.sprite.position.set(
        sortieFumee.x + Math.sin(f.derive + t * 3) * 0.25 * t - t * 0.4,
        sortieFumee.y + t * 2.8,
        sortieFumee.z + Math.cos(f.derive + t * 2) * 0.25 * t);
      const taille = 0.3 + t * (1.4 + intensite);
      f.sprite.scale.set(taille, taille, taille);
      f.sprite.material.opacity = (1 - t) * Math.min(1, t * 6) * (0.45 + intensite * 0.4);
    }

    // LED : elles brillent doucement, et clignotent dans tous les sens pendant le voyage
    minuteurLed -= dt;
    if (minuteurLed <= 0) {
      minuteurLed = intensite > 0.05 ? 0.08 : 0.5;
      leds.forEach((m, i) => {
        if (intensite > 0.05) m.emissiveIntensity = Math.random() < 0.5 ? 0.6 + 3 * intensite : 0.05;
        else m.emissiveIntensity = 0.7 + 0.5 * Math.sin(temps * 2 + i * 1.7);
      });
      ecrans.forEach((m) => { m.emissiveIntensity = intensite > 0.05 ? 0.3 + Math.random() * 1.5 : 0.9; });
    }
    liquides.forEach((m, i) => { m.emissiveIntensity = 1.2 + 0.4 * Math.sin(temps * 3 + i) + intensite * 2 * Math.random(); });

    // Lumières qui changent de couleur pendant le voyage
    if (intensite > 0.02) {
      couleurLumiere.setHSL((temps * 1.3) % 1, 1, 0.55);
      lumiere.color.copy(couleurLumiere).lerp(blancChaud, 1 - intensite);
      lumiere.intensity = 5 + intensite * (22 + 16 * Math.sin(temps * 25));
    } else {
      lumiere.color.copy(blancChaud);
      lumiere.intensity = 5;
    }
    lumiereCoeur.intensity = 2.5 + intensite * (10 + 8 * Math.sin(temps * 30)) + 0.5 * Math.sin(temps * 4);
    matCoeur.emissiveIntensity = 1.6 + intensite * 4 * Math.random();
    tige.scale.x = tige.scale.z = 1 + intensite * Math.random() * 0.8;

    // Engrenages, aiguilles et sablier
    for (const e of engrenages) e.mesh.rotation.z += dt * e.vitesse * (0.05 + intensite * 2);
    aiguilleMinutes.rotation.z -= dt * (0.1 + intensite * 25);
    aiguilleHeures.rotation.z -= dt * (0.01 + intensite * 2);
    aiguillesCadrans.forEach((a, i) => { a.rotation.z = Math.sin(temps * (0.5 + intensite * 12) + i) * (0.6 + intensite); });
    sablier.rotation.y += dt * intensite * 5;
    molette.rotation.y += dt * intensite * 4;
  }

  // L'année affichée au-dessus des portes
  function changerEpoque(annee) {
    anneeActuelle = annee;
    ecranAnnees.userData.redessiner();
    const { canvas, ctx, texture } = plaqueAnnee;
    ctx.fillStyle = '#f6f1e3'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
    texteCentre(ctx, [annee], canvas.width, canvas.height, 120, '#1a1a1a');
    texture.needsUpdate = true;
  }

  return {
    groupe,
    rayon: R + 0.2,
    hauteurPlancher: SOCLE + 0.01,                        // le plancher de la machine est un peu plus haut que le sol
    positionCheminee,                                     // pour les collisions
    pointDevant: new THREE.Vector3(0, 0, R + 0.9),         // devant la porte d'entrée
    pointDerriere: new THREE.Vector3(0, 0, -R - 0.9),      // devant la porte de sortie
    pointInterieur: new THREE.Vector3(0.15, 0, 0),         // le milieu du plancher, dedans
    yeuxInterieur: new THREE.Vector3(0.45, SOCLE + 1.65, 0),
    lacetInterieur: Math.PI / 2,                          // dedans, on regarde vers le pupitre (-x)
    ouvrirPorte(numero, t) { portes[numero].rotation.y = t * 1.75; },   // 0 = entrée, 1 = sortie
    appuyerBouton(t) { dome.position.y = 0.11 - 0.06 * t; },
    animer,
    changerEpoque,
  };
}
