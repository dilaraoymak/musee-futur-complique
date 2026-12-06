// =====================================================================
//  LA DÉCORATION DU MUSÉE
// =====================================================================
// Ce qui rend les salles plus jolies, sans être des expositions : les boiseries en bas des murs, une
// moulure plus haut, les banquettes, les poteaux à cordon devant les tableaux, les appliques, les
// bannières, et (avec les modèles 3D de js/modeles-decor.js) les plantes et les lustres.
// Tout est placé dans index.html (section « LA DÉCORATION ») ; ici, seulement la façon de les fabriquer.
//
// creerMateriauxDecor(THREE, { images, reflets }) : les matières (bois foncé, cuir, laiton, velours...).
//   images : IMAGES_JEU (le bois et le cuir viennent de Poly Haven, licence CC0).
//
// creerBoiseries(THREE, outils, materiaux, murs, reglages) : les boiseries (bois foncé, avec des panneaux)
//   en bas des murs, et une moulure claire plus haut. Tout est assemblé en deux objets.
//   murs : [{ ax, az, bx, bz (la face du mur, d'un bout à l'autre), cx, cz (un point de la salle, pour
//          savoir de quel côté est la salle), trous: [{ x, z, demi, haut }] }]
//          trous : là où on ne met rien (une porte, une vitrine...) : le milieu (x, z) et la demi-largeur ;
//          haut : true si la moulure du haut doit aussi s'arrêter là.
//   reglages : { hauteur (des boiseries), hauteurMoulure, moulure (la matière de la moulure) }
//   Renvoie { boiseries, moulures } (deux objets, à mettre dans le groupe de la zone).
//
// creerBanquette(THREE, materiaux, { longueur, profondeur }) : une banquette de musée sans dossier
//   (un coussin de cuir capitonné sur un pied en bois foncé). Posée au sol, sa longueur le long des x.
//
// creerPoteauxCordon(THREE, materiaux, points) : des poteaux en laiton, reliés par un cordon de velours
//   rouge qui pend un peu. points : [[x, z], ...] (au sol).
//
// creerApplique(THREE, materiaux) : une applique en laiton avec un petit abat-jour qui brille. Le dos est
//   contre le mur, en z = 0, tournée vers les z positifs ; son point d'accroche est en (0, 0, 0).
//
// creerBanniere(THREE, materiaux, { largeur, hauteur, lignes }) : une bannière de velours rouge, pendue à
//   une tringle en laiton. Le haut de la tringle est en y = 0 ; elle descend vers les y négatifs, tournée
//   vers les z positifs, le dos à 0,12 m du mur (en z = 0). lignes : [{ texte, taille, style }] (de haut
//   en bas ; taille en part de la largeur ; style : 'titre', 'periode', 'nom').
//
// creerOmbre(THREE, largeur, profondeur, force) : une ombre douce, posée au sol (les objets ne
//   « flottent » pas).
//
// preparerModeleDecor(THREE, gltf, reflets) : prépare un modèle 3D chargé (plante, lustre) : pas de
//   brume, des reflets pour le métal, les abat-jour qui brillent, le verre simplifié.

function creerMateriauxDecor(THREE, { images = {}, reflets = null } = {}) {
  const chargeur = new THREE.TextureLoader();
  const texture = (nom, couleurs = true) => {
    if (!images[nom]) return null;
    const t = chargeur.load(images[nom]);
    if (couleurs) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const bois = new THREE.MeshStandardMaterial({
    color: images['bois-fonce'] ? 0xffffff : 0x4a2c1c, map: texture('bois-fonce'),
    normalMap: texture('bois-fonce-relief', false), normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.5, metalness: 0, envMap: reflets, envMapIntensity: 0.25, fog: false,
  });
  const cuirCouleur = texture('cuir-brun'), cuirRelief = texture('cuir-brun-relief', false);
  for (const t of [cuirCouleur, cuirRelief]) if (t) t.repeat.set(2.4, 1.2);
  const cuir = new THREE.MeshStandardMaterial({
    color: cuirCouleur ? 0x8f6f5c : 0x5a3320, map: cuirCouleur, normalMap: cuirRelief,     // (un peu plus foncé que l'image)
    roughness: 0.55, metalness: 0, envMap: reflets, envMapIntensity: 0.35, fog: false,
  });
  // Le bois du bureau d'accueil : le même bois, mais bien plus foncé que le parquet, et ciré (il brille un peu)
  const boisTresFonce = bois.clone();
  boisTresFonce.color = new THREE.Color(0x5b4a44);
  boisTresFonce.roughness = 0.42;
  boisTresFonce.envMapIntensity = 0.25;
  const mat = (reglages) => new THREE.MeshStandardMaterial({ fog: false, ...reglages });
  return {
    bois,
    boisTresFonce,
    cuir,
    // Les fenêtres : le verre dépoli (on ne voit pas dehors, il brille de la lumière du jour), les petits
    // bois blancs, le voilage et les rideaux de velours
    vitre: mat({ color: 0xeef1f0, emissive: 0xf0ece2, emissiveIntensity: 0.55, roughness: 0.4 }),
    chassis: mat({ color: 0xf1ede4, roughness: 0.6 }),
    voilage: mat({ color: 0xf7f3ea, emissive: 0xfff6e8, emissiveIntensity: 0.32, transparent: true, opacity: 0.62,
                   roughness: 0.95, side: THREE.DoubleSide, depthWrite: false }),
    // (avec l'image du velours de Poly Haven, si elle est là : images/velours-rouge*)
    rideau: (() => {
      const couleur = texture('velours-rouge'), relief = texture('velours-rouge-relief', false);
      for (const t of [couleur, relief]) if (t) t.repeat.set(3, 6);
      return mat({ color: couleur ? 0x8c3c38 : 0x5e1416, map: couleur, normalMap: relief, roughness: 0.82,
                   side: THREE.DoubleSide });
    })(),
    // Le marbre blanc du bureau d'accueil (images/marbre-blanc*, d'ambientCG, CC0) ; sans l'image, le
    // bureau dessine lui-même un marbre (textureMarbreDecor). 1 répétition = 1,3 m.
    marbre: images['marbre-blanc'] ? (() => {
      const couleur = texture('marbre-blanc'), relief = texture('marbre-blanc-relief', false), rugosite = texture('marbre-blanc-rugosite', false);
      for (const t of [couleur, relief, rugosite]) if (t) t.repeat.set(1 / 1.3, 1 / 1.3);
      return mat({ map: couleur, normalMap: relief, normalScale: new THREE.Vector2(0.4, 0.4), roughnessMap: rugosite,
                   roughness: rugosite ? 0.6 : 0.12, envMap: reflets, envMapIntensity: 0.6 });
    })() : null,
    // Le bureau : sa plinthe noire, et les objets de bureau
    noir: mat({ color: 0x161312, roughness: 0.55 }),
    plastiqueNoir: mat({ color: 0x1c1c1f, roughness: 0.4 }),
    plastiqueGris: mat({ color: 0x55565c, roughness: 0.5 }),
    chrome: mat({ color: 0xdedede, metalness: 1, roughness: 0.18, envMap: reflets, envMapIntensity: 1.2 }),
    papier: mat({ color: 0xf4f1ea, roughness: 0.9 }),
    blanc: mat({ color: 0xf2f0ec, roughness: 0.3 }),
    verreVert: mat({ color: 0x1f5c3c, emissive: 0x0f3a22, emissiveIntensity: 0.6, roughness: 0.15,
                     envMap: reflets, envMapIntensity: 0.8 }),
    boutonCuir: new THREE.MeshStandardMaterial({ color: 0x2a160c, roughness: 0.4, fog: false }),
    laiton: new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.28,
                                             envMap: reflets, envMapIntensity: 1.1, fog: false }),
    velours: new THREE.MeshStandardMaterial({ color: 0x7a1a17, roughness: 0.85, metalness: 0, fog: false }),
    abatJour: new THREE.MeshStandardMaterial({ color: 0xf3e6cc, emissive: 0xffd49a, emissiveIntensity: 0.85,
                                               roughness: 0.8, side: THREE.DoubleSide, fog: false }),
    ampoule: new THREE.MeshBasicMaterial({ color: 0xffe7bd, toneMapped: false, fog: false }),
    reflets,
  };
}

// Une boîte (largeur le long de x, hauteur, profondeur le long de z) dont l'image du bois garde partout
// la même taille (1 répétition = « echelle » mètres), au lieu d'être étirée sur chaque face.
function boiteDecor(THREE, x1, x2, y1, y2, z1, z2, echelle = 1.2) {
  const w = x2 - x1, h = y2 - y1, d = z2 - z1;
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  // Les 6 faces, dans l'ordre de Three.js : +x, -x, +y, -y, +z, -z (4 sommets chacune)
  const tailles = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const decalage = (x1 * 0.37 + y1 * 0.21) % 1;
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, decalage + uv.getX(i) * tailles[f][0] / echelle, uv.getY(i) * tailles[f][1] / echelle);
    }
  }
  geo.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  return geo;
}

function creerBoiseries(THREE, outils, materiaux, murs, reglages = {}) {
  const { mergeGeometries } = outils;
  const H = reglages.hauteur ?? 0.68;              // le haut des boiseries
  const HM = reglages.hauteurMoulure ?? 4.9;       // le bas de la moulure du haut
  const pieces = [], piecesMoulure = [];
  const matrice = new THREE.Matrix4();

  murs.forEach((mur, numero) => {
    let { ax, az, bx, bz } = mur;
    // La salle doit être à gauche quand on va de A vers B (comme ça, z local = vers la salle)
    if ((bx - ax) * (mur.cz - az) - (bz - az) * (mur.cx - ax) < 0) [ax, az, bx, bz] = [bx, bz, ax, az];
    const longueur = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / longueur, uz = (bz - az) / longueur;
    const angle = Math.atan2(-uz, ux);
    matrice.makeRotationY(angle).setPosition(ax, 0, az);
    // Les trous, le long du mur
    const trous = (mur.trous || []).map((t) => {
      const u = (t.x - ax) * ux + (t.z - az) * uz;
      return { u1: u - t.demi, u2: u + t.demi, haut: !!t.haut };
    });
    const morceaux = (pourLeHaut) => {
      const liste = trous.filter((t) => !pourLeHaut || t.haut).sort((p, q) => p.u1 - q.u1);
      const res = [];
      let s = 0;
      for (const t of liste) { if (t.u1 > s) res.push([s, t.u1]); s = Math.max(s, t.u2); }
      if (longueur > s) res.push([s, longueur]);
      return res.filter(([a, b]) => b - a > 0.3);
    };
    // Un tout petit décalage d'un mur à l'autre : dans les coins, les dessus ne se mélangent pas
    const dy = (numero % 2) * 0.002;

    // --- Les boiseries ---
    const geos = [];
    for (const [s, e] of morceaux(false)) {
      geos.push(boiteDecor(THREE, s, e, 0, 0.14 + dy, 0, 0.1));                  // la plinthe en bois
      geos.push(boiteDecor(THREE, s, e, 0.14, H - 0.08, 0, 0.065));              // le fond des panneaux
      geos.push(boiteDecor(THREE, s, e, H - 0.08, H + dy, 0, 0.11));             // la cimaise (le haut)
      geos.push(boiteDecor(THREE, s, e, H - 0.1, H - 0.08, 0, 0.088));           // son petit rebord
      // Les panneaux : des cadres en relief, d'environ 1,1 m
      const n = Math.max(1, Math.round((e - s - 0.1) / 1.1));
      const pas = (e - s - 0.1) / n;
      const y1 = 0.22, y2 = H - 0.16;
      for (let k = 0; k < n; k++) {
        const a = s + 0.05 + k * pas + 0.06, b = a + pas - 0.12;
        if (b - a < 0.15) continue;
        geos.push(boiteDecor(THREE, a, b, y1, y1 + 0.035, 0.065, 0.082));
        geos.push(boiteDecor(THREE, a, b, y2 - 0.035, y2, 0.065, 0.082));
        geos.push(boiteDecor(THREE, a, a + 0.035, y1 + 0.035, y2 - 0.035, 0.065, 0.082));
        geos.push(boiteDecor(THREE, b - 0.035, b, y1 + 0.035, y2 - 0.035, 0.065, 0.082));
      }
    }
    for (const g of geos) pieces.push(g.applyMatrix4(matrice));

    // --- La moulure du haut (claire, comme les autres moulures du musée) ---
    for (const [s, e] of morceaux(true)) {
      piecesMoulure.push(boiteDecor(THREE, s, e, HM + 0.04, HM + 0.16 + dy, 0, 0.08).applyMatrix4(matrice));
      piecesMoulure.push(boiteDecor(THREE, s, e, HM, HM + 0.04, 0, 0.05).applyMatrix4(matrice));
    }
  });

  return {
    boiseries: pieces.length ? new THREE.Mesh(mergeGeometries(pieces), materiaux.bois) : new THREE.Group(),
    moulures: piecesMoulure.length && reglages.moulure
      ? new THREE.Mesh(mergeGeometries(piecesMoulure), reglages.moulure) : new THREE.Group(),
  };
}

function creerBanquette(THREE, materiaux, { longueur = 1.8, profondeur = 0.52 } = {}) {
  const groupe = new THREE.Group();
  const L = longueur, P = profondeur;
  const bois = (x1, x2, y1, y2, z1, z2) => groupe.add(new THREE.Mesh(boiteDecor(THREE, x1, x2, y1, y2, z1, z2, 0.8), materiaux.bois));
  // Deux pieds pleins, une traverse entre eux, et le cadre sous le coussin
  for (const s of [-1, 1]) {
    bois(s * (L / 2 - 0.2) - 0.045, s * (L / 2 - 0.2) + 0.045, 0, 0.33, -P / 2 + 0.05, P / 2 - 0.05);
    bois(s * (L / 2 - 0.2) - 0.06, s * (L / 2 - 0.2) + 0.06, 0, 0.03, -P / 2 + 0.03, P / 2 - 0.03);   // le pied s'élargit en bas
  }
  bois(-L / 2 + 0.25, L / 2 - 0.25, 0.12, 0.18, -0.03, 0.03);
  bois(-L / 2, L / 2, 0.33, 0.39, -P / 2, P / 2);
  // Le coussin de cuir, arrondi, avec des boutons (capitonné)
  const coussinGeo = new THREE.BoxGeometry(L - 0.03, 0.11, P - 0.03, 24, 2, 8);
  {
    // On arrondit les bords du coussin (un peu bombé au milieu)
    const p = coussinGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const bx = Math.abs(x) / ((L - 0.03) / 2), bz = Math.abs(z) / ((P - 0.03) / 2);
      const bord = Math.max(bx ** 6, bz ** 4);
      if (y > 0) p.setY(i, y + 0.018 * (1 - bord) - 0.03 * bord);
      p.setX(i, x * (1 - 0.01 * bord));
      p.setZ(i, z * (1 - 0.03 * (y > 0 ? bord : 0)));
    }
    coussinGeo.computeVertexNormals();
  }
  const coussin = new THREE.Mesh(coussinGeo, materiaux.cuir);
  coussin.position.y = 0.39 + 0.055;
  groupe.add(coussin);
  const geoBouton = new THREE.SphereGeometry(0.012, 8, 6);
  for (let i = 0; i < 6; i++) {
    for (const z of [-P / 5, P / 5]) {
      const b = new THREE.Mesh(geoBouton, materiaux.boutonCuir);
      b.position.set(-L / 2 + (i + 0.5 + (z > 0 ? 0.5 : 0)) * (L - 0.15) / 6.5 + 0.04, 0.39 + 0.11 + 0.012, z);
      b.scale.y = 0.5;
      groupe.add(b);
    }
  }
  groupe.add(creerOmbre(THREE, L + 0.35, P + 0.35, 0.55));
  return groupe;
}

function creerPoteauxCordon(THREE, materiaux, points) {
  const groupe = new THREE.Group();
  const yAccroche = 0.86;
  const geoSocle = new THREE.CylinderGeometry(0.13, 0.16, 0.035, 32);
  const geoMat = new THREE.CylinderGeometry(0.021, 0.021, 0.9, 16);
  const geoBague = new THREE.TorusGeometry(0.03, 0.009, 8, 20).rotateX(Math.PI / 2);
  const geoBoule = new THREE.SphereGeometry(0.042, 20, 14);
  for (const [x, z] of points) {
    const socle = new THREE.Mesh(geoSocle, materiaux.laiton);
    socle.position.set(x, 0.0175, z);
    const mat = new THREE.Mesh(geoMat, materiaux.laiton);
    mat.position.set(x, 0.035 + 0.45, z);
    const bague = new THREE.Mesh(geoBague, materiaux.laiton);
    bague.position.set(x, yAccroche, z);
    const boule = new THREE.Mesh(geoBoule, materiaux.laiton);
    boule.position.set(x, 0.96, z);
    groupe.add(socle, mat, bague, boule);
    const ombre = creerOmbre(THREE, 0.5, 0.5, 0.45);
    ombre.position.set(x, 0, z);
    groupe.add(ombre);
  }
  // Le cordon : il pend entre deux poteaux (une courbe qui descend de 13 cm au milieu)
  for (let k = 0; k + 1 < points.length; k++) {
    const [x1, z1] = points[k], [x2, z2] = points[k + 1];
    const d = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / d, uz = (z2 - z1) / d;
    const a = new THREE.Vector3(x1 + ux * 0.035, yAccroche, z1 + uz * 0.035);
    const b = new THREE.Vector3(x2 - ux * 0.035, yAccroche, z2 - uz * 0.035);
    const milieu = a.clone().add(b).multiplyScalar(0.5);
    milieu.y -= 0.26;          // le point de contrôle : la courbe passe à mi-chemin, 13 cm plus bas
    const courbe = new THREE.QuadraticBezierCurve3(a, milieu, b);
    groupe.add(new THREE.Mesh(new THREE.TubeGeometry(courbe, 32, 0.019, 10), materiaux.velours));
    // Les petits crochets en laiton au bout du cordon
    for (const [p, s] of [[a, 1], [b, -1]]) {
      const crochet = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 12).rotateZ(Math.PI / 2), materiaux.laiton);
      crochet.position.set(p.x + s * ux * 0.03, p.y - 0.004, p.z + s * uz * 0.03);
      crochet.rotation.y = Math.atan2(-uz, ux);
      groupe.add(crochet);
    }
  }
  return groupe;
}

function creerApplique(THREE, materiaux) {
  const groupe = new THREE.Group();
  // La plaque contre le mur
  const plaque = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.025, 24).rotateX(Math.PI / 2), materiaux.laiton);
  plaque.position.z = 0.0125;
  plaque.scale.y = 1.6;
  groupe.add(plaque);
  // Le bras : il part du mur, descend un peu puis remonte (une courbe en S)
  const bras = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(0, -0.05, 0.12), new THREE.Vector3(0, 0.02, 0.24),
    new THREE.Vector3(0, 0.12, 0.28),
  ]);
  groupe.add(new THREE.Mesh(new THREE.TubeGeometry(bras, 24, 0.013, 8), materiaux.laiton));
  // La coupelle, la petite bougie (l'ampoule) et l'abat-jour
  const coupelle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.025, 0.03, 20), materiaux.laiton);
  coupelle.position.set(0, 0.135, 0.28);
  groupe.add(coupelle);
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), materiaux.ampoule);
  ampoule.position.set(0, 0.2, 0.28);
  ampoule.scale.y = 1.4;
  groupe.add(ampoule);
  const abatJour = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.115, 0.17, 28, 1, true), materiaux.abatJour);
  abatJour.position.set(0, 0.24, 0.28);
  groupe.add(abatJour);
  for (const y of [0.155, 0.325]) {          // deux fins anneaux de laiton au bord de l'abat-jour
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(y < 0.2 ? 0.115 : 0.065, 0.004, 6, 32).rotateX(Math.PI / 2), materiaux.laiton);
    anneau.position.set(0, y, 0.28);
    groupe.add(anneau);
  }
  return groupe;
}

function creerBanniere(THREE, materiaux, { largeur = 1.1, hauteur = 1.7, lignes = [] } = {}) {
  const groupe = new THREE.Group();
  const W = largeur, H = hauteur, pointe = 0.28, ecart = 0.12;
  // La tringle, ses deux boules au bout et ses deux supports vers le mur
  const tringle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, W + 0.26, 16).rotateZ(Math.PI / 2), materiaux.laiton);
  tringle.position.set(0, -0.02, ecart);
  groupe.add(tringle);
  for (const s of [-1, 1]) {
    const boule = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), materiaux.laiton);
    boule.position.set(s * (W / 2 + 0.15), -0.02, ecart);
    const support = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, ecart, 8).rotateX(Math.PI / 2), materiaux.laiton);
    support.position.set(s * (W / 2 - 0.05), -0.02, ecart / 2);
    const rosace = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16).rotateX(Math.PI / 2), materiaux.laiton);
    rosace.position.set(s * (W / 2 - 0.05), -0.02, 0.006);
    groupe.add(boule, support, rosace);
  }
  // L'image du tissu : velours rouge, bordure dorée, et le texte
  const cw = 512, ch = Math.round(512 * H / W);
  const canvas = document.createElement('canvas');
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const fond = ctx.createLinearGradient(0, 0, cw, 0);
  fond.addColorStop(0, '#521512'); fond.addColorStop(0.5, '#6e1d18'); fond.addColorStop(1, '#521512');
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 6000; i++) {          // le grain du velours
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,200,180,0.035)';
    ctx.fillRect(Math.random() * cw, Math.random() * ch, 2, 2);
  }
  const or = '#d2ab55';
  ctx.strokeStyle = or;
  // Deux bordures (elles suivent la pointe du bas, puisque le tissu y est resserré)
  ctx.lineWidth = 7; ctx.strokeRect(14, 14, cw - 28, ch - 28);
  ctx.lineWidth = 2; ctx.strokeRect(32, 32, cw - 64, ch - 64);
  // Le texte, au milieu, dans la partie droite du tissu (au-dessus de la pointe)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = or;
  let y = ch * 0.14;
  for (const ligne of lignes) {
    const taille = Math.round(cw * (ligne.taille || 0.08));
    const police = ligne.style === 'nom' ? `italic ${taille}px Georgia, "Times New Roman", serif`
                                         : `${taille}px Georgia, "Times New Roman", serif`;
    ctx.font = police;
    if (ligne.style === 'trait') {          // un trait avec un petit losange au milieu
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cw * 0.22, y); ctx.lineTo(cw * 0.44, y); ctx.moveTo(cw * 0.56, y); ctx.lineTo(cw * 0.78, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cw / 2, y - 12); ctx.lineTo(cw / 2 + 12, y); ctx.lineTo(cw / 2, y + 12); ctx.lineTo(cw / 2 - 12, y); ctx.closePath(); ctx.fill();
      y += cw * 0.09;
      continue;
    }
    // Le texte rapetisse s'il est trop large
    let largeurTexte = ctx.measureText(ligne.texte).width;
    if (largeurTexte > cw * 0.78) {
      ctx.font = police.replace(`${taille}px`, `${Math.floor(taille * cw * 0.78 / largeurTexte)}px`);
    }
    if (ligne.style === 'titre') {          // lettres espacées
      const lettres = ligne.texte.split('');
      const espace = taille * 0.25;
      const total = lettres.reduce((s, l) => s + ctx.measureText(l).width + espace, -espace);
      let x = (cw - total) / 2;
      ctx.textAlign = 'left';
      for (const l of lettres) { ctx.fillText(l, x, y); x += ctx.measureText(l).width + espace; }
      ctx.textAlign = 'center';
    } else {
      ctx.fillText(ligne.texte, cw / 2, y);
    }
    y += taille * (ligne.style === 'periode' ? 1.25 : 1.45);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  // Le tissu : une grille, resserrée en pointe tout en bas, avec de légers plis
  const geo = new THREE.PlaneGeometry(W, H, 16, 24);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), yy = p.getY(i) - H / 2;      // de 0 (en haut) à -H (en bas)
    const dansLaPointe = Math.min(1, Math.max(0, (-yy - (H - pointe)) / pointe));
    const pli = 0.012 * Math.sin(x / W * Math.PI * 4) * (0.4 + 0.6 * (-yy / H));
    p.setXYZ(i, x * (1 - dansLaPointe), yy, ecart + pli);
  }
  geo.computeVertexNormals();
  const tissu = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: texture, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, fog: false,
  }));
  tissu.position.y = -0.04;
  groupe.add(tissu);
  return groupe;
}

// Assemble tous les morceaux d'un groupe qui ont la même matière en un seul objet : la carte graphique
// dessine alors une salle entière de décoration en une dizaine de fois, au lieu de plus de cent (chaque
// bouton de banquette, chaque poteau, chaque applique...). Le groupe ne doit plus bouger ensuite.
function fusionnerParMatiere(THREE, mergeGeometries, groupe) {
  groupe.updateMatrixWorld(true);
  const parMatiere = new Map(), gardes = [];
  groupe.traverse((o) => {
    if (!o.isMesh) return;
    // Ceux qu'on ne peut pas assembler (plusieurs matières, ou les sommets en nombres entiers des modèles
    // 3D) sont gardés tels quels, à leur place
    if (Array.isArray(o.material) || !(o.geometry.attributes.position.array instanceof Float32Array)) {
      const copie = o.clone();
      o.matrixWorld.decompose(copie.position, copie.quaternion, copie.scale);
      gardes.push(copie);
      return;
    }
    const geo = o.geometry.clone();
    for (const nom of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(nom)) geo.deleteAttribute(nom);
    geo.applyMatrix4(o.matrixWorld);
    if (!parMatiere.has(o.material)) parMatiere.set(o.material, { liste: [], ordre: o.renderOrder });
    parMatiere.get(o.material).liste.push(geo.index ? geo : geo.setIndex([...Array(geo.attributes.position.count).keys()]));
  });
  const resultat = new THREE.Group();
  for (const copie of gardes) resultat.add(copie);
  for (const [matiere, { liste, ordre }] of parMatiere) {
    const fusion = new THREE.Mesh(mergeGeometries(liste), matiere);
    fusion.renderOrder = ordre;
    resultat.add(fusion);
  }
  return resultat;
}

// Une ombre douce, posée au sol (un dégradé sombre, transparent sur les bords). Les ombres de même force
// ont la même matière (pour pouvoir être assemblées).
let imageOmbreDecor = null;
const matieresOmbreDecor = {};
function creerOmbre(THREE, largeur, profondeur, force = 0.5) {
  if (!imageOmbreDecor) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    imageOmbreDecor = new THREE.CanvasTexture(canvas);
  }
  if (!matieresOmbreDecor[force]) {
    matieresOmbreDecor[force] = new THREE.MeshBasicMaterial({ map: imageOmbreDecor, transparent: true, opacity: force,
                                                              depthWrite: false, color: 0x000000, fog: false });
  }
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(largeur, profondeur).rotateX(-Math.PI / 2), matieresOmbreDecor[force]);
  ombre.position.y = 0.006;
  ombre.renderOrder = 1;
  return ombre;
}

// La terre du pot (à la place de celle du modèle, trop lourde) : un disque brun avec du grain
let imageTerreDecor = null;
function creerTerreDecor(THREE, rayon) {
  if (!imageTerreDecor) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3b2a1e';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const c = Math.random();
      ctx.fillStyle = c < 0.4 ? '#2a1d14' : c < 0.75 ? '#4d3828' : c < 0.93 ? '#5e4a3a' : '#7a6a5a';
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    imageTerreDecor = new THREE.CanvasTexture(canvas);
    imageTerreDecor.colorSpace = THREE.SRGBColorSpace;
  }
  const terre = new THREE.Mesh(new THREE.CircleGeometry(rayon, 32).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: imageTerreDecor, roughness: 1, fog: false }));
  return terre;
}

function preparerModeleDecor(THREE, gltf, reflets) {
  const modele = gltf.scene;
  modele.traverse((o) => {
    if (!o.isMesh) return;
    const materiaux = Array.isArray(o.material) ? o.material : [o.material];
    o.material = materiaux.map((m) => {
      if (/glass/i.test(m.name)) {
        // Les cristaux du lustre : un verre simple, très brillant
        return new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true,
          opacity: 0.4, envMap: reflets, envMapIntensity: 2.6, emissive: 0xfff1d6, emissiveIntensity: 0.12,
          side: THREE.DoubleSide, depthWrite: false, fog: false });
      }
      m.fog = false;
      if (/lamp/i.test(m.name)) {
        // Les abat-jour du lustre : ils brillent d'une lumière chaude
        m.emissive = new THREE.Color(0xffd49a);
        m.emissiveIntensity = 0.75;
        m.color = new THREE.Color(0xf3e6cc);
      } else if (m.metalnessMap || m.metalness > 0.5) {
        m.envMap = reflets;
        m.envMapIntensity = 1.0;
      }
      return m;
    });
    if (o.material.length === 1) o.material = o.material[0];
  });
  return modele;
}

// =====================================================================
//  LES FENÊTRES À RIDEAUX (de fausses fenêtres, pour habiller les murs de l'entrée)
// =====================================================================
// creerFenetreRideaux(THREE, materiaux, options) : une grande fenêtre en arc, collée sur le mur (le mur n'est
//   pas percé : son verre dépoli brille de la lumière du jour, on ne voit pas dehors), avec son encadrement
//   de pierre claire et son appui, un voilage blanc, deux rideaux de velours retenus par des embrasses
//   dorées, et une cantonnière (le haut en tissu, festonné, avec une frange dorée).
//   options : { largeur (de la vitre), bas (l'appui), hautDroit (là où commence l'arc), moulure (la matière
//               de la pierre claire), hautRideaux (le haut des rideaux, sous la cantonnière) }
//   Repère : la face du mur en z = 0, la fenêtre tournée vers les z positifs, son milieu en x = 0, y = 0 le sol.
function creerFenetreRideaux(THREE, materiaux, { largeur = 2.8, bas = 0.95, hautDroit = 3.0, moulure = null,
                                                hautRideaux = 4.5 } = {}) {
  const groupe = new THREE.Group();
  const r = largeur / 2, haut = hautDroit + r;
  const ajouter = (geo, matiere, z = 0) => {
    const m = new THREE.Mesh(geo, matiere);
    m.position.z = z;
    groupe.add(m);
    return m;
  };
  // La forme de l'ouverture (droite en bas, en arc en haut), agrandie de « marge » tout autour
  const contour = (marge) => {
    const s = new THREE.Shape();
    s.moveTo(-r - marge, bas);
    s.lineTo(r + marge, bas);
    s.lineTo(r + marge, hautDroit);
    s.absarc(0, hautDroit, r + marge, 0, Math.PI, false);
    s.lineTo(-r - marge, bas);
    return s;
  };
  const anneau = (exterieur, interieur) => {
    const s = contour(exterieur);
    s.holes.push(new THREE.Path(contour(interieur).getPoints(48)));
    return s;
  };
  // Le verre dépoli, le cadre et les petits bois blancs
  ajouter(new THREE.ShapeGeometry(contour(0), 48), materiaux.vitre, 0.004);
  ajouter(new THREE.ExtrudeGeometry(anneau(0, -0.07), { depth: 0.045, bevelEnabled: false, curveSegments: 48 }), materiaux.chassis, 0.004);
  const bois = (x1, x2, y1, y2) => ajouter(new THREE.BoxGeometry(x2 - x1, y2 - y1, 0.03).translate((x1 + x2) / 2, (y1 + y2) / 2, 0.02), materiaux.chassis, 0.004);
  bois(-0.022, 0.022, bas, haut - 0.05);
  for (const k of [1 / 3, 2 / 3, 1]) {
    const y = bas + (hautDroit - bas) * k;
    bois(-r + 0.05, r - 0.05, y - 0.02, y + 0.02);
  }
  // L'encadrement de pierre claire (il avance de 14 cm : on croit voir l'épaisseur du mur) et l'appui
  if (moulure) {
    ajouter(new THREE.ExtrudeGeometry(anneau(0.24, 0), { depth: 0.14, bevelEnabled: false, curveSegments: 48 }), moulure, 0);
    ajouter(new THREE.BoxGeometry(largeur + 0.7, 0.1, 0.22).translate(0, bas - 0.05, 0.11), moulure);
    ajouter(new THREE.BoxGeometry(largeur + 0.4, 0.15, 0.06).translate(0, bas - 0.175, 0.03), moulure);
  }
  // Le voilage : un tissu blanc, léger, qui laisse passer la lumière (des plis fins)
  {
    const W = largeur + 0.35, H = hautRideaux - bas;
    const geo = new THREE.PlaneGeometry(W, H, 60, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.018 * Math.sin(p.getX(i) * 26));
    geo.translate(0, bas + H / 2, 0);
    geo.computeVertexNormals();
    ajouter(geo, materiaux.voilage, 0.235);
  }
  // Les deux rideaux de velours : en haut, ils couvrent un peu la fenêtre ; ils sont resserrés par
  // l'embrasse (à 1,25 m), puis s'évasent jusqu'au sol. Plus le tissu est serré, plus ses plis sont profonds.
  const yHaut = hautRideaux, yEmbrasse = 1.25, yBas = 0.015;
  for (const cote of [-1, 1]) {
    const xo = cote * (r + 0.62);                               // le bord extérieur
    const xiHaut = cote * (r - 0.5), xiEmbrasse = xo - cote * 0.32, xiBas = xo - cote * 0.62;
    const geo = new THREE.PlaneGeometry(1, 1, 30, 80);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5;
      const y = yBas + v * (yHaut - yBas);
      let xi;
      if (y >= yEmbrasse) xi = xiEmbrasse + (xiHaut - xiEmbrasse) * Math.pow((y - yEmbrasse) / (yHaut - yEmbrasse), 0.55);
      else xi = xiEmbrasse + (xiBas - xiEmbrasse) * Math.pow((yEmbrasse - y) / (yEmbrasse - yBas), 1.3);
      const large = Math.abs(xi - xo);
      const serre = Math.min(2.6, 0.9 / Math.max(0.3, large));
      const pli = 0.03 * serre * (0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 5 + cote));
      const bombe = 0.05 * Math.exp(-(((y - yEmbrasse) / 0.35) ** 2));        // le tissu ressort à l'embrasse
      p.setXYZ(i, xo + (xi - xo) * u, y, 0.29 + pli + bombe);
    }
    geo.computeVertexNormals();
    ajouter(geo, materiaux.rideau);
    // L'embrasse : un cordon doré autour du tissu, un gland qui pend, et la rosace au mur
    const xm = xo - cote * 0.16;
    const cordon = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.016, 8, 28).rotateX(Math.PI / 2), materiaux.laiton);
    cordon.scale.set(1.9, 1, 1.15);
    cordon.position.set(xm, yEmbrasse, 0.3);
    groupe.add(cordon);
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), materiaux.laiton);
    tete.position.set(xm - cote * 0.12, yEmbrasse - 0.07, 0.43);
    const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.05, 0.17, 14), materiaux.laiton);
    gland.position.set(xm - cote * 0.12, yEmbrasse - 0.18, 0.43);
    const rosace = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16).rotateX(Math.PI / 2), materiaux.laiton);
    rosace.position.set(xo + cote * 0.06, yEmbrasse, 0.015);
    groupe.add(tete, gland, rosace);
  }
  // La cantonnière : un panneau de velours festonné (en guirlandes), sa planche du haut, ses côtés, et une
  // frange dorée qui suit le bas
  {
    const Wc = largeur + 1.64, yb = hautRideaux - 0.05, yh = hautRideaux + 0.38, profondeur = 0.46, n = 5;
    const bordBas = [];
    for (let i = 0; i <= 100; i++) {
      const x = -Wc / 2 + Wc * i / 100, t = (i / 100 * n) % 1;
      bordBas.push(new THREE.Vector2(x, yb + 0.13 * (1 - Math.sin(Math.PI * t))));
    }
    const forme = new THREE.Shape();
    forme.moveTo(-Wc / 2, yh);
    for (const pt of bordBas) forme.lineTo(pt.x, pt.y);
    forme.lineTo(Wc / 2, yh);
    forme.closePath();
    ajouter(new THREE.ExtrudeGeometry(forme, { depth: 0.03, bevelEnabled: false }), materiaux.rideau, profondeur);
    ajouter(new THREE.BoxGeometry(Wc, 0.03, profondeur + 0.03).translate(0, yh - 0.015, (profondeur + 0.03) / 2), materiaux.rideau);
    for (const s of [-1, 1]) {
      ajouter(new THREE.BoxGeometry(0.03, yh - yb - 0.13, profondeur).translate(s * (Wc / 2 - 0.015), (yh + yb + 0.13) / 2, profondeur / 2), materiaux.rideau);
    }
    const frange = new THREE.CatmullRomCurve3(bordBas.map((pt) => new THREE.Vector3(pt.x, pt.y, profondeur + 0.035)));
    ajouter(new THREE.TubeGeometry(frange, 200, 0.014, 6), materiaux.laiton);
  }
  return groupe;
}

// =====================================================================
//  LE BUREAU D'ACCUEIL (au milieu de l'entrée)
// =====================================================================
// creerBureauAccueil(THREE, materiaux, { plante }) : un comptoir en arc (bois très foncé, plan de travail en
//   marbre blanc, plinthe noire, filets de laiton, « ACCUEIL » en lettres dorées), ouvert vers l'arrière ; et
//   les objets d'une réception de musée : sur le comptoir, une sonnette, un livre d'or et son stylo, des
//   dépliants, une lampe de banquier, un pot à crayons, un petit panneau et une petite plante ; de l'autre
//   côté, sur le bureau plus bas, un écran, un clavier, une souris, un téléphone, une tasse, une imprimante
//   à billets, et un fauteuil.
//   plante : le modèle 3D d'une plante (facultatif). Repère : le milieu de l'arc en (0, 0), le comptoir
//   tourné vers les z positifs (vers la porte du musée), y = 0 le sol.
//   Renvoie { groupe, emprise: [x1, x2, z1, z2] (pour les collisions) }.
function creerBureauAccueil(THREE, materiaux, { plante = null } = {}) {
  const groupe = new THREE.Group();
  const R = 1.8, r = 1.1;                         // les rayons du comptoir (dehors, dedans)
  const a1 = -0.35, a2 = Math.PI + 0.35;          // l'arc : de -20° à 200° (ouvert vers l'arrière)
  const HC = 1.04, EM = 0.05;                     // le haut du bois, l'épaisseur du marbre
  const polaire = (a, rayon) => [rayon * Math.cos(a), rayon * Math.sin(a)];
  // Une part d'anneau (de rayon r1 à r2, d'angle b1 à b2), de la hauteur y1 à y2. (Dans la forme à plat,
  // l'angle est inversé : la forme est ensuite couchée, et son « y » devient le -z du monde.)
  const secteur = (r1, r2, b1, b2, y1, y2) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, r2, -b1, -b2, true);
    s.absarc(0, 0, r1, -b2, -b1, false);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: y2 - y1, bevelEnabled: false, curveSegments: 72 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y1, 0);
    return geo;
  };
  const poser = (geo, matiere) => { const m = new THREE.Mesh(geo, matiere); groupe.add(m); return m; };
  // Un objet posé à l'angle a et au rayon donné, à la hauteur y, tourné vers l'extérieur (vers = 1) ou
  // vers l'intérieur du comptoir (vers = -1)
  const placer = (objet, a, rayon, y, vers = 1) => {
    const [x, z] = polaire(a, rayon);
    objet.position.set(x, y, z);
    const b = vers > 0 ? a : a + Math.PI;
    objet.rotation.y = Math.atan2(Math.cos(b), Math.sin(b));
    groupe.add(objet);
    return objet;
  };

  // --- Le comptoir ---
  poser(secteur(r + 0.05, R - 0.05, a1 + 0.02, a2 - 0.02, 0, 0.1), materiaux.noir);          // la plinthe, en retrait
  poser(secteur(r, R, a1, a2, 0.1, HC), materiaux.boisTresFonce);
  for (const y of [0.15, 0.97]) poser(secteur(R - 0.004, R + 0.008, a1, a2, y, y + 0.018), materiaux.laiton);   // filets de laiton
  // Des montants en relief tout autour (sauf devant, là où sont les lettres)
  for (let a = a1 + 0.12; a < a2 - 0.05; a += 0.2) {
    if (Math.abs(a - Math.PI / 2) < 0.36) continue;
    const montant = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.025), materiaux.boisTresFonce);
    placer(montant, a, R + 0.012, 0.56);
  }
  // Le marbre blanc, qui dépasse un peu
  const marbre = materiaux.marbre || new THREE.MeshStandardMaterial({ map: textureMarbreDecor(THREE), roughness: 0.12,
    metalness: 0, envMap: materiaux.reflets, envMapIntensity: 0.55, fog: false });
  poser(secteur(r - 0.03, R + 0.045, a1 - 0.025, a2 + 0.025, HC, HC + EM), marbre);
  const yComptoir = HC + EM;
  // Le bureau plus bas, de l'autre côté (pour la personne de l'accueil)
  poser(secteur(0.55, r, a1 + 0.35, a2 - 0.35, 0.72, 0.76), materiaux.boisTresFonce);
  const yBureau = 0.76;
  // « ACCUEIL » en lettres dorées sur le devant (une bande courbe, transparente autour des lettres)
  {
    const [canvas, ctx] = toileDecor(1024, 160);
    ctx.fillStyle = '#d6ae55';
    ctx.font = 'bold 104px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const texte = 'ACCUEIL', espace = 34;
    const total = texte.split('').reduce((s, l) => s + ctx.measureText(l).width + espace, -espace);
    let x = (1024 - total) / 2;
    ctx.textAlign = 'left';
    for (const l of texte) { ctx.fillText(l, x, 84); x += ctx.measureText(l).width + espace; }
    const largeur = 1.25, demiAngle = largeur / 2 / (R + 0.014);
    const geo = new THREE.CylinderGeometry(R + 0.014, R + 0.014, largeur * 160 / 1024, 48, 1, true, -demiAngle, 2 * demiAngle);
    const lettres = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texteDecor(THREE, canvas), transparent: true,
      alphaTest: 0.4, metalness: 0.75, roughness: 0.3, envMap: materiaux.reflets, envMapIntensity: 1.2, fog: false }));
    lettres.position.y = 0.6;
    groupe.add(lettres);
  }

  // --- Sur le comptoir ---
  // La sonnette : une cloche de laiton sur un socle noir
  {
    const s = new THREE.Group();
    s.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.018, 24).translate(0, 0.009, 0), materiaux.noir));
    s.add(new THREE.Mesh(new THREE.SphereGeometry(0.048, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.018, 0), materiaux.laiton));
    s.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.025, 8).translate(0, 0.075, 0), materiaux.laiton));
    s.add(new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8).translate(0, 0.09, 0), materiaux.laiton));
    placer(s, 1.38, 1.5, yComptoir);
  }
  // Le livre d'or ouvert, et son stylo
  {
    const [canvas, ctx] = toileDecor(512, 256);
    ctx.fillStyle = '#f3ecdc'; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(250, 0, 12, 256);          // le pli du milieu
    for (const x0 of [24, 280]) {
      for (let y = 34; y < 240; y += 22) {
        ctx.strokeStyle = 'rgba(120,140,170,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + 208, y); ctx.stroke();
        if (Math.random() < 0.8) {                                          // une signature à l'encre bleue
          ctx.strokeStyle = 'rgba(30,50,120,0.75)'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          let x = x0 + 6;
          ctx.moveTo(x, y - 5);
          const fin = x0 + 60 + Math.random() * 140;
          while (x < fin) { x += 4 + Math.random() * 5; ctx.lineTo(x, y - 3 - Math.random() * 9); }
          ctx.stroke();
        }
      }
    }
    const livre = new THREE.Group();
    livre.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.31).translate(0, 0.006, 0), new THREE.MeshStandardMaterial({ color: 0x4a1714, roughness: 0.7, fog: false })));
    livre.add(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.014, 0.29).translate(0, 0.019, 0),
      [materiaux.papier, materiaux.papier, new THREE.MeshStandardMaterial({ map: texteDecor(THREE, canvas), roughness: 0.9, fog: false }),
       materiaux.papier, materiaux.papier, materiaux.papier]));
    const stylo = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 8).rotateZ(Math.PI / 2), materiaux.plastiqueNoir);
    stylo.position.set(0.12, 0.031, 0.05);
    stylo.rotation.y = 0.5;
    livre.add(stylo);
    placer(livre, 1.75, 1.45, yComptoir);
  }
  // Les dépliants, rangés dans un petit présentoir à trois marches
  {
    const presentoir = new THREE.Group();
    const titres = [['Guide de visite', '#2f6b4f'], ['Plan du musée', '#2f5d8a'], ['Espèces disparues', '#a8752a']];
    titres.forEach(([titre, couleur], k) => {
      presentoir.add(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03 + k * 0.035, 0.06).translate((k - 1) * 0.14, (0.03 + k * 0.035) / 2, 0), materiaux.boisTresFonce));
      const [canvas, ctx] = toileDecor(128, 192);
      ctx.fillStyle = '#f5f2ea'; ctx.fillRect(0, 0, 128, 192);
      ctx.fillStyle = couleur; ctx.fillRect(0, 0, 128, 70);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
      const mots = titre.split(' ');
      ctx.fillText(mots.slice(0, 2).join(' '), 64, 32);
      if (mots.length > 2) ctx.fillText(mots.slice(2).join(' '), 64, 52);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(14, 82, 100, 46);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let y = 140; y < 184; y += 9) ctx.fillRect(14, y, 70 + Math.random() * 30, 3);
      const depliant = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.004),
        [materiaux.papier, materiaux.papier, materiaux.papier, materiaux.papier,
         new THREE.MeshStandardMaterial({ map: texteDecor(THREE, canvas), roughness: 0.6, fog: false }), materiaux.papier]);
      depliant.position.set((k - 1) * 0.14, 0.03 + k * 0.035 + 0.06, 0.005);
      depliant.rotation.x = -0.25;
      presentoir.add(depliant);
    });
    placer(presentoir, 2.2, 1.48, yComptoir);
  }
  // La lampe de banquier : un pied de laiton et un abat-jour de verre vert
  {
    const lampe = new THREE.Group();
    lampe.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.025, 24).translate(0, 0.0125, 0), materiaux.laiton));
    lampe.add(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 10).translate(0, 0.17, -0.04), materiaux.laiton));
    lampe.add(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.08, 10).rotateX(Math.PI / 2).translate(0, 0.31, -0.005), materiaux.laiton));
    const abatJour = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.3, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), materiaux.verreVert);
    abatJour.material = materiaux.verreVert.clone();
    abatJour.material.side = THREE.DoubleSide;
    abatJour.rotation.x = 0;
    abatJour.position.set(0, 0.3, 0.03);
    abatJour.scale.set(1, 0.55, 1);
    lampe.add(abatJour);
    const ampoule = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 10).rotateZ(Math.PI / 2), materiaux.ampoule);
    ampoule.position.set(0, 0.285, 0.03);
    lampe.add(ampoule);
    placer(lampe, 2.62, 1.42, yComptoir);
  }
  // Le pot à crayons
  {
    const pot = new THREE.Group();
    pot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 18, 1, true).translate(0, 0.05, 0), materiaux.plastiqueNoir));
    pot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.005, 18).translate(0, 0.0025, 0), materiaux.plastiqueNoir));
    for (const [dx, dz, inclinaison, matiere] of [[0.01, 0, 0.12, materiaux.plastiqueNoir], [-0.012, 0.008, -0.15, materiaux.laiton], [0, -0.012, 0.05, materiaux.plastiqueGris]]) {
      const crayon = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 8), matiere);
      crayon.position.set(dx, 0.09, dz);
      crayon.rotation.z = inclinaison;
      pot.add(crayon);
    }
    pot.children[0].material = pot.children[0].material.clone();
    pot.children[0].material.side = THREE.DoubleSide;
    placer(pot, 0.95, 1.5, yComptoir);
  }
  // Un petit panneau posé sur le comptoir : « Billetterie · Informations »
  {
    const [canvas, ctx] = toileDecor(256, 128);
    ctx.fillStyle = '#1e1a18'; ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 4; ctx.strokeRect(8, 8, 240, 112);
    ctx.fillStyle = '#e8d29a'; ctx.textAlign = 'center'; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('Billetterie', 128, 56);
    ctx.font = 'italic 22px Georgia, serif'; ctx.fillText('Informations', 128, 92);
    const panneau = new THREE.Group();
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.012),
      [materiaux.laiton, materiaux.laiton, materiaux.laiton, materiaux.laiton,
       new THREE.MeshStandardMaterial({ map: texteDecor(THREE, canvas), roughness: 0.4, fog: false }), materiaux.laiton]);
    face.position.set(0, 0.075, 0);
    face.rotation.x = -0.2;
    panneau.add(face);
    panneau.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.07).translate(0, 0.006, -0.01), materiaux.laiton));
    placer(panneau, 0.45, 1.5, yComptoir);
  }
  // La petite plante, au bout du comptoir
  if (plante) {
    const p = plante.clone();
    p.scale.setScalar(0.42);
    const terre = creerTerreDecor(THREE, 0.21 * 0.42);
    terre.position.y = 0.315 * 0.42;
    const g = new THREE.Group();
    g.add(p, terre);
    placer(g, 3.2, 1.45, yComptoir);
  }

  // --- De l'autre côté : le bureau de la personne de l'accueil ---
  // L'écran (allumé, tourné vers le fauteuil) et son pied
  {
    const [canvas, ctx] = toileDecor(512, 300);
    const fond = ctx.createLinearGradient(0, 0, 0, 300);
    fond.addColorStop(0, '#20406a'); fond.addColorStop(1, '#152a47');
    ctx.fillStyle = fond; ctx.fillRect(0, 0, 512, 300);
    ctx.fillStyle = '#e9e4d8'; ctx.fillRect(0, 0, 512, 42);
    ctx.fillStyle = '#2a2a2a'; ctx.font = 'bold 22px Georgia, serif'; ctx.fillText('Billetterie du musée', 16, 29);
    ctx.font = '19px Arial, sans-serif';
    // (en francs suisses : le musée est en Suisse)
    [['Plein tarif', 'CHF 15.–'], ['Étudiants, AVS/AI', 'CHF 10.–'], ['Moins de 16 ans', 'Gratuit'], ['Visite guidée', 'CHF 5.–']].forEach(([a, b], k) => {
      ctx.fillStyle = k % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(16, 62 + k * 46, 480, 38);
      ctx.fillStyle = '#e8eef6'; ctx.fillText(a, 28, 88 + k * 46); ctx.fillText(b, 400, 88 + k * 46);
    });
    const ecran = new THREE.Group();
    ecran.add(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.35, 0.025).translate(0, 0.32, 0), materiaux.plastiqueNoir));
    const image = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.32), new THREE.MeshBasicMaterial({ map: texteDecor(THREE, canvas), fog: false }));
    image.position.set(0, 0.32, 0.0131);
    ecran.add(image);
    ecran.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.03).translate(0, 0.1, -0.03), materiaux.plastiqueGris));
    ecran.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.16).translate(0, 0.006, -0.03), materiaux.plastiqueGris));
    placer(ecran, Math.PI / 2 + 0.1, 0.95, yBureau, -1);
  }
  // Le clavier et la souris
  {
    const clavier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.14).translate(0, 0.009, 0), materiaux.plastiqueGris);
    placer(clavier, Math.PI / 2 + 0.1, 0.72, yBureau, -1);
    const souris = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), materiaux.plastiqueNoir);
    souris.scale.set(1, 0.45, 1.6);
    placer(souris, Math.PI / 2 - 0.3, 0.72, yBureau + 0.012, -1);
  }
  // Le téléphone
  {
    const tel = new THREE.Group();
    tel.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.2).translate(0, 0.025, 0), materiaux.plastiqueNoir));
    const combine = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 4, 10).rotateZ(Math.PI / 2), materiaux.plastiqueNoir);
    combine.position.set(0, 0.07, -0.05);
    tel.add(combine);
    tel.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.004, 0.08).translate(0, 0.052, 0.04), materiaux.plastiqueGris));
    placer(tel, 0.75, 0.82, yBureau, -1);
  }
  // La tasse
  {
    const tasse = new THREE.Group();
    tasse.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 20).translate(0, 0.045, 0), materiaux.blanc));
    tasse.add(new THREE.Mesh(new THREE.CircleGeometry(0.036, 20).rotateX(-Math.PI / 2).translate(0, 0.08, 0), new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.2, fog: false })));
    const anse = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 8, 16), materiaux.blanc);
    anse.position.set(0.045, 0.048, 0);
    tasse.add(anse);
    placer(tasse, 2.25, 0.8, yBureau, -1);
  }
  // L'imprimante à billets
  {
    const imprimante = new THREE.Group();
    imprimante.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.2).translate(0, 0.06, 0), materiaux.plastiqueGris));
    imprimante.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.002, 0.09).translate(0, 0.121, 0.08), materiaux.papier));
    placer(imprimante, 2.7, 0.82, yBureau, -1);
  }
  // Le fauteuil, au milieu, tourné vers les visiteurs
  {
    const f = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 2 / 5;
      const pied = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.04).translate(0.15, 0.06, 0), materiaux.plastiqueNoir);
      pied.rotation.y = a;
      f.add(pied);
      const roulette = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), materiaux.plastiqueNoir);
      roulette.position.set(0.29 * Math.cos(a), 0.025, -0.29 * Math.sin(a));
      f.add(roulette);
    }
    f.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12).translate(0, 0.27, 0), materiaux.chrome));
    const assise = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46, 4, 1, 4).translate(0, 0.5, 0), materiaux.cuir);
    f.add(assise);
    const dossier = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.07).translate(0, 0.84, -0.22), materiaux.cuir);
    dossier.rotation.x = -0.08;
    f.add(dossier);
    for (const s of [-1, 1]) {
      f.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.3).translate(s * 0.25, 0.68, 0), materiaux.plastiqueNoir));
      f.add(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.16, 0.03).translate(s * 0.25, 0.6, -0.05), materiaux.plastiqueNoir));
    }
    f.position.set(0, 0, 0.15);
    groupe.add(f);
  }
  groupe.add(creerOmbre(THREE, 2 * R + 0.6, R + 1.1, 0.45).translateZ(R / 2 - 0.2));
  return { groupe, emprise: [-R - 0.06, R + 0.06, R * Math.sin(a1) - 0.08, R + 0.06] };
}

// Une toile (canvas) et sa texture
function toileDecor(largeur, hauteur) {
  const canvas = document.createElement('canvas');
  canvas.width = largeur; canvas.height = hauteur;
  return [canvas, canvas.getContext('2d')];
}
function texteDecor(THREE, canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Le marbre blanc veiné de gris (une seule image pour tout le comptoir, sans répétition)
function textureMarbreDecor(THREE) {
  const [canvas, ctx] = toileDecor(1024, 1024);
  ctx.fillStyle = '#e9e7e2';
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) {               // des nuages très légers
    const x = Math.random() * 1024, y = Math.random() * 1024, rayon = 40 + Math.random() * 160;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rayon);
    g.addColorStop(0, `rgba(${200 + Math.random() * 20},${200 + Math.random() * 20},${205 + Math.random() * 20},0.12)`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rayon, y - rayon, 2 * rayon, 2 * rayon);
  }
  const veine = (x, y, angle, longueur, epaisseur, opacite) => {
    ctx.strokeStyle = `rgba(110,112,120,${opacite})`;
    ctx.lineWidth = epaisseur;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < longueur; k++) {
      angle += (Math.random() - 0.5) * 0.5;
      x += Math.cos(angle) * 9; y += Math.sin(angle) * 9;
      ctx.lineTo(x, y);
      if (Math.random() < 0.03 && epaisseur > 0.8) veine(x, y, angle + (Math.random() - 0.5) * 1.6, longueur / 3, epaisseur * 0.5, opacite * 0.8);
    }
    ctx.stroke();
  };
  for (let i = 0; i < 16; i++) veine(Math.random() * 1024, Math.random() * 1024, 0.6 + (Math.random() - 0.5) * 0.8, 60 + Math.random() * 80, 0.8 + Math.random() * 2.4, 0.25 + Math.random() * 0.35);
  const t = texteDecor(THREE, canvas);
  t.repeat.set(1 / 3.8, 1 / 3.8);
  t.offset.set(0.5, 0.5);
  return t;
}

// =====================================================================
//  L'ENTRÉE : LE PLAN DU MUSÉE, L'HORLOGE, LES SOCLES DES STATUES, LES PANNEAUX DE DIDI
// =====================================================================
// dessinerPlanMusee({ formes, ici }) : le plan du musée, vu de dessus, comme une gravure ancienne sur du
//   papier jauni, avec « Vous êtes ici ». L'entrée est à gauche, on avance vers la droite.
//   formes : [{ points: [[x, z], ...] (le contour, en mètres, dans le repère du jeu), style ('salle',
//            'couloir', 'entree', 'glace', 'plage', 'futur'), nom, sousTitre }]
//   ici : [x, z] (où est le plan dans le musée). Renvoie l'image en texte (data:...).
function dessinerPlanMusee({ formes, ici }) {
  const W = 2400, H = 1050;
  const [canvas, ctx] = toileDecor(W, H);
  // Le papier : jauni, plus foncé sur les bords, avec quelques taches
  ctx.fillStyle = '#efe3c6';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * W, y = Math.random() * H, r = 30 + Math.random() * 140;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(170,130,70,0.06)'); g.addColorStop(1, 'rgba(170,130,70,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const bord = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
  bord.addColorStop(0, 'rgba(120,80,30,0)'); bord.addColorStop(1, 'rgba(120,80,30,0.28)');
  ctx.fillStyle = bord; ctx.fillRect(0, 0, W, H);
  const encre = '#4a3322';
  ctx.strokeStyle = encre; ctx.lineWidth = 6; ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.lineWidth = 2; ctx.strokeRect(46, 46, W - 92, H - 92);
  // Le titre
  ctx.fillStyle = encre; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 70px Georgia, "Times New Roman", serif';
  const titre = 'PLAN DU MUSÉE';
  const espace = 14, total = titre.split('').reduce((s, l) => s + ctx.measureText(l).width + espace, -espace);
  let xt = (W - total) / 2;
  ctx.textAlign = 'left';
  for (const l of titre) { ctx.fillText(l, xt, 118); xt += ctx.measureText(l).width + espace; }
  ctx.textAlign = 'center';
  ctx.font = 'italic 34px Georgia, "Times New Roman", serif';
  ctx.fillText('Le voyage du passé simple au futur compliqué', W / 2, 178);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2 - 420, 212); ctx.lineTo(W / 2 + 420, 212); ctx.stroke();
  // L'échelle du dessin : tout le musée entre dans la place
  const tous = formes.flatMap((f) => f.points);
  const xMin = Math.min(...tous.map((p) => p[0])), xMax = Math.max(...tous.map((p) => p[0]));
  const zMax = Math.max(...tous.map((p) => p[1])), zMin = Math.min(...tous.map((p) => p[1]));
  const gauche = 230, droite = W - 120, haut = 250, bas = H - 120;
  const s = Math.min((droite - gauche) / (zMax - zMin), (bas - haut) / (xMax - xMin));
  const x0 = gauche + ((droite - gauche) - (zMax - zMin) * s) / 2;
  const y0 = haut + ((bas - haut) - (xMax - xMin) * s) / 2;
  const versPlan = ([x, z]) => [x0 + (zMax - z) * s, y0 + (x - xMin) * s];
  // Les pièces
  const remplissage = { salle: '#e4d2aa', couloir: '#ead9b6', entree: '#e4d2aa', glace: '#d3e4e6', plage: '#f0dfae', futur: 'rgba(0,0,0,0)' };
  for (const f of formes) {
    ctx.beginPath();
    f.points.forEach((p, k) => { const [u, v] = versPlan(p); ctx[k ? 'lineTo' : 'moveTo'](u, v); });
    ctx.closePath();
    ctx.fillStyle = remplissage[f.style] || remplissage.salle;
    ctx.fill();
    ctx.setLineDash(f.style === 'futur' ? [18, 12] : []);
    ctx.lineWidth = f.style === 'couloir' ? 3 : 5;
    ctx.strokeStyle = encre;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Les noms
  for (const f of formes) {
    if (!f.nom) continue;
    const us = f.points.map(versPlan);
    const cu = (Math.min(...us.map((p) => p[0])) + Math.max(...us.map((p) => p[0]))) / 2;
    const cv = (Math.min(...us.map((p) => p[1])) + Math.max(...us.map((p) => p[1]))) / 2;
    const largeur = Math.max(...us.map((p) => p[0])) - Math.min(...us.map((p) => p[0]));
    ctx.fillStyle = encre;
    const petite = f.style === 'glace' || f.style === 'plage';     // (les salles des glaciers et de Tuvalu sont petites)
    let taille = petite ? 24 : 36;
    ctx.font = `bold ${taille}px Georgia, "Times New Roman", serif`;
    while (ctx.measureText(f.nom).width > largeur * 0.9 && taille > 14) ctx.font = `bold ${--taille}px Georgia, "Times New Roman", serif`;
    const serre = petite ? 0.65 : 1;                  // (petite salle : lignes plus serrées)
    ctx.fillText(f.nom, cu, f.sousTitre ? cv - 20 * serre : cv);
    if (f.sousTitre) {
      let t2 = 26;
      ctx.font = `italic ${t2}px Georgia, "Times New Roman", serif`;
      while (ctx.measureText(f.sousTitre).width > largeur * 0.92 && t2 > 12) ctx.font = `italic ${--t2}px Georgia, "Times New Roman", serif`;
      ctx.fillText(f.sousTitre, cu, cv + 22 * serre);
    }
  }
  // L'entrée du musée : une flèche, à gauche
  {
    const [u, v] = versPlan([0, zMax]);
    ctx.strokeStyle = encre; ctx.fillStyle = encre; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(u - 150, v); ctx.lineTo(u - 20, v); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(u - 14, v); ctx.lineTo(u - 40, v - 14); ctx.lineTo(u - 40, v + 14); ctx.closePath(); ctx.fill();
    ctx.font = 'italic 28px Georgia, "Times New Roman", serif';
    ctx.fillText('Entrée', u - 95, v - 34);
  }
  // « Vous êtes ici »
  {
    const [u, v] = versPlan(ici);
    ctx.fillStyle = '#b3241d';
    ctx.beginPath(); ctx.arc(u, v, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b3241d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(u, v, 28, 0, Math.PI * 2); ctx.stroke();
    ctx.font = 'bold 30px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText('Vous êtes ici', u + 40, v + 2);
    ctx.textAlign = 'center';
  }
  // L'échelle (10 m) et une rose des vents, en bas
  {
    const u = 120, v = H - 80;
    ctx.strokeStyle = encre; ctx.fillStyle = encre; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(u, v); ctx.lineTo(u + 10 * s, v); ctx.moveTo(u, v - 10); ctx.lineTo(u, v + 10);
    ctx.moveTo(u + 10 * s, v - 10); ctx.lineTo(u + 10 * s, v + 10); ctx.moveTo(u + 5 * s, v - 6); ctx.lineTo(u + 5 * s, v + 6); ctx.stroke();
    ctx.font = '24px Georgia, "Times New Roman", serif';
    ctx.fillText('10 m', u + 5 * s, v - 26);
    const cx = W - 140, cy = H - 150, r = 60;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, long = k % 2 ? r * 0.55 : r;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * long, cy + Math.sin(a) * long);
      ctx.lineTo(cx + Math.cos(a + 0.25) * 12, cy + Math.sin(a + 0.25) * 12);
      ctx.lineTo(cx + Math.cos(a - 0.25) * 12, cy + Math.sin(a - 0.25) * 12);
      ctx.closePath();
      ctx.fillStyle = k % 2 ? '#8a6a45' : encre;
      ctx.fill();
    }
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = encre; ctx.font = 'bold 26px Georgia, serif'; ctx.fillText('N', cx, cy - r - 20);
  }
  return canvas.toDataURL('image/jpeg', 0.9);
}

// Un panneau encore vide (en attendant les panneaux d'introduction de Didi) : du papier crème, en hauteur
function imagePanneauVide() {
  const [canvas, ctx] = toileDecor(600, 850);
  ctx.fillStyle = '#ece6d8';
  ctx.fillRect(0, 0, 600, 850);
  ctx.strokeStyle = 'rgba(120,100,70,0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 540, 790);
  return canvas.toDataURL('image/jpeg', 0.9);
}

// creerHorloge(THREE, materiaux, { rayon, moulure }) : une grande horloge murale (cadran émaillé crème,
//   chiffres romains, « TEMPUS FUGIT » : le temps s'enfuit), dans un cercle de laiton et de pierre claire.
//   Le dos contre le mur (z = 0), tournée vers les z positifs, le milieu en (0, 0).
//   Renvoie { groupe, animer() } : animer met les aiguilles à l'heure de l'ordinateur.
function creerHorloge(THREE, materiaux, { rayon = 0.68, moulure = null } = {}) {
  const groupe = new THREE.Group();
  const R = rayon;
  // L'anneau de pierre et le cercle de laiton
  if (moulure) {
    const pierre = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.17, R + 0.2, 0.08, 64).rotateX(Math.PI / 2), moulure);
    pierre.position.z = 0.04;
    groupe.add(pierre);
  }
  const lunette = new THREE.Mesh(new THREE.TorusGeometry(R + 0.035, 0.045, 16, 80), materiaux.laiton);
  lunette.position.z = 0.12;
  groupe.add(lunette);
  // Le cadran
  const [canvas, ctx] = toileDecor(1024, 1024);
  const c = 512, rc = 500;
  const fond = ctx.createRadialGradient(c, c, 0, c, c, rc);
  fond.addColorStop(0, '#f8f1df'); fond.addColorStop(1, '#e9dcbd');
  ctx.fillStyle = fond; ctx.beginPath(); ctx.arc(c, c, rc, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2a211a';
  for (let k = 0; k < 60; k++) {                       // les minutes et les heures
    const a = k * Math.PI / 30, heure = k % 5 === 0;
    ctx.lineWidth = heure ? 9 : 3;
    ctx.beginPath();
    ctx.moveTo(c + Math.sin(a) * (rc - 30), c - Math.cos(a) * (rc - 30));
    ctx.lineTo(c + Math.sin(a) * (rc - (heure ? 78 : 52)), c - Math.cos(a) * (rc - (heure ? 78 : 52)));
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(c, c, rc - 26, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(c, c, rc - 196, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2a211a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 78px Georgia, "Times New Roman", serif';
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((chiffre, k) => {
    const a = k * Math.PI / 6;
    ctx.save();
    ctx.translate(c + Math.sin(a) * (rc - 135), c - Math.cos(a) * (rc - 135));
    ctx.rotate(a);
    ctx.fillText(chiffre, 0, 0);
    ctx.restore();
  });
  ctx.font = 'italic 40px Georgia, "Times New Roman", serif';
  ctx.fillText('Tempus fugit', c, c - 150);
  ctx.font = '30px Georgia, "Times New Roman", serif';
  ctx.fillText('1800 · 2100', c, c + 160);
  const cadran = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshStandardMaterial({
    map: texteDecor(THREE, canvas), roughness: 0.35, envMap: materiaux.reflets, envMapIntensity: 0.25, fog: false }));
  cadran.position.z = 0.1;
  groupe.add(cadran);
  // Le verre bombé (de légers reflets)
  const verre = new THREE.Mesh(new THREE.SphereGeometry(R * 2.2, 48, 8, 0, Math.PI * 2, 0, Math.asin(1 / 2.2)).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.02,
                                     envMap: materiaux.reflets, envMapIntensity: 1.6, depthWrite: false, fog: false }));
  verre.position.z = 0.1 - Math.sqrt((R * 2.2) ** 2 - R * R);
  groupe.add(verre);
  // Les aiguilles (en forme de pique, noires), qui tournent autour du milieu
  const aiguille = (longueur, largeur) => {
    const f = new THREE.Shape();
    f.moveTo(-largeur * 0.25, -longueur * 0.18);
    f.lineTo(largeur * 0.25, -longueur * 0.18);
    f.lineTo(largeur * 0.22, longueur * 0.72);
    f.lineTo(largeur, longueur * 0.8);
    f.lineTo(0, longueur);
    f.lineTo(-largeur, longueur * 0.8);
    f.lineTo(-largeur * 0.22, longueur * 0.72);
    f.closePath();
    const pivot = new THREE.Group();
    pivot.add(new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.006, bevelEnabled: false }), materiaux.plastiqueNoir));
    return pivot;
  };
  const heures = aiguille(R * 0.55, 0.035), minutes = aiguille(R * 0.82, 0.026);
  heures.position.z = 0.105; minutes.position.z = 0.113;
  const axe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 16).rotateX(Math.PI / 2), materiaux.laiton);
  axe.position.z = 0.12;
  groupe.add(heures, minutes, axe);
  function animer() {
    const maintenant = new Date();
    const m = maintenant.getMinutes() + maintenant.getSeconds() / 60, h = (maintenant.getHours() % 12) + m / 60;
    heures.rotation.z = -h / 12 * Math.PI * 2;
    minutes.rotation.z = -m / 60 * Math.PI * 2;
  }
  animer();
  return { groupe, animer };
}

// creerSocle(THREE, materiaux, moulure, { largeur, hauteur, texte }) : un socle de pierre claire (base,
//   fût, corniche), avec une petite plaque de laiton gravée devant (tournée vers les z positifs).
//   Le dessus est en y = hauteur.
function creerSocle(THREE, materiaux, moulure, { largeur = 0.8, hauteur = 1.0, texte = '' } = {}) {
  const groupe = new THREE.Group();
  const boite = (l, y1, y2, matiere = moulure) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, y2 - y1, l).translate(0, (y1 + y2) / 2, 0), matiere);
    groupe.add(m);
  };
  boite(largeur + 0.14, 0, 0.12);
  boite(largeur + 0.06, 0.12, 0.2);
  boite(largeur - 0.08, 0.2, hauteur - 0.16);
  boite(largeur + 0.04, hauteur - 0.16, hauteur - 0.08);
  boite(largeur + 0.12, hauteur - 0.08, hauteur);
  if (texte) {
    const [canvas, ctx] = toileDecor(512, 128);
    const or = ctx.createLinearGradient(0, 0, 0, 128);
    or.addColorStop(0, '#d8b462'); or.addColorStop(1, '#a9832f');
    ctx.fillStyle = or; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#6b5120'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 492, 108);
    ctx.fillStyle = '#3b2a10'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 52px Georgia, "Times New Roman", serif';
    ctx.fillText(texte, 256, 66);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshStandardMaterial({
      map: texteDecor(THREE, canvas), metalness: 0.6, roughness: 0.35, envMap: materiaux.reflets, envMapIntensity: 0.8, fog: false }));
    plaque.position.set(0, hauteur * 0.62, (largeur - 0.08) / 2 + 0.003);
    groupe.add(plaque);
  }
  groupe.add(creerOmbre(THREE, largeur + 0.6, largeur + 0.6, 0.5));
  return groupe;
}

// Allège un modèle 3D trop détaillé (comme simplifier, dans outils/encoder_modeles.py) : dans chacun de ses morceaux
// de plus de « seuil » triangles, tous les sommets d'une même case (un cube de 1 / finesse de la taille du morceau)
// n'en font plus qu'un, à leur place moyenne, et les triangles devenus plats disparaissent. Les sommets d'une case qui
// sont sur des morceaux différents de la texture (une couture) restent séparés. La plante fine de Poly Haven passe
// ainsi de 107 000 triangles à moins de 19 000, sans différence visible (c'était la troisième cause des
// ralentissements : il y en a une ou deux dans presque chaque salle). Le calcul ne prend que quelques millisecondes.
function simplifierModele(THREE, modele, finesse = 100, seuil = 50000) {
  modele.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry;
    const nbTriangles = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    if (nbTriangles <= seuil) return;
    geo.computeBoundingBox();
    const pas = geo.boundingBox.max.clone().sub(geo.boundingBox.min).length() / finesse, pasUV = 0.08;
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    const idx = geo.index ? geo.index.array : Array.from({ length: pos.count }, (_, i) => i);
    const caseDe = (i) => `${Math.floor(pos.getX(i) / pas)},${Math.floor(pos.getY(i) / pas)},${Math.floor(pos.getZ(i) / pas)}`;
    const somme = new Map(), cases = new Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const c = caseDe(i);
      cases[i] = c;
      let s = somme.get(c);
      if (!s) { s = [0, 0, 0, 0]; somme.set(c, s); }
      s[0] += pos.getX(i); s[1] += pos.getY(i); s[2] += pos.getZ(i); s[3]++;
    }
    const nouveaux = new Map(), P = [], N = [], U = [], numero = new Int32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const c = cases[i];
      const cle = c + '|' + (uv ? Math.floor(uv.getX(i) / pasUV) + ',' + Math.floor(uv.getY(i) / pasUV) : '');
      let n = nouveaux.get(cle);
      if (n === undefined) {
        n = P.length / 3;
        nouveaux.set(cle, n);
        const s = somme.get(c);
        P.push(s[0] / s[3], s[1] / s[3], s[2] / s[3]);
        N.push(0, 0, 0);
        U.push(0, 0, 0);
      }
      if (nor) { N[n * 3] += nor.getX(i); N[n * 3 + 1] += nor.getY(i); N[n * 3 + 2] += nor.getZ(i); }
      if (uv) { U[n * 3] += uv.getX(i); U[n * 3 + 1] += uv.getY(i); }
      U[n * 3 + 2]++;
      numero[i] = n;
    }
    const triangles = [], vus = new Set();
    for (let t = 0; t < idx.length; t += 3) {
      const a = numero[idx[t]], b = numero[idx[t + 1]], c = numero[idx[t + 2]];
      if (a === b || b === c || a === c) continue;
      const cle = [a, b, c].sort((x, y) => x - y).join(',');
      if (vus.has(cle)) continue;
      vus.add(cle);
      triangles.push(a, b, c);
    }
    const nb = P.length / 3, normales = new Float32Array(nb * 3), uvs = new Float32Array(nb * 2);
    for (let n = 0; n < nb; n++) {
      const l = Math.hypot(N[n * 3], N[n * 3 + 1], N[n * 3 + 2]) || 1;
      normales[n * 3] = N[n * 3] / l; normales[n * 3 + 1] = N[n * 3 + 1] / l; normales[n * 3 + 2] = N[n * 3 + 2] / l;
      uvs[n * 2] = U[n * 3] / U[n * 3 + 2]; uvs[n * 2 + 1] = U[n * 3 + 1] / U[n * 3 + 2];
    }
    const leger = new THREE.BufferGeometry();
    leger.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    if (nor) leger.setAttribute('normal', new THREE.BufferAttribute(normales, 3));
    else leger.computeVertexNormals();
    if (uv) leger.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    leger.setIndex(triangles);
    leger.computeBoundingSphere();
    o.geometry = leger;
  });
  return modele;
}
