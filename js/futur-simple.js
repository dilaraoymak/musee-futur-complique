// =====================================================================
//  LA DERNIÈRE SALLE (2100) : « LE FUTUR SIMPLE »
// =====================================================================
// Une salle octogonale, sous une verrière (voir MUSEE.dixiemeSalle dans index.html et JOURNAL.md) :
//   - le mémorial : trois grandes plaques de marbre noir, gravées d'or, avec les noms de tout ce que la visite
//     a montré, salle par salle ;
//   - la bibliothèque : de hautes étagères pleines de livres, une table de lecture et ses lampes vertes, et le
//     grand livre des sources du jeu, sur un lutrin ;
//   - au centre, l'installation « Et si ? » : on y remonte le fil des catastrophes jusqu'à aujourd'hui, et on
//     fait les choix qui pourraient empêcher ce musée d'exister (l'écran est fait plus bas : lancerEtSi).
// Tout est dessiné dans le code (aucune image à préparer), et les objets sont réunis par matière (léger).

// Un petit tirage au hasard qui donne toujours la même suite (pour que la salle soit la même à chaque partie)
function hasardFuturSimple(graine) {
  let g = graine;
  return () => { g = (g * 16807) % 2147483647; return (g - 1) / 2147483646; };
}

// Une boîte (une planche, un montant...) : sa géométrie, déjà placée
function boiteFuturSimple(THREE, l, h, p, x, y, z) {
  return new THREE.BoxGeometry(l, h, p).translate(x, y, z);
}

// --- Le mémorial ---
// Les plaques de marbre noir veiné, gravées de lettres d'or, au fond de la salle. Deux sortes :
//   - le bandeau du titre (titre : une ligne) ;
//   - les plaques des noms : une entête (la période, en grand), puis des sections [nom de la salle, [les noms],
//     colonnes], au milieu de la place qui reste. taille : celle des lettres des noms (la même pour toutes les
//     plaques : voir tailleMemorial), pour que les trois se ressemblent.
// Repère : centrée en (0, 0), contre le mur (z = 0), tournée vers les z positifs. Renvoie le groupe (la plaque et
// son cadre de laiton).
const MEMORIAL = { W: 1536, entete: 205, marge: 60, pas: 1.25, section: 1.6 };   // (en pixels de l'image ; pas et section : en lignes)
function lignesMemorial(sections) {
  return sections.reduce((n, [, noms, colonnes = 1]) => n + MEMORIAL.section + Math.ceil(noms.length / colonnes), 0) - 0.6;
}
// La plus grande taille de lettres qui fait tenir chacune des listes de sections sur une plaque de cette taille
function tailleMemorial(listes, largeur, hauteur) {
  const Hc = Math.round(MEMORIAL.W * hauteur / largeur), place = Hc - MEMORIAL.entete - MEMORIAL.marge;
  return Math.min(48, Math.floor(Math.min(...listes.map((sections) => place / (lignesMemorial(sections) * MEMORIAL.pas)))));
}
function creerPlaqueMemorial(THREE, outils, materiaux, { largeur, hauteur, titre = null, entete = null, sections = [],
                                                          taille = null, reflets = null, graine = 3 }) {
  const W = MEMORIAL.W, Hc = Math.round(W * hauteur / largeur);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = Hc;
  const x = canvas.getContext('2d');
  const alea = hasardFuturSimple(graine);
  // le marbre : presque noir, avec des veines grises et quelques fils blancs (discrètes : on lit les noms)
  x.fillStyle = '#0f0e0e'; x.fillRect(0, 0, W, Hc);
  for (let k = 0; k < 40 * Hc / 900; k++) {
    const blanc = k % 6 === 0;
    x.strokeStyle = blanc ? `rgba(230,225,215,${0.04 + 0.05 * alea()})` : `rgba(90,88,86,${0.1 + 0.15 * alea()})`;
    x.lineWidth = blanc ? 0.8 + alea() : 1 + 3 * alea();
    x.beginPath();
    let px = alea() * W, py = alea() * Hc;
    x.moveTo(px, py);
    const angle = alea() * Math.PI;
    for (let s = 0; s < 14; s++) {
      px += Math.cos(angle + (alea() - 0.5) * 1.4) * 60;
      py += Math.sin(angle + (alea() - 0.5) * 1.4) * 60;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  // le cadre gravé
  const or = x.createLinearGradient(0, 0, W, Hc);
  or.addColorStop(0, '#a07a35'); or.addColorStop(0.35, '#e6c67e'); or.addColorStop(0.5, '#c39a4a');
  or.addColorStop(0.7, '#f0d69a'); or.addColorStop(1, '#9a7430');
  const bord = Math.min(26, Hc * 0.08);
  x.strokeStyle = or; x.lineWidth = 6; x.strokeRect(bord, bord, W - 2 * bord, Hc - 2 * bord);
  x.lineWidth = 2; x.strokeRect(bord + 14, bord + 14, W - 2 * bord - 28, Hc - 2 * bord - 28);
  // un texte gravé : une ombre sombre décalée, puis l'or
  const graver = (texte, tx, ty, police, couleur = or) => {
    x.font = police;
    x.fillStyle = 'rgba(0,0,0,0.85)'; x.fillText(texte, tx + 2, ty + 3);
    x.fillStyle = couleur; x.fillText(texte, tx, ty);
  };
  const ornement = (y) => {                                            // un trait, et un losange au milieu
    x.fillStyle = or; x.fillRect(W / 2 - 220, y - 1.5, 440, 3);
    x.save(); x.translate(W / 2, y); x.rotate(Math.PI / 4); x.fillRect(-8, -8, 16, 16); x.restore();
  };
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (titre) {                                                         // le bandeau du titre
    let t = Math.round(Hc * 0.5);
    x.font = `bold ${t}px Georgia, "Times New Roman", serif`;
    while (x.measureText(titre).width > W - 160 && t > 20) { t -= 2; x.font = `bold ${t}px Georgia, "Times New Roman", serif`; }
    graver(titre, W / 2, Hc / 2 + 2, x.font);
  } else {
    if (entete) { graver(entete, W / 2, 104, 'bold 66px Georgia, "Times New Roman", serif'); ornement(160); }
    const t = taille || tailleMemorial([sections], largeur, hauteur);
    const pas = t * MEMORIAL.pas;
    const place = Hc - MEMORIAL.entete - MEMORIAL.marge;
    let y = MEMORIAL.entete + (place - lignesMemorial(sections) * pas) / 2;   // le bloc des noms, au milieu de la place
    sections.forEach(([nomSection, noms, colonnes = 1], i) => {
      if (i > 0) y += 0.6 * pas;
      graver(nomSection.toUpperCase(), W / 2, y + pas / 2, `${Math.round(t * 0.72)}px Georgia, "Times New Roman", serif`, '#d8bd80');
      y += pas;
      const parColonne = Math.ceil(noms.length / colonnes);
      noms.forEach((nom, k) => {
        const c = Math.floor(k / parColonne), r = k % parColonne;
        const cx = colonnes === 1 ? W / 2 : W * (0.29 + 0.42 * c);
        graver(nom, cx, y + (r + 0.5) * pas, `italic ${t}px Georgia, "Times New Roman", serif`);
      });
      y += parColonne * pas;
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  // (peu de reflets : un marbre poli mat, pour bien lire les lettres)
  const face = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55, metalness: 0, envMap: reflets,
                                                envMapIntensity: 0.12, emissive: 0xffffff, emissiveMap: texture,
                                                emissiveIntensity: 0.22, fog: false });
  const cote = materiaux.noir;
  const groupe = new THREE.Group();
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, 0.06), [cote, cote, cote, cote, face, cote]);
  plaque.position.z = 0.03;
  groupe.add(plaque);
  // le cadre de laiton
  const e = 0.07;
  const barres = [
    boiteFuturSimple(THREE, largeur + 2 * e, e, 0.09, 0, hauteur / 2 + e / 2, 0.045),
    boiteFuturSimple(THREE, largeur + 2 * e, e, 0.09, 0, -hauteur / 2 - e / 2, 0.045),
    boiteFuturSimple(THREE, e, hauteur, 0.09, -largeur / 2 - e / 2, 0, 0.045),
    boiteFuturSimple(THREE, e, hauteur, 0.09, largeur / 2 + e / 2, 0, 0.045),
  ];
  groupe.add(new THREE.Mesh(outils.mergeGeometries(barres), materiaux.laiton));
  return groupe;
}

// --- La bibliothèque ---
// L'image des dos de livres d'une étagère : des livres reliés de cuir (bordeaux, vert, bleu nuit, brun, noir),
// de hauteurs un peu différentes, avec des filets et des titres dorés. 1 image = 2 m de livres.
let imageDosLivres = null;
function textureDosLivres(THREE) {
  if (imageDosLivres) return imageDosLivres;
  const W = 1024, Hc = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = Hc;
  const x = canvas.getContext('2d');
  const alea = hasardFuturSimple(11);
  x.fillStyle = '#120c08'; x.fillRect(0, 0, W, Hc);                  // l'ombre, au-dessus des livres plus petits
  const couleurs = ['#5a1a16', '#3f1210', '#1f3a26', '#183024', '#1b2440', '#2c1d12', '#4a3018', '#151212', '#6b4a28', '#3a2a40'];
  let px = 0;
  while (px < W) {
    const l = 14 + Math.floor(alea() * 22), h = Hc * (0.74 + 0.26 * alea());
    const couleur = couleurs[Math.floor(alea() * couleurs.length)];
    const g = x.createLinearGradient(px, 0, px + l, 0);                  // le dos est arrondi : plus clair au milieu
    g.addColorStop(0, '#000'); g.addColorStop(0.15, couleur); g.addColorStop(0.5, couleur);
    g.addColorStop(0.85, couleur); g.addColorStop(1, '#000');
    x.fillStyle = g; x.fillRect(px, Hc - h, l, h);
    x.globalAlpha = 0.18; x.fillStyle = '#fff'; x.fillRect(px + l * 0.4, Hc - h, l * 0.15, h); x.globalAlpha = 1;
    x.fillStyle = '#c9a253';                                             // les filets et le titre dorés
    if (alea() < 0.8) {
      for (const f of [0.1, 0.13, 0.86, 0.89]) x.fillRect(px + 2, Hc - h + h * f, l - 4, 2);
      if (alea() < 0.6) x.fillRect(px + 3, Hc - h + h * 0.3, l - 6, h * 0.12);
    }
    px += l + (alea() < 0.08 ? 3 : 0);
  }
  imageDosLivres = new THREE.CanvasTexture(canvas);
  imageDosLivres.colorSpace = THREE.SRGBColorSpace;
  imageDosLivres.wrapS = THREE.RepeatWrapping;
  imageDosLivres.anisotropy = 8;
  return imageDosLivres;
}

// Une bibliothèque contre un mur : montants, étagères, fond, corniche et socle en bois sombre, des rangées de
// livres sur chaque étagère ; si echelle : une tringle de laiton et une échelle de bibliothèque. Repère : le
// dos contre le mur (z = 0), centrée en x = 0, posée au sol (y = 0), tournée vers les z positifs.
function creerBibliotheque(THREE, outils, materiaux, { largeur, hauteur = 4.4, profondeur = 0.42, echelle = false, graine = 5 }) {
  const { mergeGeometries } = outils;
  const alea = hasardFuturSimple(graine);
  const bois = [], livres = [], laiton = [];
  const ep = 0.05, socle = 0.14;
  const nb = Math.max(1, Math.round(largeur / 1.1));                       // le nombre de travées
  const lt = (largeur - (nb + 1) * ep) / nb;                               // la largeur d'une travée
  // le fond, le socle, la corniche, les montants
  bois.push(boiteFuturSimple(THREE, largeur, hauteur, 0.02, 0, hauteur / 2, 0.01));
  bois.push(boiteFuturSimple(THREE, largeur, socle, profondeur + 0.03, 0, socle / 2, profondeur / 2 + 0.015));
  bois.push(boiteFuturSimple(THREE, largeur + 0.16, 0.08, profondeur + 0.12, 0, hauteur + 0.04, profondeur / 2 + 0.06));
  bois.push(boiteFuturSimple(THREE, largeur + 0.08, 0.14, profondeur + 0.06, 0, hauteur - 0.07, profondeur / 2 + 0.03));
  for (let i = 0; i <= nb; i++) {
    const mx = -largeur / 2 + ep / 2 + i * (lt + ep);
    bois.push(boiteFuturSimple(THREE, ep, hauteur - socle, profondeur, mx, socle + (hauteur - socle) / 2, profondeur / 2));
  }
  // les étagères, et leurs livres
  const etages = Math.round((hauteur - socle - 0.2) / 0.42);
  const hEtage = (hauteur - socle - 0.2) / etages;
  for (let j = 0; j <= etages; j++) {
    const y = socle + j * hEtage;
    for (let i = 0; i < nb; i++) {
      const cx = -largeur / 2 + ep + lt / 2 + i * (lt + ep);
      bois.push(boiteFuturSimple(THREE, lt, 0.03, profondeur - 0.02, cx, y + 0.015, profondeur / 2));
      if (j === etages) continue;
      // une rangée de livres (parfois un peu de vide au bout, parfois une pile couchée)
      const plein = alea() < 0.15 ? 0.7 + 0.2 * alea() : 0.97;
      const l = lt * plein, h = hEtage * (0.72 + 0.12 * alea());
      const geo = boiteFuturSimple(THREE, l, h, 0.25, cx - (lt - l) / 2, y + 0.03 + h / 2, profondeur - 0.15);
      const uv = geo.attributes.uv, u0 = alea() * 4;
      for (let k = 0; k < uv.count; k++) uv.setX(k, u0 + uv.getX(k) * l / 2);
      livres.push(geo);
      if (plein < 0.9) {
        for (let p = 0; p < 3; p++) {
          const pile = boiteFuturSimple(THREE, lt * (1 - plein) * 0.8, 0.045, 0.22, cx + lt / 2 - lt * (1 - plein) / 2, y + 0.055 + p * 0.047, profondeur - 0.15);
          const puv = pile.attributes.uv;
          for (let k = 0; k < puv.count; k++) puv.setXY(k, 0.3 + p * 0.07 + puv.getX(k) * 0.02, 0.5 + puv.getY(k) * 0.05);
          livres.push(pile);
        }
      }
    }
  }
  // la tringle et l'échelle
  if (echelle) {
    laiton.push(new THREE.CylinderGeometry(0.018, 0.018, largeur - 0.2, 10).rotateZ(Math.PI / 2).translate(0, hauteur - 0.55, profondeur + 0.12));
    for (const s of [-1, 1]) laiton.push(boiteFuturSimple(THREE, 0.03, 0.03, 0.14, s * (largeur / 2 - 0.15), hauteur - 0.55, profondeur + 0.05));
    const eX = largeur * 0.18, base = 0.95, haut = hauteur - 0.5;           // l'échelle, penchée contre la tringle
    const angle = Math.atan2(base - 0.12, haut), L = Math.hypot(haut, base - 0.12);
    const montants = [], barreaux = [];
    for (const s of [-1, 1]) montants.push(boiteFuturSimple(THREE, 0.045, L, 0.06, s * 0.22, 0, 0));
    for (let k = 1; k < 14; k++) barreaux.push(boiteFuturSimple(THREE, 0.44, 0.03, 0.05, 0, -L / 2 + k * L / 14, 0));
    for (const g of [...montants, ...barreaux]) {
      g.rotateX(-angle).translate(eX, haut / 2, profondeur + 0.12 + (base - 0.12) / 2);
      bois.push(g);
    }
    laiton.push(new THREE.TorusGeometry(0.05, 0.012, 6, 12).translate(eX - 0.22, haut, profondeur + 0.14));
    laiton.push(new THREE.TorusGeometry(0.05, 0.012, 6, 12).translate(eX + 0.22, haut, profondeur + 0.14));
  }
  const groupe = new THREE.Group();
  groupe.add(new THREE.Mesh(mergeGeometries(bois), materiaux.bois));
  groupe.add(new THREE.Mesh(mergeGeometries(livres), new THREE.MeshStandardMaterial({ map: textureDosLivres(THREE), roughness: 0.7, fog: false })));
  if (laiton.length) groupe.add(new THREE.Mesh(mergeGeometries(laiton), materiaux.laiton));
  return groupe;
}

// La table de lecture : un grand plateau de bois sur quatre pieds tournés, deux lampes de bibliothèque à
// l'abat-jour de verre vert, quelques livres ouverts et en piles. Repère : centrée en (0, 0), au sol.
function creerTableLecture(THREE, outils, materiaux, { longueur = 2.6, largeur = 1.1 } = {}) {
  const { mergeGeometries } = outils;
  const bois = [], laiton = [], vert = [], papier = [], cuir = [];
  bois.push(boiteFuturSimple(THREE, longueur, 0.06, largeur, 0, 0.78, 0));
  bois.push(boiteFuturSimple(THREE, longueur - 0.2, 0.12, largeur - 0.2, 0, 0.69, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    bois.push(new THREE.CylinderGeometry(0.045, 0.035, 0.72, 10).translate(sx * (longueur / 2 - 0.12), 0.36, sz * (largeur / 2 - 0.12)));
  }
  for (const sx of [-1, 1]) {                                            // les deux lampes
    const lx = sx * longueur * 0.28;
    laiton.push(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 16).translate(lx, 0.825, -0.25));
    laiton.push(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8).translate(lx, 0.97, -0.25));
    laiton.push(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8).rotateZ(Math.PI / 2).translate(lx, 1.12, -0.25));
    vert.push(new THREE.CylinderGeometry(0.11, 0.11, 0.4, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(lx, 1.14, -0.25));
  }
  // un livre ouvert devant chaque lampe, et deux piles
  for (const sx of [-1, 1]) {
    for (const s of [-1, 1]) papier.push(boiteFuturSimple(THREE, 0.2, 0.012, 0.28, sx * longueur * 0.28 + s * 0.105, 0.82, 0.12).rotateZ(-s * 0.06));
    cuir.push(boiteFuturSimple(THREE, 0.42, 0.01, 0.3, sx * longueur * 0.28, 0.813, 0.12));
  }
  for (let k = 0; k < 4; k++) cuir.push(boiteFuturSimple(THREE, 0.3 - k * 0.02, 0.05, 0.22 - k * 0.01, 0.05, 0.835 + k * 0.05, -0.28).rotateY(0.1 * k));
  const groupe = new THREE.Group();
  groupe.add(new THREE.Mesh(mergeGeometries(bois), materiaux.bois));
  groupe.add(new THREE.Mesh(mergeGeometries(laiton), materiaux.laiton));
  groupe.add(new THREE.Mesh(mergeGeometries(vert), new THREE.MeshStandardMaterial({ color: 0x1d6b3a, emissive: 0x2c8a4a,
                                                                                  emissiveIntensity: 0.6, roughness: 0.25, side: THREE.DoubleSide })));
  groupe.add(new THREE.Mesh(mergeGeometries(papier), materiaux.papier));
  groupe.add(new THREE.Mesh(mergeGeometries(cuir), materiaux.cuir));
  return { groupe, emprise: [-longueur / 2, longueur / 2, -largeur / 2, largeur / 2] };
}

// La page de titre du grand livre (dessinée), pour le livre ouvert sur son lutrin
function textureLivreSources(THREE) {
  const W = 1024, Hc = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = Hc;
  const x = canvas.getContext('2d');
  for (const [px, sens] of [[0, 1], [W / 2, -1]]) {                    // deux pages, un peu plus sombres vers la reliure
    const g = x.createLinearGradient(px, 0, px + W / 2, 0);
    g.addColorStop(sens > 0 ? 0 : 1, '#efe3c4'); g.addColorStop(sens > 0 ? 0.85 : 0.15, '#e6d6b0');
    g.addColorStop(sens > 0 ? 1 : 0, '#b9a479');
    x.fillStyle = g; x.fillRect(px, 0, W / 2, Hc);
  }
  x.fillStyle = '#4a2f18'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'bold 52px Georgia, "Times New Roman", serif'; x.fillText('BIBLIOGRAPHIE', W * 0.25, Hc * 0.36);
  x.font = 'italic 30px Georgia, "Times New Roman", serif';
  x.fillText('Toutes les sources', W * 0.25, Hc * 0.5); x.fillText('du musée', W * 0.25, Hc * 0.57);
  x.fillStyle = '#8a6a34'; x.fillRect(W * 0.25 - 90, Hc * 0.44, 180, 3);
  x.fillStyle = 'rgba(74,47,24,0.55)';                                  // des lignes d'écriture sur la page de droite
  for (let k = 0; k < 15; k++) x.fillRect(W * 0.58, Hc * 0.16 + k * 31, W * (0.3 - (k % 4 === 3 ? 0.12 : 0)), 5);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Le lutrin du grand livre : un pied de bois tourné, un plateau penché, et le livre ouvert (relié de cuir).
// Repère : au sol, en (0, 0), le lecteur du côté des z positifs. panneau : les pages (pour E).
function creerLutrinLivre(THREE, outils, materiaux) {
  const { mergeGeometries } = outils;
  const groupe = new THREE.Group();
  const bois = [
    boiteFuturSimple(THREE, 0.5, 0.05, 0.4, 0, 0.025, 0),
    new THREE.CylinderGeometry(0.05, 0.07, 1.0, 12).translate(0, 0.55, 0),
  ];
  groupe.add(new THREE.Mesh(mergeGeometries(bois), materiaux.bois));
  const haut = new THREE.Group();                                       // le plateau penché, avec le livre
  haut.position.set(0, 1.08, 0);
  haut.rotation.x = 0.55;                                              // (penché vers le lecteur)
  haut.add(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.03, 0.52), materiaux.bois));
  const couverture = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.03, 0.5), materiaux.cuir);
  couverture.position.y = 0.03;
  haut.add(couverture);
  const pages = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.46),
    new THREE.MeshStandardMaterial({ map: textureLivreSources(THREE), roughness: 0.85, emissive: 0xffffff,
                                     emissiveMap: null, emissiveIntensity: 0 }));
  pages.rotation.x = -Math.PI / 2;
  pages.position.y = 0.05;
  haut.add(pages);
  const tranche = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.025, 0.46), materiaux.papier);
  tranche.position.y = 0.035;
  haut.add(tranche);
  groupe.add(haut);
  return { groupe, panneau: pages, largeur: 0.7, hauteur: 0.46 };
}

// L'image du dessus de l'installation « Et si ? » : la frise du temps, de 1960 à 2100, gravée sur un verre
// sombre ; le passé (avant aujourd'hui) en gris, l'avenir encore en pointillés, et le titre
function textureFriseEtSi(THREE, annee) {
  const W = 1024, Hc = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = Hc;
  const x = canvas.getContext('2d');
  const fond = x.createLinearGradient(0, 0, 0, Hc);
  fond.addColorStop(0, '#141a1c'); fond.addColorStop(1, '#0a0d0e');
  x.fillStyle = fond; x.fillRect(0, 0, W, Hc);
  x.strokeStyle = '#b08a3e'; x.lineWidth = 4; x.strokeRect(14, 14, W - 28, Hc - 28);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#e8cf8f'; x.font = 'bold 96px Georgia, "Times New Roman", serif'; x.fillText('ET SI ?', W / 2, 120);
  x.fillStyle = '#cdbb94'; x.font = 'italic 30px Georgia, "Times New Roman", serif';
  x.fillText('Remonte le temps. Change le futur.', W / 2, 200);
  const g = 90, d = W - 90, versX = (a) => g + (a - 1960) / 140 * (d - g), y = 330;
  x.lineWidth = 6;
  x.strokeStyle = '#7d7a74'; x.beginPath(); x.moveTo(g, y); x.lineTo(versX(annee), y); x.stroke();
  x.strokeStyle = '#c9a253'; x.setLineDash([16, 12]); x.beginPath(); x.moveTo(versX(annee), y); x.lineTo(d, y); x.stroke();
  x.setLineDash([]);
  x.font = '26px Georgia, "Times New Roman", serif';
  for (let a = 1960; a <= 2100; a += 20) {
    x.fillStyle = a < annee ? '#8d8a84' : '#d8bd80';
    x.fillRect(versX(a) - 2, y - 16, 4, 32);
    x.fillText(String(a), versX(a), y + 44);
  }
  x.fillStyle = '#f3e2b0'; x.beginPath(); x.arc(versX(annee), y, 13, 0, Math.PI * 2); x.fill();
  x.font = 'bold 26px Georgia, "Times New Roman", serif'; x.fillText('AUJOURD\'HUI', versX(annee), y - 44);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// L'installation « Et si ? », sous la verrière : un socle octogonal de marbre, une colonne noire et son plateau
// de laiton, et dessus un pupitre de marbre noir en biais (bas devant, haut derrière), où est posée la tablette
// de laiton avec la frise du temps sous un verre. Repère : au sol, en (0, 0), le joueur arrive du côté des z
// positifs. panneau : la frise (pour E).
function creerConsoleEtSi(THREE, outils, materiaux, { annee, reflets = null }) {
  const { mergeGeometries } = outils;
  const groupe = new THREE.Group();
  const pierre = materiaux.marbre || materiaux.noir;
  groupe.add(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.25, 8).rotateY(Math.PI / 8).translate(0, 0.125, 0), pierre));
  groupe.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.75, 8).rotateY(Math.PI / 8).translate(0, 0.62, 0), materiaux.noir));
  const plateau = 1.025;                                                 // le dessus du plateau de laiton
  const laiton = [
    new THREE.CylinderGeometry(0.82, 0.82, 0.05, 8).rotateY(Math.PI / 8).translate(0, 1.0, 0),
    new THREE.TorusGeometry(1.3, 0.025, 6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8).translate(0, 0.25, 0),
  ];
  // Le pupitre en biais : vu de côté, un trapèze (8 cm de haut devant, 60 cm derrière, 76 cm de profondeur) ;
  // sa pente (0,6 radian) est celle de la tablette, qui se pose dessus sans rien traverser
  const P = 0.38, hDevant = 0.08, hDerriere = 0.6, pente = Math.atan2(hDerriere - hDevant, 2 * P);
  const profil = new THREE.Shape();
  profil.moveTo(P, 0); profil.lineTo(P, hDevant); profil.lineTo(-P, hDerriere); profil.lineTo(-P, 0); profil.closePath();
  const pupitre = new THREE.ExtrudeGeometry(profil, { depth: 1.42, bevelEnabled: false });
  pupitre.rotateY(-Math.PI / 2).translate(0.71, plateau, 0);              // (le profil dans le sens z, épais dans le sens x)
  groupe.add(new THREE.Mesh(pupitre, materiaux.noir));
  // un filet de laiton tout autour du bas du pupitre
  laiton.push(boiteFuturSimple(THREE, 1.46, 0.03, 0.8, 0, plateau + 0.015, 0));
  groupe.add(new THREE.Mesh(mergeGeometries(laiton), materiaux.laiton));
  const haut = new THREE.Group();                                       // la tablette, posée sur la pente
  const milieu = plateau + (hDevant + hDerriere) / 2;                   // le milieu de la pente
  haut.position.set(0, milieu + 0.03 * Math.cos(pente), 0.03 * Math.sin(pente));
  haut.rotation.x = pente;
  haut.add(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.74), materiaux.laiton));
  const frise = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.62),
    new THREE.MeshBasicMaterial({ map: textureFriseEtSi(THREE, annee), toneMapped: false, fog: false }));
  frise.rotation.x = -Math.PI / 2;
  frise.position.y = 0.032;
  haut.add(frise);
  const verre = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.62), new THREE.MeshStandardMaterial({
    color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.05, envMap: reflets, envMapIntensity: 1.2, depthWrite: false }));
  verre.rotation.x = -Math.PI / 2;
  verre.position.y = 0.036;
  haut.add(verre);
  groupe.add(haut);
  return { groupe, panneau: frise, largeur: 1.24, hauteur: 0.62 };
}

// =====================================================================
//  L'ÉCRAN « ET SI ? » : LA FRISE ET LES CHOIX
// =====================================================================
// 1. Le passé défile, salle par salle : le bouton « Agir » ne répond plus (« Trop tard ») : c'est irréversible.
// 2. La frise s'arrête sur aujourd'hui (l'année de l'ordinateur) : « Ici, rien n'est encore écrit. »
// 3. Cinq choix, un par grande cause de disparition (celles de l'IPBES, le groupe d'experts de l'ONU sur la
//    biodiversité, 2019) : chaque réponse vaut 0, 1 ou 2.
// 4. Ce que les choix ont changé : pour chaque catastrophe de l'avenir, « Extinction évitée » (2), « Espèce menacée » (1)
//    ou « Espèce éteinte » (0) ; pour les glaciers et Tuvalu, d'autres mots (voir STATUTS_BILAN).
// Un seul essai, comme dans la vraie vie (on peut rejouer depuis le menu).

// Le passé : [période, ce qui est arrivé]
const FRISE_PASSE = [
  ['1960 – 1980', 'Le lion de mer du Japon, le tigre de Java et le lièvre-wallaby disparaissent : chassés, privés de leurs forêts, mangés par des renards et des chats amenés par l\'Homme.'],
  ['1980 – 1990', 'Au Costa Rica et au Panama, le crapaud doré et la grenouille venimeuse splendide s\'éteignent, emportés par une maladie qui voyage avec nous et par un climat qui change.'],
  ['1990 – 2000', 'En 2000, le dernier bouquetin des Pyrénées meurt. L\'albatros de Tristan décline : des souris amenées sur son île mangent ses poussins, et les hameçons des pêcheurs le noient.'],
  ['2000 – 2010', 'Le dauphin du Yangtsé n\'est plus retrouvé (2006). Le phoque moine des Caraïbes est déclaré éteint (2008). La dernière pipistrelle de l\'île Christmas se tait (2009).'],
  ['2010 – 2020', 'Le mélomys de Bramble Cay est le premier mammifère disparu à cause du réchauffement : la mer a noyé son île. Au Svalbard, la pluie d\'hiver gèle et les rennes ne trouvent plus à manger.'],
  ['2020 – aujourd\'hui', 'Les glaciers des Alpes fondent de plus en plus vite. Chaque été bat un record. En France, le grand tétras a disparu des Cévennes, et il ne reste qu\'une cinquantaine de couples de macareux moines aux Sept-Îles.'],
];

// Les cinq choix. reponses : [texte, points (2 : le meilleur, 1 : un début, 0 : rien)] ; explication : après le choix
const DILEMMES_ET_SI = [
  { cle: 'milieux', cause: 'Les milieux détruits', titre: 'La forêt d\'à côté',
    situation: 'Ta commune prévoit de défricher un bois d\'eucalyptus pour un lotissement. C\'est l\'un des derniers sites où niche le méliphage régent. Que fais-tu ?',
    reponses: [
      ['Tu signes la pétition en ligne et tu partages l\'article, sans aller plus loin.', 1],
      ['Tu rejoins l\'association locale : opposition lors de la mise à l\'enquête du projet, contre-proposition de construire sur une friche déjà bétonnée, chantiers de replantation.', 2],
      ['Tu laisses faire : la commune manque de logements, c\'est la priorité.', 0],
    ],
    explication: 'La transformation des terres et des mers est la première cause d\'érosion de la biodiversité (IPBES, 2019). Construire sur des terrains déjà artificialisés plutôt que de défricher protège le méliphage régent ici, comme ailleurs les orangs-outans, les gibbons et les tarsiers dont les forêts reculent.' },
  { cle: 'exploitation', cause: 'La chasse, la pêche et le commerce', titre: 'Dans l\'assiette et dans les cages',
    situation: 'Au supermarché, la sardine la moins chère vient de stocks surexploités : ceux dont dépendent les manchots du Cap. Sur les réseaux sociaux, une vidéo virale montre un loris lent qu\'on chatouille ; des annonces en proposent à la vente.',
    reponses: [
      ['Tu prends le moins cher, et tu partages la vidéo : elle est attendrissante.', 0],
      ['Tu choisis du poisson certifié issu d\'une pêche durable, ou tu t\'en passes ; tu signales les annonces et tu expliques pourquoi ces vidéos nourrissent le trafic.', 2],
      ['Tu manges un peu moins de poisson, sans regarder d\'où il vient.', 1],
    ],
    explication: 'L\'exploitation directe des espèces (pêche, chasse, commerce) est la deuxième cause d\'érosion de la biodiversité. Le manchot du Cap souffre de la raréfaction des sardines et des anchois ; les vidéos virales de loris lents ont fait grimper la demande d\'un commerce illégal, où les animaux ont souvent les dents arrachées avant d\'être vendus.' },
  { cle: 'climat', cause: 'Le climat', titre: 'Le thermostat de la planète',
    situation: 'Pour tes vacances, tu hésites entre un vol low-cost et un train de nuit. Au même moment, ta commune consulte la population sur un plan de mobilité : pistes cyclables, transports publics, moins de places de stationnement.',
    reponses: [
      ['Le train de nuit ; tu participes à la consultation pour soutenir le plan, et le climat fait partie de tes critères aux prochaines votations et élections.', 2],
      ['Le vol : moins cher et plus rapide. Le plan de mobilité, ce n\'est pas ton affaire.', 0],
      ['Le train, mais tu ne t\'impliques pas dans la consultation.', 1],
    ],
    explication: 'Le réchauffement fait fondre les glaciers et monter la mer à Tuvalu. Les choix individuels comptent, mais l\'essentiel des réductions d\'émissions passe par des décisions collectives (énergie, transports, urbanisme) : la participation et le vote en font partie.' },
  { cle: 'pollution', cause: 'Les pollutions', titre: 'Les champs et les pesticides',
    situation: 'Le râle des genêts niche au sol, dans les prairies de fauche. Les fauches précoces et l\'usage intensif de pesticides l\'ont fait disparaître de régions entières. Une exploitation voisine, qui fauche tard et cultive sans pesticides de synthèse, vend ses produits en circuit court.',
    reponses: [
      ['Tu t\'abonnes à ses paniers, et tu soutiens les programmes qui rémunèrent les agriculteurs pour faucher plus tard.', 2],
      ['Tu achètes bio de temps en temps, au supermarché.', 1],
      ['Le prix d\'abord : l\'origine de ce que tu manges ne t\'intéresse pas.', 0],
    ],
    explication: 'Les pesticides et l\'intensification agricole font chuter les populations d\'insectes, puis celles des oiseaux qui s\'en nourrissent. Retarder la fauche de quelques semaines laisse aux poussins du râle le temps de s\'envoler : des programmes agro-environnementaux rémunèrent précisément cet effort.' },
  { cle: 'envahissantes', cause: 'Les espèces envahissantes', titre: 'Les invités indésirables',
    situation: 'Ton voisin ne veut plus de sa tortue de Floride et envisage de la relâcher dans l\'étang communal. En Australie, des renards introduits par l\'Homme pillent les nids de la tortue des marais de l\'Ouest.',
    reponses: [
      ['Tu lui déconseilles de le faire, sans plus.', 1],
      ['Tu trouves l\'idée bonne : elle sera plus libre dans la nature.', 0],
      ['Tu l\'aides à la confier à un centre d\'accueil spécialisé, et tu soutiens les programmes de protection (clôtures contre les renards, élevage et réintroduction).', 2],
    ],
    explication: 'Les espèces exotiques envahissantes sont l\'une des cinq grandes causes d\'extinction : les rats et les serpents de l\'île Christmas, les souris de l\'île de Gough pour l\'albatros de Tristan. En Europe, la tortue de Floride concurrence la cistude d\'Europe : la relâcher, c\'est risquer la même chose ici.' },
];

// L'avenir que racontait le musée : [année, ce qui arrive, le choix dont ça dépend, et pour ce qui n'est pas une espèce
// (les glaciers, Tuvalu) : 'lieu']. Dans le bilan, chaque ligne a son statut (voir STATUTS_BILAN).
const FRISE_AVENIR = [
  [2028, 'Les derniers macareux moines quittent les Sept-Îles', 'pollution'],
  [2030, 'Le grand tétras ne chante plus dans les forêts du Jura et des Vosges', 'milieux'],
  [2035, 'Les manchots du Cap n\'ont plus assez de poissons', 'exploitation'],
  [2038, 'Le râle des genêts ne chante plus dans les prairies', 'pollution'],
  [2040, 'Les derniers glaciers des Alpes reculent jusqu\'aux sommets', 'climat', 'lieu'],
  [2045, 'La forêt du méliphage régent est rasée', 'milieux'],
  [2050, 'Les tortues d\'Australie ne pondent plus que pour les renards', 'envahissantes'],
  [2052, 'Les primates des forêts d\'Indonésie disparaissent', 'milieux'],
  [2054, 'Les derniers fers-de-lance dorés et loris lents finissent dans des cages', 'exploitation'],
  [2058, 'La mer chasse les derniers habitants de Tuvalu', 'climat', 'lieu'],
];
// Les statuts du bilan, selon la réponse au choix dont la ligne dépend : la meilleure (2 points), un début (1), rien (0).
// Pour une espèce, et pour un lieu (les glaciers, Tuvalu).
const STATUTS_BILAN = {
  espece: ['Espèce éteinte', 'Espèce menacée', 'Extinction évitée'],
  lieu: ['Catastrophe réalisée', 'Situation vulnérable, toujours menacée', 'Catastrophe évitée'],
};

// Lance l'écran « Et si ? » dans el (un élément vide, plein écran). annee : celle de l'ordinateur ; finir(points,
// resultats) est appelé à la toute fin (resultats : { cle: points }) ; revenir() : sur la première page, pour revenir
// dans la salle sans commencer (le bouton « Revenir (E) »). Renvoie { surLaPremierePage() }.
function lancerEtSi(el, { annee, finir, revenir = null, son = () => {} }) {
  const aujourdhui = Math.max(2026, Math.min(2049, annee));
  el.innerHTML = `
    <div class="etsi-cadre">
      <div class="etsi-frise"><div class="etsi-passe"></div><div class="etsi-curseur"></div>
        ${[1960, 1980, 2000, 2020, 2040, 2060, 2080, 2100].map((a) =>
          `<span class="etsi-annee" style="left:${(a - 1960) / 140 * 100}%">${a}</span>`).join('')}
        <span class="etsi-auj" style="left:${(aujourdhui - 1960) / 140 * 100}%">Aujourd'hui</span></div>
      <div class="etsi-carte"></div>
    </div>`;
  const carte = el.querySelector('.etsi-carte'), curseur = el.querySelector('.etsi-curseur'), passe = el.querySelector('.etsi-passe');
  const placer = (a) => { curseur.style.left = `${(a - 1960) / 140 * 100}%`; };
  const dessiner = (html) => { carte.innerHTML = html; carte.classList.remove('apparait'); void carte.offsetWidth; carte.classList.add('apparait'); };
  const bouton = (texte, quand, classe = '') => {
    const b = document.createElement('button');
    b.textContent = texte;
    if (classe) b.className = classe;
    b.addEventListener('click', () => { son(); quand(b); });
    return b;
  };
  const resultats = {};
  let etape = 0, premierePage = true;
  passe.style.width = `${(aujourdhui - 1960) / 140 * 100}%`;
  placer(1960);
  // 0. L'introduction
  function intro() {
    dessiner(`<h2>Et si ?</h2><p class="etsi-grand">Nous sommes en 2100. Ce musée raconte comment nous en sommes arrivés là.</p>
              <p>Remonte le fil du temps. Peut-être que tout pouvait encore changer…</p><div class="etsi-boutons"></div>`);
    const boutons = carte.querySelector('.etsi-boutons');
    boutons.append(bouton('Commencer', () => { premierePage = false; passe1(0); }));
    if (revenir) boutons.append(bouton('Revenir (E)', () => revenir()));
  }
  // 1. Le passé : on ne peut plus rien faire
  function passe1(k) {
    if (k >= FRISE_PASSE.length) { aujourdhuiCarte(); return; }
    const [periode, texte] = FRISE_PASSE[k];
    placer(1960 + (k + 0.5) * (aujourdhui - 1960) / FRISE_PASSE.length);
    dessiner(`<div class="etsi-periode gris">${periode}</div><p class="etsi-grand gris">${texte}</p>
              <p class="etsi-trop-tard"></p><div class="etsi-boutons"></div>`);
    const tropTard = carte.querySelector('.etsi-trop-tard');
    carte.querySelector('.etsi-boutons').append(
      bouton('Agir', (b) => { b.classList.add('refuse'); tropTard.textContent = 'Trop tard. Ce qui a disparu ne revient jamais.'; setTimeout(() => b.classList.remove('refuse'), 500); }, 'mort'),
      bouton('Continuer', () => passe1(k + 1)));
  }
  // 2. Aujourd'hui
  function aujourdhuiCarte() {
    placer(aujourdhui);
    dessiner(`<div class="etsi-periode">Aujourd'hui · ${aujourdhui}</div>
              <p class="etsi-grand">Ici, rien n'est encore écrit.</p>
              <p>Cinq choix, un pour chaque grande cause de disparition des espèces. Il n'y a qu'un essai, comme dans la vraie vie.</p>
              <div class="etsi-boutons"></div>`);
    carte.querySelector('.etsi-boutons').append(bouton('Faire mes choix', () => choix(0)));
  }
  // 3. Les choix
  function choix(k) {
    if (k >= DILEMMES_ET_SI.length) { bilan(); return; }
    const d = DILEMMES_ET_SI[k];
    dessiner(`<div class="etsi-periode">Choix ${k + 1} sur ${DILEMMES_ET_SI.length} · ${d.cause}</div>
              <h3>${d.titre}</h3><p>${d.situation}</p><div class="etsi-reponses"></div>`);
    const zone = carte.querySelector('.etsi-reponses');
    for (const [texte, points] of d.reponses) {
      zone.append(bouton(texte, () => {
        resultats[d.cle] = points;
        const mot = points === 2 ? 'Un vrai changement.' : points === 1 ? 'C\'est un début…' : 'Rien ne change.';
        dessiner(`<div class="etsi-periode">${d.cause}</div><h3 class="etsi-verdict v${points}">${mot}</h3>
                  <p>${d.explication}</p><div class="etsi-boutons"></div>`);
        carte.querySelector('.etsi-boutons').append(bouton(k + 1 < DILEMMES_ET_SI.length ? 'Choix suivant' : 'Voir le futur', () => choix(k + 1)));
      }, 'reponse'));
    }
  }
  // 4. Ce que les choix ont changé
  function bilan() {
    placer(2100);
    const lignes = FRISE_AVENIR.map(([a, texte, cle, sorte]) => {
      const p = resultats[cle] || 0;
      const classe = ['arrive', 'sursis', 'evite'][p], statut = STATUTS_BILAN[sorte === 'lieu' ? 'lieu' : 'espece'][p];
      return `<li class="${classe}"><span class="a">${a}</span><span class="t">${texte}</span><span class="e">${statut}</span></li>`;
    }).join('');
    const total = Object.values(resultats).reduce((s, p) => s + p, 0);
    dessiner(`<div class="etsi-periode">Le futur, après tes choix · ${total} / 10</div><ul class="etsi-bilan">${lignes}</ul>
              <div class="etsi-boutons"></div>`);
    carte.querySelector('.etsi-boutons').append(bouton('Et le musée ?', () => finir(total, resultats)));
  }
  intro();
  return { surLaPremierePage: () => premierePage };
}

// =====================================================================
//  LE GRAND LIVRE DES SOURCES (la bibliographie du jeu)
// =====================================================================
// Les photos, les enregistrements et les tableaux cités dans les légendes du jeu sont ajoutés tout seuls
// (index.html les cherche dans MUSEE) ; ici, tout le reste.
const SOURCES_DU_JEU = [
  { titre: 'Les textes et les chiffres', entrees: [
    'Les recherches et les textes des pancartes : Étudiants du cours universitaire intitulé « Education pour l’environnement et le développement durable » numéro 742262 : Lise Dauré, Aurélia Cornu, Ingrid Mesa, Dilara Oymak, Matthieu Calvet et Daniel Costa Da Almeida.',
    'Les deux pierres du souvenir, devant et derrière la machine : Rachel Carson, *Printemps silencieux* (1962), chapitre 1 « Fable pour demain » et chapitre 2 « L’obligation de subir », p. 43 et 47, traduction de Jean-François Gravrand, révisée par Baptiste Lanaspeze, éditions Wildproject, 2020. Extraits abrégés.',
    'Les deux panneaux d’introduction de l’entrée (« Bienvenue au musée du futur compliqué » et « Que faire dans le musée ? ») : créés par les étudiants.',
    'Les citations des couloirs : Rachel Carson, *Printemps silencieux* (1962), traduction de Jean-François Gravrand, révisée par Baptiste Lanaspeze, éditions Wildproject, 2020 ; chapitre 2 « L’obligation de subir », p. 47 (couloir de l’entrée) et p. 48 (couloir de la salle 4 à la salle 5) ; chapitre 8 « Et nul oiseau ne chante », p. 145 et 171 (couloir de la dernière salle ; extraits abrégés).',
    'Le statut des espèces : la Liste rouge de l\'UICN (Union internationale pour la conservation de la nature), iucnredlist.org.',
    'Les cinq grandes causes de disparition : IPBES (Plateforme intergouvernementale sur la biodiversité et les services écosystémiques), Rapport mondial sur la biodiversité, 2019.',
    'Les affiches « Réduction de la diversité des vertébrés » (−17,6 % d\'ici 2100) et « Réduction des habitats naturels » (jusqu\'à −23 % de l\'aire de répartition des espèces d\'ici 2100), dans la dernière salle : créées sur Canva par les étudiants.',
  ] },
  { titre: 'Les sources des pancartes', entrees: [
    'BirdLife International, « State of the World\'s Birds » : https://sowb.birdlife.org/fr',
    'ARTE Radio, « Le chant de l\'extinction » (série) : https://www.arteradio.com/serie/le-chant-de-l-extinction',
    'National Geographic, « Plus de 600 millions d\'oiseaux ont disparu en Europe depuis les années 1980 » : https://www.nationalgeographic.fr/animaux/plus-de-600-millions-doiseaux-ont-disparu-en-europe-depuis-les-annees-1980',
    'Muséum national d\'Histoire naturelle, communiqué de presse sur le bilan de 30 années de comptages des oiseaux en France : https://www.mnhn.fr/fr/communique-de-presse/le-bilan-de-30-annees-de-comptages-des-oiseaux-en-france-inquiete-les',
    'actu.fr, « Le râle des genêts, oiseau au cri emblématique, va bientôt disparaître de France : la LPO lance une alerte » : https://actu.fr/planete/biodiversite/le-rale-du-genets-oiseau-au-cri-emblematique-va-bientot-disparaitre-de-france-la-lpo-lance-une-alerte_64746760.html',
    'Science et Vie, « Cet oiseau menacé d\'extinction a perdu son chant : des scientifiques tentent de le lui réapprendre » : https://www.science-et-vie.com/nature-et-environnement/cet-oiseau-menace-dextinction-a-perdu-son-chant-des-scientifiques-tentent-de-le-lui-reapprendre-229005.html',
    'Science et Vie, « En Afrique du Sud, 62 000 manchots se sont éteints en 10 ans » : https://www.science-et-vie.com/nature-et-environnement/animaux/en-afrique-du-sud-62-000-manchots-se-sont-eteints-en-10-ans-le-vacarme-qui-regnait-sur-les-plages-a-laisse-place-a-un-silence-assourdissant-et-accusateur-220615.html',
    'Afrive, « Afrique du Sud : des mesures renforcées pour sauver les manchots africains de l\'extinction » : https://afrive.info/afrique-du-sud-des-mesures-renforcees-pour-sauver-les-manchots-africains-de-lextinction/',
    'TVR, « Des ornithologues bretons recensent les macareux morts sur les plages » : https://www.tvr.bzh/article/a5eda25-des-centaines-de-macareux-morts-echoues-sur-les-plages',
    'Odyssée de la Terre, sur les oiseaux en voie de disparition et la crise écologique : https://odysseedelaterre.fr/oiseau-voie-disparition-crise-ecologique/',
    'Baleine sous Gravillon, sur les macareux échoués : https://baleinesousgravillon.com/macareux-echoues/',
  ] },
  { titre: 'Les modèles 3D et les matières', entrees: [
    'Poly Haven (polyhaven.com), licence CC0 : les lustres (« Chandelier 01 » et « Chandelier 03 »), les statues de l\'entrée (« Bronze Whale Statue » et « Bronze Ray Statue »), les plantes en pot (« Potted Plant 01 » et « Potted Plant 02 »).',
    'Poly Haven, licence CC0 : le cuir (« Brown Leather »), le bois sombre (« Dark Wood »), le velours (« Velour Velvet »).',
    'ambientCG (ambientcg.com), licence CC0 : le marbre blanc (« Marble 012 »).',
    'Le cadre doré des tableaux : d\'après une photographie.',
    'Tout le reste (le musée, la machine, la forêt, la ville, les eucalyptus, les vitrines, la salle de Tuvalu — son sable, ses cocotiers, sa pirogue, ses murs peints — et l\'île qu\'on voit par sa baie vitrée, la bibliothèque…) est dessiné dans le code du jeu.',
  ] },
  { titre: 'La carte du monde', entrees: [
    'Les contours des continents : Natural Earth (naturalearthdata.com), « ne_50m_land », domaine public.',
  ] },
  { titre: 'Les sons', entrees: [
    'La forêt de 1800 : « Ambience, Forest, Bird Sing, Black Forest Czech Republic », Epidemic Sound.',
    'L\'alarme et la glace qui craque : « Alarms, Buzzer, Emergency » et « Ice, Break, Ice Crack Thin Ice Squishy 01 », Epidemic Sound. L\'eau qui coule : « Water Flow From Metal Pipe 03 », Epidemic Sound.',
    'Le voyage dans la machine et ses portes : Pixabay (pixabay.com, licence Pixabay) : un grondement de vaisseau (audiopapkin), une ambiance de vaisseau et du métal qui gémit (Dragon Studio), un jet de vapeur, une porte de vaisseau qui s\'ouvre et une qui se ferme (Wolff SFX).',
    'La ville de 2100, dehors : « Urban Traffic » (koiroylers) et « Traffic Commotion with Siren and Car Horns » (arunangshubanerjee), Pixabay (licence Pixabay), mélangés ensemble.',
    'Le fond du musée : « Room Tone 1 » (stevebfx), « Old Air Conditioning Unit » et « Museum Ambience » (freesound_community), Pixabay (licence Pixabay), mélangés ensemble.',
    'Les pas (et ceux dans le sable de la salle de Tuvalu), le papier, les leviers, le tic-tac de l\'horloge de l\'entrée : Kenney (kenney.nl), packs « Impact Sounds », « RPG Audio » et « Interface Sounds », licence CC0.',
    'La mer de la salle de Tuvalu : « Mer vagues moyennes et mouettes » (n° 0267), Joseph Sardin, La Sonothèque (lasonotheque.org), libre de droits.',
    'Les grandes portes en bois du musée : « Wooden Door Open 2 » et « Wooden Door Closing » (oxidvideos), Pixabay (licence Pixabay).',
    'Le méliphage régent : xeno-canto, XC659921 (le vrai chant d\'un adulte) et XC661746 (un jeune qui imite un autre oiseau), Liam Murphy, licence CC BY-NC-SA 4.0. La tronçonneuse (audiopapkin) et l\'arbre qui tombe (freesound_community) : Pixabay (licence Pixabay).',
  ] },
  { titre: 'Le moteur du jeu', entrees: [
    'three.js (threejs.org), licence MIT : pour dessiner le musée en 3D dans le navigateur.',
    'Le compteur de visiteurs du menu : GoatCounter (goatcounter.com), des statistiques anonymes, sans cookies.',
  ] },
];

// Ouvre le grand livre dans el : sections [{ titre, entrees: [texte] }] (les mots entre deux * en italique).
// Renvoie { tourner(sens) } ; fermer() est appelé par le bouton « Fermer ».
function ouvrirLivre(el, { sections, fermer, son = () => {} }) {
  const html = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<i>$1</i>')
    .replace(/https?:\/\/[^\s<]*[^\s<.,;:)»]/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);   // (les liens)
  el.innerHTML = `<div class="livre"><div class="livre-page gauche"></div><div class="livre-page droite"></div></div>
                  <div class="livre-commandes"><button class="prec">‹ Page précédente</button><button class="fermer">Fermer (E)</button>
                  <button class="suiv">Page suivante ›</button></div>`;
  const [g, d] = el.querySelectorAll('.livre-page');
  // Les pages : on en remplit une tant que tout y tient (on mesure dans la page de gauche, à sa vraie taille :
  // le livre s'adapte à la taille de l'écran). Un titre de partie ne reste jamais seul en bas d'une page.
  const pages = [[
    '<h3>Bibliographie</h3>',
    '<p class="centre">Toutes les sources du musée :<br>les photos, les textes, les modèles 3D, les sons.</p>',
    '<p class="centre">Un musée doit toujours dire d\'où viennent ses images et ses informations.</p>',
  ]];
  const tient = (contenu) => { g.innerHTML = contenu.join(''); return g.scrollHeight <= g.clientHeight + 1; };
  let page = [];
  for (const s of sections) {
    const titre = `<h4>${html(s.titre)}</h4>`;
    s.entrees.forEach((t, i) => {
      const bout = `<p>${html(t)}</p>`;
      const avec = i === 0 ? [titre, bout] : [bout];
      if (tient([...page, ...avec])) { page.push(...avec); return; }
      if (page.length) pages.push(page);
      page = i === 0 ? [titre, bout] : [`<h4>${html(s.titre)} (suite)</h4>`, bout];
    });
  }
  if (page.length) pages.push(page);
  let k = 0;                                          // la page de gauche (toujours paire)
  const montrer = () => {
    g.innerHTML = (pages[k] || []).join('') + `<div class="livre-numero">${k + 1}</div>`;
    d.innerHTML = (pages[k + 1] || []).join('') + (pages[k + 1] ? `<div class="livre-numero">${k + 2}</div>` : '');
    el.querySelector('.prec').disabled = k === 0;
    el.querySelector('.suiv').disabled = k + 2 >= pages.length;
  };
  const tourner = (sens) => {
    const nouveau = Math.max(0, Math.min(pages.length - 1 - ((pages.length - 1) % 2), k + 2 * sens));
    if (nouveau !== k) { k = nouveau; son(); montrer(); }
  };
  el.querySelector('.prec').addEventListener('click', () => tourner(-1));
  el.querySelector('.suiv').addEventListener('click', () => tourner(1));
  el.querySelector('.fermer').addEventListener('click', () => fermer());
  montrer();
  return { tourner };
}

// =====================================================================
//  LE PANNEAU DES CINQ GRANDES CAUSES (mur de droite de la dernière salle)
// =====================================================================
// Une grande affiche de musée (papier crème, dans un cadre de chêne) : les cinq grandes causes de disparition des
// espèces retenues par l'IPBES (2019), chacune avec les animaux de la visite qu'elle a touchés, et ce qu'on peut
// faire. On la regarde de près avec E.
const CINQ_CAUSES = [
  { titre: 'Les milieux détruits', couleur: '#4f7a3a', icone: 'souche',
    quoi: 'Forêts rasées, zones humides asséchées, villes et champs qui s\'étendent.',
    animaux: ['Tigre de Java', 'Grand tétras', 'Méliphage régent', 'Primates d\'Indonésie', 'Caméléon nain d\'Eshowe', 'Liolaemus de Lutz'],
    gestes: ['S\'engager localement pour les milieux naturels : associations, oppositions, votations.', 'Choisir bois, papier et huile de palme certifiés, ou s\'en passer.'] },
  { titre: 'La chasse, la pêche et le commerce', couleur: '#2f5f86', icone: 'poisson',
    quoi: 'Trop d\'animaux tués, pêchés ou capturés pour être vendus.',
    animaux: ['Lion de mer du Japon', 'Phoque moine des Caraïbes', 'Bouquetin des Pyrénées', 'Manchot du Cap', 'Dauphin du Yangtsé', 'Loris lent', 'Fer-de-lance doré'],
    gestes: ['Moins de poisson, et seulement issu d\'une pêche certifiée durable.', 'Refuser tout produit tiré d\'animaux sauvages, et ne pas relayer les vidéos qui en font la promotion.'] },
  { titre: 'Le climat qui change', couleur: '#b4532a', icone: 'thermometre',
    quoi: 'Chaleur, sécheresses, tempêtes, mer qui monte, glace qui fond.',
    animaux: ['Mélomys de Bramble Cay', 'Renne du Svalbard', 'Crapaud doré', 'Glaciers des Alpes', 'Tuvalu', 'Tortue des marais de l\'Ouest'],
    gestes: ['Privilégier le train et les transports publics, limiter l\'avion.', 'Réduire sa consommation d\'énergie, et peser sur les décisions collectives : votations, élections, consultations.'] },
  { titre: 'Les pollutions', couleur: '#5e4f73', icone: 'goutte',
    quoi: 'Pesticides, plastiques, marées noires, eaux sales.',
    animaux: ['Dauphin du Yangtsé', 'Macareux moine', 'Râle des genêts', 'Manchot du Cap'],
    gestes: ['Réduire le plastique à usage unique, et trier correctement.', 'Soutenir une agriculture sans pesticides de synthèse : circuits courts, labels.'] },
  { titre: 'Les espèces envahissantes', couleur: '#8a6a2a', icone: 'fleche',
    quoi: 'Rats, renards, chats, serpents, maladies, amenés par l\'Homme là où ils n\'avaient jamais vécu.',
    animaux: ['Pipistrelle de l\'île Christmas', 'Albatros de Tristan', 'Lièvre-wallaby', 'Grenouille venimeuse splendide', 'Tortues d\'Australie'],
    gestes: ['Ne jamais relâcher un animal ni planter une espèce exotique dans la nature.', 'Ne rien rapporter de vivant de ses voyages : plantes, graines, animaux.'] },
];

// L'image de l'affiche (un dataURL, pour creerCadreModerne). Proportions : 2400 × 1448.
function imageCinqCauses() {
  const W = 2400, Hc = 1448;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = Hc;
  const x = canvas.getContext('2d');
  const fond = x.createLinearGradient(0, 0, 0, Hc);
  fond.addColorStop(0, '#f3ead6'); fond.addColorStop(1, '#e9dcc0');
  x.fillStyle = fond; x.fillRect(0, 0, W, Hc);
  x.strokeStyle = '#8a6a34'; x.lineWidth = 6; x.strokeRect(30, 30, W - 60, Hc - 60);
  x.lineWidth = 2; x.strokeRect(46, 46, W - 92, Hc - 92);
  const serif = (taille, style = '') => `${style} ${taille}px Georgia, "Times New Roman", serif`;
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillStyle = '#3b2714'; x.font = serif(76, 'bold');
  x.fillText('LES CINQ GRANDES CAUSES DE DISPARITION DES ESPÈCES', W / 2, 150, W - 160);
  x.fillStyle = '#6b5537'; x.font = serif(38, 'italic');
  x.fillText('Toutes viennent des activités humaines · d\'après l\'IPBES, les experts de l\'ONU sur la biodiversité (2019)', W / 2, 212, W - 160);
  // un texte coupé en lignes de largeur l ; renvoie la hauteur utilisée
  let dessiner = true;                               // (false : on mesure seulement)
  const ecrire = (texte, cx, y, l, police, couleur, pas) => {
    x.font = police; x.fillStyle = couleur;
    const mots = texte.split(' ');
    let ligne = '', n = 0;
    for (const mot of mots) {
      const essai = ligne ? ligne + ' ' + mot : mot;
      if (x.measureText(essai).width > l && ligne) { if (dessiner) x.fillText(ligne, cx, y + n * pas); n++; ligne = mot; } else ligne = essai;
    }
    if (ligne) { if (dessiner) x.fillText(ligne, cx, y + n * pas); n++; }
    return n * pas;
  };
  // les petites images, dessinées dans un rond de couleur
  const icone = (nom, cx, cy, r, couleur) => {
    x.fillStyle = couleur; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#f3ead6'; x.fillStyle = '#f3ead6'; x.lineWidth = 8; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath();
    if (nom === 'souche') {                                            // une souche coupée
      x.moveTo(cx - 34, cy + 40); x.lineTo(cx - 28, cy - 14); x.moveTo(cx + 34, cy + 40); x.lineTo(cx + 28, cy - 14);
      x.moveTo(cx - 52, cy + 42); x.lineTo(cx + 52, cy + 42); x.stroke();
      x.beginPath(); x.ellipse(cx, cy - 16, 30, 12, 0, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.ellipse(cx, cy - 16, 13, 5, 0, 0, Math.PI * 2); x.stroke();
    } else if (nom === 'poisson') {                                    // un poisson et un hameçon
      x.ellipse(cx - 6, cy + 8, 38, 20, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.moveTo(cx + 28, cy + 8); x.lineTo(cx + 54, cy - 10); x.lineTo(cx + 54, cy + 26); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(cx - 20, cy - 60); x.lineTo(cx - 20, cy - 24); x.arc(cx - 30, cy - 24, 10, 0, Math.PI); x.stroke();
    } else if (nom === 'thermometre') {                                // un thermomètre
      x.moveTo(cx, cy - 50); x.lineTo(cx, cy + 18); x.lineWidth = 22; x.stroke();
      x.beginPath(); x.arc(cx, cy + 34, 22, 0, Math.PI * 2); x.fill();
      x.lineWidth = 6; for (const dy of [-38, -22, -6]) { x.beginPath(); x.moveTo(cx + 18, cy + dy); x.lineTo(cx + 32, cy + dy); x.stroke(); }
    } else if (nom === 'goutte') {                                     // une goutte (de pétrole, de pesticide)
      x.moveTo(cx, cy - 52); x.bezierCurveTo(cx + 18, cy - 20, cx + 38, cy, cx + 38, cy + 18);
      x.arc(cx, cy + 18, 38, 0, Math.PI); x.bezierCurveTo(cx - 38, cy, cx - 18, cy - 20, cx, cy - 52); x.fill();
    } else {                                                           // une flèche qui arrive sur une île
      x.ellipse(cx + 14, cy + 30, 40, 16, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.moveTo(cx - 56, cy - 40); x.lineTo(cx + 2, cy + 4); x.stroke();
      x.beginPath(); x.moveTo(cx + 8, cy + 10); x.lineTo(cx - 24, cy + 2); x.lineTo(cx - 2, cy - 22); x.closePath(); x.fill();
    }
    x.lineCap = 'butt';
  };
  const nb = CINQ_CAUSES.length, marge = 90, l = (W - 2 * marge) / nb;
  // une colonne, avec la taille des lettres multipliée par k ; renvoie le bas de son texte
  const colonne = (c, i, k) => {
    const cx = marge + l * (i + 0.5), lt = l - 60, haut = 504;
    let y = haut;
    y += ecrire(c.titre, cx, y, lt, serif(Math.round(48 * k), 'bold'), c.couleur, 54 * k) + 6;
    y += ecrire(c.quoi, cx, y, lt, serif(Math.round(32 * k), 'italic'), '#4a3a28', 39 * k) + 28 * k;
    if (dessiner) { x.font = serif(Math.round(29 * k), 'bold'); x.fillStyle = '#6b5537'; x.fillText('DANS CE MUSÉE', cx, y); }
    y += 46 * k;
    for (const a of c.animaux) y += ecrire(a, cx, y, lt, serif(Math.round(33 * k)), '#2e2318', 40 * k);
    y += 28 * k;
    if (dessiner) { x.font = serif(Math.round(29 * k), 'bold'); x.fillStyle = '#6b5537'; x.fillText('CE QUE JE PEUX FAIRE', cx, y); }
    y += 46 * k;
    for (const g of c.gestes) y += ecrire('• ' + g, cx, y, lt, serif(Math.round(32 * k)), '#2e2318', 40 * k) + 12 * k;
    return y;
  };
  // la taille des lettres : la plus grande qui fait tenir la plus longue colonne au-dessus de la phrase du bas
  const bas = Hc - 150;
  let k = 1.15;
  dessiner = false;
  while (k > 0.6 && Math.max(...CINQ_CAUSES.map((c, i) => colonne(c, i, k))) > bas) k -= 0.03;
  dessiner = true;
  CINQ_CAUSES.forEach((c, i) => {
    if (i > 0) { x.fillStyle = 'rgba(138,106,52,0.45)'; x.fillRect(marge + l * i - 1, 290, 2, Hc - 420); }
    icone(c.icone, marge + l * (i + 0.5), 368, 78, c.couleur);
    colonne(c, i, k);
  });
  x.fillStyle = '#6b5537'; x.font = serif(32, 'italic');
  x.fillText('Ces causes s\'additionnent : la plupart des espèces de ce musée en ont subi plusieurs à la fois.', W / 2, Hc - 78, W - 180);
  return canvas.toDataURL('image/png');
}

// =====================================================================
//  LE GRAND TAPIS ROND (au centre de la dernière salle, sous l'installation « Et si ? »)
// =====================================================================
// Un tapis de laine, dans les couleurs du musée : un champ bordeaux, une large bordure vert sombre semée de motifs
// d'or, des feuilles d'or en couronne, un anneau vert autour du socle ; une petite tranche et une frange claire.
// Repère : posé au sol, centré en (0, 0). Tout dessiné dans le code.
function creerTapisRond(THREE, { rayon = 4.3 } = {}) {
  const T = 1024, c = T / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = T;
  const x = canvas.getContext('2d');
  const alea = hasardFuturSimple(21);
  const R = (f) => f * (c - 4);                                         // une fraction du rayon, en pixels
  const disque = (f, couleur) => { x.fillStyle = couleur; x.beginPath(); x.arc(c, c, R(f), 0, Math.PI * 2); x.fill(); };
  const cercle = (f, couleur, l) => { x.strokeStyle = couleur; x.lineWidth = l; x.beginPath(); x.arc(c, c, R(f), 0, Math.PI * 2); x.stroke(); };
  // (des couleurs éteintes, comme une vieille laine, avec quelques touches de noir)
  const or = '#9a8457', orClair = '#b3a27c', vert = '#2b3a31', bordeaux = '#4f2725', noir = '#161413';
  disque(1.0, '#d3c9b2');                                               // la frange
  disque(0.975, vert);                                                  // la bordure
  disque(0.84, bordeaux);                                               // le champ
  disque(0.42, vert);                                                   // l'anneau autour du socle
  disque(0.33, noir);                                                   // le centre (sous le socle)
  for (const [f, l] of [[0.975, 5], [0.955, 3], [0.86, 3], [0.84, 6], [0.42, 6], [0.40, 3], [0.33, 4]]) cercle(f, or, l);
  for (const [f, l] of [[0.965, 4], [0.85, 4], [0.41, 4]]) cercle(f, noir, l);   // de fins filets noirs
  // la bordure : des losanges d'or et de petites fleurs, en alternance
  const nb = 56;
  for (let k = 0; k < nb; k++) {
    const a = k / nb * Math.PI * 2, r = R(0.9075);
    x.save(); x.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); x.rotate(a);
    if (k % 2 === 0) {                                                  // (un losange sur deux est noir)
      x.fillStyle = k % 4 === 0 ? noir : or; x.beginPath(); x.moveTo(-16, 0); x.lineTo(0, -10); x.lineTo(16, 0); x.lineTo(0, 10); x.closePath(); x.fill();
      x.fillStyle = k % 4 === 0 ? '#d3c9b2' : vert; x.beginPath(); x.arc(0, 0, 3.5, 0, Math.PI * 2); x.fill();
    } else {
      x.fillStyle = orClair; for (let p = 0; p < 4; p++) { x.beginPath(); x.ellipse(0, 0, 9, 3.5, p * Math.PI / 4, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#6a2b28'; x.beginPath(); x.arc(0, 0, 3, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  }
  // le champ : une couronne de feuilles d'or, et un rang de petits points
  const feuilles = 28;
  for (let k = 0; k < feuilles; k++) {
    const a = k / feuilles * Math.PI * 2, r = R(0.66);
    x.save(); x.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); x.rotate(a + Math.PI / 2);
    x.fillStyle = or;
    x.beginPath(); x.moveTo(0, -38); x.bezierCurveTo(18, -16, 18, 16, 0, 38); x.bezierCurveTo(-18, 16, -18, -16, 0, -38); x.fill();
    x.strokeStyle = noir; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -30); x.lineTo(0, 30); x.stroke();
    x.restore();
    const b = a + Math.PI / feuilles;
    x.fillStyle = orClair; x.beginPath(); x.arc(c + Math.cos(b) * R(0.66), c + Math.sin(b) * R(0.66), 5, 0, Math.PI * 2); x.fill();
  }
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * Math.PI * 2;
    x.fillStyle = noir; x.beginPath(); x.arc(c + Math.cos(a) * R(0.5), c + Math.sin(a) * R(0.5), 3.4, 0, Math.PI * 2); x.fill();
    x.fillStyle = or; x.beginPath(); x.arc(c + Math.cos(a) * R(0.79), c + Math.sin(a) * R(0.79), 2.6, 0, Math.PI * 2); x.fill();
  }
  // la laine : de tout petits points plus clairs et plus sombres
  for (let k = 0; k < 26000; k++) {
    x.fillStyle = alea() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,240,210,0.06)';
    x.fillRect(alea() * T, alea() * T, 2, 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const laine = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.96, metalness: 0, fog: false,
                                                 polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const groupe = new THREE.Group();
  const dessus = new THREE.Mesh(new THREE.CircleGeometry(rayon, 96).rotateX(-Math.PI / 2), laine);
  dessus.position.y = 0.014;
  groupe.add(dessus);
  const tranche = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, 0.014, 96, 1, true),
                                 new THREE.MeshStandardMaterial({ color: 0xbdb29a, roughness: 0.95, fog: false }));
  tranche.position.y = 0.007;
  groupe.add(tranche);
  return groupe;
}
