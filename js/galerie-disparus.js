// =====================================================================
//  LA GALERIE DES DISPARUS (salle 2050 – 2060)
// =====================================================================
// Une salle plus sombre, coupée en deux galeries par une cimaise : les primates d'Indonésie et les reptiles.
// Les animaux sont des portraits dans des cadres dorés, éclairés chacun par une lampe de tableau en laiton.
// Leurs photos sont en noir et blanc, comme de vieilles photos d'archives ; quand on s'approche, la couleur
// revient doucement (ils ne vivent plus que dans nos souvenirs). Au fond, un tableau qui bouge : Tuvalu.
// Tout est très léger (aucune vraie lumière en plus : seuls les deux tableaux les plus proches ont un vrai
// projecteur).
//
// rendreSouvenir(materiau) : la photo (MeshBasicMaterial) passe en noir et blanc ; renvoie { value } : de 0
//   (noir et blanc) à 1 (en couleur).
// creerLampeTableau(THREE, materiaux, largeurCadre, hauteurCadre) : la lampe en laiton au-dessus du cadre.
//   Repère : le bas du cadre en (0, 0, 0), le mur en z = 0, la salle vers les z positifs. Renvoie { groupe }.
// creerRubanDeuil(THREE, largeurPhoto, hauteurPhoto) : un ruban noir en travers du coin en haut à gauche de la
//   photo.
// creerDrapesDeuil(THREE, outils, options) : les drapés noirs tout en haut des murs (voir plus bas).
// creerTableauTuvalu(THREE, { largeur, hauteur, largeurCadre, imageCadre, reflets }) : le tableau qui bouge (voir
//   plus bas). Renvoie { groupe, largeur, hauteur, animer(dt), couper(groupeParent) }.

function rendreSouvenir(materiau) {
  const couleur = { value: 0 };
  materiau.onBeforeCompile = (shader) => {
    shader.uniforms.couleurSouvenir = couleur;
    shader.fragmentShader = 'uniform float couleurSouvenir;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      {
        // un noir et blanc un peu chaud, comme une vieille photo, et un peu plus terne
        float gris = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 ancien = vec3(gris) * vec3(1.03, 0.98, 0.9) * 0.9;
        diffuseColor.rgb = mix(ancien, diffuseColor.rgb, couleurSouvenir);
      }`);
  };
  materiau.customProgramCacheKey = () => 'souvenir';
  materiau.needsUpdate = true;
  return couleur;
}

// Une lampe de tableau en laiton, au-dessus du cadre
function creerLampeTableau(THREE, materiaux, largeurCadre, hauteurCadre) {
  const groupe = new THREE.Group();
  const yLampe = hauteurCadre + 0.2;
  const longueur = Math.min(0.9, largeurCadre * 0.55);
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, longueur, 16).rotateZ(Math.PI / 2), materiaux.laiton);
  barre.position.set(0, yLampe, 0.26);
  const bouts = [-1, 1].map((s) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), materiaux.laiton);
    b.position.set(s * longueur / 2, yLampe, 0.26);
    return b;
  });
  // la fente qui éclaire, sous la barre
  const fente = new THREE.Mesh(new THREE.BoxGeometry(longueur * 0.92, 0.012, 0.03), materiaux.ampoule);
  fente.position.set(0, yLampe - 0.03, 0.27);
  // le bras qui la tient, accroché au mur au-dessus du cadre
  const bras = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.3, 8).rotateX(Math.PI / 2 - 0.35), materiaux.laiton);
  bras.position.set(0, yLampe + 0.05, 0.13);
  const socle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.02), materiaux.laiton);
  socle.position.set(0, yLampe + 0.1, 0.01);
  groupe.add(barre, ...bouts, fente, bras, socle);
  // (Plus de lumière peinte sur le mur : elle faisait un halo rectangulaire autour du cadre, Raph l'a fait
  // enlever. Les deux tableaux les plus proches ont leur vrai projecteur.)
  return { groupe, halo: null };
}

// Les drapés de deuil, tout en haut des murs de la salle (au-dessus des plaques et des bannières) : tout le
// long des murs, un lambrequin (une bande de tissu noir plissé) ; dessous, des guirlandes qui pendent, avec
// leurs plis ; là où deux guirlandes se rejoignent, une rosette et un petit pan ; dans chaque coin, un grand
// pan qui tombe. options : { xG, xD, zE, zF (les faces des murs), haut (où tout est accroché), creux
// (combien les guirlandes pendent au milieu), largeur (d'une guirlande), reflets }. Tout est réuni en un
// seul objet (léger).
function creerDrapesDeuil(THREE, outils, { xG, xD, zE, zF, haut = 7.9, creux = 0.85, largeur = 2.2, reflets = null } = {}) {
  const { mergeGeometries } = outils;
  // le tissu : noir, un peu satiné, avec des plis plus clairs et plus sombres
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const x = canvas.getContext('2d');
  x.fillStyle = '#16161a'; x.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 22; k++) {
    const px = k * 256 / 22 + Math.sin(k * 7.3) * 3, l = 4 + (k % 3) * 3;
    const gr = x.createLinearGradient(px - l, 0, px + l, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${0.05 + 0.04 * (k % 2)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(px - l, 0, 2 * l, 128);
  }
  const ombre = x.createLinearGradient(0, 0, 0, 128);
  ombre.addColorStop(0, 'rgba(0,0,0,0.35)'); ombre.addColorStop(0.3, 'rgba(0,0,0,0)'); ombre.addColorStop(1, 'rgba(0,0,0,0.25)');
  x.fillStyle = ombre; x.fillRect(0, 0, 256, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  const materiau = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55, metalness: 0, envMap: reflets,
                                                    envMapIntensity: 0.35, side: THREE.DoubleSide, fog: false });
  const morceaux = [];
  // Un morceau de tissu, fait d'une grille de C × R carreaux : point(u, v) donne [le long du mur, la hauteur,
  // l'écart au mur] pour u et v entre 0 et 1 (v = 0 : en haut) ; le mur commence en (ax, az), va dans la
  // direction (dx, dz), et la salle est du côté (nx, nz)
  function tissu(C, R, ax, az, dx, dz, nx, nz, point, uLargeur = 1) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= C; i++) {
      for (let j = 0; j <= R; j++) {
        const [le, y, avance] = point(i / C, j / R);
        pos.push(ax + dx * le + nx * avance, y, az + dz * le + nz * avance);
        uv.push(i / C * uLargeur, 1 - j / R);
      }
    }
    for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) {
      const a = i * (R + 1) + j, b = a + R + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    morceaux.push(g);
  }
  const hLambrequin = 0.5, devantLambrequin = 0.34;
  // Le lambrequin : tout le long du mur, devant le haut des guirlandes, plissé (un pli tous les 20 cm), le bas
  // découpé en festons (un tous les 55 cm)
  function lambrequin(ax, az, dx, dz, nx, nz, L) {
    const C = Math.round(L / 0.04);
    tissu(C, 2, ax, az, dx, dz, nx, nz, (u, v) => {
      const le = u * L, pli = 0.036 * Math.sin(le / 0.2 * 2 * Math.PI);
      const bas = hLambrequin - 0.07 + 0.07 * Math.abs(Math.sin(Math.PI * le / 0.55));
      return [le, haut + 0.04 - v * bas, devantLambrequin + pli + 0.02 * v];
    }, L / 0.9);
  }
  // Une guirlande : de le1 à le2 le long du mur ; elle part de derrière le lambrequin et pend au milieu
  function guirlande(ax, az, dx, dz, nx, nz, le1, le2) {
    tissu(26, 9, ax, az, dx, dz, nx, nz, (u, v) => {
      const s = Math.sin(Math.PI * u);
      const chute = 0.28 + creux * Math.pow(s, 0.9);                   // elle pend au milieu
      const pli = 0.03 * Math.sin(u * Math.PI * 11) * v;               // les plis
      const avance = 0.05 + (0.04 + 0.2 * s) * Math.sin(Math.PI * v / 2) + pli;   // elle s'écarte du mur
      return [le1 + (le2 - le1) * u, haut - 0.25 - v * chute, avance];
    }, 1.4);
  }
  // Là où deux guirlandes se rejoignent : une rosette sur le lambrequin, et un petit pan qui pend dessous
  function rosette(ax, az, dx, dz, nx, nz, le) {
    const px = ax + dx * le, pz = az + dz * le, angle = Math.atan2(nx, nz);
    const y = haut + 0.04 - hLambrequin * 0.5, avance = devantLambrequin + 0.06;
    for (let k = 0; k < 6; k++) {                                       // six pétales autour du centre
      const a = k / 6 * 2 * Math.PI + 0.3;
      const petale = new THREE.SphereGeometry(0.09, 8, 5).scale(1.25, 0.8, 0.45);
      petale.rotateZ(a).translate(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
      petale.rotateY(angle).translate(px + nx * avance, y, pz + nz * avance);
      morceaux.push(petale);
    }
    const centre = new THREE.SphereGeometry(0.075, 10, 6).scale(1, 1, 0.7);
    centre.rotateY(angle).translate(px + nx * (avance + 0.03), y, pz + nz * (avance + 0.03));
    morceaux.push(centre);
    tissu(8, 10, ax, az, dx, dz, nx, nz, (u, v) => {
      const bas = 1.05 - 0.3 * Math.abs(u - 0.5) * 2;                  // le bas en pointe
      return [le + (u - 0.5) * 0.3, y - v * bas, avance - 0.04 + 0.03 * Math.sin(u * Math.PI * 3)];
    }, 0.35);
  }
  // Le grand pan d'un coin (le long du mur, en partant du coin), derrière le lambrequin
  function pan(ax, az, dx, dz, nx, nz) {
    tissu(14, 14, ax, az, dx, dz, nx, nz, (u, v) => {
      const bas = 3.6 * (0.72 + 0.28 * u);                              // le bas coupé en biais
      return [u * 0.75, haut - 0.1 - v * bas, 0.08 + 0.045 * Math.sin(u * Math.PI * 7) + 0.06 * v];
    }, 0.75);
  }
  // Les quatre murs : [départ, arrivée, direction vers la salle]
  const murs = [
    [[xG, zE], [xG, zF], [1, 0]], [[xD, zF], [xD, zE], [-1, 0]],
    [[xD, zE], [xG, zE], [0, -1]], [[xG, zF], [xD, zF], [0, 1]],
  ];
  for (const [[ax, az], [bx, bz], [nx, nz]] of murs) {
    const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    const n = Math.max(1, Math.round(L / largeur));
    lambrequin(ax, az, dx, dz, nx, nz, L);
    for (let k = 0; k < n; k++) {
      guirlande(ax, az, dx, dz, nx, nz, L * k / n, L * (k + 1) / n);
      if (k > 0) rosette(ax, az, dx, dz, nx, nz, L * k / n);
    }
    pan(ax, az, dx, dz, nx, nz);                                         // le pan du coin où le mur commence
  }
  return new THREE.Mesh(mergeGeometries(morceaux), materiau);
}

// Un ruban de deuil noir, en travers du coin en haut à gauche de la photo (posé sur la photo, sous le cadre,
// comme sur un portrait de souvenir) : un ruban de satin, avec son reflet et sa petite ombre.
// Repère : comme la photo d'un tableau (le bas de la photo en y = 0, son milieu en x = 0).
let imageRubanDeuil = null;
function creerRubanDeuil(THREE, largeurPhoto, hauteurPhoto) {
  if (!imageRubanDeuil) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const x = canvas.getContext('2d');
    const bande = (a, b) => { x.beginPath(); x.moveTo(0, a); x.lineTo(a, 0); x.lineTo(b, 0); x.lineTo(0, b); x.closePath(); };
    x.fillStyle = 'rgba(0,0,0,0.35)';            // l'ombre, un peu plus bas
    x.save(); x.translate(3, 6); bande(64, 168); x.fill(); x.restore();
    const satin = x.createLinearGradient(0, 0, 190, 190);
    satin.addColorStop(0, '#050505'); satin.addColorStop(0.42, '#1c1c1e'); satin.addColorStop(0.5, '#3a3a3e');
    satin.addColorStop(0.58, '#18181a'); satin.addColorStop(1, '#060606');
    x.fillStyle = satin; bande(62, 162); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 2;    // les bords du ruban
    x.beginPath(); x.moveTo(0, 64); x.lineTo(64, 0); x.moveTo(0, 160); x.lineTo(160, 0); x.stroke();
    imageRubanDeuil = new THREE.CanvasTexture(canvas);
    imageRubanDeuil.colorSpace = THREE.SRGBColorSpace;
  }
  const s = Math.min(0.38, 0.4 * Math.min(largeurPhoto, hauteurPhoto));
  const ruban = new THREE.Mesh(new THREE.PlaneGeometry(s, s),
    new THREE.MeshBasicMaterial({ map: imageRubanDeuil, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  ruban.position.set(-largeurPhoto / 2 + s / 2, hauteurPhoto - s / 2, 0.043);
  return ruban;
}

// La plaque de deuil, sous le cadre (entre le cadre et la légende) : une plaque noire, bordée d'or, avec
// l'année de disparition gravée en lettres d'or, et dessous, en petit, que c'est une année imaginée par le
// musée. Centrée en x = 0, son haut en y = 0, contre le mur (z = 0). Renvoie { groupe, hauteur, face } (face :
// le matériau de la face avant, pour la tamiser).
function creerPlaqueDisparition(THREE, annee, { largeur = 0.56 } = {}) {
  const W = 512, Hc = 160, hauteur = largeur * Hc / W;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = Hc;
  const x = canvas.getContext('2d');
  const fond = x.createLinearGradient(0, 0, 0, Hc);
  fond.addColorStop(0, '#1d1b1a'); fond.addColorStop(0.5, '#0e0d0d'); fond.addColorStop(1, '#151313');
  x.fillStyle = fond; x.fillRect(0, 0, W, Hc);
  const or = x.createLinearGradient(0, 0, W, Hc);
  or.addColorStop(0, '#a8823c'); or.addColorStop(0.45, '#e2c27a'); or.addColorStop(0.55, '#c9a253'); or.addColorStop(1, '#8f6c2e');
  x.strokeStyle = or; x.lineWidth = 5; x.strokeRect(9, 9, W - 18, Hc - 18);
  x.lineWidth = 1.5; x.strokeRect(17, 17, W - 34, Hc - 34);
  x.fillStyle = or; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'bold 54px Georgia, "Times New Roman", serif';
  x.fillText('Disparition : ' + annee, W / 2, 62, W - 60);
  x.fillStyle = '#e8d6a8';
  x.font = 'italic 34px Georgia, "Times New Roman", serif';
  x.fillText('année imaginée par le musée', W / 2, 115, W - 60);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const bord = new THREE.MeshStandardMaterial({ color: 0x141212, roughness: 0.5 });
  const face = new THREE.MeshBasicMaterial({ map: texture, color: 0x999999, toneMapped: false, fog: false });
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, 0.012), [bord, bord, bord, bord, face, bord]);
  plaque.position.set(0, -hauteur / 2, 0.006);
  const groupe = new THREE.Group();
  groupe.add(plaque);
  return { groupe, hauteur, face };
}

// =====================================================================
//  LE TABLEAU QUI BOUGE : TUVALU
// =====================================================================
// Une peinture de l'atoll, faite de couches qui bougent sans redessiner l'image (c'est léger) : le ciel et
// ses nuages qui passent, les îlots de l'atoll à l'horizon, la mer et ses vagues, le lagon turquoise ; l'île :
// sa plage, sa pirogue, ses fosses de taro, ses arbres, ses cocotiers (les plus proches bougent au vent), une
// case traditionnelle au toit de chaume, des maisons au toit de tôle avec leurs cuves d'eau de pluie, l'église
// et son clocher ; ses habitants. En boucle (42 s), d'après l'idée de Lise :
//   - le calme ; puis une tempête (le ciel s'assombrit, il pleut) et une grande marée : l'eau, avec son écume,
//     inonde les fosses de taro puis le bas des maisons ; deux habitants marchent dans l'eau jusqu'à un bateau,
//     avec leurs affaires, et partent ;
//   - l'eau redescend : le sable reste mouillé, le taro jaunit, le sel blanchit la terre ;
//   - une deuxième tempête, une deuxième crue : les trois derniers habitants partent à leur tour ;
//   - l'eau redescend : l'île est toujours là, mais vide ; les fenêtres sont condamnées, la végétation a bruni.
// La légende, en bas de la peinture, change avec l'histoire.
const TEXTES_TUVALU = [
  [0, 'Tuvalu, dans l\'océan Pacifique : des îles à peine plus hautes que la mer'],
  [5, '2050 : jusqu\'à 25 jours d\'inondation par an (moins de 5 aujourd\'hui)'],
  [12, 'Les champs et les maisons sont inondés : des familles s\'en vont'],
  [17, 'L\'eau redescend, mais le sel a envahi les champs et l\'eau potable'],
  [23, 'Une nouvelle crue : les derniers habitants partent à leur tour'],
  [31, 'L\'île est toujours là… mais plus personne ne peut y vivre'],
];

// (voile : de 0 à 1, assombrit toute la peinture, pour qu'elle ne brille pas trop dans une salle sombre)
function creerTableauTuvalu(THREE, { largeur = 3.0, hauteur = 1.8, largeurCadre = 0.32, imageCadre = null, reflets = null,
                                     voile = 0 } = {}) {
  const groupe = new THREE.Group();
  const W = 1024, Hc = 614;                       // le dessin, en pixels
  const HORIZON = 284, SOL = 408, PLAGE = 458;    // l'horizon, le haut du sol de l'île, le bord de l'eau (en pixels)
  const versX = (px) => (px / W - 0.5) * largeur;
  const versY = (py) => (1 - py / Hc) * hauteur;
  const pxM = largeur / W;                         // un pixel du dessin, en mètres
  const lisse = lisseExpo;
  let g = 4242;
  const alea = () => { g = (g * 16807) % 2147483647; return (g - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);
  const toile = (l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return [c, c.getContext('2d')]; };
  const tex = (c, repeter = false) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeter) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const plans = [];                               // (les bords de la peinture : rien n'en sort)
  let ordre = 0;                                  // (chaque couche est dessinée par-dessus la précédente)
  const couche = (carte, l, h, x, y, { opaque = false, couleur = 0xffffff, geometrie = null } = {}) => {
    const m = new THREE.MeshBasicMaterial({ map: carte && (carte.isTexture ? carte : tex(carte)), transparent: !opaque,
                                            toneMapped: false, fog: false, color: couleur, clippingPlanes: plans,
                                            depthWrite: opaque });
    const mesh = new THREE.Mesh(geometrie || new THREE.PlaneGeometry(l, h), m);
    mesh.position.set(x, y, 0.04 + ordre * 0.0008);
    mesh.renderOrder = 10 + ordre++;
    groupe.add(mesh);
    return mesh;
  };
  const pleine = (carte, options) => couche(carte, largeur, hauteur, 0, hauteur / 2, options);
  const uni = (couleurCss) => { const [c, x] = toile(4, 4); x.fillStyle = couleurCss; x.fillRect(0, 0, 4, 4); return c; };

  // --- Petits outils de dessin ---
  const cocotier = (x, px, py, h, pench, { sec = false, epaisseur = 7 } = {}) => {
    const hx = px + pench, hy = py - h;
    const tronc = x.createLinearGradient(px - 6, 0, px + 6, 0);
    tronc.addColorStop(0, '#5e4630'); tronc.addColorStop(0.5, '#8a6c4c'); tronc.addColorStop(1, '#5a4230');
    x.strokeStyle = tronc; x.lineWidth = epaisseur; x.lineCap = 'round';
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + pench * 0.15, py - h * 0.55, hx, hy); x.stroke();
    x.strokeStyle = 'rgba(40,28,18,0.35)'; x.lineWidth = 1;            // les anneaux du tronc
    for (let k = 1; k < 12; k++) {
      const u = k / 12, ax = px + (hx - px) * u * u * 0.9 + pench * 0.15 * u * (1 - u) * 2, ay = py - h * u;
      x.beginPath(); x.moveTo(ax - epaisseur / 2, ay); x.lineTo(ax + epaisseur / 2, ay + 1); x.stroke();
    }
    const n = 11;
    for (let f = 0; f < n; f++) {                                       // les palmes, qui retombent
      const a = -Math.PI / 2 + (f - (n - 1) / 2) * 0.36 + entre(-0.08, 0.08);
      const l = entre(h * 0.28, h * 0.4), tombe = l * entre(0.35, 0.6);
      const ex = hx + Math.cos(a) * l, ey = hy + Math.sin(a) * l * 0.5 + tombe;
      const cx = hx + Math.cos(a) * l * 0.5, cy = hy + Math.sin(a) * l * 0.55 - l * 0.1;
      const vert = sec ? ['#8a7a3a', '#9c8448', '#7a6a32'][f % 3] : ['#2f6a2c', '#3f7f34', '#4f8f3c', '#356f2e'][f % 4];
      x.strokeStyle = vert; x.lineWidth = 2.2;
      x.beginPath(); x.moveTo(hx, hy); x.quadraticCurveTo(cx, cy, ex, ey); x.stroke();
      for (let k = 2; k < 14; k++) {                                    // les folioles
        const u = k / 14, bx = (1 - u) * (1 - u) * hx + 2 * u * (1 - u) * cx + u * u * ex;
        const by = (1 - u) * (1 - u) * hy + 2 * u * (1 - u) * cy + u * u * ey;
        const lf = (1 - u * 0.6) * l * 0.16;
        x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(a + 1.2) * lf, by + lf * 0.9); x.stroke();
        x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(a - 1.2) * lf, by + lf * 0.9); x.stroke();
      }
    }
    if (!sec) for (let k = 0; k < 4; k++) {                             // les noix de coco
      x.fillStyle = k % 2 ? '#6b5a2a' : '#7d6b30';
      x.beginPath(); x.arc(hx + entre(-6, 6), hy + entre(2, 9), 4, 0, Math.PI * 2); x.fill();
    }
  };
  const touffe = (x, cx, cy, r, couleurs) => {                          // un buisson, un arbre : des boules de feuillage
    for (let k = 0; k < 14; k++) {
      const a = entre(0, Math.PI * 2), d = entre(0, r * 0.7), rr = entre(r * 0.3, r * 0.6);
      const bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d * 0.55;
      const gr = x.createRadialGradient(bx - rr * 0.3, by - rr * 0.4, rr * 0.1, bx, by, rr);
      gr.addColorStop(0, couleurs[0]); gr.addColorStop(1, couleurs[1]);
      x.fillStyle = gr; x.beginPath(); x.arc(bx, by, rr, 0, Math.PI * 2); x.fill();
    }
  };
  const toleOndulee = (x, x1, y1, x2, y2, couleur) => {                // un toit de tôle à deux pans
    x.fillStyle = couleur;
    x.beginPath(); x.moveTo(x1 - 8, y2); x.lineTo((x1 + x2) / 2, y1); x.lineTo(x2 + 8, y2); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 1;
    for (let px = x1 - 4; px < x2 + 6; px += 5) {
      x.beginPath(); x.moveTo(px, y2); x.lineTo((x1 + x2) / 2 + (px - (x1 + x2) / 2) * 0.15, y1 + 2); x.stroke();
    }
    x.fillStyle = 'rgba(120,60,30,0.25)'; x.fillRect(x1 + 10, y2 - 6, 18, 5);   // un peu de rouille
  };
  const maison = (x, x1, x2, couleurMur, couleurToit) => {
    const haut = SOL - 52;
    x.fillStyle = '#8b8378'; x.fillRect(x1 - 3, SOL - 6, x2 - x1 + 6, 6);          // la dalle
    const mur = x.createLinearGradient(x1, 0, x2, 0);
    mur.addColorStop(0, couleurMur); mur.addColorStop(1, 'rgba(0,0,0,0.12)');
    x.fillStyle = couleurMur; x.fillRect(x1, haut, x2 - x1, SOL - 6 - haut);
    x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(x2 - 14, haut, 14, SOL - 6 - haut);   // l'ombre du côté
    toleOndulee(x, x1, haut - 26, x2, haut + 2, couleurToit);
    for (const fx of [x1 + 12, x2 - 30]) {                                          // les fenêtres à persiennes
      x.fillStyle = '#e9edf0'; x.fillRect(fx - 2, haut + 12, 22, 20);
      x.fillStyle = '#4f7fa0'; x.fillRect(fx, haut + 14, 18, 16);
      x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1;
      for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(fx, haut + 16 + k * 3); x.lineTo(fx + 18, haut + 16 + k * 3); x.stroke(); }
    }
    const pm = (x1 + x2) / 2;
    x.fillStyle = '#6a4a30'; x.fillRect(pm - 8, haut + 16, 16, SOL - 6 - haut - 16);  // la porte
    x.fillStyle = '#9a9286'; x.fillRect(pm - 12, SOL - 6, 24, 3);                     // la marche
    return { haut, fenetres: [x1 + 12, x2 - 30] };
  };
  const cuve = (x, x1, l, h) => {                                                    // une cuve d'eau de pluie
    const gr = x.createLinearGradient(x1, 0, x1 + l, 0);
    gr.addColorStop(0, '#9aa4a8'); gr.addColorStop(0.35, '#e6eaec'); gr.addColorStop(1, '#7d8689');
    x.fillStyle = gr; x.fillRect(x1, SOL - 4 - h, l, h);
    x.fillStyle = '#c8ced1'; x.beginPath(); x.ellipse(x1 + l / 2, SOL - 4 - h, l / 2, 4, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.15)'; x.lineWidth = 1;
    for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(x1, SOL - 4 - h + k * h / 5); x.lineTo(x1 + l, SOL - 4 - h + k * h / 5); x.stroke(); }
  };

  // =====================================================================
  //  LES COUCHES, DU FOND VERS L'AVANT
  // =====================================================================
  // --- Le ciel, le soleil, les îlots de l'atoll à l'horizon, la mer et le lagon ---
  {
    const [c, x] = toile(W, Hc);
    const ciel = x.createLinearGradient(0, 0, 0, HORIZON);
    ciel.addColorStop(0, '#4f93cc'); ciel.addColorStop(0.55, '#97c7e6'); ciel.addColorStop(1, '#e4f1f2');
    x.fillStyle = ciel; x.fillRect(0, 0, W, HORIZON);
    const soleil = x.createRadialGradient(845, 92, 4, 845, 92, 230);
    soleil.addColorStop(0, 'rgba(255,252,236,1)'); soleil.addColorStop(0.1, 'rgba(255,246,210,0.9)');
    soleil.addColorStop(0.4, 'rgba(255,236,190,0.25)'); soleil.addColorStop(1, 'rgba(255,236,190,0)');
    x.fillStyle = soleil; x.fillRect(600, 0, 424, HORIZON);
    const mer = x.createLinearGradient(0, HORIZON, 0, Hc);
    mer.addColorStop(0, '#86c4d2'); mer.addColorStop(0.12, '#3f9fbe'); mer.addColorStop(0.55, '#2684ac'); mer.addColorStop(1, '#1a6890');
    x.fillStyle = mer; x.fillRect(0, HORIZON, W, Hc - HORIZON);
    for (const [x0, l] of [[20, 120], [190, 70], [420, 150], [640, 60]]) {       // les autres îlots de l'atoll
      x.fillStyle = '#4d7a52'; x.beginPath(); x.ellipse(x0 + l / 2, HORIZON - 1, l / 2, 4, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#e8dcb4'; x.fillRect(x0 + 3, HORIZON - 1, l - 6, 2);
      for (let k = 0; k < l / 14; k++) {
        const px = x0 + 6 + k * 14 + entre(-3, 3), h = entre(8, 13);
        x.strokeStyle = '#3d5c40'; x.lineWidth = 1.2;
        x.beginPath(); x.moveTo(px, HORIZON - 3); x.lineTo(px + 1, HORIZON - 3 - h); x.stroke();
        x.fillStyle = '#3d6a42'; x.beginPath(); x.ellipse(px + 1, HORIZON - 3 - h, 5, 2.5, 0, 0, Math.PI * 2); x.fill();
      }
    }
    const lagon = x.createLinearGradient(0, PLAGE - 24, 0, PLAGE + 90);         // le lagon, turquoise, près de l'île
    lagon.addColorStop(0, 'rgba(110,220,210,0.9)'); lagon.addColorStop(0.5, 'rgba(70,190,195,0.55)'); lagon.addColorStop(1, 'rgba(60,170,190,0)');
    x.fillStyle = lagon; x.fillRect(0, PLAGE - 24, W, 114);
    x.fillStyle = 'rgba(255,250,220,0.55)';                                      // le soleil qui scintille sur la mer
    for (let k = 0; k < 60; k++) {
      const y = entre(HORIZON + 2, HORIZON + 84), l = entre(4, 16) * (1 + (y - HORIZON) / 60);
      x.fillRect(845 + entre(-50, 50) * (1 + (y - HORIZON) / 50) - l / 2, y, l, 1.5);
    }
    pleine(c, { opaque: true });
  }
  // --- Les nuages, qui passent lentement ---
  const nuages = (() => {
    const [c, x] = toile(1024, 256);
    const nuage = (cx, cy, w) => {
      for (let k = 0; k < 16; k++) {
        const bx = cx + entre(-w / 2, w / 2), by = cy - entre(0, w * 0.18) * (1 - Math.abs(bx - cx) / w), r = entre(w * 0.1, w * 0.2);
        const gr = x.createRadialGradient(bx, by - r * 0.4, r * 0.1, bx, by, r);
        gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.7, 'rgba(238,242,246,0.85)'); gr.addColorStop(1, 'rgba(200,212,224,0)');
        x.fillStyle = gr; x.beginPath(); x.arc(bx, by, r, 0, Math.PI * 2); x.fill();
      }
    };
    for (const [cx, cy, w] of [[110, 120, 170], [380, 70, 120], [560, 150, 210], [800, 110, 140], [960, 175, 110]]) nuage(cx, cy, w);
    const t = tex(c, true);
    return couche(t, largeur, versY(0) - versY(256), 0, versY(128));
  })();
  // --- La tempête : le ciel qui s'assombrit (derrière l'île : les cocotiers restent devant) ---
  const orage = (() => {
    const [c, x] = toile(4, 256);
    const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(48,56,70,0.95)'); gr.addColorStop(0.6, 'rgba(78,88,100,0.85)'); gr.addColorStop(1, 'rgba(110,120,130,0.5)');
    x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
    return couche(c, largeur, versY(0) - versY(HORIZON + 6), 0, (versY(0) + versY(HORIZON + 6)) / 2);
  })();
  // --- Les vagues sur la mer, qui avancent doucement ---
  const vagues = (() => {
    const [c, x] = toile(1024, 256);
    for (let k = 0; k < 260; k++) {
      const v = entre(0, 1), y = 4 + v * v * 250, l = 6 + v * 36, xx = entre(0, 1024);
      x.strokeStyle = `rgba(255,255,255,${0.12 + 0.25 * v})`; x.lineWidth = 0.8 + v * 1.6;
      x.beginPath(); x.moveTo(xx, y); x.quadraticCurveTo(xx + l / 2, y - 1.5 - v * 2, xx + l, y); x.stroke();
    }
    return couche(tex(c, true), largeur, versY(HORIZON) - versY(Hc), 0, (versY(HORIZON) + versY(Hc)) / 2);
  })();

  // --- L'île : la végétation du fond, les cocotiers du fond, le sol, la plage, les maisons, la pirogue ---
  const maisons = [];
  {
    const [c, x] = toile(W, Hc);
    for (let px = -20; px < W + 20; px += 34) {                                   // les arbres et les pandanus au fond
      touffe(x, px + entre(-10, 10), SOL - entre(22, 40), entre(26, 40), ['#4f8a3e', '#244a22']);
    }
    for (const [px, h, p] of [[70, 200, -14], [205, 236, 12], [455, 214, -10], [600, 244, 8], [840, 222, -12], [935, 196, 10]]) {
      cocotier(x, px, SOL - 2, h, p, { epaisseur: 6 });
    }
    // le sol, avec son herbe
    x.fillStyle = '#6c8d3e';
    x.beginPath(); x.moveTo(-10, SOL + 16);
    for (let px = -10; px <= W + 10; px += 32) x.lineTo(px, SOL - 2 + Math.sin(px * 0.03) * 3);
    x.lineTo(W + 10, SOL + 16); x.closePath(); x.fill();
    for (let k = 0; k < 900; k++) {
      x.strokeStyle = ['#5a7a32', '#7fa04a', '#4a6a2a'][k % 3]; x.lineWidth = 1;
      const px = entre(0, W), py = SOL + entre(-2, 14);
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + entre(-2, 2), py - entre(2, 5)); x.stroke();
    }
    // la plage, et le sable mouillé au bord de l'eau
    const sable = x.createLinearGradient(0, SOL + 8, 0, PLAGE + 10);
    sable.addColorStop(0, '#efe2b8'); sable.addColorStop(0.75, '#e2cf9c'); sable.addColorStop(1, '#bfa979');
    x.fillStyle = sable;
    x.beginPath(); x.moveTo(-10, SOL + 10);
    for (let px = -10; px <= W + 10; px += 40) x.lineTo(px, SOL + 9 + Math.sin(px * 0.02) * 2);
    for (let px = W + 10; px >= -10; px -= 40) x.lineTo(px, PLAGE + 8 + Math.sin(px * 0.013 + 1) * 5);
    x.closePath(); x.fill();
    for (let k = 0; k < 140; k++) {                                              // des coquillages et des débris de corail
      x.fillStyle = k % 3 ? 'rgba(255,255,255,0.7)' : 'rgba(160,130,90,0.5)';
      x.fillRect(entre(0, W), entre(SOL + 14, PLAGE + 4), entre(1, 3), entre(1, 2));
    }
    // les fosses de taro (pulaka) : la terre sombre et humide, creusée (les feuilles sont une autre couche)
    for (const [x1, x2] of [[28, 120], [134, 228], [242, 330]]) {
      x.fillStyle = '#3d2f22'; x.fillRect(x1, SOL - 1, x2 - x1, 15);
      x.fillStyle = 'rgba(90,120,130,0.35)'; x.fillRect(x1 + 4, SOL + 9, x2 - x1 - 8, 3);   // un peu d'eau au fond
    }
    // la case traditionnelle (fale) : des poteaux, un grand toit de chaume, ouverte sur les côtés
    {
      const x1 = 352, x2 = 470;
      x.fillStyle = '#9a9286'; x.fillRect(x1 - 4, SOL - 8, x2 - x1 + 8, 8);
      x.fillStyle = 'rgba(30,22,16,0.75)'; x.fillRect(x1 + 2, SOL - 46, x2 - x1 - 4, 38);       // l'ombre dedans
      x.fillStyle = '#c9b08a'; x.fillRect(x1 + 8, SOL - 12, x2 - x1 - 16, 4);                   // des nattes
      x.fillStyle = '#5a3f28';
      for (let k = 0; k < 6; k++) x.fillRect(x1 + 2 + k * (x2 - x1 - 8) / 5, SOL - 48, 4, 40);
      const chaume = x.createLinearGradient(0, SOL - 100, 0, SOL - 44);
      chaume.addColorStop(0, '#a5824c'); chaume.addColorStop(1, '#7a5a32');
      x.fillStyle = chaume;
      x.beginPath(); x.moveTo(x1 - 14, SOL - 44); x.quadraticCurveTo(x1 + 12, SOL - 92, (x1 + x2) / 2, SOL - 102);
      x.quadraticCurveTo(x2 - 12, SOL - 92, x2 + 14, SOL - 44); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(60,40,20,0.35)'; x.lineWidth = 1;
      for (let k = 0; k < 60; k++) {
        const px = x1 - 10 + entre(0, x2 - x1 + 20);
        x.beginPath(); x.moveTo(px, SOL - 44); x.lineTo(px + (px - (x1 + x2) / 2) * -0.1, SOL - 44 - entre(10, 40)); x.stroke();
      }
    }
    maisons.push(maison(x, 520, 640, '#f1e1c0', '#98a2a8'));
    cuve(x, 648, 30, 46);
    maisons.push(maison(x, 700, 806, '#bcd6df', '#a8553f'));
    cuve(x, 812, 26, 40);
    x.strokeStyle = '#4a4a4a'; x.lineWidth = 1;                                     // du linge qui sèche
    x.beginPath(); x.moveTo(478, SOL - 36); x.quadraticCurveTo(498, SOL - 30, 516, SOL - 36); x.stroke();
    for (const [px, coul] of [[484, '#d8463a'], [494, '#f2f2f2'], [504, '#3a7bd8']]) { x.fillStyle = coul; x.fillRect(px, SOL - 33, 7, 10); }
    // l'église : murs blancs, toit rouge, clocher et croix, fenêtres en arc
    {
      const x1 = 858, x2 = 950, haut = SOL - 64;
      x.fillStyle = '#f5f2ea'; x.fillRect(x1, haut, x2 - x1, SOL - haut);
      x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(x2 - 14, haut, 14, SOL - haut);
      toleOndulee(x, x1, haut - 30, x2, haut + 2, '#b8453a');
      x.fillStyle = '#f5f2ea'; x.fillRect(888, haut - 72, 30, 70);                      // le clocher
      x.fillStyle = '#b8453a'; x.beginPath(); x.moveTo(884, haut - 72); x.lineTo(903, haut - 100); x.lineTo(922, haut - 72); x.fill();
      x.fillStyle = '#6f6a60'; x.fillRect(901, haut - 118, 4, 18); x.fillRect(896, haut - 112, 14, 3);
      x.fillStyle = '#3d4f60';
      for (const fx of [870, 924]) { x.beginPath(); x.moveTo(fx, haut + 40); x.lineTo(fx, haut + 22); x.arc(fx + 7, haut + 22, 7, Math.PI, 0); x.lineTo(fx + 14, haut + 40); x.fill(); }
      x.beginPath(); x.arc(903, haut - 50, 6, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#5a4030'; x.fillRect(896, SOL - 26, 14, 26);
    }
    for (let px = 0; px < W; px += 46) touffe(x, px + entre(-8, 8), SOL + 2, entre(10, 16), ['#5e9a44', '#2f5a28']);   // des buissons devant
    // la pirogue à balancier, tirée sur la plage
    x.fillStyle = '#6e4a2c'; x.beginPath(); x.moveTo(150, SOL + 24); x.lineTo(262, SOL + 24); x.lineTo(248, SOL + 34); x.lineTo(162, SOL + 34); x.fill();
    x.strokeStyle = '#4a3020'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(180, SOL + 26); x.lineTo(176, SOL + 40); x.moveTo(232, SOL + 26); x.lineTo(236, SOL + 40); x.stroke();
    x.fillStyle = '#8a6a48'; x.fillRect(166, SOL + 39, 84, 4);
    x.strokeStyle = '#7a5a3a'; x.beginPath(); x.moveTo(200, SOL + 20); x.lineTo(232, SOL + 30); x.stroke();   // la pagaie
    pleine(c);
  }
  // --- Les feuilles de taro, dans leurs fosses : vertes, puis jaunies et brunies par le sel ---
  const VERT = new THREE.Color(0x4a8f38), BRUN = new THREE.Color(0xa88a48);
  const taro = (() => {
    const [c, x] = toile(W, Hc);
    for (const [x1, x2] of [[28, 120], [134, 228], [242, 330]]) {
      for (let k = 0; k < 9; k++) {
        const px = x1 + 6 + k * (x2 - x1 - 12) / 8 + entre(-3, 3), py = SOL + entre(-4, 4), r = entre(9, 13);
        x.strokeStyle = '#d8e2cc'; x.lineWidth = 1.5;
        x.beginPath(); x.moveTo(px, py + 14); x.lineTo(px + entre(-2, 2), py); x.stroke();       // la tige
        const gr = x.createLinearGradient(px - r, py - r, px + r, py + r);
        gr.addColorStop(0, '#f4f8ee'); gr.addColorStop(1, '#c4d0b8');
        x.fillStyle = gr;                                                              // la feuille en cœur
        x.beginPath(); x.moveTo(px, py + 2);
        x.bezierCurveTo(px - r * 1.2, py - r * 0.2, px - r * 0.6, py - r * 1.3, px, py - r * 0.5);
        x.bezierCurveTo(px + r * 0.6, py - r * 1.3, px + r * 1.2, py - r * 0.2, px, py + 2); x.fill();
        x.strokeStyle = 'rgba(80,100,70,0.5)'; x.lineWidth = 0.8;
        x.beginPath(); x.moveTo(px, py + 1); x.lineTo(px, py - r * 0.5); x.stroke();
      }
    }
    return pleine(c, { couleur: VERT });
  })();
  // --- Après les crues : le sel qui blanchit la terre, la végétation brunie, les débris ---
  const sel = (() => {
    const [c, x] = toile(W, Hc);
    for (let px = -20; px < W + 20; px += 34) {                                   // la végétation du fond, brunie
      const devantUneMaison = [[340, 482], [508, 690], [694, 850], [850, 960]].some(([a, b]) => px > a - 20 && px < b + 20);
      if (!devantUneMaison && alea() < 0.7) touffe(x, px + entre(-6, 6), SOL - entre(22, 34), entre(16, 26), ['rgba(150,120,60,0.85)', 'rgba(90,70,40,0.75)']);
    }
    for (let k = 0; k < 40; k++) {                                                // des croûtes de sel sur la terre
      x.fillStyle = `rgba(245,242,230,${entre(0.5, 0.9)})`;
      x.beginPath(); x.ellipse(entre(10, W - 10), SOL + entre(0, 12), entre(6, 26), entre(1.5, 3), 0, 0, Math.PI * 2); x.fill();
    }
    for (let k = 0; k < 24; k++) {                                                // des débris laissés par l'eau
      x.strokeStyle = ['#6a5a40', '#8a7050', '#4a4038'][k % 3]; x.lineWidth = entre(1.5, 3);
      const px = entre(0, W), py = SOL + entre(10, 40);
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + entre(-14, 14), py + entre(-3, 3)); x.stroke();
    }
    return pleine(c);
  })();
  sel.material.opacity = 0;
  // --- L'abandon : des planches clouées sur les fenêtres, et la case vide ---
  const abandon = (() => {
    const [c, x] = toile(W, Hc);
    for (const m of maisons) {
      for (const fx of m.fenetres) {
        x.fillStyle = '#8a7258';
        for (const [dy, a] of [[18, 0.25], [26, -0.2]]) {
          x.save(); x.translate(fx + 9, m.haut + dy); x.rotate(a); x.fillRect(-14, -2.5, 28, 5); x.restore();
        }
      }
    }
    x.fillStyle = 'rgba(20,16,12,0.85)'; x.fillRect(357, SOL - 46, 108, 34);         // la case vide
    return pleine(c);
  })();
  abandon.material.opacity = 0;
  // --- Le sable et la terre mouillés, quand l'eau vient de redescendre ---
  const mouille = couche(uni('#2a2218'), largeur, 1, 0, 0, { geometrie: new THREE.PlaneGeometry(largeur, 1).translate(0, 0.5, 0) });

  // --- Les cocotiers devant, qui bougent au vent (chacun sur son pied) ---
  const palmiersDevant = [[300, 262, 16], [690, 236, -14], [996, 286, -20]].map(([px, h, pench]) => {
    const [c, x] = toile(300, 340);
    cocotier(x, 150, 336, h, pench, { epaisseur: 8 });
    const l = 300 * pxM, hh = 340 * pxM;
    const geo = new THREE.PlaneGeometry(l, hh).translate(0, hh / 2 - 4 * pxM, 0);
    const m = couche(c, l, hh, versX(px), versY(SOL + 2), { geometrie: geo });
    m.userData.phase = entre(0, 6);
    return m;
  });

  // --- Les habitants : deux dans les fosses de taro, trois près des maisons. Deux images pour marcher, et
  // leurs affaires (un ballot) quand ils partent ---
  const dessinerPersonne = (habit, pagne, jambes, ballot) => {
    const [c, x] = toile(48, 96);
    const peau = '#7a4f35';
    if (ballot) { x.fillStyle = '#c9b089'; x.beginPath(); x.ellipse(24, 8, 12, 7, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#8a6a48'; x.stroke(); }
    x.fillStyle = peau; x.beginPath(); x.arc(24, 20, 7.5, 0, Math.PI * 2); x.fill();            // la tête
    x.fillStyle = '#1e1612'; x.beginPath(); x.arc(24, 17, 7.5, Math.PI, 0); x.fill();           // les cheveux
    x.fillStyle = habit; x.beginPath(); x.moveTo(15, 30); x.lineTo(33, 30); x.lineTo(34, 54); x.lineTo(14, 54); x.fill();   // la chemise
    x.fillStyle = peau; x.fillRect(11, 32, 4, 18); x.fillRect(33, 32, 4, 18);                  // les bras
    x.fillStyle = pagne; x.fillRect(14, 53, 20, 18);                                          // le pagne (lavalava)
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(14, 58, 20, 2); x.fillRect(14, 64, 20, 2);
    x.fillStyle = peau;
    if (jambes === 0) { x.fillRect(17, 71, 6, 22); x.fillRect(25, 71, 6, 22); }
    else { x.save(); x.translate(20, 71); x.rotate(0.28); x.fillRect(-3, 0, 6, 22); x.restore(); x.save(); x.translate(28, 71); x.rotate(-0.28); x.fillRect(-3, 0, 6, 22); x.restore(); }
    return tex(c);
  };
  const tailleP = [0.06, 0.12];
  const habitants = [['#d8463a', '#2b5a8a', 70, 'A'], ['#f0c43a', '#7a2f5a', 180, 'A'],
                     ['#3a7bd8', '#c8a23a', 500, 'B'], ['#e07ab8', '#2f6a4a', 668, 'B'], ['#f4f4f4', '#8a3a2a', 840, 'B']]
    .map(([habit, pagne, px, groupeH]) => {
      const images = [0, 1].map((j) => dessinerPersonne(habit, pagne, j, false)).concat([0, 1].map((j) => dessinerPersonne(habit, pagne, j, true)));
      const m = couche(images[0], tailleP[0], tailleP[1], versX(px), versY(SOL) + tailleP[1] / 2);
      return { mesh: m, images, px, groupe: groupeH, phase: entre(0, 6) };
    });
  // --- L'eau qui monte : boueuse et turquoise, avec son écume qui bouge au-dessus ---
  const eau = (() => {
    const [c, x] = toile(8, 256);
    const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(160,215,210,0.85)'); gr.addColorStop(0.1, 'rgba(90,175,180,0.8)');
    gr.addColorStop(0.4, 'rgba(60,140,165,0.84)'); gr.addColorStop(1, 'rgba(30,105,140,0.92)');
    x.fillStyle = gr; x.fillRect(0, 0, 8, 256);
    return couche(c, 1, 1, 0, 0, { geometrie: new THREE.PlaneGeometry(largeur, 1).translate(0, 0.5, 0) });
  })();
  eau.position.y = 0;
  const ecume = (() => {
    const [c, x] = toile(512, 32);
    for (let k = 0; k < 220; k++) {
      x.fillStyle = `rgba(255,255,255,${entre(0.35, 0.85)})`;
      x.beginPath(); x.ellipse(entre(0, 512), 16 + entre(-5, 5), entre(3, 12), entre(1.2, 3), 0, 0, Math.PI * 2); x.fill();
    }
    const t = tex(c, true);
    t.repeat.set(3, 1);
    return couche(t, largeur, 0.035, 0, 0);
  })();
  // --- Les bateaux (une barque à moteur) : vide quand il attend, avec ses passagers quand il part ---
  const dessinerBateau = (passagers) => {
    const [c, x] = toile(256, 128);
    for (let k = 0; k < passagers; k++) {
      const px = 92 + k * 34;
      x.fillStyle = ['#d8463a', '#f0c43a', '#3a7bd8'][k]; x.fillRect(px - 8, 52, 16, 22);
      x.fillStyle = '#7a4f35'; x.beginPath(); x.arc(px, 44, 7, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#1e1612'; x.beginPath(); x.arc(px, 41, 7, Math.PI, 0); x.fill();
      x.fillStyle = '#c9b089'; x.fillRect(px + 9, 62, 12, 10);                                  // leurs affaires
    }
    const coque = x.createLinearGradient(0, 70, 0, 100);
    coque.addColorStop(0, '#f2f4f5'); coque.addColorStop(1, '#a9b4ba');
    x.fillStyle = coque; x.beginPath(); x.moveTo(30, 72); x.lineTo(232, 72); x.lineTo(214, 100); x.lineTo(52, 100); x.closePath(); x.fill();
    x.fillStyle = '#2f6a9a'; x.fillRect(40, 80, 182, 5);
    x.fillStyle = '#3a3a3e'; x.fillRect(16, 56, 18, 22); x.fillRect(22, 78, 6, 18);            // le moteur
    return tex(c);
  };
  // (au-dessus de l'eau : ils flottent ; le sillage derrière un bateau qui part)
  const bateaux = [2, 3].map((n) => {
    const images = [dessinerBateau(0), dessinerBateau(n)];
    const m = couche(images[0], 0.3, 0.15, versX(905), versY(PLAGE));
    return { mesh: m, images };
  });
  const sillages = bateaux.map(() => {
    const [c, x] = toile(256, 32);
    const gr = x.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.85)');
    x.fillStyle = gr; x.beginPath(); x.moveTo(0, 6); x.lineTo(256, 14); x.lineTo(256, 20); x.lineTo(0, 28); x.fill();
    return couche(c, 0.4, 0.04, 0, 0);
  });
  const NIVEAUX = [versY(PLAGE), versY(SOL + 12), versY(SOL - 18)];   // la mer habituelle, les fosses noyées, le bas des maisons noyé

  // --- La tempête : la pluie, et tout un peu plus sombre ---
  const pluie = (() => {
    const [c, x] = toile(256, 256);
    x.strokeStyle = 'rgba(220,230,240,0.55)'; x.lineWidth = 1;
    for (let k = 0; k < 160; k++) {
      const px = entre(0, 256), py = entre(0, 256), l = entre(10, 22);
      x.beginPath(); x.moveTo(px, py); x.lineTo(px - l * 0.25, py + l); x.stroke();
    }
    const t = tex(c, true);
    t.repeat.set(5, 3);
    return pleine(t);
  })();
  const sombre = pleine(uni('#16202c'));

  // --- La légende, en bas de la peinture, et le noir entre deux tours ---
  const [cL, xL] = toile(1024, 64);
  const texLegende = tex(cL);
  couche(texLegende, largeur, largeur * 64 / 1024, 0, largeur * 32 / 1024);
  let texteMontre = null;
  function ecrire(texte) {
    if (texte === texteMontre) return;
    texteMontre = texte;
    xL.clearRect(0, 0, 1024, 64);
    xL.fillStyle = 'rgba(18,22,28,0.68)'; xL.fillRect(0, 0, 1024, 64);
    xL.fillStyle = 'rgba(200,170,100,0.8)'; xL.fillRect(0, 0, 1024, 2);
    xL.fillStyle = '#f6f1e4'; xL.font = 'italic 30px Georgia, "Times New Roman", serif'; xL.textAlign = 'center'; xL.textBaseline = 'middle';
    xL.fillText(texte, 512, 34, 990);
    texLegende.needsUpdate = true;
  }
  pleine(uni('#000000')).material.opacity = voile;
  const noir = pleine(uni('#000000'));

  // --- Le cadre doré (comme les autres tableaux), qui recouvre le bord de la peinture ---
  let photo = null;
  if (imageCadre) {
    photo = new THREE.TextureLoader().load(imageCadre);
    photo.colorSpace = THREE.SRGBColorSpace;
  }
  const or = new THREE.MeshStandardMaterial({ color: photo ? 0xffffff : 0xd9ae55, map: photo, bumpMap: photo, bumpScale: 1.2,
                                              metalness: 0.45, roughness: 0.42, envMap: reflets, envMapIntensity: 0.8,
                                              emissive: 0x5a4628, emissiveMap: photo, emissiveIntensity: 0.3 });
  const cadre = new THREE.Mesh(geometrieCadreExpo(THREE, largeur / 2 - 0.01, hauteur / 2 - 0.01, largeurCadre), or);
  cadre.position.y = hauteur / 2;
  groupe.add(cadre);

  // =====================================================================
  //  TOUT RÉGLER POUR UN MOMENT t DE LA BOUCLE (de 0 à 42 s)
  // =====================================================================
  const DUREE = 42;
  let dernierT = 0;
  function niveauEau(t) {
    const de = (a, b, v1, v2) => v1 + (v2 - v1) * lisse(a, b, t);
    if (t < 6) return NIVEAUX[0];
    if (t < 10) return de(6, 10, NIVEAUX[0], NIVEAUX[1]);
    if (t < 16) return de(10, 13, NIVEAUX[1], NIVEAUX[2]);
    if (t < 24) return de(16, 21, NIVEAUX[2], NIVEAUX[0]);
    if (t < 31) return de(24, 28, NIVEAUX[0], NIVEAUX[2]);
    return de(31, 35, NIVEAUX[2], NIVEAUX[0]);
  }
  function etat(t, dt) {
    const tempete = lisse(4.5, 7, t) * (1 - lisse(14, 17, t)) + lisse(22.5, 25, t) * (1 - lisse(29, 32, t));
    // le ciel, la pluie, les nuages et les vagues
    orage.material.opacity = 0.85 * tempete;
    pluie.material.opacity = 0.6 * tempete;
    pluie.material.map.offset.y = (pluie.material.map.offset.y + dt * (1.6 + 0.4 * tempete)) % 1;
    pluie.material.map.offset.x = (pluie.material.map.offset.x + dt * 0.4) % 1;
    sombre.material.opacity = 0.3 * tempete;
    nuages.material.map.offset.x = (nuages.material.map.offset.x + dt * (0.004 + 0.02 * tempete)) % 1;
    vagues.material.map.offset.x = (vagues.material.map.offset.x + dt * (0.01 + 0.03 * tempete)) % 1;
    // l'eau, son écume, le sable mouillé
    const niveau = niveauEau(t) + (0.003 + 0.006 * tempete) * Math.sin(t * 2.3);
    eau.scale.y = niveau;
    const inonde = Math.min(1, Math.max(0, (niveau - NIVEAUX[0]) / (NIVEAUX[1] - NIVEAUX[0])));
    ecume.position.y = niveau;
    ecume.material.opacity = 0.35 + 0.65 * inonde;
    ecume.material.map.offset.x = (ecume.material.map.offset.x + dt * (0.03 + 0.06 * tempete)) % 1;
    const humide = Math.max(lisse(16, 19, t) * (1 - lisse(21, 26, t)), lisse(31, 34, t) * (1 - lisse(36, 40, t)));
    mouille.scale.y = Math.max(0.001, NIVEAUX[2] - NIVEAUX[0]);
    mouille.position.y = NIVEAUX[0];
    mouille.material.opacity = 0.32 * humide;
    // le taro qui jaunit, le sel, l'abandon
    taro.material.color.copy(VERT).lerp(BRUN, lisse(17, 21, t));
    sel.material.opacity = Math.max(0.5 * lisse(17, 21, t), lisse(31, 35, t));
    abandon.material.opacity = lisse(32, 35, t);
    // les cocotiers qui bougent au vent (plus fort pendant la tempête)
    for (const p of palmiersDevant) p.rotation.z = (0.012 + 0.05 * tempete) * Math.sin(t * (1.1 + 1.8 * tempete) + p.userData.phase);
    // les habitants : le groupe A part vers le bateau (12 → 14), le groupe B plus tard (27 → 29)
    for (const h of habitants) {
      const [d0, d1] = h.groupe === 'A' ? [12, 14.2] : [27, 29.2];
      const u = lisse(d0, d1, t);
      h.mesh.visible = t < d1;
      const enMarche = u > 0 && u < 1;
      const pas = enMarche ? Math.floor(t * 6 + h.phase) % 2 : 0;
      const charge = t > d0 - 0.5 ? 2 : 0;
      h.mesh.material.map = h.images[charge + pas];
      const px = h.px + (880 - h.px) * u;
      const travail = h.groupe === 'A' && !enMarche && t < d0 ? 0.004 * Math.abs(Math.sin(t * 1.4 + h.phase)) : 0;
      h.mesh.position.x = versX(px);
      h.mesh.position.y = versY(SOL + 2) + tailleP[1] / 2 - travail + (enMarche ? 0.003 * Math.abs(Math.sin(t * 9 + h.phase)) : 0);
    }
    // les bateaux : il attend au bord de l'eau, ses passagers montent, puis il s'en va vers la droite
    bateaux.forEach((b, k) => {
      const [arrive, part, fin] = k === 0 ? [11.2, 14.4, 19.5] : [26.2, 29.4, 34.5];
      const visible = t >= arrive && t < fin;
      b.mesh.visible = visible;
      sillages[k].visible = visible && t > part;
      if (!visible) return;
      b.mesh.material.opacity = Math.min(1, (t - arrive) * 2);
      b.mesh.material.map = t >= part - 0.2 ? b.images[1] : b.images[0];
      const u = lisse(part, fin, t);
      const xBateau = versX(905 + 420 * u * u);
      const flotte = niveauEau(t) + 0.015 + (0.004 + 0.006 * tempete) * Math.sin(t * 3 + k);
      b.mesh.position.set(xBateau, flotte + 0.075 - 0.035, b.mesh.position.z);
      b.mesh.rotation.z = (0.03 + 0.05 * tempete) * Math.sin(t * 2.4 + k);
      sillages[k].position.set(xBateau - 0.32, flotte + 0.012, sillages[k].position.z);
      sillages[k].material.opacity = Math.min(1, u * 6) * 0.8;
    });
    let texte = TEXTES_TUVALU[0][1];
    for (const [debut, phrase] of TEXTES_TUVALU) if (t >= debut) texte = phrase;
    ecrire(texte);
    noir.material.opacity = Math.max(lisse(39.5, 41.5, t), 1 - lisse(0, 1.4, t));
  }

  let temps = 0, coupe = false;
  return {
    groupe, largeur, hauteur,
    // Les bords de la peinture coupent ce qui en sort (les bateaux qui s'en vont) : à appeler une fois le
    // tableau à sa place dans la salle
    couper() {
      groupe.updateWorldMatrix(true, false);
      const local = [[1, 0, 0, largeur / 2], [-1, 0, 0, largeur / 2], [0, 1, 0, 0], [0, -1, 0, hauteur]];
      plans.length = 0;
      for (const [x, y, z, c] of local) plans.push(new THREE.Plane(new THREE.Vector3(x, y, z), c).applyMatrix4(groupe.matrixWorld));
      coupe = true;
    },
    animer(dt) {
      if (!coupe) this.couper();
      temps = (temps + dt) % DUREE;
      etat(temps, dt);
    },
    // (pour vérifier : montre le moment t de l'histoire, en secondes)
    montrer(t) {
      temps = t % DUREE;
      etat(temps, 0);
    },
  };
}
