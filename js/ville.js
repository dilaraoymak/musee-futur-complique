// =====================================================================
//  LA VILLE DE 2100 : immeubles, usines qui fument et déchets partout
// =====================================================================
// En 2100, la forêt a disparu. À sa place :
//   - tout autour, des rues de grands immeubles et de gratte-ciel ;
//   - près du musée, une ceinture d'usines avec leurs cheminées, des tours de refroidissement
//     et une décharge ;
//   - autour du musée, les souches de la forêt coupée, des tas d'ordures, l'étang devenu une mare
//     toxique, et des déchets par terre jusqu'au pied des marches ;
//   - de la fumée qui sort des cheminées, une brume sale et un soleil voilé.
//
// creerVille2100(THREE, outils, options) renvoie { groupe, texSol, animer(dt) }.
// Le groupe est caché en 1800 et montré en 2100 (voir changerEpoque dans index.html).
//   outils  : { mergeGeometries }
//   options : { reglages (VILLE dans index.html), distanceClairiere(x, z), libre(x, z),
//               clairiere: { demiLargeur, zMin, zMax }, zoneJoueur: { demiLargeur, zMax },
//               marches: { demiLargeur, zBas }, machine: { x, z, rayon }, etang: { x, z, rayon },
//               soleil: direction du soleil voilé (Vector3) }

function creerVille2100(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const R = options.reglages;
  const clair = options.clairiere;
  const { zoneJoueur, marches, machine, etang } = options;
  const groupe = new THREE.Group();
  groupe.visible = false;

  // Nombres "au hasard" mais toujours les mêmes : la ville ne change pas d'une partie à l'autre
  let graine = 2100;
  function alea() {
    graine = (graine * 16807) % 2147483647;
    return (graine - 1) / 2147483646;
  }
  const entre = (a, b) => a + alea() * (b - a);
  const auHasard = (liste) => liste[Math.floor(alea() * liste.length)];
  function tirer(poids) {   // choisit un nom au hasard, en tenant compte des poids
    let total = 0;
    for (const nom in poids) total += poids[nom];
    let r = alea() * total;
    for (const nom in poids) { r -= poids[nom]; if (r < 0) return nom; }
    return Object.keys(poids)[0];
  }
  // Petit "bruit" : un nombre entre 0 et 1 qui dépend de la position (toujours le même au même endroit)
  function bruit(x, y, z) {
    const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    return s - Math.floor(s);
  }

  // =====================================================================
  //  TEXTURES (dessinées par le code)
  // =====================================================================
  function texture(taille, dessin, enCouleurs = true) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = taille;
    dessin(canvas.getContext('2d'), taille);
    const tex = new THREE.CanvasTexture(canvas);
    if (enCouleurs) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }
  // Des petits points de couleur un peu partout
  function grain(ctx, taille, nombre, couleurs, tailleMax = 3) {
    for (let i = 0; i < nombre; i++) {
      ctx.fillStyle = couleurs[i % couleurs.length];
      ctx.fillRect(Math.random() * taille, Math.random() * taille, 1 + Math.random() * tailleMax, 1 + Math.random() * tailleMax);
    }
  }
  // Une tache ronde et floue. Si elle dépasse d'un côté, elle revient de l'autre : pas de couture.
  function tache(ctx, taille, x, y, rayon, couleur) {
    const transparente = couleur.replace(/[\d.]+\)$/, '0)');
    for (const dx of [-taille, 0, taille]) {
      for (const dy of [-taille, 0, taille]) {
        const cx = x + dx, cy = y + dy;
        if (cx + rayon < 0 || cx - rayon > taille || cy + rayon < 0 || cy - rayon > taille) continue;
        const degrade = ctx.createRadialGradient(cx, cy, 0, cx, cy, rayon);
        degrade.addColorStop(0, couleur);
        degrade.addColorStop(1, transparente);
        ctx.fillStyle = degrade;
        ctx.fillRect(cx - rayon, cy - rayon, rayon * 2, rayon * 2);
      }
    }
  }
  // Des traînées de saleté qui coulent vers le bas
  function coulures(ctx, taille, nombre, couleur) {
    for (let i = 0; i < nombre; i++) {
      const x = Math.random() * taille, y = Math.random() * taille * 0.8;
      const h = taille * (0.1 + Math.random() * 0.4);
      const degrade = ctx.createLinearGradient(0, y, 0, y + h);
      degrade.addColorStop(0, couleur);
      degrade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = degrade;
      ctx.fillRect(x, y, 1 + Math.random() * taille * 0.025, h);
    }
  }

  // Une façade d'immeuble : 8 × 8 fenêtres, dont quelques-unes allumées.
  // Le motif mesure 24 m de large et 28 m de haut (3 m par fenêtre, 3,5 m par étage).
  const MOTIF_FACADE = [24, 28];
  function facade({ mur, vitre, allumee, largeur, hauteur, partAllumees, bandeaux = false }) {
    const fenetresAllumees = [];
    const carte = texture(256, (ctx, t) => {
      ctx.fillStyle = mur;
      ctx.fillRect(0, 0, t, t);
      grain(ctx, t, 2500, ['rgba(0,0,0,0.12)', 'rgba(255,255,255,0.06)']);
      const l = t / 8, h = t / 8;
      for (let j = 0; j < 8; j++) {
        for (let i = 0; i < 8; i++) {
          const w = bandeaux ? l : l * largeur, hh = h * hauteur;
          const x = i * l + (l - w) / 2, y = j * h + (h - hh) / 2;
          const allume = Math.random() < partAllumees;
          ctx.globalAlpha = allume ? 1 : 0.7 + Math.random() * 0.3;
          ctx.fillStyle = allume ? allumee : vitre;
          ctx.fillRect(x, y, w, hh);
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(0,0,0,0.3)';   // le rebord sous la fenêtre
          ctx.fillRect(x, y + hh, w, 2);
          if (allume) fenetresAllumees.push([x, y, w, hh]);
        }
      }
      coulures(ctx, t, 60, 'rgba(25,20,15,0.35)');
    });
    const lumieres = texture(256, (ctx, t) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, t, t);
      ctx.fillStyle = allumee;
      for (const [x, y, w, hh] of fenetresAllumees) ctx.fillRect(x, y, w, hh);
    });
    return new THREE.MeshLambertMaterial({ map: carte, emissiveMap: lumieres, emissive: 0xffffff,
                                           emissiveIntensity: 0.3, vertexColors: true });
  }
  const facades = {
    beton: facade({ mur: '#8b8579', vitre: '#2b2e31', allumee: '#ffd98f', largeur: 0.5, hauteur: 0.5, partAllumees: 0.22 }),
    brique: facade({ mur: '#6c4c3e', vitre: '#2a2624', allumee: '#ffc978', largeur: 0.45, hauteur: 0.55, partAllumees: 0.18 }),
    verre: facade({ mur: '#3a4047', vitre: '#5c6b78', allumee: '#e4efe6', largeur: 0.92, hauteur: 0.78, partAllumees: 0.12 }),
    sombre: facade({ mur: '#2d2f33', vitre: '#46505a', allumee: '#cfeaff', largeur: 1, hauteur: 0.38, partAllumees: 0.1, bandeaux: true }),
  };

  // La tôle ondulée des usines (motif de 4 m)
  const tole = texture(128, (ctx, t) => {
    ctx.fillStyle = '#9a9a96';
    ctx.fillRect(0, 0, t, t);
    for (let x = 0; x < t; x += 8) {
      const degrade = ctx.createLinearGradient(x, 0, x + 8, 0);
      degrade.addColorStop(0, 'rgba(0,0,0,0.28)');
      degrade.addColorStop(0.5, 'rgba(255,255,255,0.18)');
      degrade.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = degrade;
      ctx.fillRect(x, 0, 8, t);
    }
    for (let i = 0; i < 25; i++) tache(ctx, t, Math.random() * t, Math.random() * t, 6 + Math.random() * 18, 'rgba(120,58,22,0.4)');
    coulures(ctx, t, 30, 'rgba(90,45,20,0.45)');
  });
  // Le béton taché des cheminées et des tours (motif de 8 m)
  const beton = texture(256, (ctx, t) => {
    ctx.fillStyle = '#a19b90';
    ctx.fillRect(0, 0, t, t);
    grain(ctx, t, 6000, ['rgba(0,0,0,0.15)', 'rgba(255,255,255,0.1)', 'rgba(60,50,40,0.15)']);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < t; y += 32) ctx.fillRect(0, y, t, 1.5);   // les joints du coffrage
    coulures(ctx, t, 50, 'rgba(30,25,20,0.4)');
  });
  // Les bandes rouges et blanches des cheminées (une bande = 6 m)
  const rayures = texture(64, (ctx, t) => {
    ctx.fillStyle = '#e8e2d8';
    ctx.fillRect(0, 0, t, t / 2);
    ctx.fillStyle = '#b8322a';
    ctx.fillRect(0, t / 2, t, t / 2);
    grain(ctx, t, 600, ['rgba(0,0,0,0.2)', 'rgba(60,40,30,0.25)'], 2);
    coulures(ctx, t, 12, 'rgba(20,15,10,0.5)');
  });
  // Une surface sale, pour les déchets, les souches et les petits objets
  const sale = texture(128, (ctx, t) => {
    ctx.fillStyle = '#bdbdbd';
    ctx.fillRect(0, 0, t, t);
    grain(ctx, t, 3000, ['rgba(0,0,0,0.25)', 'rgba(255,255,255,0.2)', 'rgba(80,60,40,0.2)'], 2);
  });
  // Le sol de 2100 : de la terre sèche et tassée, des craquelures, des taches d'huile, des débris
  const texSol = texture(512, (ctx, t) => {
    ctx.fillStyle = '#6a5e4d';
    ctx.fillRect(0, 0, t, t);
    const plaques = ['rgba(90,78,62,0.5)', 'rgba(122,108,86,0.45)', 'rgba(66,58,48,0.5)'];
    for (let i = 0; i < 14; i++) tache(ctx, t, Math.random() * t, Math.random() * t, 40 + Math.random() * 90, plaques[i % 3]);
    grain(ctx, t, 26000, ['#5a5042', '#7a6d5a', '#4a4237', '#857864']);
    ctx.strokeStyle = 'rgba(38,31,24,0.55)';   // craquelures de la terre sèche
    for (let i = 0; i < 45; i++) {
      let x = Math.random() * t, y = Math.random() * t, angle = Math.random() * Math.PI * 2;
      ctx.lineWidth = 0.8 + Math.random() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 8; k++) {
        angle += (Math.random() - 0.5) * 1.4;
        x += Math.cos(angle) * 9;
        y += Math.sin(angle) * 9;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 7; i++) tache(ctx, t, Math.random() * t, Math.random() * t, 12 + Math.random() * 30, 'rgba(18,16,14,0.55)');
    ctx.strokeStyle = 'rgba(140,122,78,0.6)';   // brins d'herbe morte
    ctx.lineWidth = 1;
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * t, y = Math.random() * t;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 6, y - 3 - Math.random() * 6);
      ctx.stroke();
    }
    grain(ctx, t, 260, ['#d6d0c2', '#3567a8', '#b8433a', '#d8c25a', '#ecebe6', '#3b7a44'], 4);   // miettes de plastique
  });

  const matTole = new THREE.MeshLambertMaterial({ map: tole, vertexColors: true });
  const matBeton = new THREE.MeshLambertMaterial({ map: beton, vertexColors: true, side: THREE.DoubleSide });
  const matRayures = new THREE.MeshLambertMaterial({ map: rayures, vertexColors: true });
  const matSale = new THREE.MeshLambertMaterial({ map: sale, vertexColors: true });

  // =====================================================================
  //  OUTILS : toutes les pièces d'un même matériau sont rassemblées en une seule forme
  //  (des centaines de bâtiments, mais très peu de choses à dessiner pour l'ordinateur)
  // =====================================================================
  const pieces = new Map();   // matériau → liste de formes
  const couleur = new THREE.Color();

  // teinte : une couleur, ou une fonction (couleur, x, y, z, nx, ny, nz, numéro du point) pour colorer point par point.
  // motif : taille en mètres d'une répétition de la texture. toitUni : le dessus prend la couleur du mur.
  function ajouterPiece(materiau, geo, teinte, { motif = [4, 4], decalage = 0, toitUni = false } = {}) {
    if (geo.index) geo = geo.toNonIndexed();
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const uvs = new Float32Array(pos.count * 2), couleurs = new Float32Array(pos.count * 3);
    const parPoint = typeof teinte === 'function';
    if (!parPoint) couleur.set(teinte);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
      const dessus = Math.abs(ny) > Math.abs(nx) && Math.abs(ny) > Math.abs(nz);
      if (dessus && toitUni) {
        uvs[i * 2] = uvs[i * 2 + 1] = 0.002;
      } else {
        const u = dessus || Math.abs(nz) >= Math.abs(nx) ? x : z;   // la texture est posée "à plat" sur chaque face
        uvs[i * 2] = (u + decalage) / motif[0];
        uvs[i * 2 + 1] = (dessus ? z : y) / motif[1];
      }
      if (parPoint) teinte(couleur, x, y, z, nx, ny, nz, i);
      couleurs[i * 3] = couleur.r;
      couleurs[i * 3 + 1] = couleur.g;
      couleurs[i * 3 + 2] = couleur.b;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    if (!pieces.has(materiau)) pieces.set(materiau, []);
    pieces.get(materiau).push(geo);
  }
  const boite = (l, h, p, x, y, z) => new THREE.BoxGeometry(l, h, p).translate(x, y + h / 2, z);
  const cylindre = (rHaut, rBas, h, x, y, z, cotes = 16) =>
    new THREE.CylinderGeometry(rHaut, rBas, h, cotes).translate(x, y + h / 2, z);
  function branche(depart, arrivee, rayon) {
    const direction = new THREE.Vector3().subVectors(arrivee, depart);
    const longueur = direction.length();
    const geo = new THREE.CylinderGeometry(rayon * 0.4, rayon, longueur, 5, 1).translate(0, longueur / 2, 0);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    return geo.translate(depart.x, depart.y, depart.z);
  }

  // Pour poser des objets sur un tas d'ordures : la hauteur du tas à un endroit
  const lanceur = new THREE.Raycaster();
  const versLeBas = new THREE.Vector3(0, -1, 0);
  const matInvisible = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  function hauteurSur(forme, x, z) {
    lanceur.set(new THREE.Vector3(x, 200, z), versLeBas);
    const touche = lanceur.intersectObject(forme)[0];
    return touche ? touche.point.y : 0;
  }

  // =====================================================================
  //  LES DÉCHETS : chaque sorte est copiée des centaines de fois
  // =====================================================================
  function bosseler(geo, force) {   // rend une forme irrégulière (sacs, papiers froissés...)
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const f = 1 + (bruit(x * 5.1, y * 4.3, z * 6.7) - 0.5) * force;
      pos.setXYZ(i, x * f, y * f, z * f);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const bouteille = mergeGeometries([
    new THREE.CylinderGeometry(0.045, 0.045, 0.2, 8),
    new THREE.CylinderGeometry(0.016, 0.045, 0.07, 8).translate(0, 0.135, 0),
    new THREE.CylinderGeometry(0.018, 0.018, 0.025, 8).translate(0, 0.18, 0),
  ]).rotateZ(Math.PI / 2).translate(0, 0.045, 0);
  const sac = mergeGeometries([
    bosseler(new THREE.IcosahedronGeometry(0.36, 1), 0.35).scale(1, 0.85, 0.9).translate(0, 0.27, 0),
    new THREE.IcosahedronGeometry(0.07, 0).translate(0, 0.58, 0),   // le nœud
  ]);
  const fut = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 14, 3);
  const BRUNS = [0xa47d52, 0x8c6a45, 0x7a6248, 0xb08c5e];
  const SORTES = {
    bouteille: { geo: bouteille, taille: [0.9, 1.3], penche: 0.1,
                 couleurs: [0xa9cde0, 0x4f8f5a, 0xe9e9e4, 0x8a5a2b, 0xd84b3c, 0x9fb8c8] },
    canette: { geo: new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10).rotateZ(Math.PI / 2).translate(0, 0.033, 0),
               taille: [0.9, 1.1], penche: 0.1, couleurs: [0xc8322b, 0xb9bcc0, 0x2b5fb0, 0xe0b53a, 0x2e8a4a, 0x1d1d1d] },
    papier: { geo: bosseler(new THREE.IcosahedronGeometry(0.07, 0), 0.6).translate(0, 0.04, 0),
              taille: [0.6, 1.8], penche: 6, couleurs: [0xe8e4d8, 0xd7d0bc, 0xb9b2a0, 0xf0ead8] },
    sachet: { geo: bosseler(new THREE.IcosahedronGeometry(0.17, 1), 0.5).scale(1, 0.2, 0.75).translate(0, 0.025, 0),
              taille: [0.7, 1.6], penche: 0.15, couleurs: [0xeeeeee, 0x3f78c8, 0x2e2e2e, 0xd9d1c0, 0xc23b2e, 0x5aa05a] },
    sac: { geo: sac, taille: [0.7, 1.3], penche: 0.3,
           couleurs: [0x2c2d30, 0x34373b, 0x2b4030, 0x323c58, 0x55554f, 0x3a3a3a] },
    pneu: { geo: new THREE.TorusGeometry(0.31, 0.12, 8, 18).rotateX(Math.PI / 2).translate(0, 0.12, 0),
            taille: [0.9, 1.15], penche: 0.15, couleurs: [0x1b1b1b, 0x232323, 0x2a2826] },
    fut: { geo: fut.clone().translate(0, 0.44, 0), taille: [0.95, 1.05], penche: 0.06,
           couleurs: [0x8a4a25, 0x2f5a8a, 0xc9a227, 0x3f6b3a, 0x6a6a68, 0xa33a2a] },
    futCouche: { geo: fut.clone().rotateZ(Math.PI / 2).translate(0, 0.29, 0), taille: [0.95, 1.05], penche: 0.06,
                 couleurs: [0x8a4a25, 0x2f5a8a, 0xc9a227, 0x3f6b3a, 0x6a6a68, 0xa33a2a] },
    carton: { geo: new THREE.BoxGeometry(0.55, 0.38, 0.42).translate(0, 0.19, 0), taille: [0.7, 1.5], penche: 0.12, couleurs: BRUNS },
    cartonPlat: { geo: new THREE.BoxGeometry(0.8, 0.02, 0.6).translate(0, 0.012, 0), taille: [0.7, 1.4], penche: 0.04,
                  couleurs: [...BRUNS, 0x9a958c] },
    planche: { geo: new THREE.BoxGeometry(1.8, 0.04, 0.18).translate(0, 0.02, 0), taille: [0.6, 1.3], penche: 0.06,
               couleurs: [0x6b5a48, 0x5a5048, 0x7d6a55] },
  };
  for (const nom in SORTES) SORTES[nom].liste = [];
  function poserDechet(nom, x, y, z, pencheEnPlus = 0) {
    const sorte = SORTES[nom];
    const penche = sorte.penche + pencheEnPlus;
    sorte.liste.push({ x, y, z, ry: alea() * Math.PI * 2, rx: (alea() - 0.5) * penche, rz: (alea() - 0.5) * penche,
                       taille: entre(...sorte.taille), couleur: auHasard(sorte.couleurs) });
  }
  const flaques = [];   // flaques d'huile et de liquide toxique
  function poserFlaque(x, z, taille) {
    flaques.push({ x, z, sx: taille * entre(0.6, 1.4), sz: taille * entre(0.6, 1.4), ry: alea() * Math.PI,
                   couleur: auHasard([0x4a443d, 0x4a443d, 0x6f8f30, 0x5a4c3a]) });
  }

  // Les couleurs d'un tas d'ordures : surtout du brun et du gris sale, avec des bouts de plastique de couleur.
  // Chaque petit triangle a sa couleur (comme des morceaux de déchets les uns à côté des autres).
  const ORDURES_TERNES = [0x5a4e42, 0x6b5f50, 0x4a443d, 0x7d7262, 0x3e3d3f, 0x61574a, 0x8a7f6c];
  const ORDURES_VIVES = [0x3d6a9e, 0xa8453a, 0xd8d3c6, 0x4f7f4a, 0xbfa040, 0xc9c4b6];
  let numeroTas = 0;
  function couleurOrdures(c, x, y, z, nx, ny, nz, i) {
    const triangle = Math.floor(i / 3) + numeroTas * 1000;
    const n = bruit(triangle * 0.731, 1.3, 2.7);
    if (n < 0.22) c.set(ORDURES_VIVES[Math.floor(bruit(triangle * 0.413, 5.1, 0.9) * ORDURES_VIVES.length)]);
    else c.set(ORDURES_TERNES[Math.floor(n * 97) % ORDURES_TERNES.length]);
  }
  // Un tas d'ordures : une bosse irrégulière, avec des objets posés dessus
  function tasOrdures(cx, cz, rx, ry, rz, detail, nbObjets, sortes) {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const f = 1 + (bruit(x * 2.3 + cx, y * 2.9, z * 2.1 + cz) - 0.5) * 0.35 + (bruit(x * 7, y * 7, z * 7) - 0.5) * 0.12;
      pos.setXYZ(i, cx + x * f * rx, y * f * ry - ry * 0.25, cz + z * f * rz);
    }
    geo.computeVertexNormals();
    const forme = new THREE.Mesh(geo, matInvisible);
    for (let i = 0; i < nbObjets; i++) {
      const a = alea() * Math.PI * 2, d = Math.sqrt(alea()) * 0.85;
      const x = cx + Math.cos(a) * d * rx, z = cz + Math.sin(a) * d * rz;
      poserDechet(tirer(sortes), x, hauteurSur(forme, x, z) - 0.05, z, 0.8);
    }
    ajouterPiece(matSale, geo, couleurOrdures, { motif: [2, 2] });
    numeroTas++;
  }

  // =====================================================================
  //  OÙ METTRE LES CHOSES ?
  // =====================================================================
  // Là où le joueur marche en 2100 : entre le musée et la grille
  function atteignable(x, z) {
    return Math.abs(x) < zoneJoueur.demiLargeur + 0.8 && z > -1 && z < zoneJoueur.zMax + 0.6;
  }
  function dansMare(x, z, marge = 0) {
    return Math.hypot(x - etang.x, z - etang.z) < etang.rayon + marge;
  }
  // Un endroit pour les petits déchets, là où l'on marche (mais pas sur les marches)
  function pointProche() {
    for (let essai = 0; essai < 100; essai++) {
      const x = (alea() * 2 - 1) * (zoneJoueur.demiLargeur - 0.2);
      const z = 0.3 + alea() * (zoneJoueur.zMax - 0.5);
      if (Math.abs(x) < marches.demiLargeur + 0.6 && z < marches.zBas + 0.3) continue;
      if (Math.hypot(x - machine.x, z - machine.z) < machine.rayon + 0.3) continue;
      return [x, z];
    }
    return [zoneJoueur.demiLargeur - 1, 2];
  }
  // Un endroit libre et hors d'atteinte. Avec un rayon : toute la place autour doit être libre aussi.
  function placeLibre(x, z, rayon = 0) {
    const points = [[x, z]];
    if (rayon > 0) for (let k = 0; k < 8; k++) points.push([x + Math.cos(k * Math.PI / 4) * rayon, z + Math.sin(k * Math.PI / 4) * rayon]);
    return points.every(([px, pz]) => options.libre(px, pz) && !atteignable(px, pz) && !dansMare(px, pz, 0.6));
  }
  // Un endroit autour du musée (surtout devant et sur les côtés : derrière, on ne le voit presque pas)
  function pointAutour(rayon = 0) {
    for (let essai = 0; essai < 300; essai++) {
      const x = (alea() * 2 - 1) * (clair.demiLargeur + 6);
      const z = clair.zMin - 6 + alea() * (clair.zMax - clair.zMin + 12);
      if (z < -20 && alea() < 0.75) continue;
      if (placeLibre(x, z, rayon)) return [x, z];
    }
    return null;
  }
  // Un endroit sur l'ancienne lisière de la forêt
  function pointLisiere() {
    for (let essai = 0; essai < 300; essai++) {
      const x = (alea() * 2 - 1) * (clair.demiLargeur + 6);
      const z = clair.zMin - 6 + alea() * (clair.zMax - clair.zMin + 12);
      const d = options.distanceClairiere(x, z);
      if (d < -1 || d > 5.5 || (d === 0 && alea() < 0.85)) continue;
      if (z < -20 && alea() < 0.7) continue;
      if (placeLibre(x, z)) return [x, z];
    }
    return null;
  }

  // =====================================================================
  //  LES IMMEUBLES
  // =====================================================================
  const feux = [];   // les lumières rouges en haut des gratte-ciel
  function immeuble(x, z, l, p, h, gratteCiel) {
    const materiau = gratteCiel ? auHasard([facades.verre, facades.sombre, facades.verre, facades.beton])
                                : auHasard([facades.beton, facades.beton, facades.brique, facades.brique, facades.verre]);
    const f = entre(0.62, 1);
    const teinte = new THREE.Color().setRGB(f, f * entre(0.93, 1), f * entre(0.82, 0.95));
    const reglage = { motif: MOTIF_FACADE, decalage: alea() * 24, toitUni: true };
    ajouterPiece(materiau, boite(l, h, p, x, 0, z), teinte, reglage);
    let haut = h, lt = l, pt = p;
    // Les plus hauts ont un ou deux étages en retrait
    if (h > 45 && alea() < 0.5) {
      for (let k = 0, n = gratteCiel && alea() < 0.5 ? 2 : 1; k < n; k++) {
        lt *= entre(0.55, 0.8);
        pt *= entre(0.55, 0.8);
        const hr = h * entre(0.12, 0.3);
        ajouterPiece(materiau, boite(lt, hr, pt, x, haut, z), teinte, reglage);
        haut += hr;
      }
    }
    // Sur le toit : des climatiseurs, parfois un réservoir d'eau, une antenne sur les gratte-ciel
    for (let k = 0, n = Math.floor(alea() * 4); k < n; k++) {
      const a = entre(1.2, 3);
      ajouterPiece(matBeton, boite(a, entre(1, 2.2), entre(1.2, 3), x + (alea() - 0.5) * (lt - a), haut, z + (alea() - 0.5) * (pt - a)),
                   0x7a756d, { motif: [8, 8] });
    }
    if (!gratteCiel && alea() < 0.35) {
      const r = entre(1.2, 2);
      ajouterPiece(matSale, cylindre(r, r, entre(2.5, 3.5), x + (alea() - 0.5) * (lt - 2 * r), haut, z + (alea() - 0.5) * (pt - 2 * r), 12),
                   0x5e4a3a, { motif: [2, 2] });
    }
    if (gratteCiel) {
      let sommet = haut;
      if (alea() < 0.7) {
        const ha = entre(8, 25);
        ajouterPiece(matSale, cylindre(0.12, 0.3, ha, x, haut, z, 6), 0x3a3a3c, { motif: [2, 2] });
        sommet += ha;
      }
      feux.push([x, sommet + 0.4, z]);
    }
  }
  // Un pâté de maisons : un, deux ou quatre immeubles
  function lotImmeubles(cx, cz, loin) {
    const r = alea();
    let blocs;
    if (r < 0.35) blocs = [[0, 0, 26, 26]];
    else if (r < 0.7) blocs = alea() < 0.5 ? [[-7, 0, 12, 26], [7, 0, 12, 26]] : [[0, -7, 26, 12], [0, 7, 26, 12]];
    else blocs = [[-7, -7, 12, 12], [7, -7, 12, 12], [-7, 7, 12, 12], [7, 7, 12, 12]];
    for (const [ox, oz, l, p] of blocs) {
      const chance = (loin ? R.partGratteCiel * 1.3 : R.partGratteCiel) * (blocs.length === 4 ? 0.5 : 1);
      const gratteCiel = alea() < chance;
      const h = gratteCiel ? entre(...R.hauteurGratteCiel) : entre(...R.hauteurImmeubles);
      immeuble(cx + ox, cz + oz, l * entre(0.75, 1), p * entre(0.75, 1), h, gratteCiel);
    }
  }

  // =====================================================================
  //  LES USINES
  // =====================================================================
  const sources = [];   // d'où sort la fumée : { x, y, z, rayon, genre, t0, t1 }
  function usine(cx, cz) {
    const sx = alea() < 0.5 ? 1 : -1, sz = alea() < 0.5 ? 1 : -1;   // le plan est retourné au hasard
    const ici = (x, z) => [cx + sx * x, cz + sz * z];

    // Le grand hall en tôle, avec son toit en dents de scie (les pentes vitrées sont sales)
    const l = entre(18, 25), p = entre(13, 19), h = entre(8, 13);
    const [hx, hz] = ici(-3, -4);
    const couleurMur = auHasard([0x8796a3, 0x9a6a4a, 0x7f8c70, 0xa89c84, 0x6f7f8f, 0x8c7a66]);
    ajouterPiece(matTole, boite(l, h, p, hx, 0, hz), couleurMur, { motif: [4, 4], decalage: alea() * 4 });
    const nbDents = Math.max(3, Math.round(l / 4.5)), largeurDent = l / nbDents, hauteurDent = entre(2, 3);
    const profil = new THREE.Shape();
    profil.moveTo(-l / 2, -0.3);
    for (let i = 0; i < nbDents; i++) {
      profil.lineTo(-l / 2 + i * largeurDent, hauteurDent);
      profil.lineTo(-l / 2 + (i + 1) * largeurDent, 0);
    }
    profil.lineTo(l / 2, -0.3);
    const toit = new THREE.ExtrudeGeometry(profil, { depth: p, bevelEnabled: false }).translate(hx, h, hz - p / 2);
    ajouterPiece(matTole, toit, (c, x, y, z, nx) => c.set(Math.abs(nx) > 0.7 ? 0x39424b : 0x5c5852), { motif: [4, 4] });

    // Les cheminées : en béton ou à bandes rouges et blanches, noircies en haut par la suie
    for (let i = 0, n = 1 + Math.floor(alea() * 3); i < n; i++) {
      const r = entre(1.1, 1.9), hc = entre(36, 72);
      const [x, z] = ici(entre(10.5, 12.5), -11 + i * 6.5);
      const rayee = alea() < 0.5;
      ajouterPiece(rayee ? matRayures : matBeton, cylindre(r * 0.72, r, hc, x, 0, z), rayee ? 0xffffff : 0xb8b0a2,
                   { motif: rayee ? [6, 12] : [8, 8] });
      ajouterPiece(matSale, cylindre(r * 0.77, r * 0.79, 3, x, hc - 2.9, z), 0x1d1a17, { motif: [2, 2] });
      ajouterPiece(matBeton, boite(r * 2 + 1.2, 3, r * 2 + 1.2, x, 0, z), 0x8f887c, { motif: [8, 8] });
      sources.push({ x, y: hc + 0.3, z, rayon: r * 0.72, genre: auHasard(['noire', 'noire', 'grise', 'jaune']) });
    }
    // Les cuves, avec leur toit pointu
    for (let i = 0, n = 1 + Math.floor(alea() * 3); i < n; i++) {
      const r = entre(2.4, 4), hcu = entre(5, 10);
      const [x, z] = ici(-11 + i * 8.5, 11);
      ajouterPiece(matTole, cylindre(r, r, hcu, x, 0, z, 20), auHasard([0xd6d0c4, 0xa77a55, 0x8a9aa6, 0xc7b98f]), { motif: [4, 4] });
      ajouterPiece(matTole, new THREE.ConeGeometry(r, r * 0.3, 20).translate(x, hcu + r * 0.15, z), 0x8c857a, { motif: [4, 4] });
    }
    // Un gros tuyau rouillé sur ses supports
    const [x1, zt] = ici(-14, 8), [x2] = ici(13, 8);
    ajouterPiece(matTole, new THREE.CylinderGeometry(0.4, 0.4, Math.abs(x2 - x1), 10).rotateZ(Math.PI / 2).translate((x1 + x2) / 2, 5.5, zt),
                 0x7d5a42, { motif: [4, 4] });
    for (let k = 0; k <= 4; k++) ajouterPiece(matTole, boite(0.4, 5.5, 0.4, x1 + (x2 - x1) * k / 4, 0, zt), 0x55504a, { motif: [4, 4] });
  }

  // Une centrale : une énorme tour de refroidissement qui crache de la vapeur
  function tourRefroidissement(x, z, echelle) {
    const hauteur = 52 * echelle, points = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      points.push(new THREE.Vector2((10 + 7.5 * Math.pow((t - 0.72) / 0.72, 2)) * echelle, t * hauteur));
    }
    ajouterPiece(matBeton, new THREE.LatheGeometry(points, 40).translate(x, 0, z), 0xbab4a9, { motif: [8, 8] });
    const rHaut = points[16].x;
    ajouterPiece(matSale, new THREE.CylinderGeometry(rHaut + 0.25, rHaut + 0.25, 2.5, 40, 1, true).translate(x, hauteur - 1.2, z),
                 0x3a3530, { motif: [2, 2] });
    sources.push({ x, y: hauteur, z, rayon: rHaut * 0.85, genre: 'vapeur' });
  }

  // La décharge : une colline d'ordures
  function decharge(cx, cz) {
    tasOrdures(cx, cz, 17, 11, 14, 12, 170, { sac: 4, pneu: 2, carton: 1.5, futCouche: 1, sachet: 2, bouteille: 1, planche: 1 });
    for (let i = 0; i < 20; i++) poserDechet(auHasard(['pneu', 'futCouche', 'sac', 'carton']), cx + entre(-19, 19), 0, cz + entre(-16, 16));
  }

  // =====================================================================
  //  LE PLAN DE LA VILLE : des pâtés de 30 m sur 30 m, séparés par des rues de 10 m
  // =====================================================================
  const MARGE = 6, LOT = 30, PAS = 40;
  const bord = { x: clair.demiLargeur + MARGE, zMin: clair.zMin - MARGE, zMax: clair.zMax + MARGE };
  const centreZ = (clair.zMin + clair.zMax) / 2;
  const colonnes = [0];
  for (let x = bord.x + LOT / 2; x < R.rayon; x += PAS) colonnes.push(x, -x);
  const rangees = [];
  const z0 = bord.zMax + LOT / 2;
  for (let k = Math.ceil((centreZ - R.rayon - z0) / PAS); z0 + k * PAS <= centreZ + R.rayon; k++) rangees.push(z0 + k * PAS);
  const lots = [];
  for (const x of colonnes) {
    for (const z of rangees) {
      const surLaClairiere = x - LOT / 2 < bord.x && x + LOT / 2 > -bord.x && z - LOT / 2 < bord.zMax && z + LOT / 2 > bord.zMin;
      if (surLaClairiere || Math.hypot(x, z - centreZ) > R.rayon) continue;
      lots.push({ x, z, d: options.distanceClairiere(x, z) });
    }
  }
  // Quelques pâtés réservés : la décharge et les centrales, là où on les voit bien depuis le musée
  function reserver(x, z, type) {
    let meilleur = null;
    for (const lot of lots) {
      if (!lot.type && (!meilleur || Math.hypot(lot.x - x, lot.z - z) < Math.hypot(meilleur.x - x, meilleur.z - z))) meilleur = lot;
    }
    if (meilleur) meilleur.type = type;
  }
  reserver(-bord.x - LOT / 2, z0, 'decharge');
  reserver(0, z0 + PAS, 'centrale');
  reserver(-bord.x - LOT / 2 - PAS, z0 - PAS, 'centrale');
  reserver(bord.x + LOT / 2 + PAS, z0, 'centrale');
  for (const lot of lots) {
    if (lot.type === 'decharge') decharge(lot.x, lot.z);
    else if (lot.type === 'centrale') tourRefroidissement(lot.x, lot.z, entre(0.75, 0.85));
    else if (lot.d < 35) usine(lot.x, lot.z);                       // la ceinture d'usines
    else if (lot.d < 75 && alea() < R.partUsinesLoin) usine(lot.x, lot.z);
    else lotImmeubles(lot.x, lot.z, lot.d >= 75);
  }

  // =====================================================================
  //  AUTOUR DU MUSÉE : ce qui reste de la forêt, et les déchets
  // =====================================================================
  // Les souches des arbres coupés, et quelques arbres morts
  for (let i = 0; i < R.nbSouches; i++) {
    const point = pointLisiere();
    if (!point) continue;
    const [x, z] = point;
    const r = entre(0.18, 0.5), h = entre(0.25, 0.8);
    ajouterPiece(matSale, new THREE.CylinderGeometry(r * 0.92, r * 1.2, h, 9).translate(x, h / 2, z),
                 (c, xx, y, zz, nx, ny) => c.set(ny > 0.7 ? 0xb49a72 : 0x4a3d32), { motif: [1, 1] });
  }
  for (let i = 0; i < R.nbArbresMorts; i++) {
    const point = pointLisiere();
    if (!point) continue;
    const [x, z] = point;
    const h = entre(6, 12);
    ajouterPiece(matSale, new THREE.CylinderGeometry(0.06, entre(0.2, 0.32), h, 7).translate(x, h / 2, z), 0x4f463e, { motif: [1, 1] });
    for (let k = 0, n = 3 + Math.floor(alea() * 4); k < n; k++) {
      const y = h * entre(0.4, 0.9), a = alea() * Math.PI * 2, longueur = entre(1.2, 3.5) * (1.1 - y / h);
      const depart = new THREE.Vector3(x, y, z);
      const arrivee = depart.clone().add(new THREE.Vector3(Math.cos(a) * longueur, longueur * entre(0.4, 1), Math.sin(a) * longueur));
      ajouterPiece(matSale, branche(depart, arrivee, 0.08 * (1.25 - y / h)), 0x4f463e, { motif: [1, 1] });
    }
  }

  // Les tas d'ordures
  for (let i = 0; i < R.nbTas; i++) {
    const rx = entre(1.4, 3.6), rz = rx * entre(0.6, 1.1);
    const point = pointAutour(Math.max(rx, rz) + 0.3);
    if (!point) continue;
    tasOrdures(point[0], point[1], rx, entre(0.6, 1.6), rz, 6, Math.round(rx * rz * 1.5),
               { sac: 4, sachet: 2, bouteille: 2, canette: 1, carton: 1, pneu: 0.7, papier: 1.5 });
  }
  // Les gros déchets éparpillés autour du musée
  const POIDS_AUTOUR = { sac: 22, pneu: 9, fut: 5, futCouche: 5, carton: 9, cartonPlat: 4, bouteille: 15,
                         canette: 10, papier: 12, sachet: 6, planche: 5 };
  for (let i = 0; i < R.nbDechetsAutour; i++) {
    const point = pointAutour();
    if (!point) continue;
    const nom = tirer(POIDS_AUTOUR);
    poserDechet(nom, point[0], 0, point[1]);
    if (nom === 'futCouche' && alea() < 0.6) poserFlaque(point[0] + entre(-0.8, 0.8), point[1] + entre(-0.8, 0.8), entre(0.5, 1.2));
  }
  for (let i = 0; i < 25; i++) {   // des piles de pneus
    const point = pointAutour(0.6);
    if (!point) continue;
    for (let k = 0, n = 2 + Math.floor(alea() * 4); k < n; k++) {
      SORTES.pneu.liste.push({ x: point[0] + entre(-0.04, 0.04), y: k * 0.23, z: point[1] + entre(-0.04, 0.04),
                               ry: alea() * 6.3, rx: entre(-0.04, 0.04), rz: entre(-0.04, 0.04), taille: 1, couleur: 0x1e1e1e });
    }
  }
  // Les petits déchets là où l'on marche : bouteilles, canettes, papiers, sachets
  const POIDS_PROCHES = { bouteille: 25, canette: 25, papier: 25, sachet: 18, cartonPlat: 5, planche: 2 };
  for (let i = 0; i < R.nbDechetsProches; i++) {
    const [x, z] = pointProche();
    poserDechet(tirer(POIDS_PROCHES), x, 0, z);
  }
  for (let i = 0; i < 9; i++) {
    const [x, z] = pointProche();
    poserFlaque(x, z, entre(0.3, 0.7));
  }
  // Des sacs poubelle jetés contre la façade du musée, de chaque côté des marches
  for (const cote of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      poserDechet(alea() < 0.8 ? 'sac' : 'carton', cote * entre(marches.demiLargeur + 0.9, zoneJoueur.demiLargeur - 0.3), 0, entre(0.35, 1.5));
    }
  }

  // =====================================================================
  //  LA MARE TOXIQUE (c'était l'étang aux grenouilles)
  // =====================================================================
  {
    const contour = (rayon, y) => {
      const forme = new THREE.Shape();
      for (let i = 0; i <= 40; i++) {
        const a = i / 40 * Math.PI * 2;
        const r = rayon * (0.85 + 0.3 * bruit(Math.cos(a) * 2, Math.sin(a) * 2, rayon));
        if (i === 0) forme.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else forme.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      return new THREE.ShapeGeometry(forme).rotateX(-Math.PI / 2).translate(etang.x, y, etang.z);
    };
    groupe.add(new THREE.Mesh(contour(etang.rayon * 1.3, 0.016),
      new THREE.MeshLambertMaterial({ color: 0x2e261e, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    groupe.add(new THREE.Mesh(contour(etang.rayon, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x3a4520, emissive: 0x3b5208, emissiveIntensity: 0.35, roughness: 0.15,
                                       polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
    for (let i = 0; i < 14; i++) {   // de la mousse jaunâtre et des bouteilles qui flottent
      const a = alea() * Math.PI * 2, d = Math.sqrt(alea()) * etang.rayon * 0.75;
      const x = etang.x + Math.cos(a) * d, z = etang.z + Math.sin(a) * d;
      if (i < 6) poserFlaque(x, z, entre(0.3, 0.7));
      else poserDechet(auHasard(['bouteille', 'bouteille', 'sachet', 'canette']), x, 0.02, z);
    }
    for (const f of flaques.slice(-6)) f.couleur = 0xbdb58a;
    // Un gros tuyau rouillé déverse quelque chose dans la mare
    ajouterPiece(matTole, new THREE.CylinderGeometry(0.45, 0.45, 4, 12).rotateZ(Math.PI / 2)
      .translate(etang.x + etang.rayon + 1.2, 0.3, etang.z - 1), 0x7a4a2a, { motif: [4, 4] });
  }

  // =====================================================================
  //  ON ASSEMBLE TOUT
  // =====================================================================
  for (const [materiau, liste] of pieces) groupe.add(new THREE.Mesh(mergeGeometries(liste), materiau));

  const modele = new THREE.Object3D();
  modele.rotation.order = 'YXZ';
  const teinte = new THREE.Color();
  const matObjets = new THREE.MeshLambertMaterial({ map: sale });
  for (const nom in SORTES) {
    const { geo, liste } = SORTES[nom];
    if (!liste.length) continue;
    const copies = new THREE.InstancedMesh(geo, matObjets, liste.length);
    liste.forEach((o, i) => {
      modele.position.set(o.x, o.y, o.z);
      modele.rotation.set(o.rx, o.ry, o.rz);
      modele.scale.setScalar(o.taille);
      modele.updateMatrix();
      copies.setMatrixAt(i, modele.matrix);
      copies.setColorAt(i, teinte.set(o.couleur).multiplyScalar(entre(0.8, 1.1)));
    });
    groupe.add(copies);
  }
  // Pas de flaque sur le chemin entre la machine et les marches du musée (une grosse flaque verte
  // tombait juste à la sortie de la machine). On les enlève à la fin, pour ne rien changer au reste.
  const surLeChemin = (f) => Math.abs(f.x - machine.x) < 2.2 + Math.max(f.sx, f.sz) &&
                             f.z > marches.zBas - 1 && f.z < machine.z;
  const flaquesGardees = flaques.filter((f) => !surLeChemin(f));
  if (flaquesGardees.length) {
    const copies = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }),
      flaquesGardees.length);
    flaquesGardees.forEach((f, i) => {
      modele.position.set(f.x, 0.035 + i * 0.0003, f.z);
      modele.rotation.set(0, f.ry, 0);
      modele.scale.set(f.sx, 1, f.sz);
      modele.updateMatrix();
      copies.setMatrixAt(i, modele.matrix);
      copies.setColorAt(i, teinte.set(f.couleur));
    });
    groupe.add(copies);
  }

  // Les lumières rouges en haut des gratte-ciel (elles clignotent)
  const matFeux = new THREE.MeshBasicMaterial({ color: 0xff2a10, fog: false });
  if (feux.length) {
    const copies = new THREE.InstancedMesh(new THREE.SphereGeometry(0.7, 8, 6), matFeux, feux.length);
    feux.forEach(([x, y, z], i) => {
      modele.position.set(x, y, z);
      modele.rotation.set(0, 0, 0);
      modele.scale.setScalar(1);
      modele.updateMatrix();
      copies.setMatrixAt(i, modele.matrix);
    });
    groupe.add(copies);
  }

  // Le soleil, voilé par la pollution : une tache orange et floue dans le ciel
  {
    const tex = texture(128, (ctx, t) => {
      const degrade = ctx.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
      degrade.addColorStop(0, 'rgba(255,236,200,1)');
      degrade.addColorStop(0.12, 'rgba(255,205,145,0.95)');
      degrade.addColorStop(0.35, 'rgba(230,150,90,0.3)');
      degrade.addColorStop(1, 'rgba(200,120,70,0)');
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, t, t);
    });
    const soleil = new THREE.Mesh(new THREE.PlaneGeometry(110, 110),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    soleil.position.copy(options.soleil).normalize().multiplyScalar(440);
    soleil.lookAt(0, 0, 0);
    groupe.add(soleil);
  }

  // =====================================================================
  //  LA FUMÉE
  // =====================================================================
  // Chaque bouffée est un petit carré toujours tourné vers la caméra, avec une image de fumée floue.
  // Elle sort de la cheminée, monte, grossit, part avec le vent et s'efface... puis recommence.
  // Toutes les bouffées sont dessinées d'un seul coup (c'est beaucoup plus rapide).
  const GENRES = {
    noire:  { nb: 40, vie: 20, montee: 32, derive: 95, etalement: 14, fin: 28, opacite: 0.9, debut: 0x1f1c1a, finC: 0x5e5852 },
    grise:  { nb: 40, vie: 20, montee: 34, derive: 95, etalement: 14, fin: 30, opacite: 0.8, debut: 0x4d4944, finC: 0x8f8980 },
    jaune:  { nb: 40, vie: 20, montee: 30, derive: 95, etalement: 14, fin: 28, opacite: 0.8, debut: 0x6a5a2c, finC: 0x9c8e62 },
    vapeur: { nb: 46, vie: 15, montee: 36, derive: 55, etalement: 14, fin: 0, opacite: 0.55, debut: 0xe4dfd5, finC: 0xb7afa3 },
    brume:  { nb: 1, vie: 80, montee: 0, derive: 45, etalement: 0, fin: 0, opacite: 0.2, debut: R.brume.couleur, finC: R.brume.couleur },
  };
  for (const nom in GENRES) {
    GENRES[nom].cDebut = new THREE.Color(GENRES[nom].debut);
    GENRES[nom].cFin = new THREE.Color(GENRES[nom].finC);
  }
  // Une brume basse et sale qui traîne au-dessus de la ville
  for (let i = 0, n = Math.round(45 * R.fumee); i < n; i++) {
    const a = alea() * Math.PI * 2, d = entre(40, 170), taille = entre(30, 55);
    sources.push({ x: Math.cos(a) * d, y: taille * 0.42, z: -10 + Math.sin(a) * d, genre: 'brume', t0: taille, t1: taille });
  }
  const bouffees = [];
  for (const s of sources) {
    const g = GENRES[s.genre];
    if (s.genre === 'vapeur') { s.t0 = s.rayon * 1.6; s.t1 = s.rayon * 3; }
    else if (s.genre !== 'brume') { s.t0 = s.rayon * 2.4; s.t1 = g.fin; }
    const nb = s.genre === 'brume' ? 1 : Math.max(4, Math.round(g.nb * R.fumee));
    for (let i = 0; i < nb; i++) {
      bouffees.push({ s, g, phase: s.genre === 'brume' ? alea() : (i + alea() * 0.6) / nb,
                      jx: alea() * 2 - 1, jy: alea() * 2 - 1, jz: alea() * 2 - 1,
                      angle: alea() * Math.PI * 2, tour: (alea() - 0.5) * 1.5, f: entre(0.8, 1.2) });
    }
  }
  const nbBouffees = bouffees.length;
  const centres = new Float32Array(nbBouffees * 3), couleurs = new Float32Array(nbBouffees * 3);
  const tailles = new Float32Array(nbBouffees), opacites = new Float32Array(nbBouffees), angles = new Float32Array(nbBouffees);

  const texFumee = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    for (let i = 0; i < 18; i++) {   // des boules floues qui se chevauchent
      const a = Math.random() * Math.PI * 2, d = Math.random() * 22;
      const x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 22 + Math.random() * 20;
      const v = 150 + Math.floor(Math.random() * 105);
      const degrade = ctx.createRadialGradient(x, y, 0, x, y, r);
      degrade.addColorStop(0, `rgba(${v},${v},${v},0.5)`);
      degrade.addColorStop(1, `rgba(${v},${v},${v},0)`);
      ctx.fillStyle = degrade;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(canvas);
  })();

  const geoFumee = new THREE.InstancedBufferGeometry();
  const carre = new THREE.PlaneGeometry(1, 1);
  geoFumee.index = carre.index;
  geoFumee.setAttribute('position', carre.attributes.position);
  geoFumee.setAttribute('uv', carre.attributes.uv);
  const attributs = {
    centre: new THREE.InstancedBufferAttribute(centres, 3),
    couleur: new THREE.InstancedBufferAttribute(couleurs, 3),
    taille: new THREE.InstancedBufferAttribute(tailles, 1),
    opacite: new THREE.InstancedBufferAttribute(opacites, 1),
    angle: new THREE.InstancedBufferAttribute(angles, 1),
  };
  for (const nom in attributs) geoFumee.setAttribute(nom, attributs[nom].setUsage(THREE.DynamicDrawUsage));
  geoFumee.instanceCount = nbBouffees;

  const matFumee = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { carte: { value: null } }]),
    vertexShader: `
      attribute vec3 centre;
      attribute vec3 couleur;
      attribute float taille;
      attribute float opacite;
      attribute float angle;
      varying vec2 vUv;
      varying vec3 vCouleur;
      varying float vOpacite;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vCouleur = couleur;
        vOpacite = opacite;
        vec4 mvPosition = modelViewMatrix * vec4(centre, 1.0);
        float c = cos(angle), s = sin(angle);
        mvPosition.xy += vec2(c * position.x - s * position.y, s * position.x + c * position.y) * taille;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D carte;
      varying vec2 vUv;
      varying vec3 vCouleur;
      varying float vOpacite;
      #include <fog_pars_fragment>
      void main() {
        vec4 t = texture2D(carte, vUv);
        gl_FragColor = vec4(vCouleur * (0.6 + 0.55 * t.r), t.a * vOpacite);
        if (gl_FragColor.a < 0.004) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    fog: true,
  });
  matFumee.uniforms.carte.value = texFumee;
  const fumee = new THREE.Mesh(geoFumee, matFumee);
  fumee.frustumCulled = false;   // les bouffées bougent tout le temps : on les dessine toujours
  groupe.add(fumee);

  const vent = new THREE.Vector3(1, 0, -0.35).normalize();
  const c = new THREE.Color();
  let temps = 0;
  function animer(dt) {
    temps += dt;
    for (let i = 0; i < nbBouffees; i++) {
      const b = bouffees[i], s = b.s, g = b.g;
      const age = (temps / g.vie + b.phase) % 1;            // de 0 (elle sort) à 1 (elle a disparu)
      const montee = g.montee * (1 - Math.pow(1 - age, 2.2));
      const derive = g.derive * Math.pow(age, 1.4);
      const etal = (s.rayon || 0) * 0.5 + age * g.etalement;
      centres[i * 3] = s.x + vent.x * derive + b.jx * etal;
      centres[i * 3 + 1] = s.y + montee + b.jy * etal * 0.4;
      centres[i * 3 + 2] = s.z + vent.z * derive + b.jz * etal;
      tailles[i] = (s.t0 + (s.t1 - s.t0) * Math.sqrt(age)) * b.f;
      opacites[i] = s.genre === 'brume' ? g.opacite * Math.sin(Math.PI * age)
                                       : g.opacite * Math.min(1, age / 0.06) * Math.pow(1 - age, 1.6);
      c.copy(g.cDebut).lerp(g.cFin, Math.min(1, age * 1.6));
      couleurs[i * 3] = c.r;
      couleurs[i * 3 + 1] = c.g;
      couleurs[i * 3 + 2] = c.b;
      angles[i] = b.angle + age * b.tour;
    }
    for (const nom in attributs) attributs[nom].needsUpdate = true;
    // Les lumières des gratte-ciel clignotent
    const k = Math.sin(temps * 2.2) > 0.4 ? 1 : 0.12;
    matFeux.color.setRGB(k, k * 0.12, k * 0.05);
  }
  animer(0);

  return { groupe, texSol, animer };
}
