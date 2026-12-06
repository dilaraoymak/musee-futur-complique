// =====================================================================
//  LA VITRINE DES PHOQUES MOINES DES CARAÏBES (salle 2000 – 2010)
// =====================================================================
// creerVitrinePhoques(THREE, outils, options) : comme les vitrines des lions de mer et des albatros
//   (même vitre, même plaque, même ciel peint, même mer, même levier : voir creerFondVitrine dans
//   js/expositions.js), mais plus grande, et sans île :
//   - « la côte » (les premières époques) : à gauche, un bout de continent (une plage de sable clair,
//     des rochers, des palmiers et des collines vertes) ; partout ailleurs, la mer des Caraïbes,
//     turquoise près de la côte, avec un récif de corail le long de la côte et un banc de sable ; au
//     loin, des îles éparpillées. Des phoques moines sur la plage, sur le banc de sable et dans l'eau ;
//   - « Serranilla » (la dernière époque) : les bancs de Serranilla, au milieu de la mer : un récif
//     corallien et un atoll en partie sous l'eau, fait de petits îlots de sable et de formations
//     rocheuses, autour d'un lagon turquoise. Un seul phoque, couché sur le plus grand îlot.
//   Quand on passe d'un lieu à l'autre, une brume passe devant la vitre : derrière elle, on change de lieu.
//   Les phoques moines sont faits d'après les photos de Didi : un corps dodu et allongé, gris-brun sur
//   le dos, crème sous le ventre, une tête ronde sans oreilles, de grands yeux noirs, de petites
//   nageoires devant et deux nageoires derrière, collées, vers l'arrière. Les bébés sont noirs.
//   options : comme creerVitrineIle, et epoques : [{ annee, etiquette, sousTitre, phoques, lieu, duree }]
//             (phoques : combien il y en a ; lieu : 'serranilla' pour les bancs de Serranilla, sinon la
//             côte ; duree : combien de temps passe le temps, en secondes).
//   Repère : comme les autres vitrines (la face du mur côté salle en x = 0, la petite salle vers les x
//   négatifs, la vitre centrée en z = 0, y = 0 : le sol du musée).
//   Renvoie { groupe, pointDeVue, montrerEpoque(i), passerLeTemps(de, a, t), animer(dt) }.

function creerVitrinePhoques(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const { epaisseurMur: e, profondeur: P, largeurEnclos: W, hauteurYeux } = options;
  const epoques = options.epoques;

  // Nombres "au hasard" mais toujours les mêmes : la vitrine ne change pas d'une partie à l'autre
  let graine = 1836;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);
  const auHasard = (liste) => liste[Math.floor(alea() * liste.length)];
  const lisse = lisseExpo;

  // La vitre, la plaque, la petite salle, la mer, le jour et la nuit (les îles lointaines sont peintes
  // à part, plus bas : on ne les voit plus aux bancs de Serranilla)
  const fond = creerFondVitrine(THREE, options, alea, { iles: [] });
  const { groupe, suivreJour, dessinerAnnee, textureNuages, yMer, demiEllipse } = fond;

  // u : la distance depuis la vitre, vers le fond de la petite salle (de 0 à P)
  const uDe = (x) => -e - x;
  const xDe = (u) => -e - u;
  // Dans la petite salle, à au moins « marge » du ciel peint (une demi-ellipse)
  const dansLaSalle = (x, z, marge = 0) => {
    const u = uDe(x);
    return u > 0 && (u / (P - marge)) ** 2 + (z / (W / 2 - marge)) ** 2 < 1;
  };

  const tmp = new THREE.Color();
  const palette = (liste) => liste.map((hex) => new THREE.Color(hex));
  const objet = new THREE.Object3D();
  objet.rotation.order = 'YZX';            // d'abord la pente (sous lui), puis sa direction
  function matrice(x, y, z, ex, ey, ez, ry = 0, tangage = 0, roulis = 0) {
    objet.position.set(x, y, z);
    objet.rotation.set(roulis, ry, tangage);
    objet.scale.set(ex, ey, ez);
    objet.updateMatrix();
    return objet.matrix;
  }
  const matCouleurs = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, fog: false }));
  const matSol = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false }));

  // =====================================================================
  //  LES TERRAINS
  // =====================================================================
  // Un terrain : une grille dont on soulève chaque point (hauteurBrute(x, z) : la hauteur au-dessus de
  // la mer), dessinée en facettes ; colorier(f, couleur) donne la couleur de chaque facette (et peut y
  // noter sa sorte : 'sable', 'vert'...). Les facettes tout entières sous l'eau ne sont pas gardées
  // (la mer les cache). Renvoie { hauteur(x, z) (la hauteur exacte des facettes), contient(x, z) (le
  // point est sur sa grille), facettes }.
  function terrain(parent, hauteurBrute, X1, X2, Z1, Z2, pas, colorier) {
    const cols = Math.max(2, Math.round((X2 - X1) / pas)), lignes = Math.max(2, Math.round((Z2 - Z1) / pas));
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
    // Le sol est lisse : la lumière glisse dessus (les normales sont calculées avant de séparer les facettes)
    geo.computeVertexNormals();
    const plat = geo.toNonIndexed();
    const pf = plat.attributes.position, nf = plat.attributes.normal;
    const p = [], n = [], c = [], facettes = [];
    const col = new THREE.Color();
    for (let k = 0; k < pf.count; k += 3) {
      const y0 = pf.getY(k), y1 = pf.getY(k + 1), y2 = pf.getY(k + 2);
      if (Math.max(y0, y1, y2) < -0.02) continue;
      const f = {
        x: (pf.getX(k) + pf.getX(k + 1) + pf.getX(k + 2)) / 3, z: (pf.getZ(k) + pf.getZ(k + 1) + pf.getZ(k + 2)) / 3,
        h: (y0 + y1 + y2) / 3, ny: nf.getY(k), i: k / 3,
        sommets: [pf.getX(k), pf.getZ(k), pf.getX(k + 1), pf.getZ(k + 1), pf.getX(k + 2), pf.getZ(k + 2)],
      };
      colorier(f, col);
      for (let s = 0; s < 3; s++) {
        p.push(pf.getX(k + s), pf.getY(k + s), pf.getZ(k + s));
        n.push(nf.getX(k + s), nf.getY(k + s), nf.getZ(k + s));
        c.push(col.r, col.g, col.b);
      }
      facettes.push(f);
    }
    const geoSol = new THREE.BufferGeometry();
    geoSol.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geoSol.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    geoSol.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    parent.add(new THREE.Mesh(geoSol, matSol));
    return { hauteur, facettes, contient: (x, z) => x >= X1 && x <= X2 && z >= Z1 && z <= Z2 };
  }
  // Des endroits au hasard sur les facettes d'un terrain qui respectent une condition (f : la facette)
  function endroits(ter, nombre, condition, ecart = 0) {
    const liste = [], F = ter.facettes;
    for (let essai = 0; essai < nombre * 80 && liste.length < nombre; essai++) {
      const f = F[Math.floor(alea() * F.length)];
      if (!condition(f)) continue;
      let a = alea(), b = alea();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      const [x0, z0, x1, z1, x2, z2] = f.sommets;
      const x = x0 + (x1 - x0) * a + (x2 - x0) * b, z = z0 + (z1 - z0) * a + (z2 - z0) * b;
      if (ecart && liste.some((q) => Math.hypot(q.x - x, q.z - z) < ecart)) continue;
      liste.push({ x, z, h: ter.hauteur(x, z), ny: f.ny, sorte: f.sorte });
    }
    return liste;
  }
  // Une bosse ovale (une île, un îlot, un banc de sable) : sa hauteur en (u, z), qui descend sous l'eau
  // tout autour. [u0, z0, ru, rz, haut] ; forme : plus elle est petite, plus le dessus est plat.
  function bosse([u0, z0, ru, rz, haut], u, z, forme = 0.8) {
    const du = (u - u0) / ru, dz = (z - z0) / rz;
    const ang = Math.atan2(dz, du);
    const q = Math.hypot(du, dz) / (1 + 0.12 * Math.sin(3 * ang + u0 * 7) + 0.07 * Math.sin(5 * ang + z0 * 3));
    if (q >= 1) return -0.004 - 0.24 * lisse(1, 2.4, q);
    return -0.004 + haut * (1 - q * q) ** forme * (0.88 + 0.24 * bruitExpo(u * 14 + u0 * 5, z * 14, 1));
  }

  // =====================================================================
  //  LES PHOQUES MOINES
  // =====================================================================
  // Un phoque est un seul "tube" qui suit sa colonne vertébrale, du bout du corps au bout du nez (comme
  // les lions de mer, voir js/expositions.js) : dodu au ventre, le cou à peine marqué, une tête ronde
  // et un museau court. On y ajoute les petites nageoires de devant, les deux nageoires de derrière
  // (collées, vers l'arrière), les grands yeux noirs et le nez. Il fait à peu près 1,15 de long ; il
  // regarde vers les x positifs et son ventre touche y = 0.
  // colonne : [x, y, rayon, largeur, ventre] de l'arrière au nez (largeur > 1 : plus large que haut ;
  //           ventre < 1 : le dessous est aplati) ; front : le point où sont les yeux.
  const POSES_PHOQUE = {
    // Couché sur le ventre, la tête un peu levée (comme sur la photo de Didi)
    couche: {
      colonne: [
        [-0.46, 0.04, 0.026, 1.3, 1], [-0.38, 0.06, 0.062, 1.26, 0.8], [-0.24, 0.088, 0.102, 1.26, 0.74],
        [-0.04, 0.112, 0.13, 1.26, 0.72], [0.14, 0.118, 0.124, 1.2, 0.74], [0.28, 0.128, 0.1, 1.1, 0.8],
        [0.36, 0.148, 0.083, 1.04, 0.9], [0.42, 0.168, 0.076, 1, 1], [0.48, 0.176, 0.07, 1, 1],
        [0.535, 0.168, 0.046, 0.96, 1], [0.567, 0.163, 0.027, 0.95, 1],
      ],
      front: 8,
      avant: { epaule: [0.24, 0.07, 0.085], poignet: [0.27, 0.018, 0.125], bout: [0.17, 0.008, 0.165] },
      arriere: { racine: [-0.45, 0.04, 0.024], bout: [-0.62, 0.03, 0.062] },
    },
    // Couché, la tête et les nageoires de derrière levées (« en banane », comme les phoques sur la plage)
    banane: {
      colonne: [
        [-0.46, 0.095, 0.026, 1.3, 1], [-0.38, 0.082, 0.062, 1.26, 0.8], [-0.24, 0.086, 0.102, 1.26, 0.74],
        [-0.04, 0.11, 0.13, 1.26, 0.72], [0.14, 0.116, 0.124, 1.2, 0.74], [0.28, 0.136, 0.1, 1.1, 0.8],
        [0.35, 0.18, 0.083, 1.04, 0.9], [0.39, 0.228, 0.076, 1, 1], [0.44, 0.252, 0.07, 1, 1],
        [0.5, 0.252, 0.046, 0.96, 1], [0.53, 0.25, 0.027, 0.95, 1],
      ],
      front: 8,
      avant: { epaule: [0.24, 0.07, 0.085], poignet: [0.27, 0.018, 0.125], bout: [0.17, 0.008, 0.165] },
      arriere: { racine: [-0.45, 0.095, 0.024], bout: [-0.6, 0.165, 0.062] },
    },
    // Endormi, tout plat, la tête posée sur le sable
    dort: {
      colonne: [
        [-0.46, 0.036, 0.026, 1.3, 1], [-0.38, 0.056, 0.062, 1.3, 0.8], [-0.24, 0.084, 0.102, 1.3, 0.72],
        [-0.04, 0.104, 0.13, 1.3, 0.7], [0.14, 0.104, 0.124, 1.25, 0.72], [0.28, 0.094, 0.1, 1.15, 0.78],
        [0.37, 0.08, 0.083, 1.05, 0.85], [0.43, 0.073, 0.076, 1, 0.9], [0.49, 0.069, 0.069, 1, 0.95],
        [0.545, 0.056, 0.045, 0.96, 1], [0.58, 0.046, 0.026, 0.95, 1],
      ],
      front: 8,
      avant: { epaule: [0.24, 0.06, 0.09], poignet: [0.27, 0.012, 0.13], bout: [0.18, 0.006, 0.17] },
      arriere: { racine: [-0.45, 0.036, 0.024], bout: [-0.62, 0.026, 0.062] },
    },
    // Dans l'eau, la tête dehors : le corps plonge en biais (on ne voit que la tête et le haut du dos)
    tete: {
      colonne: [
        [-0.46, -0.21, 0.026, 1.2, 1], [-0.38, -0.17, 0.062, 1.15, 1], [-0.24, -0.11, 0.102, 1.15, 1],
        [-0.06, -0.035, 0.125, 1.15, 1], [0.12, 0.03, 0.12, 1.1, 1], [0.25, 0.08, 0.1, 1.05, 1],
        [0.33, 0.12, 0.083, 1, 1], [0.38, 0.16, 0.076, 1, 1], [0.43, 0.185, 0.07, 1, 1],
        [0.49, 0.19, 0.046, 0.96, 1], [0.52, 0.19, 0.027, 0.95, 1],
      ],
      front: 8,
      avant: { epaule: [0.2, 0.02, 0.09], poignet: [0.22, -0.04, 0.13], bout: [0.12, -0.08, 0.16] },
      arriere: { racine: [-0.45, -0.21, 0.024], bout: [-0.6, -0.25, 0.062] },
    },
  };
  function geometriePhoque(pose) {
    const { colonne, avant, arriere } = pose;
    const n = colonne.length - 1;
    const courbe = new THREE.CatmullRomCurve3(colonne.map((q) => new THREE.Vector3(q[0], q[1], 0)), false, 'centripetal');
    // Une valeur de la colonne (rayon, largeur...) à un endroit t entre 0 (l'arrière) et 1 (le nez)
    const valeur = (t, k) => {
      const q = t * n, i = Math.min(n - 1, Math.floor(q)), f = q - i, s = f * f * (3 - 2 * f);
      return colonne[i][k] + (colonne[i + 1][k] - colonne[i][k]) * s;
    };
    const cote = new THREE.Vector3(0, 0, 1);
    function anneau(t) {
      const C = courbe.getPoint(t), T = courbe.getTangent(t).normalize();
      return { C, T, N: new THREE.Vector3(-T.y, T.x, 0), r: valeur(t, 2), w: valeur(t, 3), v: valeur(t, 4) };
    }
    // Un point de la peau : angle 0 = sur le flanc (côté z positif), PI/2 = sur le dos
    function peau(a, angle, sens = 1, k = 1) {
      const s = Math.sin(angle);
      return a.C.clone().addScaledVector(cote, sens * a.r * a.w * Math.cos(angle) * k)
        .addScaledVector(a.N, a.r * (s < 0 ? a.v : 1) * s * k);
    }
    // Le corps : des anneaux tout le long de la colonne
    const nA = 32, nC = 14;
    const pos = [], cols = [], idx = [];
    const ventre = new THREE.Color('#cdc9bf'), corps = new THREE.Color('#87847d');
    const dos = new THREE.Color('#585652'), museau = new THREE.Color('#a29f98');
    const c = new THREE.Color();
    const tMuseau = (n - 1.6) / n;
    for (let i = 0; i <= nA; i++) {
      const t = i / nA, a = anneau(t);
      for (let j = 0; j < nC; j++) {
        const angle = (j / nC) * Math.PI * 2;
        const q = peau(a, angle);
        pos.push(q.x, q.y, q.z);
        const haut = a.N.y * Math.sin(angle);              // 1 sur le dos, -1 sous le ventre
        c.copy(ventre).lerp(corps, lisseExpo(-0.55, 0.1, haut)).lerp(dos, 0.85 * lisseExpo(0.25, 0.95, haut));
        c.lerp(museau, 0.7 * lisseExpo(tMuseau - 0.05, tMuseau + 0.04, t));
        // Un pelage un peu tacheté, plus sombre sur le dos
        c.multiplyScalar(1 + 0.07 * Math.sin(q.x * 53 + q.y * 17 + 0.7) * Math.sin(q.z * 67 - q.x * 29)
                           + 0.04 * Math.sin(q.x * 130 + q.z * 95));
        cols.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < nA; i++) {
      for (let j = 0; j < nC; j++) {
        const a = i * nC + j, b = (i + 1) * nC + j, a2 = i * nC + (j + 1) % nC, b2 = (i + 1) * nC + (j + 1) % nC;
        idx.push(a, b, a2, b, b2, a2);
      }
    }
    // On ferme les deux bouts
    const debut = anneau(0), fin = anneau(1);
    const iArriere = pos.length / 3;
    const pa = debut.C.clone().addScaledVector(debut.T, -debut.r * 0.8);
    pos.push(pa.x, pa.y, pa.z);
    cols.push(dos.r, dos.g, dos.b);
    for (let j = 0; j < nC; j++) idx.push(iArriere, j, (j + 1) % nC);
    const iNez = pos.length / 3;
    const pn = fin.C.clone().addScaledVector(fin.T, fin.r * 0.9);
    pos.push(pn.x, pn.y, pn.z);
    cols.push(museau.r, museau.g, museau.b);
    for (let j = 0; j < nC; j++) idx.push(iNez, nA * nC + (j + 1) % nC, nA * nC + j);
    const geoCorps = new THREE.BufferGeometry();
    geoCorps.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geoCorps.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geoCorps.setIndex(idx);
    geoCorps.computeVertexNormals();

    const pieces = [geoCorps];
    const v3 = (q, sens = 1) => new THREE.Vector3(q[0], q[1], q[2] * sens);
    // Une forme allongée (le long de x, de 0 à 1) qu'on étire d'un point à un autre
    function etirer(geo, de, vers, couleur) {
      const d = new THREE.Vector3().subVectors(vers, de);
      geo.scale(d.length(), 1, 1);
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()));
      geo.translate(de.x, de.y, de.z);
      geo.deleteAttribute('uv');
      pieces.push(teindreExpo(THREE, geo, couleur));
    }
    const ovale = (epaisseur, largeur) => new THREE.SphereGeometry(0.5, 8, 5).translate(0.5, 0, 0).scale(1, epaisseur, largeur);
    const couleurNageoire = '#45433f';
    for (const sens of [-1, 1]) {
      // La petite nageoire de devant, contre le corps
      const epaule = v3(avant.epaule, sens), poignet = v3(avant.poignet, sens), bout = v3(avant.bout, sens);
      etirer(ovale(0.05, 0.05), epaule.clone().lerp(poignet, -0.2), poignet, '#6c6a64');
      etirer(ovale(0.018, 0.07), poignet, bout, couleurNageoire);
      // Les nageoires de derrière, vers l'arrière, l'une contre l'autre
      etirer(ovale(0.016, 0.1), v3(arriere.racine, sens), v3(arriere.bout, sens), couleurNageoire);
      // Le grand œil noir et brillant
      const aFront = anneau((pose.front + 0.1) / n);
      const pOeil = peau(aFront, 0.48, sens, 0.94);
      const oeil = new THREE.SphereGeometry(aFront.r * 0.24, 6, 4).translate(pOeil.x, pOeil.y, pOeil.z);
      oeil.deleteAttribute('uv');
      pieces.push(teindreExpo(THREE, oeil, '#0b0908'));
    }
    // Le bout du nez (les narines), sombre
    const pTruffe = fin.C.clone().addScaledVector(fin.T, fin.r * 0.45).addScaledVector(fin.N, fin.r * 0.3);
    const truffe = new THREE.SphereGeometry(fin.r * 0.8, 6, 4).scale(1, 0.75, 1.4).translate(pTruffe.x, pTruffe.y, pTruffe.z);
    truffe.deleteAttribute('uv');
    pieces.push(teindreExpo(THREE, truffe, '#2a2420'));
    return mergeGeometries(pieces);
  }
  const geosPhoque = {};
  for (const nom in POSES_PHOQUE) geosPhoque[nom] = geometriePhoque(POSES_PHOQUE[nom]);
  const matPhoque = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, fog: false }));
  const TAILLE_ADULTE = 0.185, TAILLE_BEBE = 0.105;
  // Les teintes des phoques (le pelage varie un peu de l'un à l'autre ; les bébés sont noirs)
  const TEINTES = [[1, 1, 1], [1.07, 1.06, 1.04], [0.9, 0.9, 0.9], [1.04, 1, 0.95], [0.82, 0.82, 0.82]];
  const TEINTE_BEBE = [0.26, 0.25, 0.25];

  // L'ombre douce sous un phoque couché, et les remous autour d'un phoque qui nage
  // (en gris sur fond noir : pour three.js, c'est le vert de l'image qui dit la transparence)
  function textureRonde(arrets) {
    const [toile, cx] = toileExpo(128, 128);
    cx.fillStyle = '#000';
    cx.fillRect(0, 0, 128, 128);
    const d = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [k, couleur] of arrets) d.addColorStop(k, couleur);
    cx.fillStyle = d;
    cx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(toile);
  }
  const texOmbre = textureRonde([[0, '#ffffff'], [0.6, '#808080'], [1, '#000000']]);
  const texRemous = textureRonde([[0, '#000000'], [0.5, '#262626'], [0.72, '#bfbfbf'], [0.86, '#4d4d4d'], [1, '#000000']]);
  const geoOmbre = new THREE.PlaneGeometry(1.25, 0.5).rotateX(-Math.PI / 2);
  const geoRemous = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const matOmbre = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: texOmbre, transparent: true, opacity: 0.35,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false });
  const matRemous = suivreJour(new THREE.MeshBasicMaterial({ color: 0xeef6f8, alphaMap: texRemous, transparent: true,
    opacity: 0.55, depthWrite: false, fog: false }));

  // Un phoque prend la place d'un « tube » (de l'arrière au nez) : deux phoques ne doivent pas se toucher
  function tube(x, z, ry, k) {
    const c = Math.cos(ry), s = Math.sin(ry);           // la tête regarde vers (c, -s)
    return { ax: x - 0.62 * k * c, az: z + 0.62 * k * s, bx: x + 0.57 * k * c, bz: z - 0.57 * k * s, r: 0.165 * k };
  }
  function distPointTube(px, pz, T) {
    const vx = T.bx - T.ax, vz = T.bz - T.az, l2 = vx * vx + vz * vz;
    const t = l2 ? Math.max(0, Math.min(1, ((px - T.ax) * vx + (pz - T.az) * vz) / l2)) : 0;
    return Math.hypot(px - T.ax - t * vx, pz - T.az - t * vz);
  }
  const sensRot = (ax, az, bx, bz, cx, cz) => Math.sign((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
  function distTubes(A, B) {
    const croisent = sensRot(A.ax, A.az, A.bx, A.bz, B.ax, B.az) !== sensRot(A.ax, A.az, A.bx, A.bz, B.bx, B.bz)
                  && sensRot(B.ax, B.az, B.bx, B.bz, A.ax, A.az) !== sensRot(B.ax, B.az, B.bx, B.bz, A.bx, A.bz);
    if (croisent) return 0;
    return Math.min(distPointTube(A.ax, A.az, B), distPointTube(A.bx, A.bz, B), distPointTube(B.ax, B.az, A), distPointTube(B.bx, B.bz, A));
  }
  // Pour qu'un phoque couché suive la pente : de combien il penche en avant (tangage) et sur le côté
  // (roulis), et de combien le sol s'écarte encore de son ventre (ecart)
  function assiette(hauteur, x, z, ry, k) {
    const L = k * 0.55, c = Math.cos(ry), sn = Math.sin(ry);
    const h = (t, cote) => hauteur(x + c * L * t + sn * L * cote, z - sn * L * t + c * L * cote);
    const h0 = h(0, 0), pente = (h(1, 0) - h(-1, 0)) / (2 * L), penteCote = (h(0, 0.3) - h(0, -0.3)) / (0.6 * L);
    let ecart = 0;
    for (const t of [-1, -0.5, 0.5, 1]) for (const cote of [-0.3, 0.3]) {
      ecart = Math.max(ecart, h(t, cote) - (h0 + pente * L * t + penteCote * L * cote));
    }
    return { y: h0 - 0.003, tangage: Math.atan(pente), roulis: -Math.atan(penteCote), ecart };
  }

  // =====================================================================
  //  LES PALMIERS, LES BUISSONS, L'HERBE, LES ROCHERS
  // =====================================================================
  // Un palmier, haut de 1 : un tronc fin un peu courbé, en anneaux, et une couronne de grandes palmes
  // qui retombent, avec quelques noix de coco
  function geometriePalmier() {
    const pieces = [];
    const tronc = (t) => new THREE.Vector3(0.17 * t * t, t, 0);
    for (let k = 0; k < 6; k++) {
      const a = tronc(k / 6), b = tronc((k + 1) / 6), d = new THREE.Vector3().subVectors(b, a);
      const seg = new THREE.CylinderGeometry(0.022 - 0.0018 * k, 0.026 - 0.0018 * k, 1, 6).translate(0, 0.5, 0);
      seg.scale(1, d.length() * 1.02, 1);
      seg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      seg.translate(a.x, a.y, a.z);
      pieces.push(degradeExpo(THREE, seg, k % 2 ? '#7a6347' : '#86704f', k % 2 ? '#8c7656' : '#977f5c'));
    }
    const sommet = tronc(1);
    pieces.push(teindreExpo(THREE, new THREE.SphereGeometry(0.035, 8, 6).translate(sommet.x, sommet.y, sommet.z), '#4d6b2a'));
    for (let k = 0; k < 3; k++) {                       // les noix de coco
      const a = k * 2.1;
      pieces.push(teindreExpo(THREE, new THREE.SphereGeometry(0.017, 6, 5)
        .translate(sommet.x + 0.03 * Math.cos(a), sommet.y - 0.03, 0.03 * Math.sin(a)), '#6b5130'));
    }
    const base = new THREE.Color('#3f6e27'), bout = new THREE.Color('#86b24c'), cc = new THREE.Color();
    for (let k = 0; k < 9; k++) {                       // les palmes : des bandes pliées en V qui retombent
      const ang = (k / 9) * Math.PI * 2 + 0.3 * Math.sin(k * 2.3);
      const leve = 0.55 + 0.3 * Math.sin(k * 1.7 + 0.4), L = 0.4 + 0.07 * Math.sin(k * 3.1);
      const ca = Math.cos(ang), sa = Math.sin(ang), N = 8;
      const p = [], cl = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const cx = sommet.x + ca * L * t, cy = sommet.y + L * (leve * t - 1.05 * t * t), cz = sa * L * t;
        const w = 0.085 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) ** 0.7;
        for (const cote of [-1, 0, 1]) {
          p.push(cx - sa * w * cote, cy - (cote ? w * 0.45 : 0), cz + ca * w * cote);
          cc.copy(base).lerp(bout, t).multiplyScalar(cote ? 1 : 1.12);
          cl.push(cc.r, cc.g, cc.b);
        }
        if (i < N) {
          const a = 3 * i, b = 3 * (i + 1);
          idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
        }
      }
      const palme = new THREE.BufferGeometry();
      palme.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      palme.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
      palme.setIndex(idx);
      palme.computeVertexNormals();
      pieces.push(palme);
    }
    return assemblerExpo(mergeGeometries, pieces.map((g) => { if (!g.attributes.normal) g.computeVertexNormals(); return g; }));
  }
  const geoPalmier = geometriePalmier();
  const matPalmier = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, fog: false }));
  // Des palmiers aux endroits donnés ({ x, z, h, taille })
  function planterPalmiers(parent, places) {
    const m = new THREE.InstancedMesh(geoPalmier, matPalmier, places.length);
    places.forEach((q, i) => m.setMatrixAt(i, matrice(q.x, q.h - 0.01, q.z, q.taille, q.taille * entre(0.9, 1.1), q.taille, entre(0, Math.PI * 2))));
    parent.add(m);
  }
  // Des buissons ronds ({ x, z, h, r }) de couleurs prises dans « verts »
  function planterBuissons(parent, places, verts) {
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
      suivreJour(new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, fog: false })), places.length);
    places.forEach((q, i) => {
      m.setMatrixAt(i, matrice(q.x, q.h + q.r * 0.15, q.z, q.r * entre(1, 1.4), q.r * entre(0.55, 0.85), q.r, entre(0, Math.PI * 2)));
      m.setColorAt(i, tmp.set(auHasard(verts)).multiplyScalar(entre(0.85, 1.1)));
    });
    parent.add(m);
  }
  // Des touffes d'herbe ({ x, z, h })
  const piecesTouffe = [];
  for (let k = 0; k < 6; k++) {
    const brin = degradeExpo(THREE, new THREE.ConeGeometry(0.004, 0.035, 3).translate(0, 0.0175, 0), '#3f6d22', '#a8c45a');
    piecesTouffe.push(brin.rotateZ(entre(0.12, 0.45)).rotateY((k / 6) * Math.PI * 2 + entre(-0.3, 0.3)));
  }
  const geoTouffe = assemblerExpo(mergeGeometries, piecesTouffe);
  function planterTouffes(parent, places) {
    const m = new THREE.InstancedMesh(geoTouffe, matCouleurs, places.length);
    places.forEach((q, i) => { const k = entre(0.6, 1.1); m.setMatrixAt(i, matrice(q.x, q.h - 0.003, q.z, k, k * entre(0.7, 1.1), k, entre(0, Math.PI * 2))); });
    parent.add(m);
  }
  // Des rochers de calcaire (gris-beige, plus clairs en haut, sombres et mouillés en bas)
  function formeRocher(graine, haut, bas) {
    const geo = geometrieRocherExpo(THREE, graine, { detail: 1, plat: 0.5, bosses: 0.4 });
    const p = geo.attributes.position, c = geo.attributes.color;
    const c1 = new THREE.Color(bas), c2 = new THREE.Color(haut), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      cc.copy(c1).lerp(c2, lisse(-0.7, 0.35, y)).multiplyScalar(0.88 + 0.24 * bruitExpo(p.getX(i) * 3 + graine, y * 3, p.getZ(i) * 3));
      c.setXYZ(i, cc.r, cc.g, cc.b);
    }
    return geo;
  }
  const matRoche = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, fog: false }));
  // Des rochers ({ x, z, r, haut : la hauteur de leur sommet }) : les formes sont partagées au hasard
  function poserRochers(parent, liste, formes) {
    const parForme = formes.map(() => []);
    for (const q of liste) {
      const ey = q.r * entre(0.65, 1.1);
      parForme[Math.floor(alea() * formes.length)].push(
        matrice(q.x, q.haut - 0.45 * ey, q.z, q.r * entre(0.9, 1.4), ey, q.r, entre(0, Math.PI * 2)).clone());
    }
    formes.forEach((geo, g) => {
      const m = new THREE.InstancedMesh(geo, matRoche, parForme[g].length);
      parForme[g].forEach((mat, i) => m.setMatrixAt(i, mat));
      parent.add(m);
    });
  }

  // =====================================================================
  //  1. LA CÔTE
  // =====================================================================
  // La côte part du bord gauche de la vitre et s'éloigne en biais vers le fond, à gauche. La terre est
  // du côté des z positifs (à gauche quand on regarde la vitrine). s : la distance à la côte (positive
  // sur la terre). La plage est large et douce ; derrière, des collines vertes qui montent (plus basses
  // près de la vitre), et une montagne au fond.
  const cote = new THREE.Group();
  cote.position.y = yMer;
  groupe.add(cote);
  const zCote = (u) => 0.62 + 0.36 * u + 0.1 * Math.sin(u * 2.1 + 0.6) + 0.05 * Math.sin(u * 4.7 + 2.1);
  function hauteurContinent(u, z) {
    const s = z - zCote(u);
    if (s <= 0) return -0.006 - 0.21 * lisse(0, 1.4, -s) ** 0.9;
    const plage = 0.07 * lisse(0, 0.5, s);
    const collines = 0.55 * lisse(0.38, 2.3, s) ** 1.2 * (0.7 + 0.6 * bruitDetailleExpo(u * 0.8 + 3, z * 0.8, 1, 3)) * lisse(0.05, 1.0, u);
    const montagne = 0.55 * Math.exp(-(((u - 2.5) / 0.75) ** 2) - (((z - 2.45) / 0.9) ** 2));
    const bosses = 0.022 * (bruitDetailleExpo(u * 5, z * 5, 2, 3) - 0.5) * lisse(0.45, 0.8, s);
    return -0.006 + plage + collines + montagne + bosses;
  }
  // Le banc de sable, dans la mer : long et fin, à peine sorti de l'eau
  const BANC = { u: 1.55, z: -0.62, angle: 0.45, demiLongueur: 0.55, demiLargeur: 0.12, haut: 0.028 };
  function hauteurBanc(u, z) {
    const du = u - BANC.u, dz = z - BANC.z, c = Math.cos(BANC.angle), s = Math.sin(BANC.angle);
    const a = (du * c + dz * s) / BANC.demiLongueur, b = (-du * s + dz * c) / BANC.demiLargeur;
    const q = a * a + b * b + 0.25 * (bruitExpo(u * 9, z * 9, 5) - 0.5);
    if (q >= 1) return -0.006 - 0.24 * lisse(1, 3.5, q);
    return -0.006 + BANC.haut * (1 - q) ** 0.7;
  }
  // Les petites îles éparpillées au loin : [u, z, ru, rz, hauteur]
  const ILES = [[2.85, -1.3, 0.2, 0.3, 0.12], [2.2, -2.3, 0.12, 0.18, 0.075], [3.15, 0.25, 0.11, 0.17, 0.07], [2.62, -0.35, 0.07, 0.1, 0.045]];
  const hauteurIles = (u, z) => Math.max(...ILES.map((ile) => bosse(ile, u, z)));
  const hauteurCoteBrute = (x, z) => {
    const u = uDe(x);
    return Math.max(hauteurContinent(u, z), hauteurBanc(u, z), hauteurIles(u, z));
  };

  // Les couleurs : le sable clair, plus foncé où il est mouillé ; l'herbe et les forêts tropicales ;
  // la roche claire là où c'est raide
  const SABLE = palette(['#eadab3', '#dfcea4', '#f2e6c6']);
  const SABLE_MOUILLE = new THREE.Color('#b9a782');
  const VERTS = palette(['#4c8a33', '#5a9a3b', '#3e7a2c', '#68a845', '#77b04e']);
  const SEC = new THREE.Color('#9aa158');
  const ROCHE = palette(['#8d8374', '#776e62']);
  function colorierCote(f, col) {
    const u = uDe(f.x), z = f.z;
    const hc = hauteurContinent(u, z), hb = hauteurBanc(u, z), hi = hauteurIles(u, z);
    const n1 = hasardExpo(f.i, 3, 7), tache = bruitDetailleExpo(u * 2.4 + 40, z * 2.4 - 13, 0, 3);
    const nuance = bruitDetailleExpo(u * 4 + 11, z * 4 - 3, 1, 2);
    let sorte;
    if (hb >= hc && hb >= hi) sorte = 'sable';
    else if (hi > hc) sorte = f.h > 0.018 + 0.02 * nuance ? 'vert' : 'sable';
    else sorte = z - zCote(u) < 0.46 + 0.16 * (tache - 0.5) ? 'sable' : 'vert';
    if (sorte === 'vert' && f.ny < 0.62) sorte = 'roche';
    if (sorte === 'sable') {
      col.copy(SABLE[0]).lerp(SABLE[1], nuance).lerp(SABLE[2], lisse(0.55, 0.8, tache) * 0.6).multiplyScalar(0.98 + 0.04 * n1);
      col.lerp(SABLE_MOUILLE, lisse(0.012, 0.0, f.h));
    } else if (sorte === 'vert') {
      col.copy(VERTS[1]).lerp(VERTS[2], lisse(0.35, 0.7, nuance)).lerp(VERTS[4], lisse(0.6, 0.3, nuance) * 0.5);
      col.lerp(SEC, lisse(0.6, 0.78, tache) * 0.7).multiplyScalar(0.96 + 0.08 * n1);
    } else {
      col.copy(ROCHE[0]).lerp(ROCHE[1], nuance).multiplyScalar(0.94 + 0.12 * n1);
    }
    f.sorte = sorte;
  }
  // Le continent (avec la petite île tout au fond), le banc de sable, puis chacune des autres îles
  const Z_COTE = -0.2;
  const terrainsCote = [terrain(cote, hauteurCoteBrute, xDe(P + 0.05), xDe(-0.01), Z_COTE, W / 2 + 0.05, 0.03, colorierCote),
    terrain(cote, hauteurCoteBrute, xDe(BANC.u + 0.65), xDe(BANC.u - 0.65), BANC.z - 0.4, Z_COTE, 0.018, colorierCote)];
  for (const [u0, z0, ru, rz] of ILES) {
    if (z0 + 1.6 * rz < Z_COTE) {
      terrainsCote.push(terrain(cote, hauteurCoteBrute, xDe(u0 + 1.6 * ru), xDe(u0 - 1.6 * ru), z0 - 1.6 * rz, z0 + 1.6 * rz, 0.02, colorierCote));
    }
  }
  const terrainContinent = terrainsCote[0];
  const hauteurCote = (x, z) => (terrainsCote.find((t) => t.contient(x, z)) || terrainContinent).hauteur(x, z);
  // Le devant du continent, contre la vitre : un bord de terre (sinon on verrait sous le sol)
  {
    const x0 = xDe(-0.01), N = 60, p = [], c = [];
    const terre = new THREE.Color('#5f5444');
    for (let i = 0; i < N; i++) {
      const za = zCote(0) - 0.05 + (W / 2 + 0.05 - zCote(0) + 0.05) * i / N, zb = za + (W / 2 + 0.05 - zCote(0) + 0.05) / N;
      const ha = hauteurCoteBrute(x0, za), hb = hauteurCoteBrute(x0, zb);
      p.push(x0, ha, za, x0, -0.08, za, x0, hb, zb, x0, -0.08, za, x0, -0.08, zb, x0, hb, zb);
      for (let k = 0; k < 6; k++) c.push(terre.r, terre.g, terre.b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    geo.computeVertexNormals();
    cote.add(new THREE.Mesh(geo, suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, fog: false }))));
  }
  const toutesFacettes = { hauteur: hauteurCote, facettes: terrainsCote.flatMap((t) => t.facettes) };
  const estIle = (q) => hauteurIles(uDe(q.x), q.z) > hauteurContinent(uDe(q.x), q.z) && hauteurIles(uDe(q.x), q.z) > hauteurBanc(uDe(q.x), q.z);

  // Les rochers : au bord de l'eau et dans l'eau peu profonde, le long de la côte, et autour des îles
  const occupe = [];                       // les rochers et les palmiers : { x, z, r } (pas de phoque dessus)
  const rochersCote = [];
  for (let essai = 0; essai < 400 && rochersCote.length < 26; essai++) {
    const u = entre(0.35, 3.1), s = rochersCote.length < 19 ? entre(-0.14, 0.06) : entre(-0.36, -0.14);
    const x = xDe(u), z = zCote(u) + s;
    if (!dansLaSalle(x, z, 0.12)) continue;
    // Plutôt par petits groupes (deux pointes rocheuses), pas partout sur la plage
    if (bruitExpo(u * 2.2 + 4, 0.5) < 0.52 && alea() < 0.85) continue;
    const r = entre(0.022, 0.065);
    if (rochersCote.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r)) continue;
    rochersCote.push({ x, z, r, haut: Math.max(hauteurCoteBrute(x, z), -0.01) + r * entre(0.25, 0.7) });
  }
  for (const [u0, z0, ru, rz] of ILES) {
    for (let k = 0; k < 4; k++) {
      const a = entre(0, Math.PI * 2), x = xDe(u0 + Math.cos(a) * ru * 1.05), z = z0 + Math.sin(a) * rz * 1.05, r = entre(0.015, 0.035);
      rochersCote.push({ x, z, r, haut: r * entre(0.2, 0.6) });
    }
  }
  const formesCalcaire = [0, 1, 2].map((g) => formeRocher(90 + g, '#9c9484', '#45403a'));
  poserRochers(cote, rochersCote, formesCalcaire);
  for (const q of rochersCote) occupe.push({ x: q.x, z: q.z, r: q.r * 1.1 });

  // Les palmiers : derrière la plage, sur les collines et sur les îles (plus petits : elles sont loin)
  const placesPalmiers = [
    ...endroits(terrainContinent, 26, (f) => f.sorte === 'vert' && f.ny > 0.8 && f.z - zCote(uDe(f.x)) < 1.0 && uDe(f.x) > 0.3, 0.12)
      .map((q) => ({ ...q, taille: entre(0.42, 0.6) })),
    ...endroits(terrainContinent, 18, (f) => f.sorte === 'vert' && f.ny > 0.75 && f.z - zCote(uDe(f.x)) >= 1.0, 0.18)
      .map((q) => ({ ...q, taille: entre(0.35, 0.5) })),
    ...endroits(toutesFacettes, 9, (f) => f.sorte === 'vert' && estIle(f), 0.06).map((q) => ({ ...q, taille: entre(0.13, 0.2) })),
  ];
  planterPalmiers(cote, placesPalmiers);
  for (const q of placesPalmiers) occupe.push({ x: q.x, z: q.z, r: 0.035 * q.taille / 0.5 });
  // Les buissons : une forêt serrée sur les collines, plus clairsemée près de la plage
  const VERTS_BUISSONS = ['#3d6e27', '#4a7d2b', '#558a31', '#356528', '#64963a'];
  planterBuissons(cote, [
    ...endroits(terrainContinent, 330, (f) => f.sorte !== 'sable' && f.z - zCote(uDe(f.x)) > 0.9).map((q) => ({ ...q, r: entre(0.045, 0.09) })),
    ...endroits(terrainContinent, 120, (f) => f.sorte === 'vert' && f.z - zCote(uDe(f.x)) <= 0.9).map((q) => ({ ...q, r: entre(0.02, 0.045) })),
    ...endroits(toutesFacettes, 50, (f) => f.sorte === 'vert' && estIle(f)).map((q) => ({ ...q, r: entre(0.012, 0.028) })),
  ].filter((q) => occupe.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > o.r + q.r * 0.6)), VERTS_BUISSONS);
  planterTouffes(cote, endroits(toutesFacettes, 700, (f) => f.sorte === 'vert' || (f.sorte === 'sable' && f.h > 0.05 && alea() < 0.3)));

  // --- Les phoques de la côte ---
  // { maillage, i, x, y, z, ry, tangage, roulis, k, eau, phase, rang, montre }
  const phoques = [];
  const corps = [];                        // les tubes de tous les phoques déjà placés
  const tubeLibre = (T) => corps.every((B) => distTubes(T, B) > T.r + B.r + 0.004)
    && occupe.every((o) => distPointTube(o.x, o.z, T) > o.r + T.r);
  // Ajoute des phoques : tirer() propose un phoque ({ x, z, ry, k, pose, eau, bebe }) ; on le garde s'il
  // a de la place (et s'il est bien posé sur le sable)
  function ajouterPhoques(nombre, tirer) {
    for (let essai = 0, faits = 0; essai < nombre * 120 && faits < nombre; essai++) {
      const q = tirer();
      if (!q || !dansLaSalle(q.x, q.z, 0.2)) continue;
      const T = tube(q.x, q.z, q.ry, q.k);
      if (!tubeLibre(T)) continue;
      if (q.eau) {
        q.y = q.pose === 'tete' ? -0.1 * q.k : -0.165 * q.k;
        if ([[T.ax, T.az], [T.bx, T.bz], [q.x, q.z]].some(([x, z]) => hauteurCoteBrute(x, z) > -0.02)) continue;
        q.tangage = 0; q.roulis = 0;
      } else {
        const a = assiette(hauteurCote, q.x, q.z, q.ry, q.k);
        if (a.ecart > 0.01 || Math.abs(a.tangage) > 0.3 || Math.abs(a.roulis) > 0.25) continue;
        Object.assign(q, a);
      }
      corps.push(T);
      phoques.push(q);
      faits++;
    }
  }
  // La direction de la mer, depuis un point de la côte (pour tourner les phoques vers l'eau ou vers la terre)
  const versLaMer = (u) => Math.atan2(1, -(zCote(u + 0.01) - zCote(u - 0.01)) / 0.02);
  const tirerPose = () => auHasard(['couche', 'couche', 'couche', 'banane', 'dort', 'dort']);
  const tirerSens = (u) => versLaMer(u) + auHasard([0, 0, Math.PI, Math.PI / 2, -Math.PI / 2]) + entre(-0.6, 0.6);
  // Sur la plage, serrés les uns contre les autres (des adultes et quelques bébés noirs)
  ajouterPhoques(56, () => {
    const [q] = endroits(terrainContinent, 1, (f) => f.sorte === 'sable' && f.h > -0.012 && f.h < 0.07 && f.ny > 0.9 && uDe(f.x) > 0.4
                                                    && f.z - zCote(uDe(f.x)) > -0.08);
    if (!q) return null;
    const bebe = alea() < 0.13, u = uDe(q.x);
    return { x: q.x, z: q.z, ry: tirerSens(u), k: (bebe ? TAILLE_BEBE : TAILLE_ADULTE) * entre(0.92, 1.08),
             pose: bebe ? auHasard(['couche', 'dort']) : tirerPose(), bebe };
  });
  // Sur le banc de sable
  ajouterPhoques(9, () => {
    const [q] = endroits(toutesFacettes, 1, (f) => f.sorte === 'sable' && f.h > 0.002 && hauteurBanc(uDe(f.x), f.z) > hauteurContinent(uDe(f.x), f.z));
    if (!q) return null;
    const leLongDuBanc = Math.atan2(-Math.sin(BANC.angle), -Math.cos(BANC.angle));
    return { x: q.x, z: q.z, ry: leLongDuBanc + auHasard([0, Math.PI]) + entre(-0.35, 0.35), k: TAILLE_ADULTE * entre(0.92, 1.08), pose: tirerPose() };
  });
  // Dans l'eau, qui nagent : la tête dehors, ou tout le dos à la surface (plutôt devant, là où on les voit)
  ajouterPhoques(56, () => {
    const u = entre(0.55, 3.0), x = xDe(u);
    const z = alea() < 0.65 ? entre(-1.9, zCote(u) - 0.1) : entre(-W / 2, zCote(u) - 0.1);
    return { x, z, ry: entre(-Math.PI, Math.PI), k: TAILLE_ADULTE * entre(0.9, 1.08), pose: alea() < 0.62 ? 'tete' : 'couche', eau: true };
  });
  // Les rangs : ceux qui restent le plus longtemps sont bien en vue (pas tout au fond, pas des bébés)
  const enVue = (q) => { const u = uDe(q.x); return u > 0.7 && u < 2.5 && q.z > -1.6 && q.z < 1.8 && !q.bebe; };
  phoques.map((q) => ({ q, cle: alea() + (enVue(q) ? 0 : 1) + (q.bebe ? 1 : 0) }))
    .sort((a, b) => a.cle - b.cle).forEach((o, rang) => { o.q.rang = rang; });
  const NB_PHOQUES = phoques.length;

  // Les maillages : un par pose (les phoques qui nagent sur le dos prennent la pose « couché »)
  const parPose = {};
  for (const q of phoques) (parPose[q.pose] = parPose[q.pose] || []).push(q);
  for (const nom in parPose) {
    const m = new THREE.InstancedMesh(geosPhoque[nom], matPhoque, parPose[nom].length);
    m.frustumCulled = false;
    parPose[nom].forEach((q, i) => {
      q.maillage = m;
      q.i = i;
      q.phase = entre(0, Math.PI * 2);
      q.montre = -1;
      m.setColorAt(i, tmp.setRGB(...(q.bebe ? TEINTE_BEBE : auHasard(TEINTES))));
    });
    cote.add(m);
  }
  const phoquesSable = phoques.filter((q) => !q.eau), phoquesEau = phoques.filter((q) => q.eau);
  const ombres = new THREE.InstancedMesh(geoOmbre, matOmbre, phoquesSable.length);
  phoquesSable.forEach((q, i) => { q.iOmbre = i; });
  const remous = new THREE.InstancedMesh(geoRemous, matRemous, phoquesEau.length);
  phoquesEau.forEach((q, i) => { q.iRemous = i; });
  for (const m of [ombres, remous]) { m.frustumCulled = false; cote.add(m); }
  // Montre un phoque plus ou moins (1 : bien là ; 0 : parti). Sur le sable, il rapetisse ; dans l'eau,
  // il plonge. bouge : sa petite hauteur sur les vagues.
  function reglerPhoque(q, f, bouge = 0) {
    if (q.montre === f && !bouge) return;
    q.montre = f;
    if (q.eau) {
      const k = f > 0 ? q.k : 0;
      q.maillage.setMatrixAt(q.i, matrice(q.x, q.y - (1 - f) * 0.4 * q.k + bouge, q.z, k, k, k, q.ry, 0.03 * Math.sin(q.phase), 0));
      const c = Math.cos(q.ry), s = Math.sin(q.ry), avance = q.pose === 'tete' ? 0.2 * q.k : 0.05 * q.k;
      const r = q.k * f * (1 + 6 * bouge);
      remous.setMatrixAt(q.iRemous, matrice(q.x + c * avance, 0.003, q.z - s * avance, r * 1.15, 1, r * (q.pose === 'tete' ? 0.75 : 0.5), q.ry));
      remous.instanceMatrix.needsUpdate = true;
    } else {
      const k = q.k * f;
      q.maillage.setMatrixAt(q.i, matrice(q.x, q.y, q.z, k, k, k, q.ry, q.tangage, q.roulis));
      ombres.setMatrixAt(q.iOmbre, matrice(q.x, q.y + 0.006, q.z, k * 1.05, 1, k * 1.15, q.ry));
      ombres.instanceMatrix.needsUpdate = true;
    }
    q.maillage.instanceMatrix.needsUpdate = true;
  }

  // Les îles lointaines, peintes sur l'horizon (devant le ciel, derrière les nuages). À gauche, la côte
  // qui continue au loin.
  const yH1 = hauteurYeux - 0.02, yH2 = hauteurYeux + 0.34;
  const [toileIles, cI] = toileExpo(2048, 512);
  const yLigne = Math.round(512 * (1 - (hauteurYeux - yH1) / (yH2 - yH1)));
  for (const [x0, larg, hautI, couleur] of [[560, 330, 70, 'rgba(98, 132, 104, 0.85)'], [930, 80, 34, 'rgba(112, 142, 128, 0.8)'],
    [1120, 190, 52, 'rgba(108, 140, 122, 0.8)'], [1390, 60, 22, 'rgba(120, 150, 140, 0.75)'], [1560, 150, 40, 'rgba(112, 144, 130, 0.78)'],
    [1800, 90, 26, 'rgba(120, 150, 140, 0.75)']]) {
    cI.fillStyle = couleur;
    cI.beginPath();
    cI.moveTo(x0, yLigne + 2);
    for (let x = 0; x <= larg; x += 4) {
      const t = x / larg;
      const y = hautI * Math.sin(Math.PI * t) ** 0.6 * (0.82 + 0.18 * Math.sin(t * 19 + x0));
      cI.lineTo(x0 + x, yLigne - y);
    }
    cI.lineTo(x0 + larg, yLigne + 2);
    cI.fill();
  }
  const ilesPeintes = new THREE.Mesh(demiEllipse(yH1, yH2, 0.004),
    suivreJour(new THREE.MeshBasicMaterial({ map: textureExpo(THREE, toileIles), transparent: true, depthWrite: false,
                                             side: THREE.DoubleSide, fog: false })));
  ilesPeintes.renderOrder = -1;            // dessinées avant les nuages (qui passent devant)
  groupe.add(ilesPeintes);

  // La mer de la côte : turquoise près du rivage, avec un récif de corail le long de la côte (de l'écume
  // dessus, par endroits) et des taches de corail dans l'eau peu profonde ; bleu profond au large
  const CORAIL = new THREE.Color('#7d8a5c');
  const matMerCote = fond.ajouterMer((x, z) => {
    const u = uDe(x), s = z - zCote(u);
    let d = Math.max(0, -hauteurCoteBrute(x, z));
    let ecume = lisse(0.012, 0.002, d);
    for (const q of rochersCote) ecume = Math.max(ecume, lisse(q.r * 1.8, q.r, Math.hypot(x - q.x, z - q.z)));
    const zoneRecif = lisse(0.42, 0.56, -s) * lisse(0.95, 0.78, -s);
    d *= 1 - 0.75 * zoneRecif;
    const n = bruitExpo(u * 9 + 2, z * 9 - 7);
    const recif = zoneRecif * lisse(0.32, 0.52, n);
    ecume = Math.max(ecume, recif * lisse(0.8, 0.88, -s) * 0.5 * lisse(0.4, 0.7, bruitExpo(u * 16, z * 16, 3)));
    const tache = lisse(0.6, 0.72, bruitExpo(u * 7 + 31, z * 7 - 4)) * lisse(0.0, 0.015, d) * lisse(0.14, 0.07, d);
    return { profondeur: d, ecume, teinte: CORAIL, part: Math.max(recif * 0.35, tache * 0.3) };
  }, { clair: '#40ccc1', moyen: '#1e9dc0', eclat: 0.45 });

  // =====================================================================
  //  2. LES BANCS DE SERRANILLA
  // =====================================================================
  // Au milieu de la mer : un atoll, un anneau de récif de corail (à peine sous l'eau, avec de l'écume
  // tout autour et des formations rocheuses qui sortent par endroits) autour d'un lagon turquoise.
  // Sur l'anneau, de petits îlots de sable blanc, avec un peu de végétation basse sur les plus grands
  // (sur leur moitié du fond : le devant reste en sable).
  const atoll = new THREE.Group();
  atoll.position.y = yMer;
  atoll.visible = false;
  groupe.add(atoll);
  const AT = { u: 1.95, z: -0.2, ru: 0.95, rz: 1.75 };
  const bordAtoll = (ang) => 1 + 0.07 * Math.sin(3 * ang + 1.0) + 0.05 * Math.sin(5 * ang + 0.3) + 0.03 * Math.sin(9 * ang + 2);
  function rayonAtoll(u, z) {
    const du = (u - AT.u) / AT.ru, dz = (z - AT.z) / AT.rz, ang = Math.atan2(dz, du);
    return { r: Math.hypot(du, dz) / bordAtoll(ang), ang };
  }
  // Les îlots : [u, z, ru, rz, hauteur, verdure (la part couverte de plantes)]. Le premier est le plus
  // grand, devant (c'est là qu'est le dernier phoque).
  const ILOTS = [[1.1, -0.4, 0.17, 0.36, 0.045, 0.45], [2.78, 0.5, 0.1, 0.2, 0.03, 0.4], [2.33, -1.72, 0.08, 0.16, 0.026, 0.3],
                 [1.52, 1.3, 0.07, 0.13, 0.02, 0], [2.02, -0.62, 0.05, 0.09, 0.011, 0]];
  const hauteurIlotsBrute = (x, z) => Math.max(...ILOTS.map((il) => bosse(il, uDe(x), z, 0.55)));
  const SABLE_BLANC = palette(['#f3ead3', '#ebdfc3', '#f8f1df']);
  const VERTS_ILOTS = palette(['#6f8d3e', '#7f9a47', '#5f7e36', '#a3a25c']);
  function colorierIlot(f, col) {
    const u = uDe(f.x);
    const il = ILOTS.reduce((m, q) => (bosse(q, u, f.z, 0.55) > bosse(m, u, f.z, 0.55) ? q : m));
    const n1 = hasardExpo(f.i, 5, 9), nuance = bruitDetailleExpo(u * 6 + 3, f.z * 6, 2, 2);
    const vert = il[5] > 0 && u > il[0] - 0.02 && f.h > il[4] * (0.95 - il[5]) && bruitDetailleExpo(u * 9 + 7, f.z * 9 - 1, 4, 2) > 0.42;
    f.sorte = vert ? 'vert' : 'sable';
    if (vert) col.copy(VERTS_ILOTS[0]).lerp(VERTS_ILOTS[1], nuance).lerp(VERTS_ILOTS[3], lisse(0.6, 0.8, nuance) * 0.6);
    else col.copy(SABLE_BLANC[0]).lerp(SABLE_BLANC[1], nuance).lerp(SABLE_BLANC[2], n1 * 0.5).lerp(SABLE_MOUILLE, lisse(0.01, 0.0, f.h) * 0.6);
    col.multiplyScalar(0.97 + 0.05 * n1);
  }
  const terrainsIlots = ILOTS.map(([u0, z0, ru, rz]) =>
    terrain(atoll, hauteurIlotsBrute, xDe(u0 + 1.5 * ru), xDe(u0 - 1.5 * ru), z0 - 1.5 * rz, z0 + 1.5 * rz, ru > 0.12 ? 0.012 : 0.014, colorierIlot));
  const facettesIlots = { hauteur: (x, z) => terrainsIlots[0].hauteur(x, z), facettes: terrainsIlots.flatMap((t) => t.facettes) };
  planterBuissons(atoll, endroits(facettesIlots, 70, (f) => f.sorte === 'vert').map((q) => ({ ...q, r: entre(0.01, 0.022) })),
                  ['#5d7a34', '#6c8a3a', '#7a9442', '#526f2e']);
  planterTouffes(atoll, endroits(facettesIlots, 160, (f) => f.sorte === 'vert' || (f.sorte === 'sable' && f.h > 0.02 && alea() < 0.25)));
  // Les formations rocheuses : de petits blocs de corail mort et de calcaire, sur l'anneau du récif
  // (qui sortent à peine de l'eau), et de plus gros près des îlots
  const rochersAtoll = [];
  const libreAtoll = (x, z, r) => rochersAtoll.every((q) => Math.hypot(q.x - x, q.z - z) > q.r + r)
    && hauteurIlotsBrute(x, z) < -0.012;
  for (let essai = 0; essai < 3000 && rochersAtoll.length < 70; essai++) {
    const ang = entre(-Math.PI, Math.PI), r0 = entre(0.94, 1.07) * bordAtoll(ang);
    const u = AT.u + Math.cos(ang) * AT.ru * r0, z = AT.z + Math.sin(ang) * AT.rz * r0, x = xDe(u);
    if (bruitExpo(ang * 2.5 + 3, 1.7) < 0.45) continue;              // par endroits seulement
    const r = rochersAtoll.length < 12 ? entre(0.04, 0.075) : entre(0.012, 0.04);
    if (!libreAtoll(x, z, r) || !dansLaSalle(x, z, 0.15)) continue;
    rochersAtoll.push({ x, z, r, haut: rochersAtoll.length < 12 ? entre(0.025, 0.07) : entre(-0.004, 0.025) });
  }
  poserRochers(atoll, rochersAtoll, [0, 1, 2].map((g) => formeRocher(120 + g, '#aaa392', '#4e4943')));

  // Le dernier phoque, couché sur le sable du plus grand îlot, de profil
  const phoqueSeul = new THREE.Group();
  {
    const x = xDe(1.03), z = -0.4, ry = 1.25, k = TAILLE_ADULTE;
    const a = assiette(terrainsIlots[0].hauteur, x, z, ry, k);
    const corpsSeul = new THREE.Mesh(geosPhoque.couche, matPhoque);
    corpsSeul.scale.setScalar(k);
    corpsSeul.rotation.order = 'YZX';
    corpsSeul.rotation.set(a.roulis, ry, a.tangage);
    corpsSeul.position.set(x, a.y, z);
    const ombre = new THREE.Mesh(geoOmbre, matOmbre);
    ombre.scale.set(k * 1.05, 1, k * 1.15);
    ombre.rotation.y = ry;
    ombre.position.set(x, a.y + 0.006, z);
    phoqueSeul.add(corpsSeul, ombre);
  }
  atoll.add(phoqueSeul);

  // La mer des bancs de Serranilla : bleu profond tout autour ; sur l'anneau, le récif (du corail brun
  // sous très peu d'eau) et une ligne d'écume au bord extérieur ; dedans, le lagon turquoise clair avec
  // des têtes de corail ; du sable clair sous l'eau autour des îlots
  const CORAIL_RECIF = new THREE.Color('#9a8458'), CORAIL_LAGON = new THREE.Color('#6f9a80'), SABLE_SOUS_L_EAU = new THREE.Color('#9fe3d6');
  const teinteAtoll = new THREE.Color();
  const matMerAtoll = fond.ajouterMer((x, z) => {
    const u = uDe(x), { r, ang } = rayonAtoll(u, z);
    const n = bruitDetailleExpo(u * 5 + 7, z * 5 - 2, 3, 3);
    let d;
    if (r > 1.08) d = 0.012 + 0.23 * lisse(1.08, 1.7, r);           // la pente du récif, vers le large
    else if (r > 0.9) d = 0.004 + 0.01 * n;                           // le haut du récif
    else d = 0.024 + 0.03 * n;                                        // le lagon
    const crete = lisse(0.84, 0.94, r) * lisse(1.15, 1.06, r);
    let part = crete * (0.3 + 0.4 * n);
    teinteAtoll.copy(CORAIL_RECIF);
    let ecume = lisse(1.0, 1.06, r) * lisse(1.2, 1.1, r) * (0.35 + 0.65 * lisse(0.35, 0.65, bruitExpo(ang * 7 + 1, r * 3)));
    if (r < 0.9) {                                                     // les têtes de corail du lagon
      const tache = lisse(0.6, 0.7, bruitExpo(u * 9 + 3, z * 9 - 5));
      if (tache * 0.4 > part) { part = tache * 0.4; teinteAtoll.copy(CORAIL_LAGON); }
    }
    const hi = hauteurIlotsBrute(x, z);                                // le sable clair autour des îlots
    if (hi > -0.05) {
      const k = lisse(-0.05, -0.01, hi);
      teinteAtoll.lerp(SABLE_SOUS_L_EAU, k);
      part = Math.max(part, k * 0.7);
      d = Math.min(d, -hi);
      ecume = Math.max(ecume, lisse(-0.012, -0.002, hi));
    }
    for (const q of rochersAtoll) ecume = Math.max(ecume, lisse(q.r * 1.6, q.r * 0.9, Math.hypot(x - q.x, z - q.z)));
    return { profondeur: Math.max(0, d), ecume, teinte: teinteAtoll, part };
  }, { clair: '#58d9cd', moyen: '#22a8c6', eclat: 0.45 });
  matMerAtoll.userData.maillage.visible = false;

  // =====================================================================
  //  LES OISEAUX DE MER, LA BRUME DU VOYAGE
  // =====================================================================
  // Quelques mouettes qui tournent au-dessus de la mer en battant des ailes
  const matPlume = suivreJour(new THREE.MeshBasicMaterial({ color: 0xf4f4f0, side: THREE.DoubleSide, fog: false }));
  const matBoutAile = suivreJour(new THREE.MeshBasicMaterial({ color: 0x3a3a3c, side: THREE.DoubleSide, fog: false }));
  const geoAile = new THREE.BufferGeometry();
  geoAile.setAttribute('position', new THREE.Float32BufferAttribute([0.25, 0, 0, -0.25, 0, 0, -0.1, 0, 1], 3));
  geoAile.computeVertexNormals();
  const geoBout = new THREE.BufferGeometry();
  geoBout.setAttribute('position', new THREE.Float32BufferAttribute([-0.04, 0.001, 0.75, -0.18, 0.001, 0.75, -0.1, 0.001, 1], 3));
  geoBout.computeVertexNormals();
  const oiseaux = [];
  for (let k = 0; k < 6; k++) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6).scale(1, 0.3, 0.3), matPlume));
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), matBoutAile);
    tete.position.set(0.48, 0.06, 0);
    m.add(tete);
    const ailes = [-1, 1].map((c) => {
      const aile = new THREE.Group();
      aile.add(new THREE.Mesh(geoAile, matPlume), new THREE.Mesh(geoBout, matBoutAile));
      aile.scale.set(1, 1, c * 1.1);
      m.add(aile);
      return aile;
    });
    m.scale.setScalar(entre(0.05, 0.065));
    groupe.add(m);
    oiseaux.push({ m, ailes, angle: entre(0, Math.PI * 2), vitesse: entre(0.22, 0.4) * (alea() < 0.5 ? -1 : 1),
                   ru: entre(0.4, 0.8), rz: entre(0.9, 1.7), haut: yMer + entre(1.2, 2.0), phase: entre(0, 6) });
  }
  function animerOiseaux(dt, temps) {
    for (const o of oiseaux) {
      o.angle += o.vitesse * dt;
      o.m.position.set(xDe(1.85 + o.ru * Math.cos(o.angle)), o.haut + 0.06 * Math.sin(temps * 0.7 + o.phase), -0.2 + o.rz * Math.sin(o.angle));
      const vx = o.ru * Math.sin(o.angle) * Math.sign(o.vitesse), vz = o.rz * Math.cos(o.angle) * Math.sign(o.vitesse);
      o.m.rotation.set(-0.25 * Math.sign(o.vitesse), Math.atan2(-vz, vx), 0);
      const battement = 0.45 * Math.sin(temps * 7 + o.phase);
      o.ailes[0].rotation.x = battement;
      o.ailes[1].rotation.x = -battement;
    }
  }

  // La brume du voyage : juste derrière la vitre, elle cache tout pendant qu'on change de lieu (elle
  // glisse sur le côté, comme si on passait dans les nuages)
  const [toileBrume, cB] = toileExpo(1024, 512);
  cB.fillStyle = 'rgb(226, 234, 240)';
  cB.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 160; k++) {
    const x = entre(0, 1024), y = entre(0, 512), r = entre(40, 150), clair = alea() < 0.6;
    for (const dx of [-1024, 0, 1024]) {
      const d = cB.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      d.addColorStop(0, clair ? 'rgba(255, 255, 255, 0.55)' : 'rgba(190, 204, 216, 0.4)');
      d.addColorStop(1, 'rgba(255, 255, 255, 0)');
      cB.fillStyle = d;
      cB.fillRect(x + dx - r, y - r, 2 * r, 2 * r);
    }
  }
  const texBrume = textureExpo(THREE, toileBrume);
  texBrume.wrapS = THREE.RepeatWrapping;
  const matBrume = suivreJour(new THREE.MeshBasicMaterial({ map: texBrume, transparent: true, opacity: 0, depthWrite: false,
                                                           side: THREE.DoubleSide, fog: false }));
  const brume = new THREE.Mesh(new THREE.PlaneGeometry(W, fond.hautEnclos - yMer + 0.2).rotateY(Math.PI / 2), matBrume);
  brume.position.set(-e - 0.03, (fond.hautEnclos + yMer) / 2, 0);
  brume.renderOrder = 2;
  brume.visible = false;
  groupe.add(brume);
  function reglerBrume(f) {
    brume.visible = f > 0.002;
    matBrume.opacity = Math.min(1, f);
  }

  // =====================================================================
  //  LE TEMPS QUI PASSE
  // =====================================================================
  const { couleurDuJour, eclairer, BLANC } = fond;
  const lumiere = new THREE.Color();
  let vitesseTemps = 1, horloge = 0;
  const lieuDe = (i) => (epoques[i].lieu === 'serranilla' ? 'serranilla' : 'cote');
  const nbPhoques = (i) => (lieuDe(i) === 'cote' ? Math.min(epoques[i].phoques ?? NB_PHOQUES, NB_PHOQUES) : 0);
  function montrerLieu(lieu, phoqueDeSerranilla = true) {
    cote.visible = lieu === 'cote';
    atoll.visible = !cote.visible;
    ilesPeintes.visible = cote.visible;
    matMerCote.userData.maillage.visible = cote.visible;
    matMerAtoll.userData.maillage.visible = atoll.visible;
    phoqueSeul.visible = phoqueDeSerranilla;
  }
  const phoqueA = (i) => lieuDe(i) === 'serranilla' && (epoques[i].phoques ?? 1) > 0;

  // Le point de vue de la cinématique : juste derrière la vitre, assez haut au-dessus de la mer ; il
  // regarde droit devant, en plongeant un peu (on voit la côte à gauche et la mer, ou tout l'atoll)
  const plongee = 0.4;
  const posVue = new THREE.Vector3(-e + 0.08, yMer + 1.45, 0.25);
  const pointDeVue = {
    position: posVue,
    cible: posVue.clone().add(new THREE.Vector3(-Math.cos(plongee), -Math.sin(plongee), 0)),
  };

  function montrerEpoque(i) {
    const n = nbPhoques(i);
    for (const q of phoques) reglerPhoque(q, q.rang < n ? 1 : 0);
    montrerLieu(lieuDe(i), phoqueA(i));
    reglerBrume(0);
    eclairer(BLANC);
    vitesseTemps = 1;
    dessinerAnnee(epoques[i].etiquette || epoques[i].annee, epoques[i].sousTitre);
  }
  montrerEpoque(0);

  return {
    groupe,
    pointDeVue,
    montrerEpoque,
    // Le temps passe de l'époque "de" à l'époque "a" ; t va de 0 (début) à 1 (fin). Les jours et les
    // nuits défilent ; les phoques en trop s'en vont un par un. Si le lieu change, la brume passe devant
    // la vitre et on arrive aux bancs de Serranilla. Renvoie l'année à afficher et son sous-titre.
    passerLeTemps(de, a, t) {
      const E1 = epoques[de], E2 = epoques[a];
      const change = lieuDe(de) !== lieuDe(a);
      // Les phoques de la côte (s'il faut changer de lieu, ils s'en vont tous avant la brume)
      const nDe = nbPhoques(de), nA = nbPhoques(a), bas = Math.min(nDe, nA), hautN = Math.max(nDe, nA);
      const [t1, t2] = change ? [0.08, 0.38] : [0.1, 0.8];
      for (const q of phoques) {
        if (q.rang < bas) { reglerPhoque(q, 1); continue; }
        if (q.rang >= hautN) { reglerPhoque(q, 0); continue; }
        const ordre = nDe > nA ? hautN - 1 - q.rang : q.rang - bas;
        const moment = t1 + (t2 - t1) * (ordre + 0.5) / (hautN - bas);
        const f = lisse(moment - 0.03, moment + 0.035, t);
        reglerPhoque(q, Math.round(20 * (nDe > nA ? 1 - f : f)) / 20);
      }
      // La brume, et le changement de lieu derrière elle
      if (change) {
        reglerBrume(lisse(0.38, 0.5, t) * lisse(0.68, 0.56, t));
        const arrive = t >= 0.53;
        montrerLieu(lieuDe(arrive ? a : de), arrive ? phoqueA(a) : phoqueA(de));
      }
      // Les jours et les nuits
      const force = lisse(0, 0.1, t) * lisse(1, 0.86, t);
      const nbJours = Math.min(5, Math.max(2, Math.round(2 + 0.05 * (E2.annee - E1.annee))));
      couleurDuJour((t * nbJours) % 1, lumiere);
      eclairer(lumiere.lerp(BLANC, 1 - force));
      vitesseTemps = 1 + 20 * force;
      const p = Math.min(1, Math.max(0, (t - 0.06) / 0.84));
      const annee = Math.floor(E1.annee + (E2.annee - E1.annee) * p + 1e-6);
      const sousTitre = annee === E2.annee ? E2.sousTitre : E1.sousTitre;
      const texte = annee === E2.annee ? E2.etiquette || annee : annee === E1.annee ? E1.etiquette || annee : annee;
      dessinerAnnee(texte, sousTitre);
      return { annee: texte, sousTitre, note: null };
    },
    animer(dt) {
      horloge += dt * vitesseTemps;
      matMerCote.uniforms.temps.value = horloge;
      matMerAtoll.uniforms.temps.value = horloge;
      textureNuages.offset.x = (textureNuages.offset.x + dt * (0.0015 + 0.05 * (vitesseTemps - 1) / 20)) % 1;
      if (brume.visible) texBrume.offset.x = (texBrume.offset.x + dt * 0.3) % 1;
      animerOiseaux(dt * Math.min(vitesseTemps, 3), horloge);
      // Les phoques qui nagent montent et descendent un peu sur les vagues
      if (cote.visible) {
        for (const q of phoquesEau) {
          if (q.montre > 0) reglerPhoque(q, q.montre, 0.004 * Math.sin(horloge * 1.4 + q.phase));
        }
      }
    },
  };
}
