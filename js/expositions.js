// =====================================================================
//  LES EXPOSITIONS DU MUSÉE
// =====================================================================
// creerVitrineIle(THREE, outils, options) : la première exposition (salle 1960 – 1970 – 1980).
//   Une grande vitre dans le mur, comme l'enclos vitré d'un zoo. Derrière, une petite salle fermée :
//   une île japonaise miniature vue de près, avec la mer tout autour, faite d'après l'image de Didi : une
//   montagne de roche grise à grosses facettes, avec des corniches couvertes de mousse, des buissons et
//   des fleurs, une aiguille de roche et une ravine ; devant, une plage de sable pleine de rochers, et
//   dans l'eau turquoise des rochers, des algues et une arche. Des mouettes tournent au-dessus.
//   Au fond, un ciel peint sur un mur arrondi (on n'en voit pas les coins).
//   L'horizon y est peint à la hauteur des yeux : la mer a l'air de continuer loin.
//   Sur le sable, sur les rochers et dans l'eau : des lions de mer du Japon, des adultes et des bébés
//   (beaucoup au début). Au-dessus de la vitre, une plaque donne l'année. Avec le levier (creerLevier),
//   on fait passer le temps : les jours et les nuits défilent, et les lions de mer disparaissent peu à
//   peu. À la dernière époque, il ne reste que quelques bouteilles et sachets en plastique.
//   Repère : la face du mur côté salle est en x = 0, la salle est du côté des x positifs, la vitre est
//   centrée en z = 0, et y = 0 est le sol du musée.
//   outils  : { mergeGeometries }
//   options : { largeur, hauteur, bas (la vitre), epaisseurMur, profondeur et largeurEnclos (la petite
//               salle derrière la vitre), hauteurYeux, moulure (le matériau du cadre clair),
//               epoques (les années du levier : [{ annee, lions, sousTitre, etiquette, plastique }]) }
//   Renvoie { groupe, animer(dt), pointDeVue, montrerEpoque(i), passerLeTemps(de, a, t) }.
//   pointDeVue : { position, cible } (la caméra de la cinématique du levier).
//
// creerPupitre(THREE, image) : un pied avec une grande pancarte inclinée, en paysage, tournée vers
//   les x positifs. image : l'image de la pancarte (en texte "data:...", voir js/images.js).
//   Renvoie { groupe (posé au sol), panneau (la pancarte elle-même), largeur, hauteur }.
//
// creerLevier(THREE, annees) : un petit meuble bas avec un levier qui glisse de gauche à droite et
//   s'arrête sur chaque année (une année, ou un texte comme « 1976 – aujourd'hui »). Tourné vers les x positifs (le visiteur). Il est posé devant la vitre :
//   il ne monte pas plus haut que 80 cm (la boule du levier, un peu moins d'un mètre). Renvoie { groupe, placer(p) } :
//   placer(0) met le levier sur la première année, placer(1) sur la deuxième, etc. (p peut être entre deux).
//
// creerTableau(THREE, { image, imageCadre, largeur, largeurCadre, reflets }) : la deuxième exposition,
//   un grand tableau : l'image de Didi (ses couleurs gardées telles quelles) dans un cadre doré sculpté,
//   fait d'après la photo du cadre de Didi (images/cadre-dore.jpg) : sa forme en relief suit celle du
//   cadre de la photo, et la photo lui donne ses couleurs et ses feuillages.
//   largeur : la largeur de la peinture seule (sa hauteur suit les proportions de l'image) ;
//   largeurCadre : la largeur du cadre, de chaque côté ; reflets : ce que l'or reflète ;
//   legende (facultatif) : un petit carton accroché sous le cadre, sur une ligne. Ce qui est avant
//   « — » (sur la première ligne) est un nom d'espèce, écrit en italique (par exemple « Oophaga speciosa — Photo : ... »).
//   Elle peut aussi avoir plusieurs lignes (séparées par \n) ; ce qui est entre deux * est en italique
//   (par exemple « Mélomys de Bramble Cay (*Melomys rubicola*) »). tailleLegende (facultatif) : la
//   hauteur d'une ligne de la légende, en mètres (0,11 si on ne dit rien ; plus grand : plus gros).
//   Le dos du cadre est contre le mur, en z = 0, et le tableau est tourné vers les z positifs. Le milieu
//   du bas de la peinture est en (0, 0). Le tableau se construit dès que l'image est lue.
//   Renvoie { groupe, largeur, largeurCadre, hauteur (celle de la peinture, 0 tant que l'image n'est
//   pas lue), pret (une promesse) }.
//
// creerJournalEncadre(THREE, { image, largeur, legende, reflets }) : un article de journal encadré,
//   comme une archive dans un musée : la coupure de journal posée sur un passe-partout crème, sous un
//   verre, dans un fin cadre de bois foncé. largeur : celle de l'article (sa hauteur suit l'image).
//   legende : la référence du journal, par exemple « Le Journal de Genève, p.10, Vendredi 28 Décembre
//   1990 » ; elle est écrite sous le cadre sur deux lignes : le nom du journal en italique, puis la page
//   et la date. Le dos du cadre est contre le mur, en z = 0, tourné vers les z positifs, et le milieu
//   de l'article est en (0, 0). Il se construit dès que l'image est lue.
//   Renvoie { groupe, panneau (l'article : pour le lire avec E), normale et haut (sa direction et son
//   haut, dans le repère du panneau), largeur, largeurTotale (avec le cadre), hauteur, pret (une promesse) }.

function toileExpo(largeur, hauteur) {
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  return [canvas, canvas.getContext('2d')];
}

function textureExpo(THREE, canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Le bois sombre des cadres et du pupitre
function materiauCadreExpo(THREE) {
  return new THREE.MeshStandardMaterial({ color: 0x2e2620, roughness: 0.45, metalness: 0.35, fog: false });
}

// Passe en douceur de 0 (en a) à 1 (en b) ; marche aussi avec a > b
function lisseExpo(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Donne une couleur unie à une forme (pour en assembler plusieurs en un seul objet coloré)
function teindreExpo(THREE, geo, hex) {
  const cc = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

// Colore une forme en dégradé, du bas (couleur "bas") vers le haut (couleur "haut")
function degradeExpo(THREE, geo, bas, haut) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox, p = geo.attributes.position, n = p.count;
  const c1 = new THREE.Color(bas), c2 = new THREE.Color(haut), c = new THREE.Color(), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    c.copy(c1).lerp(c2, (p.getY(i) - min.y) / (max.y - min.y || 1));
    a.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

// Assemble des morceaux en une seule forme (sans "uv" et sans index, pour qu'ils aillent tous ensemble)
function assemblerExpo(mergeGeometries, pieces) {
  return mergeGeometries(pieces.map((g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
}

// =====================================================================
//  DU HASARD "DOUX", POUR LES ROCHERS ET LES PLANTES
// =====================================================================
// hasardExpo(a, b, c) : un nombre entre 0 et 1 pour trois nombres entiers (toujours le même).
// bruitExpo(x, y, z) : un nombre entre 0 et 1 qui change doucement d'un endroit à l'autre (des bosses
//   d'à peu près 1 de large). bruitDetailleExpo additionne plusieurs bruits de plus en plus fins.
function hasardExpo(a, b, c) {
  let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1440670441)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}

function bruitExpo(x, y, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const m = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hasardExpo(xi + i, yi + j, zi + k);
  return m(m(m(h(0, 0, 0), h(1, 0, 0), u), m(h(0, 1, 0), h(1, 1, 0), u), v),
           m(m(h(0, 0, 1), h(1, 0, 1), u), m(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

function bruitDetailleExpo(x, y, z = 0, couches = 4) {
  let somme = 0, poids = 0, a = 1, f = 1;
  for (let k = 0; k < couches; k++) {
    somme += a * bruitExpo(x * f + k * 17.3, y * f + k * 9.1, z * f + k * 5.7);
    poids += a;
    a *= 0.5;
    f *= 2.03;
  }
  return somme / poids;
}

// =====================================================================
//  LES ROCHERS
// =====================================================================
// Un rocher : une boule cabossée à facettes, coupée à plat en haut. plat : la hauteur de la coupe
// (entre -1 et 1) ; plus elle est basse, plus le dessus est large et plat (pour qu'un lion de mer s'y
// couche). De la roche grise, plus foncée et mouillée vers le bas. Il va de -1 environ à "plat".
function geometrieRocherExpo(THREE, graine, { detail = 2, plat = 0.6, bosses = 0.28 } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const p = geo.attributes.position, n = p.count;
  const couleurs = new Float32Array(n * 3);
  const v = new THREE.Vector3(), c = new THREE.Color();
  const sombre = new THREE.Color('#4b4846'), clair = new THREE.Color('#8a8784'), mouille = new THREE.Color('#33302e');
  const o = graine * 31.7;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const r = 1 + bosses * (2 * bruitDetailleExpo(v.x * 1.3 + o, v.y * 1.3, v.z * 1.3, 3) - 1)
                + 0.06 * (2 * bruitExpo(v.x * 5 + o, v.y * 5, v.z * 5) - 1);
    v.multiplyScalar(r);
    if (v.y > plat) v.y = plat + (v.y - plat) * 0.06;
    p.setXYZ(i, v.x, v.y, v.z);
    c.copy(sombre).lerp(clair, lisseExpo(0.3, 0.7, bruitDetailleExpo(v.x * 2.5 + o, v.y * 2.5, v.z * 2.5, 3)));
    c.lerp(mouille, 0.85 * lisseExpo(0, -0.6, v.y));
    couleurs.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
  geo.deleteAttribute('uv');
  geo.computeVertexNormals();
  geo.userData.plat = plat;
  return geo;
}

// Une arche de roche : un demi-anneau épais et cabossé, à grosses facettes, aux pieds plus gros, dans
// le plan (x, y). Elle va de x = -1,5 à 1,5 et monte jusqu'à 1,5 ; le trou fait à peu près 1,1 de large.
function geometrieArcheExpo(THREE, graine) {
  let geo = new THREE.TorusGeometry(1, 0.45, 7, 14, Math.PI);
  const p = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), o = graine * 5.1;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const u = Math.atan2(v.y, v.x);                 // où on est sur l'arche : 0 et PI aux pieds
    c.set(Math.cos(u), Math.sin(u), 0);
    const k = (1 + 0.35 * (2 * bruitDetailleExpo(v.x * 2 + o, v.y * 2, v.z * 2, 3) - 1)) * (1 + 0.35 * (1 - Math.sin(u)));
    v.sub(c).multiplyScalar(k).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.deleteAttribute('uv');
  geo = geo.toNonIndexed();
  // Gris, une nuance par facette, avec de la mousse sur le dessus
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), col = new THREE.Color();
  const gris = ['#7b7772', '#716d69', '#827a71', '#6c6e70'], mousse = ['#86b43e', '#76a535'];
  geo.computeVertexNormals();
  for (let f = 0; f < n; f += 3) {
    const dessus = geo.attributes.normal.getY(f) > 0.75 && geo.attributes.position.getY(f) > 0.9;
    col.set(dessus ? mousse[f % 2] : gris[Math.floor(hasardExpo(f, graine, 3) * gris.length)]).multiplyScalar(0.9 + 0.2 * hasardExpo(f, 1, graine));
    for (let s = 0; s < 3; s++) a.set([col.r, col.g, col.b], (f + s) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

// =====================================================================
//  LES LIONS DE MER DU JAPON
// =====================================================================
// Un lion de mer est un seul "tube" qui suit sa colonne vertébrale, du bout de la queue au bout du nez :
// gros au ventre, fin au cou, avec un museau court. On y ajoute les nageoires, les petites oreilles,
// les yeux et la truffe. Il fait à peu près 1,1 de long : on l'agrandit ou on le rapetisse ensuite.
// Il regarde vers les x positifs et son ventre touche y = 0.
// colonne : [x, y, rayon, largeur, ventre] de la queue au nez (largeur > 1 : plus large que haut ;
//           ventre < 1 : le dessous est aplati). Le point "tete" est l'arrière du crâne (les oreilles),
//           le point "front" est là où sont les yeux.
const POSES_LION = {
  // Couché sur le ventre, la tête levée
  couche: {
    colonne: [
      [-0.56, 0.035, 0.018, 1, 1], [-0.46, 0.055, 0.055, 1.15, 0.8], [-0.3, 0.085, 0.1, 1.2, 0.8],
      [-0.08, 0.11, 0.13, 1.2, 0.8], [0.12, 0.12, 0.125, 1.15, 0.8], [0.27, 0.15, 0.1, 1.05, 0.85],
      [0.37, 0.215, 0.078, 1, 1], [0.43, 0.275, 0.07, 1, 1], [0.49, 0.295, 0.064, 0.95, 1],
      [0.555, 0.285, 0.04, 0.9, 1], [0.605, 0.275, 0.02, 0.9, 1],
    ],
    tete: 7, front: 8,
    avant: { epaule: [0.17, 0.08, 0.1], poignet: [0.22, 0.02, 0.16], bout: [0.07, 0.006, 0.28] },
    arriere: { racine: [-0.47, 0.035, 0.035], bout: [-0.64, 0.008, 0.12] },
  },
  // Assis, bien droit sur ses nageoires de devant (comme sur la photo de Didi)
  assis: {
    colonne: [
      [-0.5, 0.03, 0.018, 1, 1], [-0.4, 0.05, 0.055, 1.15, 0.8], [-0.25, 0.09, 0.105, 1.2, 0.8],
      [-0.06, 0.135, 0.14, 1.18, 0.82], [0.08, 0.22, 0.135, 1.1, 0.9], [0.14, 0.34, 0.11, 1.05, 1],
      [0.165, 0.46, 0.082, 1, 1], [0.19, 0.545, 0.072, 1, 1], [0.25, 0.575, 0.064, 0.95, 1],
      [0.315, 0.565, 0.04, 0.9, 1], [0.365, 0.553, 0.02, 0.9, 1],
    ],
    tete: 7, front: 8,
    avant: { epaule: [0.12, 0.2, 0.09], poignet: [0.16, 0.025, 0.13], bout: [0.31, 0.006, 0.2] },
    arriere: { racine: [-0.42, 0.03, 0.035], bout: [-0.58, 0.008, 0.12] },
  },
  // Endormi, tout plat, la tête posée sur le sable
  dort: {
    colonne: [
      [-0.56, 0.03, 0.018, 1, 1], [-0.46, 0.05, 0.055, 1.15, 0.8], [-0.3, 0.08, 0.1, 1.25, 0.75],
      [-0.08, 0.1, 0.128, 1.25, 0.75], [0.12, 0.1, 0.12, 1.2, 0.75], [0.28, 0.085, 0.092, 1.1, 0.8],
      [0.38, 0.07, 0.074, 1, 0.85], [0.44, 0.065, 0.066, 1, 0.9], [0.5, 0.062, 0.06, 0.95, 0.95],
      [0.56, 0.048, 0.038, 0.9, 1], [0.61, 0.038, 0.018, 0.9, 1],
    ],
    tete: 7, front: 8,
    avant: { epaule: [0.16, 0.06, 0.1], poignet: [0.18, 0.012, 0.15], bout: [0.04, 0.006, 0.23] },
    arriere: { racine: [-0.47, 0.03, 0.035], bout: [-0.64, 0.008, 0.11] },
  },
  // Un bébé : corps court et dodu, grosse tête, petit museau
  bebe: {
    colonne: [
      [-0.42, 0.035, 0.02, 1, 1], [-0.34, 0.06, 0.06, 1.15, 0.8], [-0.21, 0.095, 0.105, 1.2, 0.8],
      [-0.04, 0.115, 0.125, 1.2, 0.8], [0.11, 0.125, 0.118, 1.1, 0.85], [0.22, 0.16, 0.1, 1.05, 0.95],
      [0.29, 0.215, 0.088, 1, 1], [0.34, 0.26, 0.088, 1, 1], [0.4, 0.275, 0.08, 0.97, 1],
      [0.46, 0.262, 0.045, 0.92, 1], [0.5, 0.252, 0.022, 0.9, 1],
    ],
    tete: 7, front: 8,
    avant: { epaule: [0.12, 0.08, 0.1], poignet: [0.16, 0.02, 0.15], bout: [0.04, 0.006, 0.24] },
    arriere: { racine: [-0.34, 0.035, 0.035], bout: [-0.48, 0.008, 0.1] },
  },
};

function geometrieLionDeMer(THREE, mergeGeometries, pose) {
  const { colonne, avant, arriere } = pose;
  const n = colonne.length - 1;
  const courbe = new THREE.CatmullRomCurve3(colonne.map((p) => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal');
  // Une valeur de la colonne (rayon, largeur...) à un endroit t entre 0 (la queue) et 1 (le nez)
  const valeur = (t, k) => {
    const p = t * n, i = Math.min(n - 1, Math.floor(p)), f = p - i, s = f * f * (3 - 2 * f);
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
  const nA = 48, nC = 18;
  const pos = [], cols = [], idx = [];
  const ventre = new THREE.Color('#c29a6e'), corps = new THREE.Color('#8f6744');
  const dos = new THREE.Color('#5e422b'), museau = new THREE.Color('#4f3a2a');
  const c = new THREE.Color();
  const tMuseau = (n - 1.5) / n;
  for (let i = 0; i <= nA; i++) {
    const t = i / nA, a = anneau(t);
    for (let j = 0; j < nC; j++) {
      const angle = (j / nC) * Math.PI * 2;
      const p = peau(a, angle);
      pos.push(p.x, p.y, p.z);
      const haut = a.N.y * Math.sin(angle);              // 1 sur le dos, -1 sous le ventre
      c.copy(ventre).lerp(corps, lisseExpo(-0.6, 0.15, haut)).lerp(dos, 0.85 * lisseExpo(0.3, 0.95, haut));
      c.lerp(museau, 0.8 * lisseExpo(tMuseau - 0.04, tMuseau + 0.04, t));
      // Un pelage un peu taché, comme sur la photo
      c.multiplyScalar(1 + 0.1 * Math.sin(p.x * 47 + p.y * 13 + 1.3) * Math.sin(p.z * 61 - p.x * 23)
                         + 0.05 * Math.sin(p.x * 120 + p.z * 90));
      cols.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < nA; i++) {
    for (let j = 0; j < nC; j++) {
      const a = i * nC + j, b = (i + 1) * nC + j, a2 = i * nC + (j + 1) % nC, b2 = (i + 1) * nC + (j + 1) % nC;
      idx.push(a, b, a2, b, b2, a2);
    }
  }
  // On ferme les deux bouts (la queue et le nez)
  const debut = anneau(0), fin = anneau(1);
  const iQueue = pos.length / 3;
  const pq = debut.C.clone().addScaledVector(debut.T, -debut.r * 0.8);
  pos.push(pq.x, pq.y, pq.z);
  cols.push(dos.r, dos.g, dos.b);
  for (let j = 0; j < nC; j++) idx.push(iQueue, j, (j + 1) % nC);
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
  const v3 = (p, sens = 1) => new THREE.Vector3(p[0], p[1], p[2] * sens);
  // Une forme allongée (le long de x, de 0 à 1) qu'on étire d'un point à un autre
  function etirer(geo, de, vers, couleur) {
    const d = new THREE.Vector3().subVectors(vers, de);
    geo.scale(d.length(), 1, 1);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()));
    geo.translate(de.x, de.y, de.z);
    geo.deleteAttribute('uv');
    pieces.push(teindreExpo(THREE, geo, couleur));
  }
  const ovale = (epaisseur, largeur) => new THREE.SphereGeometry(0.5, 12, 7).translate(0.5, 0, 0).scale(1, epaisseur, largeur);
  const couleurNageoire = '#3e2f25';
  for (const sens of [-1, 1]) {
    // Le bras, puis la grande nageoire de devant posée à plat
    const epaule = v3(avant.epaule, sens), poignet = v3(avant.poignet, sens), bout = v3(avant.bout, sens);
    etirer(ovale(0.075, 0.075), epaule.clone().lerp(poignet, -0.25), poignet, '#7d5c3f');
    etirer(ovale(0.018, 0.085), poignet, bout, couleurNageoire);
    // Les nageoires de derrière, écartées
    etirer(ovale(0.016, 0.07), v3(arriere.racine, sens), v3(arriere.bout, sens), couleurNageoire);

    // L'oreille : un tout petit cône vers l'arrière
    const aTete = anneau(pose.tete / n);
    const oreille = new THREE.ConeGeometry(0.5, 1, 6).translate(0, 0.5, 0).scale(0.022, 0.04, 0.022);
    const direction = aTete.T.clone().multiplyScalar(-0.8).addScaledVector(aTete.N, 0.35).addScaledVector(cote, 0.35 * sens).normalize();
    oreille.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction));
    const pOreille = peau(aTete, 1.0, sens, 0.9);
    oreille.translate(pOreille.x, pOreille.y, pOreille.z);
    oreille.deleteAttribute('uv');
    pieces.push(teindreExpo(THREE, oreille, '#5a4231'));

    // L'œil, noir et brillant
    const aFront = anneau((pose.front + 0.2) / n);
    const pOeil = peau(aFront, 0.55, sens, 0.93);
    const oeil = new THREE.SphereGeometry(aFront.r * 0.2, 8, 6).translate(pOeil.x, pOeil.y, pOeil.z);
    oeil.deleteAttribute('uv');
    pieces.push(teindreExpo(THREE, oeil, '#0d0a08'));
  }
  // La truffe
  const pTruffe = fin.C.clone().addScaledVector(fin.T, fin.r * 0.35).addScaledVector(fin.N, fin.r * 0.25);
  const truffe = new THREE.SphereGeometry(fin.r * 0.95, 8, 6).scale(1, 0.8, 1.3).translate(pTruffe.x, pTruffe.y, pTruffe.z);
  truffe.deleteAttribute('uv');
  pieces.push(teindreExpo(THREE, truffe, '#1a1411'));

  return mergeGeometries(pieces);
}

// =====================================================================
//  CE QUI EST PAREIL DANS TOUTES LES VITRINES
// =====================================================================
// creerFondVitrine(THREE, options, alea, reglages) : la vitre dans le mur et son cadre, la plaque de
//   l'année au-dessus, la petite salle derrière (le ciel peint sur un mur arrondi, ses nuages, son
//   plafond, son soleil), la mer (ajouterMer) et le jour et la nuit (eclairer, couleurDuJour).
//   Chaque vitrine (les lions de mer, les albatros) y pose ensuite son île.
//   options : comme creerVitrineIle ; alea : ses nombres au hasard ;
//   reglages : { iles (les îles lointaines peintes sur l'horizon : [x, largeur, hauteur]), couleurIles }
function creerFondVitrine(THREE, options, alea, reglages = {}) {
  const { largeur: L, hauteur: HV, bas, epaisseurMur: e, profondeur: P, largeurEnclos: W, hauteurYeux, moulure } = options;
  const groupe = new THREE.Group();
  const entre = (a, b) => a + alea() * (b - a);
  const lisse = lisseExpo;

  const haut = bas + HV;
  const yMer = bas - 0.05;                // la surface de la mer, juste sous le bas de la vitre
  const hautEnclos = haut + 1.1;          // le plafond de la petite salle
  const xMer = -e - P / 2;                // le milieu de la petite salle

  // Les matériaux qui suivent le jour et la nuit quand le temps passe (on garde leur couleur de jour)
  const materiauxJour = [];
  function suivreJour(m) {
    m.userData.couleurJour = m.color.clone();
    materiauxJour.push(m);
    return m;
  }

  const matCadre = materiauCadreExpo(THREE);
  function boite(x1, x2, y1, y2, z1, z2, materiau) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1)), materiau);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    groupe.add(m);
  }

  // =====================================================================
  //  LA VITRE ET SON CADRE
  // =====================================================================
  const l2 = L / 2, ep = 0.04, fc = 0.1, fm = 0.18;
  // L'embrasure (l'épaisseur du mur autour de la vitre), habillée de bois sombre
  boite(-e - 0.01, 0.01, bas, bas + ep, -l2, l2, matCadre);
  boite(-e - 0.01, 0.01, haut - ep, haut, -l2, l2, matCadre);
  for (const s of [-1, 1]) boite(-e - 0.01, 0.01, bas, haut, s * l2, s * (l2 - ep), matCadre);
  // Le cadre sombre, puis la moulure claire tout autour (comme sur le dessin de Didi)
  boite(0, 0.035, bas - fc, bas, -l2 - fc, l2 + fc, matCadre);
  boite(0, 0.035, haut, haut + fc, -l2 - fc, l2 + fc, matCadre);
  for (const s of [-1, 1]) boite(0, 0.035, bas - fc, haut + fc, s * l2, s * (l2 + fc), matCadre);
  const bordM = l2 + fc + fm;
  boite(0, 0.06, bas - fc - fm, bas - fc, -bordM, bordM, moulure);
  boite(0, 0.06, haut + fc, haut + fc + fm, -bordM, bordM, moulure);
  for (const s of [-1, 1]) boite(0, 0.06, bas - fc, haut + fc, s * (l2 + fc), s * bordM, moulure);
  boite(0, 0.14, bas - fc - 0.07, bas - fc, -bordM - 0.04, bordM + 0.04, moulure);   // petit rebord

  // La vitre : presque invisible, avec quelques reflets en biais pour qu'on sente le verre
  const [cv, cx] = toileExpo(512, 512);
  cx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  cx.fillRect(0, 0, 512, 512);
  cx.translate(256, 256);
  cx.rotate(-0.55);
  cx.translate(-256, -256);
  for (const [x0, w, a] of [[60, 90, 0.09], [190, 28, 0.07], [300, 140, 0.04]]) {
    const g = cx.createLinearGradient(x0, 0, x0 + w, 0);
    g.addColorStop(0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.5, `rgba(255, 255, 255, ${a})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cx.fillStyle = g;
    cx.fillRect(x0, -300, w, 1100);
  }
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(L - 2 * ep, HV - 2 * ep),
    new THREE.MeshBasicMaterial({ map: textureExpo(THREE, cv), transparent: true, depthWrite: false, fog: false }));
  vitre.rotation.y = Math.PI / 2;
  vitre.position.set(-0.14, bas + HV / 2, 0);
  groupe.add(vitre);

  // =====================================================================
  //  L'ANNÉE, SUR UNE PLAQUE AU-DESSUS DE LA VITRE
  // =====================================================================
  const largeurPlaque = 1.6, hauteurPlaque = 0.55;
  const [toileAnnee, cA] = toileExpo(1024, 352);
  const textureAnnee = textureExpo(THREE, toileAnnee);
  let anneeDessinee = null;
  function dessinerAnnee(annee, sousTitre) {
    const cle = annee + '|' + (sousTitre || '');
    if (cle === anneeDessinee) return;
    anneeDessinee = cle;
    cA.fillStyle = '#e4dac4';
    cA.fillRect(0, 0, 1024, 352);
    cA.strokeStyle = '#b9ab8c';
    cA.lineWidth = 10;
    cA.strokeRect(20, 20, 984, 312);
    cA.textAlign = 'center';
    cA.textBaseline = 'middle';
    const yAnnee = sousTitre ? 128 : 180;
    // Les lettres rapetissent si le texte est trop long pour la plaque
    const ajuster = (texte, taille, style) => {
      do { cA.font = `${style}${taille}px Georgia, "Times New Roman", serif`; taille -= 4; }
      while (cA.measureText(texte).width > 930 && taille > 20);
    };
    annee = String(annee);
    ajuster(annee, sousTitre ? 150 : 170, '');
    cA.fillStyle = 'rgba(70, 50, 20, 0.6)';     // ombre de la gravure
    cA.fillText(annee, 515, yAnnee + 6);
    cA.fillStyle = '#b08a3e';                   // dorure
    cA.fillText(annee, 512, yAnnee + 3);
    if (sousTitre) {
      const lignes = sousTitre.split('\n');
      cA.fillStyle = '#33240f';
      lignes.forEach((ligne, k) => {
        ajuster(ligne, lignes.length > 1 ? 40 : 54, 'italic ');
        cA.fillText(ligne, 512, lignes.length > 1 ? 238 + 50 * k : 262, 940);
      });
    }
    textureAnnee.needsUpdate = true;
  }
  const yPlaque = haut + fc + fm + 0.16 + hauteurPlaque / 2;
  boite(0, 0.05, yPlaque - hauteurPlaque / 2 - 0.04, yPlaque + hauteurPlaque / 2 + 0.04,
        -largeurPlaque / 2 - 0.04, largeurPlaque / 2 + 0.04, moulure);
  const faceAnnee = new THREE.Mesh(new THREE.PlaneGeometry(largeurPlaque, hauteurPlaque),
    new THREE.MeshStandardMaterial({ map: textureAnnee, roughness: 0.6, fog: false }));
  faceAnnee.rotation.y = Math.PI / 2;
  faceAnnee.position.set(0.051, yPlaque, 0);
  groupe.add(faceAnnee);

  // =====================================================================
  //  LE CIEL PEINT, SUR UN MUR ARRONDI AU FOND DE LA PETITE SALLE
  // =====================================================================
  // Le fond (ciel, îles lointaines, mer) est peint une fois pour toutes. Les grands nuages sont peints
  // sur une deuxième toile, juste devant, qui glisse doucement (et très vite quand le temps passe).
  const yBasCiel = yMer - 0.03;
  const vHorizon = (hauteurYeux - yBasCiel) / (hautEnclos - yBasCiel);   // de 0 (en bas) à 1 (en haut)
  const couleurHautCiel = '#4079bd';
  const couleurMerProfonde = '#1d568f';

  const [ciel, c] = toileExpo(2048, 1024);
  const lc = ciel.width, hc = ciel.height, yH = Math.round(hc * (1 - vHorizon));
  let g = c.createLinearGradient(0, 0, 0, yH);
  g.addColorStop(0, couleurHautCiel);
  g.addColorStop(0.5, '#7eaedd');
  g.addColorStop(0.85, '#b5d1e7');
  g.addColorStop(1, '#d8e5ea');
  c.fillStyle = g;
  c.fillRect(0, 0, lc, yH);

  const [toileNuages, cN] = toileExpo(lc, yH);

  // Un nuage : beaucoup de boules floues, plus hautes au milieu, avec le dessous un peu gris.
  // Chaque boule est aussi dessinée une largeur plus à gauche et plus à droite : la toile des nuages
  // peut ainsi glisser sans fin sans qu'on voie de raccord.
  function nuage(ctx, cxN, cyN, larg, hautN, flou = 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, lc, cyN + hautN * 0.06);
    ctx.clip();
    for (const [couleur, decalage] of [['185, 198, 216', 0.3], ['255, 255, 255', 0]]) {
      const nb = Math.round(16 + larg / 12);
      for (let k = 0; k < nb; k++) {
        const px = cxN + (alea() - 0.5) * larg;
        const bosse = Math.sqrt(Math.max(0, 1 - ((px - cxN) / (larg / 2)) ** 2));
        const r = (0.22 + 0.4 * alea()) * hautN * (0.45 + 0.55 * bosse);
        const py = cyN - alea() * hautN * bosse * 0.75 + r * decalage;
        for (const dx of [-lc, 0, lc]) {
          const d = ctx.createRadialGradient(px + dx, py, 0, px + dx, py, r);
          d.addColorStop(0, `rgba(${couleur}, ${0.85 * flou})`);
          d.addColorStop(0.55, `rgba(${couleur}, ${0.5 * flou})`);
          d.addColorStop(1, `rgba(${couleur}, 0)`);
          ctx.fillStyle = d;
          ctx.beginPath();
          ctx.arc(px + dx, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  for (let k = 0; k < 7; k++) {                       // de longs nuages fins, très haut
    const x = entre(0, lc), y = entre(60, yH * 0.45), sx = entre(160, 320), sy = entre(10, 22);
    for (const dx of [-lc, 0, lc]) {
      const d = cN.createRadialGradient(x + dx, y, 0, x + dx, y, 1);
      d.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
      d.addColorStop(1, 'rgba(255, 255, 255, 0)');
      cN.save();
      cN.translate(x + dx, y);
      cN.scale(sx, sy);
      cN.translate(-x - dx, -y);
      cN.fillStyle = d;
      cN.beginPath();
      cN.arc(x + dx, y, 1, 0, Math.PI * 2);
      cN.fill();
      cN.restore();
    }
  }
  for (let k = 0; k < 6; k++) nuage(cN, entre(0, lc), entre(yH * 0.35, yH * 0.7), entre(220, 380), entre(70, 120));
  for (let k = 0; k < 9; k++) nuage(c, entre(0, lc), yH - entre(8, 40), entre(120, 260), entre(35, 70), 0.85);

  // Au loin, sur l'horizon, d'autres îles dans la brume
  for (const [x0, larg, hautI] of reglages.iles || [[230, 300, 24], [520, 140, 11], [1480, 260, 16]]) {
    c.fillStyle = reglages.couleurIles || 'rgba(122, 150, 176, 0.75)';
    c.beginPath();
    c.moveTo(x0, yH + 1);
    for (let x = 0; x <= larg; x += 6) {
      const t = x / larg;
      const y = hautI * Math.sin(Math.PI * t) ** 0.7 * (0.8 + 0.2 * Math.sin(t * 17 + x0));
      c.lineTo(x0 + x, yH - y);
    }
    c.lineTo(x0 + larg, yH + 1);
    c.fill();
  }

  // La mer, jusqu'à l'horizon, avec des rides plus serrées au loin
  g = c.createLinearGradient(0, yH, 0, hc);
  g.addColorStop(0, '#7f9fb9');
  g.addColorStop(0.07, '#4c7ba6');
  g.addColorStop(1, couleurMerProfonde);
  c.fillStyle = g;
  c.fillRect(0, yH, lc, hc - yH);
  for (let k = 0; k < 900; k++) {
    const t = alea() ** 1.6;                             // plus de rides près de l'horizon
    const y = yH + 2 + t * (hc - yH);
    c.fillStyle = `rgba(215, 232, 245, ${0.06 + 0.12 * alea()})`;
    c.fillRect(entre(0, lc), y, 4 + t * 40 * alea(), 1 + t * 2);
  }

  // Le mur arrondi : une demi-ellipse qui part d'un côté du mur et revient de l'autre
  function demiEllipse(y1, y2, retrait) {
    const nSeg = 64, positions = [], uvs = [], indices = [];
    for (let i = 0; i <= nSeg; i++) {
      const t = i / nSeg, th = t * Math.PI;
      const z = (W / 2 - retrait) * Math.cos(th), x = -e - (P - retrait) * Math.sin(th);
      positions.push(x, y1, z, x, y2, z);
      uvs.push(t, 0, t, 1);
    }
    for (let i = 0; i < nSeg; i++) {
      const a = 2 * i;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }
  groupe.add(new THREE.Mesh(demiEllipse(yBasCiel, hautEnclos, 0),
    suivreJour(new THREE.MeshBasicMaterial({ map: textureExpo(THREE, ciel), side: THREE.DoubleSide, fog: false }))));
  const textureNuages = textureExpo(THREE, toileNuages);
  textureNuages.wrapS = THREE.RepeatWrapping;
  groupe.add(new THREE.Mesh(demiEllipse(hauteurYeux, hautEnclos, 0.01),
    suivreJour(new THREE.MeshBasicMaterial({ map: textureNuages, transparent: true, depthWrite: false,
                                             side: THREE.DoubleSide, fog: false }))));
  // Le plafond de la petite salle, de la couleur du haut du ciel
  const plafond = new THREE.Mesh(new THREE.PlaneGeometry(P + 0.1, W).rotateX(Math.PI / 2),
    suivreJour(new THREE.MeshBasicMaterial({ color: couleurHautCiel, fog: false })));
  plafond.position.set(xMer, hautEnclos - 0.001, 0);
  groupe.add(plafond);

  // Une lumière de soleil dans la petite salle, en haut à gauche
  const soleil = new THREE.PointLight(0xfff1dc, 6, 9, 1.2);
  soleil.position.set(-e - 0.5, hautEnclos - 0.3, W * 0.25);
  groupe.add(soleil);

  const matsMer = [];                    // les mers (voir ajouterMer : une vitrine peut en avoir plusieurs)
  // Les couleurs d'une journée (de 0 à 1) : jour, coucher de soleil, nuit, lever de soleil, jour
  const JOURNEE = [[0, [1, 1, 1]], [0.36, [1, 1, 1]], [0.46, [1, 0.55, 0.32]], [0.56, [0.1, 0.13, 0.3]],
                   [0.8, [0.1, 0.13, 0.3]], [0.9, [0.85, 0.6, 0.55]], [1, [1, 1, 1]]];
  const BLANC = new THREE.Color(1, 1, 1), lumiere = new THREE.Color(), cA1 = new THREE.Color(), cA2 = new THREE.Color();
  function couleurDuJour(f, cible) {
    for (let k = 1; k < JOURNEE.length; k++) {
      if (f <= JOURNEE[k][0]) {
        const [f1, a] = JOURNEE[k - 1], [f2, b] = JOURNEE[k];
        cA1.setRGB(...a);
        cA2.setRGB(...b);
        return cible.copy(cA1).lerp(cA2, (f - f1) / (f2 - f1));
      }
    }
    return cible.copy(BLANC);
  }
  function eclairer(couleur) {
    for (const m of materiauxJour) m.color.copy(m.userData.couleurJour).multiply(couleur);
    for (const m of matsMer) m.uniforms.teinte.value.copy(couleur);
    soleil.intensity = 6 * (0.15 + 0.85 * (couleur.r + couleur.g + couleur.b) / 3);
  }

  // La mer, jusqu'au ciel peint : sa couleur dépend de la profondeur de l'eau, et elle a de l'écume
  // blanche là où on le demande. lieu(x, z) -> { profondeur (en "mètres de l'île de départ"), ecume (0 à 1),
  // et si on veut, une autre couleur mêlée à l'eau à cet endroit : teinte (une THREE.Color) et part (0 à 1) }
  // couleurs : { clair (peu profond), moyen, eclat (la force des reflets clairs sur les rides : 1 par défaut) }
  // Renvoie le matériau de la mer ; son maillage est dans matMer.userData.maillage.
  function ajouterMer(lieu, couleurs = {}) {
  // peint), de l'écume blanche le long du rivage et autour des rochers, et des rides qui bougent.
  const geoMer = new THREE.PlaneGeometry(P + 0.1, W, 130, 280).rotateX(-Math.PI / 2);
  const posMer = geoMer.attributes.position;
  const couleursMer = new Float32Array(posMer.count * 3), ecume = new Float32Array(posMer.count);
  const profond = new THREE.Color(couleurMerProfonde), moyen = new THREE.Color(couleurs.moyen || '#1f8fb4');
  const clair = new THREE.Color(couleurs.clair || '#2fc1bb'), col = new THREE.Color();
  for (let i = 0; i < posMer.count; i++) {
    const { profondeur: d, ecume: e2, teinte, part } = lieu(posMer.getX(i) + xMer, posMer.getZ(i));
    col.copy(clair).lerp(moyen, lisse(0.0, 0.05, d)).lerp(profond, lisse(0.05, 0.2, d));
    if (teinte && part) col.lerp(teinte, part);
    couleursMer.set([col.r, col.g, col.b], i * 3);
    ecume[i] = e2;
  }
  geoMer.setAttribute('color', new THREE.BufferAttribute(couleursMer, 3));
  geoMer.setAttribute('ecume', new THREE.BufferAttribute(ecume, 1));
  const matMer = new THREE.ShaderMaterial({
    uniforms: { temps: { value: 0 }, teinte: { value: new THREE.Color(1, 1, 1) }, eclat: { value: couleurs.eclat ?? 1 } },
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
      uniform float temps, eclat;
      uniform vec3 teinte;
      varying vec3 vCouleur;
      varying vec2 vXZ;
      varying float vEcume;
      void main() {
        vec2 p = vXZ;
        float a = sin(p.x * 31.0 + temps * 1.6 + sin(p.y * 13.0 + temps * 0.7) * 1.8);
        float b = sin(p.y * 27.0 - temps * 1.2 + sin(p.x * 17.0 - temps * 0.5) * 1.6);
        float vague = a * b;
        vec3 c = vCouleur * (0.93 + 0.1 * vague);
        c += vec3(0.45, 0.55, 0.6) * smoothstep(0.72, 0.98, vague) * 0.3 * eclat;
        float e = vEcume * (0.7 + 0.3 * sin(temps * 2.0 + p.x * 40.0 + p.y * 33.0));
        c = mix(c, vec3(0.9, 0.94, 0.95), clamp(e, 0.0, 1.0));
        gl_FragColor = vec4(c * teinte, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mer = new THREE.Mesh(geoMer, matMer);
  mer.position.set(xMer, yMer, 0);
  groupe.add(mer);
  matMer.userData.maillage = mer;
  matsMer.push(matMer);
    return matMer;
  }

  return {
    groupe, suivreJour, boite, matCadre, dessinerAnnee, textureNuages, soleil, couleurMerProfonde,
    haut, yMer, hautEnclos, xMer, ajouterMer, eclairer, couleurDuJour, BLANC, demiEllipse, yBasCiel,
  };
}

function creerVitrineIle(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const { largeur: L, hauteur: HV, bas, epaisseurMur: e, profondeur: P, largeurEnclos: W, hauteurYeux, moulure } = options;
  const epoques = options.epoques;

  // Nombres "au hasard" mais toujours les mêmes : l'île ne change pas d'une partie à l'autre
  let graine = 1960;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);
  const auHasard = (liste) => liste[Math.floor(alea() * liste.length)];
  const lisse = lisseExpo;

  // La vitre, la plaque de l'année, la petite salle (ciel peint, plafond, soleil), la mer, le jour et
  // la nuit : c'est pareil dans toutes les vitrines (voir creerFondVitrine)
  const fond = creerFondVitrine(THREE, options, alea);
  const { groupe, suivreJour, dessinerAnnee, textureNuages, haut, yMer, hautEnclos, xMer } = fond;

  // =====================================================================
  //  L'ÎLE
  // =====================================================================
  // D'après l'image de Didi : une grande montagne de roche grise taillée en grosses facettes, avec des
  // corniches couvertes de mousse verte, des buissons et de petites fleurs blanches, roses et mauves,
  // plusieurs sommets, une aiguille de roche sur l'épaule droite et une ravine de cailloux qui descend
  // jusqu'à la plage. Devant, une plage de sable en croissant avec plein de rochers ; dans l'eau
  // turquoise, des rochers, des algues et une arche. Des mouettes tournent au-dessus.
  // On la voit "de près" : elle est ZOOM fois plus grande que dans la première version, et sa plage est
  // tournée vers la vitre. Les formules sont écrites pour l'île de départ, puis agrandies.
  const ZOOM = 1.7;
  const RX = 0.55, RZ = 1.0;              // la taille de l'île de départ (demi-largeurs)
  const anglePlage = 0.15;                // la plage regarde la vitre, un peu à gauche
  const xIle = -0.8 - RX * ZOOM * 1.19;   // le centre de l'île : le bord de la plage est à 80 cm du mur

  // Le bord de l'île, irrégulier : 1 en moyenne, plus ou moins selon la direction.
  // L'arrière est rentré, pour que l'île ne touche pas le ciel peint au fond.
  const bordIle = (ang) => (1 + 0.15 * Math.sin(3 * ang + 0.8) + 0.08 * Math.sin(5 * ang + 2.2) + 0.05 * Math.sin(9 * ang + 0.4))
    * (1 - 0.4 * lisse(-0.2, 0.8, -Math.cos(ang)));
  // La forme vue de dessus. s = 0 au centre, 1 sur le rivage ; plage = 1 du côté de la plage.
  function formeIle(x, z) {
    x /= ZOOM; z /= ZOOM;
    const ang = Math.atan2(z / RZ, x / RX);
    return { s: Math.hypot(x / RX, z / RZ) / bordIle(ang), plage: lisse(0.15, 0.65, Math.cos(ang - anglePlage)), ang };
  }
  // Les sommets de la montagne : [x, z, hauteur, largeur en x, largeur en z] (avant le zoom)
  const SOMMETS = [
    [-0.17, -0.04, 0.5, 0.3, 0.34],      // le grand sommet, au milieu
    [-0.1, 0.42, 0.4, 0.24, 0.26],       // le sommet de gauche
    [-0.3, 0.18, 0.35, 0.3, 0.35],       // derrière, entre les deux
    [-0.14, -0.48, 0.36, 0.22, 0.22],    // l'épaule de droite
    [0.05, 0.2, 0.16, 0.16, 0.2],        // une avancée de roche au-dessus de la plage, à gauche
  ];
  const AIGUILLE = { x: -0.02, z: -0.72, h: 0.38, r: 0.085 };              // la pointe de roche, à droite
  const RAVINE = { ax: -0.15, az: 0.05, bx: 0.32, bz: 0.2, largeur: 0.06 };   // de la montagne à la plage
  // Où on est par rapport à la ravine : d (la distance à sa ligne) et t (0 en haut, 1 en bas)
  function dansLaRavine(x, z) {
    const vx = RAVINE.bx - RAVINE.ax, vz = RAVINE.bz - RAVINE.az;
    const t = Math.min(1, Math.max(0, ((x - RAVINE.ax) * vx + (z - RAVINE.az) * vz) / (vx * vx + vz * vz)));
    return { d: Math.hypot(x - RAVINE.ax - t * vx, z - RAVINE.az - t * vz), t };
  }
  // La hauteur "idéale" du sol (au-dessus de la mer) à un endroit, depuis le centre de l'île
  function hauteurBrute(x, z) {
    const { s, plage } = formeIle(x, z);
    x /= ZOOM; z /= ZOOM;
    if (s >= 1) return ZOOM * Math.max(-0.16, -0.3 * (s - 1));    // sous l'eau, le fond descend
    let relief = 0.12 + 0.2 * (1 - s);
    for (const [bx, bz, h, rx, rz] of SOMMETS) relief += h * Math.exp(-(((x - bx) / rx) ** 2 + ((z - bz) / rz) ** 2));
    relief += 0.1 * Math.max(0, 1 - Math.hypot((x + 0.17) / 0.2, (z + 0.04) / 0.24)) ** 1.4;    // la pointe du grand sommet
    // Des crêtes et des blocs de roche
    const crete = 1 - Math.abs(2 * bruitDetailleExpo(x * 5 + 3.1, z * 5 + 7.7, 0, 3) - 1);
    relief += 0.16 * crete * crete + 0.08 * (bruitDetailleExpo(x * 11 + 2, z * 11, 1, 2) - 0.5);
    // L'aiguille, aux bords presque droits et cabossés
    const dAig = Math.hypot(x - AIGUILLE.x, z - AIGUILLE.z) / (AIGUILLE.r * (0.8 + 0.4 * bruitExpo(x * 40, z * 40, 5)));
    relief += AIGUILLE.h * Math.max(0, 1 - dAig ** 3) ** 0.5;
    // La ravine : un creux de la montagne jusqu'à la plage
    const r = dansLaRavine(x, z);
    relief -= 0.12 * Math.exp(-((r.d / RAVINE.largeur) ** 2)) * (1 - 0.5 * r.t);
    // Des corniches : la roche monte par grosses marches, plates dessus (c'est là que pousse la mousse)
    const marche = (relief + 0.04 * (bruitExpo(x * 6, z * 6, 3) - 0.5)) / 0.11;
    const m0 = Math.floor(marche);
    relief = 0.25 * relief + 0.75 * 0.11 * (m0 + lisse(0.5, 0.88, marche - m0));
    const falaise = lisse(1.0, 0.86, s);                            // tout autour, des falaises au bord de l'eau
    const douce = lisse(0.6, 0.0, s);                               // côté plage : plat assez loin, puis ça monte
    return ZOOM * 0.75 * ((falaise + (douce - falaise) * plage) * relief + plage * 0.045 * lisse(1.0, 0.55, s));
  }

  const ile = new THREE.Group();
  ile.position.set(xIle, yMer, 0);
  groupe.add(ile);

  // Le sol de l'île : une grille assez grosse dont on soulève chaque point. Elle est dessinée en
  // facettes plates, chacune de sa couleur (roche, mousse, sable...), comme sur l'image.
  const largeurGrille = 1.7 * ZOOM, profondeurGrille = 2.9 * ZOOM, COLS = 112, LIGNES = 190;
  const dxGrille = largeurGrille / COLS, dzGrille = profondeurGrille / LIGNES;
  const geoGrille = new THREE.PlaneGeometry(largeurGrille, profondeurGrille, COLS, LIGNES).rotateX(-Math.PI / 2);
  const posIle = geoGrille.attributes.position;
  for (let i = 0; i < posIle.count; i++) posIle.setY(i, hauteurBrute(posIle.getX(i), posIle.getZ(i)));
  // La hauteur exacte du sol dessiné (sur ses facettes), pour y poser les lions de mer, les rochers...
  function hauteurIle(x, z) {
    const fx = (x + largeurGrille / 2) / dxGrille, fz = (z + profondeurGrille / 2) / dzGrille;
    const i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= COLS || j >= LIGNES) return hauteurBrute(x, z);
    const u = fx - i, v = fz - j, h = (a, b) => posIle.getY((j + b) * (COLS + 1) + i + a);
    return u + v <= 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * u + (h(0, 1) - h(0, 0)) * v
                      : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - u) + (h(1, 0) - h(1, 1)) * (1 - v);
  }

  const geoIle = geoGrille.toNonIndexed();
  geoIle.computeVertexNormals();
  const pf = geoIle.attributes.position, nf = geoIle.attributes.normal, nFacettes = pf.count / 3;
  const palette = (liste) => liste.map((hex) => new THREE.Color(hex));
  const ROCHE = palette(['#7b7772', '#716d69', '#827a71', '#6c6e70', '#8a8580']);
  const MOUSSE = palette(['#86b43e', '#97c24b', '#76a535', '#a3c858', '#6e9b33']);
  const coul = {};
  for (const [nom, hex] of Object.entries({
    sable: '#e2c993', sableMouille: '#b9a172', fond: '#7d7058', cailloux: '#a59c8b', rocheMouillee: '#4a4744',
  })) coul[nom] = new THREE.Color(hex);
  // Ce qu'on garde de chaque facette, pour y poser ensuite les plantes et les lions de mer
  const facNy = new Float32Array(nFacettes), facHb = new Float32Array(nFacettes);
  const facPlage = new Float32Array(nFacettes), facMousse = new Uint8Array(nFacettes);
  const couleursIle = new Float32Array(pf.count * 3);
  const col = new THREE.Color(), tmp = new THREE.Color();
  for (let f = 0; f < nFacettes; f++) {
    const k = f * 3;
    const x = (pf.getX(k) + pf.getX(k + 1) + pf.getX(k + 2)) / 3, z = (pf.getZ(k) + pf.getZ(k + 1) + pf.getZ(k + 2)) / 3;
    const hb = (pf.getY(k) + pf.getY(k + 1) + pf.getY(k + 2)) / 3 / ZOOM, ny = nf.getY(k);
    const { plage } = formeIle(x, z);
    const n1 = hasardExpo(f, 3, 7), n2 = hasardExpo(f, 5, 11);         // une nuance pour chaque facette
    // La roche grise, un peu différente sur chaque facette, plus sombre là où c'est très raide
    col.copy(ROCHE[Math.floor(n1 * ROCHE.length)]).multiplyScalar((0.88 + 0.24 * n2) * (0.72 + 0.28 * Math.min(1, ny + 0.35)));
    col.lerp(coul.rocheMouillee, lisse(0.035, 0.0, hb) * (1 - plage));
    // Les cailloux clairs au fond de la ravine
    const r = dansLaRavine(x / ZOOM, z / ZOOM);
    if (r.d < RAVINE.largeur * 0.9 && hb > 0.04 && ny > 0.5) col.copy(coul.cailloux).multiplyScalar(0.9 + 0.2 * n2);
    // La mousse : sur presque toutes les corniches plates, et par endroits sur les pentes moins raides
    const tache = bruitDetailleExpo(x * 2.2 + 40, z * 2.2 - 13, 0, 3);
    const mousse = hb > 0.055 && r.d > RAVINE.largeur * 0.7 && plage * lisse(0.12, 0.07, hb) < 0.5
      && ((ny > 0.65 && tache > 0.28) || (ny > 0.45 && tache > 0.45 && n1 > 0.3) || (ny > 0.3 && tache > 0.58 && n1 > 0.55));
    if (mousse) col.copy(MOUSSE[Math.floor(n2 * MOUSSE.length)]).multiplyScalar(0.9 + 0.15 * n1);
    // Le sable de la plage, puis mouillé au bord de l'eau, puis le fond de la mer
    const sable = plage * lisse(0.09, 0.04, hb);
    if (sable > 0.5) col.copy(coul.sable).multiplyScalar(0.94 + 0.1 * n1);
    col.lerp(coul.sableMouille, lisse(0.012, 0.0, hb) * plage);
    col.lerp(coul.fond, lisse(-0.004, -0.025, hb));
    for (let s = 0; s < 3; s++) couleursIle.set([col.r, col.g, col.b], (k + s) * 3);
    facNy[f] = ny; facHb[f] = hb; facPlage[f] = plage; facMousse[f] = mousse ? 1 : 0;
  }
  geoIle.setAttribute('color', new THREE.BufferAttribute(couleursIle, 3));
  ile.add(new THREE.Mesh(geoIle, suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true, fog: false }))));

  // Cherche des endroits au hasard sur les facettes qui respectent une condition
  // (ny : 1 = plat, 0 = vertical ; hb : la hauteur avant le zoom ; plage ; mousse)
  function endroits(nombre, condition) {
    const liste = [];
    for (let essai = 0; essai < nombre * 60 && liste.length < nombre; essai++) {
      const f = Math.floor(alea() * nFacettes);
      if (!condition({ ny: facNy[f], hb: facHb[f], plage: facPlage[f], mousse: facMousse[f] === 1 })) continue;
      let a = alea(), b = alea();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }                     // un point au hasard dans le triangle
      const k = f * 3;
      const x = pf.getX(k) + (pf.getX(k + 1) - pf.getX(k)) * a + (pf.getX(k + 2) - pf.getX(k)) * b;
      const z = pf.getZ(k) + (pf.getZ(k + 1) - pf.getZ(k)) * a + (pf.getZ(k + 2) - pf.getZ(k)) * b;
      liste.push({ x, z, h: hauteurIle(x, z), ny: facNy[f] });
    }
    return liste;
  }
  const objet = new THREE.Object3D();
  function poser(maillage, i, x, y, z, ex, ey, ez, ry = alea() * Math.PI * 2, rx = 0, rz = 0) {
    objet.position.set(x, y, z);
    objet.rotation.set(rx, ry, rz);
    objet.scale.set(ex, ey, ez);
    objet.updateMatrix();
    maillage.setMatrixAt(i, objet.matrix);
  }
  const matVegetal = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, fog: false }));

  // Des buissons ronds, d'un vert vif, sur la mousse
  const placesBuissons = endroits(420, (p) => p.mousse);
  const buissons = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
    suivreJour(new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, fog: false })), placesBuissons.length);
  const verts = ['#6e9e35', '#5d8c2d', '#86b444', '#78a63c', '#4f7d29', '#93bd4c'];
  placesBuissons.forEach((p, i) => {
    const r = entre(0.018, 0.042);
    poser(buissons, i, p.x, p.h + r * 0.15, p.z, r * entre(0.9, 1.3), r * entre(0.6, 0.85), r);
    buissons.setColorAt(i, tmp.set(auHasard(verts)).multiplyScalar(entre(0.85, 1.1)));
  });
  ile.add(buissons);

  // Des touffes d'herbe sur la mousse
  const piecesHerbe = [];
  for (let k = 0; k < 5; k++) {
    const brin = degradeExpo(THREE, new THREE.ConeGeometry(0.003, 0.026, 3).translate(0, 0.013, 0), '#4d7d26', '#b6d064');
    piecesHerbe.push(brin.rotateZ(entre(0.15, 0.45)).rotateY((k / 5) * Math.PI * 2 + entre(-0.3, 0.3)));
  }
  const placesHerbes = endroits(1100, (p) => p.mousse || (p.hb > 0.05 && p.ny > 0.5 && p.plage < 0.4 && alea() < 0.03));
  const herbes = new THREE.InstancedMesh(assemblerExpo(mergeGeometries, piecesHerbe), matVegetal, placesHerbes.length);
  placesHerbes.forEach((p, i) => { const k = entre(0.7, 1.4); poser(herbes, i, p.x, p.h - 0.002, p.z, k, k * entre(0.8, 1.3), k); });
  ile.add(herbes);

  // De petites fleurs blanches, roses et mauves, par bouquets, sur la mousse et en haut de la plage
  const piecesFleur = [[0, 0], [0.9, 0.5], [-0.6, 0.9], [0.3, -0.9]].map(([fx, fz]) =>
    new THREE.IcosahedronGeometry(1, 0).translate(fx * 1.6, 0, fz * 1.6));
  const placesFleurs = endroits(380, (p) => (p.mousse && alea() < 0.6) || (p.plage > 0.6 && p.hb > 0.04 && p.hb < 0.09 && p.ny > 0.7));
  const fleurs = new THREE.InstancedMesh(assemblerExpo(mergeGeometries, piecesFleur),
    suivreJour(new THREE.MeshStandardMaterial({ roughness: 0.7, flatShading: true, fog: false })), placesFleurs.length);
  const couleursFleurs = ['#f6f4ee', '#f6f4ee', '#f1aac8', '#d9c4ee', '#fbe3a6'];
  placesFleurs.forEach((p, i) => {
    const r = entre(0.004, 0.0065);
    poser(fleurs, i, p.x, p.h + 0.008, p.z, r, r, r);
    fleurs.setColorAt(i, tmp.set(auHasard(couleursFleurs)));
  });
  ile.add(fleurs);

  // =====================================================================
  //  LES ROCHERS, ET LES LIONS DE MER
  // =====================================================================
  // Un endroit au bord de l'eau, dans une direction (un angle autour de l'île), puis "recul" mètres vers
  // l'intérieur (un recul négatif : dans la mer). "dehors" est l'orientation qui regarde vers la mer.
  function auBordDeLEau(angle, recul) {
    const b = bordIle(angle);
    const dx = RX * ZOOM * b * Math.cos(angle), dz = RZ * ZOOM * b * Math.sin(angle);
    const l = Math.hypot(dx, dz), k = 1 - recul / l;
    const x = dx * k, z = dz * k;
    return { x, z, h: hauteurIle(x, z), dehors: Math.atan2(-dz, dx) };
  }

  const matRoche = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true, fog: false }));
  const formesRocher = [1, 2, 3, 4, 5, 6].map((g) => geometrieRocherExpo(THREE, g, { detail: 1, plat: entre(0.4, 0.8), bosses: entre(0.2, 0.32) }));
  const formesGalet = [11, 12, 13].map((g) => geometrieRocherExpo(THREE, g, { detail: 1, plat: 0.35, bosses: 0.16 }));
  const formesPlates = [21, 22, 23].map((g) => geometrieRocherExpo(THREE, g, { detail: 1, plat: 0.42, bosses: 0.3 }));
  const aPoser = new Map();                // pour chaque forme de rocher, la liste des rochers à poser
  const rochers = [];                      // ceux qui sortent de l'eau (pour l'écume autour) : { x, z, r }
  const occupe = [];                       // les places déjà prises (rochers, lions de mer) : { x, z, r }
  const loinDuMur = (x, r) => xIle + x + r < -e - 0.08;
  const libre = (x, z, r) => loinDuMur(x, r) && occupe.every((o) => Math.hypot(x - o.x, z - o.z) > o.r + r);
  const BASALTE = ['#d6d0ca', '#c4beb8', '#b8b3ae', '#e0dad2'];
  // Pose un rocher large d'environ r (en m), dont le dessus est à la hauteur yHaut (0 = la surface de
  // la mer). Il s'enfonce dans le sable ou dans l'eau jusqu'en dessous du sol.
  function rocher(formes, x, z, r, yHaut, { teinte = auHasard(BASALTE), penche = 0.25, rond = false } = {}) {
    const forme = auHasard(formes), plat = forme.userData.plat;
    const ey = Math.max((yHaut - hauteurIle(x, z)) / (plat + 0.55), r * 0.25);
    const y = yHaut - plat * ey;
    if (!aPoser.has(forme)) aPoser.set(forme, []);
    aPoser.get(forme).push({ x, y, z, ex: r * entre(rond ? 1 : 0.85, rond ? 1.1 : 1.15), ey, ez: r * entre(rond ? 0.95 : 0.7, 1.05),
                             ry: alea() * Math.PI * 2, rx: entre(-penche, penche), rz: entre(-penche, penche), teinte });
    if (yHaut > 0 && y - 0.5 * ey < 0) rochers.push({ x, z, r });
  }

  // Les rochers plats des lions de mer : [angle autour de la plage, recul depuis l'eau (négatif : dans
  // l'eau), largeur, de combien il sort de l'eau ou du sable] (en m)
  const ROCHERS_LIONS = [
    [0.02, -0.08, 0.17, 0.06],    // r0 : au milieu, au bord de l'eau
    [0.62, -0.13, 0.16, 0.05],    // r1
    [-0.5, -0.12, 0.17, 0.06],    // r2
    [0.9, 0.0, 0.2, 0.07],        // r3
    [-0.84, -0.03, 0.19, 0.07],   // r4
    [1.27, -0.12, 0.18, 0.08],    // r5 : au bout de la plage, à gauche
    [-1.1, -0.2, 0.17, 0.07],     // r6 : au bout de la plage, à droite
    [-0.24, -0.26, 0.15, 0.04],   // r7 : un peu plus loin dans l'eau
  ];
  const dessusRochers = ROCHERS_LIONS.map(([a, recul, r, sort]) => {
    const p = auBordDeLEau(anglePlage + a, recul);
    const yHaut = Math.max(p.h, 0) + sort;
    rocher(formesPlates, p.x, p.z, r, yHaut, { penche: 0, rond: true });
    occupe.push({ x: p.x, z: p.z, r: r + 0.02 });
    return { ...p, dessus: yHaut };
  });

  // Chaque lion de mer : [où (un angle autour de la plage, ou le rocher 'r0', 'r1'...), recul depuis l'eau
  // (en m ; négatif = il nage), sorte, pose, sens (0 = il regarde la mer, PI/2 = il est de profil), rang].
  // Le rang dit quand il disparaît : ceux qui ont le plus grand rang disparaissent les premiers. Les rangs
  // 0 et 1 sont les deux derniers lions de mer (ceux de 1975), chacun sur son rocher au bord de l'eau.
  const PLACES = [
    ['r0', 0, 'femelle', 'assis', 0.6, 0],
    ['r1', 0, 'femelle', 'couche', -0.6, 1],
    [0.26, 0.3, 'femelle', 'couche', -1.25, 2],
    [-0.24, 0.32, 'male', 'assis', 0.9, 3],
    ['r2', 0, 'femelle', 'couche', 1.9, 4],
    [0.5, 0.2, 'femelle', 'assis', 0.55, 5],
    [0.8, -0.36, 'femelle', 'nage', 1.3, 6],
    ['r3', 0, 'male', 'assis', 1.05, 7],
    [-0.3, 0.08, 'femelle', 'dort', -1.7, 8],
    ['r4', 0, 'femelle', 'assis', -0.35, 9],
    [0.66, 0.36, 'male', 'dort', 2.3, 10],
    [-0.05, 0.45, 'femelle', 'dort', 1.1, 11],
    [0.33, 0.12, 'bebe', 'bebe', -1.0, 12],
    [0.13, 0.46, 'bebe', 'bebe', -2.1, 13],
    [0.9, 0.3, 'bebe', 'bebe', 2.9, 14],
    ['r7', 0, 'bebe', 'dort', -0.4, 15],
    [-0.68, -0.32, 'male', 'nage', -1.9, 16],
    ['r5', 0, 'male', 'assis', 0.6, 17],
    ['r6', 0, 'femelle', 'assis', 0.5, 18],
    [-0.7, 0.3, 'male', 'couche', 1.2, 19],
    [0.58, 0.44, 'femelle', 'couche', -2.2, 20],
    [-0.36, 0.46, 'bebe', 'bebe', 1.6, 21],
  ];
  // La taille (en mètres, pour un lion de mer de 1,1 de long) et la couleur de chaque sorte
  const SORTES = {
    femelle: { taille: 0.25, teinte: [1, 1, 1] },
    male: { taille: 0.3, teinte: [0.7, 0.64, 0.6] },             // plus gros et plus sombre
    bebe: { taille: 0.16, teinte: [0.45, 0.4, 0.38] },            // les petits sont presque noirs
  };
  // Tous les lions de mer : { p (l'endroit), y, sorte, pose, sens, rang, taille }. On garde d'abord leur
  // place sur le sable et dans l'eau, pour ne pas y mettre de rocher.
  // Le "tube" d'un lion de mer vu de dessus, de la queue au nez, pour savoir s'il en touche un autre
  const tube = (x, z, angle, taille) => {
    const c = Math.cos(angle), sn = -Math.sin(angle);
    return { ax: x - 0.5 * taille * c, az: z - 0.5 * taille * sn, bx: x + 0.55 * taille * c, bz: z + 0.55 * taille * sn, r: 0.16 * taille };
  };
  const distPointTube = (px, pz, T) => {
    const vx = T.bx - T.ax, vz = T.bz - T.az;
    const t = Math.max(0, Math.min(1, ((px - T.ax) * vx + (pz - T.az) * vz) / (vx * vx + vz * vz)));
    return Math.hypot(px - T.ax - t * vx, pz - T.az - t * vz);
  };
  const distTubes = (A, B) => {
    let d = Infinity;
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      d = Math.min(d, distPointTube(A.ax + (A.bx - A.ax) * t, A.az + (A.bz - A.az) * t, B),
                      distPointTube(B.ax + (B.bx - B.ax) * t, B.az + (B.bz - B.az) * t, A));
    }
    return d;
  };
  const corps = [];                        // les tubes de tous les lions de mer déjà placés
  // Un tube est libre s'il ne touche ni un autre lion de mer, ni un rocher
  const tubeLibre = (T) => loinDuMur(Math.max(T.ax, T.bx), T.r) && corps.every((B) => distTubes(T, B) > T.r + B.r + 0.004)
    && occupe.every((o) => o.lion || o.galet || distPointTube(o.x, o.z, T) > o.r + T.r);
  // Pour qu'un lion de mer couché sur le sable suive la pente : de combien il penche en avant (tangage)
  // et sur le côté (roulis), et de combien le sol s'écarte encore de son ventre (ecart)
  function assiette(x, z, angle, taille) {
    const L = taille * 0.6, c = Math.cos(angle), sn = Math.sin(angle);
    const h = (t, cote) => hauteurIle(x + c * L * t + sn * L * cote, z - sn * L * t + c * L * cote);
    const h0 = h(0, 0), pente = (h(1, 0) - h(-1, 0)) / (2 * L), penteCote = (h(0, 0.3) - h(0, -0.3)) / (0.6 * L);
    let ecart = 0;
    for (const t of [-1, -0.5, 0.5, 1]) for (const cote of [-0.3, 0.3]) {
      ecart = Math.max(ecart, h(t, cote) - (h0 + pente * L * t + penteCote * L * cote));
    }
    return { y: h0 - 0.004, tangage: Math.atan(pente), roulis: -Math.atan(penteCote), ecart };
  }

  // Tous les lions de mer : { p (l'endroit), y, sorte, pose, sens, rang, taille, tangage, roulis }.
  // On garde d'abord leur place, pour ne pas y mettre de rocher.
  const troupeau = PLACES.map(([ou, recul, sorte, pose, sens, rang]) => {
    const taille = SORTES[sorte].taille * entre(0.92, 1.08);
    if (typeof ou === 'string') {
      const p = dessusRochers[Number(ou.slice(1))];
      corps.push(tube(p.x, p.z, p.dehors + sens, taille));
      return { p, y: p.dessus + 0.003, sorte, pose, sens, rang, taille };
    }
    const p = auBordDeLEau(anglePlage + ou, recul);
    occupe.push({ x: p.x, z: p.z, r: taille * (pose === 'nage' ? 0.8 : 0.65), lion: true });
    corps.push(tube(p.x, p.z, p.dehors + sens, taille));
    if (pose === 'nage') return { p, y: -0.2 * taille, sorte, pose, sens, rang, taille };
    return { p, sorte, pose, sens, rang, taille, ...assiette(p.x, p.z, p.dehors + sens, taille) };
  });

  // Puis les autres rochers, au hasard, là où il reste de la place (avant les lions de mer en plus,
  // pour qu'il y ait plein de rochers sur le sable, même quand les lions de mer auront disparu)
  function semer(nombre, formes, tirer) {
    for (let essai = 0, poses = 0; essai < nombre * 25 && poses < nombre; essai++) {
      const t = tirer();
      if (!t || !libre(t.x, t.z, t.r)) continue;
      rocher(formes, t.x, t.z, t.r, t.yHaut, t);
      occupe.push({ x: t.x, z: t.z, r: t.r * 0.8, galet: formes === formesGalet });
      poses++;
    }
  }
  // De gros rochers aux deux bouts de la plage, qui s'avancent dans l'eau
  semer(16, formesRocher, () => {
    const p = auBordDeLEau(anglePlage + (alea() < 0.5 ? -1 : 1) * entre(0.95, 1.5), entre(-0.25, 0.2));
    const r = entre(0.08, 0.17);
    return { x: p.x, z: p.z, r, yHaut: Math.max(p.h, 0) + r * entre(0.4, 0.9) };
  });
  // Des rochers au bord de l'eau et dans l'eau, devant la plage
  semer(60, formesRocher, () => {
    const p = auBordDeLEau(anglePlage + entre(-1.35, 1.35), entre(-0.5, 0.06));
    const r = entre(0.03, 0.1);
    return { x: p.x, z: p.z, r, yHaut: Math.max(p.h, 0) + r * entre(0.15, 0.7) };
  });
  // Beaucoup de rochers sur le sable, de toutes les tailles
  semer(150, formesRocher, () => {
    const p = auBordDeLEau(anglePlage + entre(-1.05, 1.05), entre(0.03, 0.55));
    const r = entre(0.025, 0.11);
    return { x: p.x, z: p.z, r, yHaut: p.h + r * entre(0.3, 0.8) };
  });
  // Des galets sur le sable et au bord de l'eau
  semer(300, formesGalet, () => {
    const p = auBordDeLEau(anglePlage + entre(-1.1, 1.1), entre(-0.04, 0.55));
    const r = entre(0.008, 0.024);
    return { x: p.x, z: p.z, r, yHaut: Math.max(p.h, -0.01) + r * entre(0.3, 0.6), penche: 0.5 };
  });
  // Des éboulis au pied des falaises, tout autour de l'île (une roche un peu plus claire)
  semer(90, formesRocher, () => {
    const ang = entre(-Math.PI, Math.PI), s = entre(0.94, 1.16);
    const x = RX * ZOOM * s * bordIle(ang) * Math.cos(ang), z = RZ * ZOOM * s * bordIle(ang) * Math.sin(ang);
    if (formeIle(x, z).plage > 0.35) return null;
    const r = entre(0.04, 0.15);
    return { x, z, r, yHaut: Math.max(hauteurIle(x, z), 0) + r * entre(0.3, 0.8), teinte: auHasard(['#ffffff', '#f4eee6', '#e8e2da']) };
  });
  // Des éboulis au fond de la plage, au pied de la pente
  semer(50, formesRocher, () => {
    const [p] = endroits(1, (q) => q.plage > 0.5 && q.hb > 0.035 && q.hb < 0.13);
    if (!p) return null;
    const r = entre(0.04, 0.11);
    return { x: p.x, z: p.z, r, yHaut: p.h + r * entre(0.3, 0.7) };
  });

  // En 1940, ils étaient beaucoup plus nombreux : une vraie colonie, serrée, partout où il reste de la
  // place (sur le sable, sur d'autres rochers plats, dans l'eau). Ce sont les premiers à disparaître.
  const tirerSorte = () => { const u = alea(); return u < 0.55 ? 'femelle' : u < 0.75 ? 'male' : 'bebe'; };
  const tirerPose = (sorte) => (sorte === 'bebe' ? (alea() < 0.75 ? 'bebe' : 'dort') : auHasard(['couche', 'couche', 'dort', 'assis']));
  const enPlus = [];
  function ajouter(nombre, tirer) {
    for (let essai = 0, faits = 0; essai < nombre * 150 && faits < nombre; essai++) {
      const l = tirer();
      if (!l) continue;
      const T = tube(l.p.x, l.p.z, l.p.dehors + l.sens, l.taille);
      if (l.rocher) {
        // Un nouveau rocher plat : il ne doit toucher ni un rocher ni un lion de mer
        if (!libre(l.p.x, l.p.z, l.rocher + 0.02) || !corps.every((B) => distPointTube(l.p.x, l.p.z, B) > l.rocher + 0.02 + B.r)) continue;
        if (hauteurIle(l.p.x, l.p.z) > l.y - 0.03) continue;              // pas contre la falaise
        rocher(formesPlates, l.p.x, l.p.z, l.rocher, l.y - 0.003, { penche: 0, rond: true });
        occupe.push({ x: l.p.x, z: l.p.z, r: l.rocher + 0.02 });
      } else {
        if (!tubeLibre(T)) continue;
        if (l.pose !== 'nage') {
          const a = assiette(l.p.x, l.p.z, l.p.dehors + l.sens, l.taille * (l.pose === 'assis' ? 0.6 : 1));
          if (a.ecart > 0.02 || Math.abs(a.tangage) > 0.3 || Math.abs(a.roulis) > 0.25) continue;
          Object.assign(l, a);
        }
        occupe.push({ x: l.p.x, z: l.p.z, r: l.taille * 0.5, lion: true });
      }
      corps.push(T);
      enPlus.push(l);
      faits++;
    }
  }
  // Sur d'autres rochers plats, au bord de l'eau et dans l'eau
  ajouter(6, () => {
    const p = auBordDeLEau(anglePlage + entre(-1.3, 1.35), entre(-0.35, 0.02));
    const sorte = alea() < 0.7 ? 'femelle' : 'male', taille = SORTES[sorte].taille * entre(0.92, 1.08);
    const r = entre(0.14, 0.17);
    return { p, y: Math.max(p.h, 0) + entre(0.04, 0.07) + 0.003, sorte, pose: alea() < 0.5 ? 'assis' : 'couche',
             sens: entre(-1.3, 1.3), taille, rocher: r };
  });
  // Sur le sable, serrés les uns contre les autres
  ajouter(45, () => {
    const p = auBordDeLEau(anglePlage + entre(-1.1, 1.1), entre(0.0, 0.58));
    const sorte = tirerSorte(), taille = SORTES[sorte].taille * entre(0.92, 1.08);
    return { p, sorte, pose: tirerPose(sorte), sens: entre(-Math.PI, Math.PI), taille };
  });
  // Dans l'eau, qui nagent (devant la plage, pour qu'on les voie tous pendant la cinématique)
  ajouter(16, () => {
    const p = auBordDeLEau(anglePlage + entre(-1.25, 1.25), entre(-0.6, -0.15));
    if (p.h > -0.05) return null;
    const sorte = alea() < 0.7 ? 'femelle' : 'male', taille = SORTES[sorte].taille * entre(0.92, 1.08);
    return { p, y: -0.2 * taille, sorte, pose: 'nage', sens: entre(-Math.PI, Math.PI), taille };
  });
  // Leurs rangs : après ceux de PLACES, dans le désordre
  const rangsEnPlus = enPlus.map((_, k) => PLACES.length + k).sort(() => alea() - 0.5);
  enPlus.forEach((l, k) => troupeau.push({ ...l, rang: rangsEnPlus[k] }));

  // Tous les rochers d'une même forme sont dessinés d'un coup
  for (const [forme, liste] of aPoser) {
    const m = new THREE.InstancedMesh(forme, matRoche, liste.length);
    liste.forEach((q, i) => {
      poser(m, i, q.x, q.y, q.z, q.ex, q.ey, q.ez, q.ry, q.rx, q.rz);
      m.setColorAt(i, tmp.set(q.teinte));
    });
    ile.add(m);
  }

  // Les lions de mer eux-mêmes
  const geosLion = {};
  for (const nom in POSES_LION) geosLion[nom] = geometrieLionDeMer(THREE, mergeGeometries, POSES_LION[nom]);
  // L'ombre douce sous chaque lion de mer
  const [toileOmbre, cO] = toileExpo(128, 128);
  const dO = cO.createRadialGradient(64, 64, 0, 64, 64, 64);
  dO.addColorStop(0, 'rgba(0, 0, 0, 1)');
  dO.addColorStop(0.6, 'rgba(0, 0, 0, 0.5)');
  dO.addColorStop(1, 'rgba(0, 0, 0, 0)');
  cO.fillStyle = dO;
  cO.fillRect(0, 0, 128, 128);
  const textureOmbre = new THREE.CanvasTexture(toileOmbre);
  const geoOmbre = new THREE.PlaneGeometry(1.25, 0.55).rotateX(-Math.PI / 2);

  const lions = troupeau.map(({ p, y, sorte, pose, sens, rang, taille, tangage = 0, roulis = 0 }) => {
    const S = SORTES[sorte];
    const materiau = suivreJour(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, transparent: true, fog: false }));
    materiau.userData.couleurJour.setRGB(...S.teinte.map((v) => v * entre(0.92, 1.08)));
    const lion = new THREE.Group();
    const corps = new THREE.Mesh(geosLion[pose === 'nage' ? 'couche' : pose], materiau);
    lion.add(corps);
    let ombre = null;
    if (pose !== 'nage') {
      ombre = new THREE.Mesh(geoOmbre, new THREE.MeshBasicMaterial({
        color: 0x000000, alphaMap: textureOmbre, transparent: true, opacity: 0.4, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }));
      ombre.position.y = 0.02;
      lion.add(ombre);
    }
    lion.position.set(p.x, y, p.z);
    lion.rotation.order = 'YZX';                 // d'abord la pente (sous lui), puis sa direction
    lion.rotation.set(roulis, p.dehors + sens, tangage);
    lion.scale.setScalar(taille);
    ile.add(lion);
    return { lion, materiau, ombre, rang, nage: pose === 'nage', y, phase: alea() * 6 };
  });

  // =====================================================================
  //  LE PLASTIQUE (DE 1976 À AUJOURD'HUI)
  // =====================================================================
  // Quand les lions de mer ont disparu : deux bouteilles et deux sachets en plastique, un sur le sable
  // et un qui flotte dans l'eau. Ils sont plus grands que "pour de vrai", pour qu'on les voie bien.
  const plastique = new THREE.Group();
  ile.add(plastique);
  const matsPlastique = [];
  const matPlastique = (opts) => {
    const m = suivreJour(new THREE.MeshStandardMaterial({ transparent: true, fog: false, ...opts }));
    m.userData.opacite = opts.opacity ?? 1;
    matsPlastique.push(m);
    return m;
  };
  // Une bouteille couchée : le corps (transparent, un peu bleuté), l'étiquette rouge et le bouchon bleu.
  // Elle fait 1 de long, le long de x, et touche y = 0.
  function bouteille() {
    const b = new THREE.Group();
    const profil = [[0, 0], [0.4, 0], [0.48, 0.05], [0.48, 0.6], [0.43, 0.7], [0.2, 0.84], [0.15, 0.88], [0.15, 0.97], [0, 0.97]];
    const corps = new THREE.Mesh(new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), 18),
      matPlastique({ color: '#cfe8ee', roughness: 0.12, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    const etiquette = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.26, 18, 1, true),
      matPlastique({ color: '#c8352a', roughness: 0.5, side: THREE.DoubleSide }));
    etiquette.position.y = 0.33;
    const bouchon = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 14), matPlastique({ color: '#2457c4', roughness: 0.4 }));
    bouchon.position.y = 1.01;
    const tout = new THREE.Group();
    tout.add(corps, etiquette, bouchon);
    tout.rotation.z = -Math.PI / 2;                       // couchée
    tout.position.y = 0.48;
    b.add(tout);
    return b;
  }
  // Un sachet chiffonné : une poche fripée, à moitié aplatie, avec ses deux anses
  function sachet(couleur) {
    const geo = new THREE.IcosahedronGeometry(1, 3), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + 0.35 * (2 * bruitExpo(v.x * 2.5 + 3, v.y * 2.5, v.z * 2.5) - 1);
      p.setXYZ(i, v.x * k, Math.max(-0.05, v.y * k * 0.3), v.z * k * 0.8);
    }
    geo.computeVertexNormals();
    const s = new THREE.Group();
    const mat = matPlastique({ color: couleur, roughness: 0.35, opacity: 0.85, side: THREE.DoubleSide });
    s.add(new THREE.Mesh(geo, mat));
    for (const z of [-0.3, 0.3]) {
      const anse = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 14, Math.PI), mat);
      anse.position.set(0.95, 0.05, z);
      anse.rotation.set(-Math.PI / 2 + 0.3, 0, Math.PI / 2);
      s.add(anse);
    }
    return s;
  }
  // Trouve une place libre (pas sur un rocher) sur la plage ou dans l'eau
  const libreDeRochers = (x, z, r) => occupe.every((o) => o.lion || Math.hypot(x - o.x, z - o.z) > o.r + r);
  function placeLibre(dans, r) {
    for (let essai = 0; essai < 300; essai++) {
      const p = dans();
      if (libreDeRochers(p.x, p.z, r)) return p;
    }
    return dans();
  }
  const flottants = [];
  // [l'objet, sa taille, où le mettre, sa hauteur s'il flotte (null : posé sur le sable)]
  const DECHETS = [
    [bouteille(), 0.07, () => auBordDeLEau(anglePlage + entre(-0.3, 0.3), entre(0.08, 0.3)), null],
    [bouteille(), 0.07, () => auBordDeLEau(anglePlage + entre(-0.8, 0.8), entre(-0.4, -0.15)), -0.028],
    [sachet('#f1f0ea'), 0.06, () => auBordDeLEau(anglePlage + entre(0.3, 0.8), entre(0.05, 0.35)), null],
    [sachet('#e9eef2'), 0.06, () => auBordDeLEau(anglePlage + entre(-0.8, -0.3), entre(-0.4, -0.15)), -0.003],
  ];
  for (const [objetPlastique, taille, dans, yFlotte] of DECHETS) {
    const p = placeLibre(dans, taille * 1.3);
    objetPlastique.scale.setScalar(taille);
    objetPlastique.rotation.y = alea() * Math.PI * 2;
    const flotte = yFlotte !== null, y = flotte ? yFlotte : hauteurIle(p.x, p.z) - 0.002;
    objetPlastique.position.set(p.x, y, p.z);
    plastique.add(objetPlastique);
    if (flotte) flottants.push({ objet: objetPlastique, y, phase: alea() * 6 });
    occupe.push({ x: p.x, z: p.z, r: taille });
  }
  // Montre le plastique plus ou moins (1 = bien là, 0 = pas là)
  function montrerPlastique(o) {
    plastique.visible = o > 0.003;
    for (const m of matsPlastique) m.opacity = m.userData.opacite * o;
  }

  // Montre un lion de mer plus ou moins (1 = bien là, 0 = disparu)
  function regler(l, opacite) {
    l.lion.visible = opacite > 0.003;
    l.materiau.opacity = opacite;
    if (l.ombre) l.ombre.material.opacity = 0.4 * opacite;
  }
  // Combien de lions de mer il reste à une époque (la première : tous)
  const nbLions = (i) => (i === 0 || epoques[i].lions === undefined ? lions.length : epoques[i].lions);

  // =====================================================================
  //  L'ARCHE, LES ALGUES ET LES MOUETTES
  // =====================================================================
  // L'arche de roche, dans l'eau à droite (comme sur l'image)
  const xArche = -1.3 - xIle, zArche = -2.02;
  const arche = new THREE.Mesh(geometrieArcheExpo(THREE, 5), matRoche);
  arche.scale.set(0.2, 0.25, 0.17);
  arche.rotation.y = Math.PI / 2 + 0.25;
  arche.position.set(xArche, -0.03, zArche);
  ile.add(arche);
  for (const c of [-1, 1]) {                                   // ses deux pieds, dans l'eau
    const pied = new THREE.Mesh(formesRocher[c > 0 ? 0 : 1], matRoche);
    pied.scale.set(0.11, 0.12, 0.1);
    pied.rotation.y = alea() * Math.PI * 2;
    pied.position.set(xArche - c * 0.21 * Math.sin(0.25), -0.03, zArche - c * 0.21 * Math.cos(0.25));
    ile.add(pied);
    rochers.push({ x: pied.position.x, z: pied.position.z, r: 0.11 });
  }

  // Des algues brunes et jaunes qui flottent par plaques dans l'eau peu profonde
  const [toileAlgue, cAl] = toileExpo(256, 256);
  for (let k = 0; k < 70; k++) {
    const x0 = 128 + entre(-80, 80), y0 = 128 + entre(-80, 80), a = entre(0, Math.PI * 2), L = entre(30, 90);
    cAl.strokeStyle = `rgba(${Math.round(entre(120, 170))}, ${Math.round(entre(105, 135))}, ${Math.round(entre(25, 50))}, ${entre(0.5, 0.85)})`;
    cAl.lineWidth = entre(2, 5);
    cAl.beginPath();
    cAl.moveTo(x0, y0);
    cAl.quadraticCurveTo(x0 + Math.cos(a + 0.8) * L * 0.6, y0 + Math.sin(a + 0.8) * L * 0.6, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L);
    cAl.stroke();
  }
  const texAlgue = textureExpo(THREE, toileAlgue);
  const geoAlgue = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (let k = 0, essai = 0; k < 9 && essai < 400; essai++) {
    const p = auBordDeLEau(anglePlage + entre(-1.4, 1.4), entre(-0.7, -0.12)), t = entre(0.14, 0.26);
    if (p.h > -0.03 || !libre(p.x, p.z, t * 0.35)) continue;
    const algue = new THREE.Mesh(geoAlgue, suivreJour(new THREE.MeshBasicMaterial({ map: texAlgue, transparent: true,
      depthWrite: false, opacity: 0.85, fog: false })));
    algue.scale.set(t, 1, t * entre(0.7, 1.2));
    algue.rotation.y = alea() * Math.PI * 2;
    algue.position.set(p.x, 0.002, p.z);
    ile.add(algue);
    k++;
  }

  // Des mouettes qui tournent au-dessus de l'île en battant des ailes
  const matMouette = suivreJour(new THREE.MeshBasicMaterial({ color: 0xf4f4f0, side: THREE.DoubleSide, fog: false }));
  const matBoutAile = suivreJour(new THREE.MeshBasicMaterial({ color: 0x3a3a3c, side: THREE.DoubleSide, fog: false }));
  const geoAile = new THREE.BufferGeometry();           // une aile : un triangle, de l'épaule (0) au bout (z = 1)
  geoAile.setAttribute('position', new THREE.Float32BufferAttribute([0.25, 0, 0, -0.25, 0, 0, -0.1, 0, 1], 3));
  geoAile.computeVertexNormals();
  const geoBout = new THREE.BufferGeometry();
  geoBout.setAttribute('position', new THREE.Float32BufferAttribute([-0.04, 0.001, 0.75, -0.18, 0.001, 0.75, -0.1, 0.001, 1], 3));
  geoBout.computeVertexNormals();
  const mouettes = [];
  for (let k = 0; k < 7; k++) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6).scale(1, 0.3, 0.3), matMouette));
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), matMouette);
    tete.position.set(0.48, 0.06, 0);
    m.add(tete);
    const ailes = [-1, 1].map((c) => {
      const aile = new THREE.Group();
      aile.add(new THREE.Mesh(geoAile, matMouette), new THREE.Mesh(geoBout, matBoutAile));
      aile.scale.set(1, 1, c * 1.1);
      m.add(aile);
      return aile;
    });
    m.scale.setScalar(entre(0.055, 0.07));
    ile.add(m);
    mouettes.push({ m, ailes, angle: entre(0, Math.PI * 2), vitesse: entre(0.25, 0.45) * (alea() < 0.5 ? -1 : 1),
                    rx: entre(0.35, 0.65), rz: entre(0.9, 1.6), haut: entre(1.75, 2.8), phase: entre(0, 6) });
  }
  function animerMouettes(dt, temps) {
    for (const o of mouettes) {
      o.angle += o.vitesse * dt;
      const x = 0.35 + o.rx * Math.cos(o.angle), z = o.rz * Math.sin(o.angle);
      o.m.position.set(x, o.haut + 0.06 * Math.sin(temps * 0.7 + o.phase), z);
      // Elle regarde dans le sens où elle vole, et penche un peu dans le virage
      const vx = -o.rx * Math.sin(o.angle) * Math.sign(o.vitesse), vz = o.rz * Math.cos(o.angle) * Math.sign(o.vitesse);
      o.m.rotation.set(0, Math.atan2(-vz, vx), 0.0);
      o.m.rotation.x = -0.25 * Math.sign(o.vitesse);
      const battement = 0.45 * Math.sin(temps * 7 + o.phase);
      o.ailes[0].rotation.x = battement;
      o.ailes[1].rotation.x = -battement;
    }
  }

  // =====================================================================
  //  LA MER
  // =====================================================================
  // Turquoise près de l'île (peu profond), bleu profond au large (la même couleur que le bas du ciel
  // peint), de l'écume blanche le long du rivage et autour des rochers, et des rides qui bougent.
  const matMer = fond.ajouterMer((xg, z) => {
    const x = xg - xIle;                                          // en partant du centre de l'île
    const d = -hauteurIle(x, z) / ZOOM;                           // la profondeur de l'eau (avant le zoom)
    let ecume = lisse(0.015, 0.002, d);
    for (const p of rochers) ecume = Math.max(ecume, lisse(p.r * 1.7, p.r * 1.0, Math.hypot(x - p.x, z - p.z)));
    return { profondeur: d, ecume };
  });

  // =====================================================================
  //  LE TEMPS QUI PASSE
  // =====================================================================
  // Le jour et la nuit : voir creerFondVitrine
  const { couleurDuJour, eclairer, BLANC } = fond;
  const lumiere = new THREE.Color();
  let vitesseTemps = 1;    // 1 : le temps normal ; plus : les vagues, les nuages et les lions vont plus vite
  let horloge = 0;

  // Le point de vue de la cinématique : juste derrière la vitre (on ne voit plus son cadre), un peu
  // au-dessus de la mer, il regarde la plage en plongeant doucement (index.html élargit le champ de la
  // caméra pour qu'on voie toute la plage)
  const plageMilieu = auBordDeLEau(anglePlage, 0.2), plongee = 0.45;   // 26° vers le bas
  const posVue = new THREE.Vector3(-e + 0.08, yMer + 0.8, plageMilieu.z * 0.5);
  const pointDeVue = {
    position: posVue,
    cible: posVue.clone().add(new THREE.Vector3(-Math.cos(plongee), -Math.sin(plongee), 0)),
  };

  function montrerEpoque(i) {
    const n = nbLions(i);
    for (const l of lions) regler(l, l.rang < n ? 1 : 0);
    eclairer(BLANC);
    vitesseTemps = 1;
    dessinerAnnee(epoques[i].etiquette || epoques[i].annee, epoques[i].sousTitre);
    montrerPlastique(epoques[i].plastique ? 1 : 0);
  }
  montrerEpoque(0);

  return {
    groupe,
    pointDeVue,
    montrerEpoque,
    // Le temps passe de l'époque "de" à l'époque "a" ; t va de 0 (début) à 1 (fin).
    // Les jours et les nuits défilent, et les lions de mer en trop disparaissent un par un.
    // Renvoie l'année à afficher (et son sous-titre).
    passerLeTemps(de, a, t) {
      const nDe = nbLions(de), nA = nbLions(a), nb = nDe - nA;
      for (const l of lions) {
        if (l.rang < nA) regler(l, 1);
        else if (l.rang >= nDe) regler(l, 0);
        else {
          const ordre = nDe - 1 - l.rang;                  // 0 : le premier à disparaître
          const moment = 0.12 + 0.68 * (ordre + 0.5) / nb;
          regler(l, 1 - lisse(moment - 0.04, moment + 0.05, t));
        }
      }
      const E1 = epoques[de], E2 = epoques[a];
      const force = lisse(0, 0.1, t) * lisse(1, 0.86, t);   // le défilé démarre et s'arrête en douceur
      // Peu de jours et de nuits (environ un toutes les 2 secondes) : sinon, ça clignote
      const nbJours = Math.min(4, Math.max(2, Math.round(2 + 0.1 * (E2.annee - E1.annee))));
      couleurDuJour((t * nbJours) % 1, lumiere);
      eclairer(lumiere.lerp(BLANC, 1 - force));
      vitesseTemps = 1 + 25 * force;
      const p = Math.min(1, Math.max(0, (t - 0.06) / 0.84));
      const annee = Math.floor(E1.annee + (E2.annee - E1.annee) * p + 1e-6);
      const sousTitre = annee === E2.annee ? E2.sousTitre : E1.sousTitre;   // le texte change en arrivant
      const texte = annee === E2.annee ? E2.etiquette || annee : annee === E1.annee ? E1.etiquette || annee : annee;
      dessinerAnnee(texte, sousTitre);
      // Le plastique arrive à la fin, quand il n'y a plus de lions de mer
      montrerPlastique(E2.plastique && !E1.plastique ? lisse(0.75, 0.92, t) : E1.plastique ? 1 : 0);
      return { annee: texte, sousTitre };
    },
    animer(dt) {
      horloge += dt * vitesseTemps;
      matMer.uniforms.temps.value = horloge;
      textureNuages.offset.x = (textureNuages.offset.x + dt * (0.0015 + 0.05 * (vitesseTemps - 1) / 25)) % 1;
      animerMouettes(dt * Math.min(vitesseTemps, 3), horloge);
      // Ceux qui nagent, et le plastique qui flotte, se laissent bercer par les vagues
      if (plastique.visible) {
        for (const f of flottants) {
          f.objet.position.y = f.y + 0.003 * Math.sin(horloge * 1.5 + f.phase);
          f.objet.rotation.x = 0.06 * Math.sin(horloge * 1.1 + f.phase);
        }
      }
      for (const l of lions) {
        if (l.nage && l.lion.visible) {
          l.lion.position.y = l.y + 0.004 * Math.sin(horloge * 1.7 + l.phase);
          l.lion.rotation.z = 0.05 * Math.sin(horloge * 1.3 + l.phase);
        }
      }
    },
  };
}

// =====================================================================
//  UN GRAND TABLEAU DANS UN CADRE DORÉ
// =====================================================================
// Le cadre de Didi (images/cadre-dore.jpg), mesuré sur sa photo, en pixels : la taille de la photo,
// l'ouverture (là où va la peinture) et le bord extérieur du cadre
const PHOTO_CADRE = {
  largeur: 1500, hauteur: 1229,
  ouverture: { gauche: 236, droite: 1267, haut: 233, bas: 999 },
  bord: { gauche: 5, droite: 1489, haut: 5, bas: 1220 },
};
// Le profil du cadre, vu en coupe, comme sur la photo : du bord de la peinture au mur, un petit rang
// sculpté, puis une large pente lisse qui monte, puis la grosse moulure bombée avec ses feuillages,
// et enfin un petit jonc qui redescend jusqu'au mur.
// Chaque point : [distance au bord de la peinture, hauteur au-dessus du mur], en parts de la largeur
// du cadre. Un point écrit deux fois fait une arête vive.
const PROFIL_CADRE = [
  [0.000, 0.045], [0.000, 0.045], [0.000, 0.076],
  [0.012, 0.089], [0.045, 0.093], [0.070, 0.085], [0.070, 0.085],        // le petit rang sculpté
  [0.120, 0.098], [0.210, 0.128], [0.300, 0.168], [0.370, 0.205], [0.410, 0.228], [0.410, 0.228],   // la pente
  [0.423, 0.245], [0.480, 0.270], [0.570, 0.293], [0.680, 0.300],        // la grosse moulure bombée
  [0.790, 0.290], [0.880, 0.265], [0.940, 0.235], [0.965, 0.215], [0.965, 0.215],
  [0.978, 0.212], [0.993, 0.197], [1.000, 0.170], [1.000, 0.170],        // le petit jonc du bord
  [1.000, 0.000],
];

// La forme du cadre : le profil fait le tour de l'ouverture (a et b : sa demi-largeur et sa
// demi-hauteur, l : la largeur du cadre), coupé en biais dans les coins comme un vrai cadre.
// Chaque coin de chaque rangée du profil va chercher sa couleur au même endroit sur la photo.
function geometrieCadreExpo(THREE, a, b, l) {
  const P = PHOTO_CADRE, o = P.ouverture, m = P.bord;
  const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const positions = [], uvs = [], index = [];
  for (let k = 0; k < 4; k++) {
    const debut = positions.length / 3;
    for (const [f, h] of PROFIL_CADRE) {
      for (const [sx, sy] of [coins[k], coins[(k + 1) % 4]]) {
        positions.push(sx * (a + f * l), sy * (b + f * l), h * l);
        const px = sx < 0 ? o.gauche - f * (o.gauche - m.gauche) : o.droite + f * (m.droite - o.droite);
        const py = sy > 0 ? o.haut - f * (o.haut - m.haut) : o.bas + f * (m.bas - o.bas);
        uvs.push(px / P.largeur, 1 - py / P.hauteur);
      }
    }
    for (let i = 0; i < PROFIL_CADRE.length - 1; i++) {
      const j = debut + 2 * i;
      index.push(j, j + 3, j + 1, j, j + 2, j + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// La légende d'un tableau : un petit carton crème, accroché au mur sous le cadre. texte : une ligne
// (le nom d'espèce, avant « — », en italique), ou plusieurs lignes séparées par « \n », ou une liste
// de lignes déjà découpées en morceaux [texte, italique]. Dans une ligne avec des *, ce qui est entre
// deux * est en italique (et les * ne s'écrivent pas). Les lignes sont centrées.
// hauteur : celle du carton quand il n'a qu'une ligne, en mètres (il grandit avec les lignes).
// Le carton est centré en (0, 0), contre le mur (z = 0), tourné vers les z positifs.
function creerLegendeExpo(THREE, texte, hauteur = 0.11) {
  const F = 64, marge = 44, interligne = 1.3 * F;   // la taille des lettres, la marge et l'interligne, en pixels
  const police = (italique) => `${italique ? 'italic ' : ''}${F}px Georgia, "Times New Roman", serif`;
  const lignes = Array.isArray(texte) ? texte : texte.split('\n').map((ligne, k) => {
    if (ligne.includes('*')) return ligne.split('*').map((bout, i) => [bout, i % 2 === 1]).filter(([bout]) => bout);
    // (seulement sur la première ligne : c'est là qu'est le nom de l'espèce)
    const coupure = k === 0 ? ligne.indexOf(' — ') : -1;
    return coupure > 0 ? [[ligne.slice(0, coupure), true], [ligne.slice(coupure), false]] : [[ligne, false]];
  });
  const [mesure, ctxMesure] = toileExpo(8, 8);
  const largeurs = lignes.map((morceaux) => morceaux.reduce((somme, [bout, italique]) => {
    ctxMesure.font = police(italique);
    return somme + ctxMesure.measureText(bout).width;
  }, 0));
  const L = Math.ceil(Math.max(...largeurs) + 2 * marge), H = Math.ceil(2 * F + (lignes.length - 1) * interligne);
  const [canvas, ctx] = toileExpo(L, H);
  ctx.fillStyle = '#f1eadb';
  ctx.fillRect(0, 0, L, H);
  ctx.strokeStyle = '#b9ab8c';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, L - 16, H - 16);
  ctx.fillStyle = '#3b3026';
  ctx.textBaseline = 'middle';
  lignes.forEach((morceaux, i) => {
    let x = (L - largeurs[i]) / 2;
    for (const [bout, italique] of morceaux) {
      ctx.font = police(italique);
      ctx.fillText(bout, x, F + i * interligne + 2);
      x += ctx.measureText(bout).width;
    }
  });
  hauteur *= H / (2 * F);
  const largeur = hauteur * L / H;
  const carton = new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, 0.012), [
    ...Array(4).fill(new THREE.MeshStandardMaterial({ color: 0xd9cfbb, roughness: 0.8 })),
    new THREE.MeshBasicMaterial({ map: textureExpo(THREE, canvas), color: 0xe6e6e6, toneMapped: false }),
    new THREE.MeshStandardMaterial({ color: 0xd9cfbb, roughness: 0.8 }),
  ]);
  carton.position.z = 0.006;
  const groupe = new THREE.Group();
  groupe.add(carton);
  return { groupe, largeur, hauteur };
}

// creerTableau(THREE, options) : voir en haut du fichier
function creerTableau(THREE, { image, imageCadre, largeur = 3, largeurCadre = 0.6, reflets = null, legende = null,
                                tailleLegende = 0.11 } = {}) {
  const groupe = new THREE.Group();
  const tableau = { groupe, largeur, largeurCadre, hauteur: 0 };
  // La légende, sous le cadre
  if (legende) {
    const carton = creerLegendeExpo(THREE, legende, tailleLegende);
    carton.groupe.position.y = -largeurCadre - 0.1 - carton.hauteur / 2;
    groupe.add(carton.groupe);
    tableau.legende = carton;
  }

  // L'or du cadre : la photo du cadre de Didi. Ses sculptures (claires là où elles ressortent) donnent
  // aussi du relief à la lumière, et l'or brille un peu.
  let photo = null;
  if (imageCadre) {
    photo = new THREE.TextureLoader().load(imageCadre);
    photo.colorSpace = THREE.SRGBColorSpace;
    photo.anisotropy = 8;
  }
  const or = new THREE.MeshStandardMaterial({
    color: photo ? 0xffffff : 0xd9ae55, map: photo, bumpMap: photo, bumpScale: 1.2,
    metalness: 0.45, roughness: 0.42, envMap: reflets, envMapIntensity: 0.8,
  });

  function construire(source, proportion) {
    const hauteur = largeur * proportion;
    tableau.hauteur = hauteur;
    // La peinture : l'image, avec ses couleurs gardées telles quelles
    const texture = new THREE.Texture(source);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    const peinture = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur),
      new THREE.MeshBasicMaterial({ map: texture, color: 0xeeeeee, toneMapped: false }));
    peinture.position.set(0, hauteur / 2, 0.04);
    groupe.add(peinture);
    // Le cadre : il recouvre le bord de la peinture d'un centimètre, tout autour
    const cadre = new THREE.Mesh(geometrieCadreExpo(THREE, largeur / 2 - 0.01, hauteur / 2 - 0.01, largeurCadre), or);
    cadre.position.y = hauteur / 2;
    groupe.add(cadre);
  }

  tableau.pret = new Promise((ok) => {
    const sansImage = () => {
      // Pas d'image : une toile sombre qui attend sa peinture
      const [canvas, ctx] = toileExpo(1024, 683);
      ctx.fillStyle = '#2b2a24';
      ctx.fillRect(0, 0, 1024, 683);
      construire(canvas, 683 / 1024);
      ok(tableau);
    };
    if (!image) { sansImage(); return; }
    const img = new Image();
    img.onload = () => { construire(img, img.naturalHeight / img.naturalWidth); ok(tableau); };
    img.onerror = sansImage;
    img.src = image;
  });
  return tableau;
}

// creerJournalEncadre(THREE, options) : voir en haut du fichier
function creerJournalEncadre(THREE, { image, largeur = 0.9, legende = null, reflets = null } = {}) {
  const MARGE = 0.075;            // le passe-partout autour de l'article
  const BAGUETTE = 0.045;         // la largeur du bois du cadre
  const EPAISSEUR = 0.04;         // ce que le cadre dépasse du mur
  const groupe = new THREE.Group();
  const journal = {
    groupe, largeur, hauteur: 0, panneau: null,
    largeurTotale: largeur + 2 * (MARGE + BAGUETTE),      // avec le passe-partout et le cadre
    normale: new THREE.Vector3(0, 0, 1), haut: new THREE.Vector3(0, 1, 0),
  };
  const bois = new THREE.MeshStandardMaterial({
    color: 0x2b1d14, roughness: 0.42, metalness: 0.05, envMap: reflets, envMapIntensity: 0.6,
  });
  const passePartout = new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.92 });
  // La légende sur deux lignes : le nom du journal (en italique), puis la page et la date
  let lignes = null;
  if (legende) {
    const coupure = legende.indexOf(', p.');
    lignes = coupure > 0 ? [[[legende.slice(0, coupure), true]], [[legende.slice(coupure + 2), false]]]
                         : [[[legende, false]]];
  }

  function construire(source, proportion) {
    const hauteur = largeur * proportion;
    journal.hauteur = hauteur;
    const lp = largeur + 2 * MARGE, hp = hauteur + 2 * MARGE;     // le passe-partout
    const fond = new THREE.Mesh(new THREE.BoxGeometry(lp, hp, 0.02), passePartout);
    fond.position.z = 0.01;
    groupe.add(fond);
    // L'article, avec ses couleurs gardées telles quelles (comme les pancartes) pour bien le lire
    const texture = new THREE.Texture(source);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    const article = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur),
      new THREE.MeshBasicMaterial({ map: texture, color: 0xeeeeee, toneMapped: false }));
    article.position.z = 0.021;
    groupe.add(article);
    journal.panneau = article;
    // Le cadre : quatre baguettes de bois autour du passe-partout
    const lb = lp + 2 * BAGUETTE;
    for (const [l, h, x, y] of [
      [lb, BAGUETTE, 0, (hp + BAGUETTE) / 2], [lb, BAGUETTE, 0, -(hp + BAGUETTE) / 2],
      [BAGUETTE, hp, (lp + BAGUETTE) / 2, 0], [BAGUETTE, hp, -(lp + BAGUETTE) / 2, 0],
    ]) {
      const baguette = new THREE.Mesh(new THREE.BoxGeometry(l, h, EPAISSEUR), bois);
      baguette.position.set(x, y, EPAISSEUR / 2);
      groupe.add(baguette);
    }
    // Le verre : presque invisible, il fait juste briller un peu la lumière de la salle
    const verre = new THREE.Mesh(new THREE.PlaneGeometry(lp, hp), new THREE.MeshStandardMaterial({
      color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0,
      envMap: reflets, envMapIntensity: 1.5, depthWrite: false,
    }));
    verre.position.z = EPAISSEUR - 0.01;
    groupe.add(verre);
    // La légende, sous le cadre
    if (lignes) {
      const carton = creerLegendeExpo(THREE, lignes, 0.095);
      carton.groupe.position.y = -hp / 2 - BAGUETTE - 0.07 - carton.hauteur / 2;
      groupe.add(carton.groupe);
      journal.legende = carton;
    }
  }

  journal.pret = new Promise((ok) => {
    const sansImage = () => {
      // Pas d'image : une feuille de papier vide
      const [canvas, ctx] = toileExpo(800, 600);
      ctx.fillStyle = '#ece6d8';
      ctx.fillRect(0, 0, 800, 600);
      construire(canvas, 600 / 800);
      ok(journal);
    };
    if (!image) { sansImage(); return; }
    const img = new Image();
    img.onload = () => { construire(img, img.naturalHeight / img.naturalWidth); ok(journal); };
    img.onerror = sansImage;
    img.src = image;
  });
  return journal;
}

function creerPupitre(THREE, image) {
  const groupe = new THREE.Group();
  const metal = materiauCadreExpo(THREE);
  // La pancarte est en paysage, au format d'une feuille A4 couchée, et assez grande pour être lue
  const largeur = 1.2, hauteur = largeur / Math.SQRT2, pente = 0.85;
  const yTete = 1.12;
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.05, 32), metal);
  pied.position.y = 0.025;
  const hColonne = yTete - 0.15;          // la colonne s'arrête sous la tête penchée (sans la traverser)
  const colonne = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, hColonne, 16), metal);
  colonne.position.y = 0.05 + hColonne / 2;
  // Un support qui relie la colonne au dessous de la tête
  const support = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.3), metal);
  support.position.y = 0.05 + hColonne;
  groupe.add(support);
  groupe.add(pied, colonne);

  // La tête du pupitre, penchée vers le visiteur (le bord bas est du côté des x positifs)
  const tete = new THREE.Group();
  tete.position.y = yTete;
  tete.rotation.z = -pente;
  groupe.add(tete);
  tete.add(new THREE.Mesh(new THREE.BoxGeometry(hauteur + 0.06, 0.04, largeur + 0.06), metal));
  // Un petit rebord en bas, comme sur un pupitre
  const rebord = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, largeur + 0.06), metal);
  rebord.position.set(hauteur / 2 + 0.03, 0.03, 0);
  tete.add(rebord);

  // La pancarte : l'image donnée par Didi (sinon une feuille vide)
  let texture;
  if (image) {
    texture = new THREE.TextureLoader().load(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
  } else {
    const [canvas, ctx] = toileExpo(600, 424);
    ctx.fillStyle = '#efe5cf';
    ctx.fillRect(0, 0, 600, 424);
    texture = textureExpo(THREE, canvas);
  }
  // Ses couleurs sont gardées telles quelles (sans les lumières de la salle), pour qu'elle soit fidèle
  // à l'image et bien lisible
  const panneau = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur).rotateX(-Math.PI / 2).rotateY(Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, fog: false }));
  panneau.position.y = 0.0205;
  tete.add(panneau);
  // panneau : pour savoir où est la pancarte (son centre, sa direction) et sa taille
  return { groupe, panneau, largeur, hauteur };
}

function creerLevier(THREE, annees) {
  const groupe = new THREE.Group();
  const bois = materiauCadreExpo(THREE);

  // Le meuble, vu de côté : plus haut derrière, pour que le dessus penche vers le visiteur
  const profil = new THREE.Shape();
  profil.moveTo(-0.19, 0.05);
  profil.lineTo(0.19, 0.05);
  profil.lineTo(0.19, 0.66);
  profil.lineTo(-0.19, 0.8);
  profil.closePath();
  const meuble = new THREE.Mesh(new THREE.ExtrudeGeometry(profil, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.3), bois);
  const socle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.68), bois);
  socle.position.y = 0.025;
  groupe.add(meuble, socle);

  const dessus = new THREE.Group();
  dessus.position.set(0, 0.73, 0);
  dessus.rotation.z = -Math.atan2(0.14, 0.38);
  groupe.add(dessus);
  const plateau = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.7), bois);
  plateau.position.y = 0.02;
  dessus.add(plateau);

  // La plaque en laiton gravée : la fente du levier, un cran pour chaque année
  const [toile, c] = toileExpo(1240, 800);
  let g = c.createLinearGradient(0, 0, 1240, 800);
  g.addColorStop(0, '#c49c55');
  g.addColorStop(0.5, '#dcbb78');
  g.addColorStop(1, '#b58c47');
  c.fillStyle = g;
  c.fillRect(0, 0, 1240, 800);
  for (let y = 0; y < 800; y += 3) {           // le métal brossé
    c.fillStyle = `rgba(255, 245, 220, ${0.03 + 0.03 * Math.sin(y * 12.9898) ** 2})`;
    c.fillRect(0, y, 1240, 1);
  }
  c.strokeStyle = '#7a5a28';
  c.lineWidth = 8;
  c.strokeRect(26, 26, 1188, 748);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  function graver(texte, x, y) {
    c.fillStyle = 'rgba(255, 240, 205, 0.55)';
    c.fillText(texte, x + 2, y + 3);
    c.fillStyle = '#4a3415';
    c.fillText(texte, x, y);
  }
  c.font = '600 48px Georgia, "Times New Roman", serif';
  graver('FAIRE AVANCER LE TEMPS  →', 620, 150);
  const xCran = (k) => 140 + 960 * k / (annees.length - 1);
  c.fillStyle = '#24190f';                     // la fente
  c.beginPath();
  c.roundRect(105, 333, 1030, 54, 27);
  c.fill();
  annees.forEach((annee, k) => {
    c.fillStyle = '#24190f';                   // le cran
    c.fillRect(xCran(k) - 9, 300, 18, 120);
    // Un texte long (« 1976 – aujourd'hui ») va sur deux lignes, un peu plus petit, sans sortir de la plaque
    const lignes = String(annee).split(/(?<=–) /);
    c.font = `${lignes.length > 1 ? 52 : 64}px Georgia, "Times New Roman", serif`;
    const largeur = Math.max(...lignes.map((l) => c.measureText(l).width));
    const x = Math.max(70 + largeur / 2, Math.min(1170 - largeur / 2, xCran(k)));
    lignes.forEach((l, n) => graver(l, x, 520 + (n - (lignes.length - 1) / 2) * 62));
  });
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.4).rotateX(-Math.PI / 2).rotateY(Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: textureExpo(THREE, toile), roughness: 0.4, metalness: 0.25, fog: false }));
  plaque.position.y = 0.0405;
  dessus.add(plaque);

  // Le levier : une tige avec une boule rouge, qui glisse dans la fente
  const poignee = new THREE.Group();
  poignee.position.set(-0.02, 0.04, 0);
  dessus.add(poignee);
  const laitonFonce = new THREE.MeshStandardMaterial({ color: 0x6b5128, roughness: 0.35, metalness: 0.5, fog: false });
  const curseur = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.034), laitonFonce);
  curseur.position.y = 0.007;
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.15, 12), laitonFonce);
  tige.position.y = 0.08;
  const boule = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0x8a2219, roughness: 0.3, fog: false }));
  boule.position.y = 0.165;
  poignee.add(curseur, tige, boule);

  return {
    groupe,
    placer(p) { poignee.position.z = 0.24 - 0.48 * p / (annees.length - 1); },
  };
}

// =====================================================================
//  LES CADRES MODERNES ET LA TABLETTE (salle 2000 – 2010, l'île Christmas)
// =====================================================================
// creerCadreModerne(THREE, { image, largeur, reflets }) : une grande affiche dans un cadre moderne,
//   d'après la photo de Didi : une baguette de chêne foncé, toute simple, carrée, avec les veines du
//   bois et les coins coupés en biais ; un petit passe-partout blanc autour de l'image et un verre.
//   largeur : celle de l'image (sa hauteur suit ses proportions). Le dos du cadre est contre le mur, en
//   z = 0, tourné vers les z positifs, et le milieu de l'image est en (0, 0). Il se construit dès que
//   l'image est lue.
//   Renvoie { groupe, panneau (l'image : pour la regarder de près avec E), normale et haut (sa direction
//   et son haut, dans le repère de l'image), largeur, hauteur, largeurTotale, pret (une promesse) }.
function creerCadreModerne(THREE, { image, largeur = 2, reflets = null } = {}) {
  const MARGE = 0.05;             // le passe-partout blanc
  const BAGUETTE = 0.06;          // la largeur du bois
  const EPAISSEUR = 0.055;        // ce que le cadre dépasse du mur
  const groupe = new THREE.Group();
  const cadre = {
    groupe, largeur, hauteur: 0, panneau: null,
    largeurTotale: largeur + 2 * (MARGE + BAGUETTE),
    normale: new THREE.Vector3(0, 0, 1), haut: new THREE.Vector3(0, 1, 0),
  };
  // Les veines du chêne foncé : de longues lignes fines, un peu ondulées, dans le sens de la baguette
  const [toile, c] = toileExpo(1024, 128);
  c.fillStyle = '#3d2a20';
  c.fillRect(0, 0, 1024, 128);
  let graine = 7;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  for (let k = 0; k < 260; k++) {
    const y0 = alea() * 128, clair = alea() < 0.35;
    c.strokeStyle = clair ? `rgba(122, 88, 62, ${0.25 + 0.35 * alea()})` : `rgba(20, 12, 8, ${0.25 + 0.45 * alea()})`;
    c.lineWidth = 0.6 + 1.6 * alea();
    c.beginPath();
    const x0 = -50 + alea() * 1000, longueur = 120 + alea() * 600, f = 0.004 + 0.01 * alea(), a = 1 + 3 * alea();
    for (let x = 0; x <= longueur; x += 8) c[x ? 'lineTo' : 'moveTo'](x0 + x, y0 + a * Math.sin((x0 + x) * f));
    c.stroke();
  }
  for (let k = 0; k < 900; k++) {                      // les petits pores du chêne
    c.fillStyle = `rgba(15, 9, 6, ${0.3 + 0.4 * alea()})`;
    c.fillRect(alea() * 1024, alea() * 128, 2 + 5 * alea(), 1);
  }
  const veines = textureExpo(THREE, toile);
  veines.wrapS = veines.wrapT = THREE.RepeatWrapping;
  veines.repeat.set(1 / 0.9, 1 / 0.11);                 // une image de veines pour 0,9 m de baguette
  const bois = new THREE.MeshStandardMaterial({ map: veines, roughness: 0.55, metalness: 0.05,
                                                envMap: reflets, envMapIntensity: 0.35 });
  const blanc = new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.9 });

  function construire(source, proportion) {
    const hauteur = largeur * proportion;
    cadre.hauteur = hauteur;
    const lp = largeur + 2 * MARGE, hp = hauteur + 2 * MARGE;
    const fond = new THREE.Mesh(new THREE.BoxGeometry(lp, hp, 0.02), blanc);
    fond.position.z = 0.01;
    groupe.add(fond);
    // L'image, avec ses couleurs gardées telles quelles (comme les pancartes) pour bien la lire
    const texture = new THREE.Texture(source);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    const affiche = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur),
      new THREE.MeshBasicMaterial({ map: texture, color: 0xeeeeee, toneMapped: false }));
    affiche.position.z = 0.021;
    groupe.add(affiche);
    cadre.panneau = affiche;
    // Le cadre : quatre baguettes coupées en biais aux coins (des trapèzes épais), chacune avec les
    // veines dans sa longueur
    for (const [longueurExt, angle, x, y] of [
      [lp + 2 * BAGUETTE, 0, 0, hp / 2 + BAGUETTE], [lp + 2 * BAGUETTE, Math.PI, 0, -hp / 2 - BAGUETTE],
      [hp + 2 * BAGUETTE, -Math.PI / 2, lp / 2 + BAGUETTE, 0], [hp + 2 * BAGUETTE, Math.PI / 2, -lp / 2 - BAGUETTE, 0],
    ]) {
      const forme = new THREE.Shape();
      forme.moveTo(-longueurExt / 2, 0);
      forme.lineTo(longueurExt / 2, 0);
      forme.lineTo(longueurExt / 2 - BAGUETTE, -BAGUETTE);
      forme.lineTo(-longueurExt / 2 + BAGUETTE, -BAGUETTE);
      forme.closePath();
      const baguette = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: EPAISSEUR, bevelEnabled: true,
        bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 }), bois);
      baguette.rotation.z = angle;
      baguette.position.set(x, y, 0);
      groupe.add(baguette);
    }
    // Le verre : presque invisible, il fait juste briller un peu la lumière de la salle
    const verre = new THREE.Mesh(new THREE.PlaneGeometry(lp, hp), new THREE.MeshStandardMaterial({
      color: 0xffffff, transparent: true, opacity: 0.05, roughness: 0.05, metalness: 0,
      envMap: reflets, envMapIntensity: 1.5, depthWrite: false,
    }));
    verre.position.z = EPAISSEUR - 0.012;
    groupe.add(verre);
  }

  cadre.pret = new Promise((ok) => {
    const sansImage = () => {
      const [canvas, ctx] = toileExpo(800, 560);
      ctx.fillStyle = '#e8e4da';
      ctx.fillRect(0, 0, 800, 560);
      construire(canvas, 560 / 800);
      ok(cadre);
    };
    if (!image) { sansImage(); return; }
    const img = new Image();
    img.onload = () => { construire(img, img.naturalHeight / img.naturalWidth); ok(cadre); };
    img.onerror = sansImage;
    img.src = image;
  });
  return cadre;
}

// creerTablette(THREE, categories) : une grande tablette tactile de musée sur un pied fin, l'écran
//   penché vers le visiteur (vers les z positifs). Ses images sont rangées en catégories.
//   - D'abord, l'écran montre les catégories (une carte pour chacune, avec sa première image) : on en
//     choisit une (touche('gauche') / touche('droite')), puis on l'ouvre (touche('ok')).
//   - Ensuite, on fait défiler ses images (gauche, droite) : elles glissent sur le côté. Sous chaque
//     image, le nom de l'espèce (et son nom latin, en italique), puis sa légende (les droits d'auteur).
//   - Après la dernière image (droite), ou avant la première (gauche), ou avec touche('retour'), on
//     revient aux catégories ; après la dernière image, c'est l'autre catégorie qui est choisie, et la
//     catégorie vue a une petite marque « ✓ vue ».
//   categories : [{ titre, pages: [{ image (en texte "data:..."), nom, latin, legende }] }] (legende : un
//   texte, ou une liste de morceaux, écrits à la suite et séparés par des points)
//   Renvoie { groupe (posé au sol), panneau (l'écran : pour s'en approcher avec E), normale et haut,
//   largeur, hauteur (de l'écran), touche(nom), commandes() (les touches à utiliser maintenant, pour
//   les écrire en bas de l'écran : [{ touches, texte, principale }]),
//   animer(dt), vue (ce qu'on voit : { type: 'menu', choix } ou { type: 'page', cat, i }) }.
function creerTablette(THREE, categories = []) {
  const groupe = new THREE.Group();
  const largeur = 0.72, hauteur = 0.48, bord = 0.035, pente = 0.62;
  const metal = new THREE.MeshStandardMaterial({ color: 0x8f949a, roughness: 0.35, metalness: 0.8 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.3, metalness: 0.2 });
  // Le pied : un disque lourd, un tube fin, et le support penché
  const disque = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 40), metal);
  disque.position.y = 0.015;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.92, 20), metal);
  tube.position.y = 0.03 + 0.46;
  groupe.add(disque, tube);
  const tete = new THREE.Group();
  tete.position.set(0, 1.0, 0);
  tete.rotation.x = -pente;                       // l'écran regarde vers le visiteur, et un peu vers le haut
  groupe.add(tete);
  const attache = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.05), metal);
  attache.position.z = -0.04;
  tete.add(attache);
  // La tablette : un bloc noir aux coins arrondis
  const contour = new THREE.Shape();
  const L = largeur + 2 * bord, Hh = hauteur + 2 * bord, r = 0.03;
  contour.moveTo(-L / 2 + r, -Hh / 2);
  contour.lineTo(L / 2 - r, -Hh / 2);
  contour.quadraticCurveTo(L / 2, -Hh / 2, L / 2, -Hh / 2 + r);
  contour.lineTo(L / 2, Hh / 2 - r);
  contour.quadraticCurveTo(L / 2, Hh / 2, L / 2 - r, Hh / 2);
  contour.lineTo(-L / 2 + r, Hh / 2);
  contour.quadraticCurveTo(-L / 2, Hh / 2, -L / 2, Hh / 2 - r);
  contour.lineTo(-L / 2, -Hh / 2 + r);
  contour.quadraticCurveTo(-L / 2, -Hh / 2, -L / 2 + r, -Hh / 2);
  const coque = new THREE.Mesh(new THREE.ExtrudeGeometry(contour, { depth: 0.022, bevelEnabled: true,
    bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }), noir);
  coque.position.z = -0.022;
  tete.add(coque);

  // L'écran : tout ce qu'il montre est dessiné sur une image (1200 × 800)
  const LT = 1200, HT = 800;
  const [toile, c] = toileExpo(LT, HT);
  const texture = textureExpo(THREE, toile);
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  ecran.position.z = 0.005;
  tete.add(ecran);

  // Les images, lues une fois pour toutes (l'écran se redessine quand chacune est prête)
  const cats = categories.map((cat) => ({
    titre: cat.titre,
    vue: false,                                   // toutes ses images ont été vues
    pages: cat.pages.map((p) => {
      const page = { ...p, img: null, morceaux: Array.isArray(p.legende) ? p.legende.filter(Boolean) : p.legende ? [p.legende] : [] };
      if (p.image) {
        const img = new Image();
        img.onload = () => { page.img = img; dessiner(); };
        img.src = p.image;
      }
      return page;
    }),
  }));
  let vue = { type: 'menu', choix: 0 };
  let glisse = null;                              // { de, a, sens, t } pendant que l'écran glisse
  const POLICE = '"Helvetica Neue", Arial, sans-serif';

  function arrondi(x, y, l, h, rr) {
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + l, y, x + l, y + h, rr);
    c.arcTo(x + l, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + l, y, rr);
    c.closePath();
  }
  // Coupe un texte en lignes pas plus larges que « largeurMax » (au plus « max » lignes)
  function lignesDe(texte, largeurMax, max = 2) {
    const mots = texte.split(' '), lignes = [];
    let ligne = '';
    for (const mot of mots) {
      const essai = ligne ? ligne + ' ' + mot : mot;
      if (c.measureText(essai).width > largeurMax && ligne) { lignes.push(ligne); ligne = mot; }
      else ligne = essai;
    }
    if (ligne) lignes.push(ligne);
    return lignes.slice(0, max);
  }
  // Une image qui remplit tout un cadre (coupée sur les bords s'il le faut)
  function couvrir(img, x, y, l, h) {
    const k = Math.max(l / img.naturalWidth, h / img.naturalHeight);
    const lw = l / k, hw = h / k;
    c.drawImage(img, (img.naturalWidth - lw) / 2, (img.naturalHeight - hw) / 2, lw, hw, x, y, l, h);
  }
  function fleche(x, y, sens) {
    c.fillStyle = 'rgba(255, 255, 255, 0.16)';
    c.beginPath();
    c.arc(x, y, 26, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x - sens * 6, y - 13); c.lineTo(x + sens * 7, y); c.lineTo(x - sens * 6, y + 13);
    c.stroke();
  }

  // Les catégories : une grande carte pour chacune, celle qu'on a choisie entourée de blanc
  function dessinerMenu(v) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#e9eef2';
    c.font = `600 46px ${POLICE}`;
    c.fillText('Choisis une catégorie', LT / 2, 78);
    const n = cats.length, ecart = 50, lc = Math.min(480, (LT - 180 - ecart * (n - 1)) / n), hc = 520;
    cats.forEach((cat, k) => {
      const x = LT / 2 + (k - (n - 1) / 2) * (lc + ecart) - lc / 2, y = 138, choisie = k === v.choix;
      c.save();
      arrondi(x, y, lc, hc, 28);
      c.clip();
      const couverture = cat.pages[0] && cat.pages[0].img;
      if (couverture) couvrir(couverture, x, y, lc, hc);
      else { c.fillStyle = '#26313a'; c.fillRect(x, y, lc, hc); }
      const g = c.createLinearGradient(0, y + hc * 0.35, 0, y + hc);
      g.addColorStop(0, 'rgba(0, 0, 0, 0)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0.82)');
      c.fillStyle = g;
      c.fillRect(x, y, lc, hc);
      if (!choisie) { c.fillStyle = 'rgba(8, 11, 14, 0.5)'; c.fillRect(x, y, lc, hc); }
      c.restore();
      // Le titre (sur une ou deux lignes) et le nombre d'espèces
      c.textAlign = 'left';
      c.fillStyle = '#ffffff';
      c.font = `700 46px ${POLICE}`;
      const lignes = lignesDe(cat.titre, lc - 60);
      lignes.forEach((ligne, i) => c.fillText(ligne, x + 30, y + hc - 92 - (lignes.length - 1 - i) * 54));
      c.fillStyle = '#d3dbe0';
      c.font = `30px ${POLICE}`;
      c.fillText(`${cat.pages.length} espèce${cat.pages.length > 1 ? 's' : ''}`, x + 30, y + hc - 40);
      if (cat.vue) {                              // déjà vue : une petite marque en haut à droite
        c.font = `600 26px ${POLICE}`;
        const texte = '✓ vue', lt = c.measureText(texte).width + 36;
        arrondi(x + lc - lt - 20, y + 20, lt, 46, 23);
        c.fillStyle = 'rgba(255, 255, 255, 0.88)';
        c.fill();
        c.fillStyle = '#1c2a22';
        c.textAlign = 'center';
        c.fillText(texte, x + lc - 20 - lt / 2, y + 44);
      }
      c.lineWidth = choisie ? 8 : 2;
      c.strokeStyle = choisie ? '#ffffff' : 'rgba(255, 255, 255, 0.18)';
      arrondi(x, y, lc, hc, 28);
      c.stroke();
    });
    c.textAlign = 'center';
    c.fillStyle = '#8d9aa3';
    c.font = `28px ${POLICE}`;
    c.fillText('← → : choisir   ·   Entrée : ouvrir', LT / 2, HT - 52);
  }

  // Une image de la catégorie, avec le nom de l'espèce et sa légende en dessous
  function dessinerPage(v) {
    const cat = cats[v.cat], page = cat.pages[v.i], dernier = cat.pages.length - 1;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = '#9fb0bb';
    c.font = `600 30px ${POLICE}`;
    c.fillText(cat.titre.toUpperCase(), 60, 46);
    c.textAlign = 'right';
    c.fillText(`${v.i + 1} / ${cat.pages.length}`, LT - 60, 46);
    // L'image entière, aussi grande que possible dans sa zone (sans la couper)
    const zone = { x: 100, y: 88, l: LT - 200, h: 478 };
    if (page.img) {
      const k = Math.min(zone.l / page.img.naturalWidth, zone.h / page.img.naturalHeight);
      const l = page.img.naturalWidth * k, h = page.img.naturalHeight * k;
      c.save();
      arrondi(LT / 2 - l / 2, zone.y + (zone.h - h) / 2, l, h, 16);
      c.clip();
      c.drawImage(page.img, LT / 2 - l / 2, zone.y + (zone.h - h) / 2, l, h);
      c.restore();
    } else {
      arrondi(zone.x, zone.y, zone.l, zone.h, 16);
      c.fillStyle = '#20262b';
      c.fill();
    }
    // Le nom (en gras) et le nom latin (en italique), centrés ensemble
    c.textAlign = 'left';
    const policeNom = `700 42px ${POLICE}`, policeLatin = `italic 36px ${POLICE}`;
    c.font = policeNom;
    const lNom = page.nom ? c.measureText(page.nom).width : 0;
    c.font = page.nom ? policeLatin : `italic 700 42px ${POLICE}`;
    const separation = page.nom && page.latin ? 18 : 0;
    const lLatin = page.latin ? c.measureText(page.latin).width : 0;
    let x = LT / 2 - (lNom + separation + lLatin) / 2;
    if (page.nom) { c.font = policeNom; c.fillStyle = '#ffffff'; c.fillText(page.nom, x, 614); x += lNom + separation; }
    if (page.latin) { c.font = page.nom ? policeLatin : `italic 700 42px ${POLICE}`; c.fillStyle = page.nom ? '#b9c6ce' : '#ffffff'; c.fillText(page.latin, x, 615); }
    // La légende (les droits d'auteur), petite et grise, sur trois lignes au plus : ses morceaux sont
    // séparés par des points, et un morceau n'est coupé en deux que s'il est trop long pour une ligne
    if (page.morceaux.length) {
      c.textAlign = 'center';
      c.fillStyle = '#8796a0';
      c.font = `23px ${POLICE}`;
      const largeurMax = LT - 220, lignes = [];
      for (const morceau of page.morceaux) {
        const essai = lignes.length ? lignes[lignes.length - 1] + '  ·  ' + morceau : morceau;
        if (lignes.length && c.measureText(essai).width <= largeurMax) lignes[lignes.length - 1] = essai;
        else lignes.push(...lignesDe(morceau, largeurMax, 3));
      }
      lignes.slice(0, 3).forEach((ligne, i) => c.fillText(ligne, LT / 2, 660 + i * 29));
    }
    // Les flèches ; au bout de la catégorie, on revient au choix des catégories
    fleche(40, zone.y + zone.h / 2, -1);
    fleche(LT - 40, zone.y + zone.h / 2, 1);
    c.fillStyle = '#8d9aa3';
    c.font = `26px ${POLICE}`;
    if (v.i === 0) { c.textAlign = 'left'; c.fillText('← catégories', 40, HT - 40); }
    if (v.i === dernier) { c.textAlign = 'right'; c.fillText('catégories →', LT - 40, HT - 40); }
    cat.pages.forEach((_, i) => {
      c.fillStyle = i === v.i ? '#ffffff' : 'rgba(255, 255, 255, 0.3)';
      c.beginPath();
      c.arc(LT / 2 + (i - dernier / 2) * 32, HT - 40, i === v.i ? 10 : 8, 0, Math.PI * 2);
      c.fill();
    });
  }

  function dessinerVue(v, decalage) {
    c.save();
    c.translate(decalage, 0);
    if (v.type === 'menu') dessinerMenu(v);
    else dessinerPage(v);
    c.restore();
  }
  function dessiner() {
    const g = c.createLinearGradient(0, 0, 0, HT);
    g.addColorStop(0, '#11161a');
    g.addColorStop(1, '#0a0d10');
    c.fillStyle = g;
    c.fillRect(0, 0, LT, HT);
    if (glisse) {
      const t = glisse.t * glisse.t * (3 - 2 * glisse.t);
      dessinerVue(glisse.de, -glisse.sens * t * LT);
      dessinerVue(glisse.a, glisse.sens * (1 - t) * LT);
    } else dessinerVue(vue, 0);
    texture.needsUpdate = true;
  }
  // Passe à une autre vue, en glissant (sens : 1, la nouvelle arrive de la droite ; -1, de la gauche)
  function aller(nouvelle, sens) {
    glisse = { de: glisse ? glisse.a : vue, a: nouvelle, sens, t: 0 };
    vue = nouvelle;
  }
  dessiner();

  return {
    groupe, panneau: ecran, largeur, hauteur,
    normale: new THREE.Vector3(0, 0, 1), haut: new THREE.Vector3(0, 1, 0),
    get vue() { return vue; },
    touche(nom) {
      if (!cats.length) return;
      if (vue.type === 'menu') {
        if (nom === 'gauche' || nom === 'droite') {
          vue = { type: 'menu', choix: (vue.choix + (nom === 'droite' ? 1 : -1) + cats.length) % cats.length };
          if (!glisse) dessiner();
        } else if (nom === 'ok' && cats[vue.choix].pages.length) aller({ type: 'page', cat: vue.choix, i: 0 }, 1);
        return;
      }
      const cat = cats[vue.cat], dernier = cat.pages.length - 1;
      if (nom === 'droite' && vue.i < dernier) aller({ type: 'page', cat: vue.cat, i: vue.i + 1 }, 1);
      else if (nom === 'droite') {
        // Toutes les images sont vues : retour aux catégories, la suivante est choisie
        cat.vue = true;
        aller({ type: 'menu', choix: (vue.cat + 1) % cats.length }, 1);
      } else if (nom === 'gauche' && vue.i > 0) aller({ type: 'page', cat: vue.cat, i: vue.i - 1 }, -1);
      else if (nom === 'gauche' || nom === 'retour') aller({ type: 'menu', choix: vue.cat }, -1);
    },
    commandes() {
      const revenir = { touches: ['E'], texte: 'Revenir au jeu', principale: true };
      return vue.type === 'menu'
        ? [revenir, { touches: ['←', '→'], texte: 'Choisir une catégorie' }, { touches: ['Entrée'], texte: "L'ouvrir" }]
        : [revenir, { touches: ['←', '→'], texte: 'Faire défiler les images' }, { touches: ['↑'], texte: 'Retour aux catégories' }];
    },
    animer(dt) {
      if (!glisse) return;
      glisse.t = Math.min(1, glisse.t + dt / 0.35);
      if (glisse.t >= 1) glisse = null;
      dessiner();
    },
  };
}

// =====================================================================
//  LA TABLETTE À LIENS (salle des glaciers, salle 2010 – 2020)
// =====================================================================
// creerTabletteLiens(THREE, { titre, liens, largeur, reflets }) : un grand écran tactile accroché au mur,
//   dans un cadre noir aux coins arrondis. Sur l'écran : le titre, puis une carte pour chaque lien (son
//   site, en gras, et son adresse). Avec E, on s'en approche (comme une pancarte) ; la souris redevient
//   libre, et un clic sur un lien l'ouvre dans le navigateur (dans index.html).
//   liens : les adresses (https://...) ; largeur : celle de l'écran (sa hauteur : 10/16 de la largeur).
//   Le dos est contre le mur, en z = 0, tourné vers les z positifs ; le milieu de l'écran est en (0, 0).
//   Renvoie { groupe, panneau (l'écran : pour s'en approcher avec E et savoir où on clique), normale et
//   haut, largeur, hauteur, liens: true, souris: true (la souris est libre devant elle), pret, lienEn(uv)
//   (l'adresse sous ce point de l'écran, ou null), cliquer(uv) (ouvre le lien), survoler(uv) (met en
//   valeur le lien sous la souris ; renvoie vrai s'il y en a un), commandes() }.
function creerTabletteLiens(THREE, { titre = '', liens = [], largeur = 1.3, reflets = null } = {}) {
  const hauteur = largeur * 10 / 16, BORD = 0.045, EPAISSEUR = 0.035;
  const groupe = new THREE.Group();
  // Le cadre noir, aux coins arrondis, et un petit point pour la caméra
  const forme = new THREE.Shape();
  {
    const l = largeur / 2 + BORD, h = hauteur / 2 + BORD, r = 0.05;
    forme.moveTo(-l + r, -h);
    forme.lineTo(l - r, -h); forme.quadraticCurveTo(l, -h, l, -h + r);
    forme.lineTo(l, h - r); forme.quadraticCurveTo(l, h, l - r, h);
    forme.lineTo(-l + r, h); forme.quadraticCurveTo(-l, h, -l, h - r);
    forme.lineTo(-l, -h + r); forme.quadraticCurveTo(-l, -h, -l + r, -h);
  }
  const noir = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.35, metalness: 0.4, envMap: reflets, envMapIntensity: 0.5 });
  groupe.add(new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: EPAISSEUR, bevelEnabled: true, bevelThickness: 0.004,
    bevelSize: 0.004, bevelSegments: 2 }), noir));
  const camera = new THREE.Mesh(new THREE.CircleGeometry(0.008, 16), new THREE.MeshBasicMaterial({ color: 0x2a3440 }));
  camera.position.set(0, hauteur / 2 + BORD / 2, EPAISSEUR + 0.0045);
  groupe.add(camera);

  // L'écran : une page dessinée (1600 × 1000 pixels)
  const L = 1600, H = 1000;
  const [toile, c] = toileExpo(L, H);
  const texture = textureExpo(THREE, toile);
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  ecran.position.z = EPAISSEUR + 0.005;
  groupe.add(ecran);
  // Un reflet de vitre, très léger
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), new THREE.MeshStandardMaterial({
    color: 0xffffff, transparent: true, opacity: 0.04, roughness: 0.05, envMap: reflets, envMapIntensity: 1.2, depthWrite: false }));
  vitre.position.z = EPAISSEUR + 0.007;
  groupe.add(vitre);

  // Les cartes des liens : leur place sur la page (en pixels)
  const cartes = liens.map((adresse, k) => ({ adresse, x: 110, y: 330 + k * 140, l: L - 220, h: 116 }));
  const site = (adresse) => adresse.replace(/^https?:\/\//, '').split('/')[0];
  function arrondi(x, y, l, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + l, y, x + l, y + h, r);
    c.arcTo(x + l, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + l, y, r);
    c.closePath();
  }
  let survole = -1;
  function dessiner() {
    const fond = c.createLinearGradient(0, 0, 0, H);
    fond.addColorStop(0, '#0f3a5e');
    fond.addColorStop(1, '#0a2238');
    c.fillStyle = fond;
    c.fillRect(0, 0, L, H);
    // De petits flocons, très discrets
    let g = 3;
    const al = () => { g = (g * 16807) % 2147483647; return (g - 1) / 2147483646; };
    for (let k = 0; k < 70; k++) {
      c.fillStyle = `rgba(200, 230, 255, ${0.05 + 0.1 * al()})`;
      c.beginPath();
      c.arc(al() * L, al() * H, 1 + 3 * al(), 0, Math.PI * 2);
      c.fill();
    }
    // Le titre, sur deux lignes au plus, centré
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 50px "Helvetica Neue", Arial, sans-serif';
    const mots = titre.split(' '), lignes = [''];
    for (const mot of mots) {
      const essai = lignes[lignes.length - 1] ? lignes[lignes.length - 1] + ' ' + mot : mot;
      if (c.measureText(essai).width > L - 240 && lignes[lignes.length - 1]) lignes.push(mot);
      else lignes[lignes.length - 1] = essai;
    }
    lignes.forEach((ligne, i) => c.fillText(ligne, L / 2, 120 + i * 66 - (lignes.length - 1) * 20));
    c.fillStyle = '#9fd0f0';
    c.fillRect(L / 2 - 60, 238, 120, 4);
    // Les cartes
    cartes.forEach((carte, k) => {
      const actif = k === survole;
      arrondi(carte.x, carte.y, carte.l, carte.h, 22);
      c.fillStyle = actif ? '#ffffff' : '#e3f1fa';
      c.fill();
      if (actif) { c.lineWidth = 6; c.strokeStyle = '#4fb3ff'; c.stroke(); }
      // Le numéro dans un rond
      c.fillStyle = actif ? '#1f7fd1' : '#2f6f9f';
      c.beginPath();
      c.arc(carte.x + 64, carte.y + carte.h / 2, 34, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = '700 36px "Helvetica Neue", Arial, sans-serif';
      c.fillText(String(k + 1), carte.x + 64, carte.y + carte.h / 2 + 2);
      // Le site, puis l'adresse (soulignée, comme un lien)
      c.textAlign = 'left';
      c.fillStyle = '#0c2f4c';
      c.font = '700 38px "Helvetica Neue", Arial, sans-serif';
      c.fillText(site(carte.adresse), carte.x + 124, carte.y + 38);
      c.fillStyle = actif ? '#0b63c5' : '#1d5f9a';
      c.font = '28px "Helvetica Neue", Arial, sans-serif';
      let adresse = carte.adresse;
      while (c.measureText(adresse).width > carte.l - 230 && adresse.length > 10) adresse = adresse.slice(0, -2);
      if (adresse !== carte.adresse) adresse = adresse.slice(0, -1) + '…';
      c.fillText(adresse, carte.x + 124, carte.y + 82);
      const w = c.measureText(adresse).width;
      c.fillRect(carte.x + 124, carte.y + 99, w, 2);
      // La flèche « ouvrir »
      c.fillStyle = actif ? '#1f7fd1' : '#5a8fb8';
      c.font = '700 44px "Helvetica Neue", Arial, sans-serif';
      c.textAlign = 'center';
      c.fillText('↗', carte.x + carte.l - 56, carte.y + carte.h / 2);
    });
    // L'aide, en bas
    c.fillStyle = 'rgba(220, 238, 255, 0.75)';
    c.font = 'italic 28px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('Clique sur un lien : il s’ouvre dans ton navigateur internet', L / 2, H - 52);
    texture.needsUpdate = true;
  }
  dessiner();

  // Le lien sous un point de l'écran (uv : de 0 à 1, l'origine en bas à gauche)
  function indexEn(uv) {
    if (!uv) return -1;
    const px = uv.x * L, py = (1 - uv.y) * H;
    return cartes.findIndex((k) => px >= k.x && px <= k.x + k.l && py >= k.y && py <= k.y + k.h);
  }
  return {
    groupe, panneau: ecran, largeur, hauteur, liens: true, souris: true, pret: Promise.resolve(),
    normale: new THREE.Vector3(0, 0, 1), haut: new THREE.Vector3(0, 1, 0),
    lienEn(uv) { const k = indexEn(uv); return k >= 0 ? cartes[k].adresse : null; },
    // Un clic sur un lien l'ouvre dans un nouvel onglet du navigateur
    cliquer(uv) {
      const k = indexEn(uv);
      if (k >= 0) window.open(cartes[k].adresse, '_blank', 'noopener,noreferrer');
    },
    survoler(uv) {
      const k = indexEn(uv);
      if (k !== survole) { survole = k; dessiner(); }
      return k >= 0;
    },
    commandes() {
      return [{ touches: ['E'], texte: 'Revenir au jeu', principale: true },
              { touches: ['Souris'], texte: 'Cliquer sur un lien pour l’ouvrir' }];
    },
  };
}

// =====================================================================
//  LA TABLETTE À SON (salle 2030 – 2040)
// =====================================================================
// creerTabletteSon(THREE, { titre, son, legende, volume }) : une tablette sur un pied, comme celle de
//   l'île Christmas, qui fait écouter un enregistrement. Sur l'écran : le titre, un gros bouton
//   lecture / pause, la barre qui avance avec le son et le temps, puis la légende (les droits d'auteur
//   de l'enregistrement, en petit). Avec E, on s'en approche ; Espace ou Entrée : écouter / pause ;
//   ← → : reculer / avancer de 5 secondes ; ↑ : revenir au début ; la souris aussi (clic sur le bouton
//   ou sur la barre). En s'en allant (E), le son s'arrête.
//   son : le fichier (sons/....mp3, lu par une balise <audio> : ça marche aussi en double-cliquant).
//   L'écran regarde vers les z positifs (penché vers le visiteur), le pied est posé en (0, 0, 0).
//   Renvoie { groupe, panneau, normale, haut, largeur, hauteur, souris: true, pret, touche(nom),
//             survoler(uv), cliquer(uv), commandes(), quitter(), suspendre(oui), animer(dt), audio }.
// Le pied et la tête d'une tablette sur pied (celles des sons et des affiches) : un disque, un tube, et l'écran
// (largeur × hauteur, en mètres) penché vers le visiteur dans sa coque noire. L'image de l'écran est une toile de
// LT × HT pixels (c : pour y dessiner ; texture.needsUpdate = true ensuite).
function creerPiedTablette(THREE, LT = 1200, HT = 800) {
  const groupe = new THREE.Group();
  const largeur = 0.72, hauteur = 0.48, bord = 0.035, pente = 0.62;
  const metal = new THREE.MeshStandardMaterial({ color: 0x8f949a, roughness: 0.35, metalness: 0.8 });
  const noir = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.3, metalness: 0.2 });
  // Le pied (comme celui de la tablette de l'île Christmas)
  const disque = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 40), metal);
  disque.position.y = 0.015;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.92, 20), metal);
  tube.position.y = 0.03 + 0.46;
  groupe.add(disque, tube);
  const tete = new THREE.Group();
  tete.position.set(0, 1.0, 0);
  tete.rotation.x = -pente;
  groupe.add(tete);
  const attache = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.05), metal);
  attache.position.z = -0.04;
  tete.add(attache);
  const contour = new THREE.Shape();
  {
    const L = largeur + 2 * bord, Hh = hauteur + 2 * bord, r = 0.03;
    contour.moveTo(-L / 2 + r, -Hh / 2);
    contour.lineTo(L / 2 - r, -Hh / 2); contour.quadraticCurveTo(L / 2, -Hh / 2, L / 2, -Hh / 2 + r);
    contour.lineTo(L / 2, Hh / 2 - r); contour.quadraticCurveTo(L / 2, Hh / 2, L / 2 - r, Hh / 2);
    contour.lineTo(-L / 2 + r, Hh / 2); contour.quadraticCurveTo(-L / 2, Hh / 2, -L / 2, Hh / 2 - r);
    contour.lineTo(-L / 2, -Hh / 2 + r); contour.quadraticCurveTo(-L / 2, -Hh / 2, -L / 2 + r, -Hh / 2);
  }
  const coque = new THREE.Mesh(new THREE.ExtrudeGeometry(contour, { depth: 0.022, bevelEnabled: true,
    bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }), noir);
  coque.position.z = -0.022;
  tete.add(coque);
  const [toile, c] = toileExpo(LT, HT);
  const texture = textureExpo(THREE, toile);
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  ecran.position.z = 0.005;
  tete.add(ecran);
  return { groupe, ecran, texture, c, largeur, hauteur };
}

function creerTabletteSon(THREE, { titre = '', son = null, legende = '', volume = 0.9 } = {}) {
  const LT = 1200, HT = 800;
  const { groupe, ecran, texture, c, largeur, hauteur } = creerPiedTablette(THREE, LT, HT);

  // Le son
  const audio = new Audio(son || '');
  audio.preload = 'auto';
  audio.volume = volume;
  let enPause = true, suspenduParLeJeu = false;
  audio.addEventListener('loadedmetadata', () => dessiner());
  audio.addEventListener('ended', () => { enPause = true; audio.currentTime = 0; dessiner(); });
  function jouer() {
    enPause = false;
    if (duree() && audio.currentTime >= duree() - 0.05) audio.currentTime = 0;   // (au bout : on recommence)
    const p = audio.play();
    if (p && p.catch) p.catch(() => { enPause = true; dessiner(); });
  }
  function pause() { enPause = true; audio.pause(); }
  const duree = () => (isFinite(audio.duration) ? audio.duration : 0);
  const temps = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function aller(s) { audio.currentTime = Math.max(0, Math.min(duree() || 0, s)); dessiner(); }

  // Ce qui est sur l'écran (en pixels de l'image) : le bouton et la barre
  const BOUTON = { x: 175, y: 290, r: 82 };
  const BARRE = { x: 300, y: 278, l: 790, h: 24 };
  const POLICE = '"Helvetica Neue", Arial, sans-serif';
  let survole = null;                              // 'bouton', 'barre' ou null
  function arrondi(x, y, l, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + l, y, x + l, y + h, r);
    c.arcTo(x + l, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + l, y, r);
    c.closePath();
  }
  function dessiner() {
    const fond = c.createLinearGradient(0, 0, 0, HT);
    fond.addColorStop(0, '#16324a');
    fond.addColorStop(1, '#0c1d2c');
    c.fillStyle = fond;
    c.fillRect(0, 0, LT, HT);
    // Le titre, avec un petit haut-parleur
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 52px ${POLICE}`;
    c.fillText(titre, LT / 2 + 30, 100);
    const lt = c.measureText(titre).width, hx = LT / 2 + 30 - lt / 2 - 60;
    c.fillStyle = '#8fd0ff';
    c.beginPath();
    c.moveTo(hx - 22, 88); c.lineTo(hx - 10, 88); c.lineTo(hx + 6, 72); c.lineTo(hx + 6, 128); c.lineTo(hx - 10, 112); c.lineTo(hx - 22, 112);
    c.closePath();
    c.fill();
    c.strokeStyle = '#8fd0ff';
    c.lineWidth = 5;
    for (const r of [14, 26]) { c.beginPath(); c.arc(hx + 8, 100, r, -0.8, 0.8); c.stroke(); }
    c.fillStyle = '#8fd0ff';
    c.fillRect(LT / 2 - 70, 158, 140, 4);
    // Le bouton lecture / pause
    const actifB = survole === 'bouton';
    c.fillStyle = actifB ? '#3aa0ff' : '#2a86df';
    c.beginPath();
    c.arc(BOUTON.x, BOUTON.y, BOUTON.r, 0, Math.PI * 2);
    c.fill();
    if (actifB) { c.lineWidth = 6; c.strokeStyle = '#cfe9ff'; c.stroke(); }
    c.fillStyle = '#ffffff';
    if (enPause) {
      c.beginPath();
      c.moveTo(BOUTON.x - 24, BOUTON.y - 38); c.lineTo(BOUTON.x + 40, BOUTON.y); c.lineTo(BOUTON.x - 24, BOUTON.y + 38);
      c.closePath();
      c.fill();
    } else {
      c.fillRect(BOUTON.x - 30, BOUTON.y - 36, 22, 72);
      c.fillRect(BOUTON.x + 8, BOUTON.y - 36, 22, 72);
    }
    // La barre qui avance, et le temps
    const d = duree(), part = d ? audio.currentTime / d : 0;
    arrondi(BARRE.x, BARRE.y, BARRE.l, BARRE.h, BARRE.h / 2);
    c.fillStyle = survole === 'barre' ? '#3b5a76' : '#2d4a63';
    c.fill();
    if (part > 0) {
      arrondi(BARRE.x, BARRE.y, Math.max(BARRE.h, BARRE.l * part), BARRE.h, BARRE.h / 2);
      c.fillStyle = '#5bb8ff';
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(BARRE.x + BARRE.l * part, BARRE.y + BARRE.h / 2, 18, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#cfe3f3';
    c.font = `500 34px ${POLICE}`;
    c.textAlign = 'right';
    c.fillText(`${temps(audio.currentTime)} / ${temps(d)}`, BARRE.x + BARRE.l, BARRE.y + 76);
    c.textAlign = 'left';
    c.fillText(enPause ? (audio.currentTime > 0 ? 'En pause' : 'Appuie sur Espace pour écouter') : 'Écoute…', BARRE.x, BARRE.y + 76);
    // La légende : un trait, puis le texte en petit, coupé en lignes entre les mots
    c.fillStyle = 'rgba(143, 208, 255, 0.35)';
    c.fillRect(70, 450, LT - 140, 2);
    c.fillStyle = '#d6e6f2';
    c.font = `26px ${POLICE}`;
    const lignes = [];
    for (const paragraphe of legende.split('\n')) {
      let ligne = '';
      for (const mot of paragraphe.split(' ')) {
        const essai = ligne ? ligne + ' ' + mot : mot;
        if (c.measureText(essai).width > LT - 140 && ligne) { lignes.push(ligne); ligne = mot; }
        else ligne = essai;
      }
      if (ligne) lignes.push(ligne);
    }
    lignes.slice(0, 9).forEach((ligne, i) => c.fillText(ligne, 70, 492 + i * 34));
    texture.needsUpdate = true;
  }
  dessiner();

  // Où est la souris sur l'écran (uv : de 0 à 1, l'origine en bas à gauche)
  function partieEn(uv) {
    if (!uv) return null;
    const px = uv.x * LT, py = (1 - uv.y) * HT;
    if (Math.hypot(px - BOUTON.x, py - BOUTON.y) <= BOUTON.r + 6) return 'bouton';
    if (px >= BARRE.x - 20 && px <= BARRE.x + BARRE.l + 20 && py >= BARRE.y - 26 && py <= BARRE.y + BARRE.h + 26) return 'barre';
    return null;
  }
  let attente = 0;
  return {
    groupe, panneau: ecran, largeur, hauteur, souris: true, pret: Promise.resolve(), audio,
    normale: new THREE.Vector3(0, 0, 1), haut: new THREE.Vector3(0, 1, 0),
    touche(nom) {
      if (nom === 'ok') { if (enPause) jouer(); else pause(); }
      else if (nom === 'gauche') aller(audio.currentTime - 5);
      else if (nom === 'droite') aller(audio.currentTime + 5);
      else if (nom === 'retour') aller(0);
      dessiner();
    },
    survoler(uv) {
      const p = partieEn(uv);
      if (p !== survole) { survole = p; dessiner(); }
      return !!p;
    },
    cliquer(uv) {
      const p = partieEn(uv);
      if (p === 'bouton') { if (enPause) jouer(); else pause(); }
      else if (p === 'barre') {
        const part = Math.max(0, Math.min(1, (uv.x * LT - BARRE.x) / BARRE.l));
        aller(part * duree());
        if (enPause) jouer();
      }
      dessiner();
    },
    commandes() {
      return [{ touches: ['E'], texte: 'Revenir au jeu', principale: true },
              { touches: ['Espace', 'ou', 'Entrée'], texte: 'Écouter, mettre en pause' },
              { touches: ['←', '→'], texte: 'Reculer, avancer' },
              { touches: ['Souris'], texte: 'Cliquer sur le bouton ou la barre' }];
    },
    quitter() { suspenduParLeJeu = false; pause(); survole = null; dessiner(); },
    suspendre(oui) {
      if (oui && !enPause && !audio.paused) { audio.pause(); suspenduParLeJeu = true; }
      else if (!oui && suspenduParLeJeu) { suspenduParLeJeu = false; jouer(); }
    },
    animer(dt) {
      if (enPause) return;
      attente += dt;
      if (attente > 0.1) { attente = 0; dessiner(); }
    },
  };
}


// creerTabletteAffiches(THREE, { pages }) : une tablette sur un pied, comme celles des sons, qui montre des
//   affiches l'une après l'autre (pages : leurs images, en texte "data:..." ; la première, c'est la pancarte).
//   Sous l'affiche : un point par page (le point clair : celle qu'on regarde) et « 1 / 4 » ; de chaque côté, une
//   flèche. Avec E, on s'en approche ; ← → : la page d'avant, d'après ; Entrée ou Espace : la page d'après (après
//   la dernière, on revient à la première) ; ↑ : la première ; la souris aussi (clic sur une flèche). La page
//   reste où on l'a laissée.
//   L'écran regarde vers les z positifs (penché vers le visiteur), le pied est posé en (0, 0, 0).
//   Renvoie { groupe, panneau, normale, haut, largeur, hauteur, souris: true, pret, touche(nom), survoler(uv),
//             cliquer(uv), commandes(), quitter(), page() }.
function creerTabletteAffiches(THREE, { pages = [] } = {}) {
  const LT = 1800, HT = 1200;                       // (assez de pixels pour lire les petites lettres de près)
  const { groupe, ecran, texture, c, largeur, hauteur } = creerPiedTablette(THREE, LT, HT);
  const images = pages.map((src) => {
    if (!src) return null;
    const img = new Image();
    img.src = src;
    return img;
  });
  const pret = Promise.all(images.map((img) => img && (img.decode ? img.decode().catch(() => {}) : Promise.resolve())))
    .then(() => dessiner());
  let k = 0, survole = null;                        // la page montrée ; la flèche sous la souris ('gauche', 'droite')
  const BAS = 100;                                  // la bande du bas (les points)
  const FLECHES = { gauche: { x: 62 }, droite: { x: LT - 62 } }, YF = (HT - BAS) / 2, RF = 50;
  const POLICE = '"Helvetica Neue", Arial, sans-serif';
  const peutAller = (sens) => (sens === 'gauche' ? k > 0 : k < pages.length - 1);
  function dessiner() {
    const fond = c.createLinearGradient(0, 0, 0, HT);
    fond.addColorStop(0, '#16324a');
    fond.addColorStop(1, '#0c1d2c');
    c.fillStyle = fond;
    c.fillRect(0, 0, LT, HT);
    // L'affiche, aussi grande que possible entre les deux flèches
    const img = images[k];
    if (img && img.naturalWidth) {
      const lMax = LT - 2 * 128, hMax = HT - BAS - 24;
      const s = Math.min(lMax / img.naturalWidth, hMax / img.naturalHeight);
      const l = img.naturalWidth * s, h = img.naturalHeight * s;
      c.drawImage(img, (LT - l) / 2, 12 + (hMax - h) / 2, l, h);
    }
    // Les deux flèches (éteintes au bout)
    for (const [sens, f] of Object.entries(FLECHES)) {
      const actif = peutAller(sens);
      c.fillStyle = !actif ? 'rgba(42, 134, 223, 0.25)' : survole === sens ? '#3aa0ff' : '#2a86df';
      c.beginPath();
      c.arc(f.x, YF, RF, 0, Math.PI * 2);
      c.fill();
      if (actif && survole === sens) { c.lineWidth = 6; c.strokeStyle = '#cfe9ff'; c.stroke(); }
      c.fillStyle = actif ? '#ffffff' : 'rgba(255, 255, 255, 0.35)';
      const s = sens === 'gauche' ? -1 : 1;
      c.beginPath();
      c.moveTo(f.x + s * 22, YF); c.lineTo(f.x - s * 12, YF - 28); c.lineTo(f.x - s * 12, YF + 28);
      c.closePath();
      c.fill();
    }
    // Un point par page, et le numéro
    const yP = HT - BAS / 2, pas = 46, x0 = LT / 2 - (pages.length - 1) * pas / 2;
    pages.forEach((_, i) => {
      c.fillStyle = i === k ? '#ffffff' : 'rgba(143, 208, 255, 0.4)';
      c.beginPath();
      c.arc(x0 + i * pas, yP, i === k ? 13 : 10, 0, Math.PI * 2);
      c.fill();
    });
    c.fillStyle = '#cfe3f3';
    c.font = `500 36px ${POLICE}`;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(`${k + 1} / ${pages.length}`, x0 + (pages.length - 1) * pas + 40, yP);
    texture.needsUpdate = true;
  }
  dessiner();
  function aller(nouvelle) {
    nouvelle = Math.max(0, Math.min(pages.length - 1, nouvelle));
    if (nouvelle !== k) { k = nouvelle; dessiner(); }
  }
  // La flèche sous la souris (uv : de 0 à 1, l'origine en bas à gauche)
  function flecheEn(uv) {
    if (!uv) return null;
    const px = uv.x * LT, py = (1 - uv.y) * HT;
    for (const [sens, f] of Object.entries(FLECHES)) {
      if (Math.hypot(px - f.x, py - YF) <= RF + 14 && peutAller(sens)) return sens;
    }
    return null;
  }
  return {
    groupe, panneau: ecran, largeur, hauteur, souris: true, pret,
    normale: new THREE.Vector3(0, 0, 1), haut: new THREE.Vector3(0, 1, 0),
    page: () => k,
    touche(nom) {
      if (nom === 'gauche') aller(k - 1);
      else if (nom === 'droite') aller(k + 1);
      else if (nom === 'ok') aller(k < pages.length - 1 ? k + 1 : 0);
      else if (nom === 'retour') aller(0);
    },
    survoler(uv) {
      const f = flecheEn(uv);
      if (f !== survole) { survole = f; dessiner(); }
      return !!f;
    },
    cliquer(uv) {
      const f = flecheEn(uv);
      if (f) aller(f === 'gauche' ? k - 1 : k + 1);
      survole = flecheEn(uv);
      dessiner();
    },
    commandes() {
      return [{ touches: ['E'], texte: 'Revenir au jeu', principale: true },
              { touches: ['←', '→'], texte: 'Tourner les pages' },
              { touches: ['Souris'], texte: 'Cliquer sur les flèches' }];
    },
    quitter() { if (survole) { survole = null; dessiner(); } },
  };
}

// creerPlaqueStatut(THREE, { statut, couleur, largeur, teinte }) : la petite pancarte du statut d'une espèce, au mur à
//   côté de son tableau, comme la case « Statut » de sa grande pancarte : un fond de couleur (couleur), un cadre noir,
//   « Statut : » (le mot en gras) et le statut dessous (\n : à la ligne ; la plaque grandit avec les lignes).
//   largeur : en mètres (sa hauteur suit) ; teinte : la couleur
//   par laquelle l'image est multipliée (plus sombre dans une salle sombre). Le dos est contre le mur, en z = 0, la
//   face vers les z positifs. Renvoie { groupe, largeur, hauteur }.
function creerPlaqueStatut(THREE, { statut = '', couleur = '#ff878c', largeur = 0.8, teinte = 0xe6e6e6 } = {}) {
  const lignes = String(statut).split('\n');
  const L = 1000, Hc = 340 + (lignes.length - 1) * 112;
  const [canvas, c] = toileExpo(L, Hc);
  c.fillStyle = couleur;
  c.fillRect(0, 0, L, Hc);
  c.strokeStyle = '#111111';
  c.lineWidth = 20;
  c.strokeRect(10, 10, L - 20, Hc - 20);
  const POLICE = 'Poppins, "Helvetica Neue", Arial, sans-serif';
  c.fillStyle = '#111111';
  c.textBaseline = 'middle';
  // « Statut » en gras, « : » sans gras, le tout centré
  c.font = `700 86px ${POLICE}`;
  const lMot = c.measureText('Statut').width;
  c.font = `400 86px ${POLICE}`;
  const lDeux = c.measureText(' :').width;
  let x = (L - lMot - lDeux) / 2;
  c.textAlign = 'left';
  c.font = `700 86px ${POLICE}`;
  c.fillText('Statut', x, 110);
  c.font = `400 86px ${POLICE}`;
  c.fillText(' :', x + lMot, 110);
  c.textAlign = 'center';
  c.font = `400 96px ${POLICE}`;
  // (une ligne trop longue s'écrit un peu plus petit, plutôt que tassée)
  lignes.forEach((ligne, i) => {
    c.font = `400 96px ${POLICE}`;
    const l = c.measureText(ligne).width, taille = l > L - 100 ? Math.floor(96 * (L - 100) / l) : 96;
    c.font = `400 ${taille}px ${POLICE}`;
    c.fillText(ligne, L / 2, 228 + i * 112);
  });
  const hauteur = largeur * Hc / L;
  const noir = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 });
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, 0.014), [
    noir, noir, noir, noir,
    new THREE.MeshBasicMaterial({ map: textureExpo(THREE, canvas), color: teinte, toneMapped: false }),
    noir,
  ]);
  plaque.position.z = 0.007;
  const groupe = new THREE.Group();
  groupe.add(plaque);
  return { groupe, largeur, hauteur };
}
