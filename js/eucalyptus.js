// =====================================================================
//  LES EUCALYPTUS (salle 2040 – 2050 : la forêt du méliphage régent)
// =====================================================================
// Des eucalyptus fabriqués dans le code (aucune image à charger), pour qu'on les reconnaisse au premier
// coup d'œil :
//   - un tronc clair et lisse, un peu sinueux, qui s'évase au pied ; son écorce est crème, avec de grandes
//     taches pastel (gris, saumon, vert pâle) là où la vieille écorce est tombée, et les « gribouillis »
//     que laissent les larves d'insectes sur certains eucalyptus ;
//   - de longs lambeaux d'écorce brune qui pendent le long du tronc ;
//   - des branches qui montent en s'écartant, et un feuillage clairsemé, en touffes : de longues feuilles
//     bleu-vert en forme de faucille, qui pendent.
// Tout est léger (pour les petits ordinateurs) : quelques centaines de triangles par arbre, des feuilles
// faites de cartes transparentes, et tous les arbres d'une salle réunis en quelques objets
// (fusionnerEucalyptus).
//
// materiauxEucalyptus(THREE) : les matières (les mêmes pour tous les arbres) : ecorce, feuilles, lambeaux,
//   coupe (le dessus d'une souche, avec ses cernes), litiere (la terre couverte de feuilles mortes), sciure
//   (une tache de sciure, transparente), herbe (des touffes d'herbe sèche).
// geometriesEucalyptus(THREE, options) : un arbre, le pied en (0, 0, 0). options : { hauteur, rayon (du tronc,
//   au pied), graine (le même nombre donne le même arbre), feuillage (1 : normal), lambeaux (combien),
//   perchoir (une branche presque horizontale, vers la droite : { longueur }) }.
//   Renvoie { morceauxEcorce (les géométries du tronc et des branches), feuilles, lambeaux (des géométries,
//   ou null), fourche (le haut du tronc, là où partent les branches), branches (pour chacune, ses points :
//   on peut y poser un oiseau), perchoir (ses points) }.
// geometriesSouche(THREE, options) : une souche coupée net. options : { rayon, hauteur, graine }.
//   Renvoie { morceauxEcorce, coupe }.
// fusionnerEucalyptus(THREE, outils, morceaux, materiaux) : réunit des morceaux ({ geometries, x, y, z,
//   rotation, echelle }) en un groupe, un seul objet par matière (materiaux : facultatif).
// pointSurBranche(points, s) : le point à la part s (de 0 à 1) d'une branche.

const MATERIAUX_EUCALYPTUS = { faits: null };

function aleaEucalyptus(graine) {
  let g = Math.floor(graine * 9301 + 49297) % 233280 || 1;
  return () => { g = (g * 16807) % 2147483647; return (g - 1) / 2147483646; };
}

function toileEucalyptus(largeur, hauteur) {
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  return [canvas, canvas.getContext('2d')];
}

// Une feuille d'eucalyptus : longue, étroite, courbée comme une faucille, pointue. Dessinée depuis son
// attache (x, y), dans la direction angle (en radians), longueur L, largeur l.
function feuilleEucalyptus(ctx, x, y, angle, L, l, courbure, couleur, nervure) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = couleur;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(L * 0.35, -l + courbure * L * 0.25, L, courbure * L * 0.3);
  ctx.quadraticCurveTo(L * 0.4, l * 0.9 + courbure * L * 0.2, 0, 0);
  ctx.fill();
  if (nervure) {
    ctx.strokeStyle = nervure;
    ctx.lineWidth = Math.max(0.8, l * 0.09);
    ctx.beginPath();
    ctx.moveTo(L * 0.04, 0);
    ctx.quadraticCurveTo(L * 0.4, courbure * L * 0.12, L * 0.92, courbure * L * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

function materiauxEucalyptus(THREE) {
  if (MATERIAUX_EUCALYPTUS.faits) return MATERIAUX_EUCALYPTUS.faits;
  const alea = aleaEucalyptus(7);
  const entre = (a, b) => a + alea() * (b - a);
  const texture = (canvas, repeter = true) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeter) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };

  // --- L'écorce : crème, lisse, de grandes taches pastel (la vieille écorce tombée), des gribouillis ---
  const [cE, xE] = toileEucalyptus(512, 1024);
  xE.fillStyle = '#e3dccb';
  xE.fillRect(0, 0, 512, 1024);
  // (chaque forme est dessinée aussi de l'autre côté des bords : la texture se répète sans couture)
  const partout = (dessiner) => {
    for (const dx of [-512, 0, 512]) for (const dy of [-1024, 0, 1024]) { xE.save(); xE.translate(dx, dy); dessiner(); xE.restore(); }
  };
  const tache = (x, y, rx, ry, couleur, bord) => {
    const n = 14, pts = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, r = 0.72 + 0.4 * alea();
      pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]);
    }
    partout(() => {
      xE.beginPath();
      pts.forEach(([px, py], k) => (k ? xE.lineTo(px, py) : xE.moveTo(px, py)));
      xE.closePath();
      xE.fillStyle = couleur;
      xE.fill();
      if (bord) { xE.strokeStyle = bord; xE.lineWidth = 1.6; xE.stroke(); }
    });
  };
  const pastels = ['rgba(196,190,176,0.75)', 'rgba(214,184,160,0.7)', 'rgba(190,194,160,0.65)', 'rgba(236,231,219,0.9)',
                   'rgba(178,168,150,0.6)', 'rgba(222,201,170,0.7)', 'rgba(205,206,190,0.7)'];
  for (let i = 0; i < 120; i++) {
    tache(entre(0, 512), entre(0, 1024), entre(14, 60), entre(40, 170), pastels[i % pastels.length],
          alea() < 0.45 ? 'rgba(120,100,78,0.35)' : null);
  }
  // De fines rayures verticales
  for (let i = 0; i < 260; i++) {
    const x = entre(0, 512), y = entre(0, 1024), l = entre(20, 120);
    xE.strokeStyle = `rgba(${alea() < 0.5 ? '255,255,250' : '110,96,80'},${entre(0.05, 0.14)})`;
    xE.lineWidth = entre(0.6, 1.6);
    partout(() => { xE.beginPath(); xE.moveTo(x, y); xE.lineTo(x + entre(-2, 2), y + l); xE.stroke(); });
  }
  // Les gribouillis (les galeries des larves sous l'écorce) : des lignes en zigzag, brun-gris
  for (let i = 0; i < 16; i++) {
    let x = entre(0, 512), y = entre(0, 1024), a = entre(0, Math.PI * 2);
    const pts = [[x, y]];
    for (let k = 0; k < 26; k++) {
      a += (k % 6 < 3 ? 1 : -1) * entre(0.5, 1.2);
      x += Math.cos(a) * 6;
      y += Math.sin(a) * 6 + 1.5;
      pts.push([x, y]);
    }
    xE.strokeStyle = 'rgba(92,74,58,0.55)';
    xE.lineWidth = 1.4;
    partout(() => { xE.beginPath(); pts.forEach(([px, py], k) => (k ? xE.lineTo(px, py) : xE.moveTo(px, py))); xE.stroke(); });
  }
  const ecorce = texture(cE);

  // --- Les feuilles : des rameaux qui pendent, couverts de longues feuilles en faucille (fond transparent) ---
  const [cF, xF] = toileEucalyptus(512, 512);
  const verts = ['#6f8b7c', '#7f9a8b', '#8ea597', '#6a8476', '#9db1a3', '#7b9484', '#86a08c'];
  for (let r = 0; r < 5; r++) {
    // un rameau : il part du haut et descend en se courbant
    let x = 60 + r * 98 + entre(-20, 20), y = entre(0, 30), a = Math.PI / 2 + entre(-0.35, 0.35);
    xF.strokeStyle = '#7a4f3a';
    xF.lineWidth = 3;
    const pas = [];
    for (let k = 0; k < 12; k++) {
      pas.push([x, y, a]);
      const nx = x + Math.cos(a) * 34, ny = y + Math.sin(a) * 34;
      xF.beginPath(); xF.moveTo(x, y); xF.lineTo(nx, ny); xF.stroke();
      x = nx; y = ny;
      a += entre(-0.18, 0.18);
      xF.lineWidth = Math.max(1, xF.lineWidth - 0.2);
      if (y > 470) break;
    }
    // les feuilles, de chaque côté, qui pendent vers le bas
    pas.forEach(([px, py, pa], k) => {
      for (const cote of [-1, 1]) {
        if (alea() < 0.15) continue;
        const ang = Math.PI / 2 + cote * entre(0.15, 0.6) + entre(-0.15, 0.15);
        const jeune = alea() < 0.08;
        feuilleEucalyptus(xF, px, py, ang, entre(70, 125), entre(9, 14), cote * entre(0.15, 0.35),
                          jeune ? '#9a7c6a' : verts[(k + r + (cote > 0 ? 3 : 0)) % verts.length],
                          jeune ? null : 'rgba(205,214,196,0.55)');
      }
    });
  }
  const feuilles = texture(cF, false);

  // --- Les lambeaux d'écorce : de longues bandes brunes et rousses, bords effilochés ---
  const [cL, xL] = toileEucalyptus(64, 512);
  const grad = xL.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, '#6e4a33'); grad.addColorStop(0.5, '#9a6b4b'); grad.addColorStop(1, '#5c3f2d');
  xL.fillStyle = grad;
  xL.beginPath();
  xL.moveTo(6, 0);
  for (let y = 0; y <= 512; y += 16) xL.lineTo(4 + entre(0, 8), y);
  for (let y = 512; y >= 0; y -= 16) xL.lineTo(58 - entre(0, 8), y);
  xL.fill();
  for (let i = 0; i < 40; i++) {
    xL.strokeStyle = `rgba(${alea() < 0.5 ? '200,160,120' : '50,32,22'},0.35)`;
    xL.lineWidth = 1;
    const x = entre(10, 54);
    xL.beginPath(); xL.moveTo(x, entre(0, 400)); xL.lineTo(x + entre(-3, 3), entre(100, 512)); xL.stroke();
  }
  const lambeaux = texture(cL, false);

  // --- La coupe d'une souche : le bois clair, les cernes, le cœur plus foncé, des traces de scie ---
  const [cC, xC] = toileEucalyptus(256, 256);
  xC.fillStyle = '#d8b48a';
  xC.fillRect(0, 0, 256, 256);
  for (let r = 124; r > 0; r -= entre(3, 7)) {
    xC.strokeStyle = `rgba(${r < 40 ? '120,70,40' : '150,100,60'},${entre(0.25, 0.55)})`;
    xC.lineWidth = entre(1, 2.2);
    xC.beginPath();
    xC.ellipse(128 + entre(-2, 2), 128 + entre(-2, 2), r, r * entre(0.95, 1.02), 0, 0, Math.PI * 2);
    xC.stroke();
  }
  const coeur = xC.createRadialGradient(128, 128, 0, 128, 128, 50);
  coeur.addColorStop(0, 'rgba(110,62,34,0.7)'); coeur.addColorStop(1, 'rgba(110,62,34,0)');
  xC.fillStyle = coeur;
  xC.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) {                       // les traces de la scie, en travers
    xC.strokeStyle = `rgba(255,240,210,${entre(0.06, 0.16)})`;
    xC.lineWidth = entre(1, 3);
    const y = entre(10, 246);
    xC.beginPath(); xC.moveTo(0, y); xC.lineTo(256, y + entre(-12, 12)); xC.stroke();
  }
  xC.strokeStyle = '#8a6a4c';                          // l'écorce, tout autour
  xC.lineWidth = 8;
  xC.beginPath(); xC.arc(128, 128, 124, 0, Math.PI * 2); xC.stroke();
  const coupe = texture(cC, false);

  // --- La litière : la terre sombre, couverte de feuilles mortes d'eucalyptus et de bouts d'écorce ---
  const [cT, xT] = toileEucalyptus(512, 512);
  xT.fillStyle = '#4a3726';
  xT.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    xT.fillStyle = ['#3a2a1d', '#57412d', '#62503d', '#2e2118'][i % 4];
    xT.beginPath(); xT.arc(entre(0, 512), entre(0, 512), entre(1, 3), 0, Math.PI * 2); xT.fill();
  }
  const mortes = ['#a58a68', '#8c7a5c', '#b69e7c', '#7d6b52', '#93876a', '#6f7c68', '#c2a986', '#8a5d42'];
  const surLaTerre = (dessin) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { xT.save(); xT.translate(dx, dy); dessin(); xT.restore(); } };
  for (let i = 0; i < 260; i++) {
    const x = entre(0, 512), y = entre(0, 512), a = entre(0, Math.PI * 2), L = entre(34, 70), c = mortes[i % mortes.length];
    surLaTerre(() => feuilleEucalyptus(xT, x, y, a, L, entre(6, 10), entre(-0.35, 0.35), c, 'rgba(60,45,30,0.4)'));
  }
  for (let i = 0; i < 26; i++) {                       // des bouts d'écorce enroulés
    const x = entre(0, 512), y = entre(0, 512), a = entre(0, Math.PI), L = entre(30, 80);
    surLaTerre(() => {
      xT.save(); xT.translate(x, y); xT.rotate(a);
      xT.fillStyle = alea() < 0.5 ? '#8b5f40' : '#c9b79a';
      xT.fillRect(-L / 2, -4, L, 8);
      xT.fillStyle = 'rgba(40,25,15,0.4)';
      xT.fillRect(-L / 2, 2, L, 2);
      xT.restore();
    });
  }
  const litiere = texture(cT);

  // --- La sciure : une tache claire de grains de bois, qui s'efface sur les bords ---
  const [cS, xS] = toileEucalyptus(256, 256);
  for (let i = 0; i < 2600; i++) {
    const r = 118 * Math.sqrt(alea()), a = entre(0, Math.PI * 2);
    const opacite = Math.max(0, 1 - r / 118) * 0.9;
    xS.fillStyle = `rgba(${Math.round(entre(200, 235))},${Math.round(entre(168, 200))},${Math.round(entre(120, 150))},${opacite})`;
    xS.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, entre(1.5, 4), entre(1.5, 3));
  }
  for (let i = 0; i < 14; i++) {                       // des copeaux
    const r = 100 * Math.sqrt(alea()), a = entre(0, Math.PI * 2);
    xS.save(); xS.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); xS.rotate(entre(0, Math.PI));
    xS.fillStyle = 'rgba(214,180,138,0.95)';
    xS.fillRect(-7, -2.5, 14, 5);
    xS.restore();
  }
  const sciure = texture(cS, false);

  // --- Des touffes d'herbe sèche (pour la maquette) ---
  const [cH, xH] = toileEucalyptus(128, 128);
  for (let i = 0; i < 60; i++) {
    const x = entre(20, 108), h = entre(50, 120), pench = entre(-26, 26);
    xH.strokeStyle = ['#a89a62', '#8d8a55', '#bfae78', '#77794a'][i % 4];
    xH.lineWidth = entre(1.2, 2.4);
    xH.beginPath(); xH.moveTo(x, 128); xH.quadraticCurveTo(x + pench * 0.3, 128 - h * 0.6, x + pench, 128 - h); xH.stroke();
  }
  const herbe = texture(cH, false);

  const lambert = (options) => new THREE.MeshLambertMaterial({ fog: false, ...options });
  MATERIAUX_EUCALYPTUS.faits = {
    ecorce: lambert({ map: ecorce }),
    feuilles: lambert({ map: feuilles, alphaTest: 0.45 }),
    lambeaux: lambert({ map: lambeaux, alphaTest: 0.4, side: THREE.DoubleSide }),
    coupe: lambert({ map: coupe }),
    litiere: lambert({ map: litiere }),
    sciure: new THREE.MeshLambertMaterial({ map: sciure, transparent: true, depthWrite: false, fog: false }),
    herbe: lambert({ map: herbe, alphaTest: 0.4, side: THREE.DoubleSide }),
  };
  return MATERIAUX_EUCALYPTUS.faits;
}

// Un tube qui suit une courbe et rétrécit (un tronc, une branche). rayonDe(s, angle) : son rayon à la part s
// de la courbe (de 0 à 1) et à cet angle autour d'elle. hauteurTexture : combien de mètres de tronc pour une
// hauteur de l'image de l'écorce.
function tubeEucalyptus(THREE, points, rayonDe, { radial = 8, segments = 10, hauteurTexture = 2.2, debutV = 0 } = {}) {
  const courbe = new THREE.CatmullRomCurve3(points);
  const longueur = courbe.getLength();
  const pos = [], nor = [], uv = [], idx = [];
  let T = courbe.getTangentAt(0).clone();
  const N = Math.abs(T.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
  const B = new THREE.Vector3(), q = new THREE.Quaternion(), dir = new THREE.Vector3();
  const tours = Math.max(1, Math.round(2 * Math.PI * rayonDe(0, 0) / (hauteurTexture * 0.5)));
  for (let i = 0; i <= segments; i++) {
    const s = i / segments;
    const P = courbe.getPointAt(s), Tn = courbe.getTangentAt(s);
    q.setFromUnitVectors(T, Tn);
    N.applyQuaternion(q).normalize();
    T = Tn.clone();
    B.crossVectors(T, N).normalize();
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2;
      dir.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      const r = rayonDe(s, a);
      pos.push(P.x + dir.x * r, P.y + dir.y * r, P.z + dir.z * r);
      nor.push(dir.x, dir.y, dir.z);
      uv.push(j / radial * tours, debutV + s * longueur / hauteurTexture);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function pointSurBranche(points, s) {
  const k = Math.min(points.length - 2, Math.floor(s * (points.length - 1)));
  const u = s * (points.length - 1) - k;
  return points[k].clone().lerp(points[k + 1], u);
}

// Des cartes de feuillage autour d'un point : elles pendent (le haut de chaque carte près du rameau). Leurs
// normales partent du milieu de la touffe : la touffe est éclairée comme une boule (plus jolie). Chaque carte
// est faite deux fois (une par face), avec les mêmes normales.
function touffeEucalyptus(alea, centre, taille, nombre, pos, nor, uv, idx) {
  const entre = (a, b) => a + alea() * (b - a);
  for (let k = 0; k < nombre; k++) {
    const angle = k / nombre * Math.PI * 2 + entre(-0.4, 0.4);
    const d = taille * entre(0.1, 0.45);
    const cx = centre.x + Math.cos(angle) * d, cz = centre.z + Math.sin(angle) * d;
    const haut = centre.y + taille * entre(-0.05, 0.3);
    const l = taille * entre(0.75, 1.05), h = taille * entre(0.85, 1.15);
    const yaw = entre(0, Math.PI), pench = entre(-0.25, 0.25);
    const ux = Math.cos(yaw) * l / 2, uz = Math.sin(yaw) * l / 2;
    const bx = Math.sin(yaw) * pench * h, bz = -Math.cos(yaw) * pench * h;
    const coins = [[cx - ux, haut, cz - uz], [cx + ux, haut, cz + uz],
                   [cx + ux + bx, haut - h, cz + uz + bz], [cx - ux + bx, haut - h, cz - uz + bz]];
    const v0 = pos.length / 3;
    const iu = alea() < 0.5 ? 0 : 1;                  // (une carte sur deux est retournée : moins de répétition)
    const uvs = iu ? [[1, 1], [0, 1], [0, 0], [1, 0]] : [[0, 1], [1, 1], [1, 0], [0, 0]];
    for (let f = 0; f < 2; f++) {
      coins.forEach(([x, y, z], c) => {
        pos.push(x, y, z);
        let nx = x - centre.x, ny = y - centre.y + taille * 0.6, nz = z - centre.z;
        const n = Math.hypot(nx, ny, nz) || 1;
        nor.push(nx / n, ny / n, nz / n);
        uv.push(...uvs[c]);
      });
    }
    idx.push(v0, v0 + 3, v0 + 1, v0 + 1, v0 + 3, v0 + 2);                     // une face...
    idx.push(v0 + 4, v0 + 5, v0 + 7, v0 + 5, v0 + 6, v0 + 7);                 // ...et l'autre
  }
}

function geometrieDe(THREE, pos, nor, uv, idx) {
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function geometriesEucalyptus(THREE, { hauteur = 6, rayon = 0.18, graine = 1, feuillage = 1, lambeaux = 6, perchoir = null } = {}) {
  const alea = aleaEucalyptus(graine);
  const entre = (a, b) => a + alea() * (b - a);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hTex = hauteur * 0.36;
  const morceaux = [];
  // --- Le tronc : un peu penché, un peu sinueux, évasé au pied (avec des contreforts) ---
  const hT = hauteur * entre(0.44, 0.52);
  const penche = entre(0, Math.PI * 2), dp = hauteur * entre(0.015, 0.04);
  const ptsTronc = [V(0, -0.02 * hauteur, 0),
    V(Math.cos(penche) * dp * 0.3 + entre(-1, 1) * hauteur * 0.01, hT * 0.35, Math.sin(penche) * dp * 0.3),
    V(Math.cos(penche) * dp * 0.7 + entre(-1, 1) * hauteur * 0.012, hT * 0.7, Math.sin(penche) * dp * 0.7 + entre(-1, 1) * hauteur * 0.01),
    V(Math.cos(penche) * dp, hT, Math.sin(penche) * dp)];
  const phase = entre(0, 6);
  morceaux.push(tubeEucalyptus(THREE, ptsTronc, (s, a) => {
    const pied = Math.max(0, 1 - s / 0.12);
    return rayon * ((1 - 0.38 * s) + pied * pied * (0.45 + 0.3 * Math.max(0, Math.cos(4 * a + phase))));
  }, { radial: 10, segments: 12, hauteurTexture: hTex }));
  const fourche = ptsTronc[3].clone();
  // --- Les grosses branches : elles montent en s'écartant, chacune avec une plus petite ---
  const branches = [], bouts = [];
  const n = 3 + Math.floor(alea() * 2);
  const depart = entre(0, Math.PI * 2);
  for (let b = 0; b < n; b++) {
    const az = depart + b / n * Math.PI * 2 + entre(-0.35, 0.35);
    const incl = entre(0.35, 0.75);
    const L = (hauteur - hT) * entre(0.85, 1.1);
    const d = V(Math.cos(az) * Math.sin(incl), Math.cos(incl), Math.sin(az) * Math.sin(incl));
    const pts = [fourche.clone().addScaledVector(d, -rayon * 0.4)];
    for (let k = 1; k <= 3; k++) {
      const p = fourche.clone().addScaledVector(d, L * k / 3);
      p.y += L * 0.08 * k / 3;                                  // elle se redresse un peu
      p.x += entre(-1, 1) * L * 0.04; p.z += entre(-1, 1) * L * 0.04;
      pts.push(p);
    }
    const r0 = rayon * 0.6, r1 = rayon * 0.13;
    morceaux.push(tubeEucalyptus(THREE, pts, (s) => r0 + (r1 - r0) * s, { radial: 7, segments: 7, hauteurTexture: hTex }));
    branches.push(pts);
    bouts.push(pts[3]);
    // une petite branche, vers l'extérieur
    const base = pointSurBranche(pts, 0.5);
    const az2 = az + entre(-0.9, 0.9);
    const d2 = V(Math.cos(az2) * 0.8, 0.6, Math.sin(az2) * 0.8).normalize();
    const L2 = L * entre(0.4, 0.55);
    const pts2 = [base, base.clone().addScaledVector(d2, L2 * 0.5).add(V(0, L2 * 0.05, 0)), base.clone().addScaledVector(d2, L2)];
    morceaux.push(tubeEucalyptus(THREE, pts2, (s) => rayon * (0.3 - 0.22 * s), { radial: 5, segments: 4, hauteurTexture: hTex }));
    branches.push(pts2);
    bouts.push(pts2[2]);
    bouts.push(pointSurBranche(pts, 0.72));
  }
  // --- Le perchoir (pour la maquette) : une branche presque horizontale, vers la droite, un peu devant ---
  let ptsPerchoir = null;
  if (perchoir) {
    const L = perchoir.longueur;
    const o = fourche.clone().add(V(rayon * 0.5, -hauteur * 0.02, rayon * 0.4));
    ptsPerchoir = [o, o.clone().add(V(L * 0.35, L * 0.04, L * 0.12)), o.clone().add(V(L * 0.7, L * 0.06, L * 0.18)), o.clone().add(V(L, L * 0.12, L * 0.2))];
    // (sans feuilles : les oiseaux qui s'y posent restent bien visibles)
    morceaux.push(tubeEucalyptus(THREE, ptsPerchoir, (s) => rayon * (0.42 - 0.22 * s), { radial: 6, segments: 6, hauteurTexture: hTex }));
  }
  // --- Le feuillage : des touffes au bout des branches ---
  const pos = [], nor = [], uv = [], idx = [];
  const tailleTouffe = hauteur * 0.17;
  for (const p of bouts) touffeEucalyptus(alea, p, tailleTouffe * entre(0.85, 1.15), Math.round(6 * feuillage), pos, nor, uv, idx);
  const feuilles = geometrieDe(THREE, pos, nor, uv, idx);
  // --- Les lambeaux d'écorce qui pendent le long du tronc (et quelques-uns tombés au pied) ---
  const lp = [], ln = [], lu = [], li = [];
  for (let k = 0; k < lambeaux; k++) {
    const a = entre(0, Math.PI * 2), haut = hT * entre(0.12, 0.85), L = hauteur * entre(0.06, 0.16), l = rayon * entre(0.35, 0.6);
    const s = haut / hT, rr = rayon * (1 - 0.38 * s) * 1.03;
    const centre = pointSurBranche(ptsTronc, Math.min(0.98, s));
    const ox = Math.cos(a), oz = Math.sin(a), tx = -oz, tz = ox;
    const v0 = lp.length / 3, segs = 4;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, ecarte = rr + rayon * 0.9 * u * u;      // il s'écarte du tronc en bas, en se roulant
      const y = centre.y - L * u;
      for (const c of [-1, 1]) {
        lp.push(centre.x + ox * ecarte + tx * c * l / 2, y, centre.z + oz * ecarte + tz * c * l / 2);
        ln.push(ox, 0.2, oz);
        lu.push(c < 0 ? 0 : 1, 1 - u);
      }
    }
    for (let i = 0; i < segs; i++) {
      const b = v0 + i * 2;
      li.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  return { morceauxEcorce: morceaux, feuilles, lambeaux: geometrieDe(THREE, lp, ln, lu, li), fourche, branches,
           perchoir: ptsPerchoir };
}

// Une souche coupée net : un bout de tronc évasé (avec ses contreforts), et le dessus avec les cernes
function geometriesSouche(THREE, { rayon = 0.2, hauteur = 0.5, graine = 1 } = {}) {
  const alea = aleaEucalyptus(graine);
  const phase = alea() * 6;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rayonDe = (s, a) => {
    const pied = Math.max(0, 1 - s / 0.4);
    return rayon * (1 + pied * pied * (0.35 + 0.35 * Math.max(0, Math.cos(4 * a + phase))));
  };
  const tronc = tubeEucalyptus(THREE, [V(0, -0.03, 0), V(0, hauteur * 0.5, 0), V(0, hauteur, 0)], rayonDe,
                               { radial: 12, segments: 5, hauteurTexture: 2.2 });
  const dessus = new THREE.CircleGeometry(rayon * 1.01, 20).rotateX(-Math.PI / 2);
  dessus.translate(0, hauteur, 0);
  return { morceauxEcorce: [tronc], coupe: dessus };
}

// Réunit des arbres et des souches en un seul groupe : un objet par matière (materiaux : d'autres matières
// que celles de materiauxEucalyptus, par exemple coupées par les vitres d'une vitrine)
function fusionnerEucalyptus(THREE, outils, morceaux, materiaux = null) {
  const { mergeGeometries } = outils;
  const M = materiaux || materiauxEucalyptus(THREE);
  const listes = { ecorce: [], feuilles: [], lambeaux: [], coupe: [] };
  const matrice = new THREE.Matrix4(), q = new THREE.Quaternion(), axeY = new THREE.Vector3(0, 1, 0);
  for (const { geometries: g, x = 0, y = 0, z = 0, rotation = 0, echelle = 1 } of morceaux) {
    matrice.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(axeY, rotation), new THREE.Vector3(echelle, echelle, echelle));
    const ajouter = (liste, geo) => { if (geo) liste.push(geo.clone().applyMatrix4(matrice)); };
    for (const geo of g.morceauxEcorce || []) ajouter(listes.ecorce, geo);
    ajouter(listes.feuilles, g.feuilles);
    ajouter(listes.lambeaux, g.lambeaux);
    ajouter(listes.coupe, g.coupe);
  }
  const groupe = new THREE.Group();
  for (const [nom, liste] of Object.entries(listes)) {
    if (!liste.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(liste), M[nom]);
    mesh.name = 'eucalyptus-' + nom;
    groupe.add(mesh);
  }
  return groupe;
}
