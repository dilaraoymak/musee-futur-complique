// =====================================================================
//  LA SALLE DE TUVALU (au fond de la galerie des disparus, salle 2050 – 2060)
// =====================================================================
// creerSalleTuvalu(THREE, outils, options) : un petit couloir ouvert (sans porte) qui part du mur du fond de la
//   galerie des disparus, là où était le tableau de Tuvalu, puis une petite salle de plage, grande comme celle des
//   glaciers : du sable sous les pieds (il gagne peu à peu le parquet du couloir), des murs et un plafond peints
//   comme une crique d'île tropicale (le ciel, les nuages, les cocotiers, les buissons en fleurs), trois vrais
//   cocotiers, une pirogue à balancier, des noix de coco, des coquillages, des étoiles de mer, du bois flotté...
//   Au fond, une grande baie vitrée : ici son cadre de bois blanchi ; ce qu'on voit à travers, l'île de Tuvalu et
//   son histoire, c'est js/tuvalu-3d.js. Pendant les tempêtes de l'histoire, la salle s'assombrit (la lumière de la
//   baie aussi), et les éclairs l'illuminent.
//   options : { longueurCouloir, largeurPassage, hauteurPassage (le couloir), largeur (la salle, de son entrée à son
//               fond), longueur (d'un côté à l'autre), hauteur, epaisseur (de ses murs), decalage (le milieu de la
//               salle, à gauche (-) ou à droite (+) du passage), murSalle (l'épaisseur du mur de la galerie),
//               baie: { largeur, hauteur, bas } }
//   Repère : x = 0 au milieu du passage, z = 0 à la face arrière du mur du fond de la galerie (là où commence le
//   couloir) ; le couloir puis la salle vers les z négatifs ; y = 0 : le sol du musée.
//   Renvoie { groupe, blocs (les murs et les gros objets, pour les collisions : [x1, x2, z1, z2]),
//             baie: { x, y, z, largeurMilieu } (le milieu de la vitre ; la largeur de sa grande vitre du milieu), affiche: { x, y, z, rotation, face, xLecture, zLecture }
//             (la place de l'affiche, sur le mur de droite), dansLaSalle(x, z), surLeSable(x, z), animer(dt),
//             meteo(tempete, eclair) (la salle suit le temps qu'il fait dans l'histoire, de 0 à 1) }.

function creerSalleTuvalu(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const LC = options.longueurCouloir ?? 1.0;
  const WP = options.largeurPassage ?? 2.4, HP = options.hauteurPassage ?? 3.0;
  const W = options.largeur ?? 4.3, L = options.longueur ?? 7.6, HG = options.hauteur ?? 4.0;
  const EP = options.epaisseur ?? 0.3, DX = options.decalage ?? 0, MUR = options.murSalle ?? 0.4;
  const BAIE = { largeur: 6.4, hauteur: 3.2, bas: 0.35, ...(options.baie || {}) };
  const lisse = lisseExpo;
  let graine = 2050;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);
  const groupe = new THREE.Group();

  const Z1 = -(LC + EP), Z2 = Z1 - W, ZM = (Z1 + Z2) / 2;      // l'intérieur : du mur d'entrée au mur du fond
  const XG = DX - L / 2, XD = DX + L / 2;                        // ses murs de gauche et de droite
  const BG = DX - BAIE.largeur / 2, BD = DX + BAIE.largeur / 2;  // les bords de la baie vitrée
  const BH = BAIE.bas + BAIE.hauteur;                            // le haut de la baie
  const MONTANT = Math.min(1.8, BAIE.largeur / 2 - 0.6);         // du milieu de la baie à ses deux montants

  // =====================================================================
  //  LE SABLE : une texture qui se répète (des taches, les rides du vent, les grains, des débris de coquillages)
  // =====================================================================
  function textureSable() {
    const N = 512;
    const [toile, c] = toileExpo(N, N);
    c.fillStyle = '#e2cfa2';
    c.fillRect(0, 0, N, N);
    // (dessiné aussi de l'autre côté des bords : la texture se raccorde quand elle se répète)
    const partout = (dessin) => { for (const i of [-N, 0, N]) for (const j of [-N, 0, N]) dessin(i, j); };
    for (let k = 0; k < 34; k++) {
      const x = entre(0, N), y = entre(0, N), r = entre(40, 130), clair = alea() < 0.5;
      partout((i, j) => {
        const d = c.createRadialGradient(x + i, y + j, 0, x + i, y + j, r);
        d.addColorStop(0, clair ? 'rgba(250,240,212,0.35)' : 'rgba(176,150,104,0.2)');
        d.addColorStop(1, 'rgba(226,207,162,0)');
        c.fillStyle = d;
        c.fillRect(x + i - r, y + j - r, 2 * r, 2 * r);
      });
    }
    // les rides du vent : des lignes ondulées (leur ondulation se répète juste sur la largeur de la texture)
    for (let k = 0; k < 22; k++) {
      const y0 = entre(0, N), amp = entre(3, 8), periode = N / Math.round(entre(2, 6)), ph = entre(0, 6.3);
      for (const [couleur, dy, ep] of [['rgba(140,114,72,0.2)', 2.5, 2.4], ['rgba(255,249,228,0.3)', 0, 1.8]]) {
        partout((i, j) => {
          if (i !== 0) return;
          c.strokeStyle = couleur;
          c.lineWidth = ep;
          c.beginPath();
          for (let x = 0; x <= N; x += 8) {
            const y = y0 + j + dy + amp * Math.sin(x / periode * Math.PI * 2 + ph);
            if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
          }
          c.stroke();
        });
      }
    }
    // les grains, et quelques débris de coquillages
    for (let k = 0; k < 14000; k++) {
      c.fillStyle = alea() < 0.5 ? `rgba(122, 98, 58, ${entre(0.12, 0.4)})` : `rgba(255, 251, 238, ${entre(0.2, 0.55)})`;
      c.fillRect(entre(0, N), entre(0, N), entre(0.8, 1.8), entre(0.8, 1.8));
    }
    for (let k = 0; k < 46; k++) {
      c.fillStyle = ['#f6efe2', '#ecd3c4', '#d8c39c', '#ffffff'][k % 4];
      c.beginPath();
      c.ellipse(entre(4, N - 4), entre(4, N - 4), entre(1, 3.2), entre(0.8, 2), entre(0, 3), 0, Math.PI * 2);
      c.fill();
    }
    const t = textureExpo(THREE, toile);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const texSable = textureSable();
  const matSable = new THREE.MeshStandardMaterial({ map: texSable, color: 0xfff7ea, roughness: 1 });
  const matSableUni = new THREE.MeshStandardMaterial({ color: 0xe6d3a5, roughness: 1 });   // (les petits tas de sable)

  // =====================================================================
  //  LES PEINTURES DES MURS ET DU PLAFOND : une crique tropicale, comme le fond d'un diorama de musée
  // =====================================================================
  const PX = 200;                                                // pixels par mètre
  function peindreCrique(largeurM, numero, { passage = null } = {}) {
    const w = Math.round(largeurM * PX), h = Math.round(HG * PX);
    const [toile, c] = toileExpo(w, h);
    let gr = 101 + numero * 977;
    const al = () => { gr = (gr * 16807) % 2147483647; return (gr - 1) / 2147483646; };
    const en = (a, b) => a + al() * (b - a);
    const Y = (m) => h - m * PX;                                 // une hauteur en mètres → en pixels
    const loinDuPassage = (x) => !passage || x < passage[0] * PX - 60 || x > passage[1] * PX + 60;
    // Le ciel
    const ciel = c.createLinearGradient(0, 0, 0, Y(1.6));
    ciel.addColorStop(0, '#4da2d6'); ciel.addColorStop(0.55, '#86c7e9'); ciel.addColorStop(1, '#d3eef4');
    c.fillStyle = ciel;
    c.fillRect(0, 0, w, h);
    // Les nuages : des grappes de boules blanches, douces, plus plates en dessous
    for (let k = 0; k < Math.round(largeurM * 1.2); k++) {
      const cx = en(0, w), cy = en(h * 0.06, h * 0.34), t = en(28, 64);
      for (let j = 0; j < 14; j++) {
        const x = cx + en(-2.4, 2.4) * t, y = cy + en(-0.55, 0.25) * t, r = t * en(0.45, 0.95);
        const d = c.createRadialGradient(x, y - r * 0.2, 0, x, y, r);
        d.addColorStop(0, 'rgba(255,255,255,0.9)'); d.addColorStop(0.55, 'rgba(250,252,255,0.5)'); d.addColorStop(1, 'rgba(236,244,250,0)');
        c.fillStyle = d;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }
    // Le fond de verdure, bleuté par la distance : un atoll est plat, c'est une lisière d'arbres (des cimes rondes,
    // presque à la même hauteur), avec de petits cocotiers qui dépassent
    for (let k = 0; k < Math.round(largeurM * 1.3); k++) {
      cocotierPeint(c, en(0, w), Y(1.5), en(0.55, 0.95) * PX, en(-0.25, 0.25), en(0.45, 0.6), ['#6f9e84', '#7aa98e'], '#7b9584', en);
    }
    c.fillStyle = '#80ad95';
    c.fillRect(0, Y(1.45), w, h - Y(1.45));
    for (let x = -20; x < w + 20; x += en(14, 24)) {
      const r = en(16, 30), y = Y(1.45 + 0.07 * bruitDetailleExpo(x / 90, numero * 3.1, 2, 2)) + en(-4, 6);
      c.fillStyle = al() < 0.5 ? '#80ad95' : '#86b39b';
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    // Les grands cocotiers peints (pas devant le passage)
    const nb = Math.max(2, Math.round(largeurM / 2.2));
    for (let k = 0; k < nb; k++) {
      let x = (k + en(0.2, 0.8)) / nb * w;
      if (!loinDuPassage(x)) x = x < (passage[0] + passage[1]) / 2 * PX ? passage[0] * PX - 90 : passage[1] * PX + 90;
      cocotierPeint(c, x, Y(en(0.3, 0.5)), en(2.3, 3.0) * PX, en(-0.3, 0.3), en(0.95, 1.25),
                    ['#3f7e3a', '#4b8f43', '#5aa04d', '#86c160'], '#9a8466', en);
    }
    // Les buissons du devant, avec des fleurs (hibiscus rouges et roses, frangipaniers blancs)
    for (let x = en(-60, 0); x < w + 60; x += en(110, 190)) {
      const haut = en(0.55, 1.25) * PX, large = en(150, 260);
      buissonPeint(c, x, Y(0.22), large, haut, ['#2c6531', '#377635', '#468a40', '#5a9f4b', '#77b45a'], en);
      for (let f = 0; f < Math.round(en(2, 7)); f++) {
        const fx = x + en(-0.4, 0.4) * large, fy = Y(0.22) - en(0.25, 0.9) * haut;
        if (al() < 0.6) fleur(c, fx, fy, en(7, 11), al() < 0.6 ? '#d63a3c' : '#e8678d', '#f3d36b');
        else fleur(c, fx, fy, en(6, 9), '#fbf6ec', '#f2c94c');
      }
    }
    // Le sable du bas, avec l'ombre des buissons
    const sable = c.createLinearGradient(0, Y(0.32), 0, h);
    sable.addColorStop(0, 'rgba(226,207,162,0)'); sable.addColorStop(0.35, '#e2cfa2'); sable.addColorStop(1, '#d9c597');
    c.fillStyle = sable;
    c.fillRect(0, Y(0.32), w, h - Y(0.32));
    // Un peu plus sombre dans les coins (les murs s'y rejoignent)
    for (const [x0, x1] of [[0, 90], [w, w - 90]]) {
      const d = c.createLinearGradient(x0, 0, x1, 0);
      d.addColorStop(0, 'rgba(40,50,40,0.18)'); d.addColorStop(1, 'rgba(40,50,40,0)');
      c.fillStyle = d;
      c.fillRect(Math.min(x0, x1), 0, 90, h);
    }
    return textureExpo(THREE, toile);
  }
  // Un cocotier peint : un tronc courbe annelé, une couronne de palmes (une nervure, et ses folioles qui pendent)
  function cocotierPeint(c, x0, yBase, haut, penche, e, verts, tronc, en) {
    const xH = x0 + penche * haut, yH = yBase - haut;
    const qx = x0 + penche * haut * 0.15, qy = yBase - haut * 0.6;
    const point = (u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * qx + u * u * xH, (1 - u) * (1 - u) * yBase + 2 * (1 - u) * u * qy + u * u * yH];
    c.lineCap = 'round';
    for (let s = 0; s < 30; s++) {
      const [ax, ay] = point(s / 30), [bx, by] = point((s + 1) / 30);
      c.strokeStyle = tronc;
      c.lineWidth = (15 - 7 * s / 30) * e;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      if (s % 2 === 0) {                                          // les anneaux
        c.strokeStyle = 'rgba(70,55,40,0.35)';
        c.lineWidth = 1.2 * e;
        c.beginPath(); c.moveTo(ax - 6 * e, ay); c.lineTo(ax + 6 * e, ay + 1); c.stroke();
      }
    }
    for (let k = 0; k < 10; k++) {
      const a = Math.PI + k / 9 * Math.PI + en(-0.12, 0.12);       // de la gauche à la droite, par le haut
      const lg = en(70, 115) * e;
      const ex = xH + Math.cos(a) * lg, ey = yH + Math.sin(a) * lg * 0.45 + lg * 0.6;
      const cx = xH + Math.cos(a) * lg * 0.5, cy = yH + Math.sin(a) * lg * 0.7 - lg * 0.05;
      const sur = (u) => [(1 - u) * (1 - u) * xH + 2 * (1 - u) * u * cx + u * u * ex, (1 - u) * (1 - u) * yH + 2 * (1 - u) * u * cy + u * u * ey];
      for (let s = 0.08; s < 1; s += 0.04) {
        const [px, py] = sur(s), [qx2, qy2] = sur(Math.min(1, s + 0.02));
        let tx = qx2 - px, ty = qy2 - py;
        const n = Math.hypot(tx, ty) || 1;
        tx /= n; ty /= n;
        const fl = (1 - s) * 24 * e + 6 * e;
        for (const cote of [-1, 1]) {
          c.strokeStyle = verts[Math.floor(en(0, verts.length))];
          c.lineWidth = 1.7 * e;
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(px + (-ty * cote * 0.7 + tx * 0.45) * fl, py + (tx * cote * 0.7 + ty * 0.45 + 0.6) * fl);
          c.stroke();
        }
      }
      c.strokeStyle = '#5b7a37';
      c.lineWidth = 2.2 * e;
      c.beginPath(); c.moveTo(xH, yH); c.quadraticCurveTo(cx, cy, ex, ey); c.stroke();
    }
    for (let k = 0; k < 4; k++) {                                 // les noix de coco
      c.fillStyle = k % 2 ? '#6b5a2c' : '#7d7034';
      c.beginPath(); c.arc(xH + en(-8, 8) * e, yH + en(4, 12) * e, 5 * e, 0, Math.PI * 2); c.fill();
    }
  }
  // Un buisson peint : un dôme de feuilles (plus claires en haut, comme éclairées par le soleil)
  function buissonPeint(c, x, yBase, large, haut, verts, en) {
    for (let k = 0; k < large * haut / 70; k++) {
      const u = en(-0.5, 0.5), v = en(0, 1) * Math.cos(u * Math.PI * 0.9);
      const px = x + u * large, py = yBase - v * haut;
      const teinte = Math.min(verts.length - 1, Math.floor(v * verts.length * 0.8 + en(0, 1.6)));
      c.fillStyle = verts[teinte];
      c.beginPath();
      c.ellipse(px, py, en(7, 15), en(4, 8), en(0, Math.PI), 0, Math.PI * 2);
      c.fill();
    }
  }
  function fleur(c, x, y, r, petale, coeur) {
    c.fillStyle = petale;
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2;
      c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.35, a, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = coeur;
    c.beginPath(); c.arc(x, y, r * 0.22, 0, Math.PI * 2); c.fill();
  }
  // Le plafond : le ciel, plus clair du côté du soleil (derrière nous quand on regarde la baie)
  function peindrePlafond() {
    const w = Math.round(L * 120), h = Math.round(W * 120);
    const [toile, c] = toileExpo(w, h);
    const sx = w * 0.3, sy = h * 0.92;                            // (le soleil : vers l'entrée, à gauche)
    const d = c.createRadialGradient(sx, sy, 0, sx, sy, w * 0.9);
    d.addColorStop(0, '#fffbe8'); d.addColorStop(0.12, '#e9f6f8'); d.addColorStop(0.5, '#86c7e9'); d.addColorStop(1, '#4da2d6');
    c.fillStyle = d;
    c.fillRect(0, 0, w, h);
    let gr = 77;
    const al = () => { gr = (gr * 16807) % 2147483647; return (gr - 1) / 2147483646; };
    for (let k = 0; k < 9; k++) {
      const cx = al() * w, cy = al() * h * 0.8, t = 20 + al() * 30;
      for (let j = 0; j < 12; j++) {
        const x = cx + (al() - 0.5) * 4.5 * t, y = cy + (al() - 0.5) * 1.4 * t, r = t * (0.5 + al() * 0.5);
        const n = c.createRadialGradient(x, y, 0, x, y, r);
        n.addColorStop(0, 'rgba(255,255,255,0.8)'); n.addColorStop(1, 'rgba(240,248,252,0)');
        c.fillStyle = n;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }
    return textureExpo(THREE, toile);
  }

  // Les matériaux peints ne sont pas éclairés par les lampes (comme un fond de diorama) : la tempête les assombrit
  const peints = [];
  const matPeint = (texture) => {
    const m = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
    peints.push(m);
    return m;
  };
  // Un mur peint, dans un plan vertical : le long de x (z fixe) ou le long de z (x fixe), de u1 à u2, du sol au
  // plafond ; passage : [u1, u2, haut] (une ouverture qui part du sol) ; fenetre : [u1, u2, bas, haut]
  function murPeint(axe, fixe, u1, u2, texture, { passage = null, fenetre = null } = {}) {
    const forme = new THREE.Shape();
    forme.moveTo(u1, 0);
    if (passage) { forme.lineTo(passage[0], 0); forme.lineTo(passage[0], passage[2]); forme.lineTo(passage[1], passage[2]); forme.lineTo(passage[1], 0); }
    forme.lineTo(u2, 0); forme.lineTo(u2, HG); forme.lineTo(u1, HG); forme.closePath();
    if (fenetre) {
      const t = new THREE.Path();
      t.moveTo(fenetre[0], fenetre[2]); t.lineTo(fenetre[1], fenetre[2]); t.lineTo(fenetre[1], fenetre[3]); t.lineTo(fenetre[0], fenetre[3]);
      t.closePath();
      forme.holes.push(t);
    }
    const geo = new THREE.ShapeGeometry(forme);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i);
      uv.setXY(i, (u - u1) / (u2 - u1), v / HG);
      if (axe === 'x') p.setXYZ(i, u, v, fixe); else p.setXYZ(i, fixe, v, u);
    }
    const m = new THREE.Mesh(geo, matPeint(texture));
    groupe.add(m);
    return m;
  }
  murPeint('x', Z1, XG, XD, peindreCrique(L, 1, { passage: [-WP / 2 - XG, WP / 2 - XG] }), { passage: [-WP / 2, WP / 2, HP] });
  murPeint('z', XG, Z2, Z1, peindreCrique(W, 2));
  murPeint('z', XD, Z2, Z1, peindreCrique(W, 3));
  murPeint('x', Z2, XG, XD, peindreCrique(L, 4), { fenetre: [BG, BD, BAIE.bas, BH] });
  {
    const plafond = new THREE.Mesh(new THREE.PlaneGeometry(L, W).rotateX(Math.PI / 2), matPeint(peindrePlafond()));
    plafond.position.set(DX, HG, ZM);
    groupe.add(plafond);
  }

  // =====================================================================
  //  LE SOL DE SABLE (de petites bosses, plus plat près des murs) ; LE SABLE QUI GAGNE LE COULOIR
  // =====================================================================
  {
    const geo = new THREE.PlaneGeometry(L, W, Math.round(L / 0.1), Math.round(W / 0.1)).rotateX(-Math.PI / 2);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + DX, z = p.getZ(i) + ZM;
      const bord = Math.min(x - XG, XD - x, Z1 - z, z - Z2);
      const bosse = 0.07 * bruitDetailleExpo(x * 0.55 + 3, z * 0.55, 3, 3) * lisse(0, 0.9, bord);
      p.setXYZ(i, x, 0.018 + bosse, z);
      uv.setXY(i, x / 1.5, z / 1.5);
    }
    geo.computeVertexNormals();
    groupe.add(new THREE.Mesh(geo, matSable));
  }
  // Le couloir : le sable avance sur le parquet, de plus en plus épais vers la salle (et un peu dans la galerie)
  {
    const [toile, c] = toileExpo(256, 64);
    const image = c.createImageData(256, 64);
    for (let j = 0; j < 64; j++) {
      for (let i = 0; i < 256; i++) {
        const u = i / 255, v = j / 63;
        const bord = 0.32 * (bruitDetailleExpo(u * 6, v * 3, 21, 4) - 0.5);
        const a = lisse(0.05, 0.55, u + bord) * 255;
        const k = (j * 256 + i) * 4;
        image.data[k] = image.data[k + 1] = image.data[k + 2] = a;
        image.data[k + 3] = 255;
      }
    }
    c.putImageData(image, 0, 0);
    const masque = textureExpo(THREE, toile);
    masque.colorSpace = THREE.NoColorSpace;
    const z0 = MUR + 0.7, longueur = z0 - Z1 + 0.05;           // (de 70 cm dans la galerie jusqu'à la salle)
    const geo = new THREE.PlaneGeometry(longueur, WP + 0.2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
    // (u va de la galerie vers la salle ; la texture du sable suit le monde)
    const p = geo.attributes.position, uv = geo.attributes.uv, uv2 = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) + (z0 + Z1 - 0.05) / 2;
      p.setXYZ(i, x, 0.009, z);
      uv2.push((z0 - z) / longueur, (x + WP / 2 + 0.1) / (WP + 0.2));
      uv.setXY(i, x / 1.5, z / 1.5);
    }
    geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uv2, 2));
    const mat = new THREE.MeshStandardMaterial({ map: texSable, color: 0xfff7ea, roughness: 1, alphaMap: masque, transparent: true,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    masque.channel = 1;                                           // (le masque suit uv1 : de la galerie vers la salle)
    groupe.add(new THREE.Mesh(geo, mat));
  }
  // Les petits tas de sable : au pied des murs, contre l'appui de la baie, et sur les côtés du couloir
  {
    const pieces = [];
    const tas = (x, z, longueur, haut, profond, rot) => pieces.push(
      new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2).deleteAttribute('uv').toNonIndexed()
        .scale(longueur, haut, profond).rotateY(rot).translate(x, 0.01, z));
    for (let k = 0; k < 8; k++) tas(entre(XG + 0.4, XD - 0.4), Z2 + 0.42, entre(0.5, 1.0), entre(0.06, 0.13), entre(0.3, 0.5), 0);
    for (let k = 0; k < 4; k++) tas(XG + 0.05, entre(Z2 + 0.4, Z1 - 0.4), entre(0.4, 0.8), entre(0.06, 0.14), entre(0.25, 0.4), Math.PI / 2);
    for (let k = 0; k < 4; k++) tas(XD - 0.05, entre(Z2 + 0.4, Z1 - 0.4), entre(0.4, 0.8), entre(0.06, 0.14), entre(0.25, 0.4), Math.PI / 2);
    for (const s of [-1, 1]) {
      tas(s * entre(WP / 2 + 0.3, WP / 2 + 0.9), Z1 - 0.05, entre(0.4, 0.7), entre(0.06, 0.12), entre(0.2, 0.35), 0);
      tas(s * (WP / 2 - 0.05), Z1 + 0.25, 0.45, 0.05, 0.14, Math.PI / 2);
    }
    groupe.add(new THREE.Mesh(mergeGeometries(pieces), matSableUni));
  }

  // =====================================================================
  //  LA BAIE VITRÉE : un cadre de bois blanchi par le sel et le soleil, deux montants, un appui (la vitre et ce
  //  qu'on voit à travers : js/tuvalu-3d.js) ; l'encadrement du passage, côté salle
  // =====================================================================
  const matBoisBlanc = new THREE.MeshStandardMaterial({ color: 0xe6dfcf, roughness: 0.82 });
  const matBoisBrut = new THREE.MeshStandardMaterial({ color: 0x8d6b48, roughness: 0.85 });
  const boite = (x1, x2, y1, y2, z1, z2, materiau) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), materiau);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    groupe.add(m);
    return m;
  };
  {
    const C = 0.13;                                               // la largeur du cadre
    boite(BG - C, BG, BAIE.bas - 0.05, BH + C, Z2 - 0.08, Z2 + 0.07, matBoisBlanc);            // les côtés
    boite(BD, BD + C, BAIE.bas - 0.05, BH + C, Z2 - 0.08, Z2 + 0.07, matBoisBlanc);
    boite(BG - C, BD + C, BH, BH + C, Z2 - 0.08, Z2 + 0.07, matBoisBlanc);                     // le haut
    boite(BG - C - 0.06, BD + C + 0.06, BAIE.bas - 0.06, BAIE.bas, Z2 - 0.08, Z2 + 0.3, matBoisBlanc);   // l'appui
    boite(BG - C, BD + C, 0, BAIE.bas - 0.06, Z2 - 0.02, Z2 + 0.24, matBoisBrut);               // sous l'appui
    // les deux montants : une grande vitre au milieu (la légende y tient), deux plus étroites sur les côtés
    for (const k of [-1, 1]) boite(DX + k * MONTANT - 0.04, DX + k * MONTANT + 0.04, BAIE.bas, BH, Z2 - 0.03, Z2 + 0.06, matBoisBlanc);
    // l'encadrement du passage, côté salle : deux poteaux et un linteau en bois brut
    for (const s of [-1, 1]) boite(s * WP / 2 - (s < 0 ? 0.16 : 0), s * WP / 2 + (s > 0 ? 0.16 : 0), 0, HP + 0.16, Z1 - 0.06, Z1 + 0.02, matBoisBrut);
    boite(-WP / 2 - 0.16, WP / 2 + 0.16, HP, HP + 0.16, Z1 - 0.06, Z1 + 0.02, matBoisBrut);
  }
  // Le plafond du couloir (les lampes de la salle ne l'éclairent pas assez : il a sa propre lueur, comme les plafonds
  // du musée)
  {
    const longueur = MUR + LC + EP;
    const plafond = new THREE.Mesh(new THREE.PlaneGeometry(WP, longueur).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xe0d8ca, roughness: 0.9, emissive: 0xc9c1b3, emissiveIntensity: 0.55 }));
    plafond.position.set(0, HP - 0.003, MUR - longueur / 2);
    groupe.add(plafond);
  }

  // =====================================================================
  //  LES COCOTIERS : un tronc courbe et annelé, une couronne de palmes (des feuilles découpées dans une image),
  //  des noix de coco. Ils bougent un peu (plus fort pendant la tempête).
  // =====================================================================
  const texPalme = (() => {
    const [toile, c] = toileExpo(512, 128);
    c.lineCap = 'round';
    for (let x = 10; x < 500; x += 5) {
      const u = x / 512, lg = (1 - u * 0.75) * 56;
      for (const s of [-1, 1]) {
        c.strokeStyle = ['#3f7d34', '#4a8c3c', '#5a9c45', '#2f6a2c'][Math.floor(alea() * 4)];
        c.lineWidth = 4.5 - 2.5 * u;
        c.beginPath(); c.moveTo(x, 64); c.lineTo(x + lg * 0.55, 64 + s * lg); c.stroke();
      }
    }
    c.strokeStyle = '#a9b46a'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(0, 64); c.lineTo(512, 64); c.stroke();
    return textureExpo(THREE, toile);
  })();
  const matPalme = new THREE.MeshStandardMaterial({ map: texPalme, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 });
  const texTronc = (() => {
    const [toile, c] = toileExpo(64, 256);
    c.fillStyle = '#8b765a'; c.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 9 + Math.floor(alea() * 4)) {
      c.fillStyle = 'rgba(60,46,32,0.55)'; c.fillRect(0, y, 64, 2.5);
      c.fillStyle = 'rgba(190,172,140,0.35)'; c.fillRect(0, y + 2.5, 64, 1.5);
    }
    for (let k = 0; k < 300; k++) { c.fillStyle = `rgba(50,40,30,${entre(0.05, 0.2)})`; c.fillRect(entre(0, 64), entre(0, 256), 1, entre(3, 9)); }
    const t = textureExpo(THREE, toile); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const matTronc = new THREE.MeshStandardMaterial({ map: texTronc, roughness: 0.9 });
  const matCoco = new THREE.MeshStandardMaterial({ color: 0x6d5f2e, roughness: 0.6 });
  const couronnes = [];
  function cocotier(x, z, haut, direction, courbe, taille = 1) {
    const g = new THREE.Group();
    // le tronc, courbé vers « direction » (un angle autour de y)
    const geo = new THREE.CylinderGeometry(0.1 * taille, 0.16 * taille, haut, 10, 18).translate(0, haut / 2, 0);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), k = y / haut;
      p.setX(i, p.getX(i) + courbe * haut * k * k);
      uv.setY(i, uv.getY(i) * haut / 0.9);
    }
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, matTronc));
    // la couronne : 11 palmes, des jeunes dressées aux vieilles qui retombent
    const couronne = new THREE.Group();
    couronne.position.set(courbe * haut, haut, 0);
    const palmes = [];
    for (let k = 0; k < 11; k++) {
      const lg = (1.3 + alea() * 0.5) * taille, larg = 0.62 * taille;
      const pg = new THREE.PlaneGeometry(lg, larg, 12, 2).rotateX(-Math.PI / 2);
      const pp = pg.attributes.position;
      const retombe = 0.35 + 0.5 * alea();
      for (let i = 0; i < pp.count; i++) {
        const s = pp.getX(i) + lg / 2, l = pp.getZ(i);
        pp.setXYZ(i, s, -retombe * (s / lg) ** 2 * lg + 0.12 * Math.abs(l) * (1 - s / lg), l);
      }
      pg.rotateZ(0.9 - 1.1 * (k % 3) / 2 - 0.25 * alea()).rotateY(k / 11 * Math.PI * 2 + alea() * 0.3);
      palmes.push(pg);
    }
    couronne.add(new THREE.Mesh(mergeGeometries(palmes), matPalme));
    for (let k = 0; k < 4; k++) {
      const n = new THREE.Mesh(new THREE.SphereGeometry(0.075 * taille, 10, 8).scale(1, 1.1, 1), matCoco);
      n.position.set(Math.cos(k * 1.7) * 0.12 * taille, -0.12 * taille, Math.sin(k * 1.7) * 0.12 * taille);
      couronne.add(n);
    }
    g.add(couronne);
    g.position.set(x, 0, z);
    g.rotation.y = direction;
    groupe.add(g);
    couronnes.push({ couronne, phase: alea() * 6 });
    return g;
  }
  // (devant à gauche, grand, penché vers la salle ; au fond à droite, penché vers la baie ; un jeune devant à droite)
  cocotier(XG + 0.75, Z1 - 0.6, 2.75, 0.88, 0.16, 0.85);
  cocotier(XD - 0.65, Z2 + 0.75, 2.55, Math.PI - 0.35, 0.13, 0.85);
  cocotier(XD - 0.55, Z1 - 0.55, 1.35, 2.3, 0.12, 0.6);

  // =====================================================================
  //  LA PIROGUE À BALANCIER (le long du mur de gauche), ET LES PETITES CHOSES DE LA PLAGE
  // =====================================================================
  {
    const g = new THREE.Group();
    const bois = new THREE.MeshStandardMaterial({ color: 0x7a5333, roughness: 0.75, side: THREE.DoubleSide });
    const boisClair = new THREE.MeshStandardMaterial({ color: 0x9c7b52, roughness: 0.8 });
    const coque = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.27, 0.3, 1.35), bois);
    coque.position.y = 0.3;
    const bord = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 48).rotateX(Math.PI / 2).scale(0.27, 1, 1.35), boisClair);
    bord.position.y = 0.3;
    const ama = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.5, 4, 10).rotateX(Math.PI / 2), boisClair);
    ama.position.set(-0.8, 0.07, 0);
    g.add(coque, bord, ama);
    for (const z of [-0.45, 0.45]) {
      const iako = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.0, 8).rotateZ(Math.PI / 2), boisClair);
      iako.position.set(-0.42, 0.31, z);
      const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 6), boisClair);
      pied.position.set(-0.8, 0.19, z);
      g.add(iako, pied);
    }
    const pagaie = new THREE.Group();                             // la pagaie, posée en travers
    const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 8), boisClair);
    const pale = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.09, 0.26, 0.015), boisClair);
    pale.position.y = -0.62;
    pagaie.add(manche, pale);
    pagaie.rotation.set(Math.PI / 2, 0, 1.2);
    pagaie.position.set(0.05, 0.34, 0.2);
    g.add(pagaie);
    g.position.set(XG + 1.3, 0.02, ZM - 0.3);
    g.rotation.y = 0.06;
    groupe.add(g);
  }
  {
    const pieces = { coco: [], coquillage: [], etoile: [], bois: [], herbe: [] };
    // des noix de coco tombées
    for (const [x, z] of [[XG + 1.35, Z1 - 0.35], [XG + 0.4, Z1 - 1.1], [XD - 1.1, Z2 + 0.5], [XD - 0.9, Z1 - 0.95], [DX - 0.6, Z2 + 1.4]]) {
      pieces.coco.push(new THREE.SphereGeometry(0.09, 12, 9).scale(1, 0.85, 1.15).rotateY(alea() * 3).translate(x, 0.09, z));
    }
    // des coquillages (des cônes et des coques) et deux étoiles de mer, près de la baie
    for (let k = 0; k < 9; k++) {
      const x = entre(XG + 0.6, XD - 0.6), z = entre(Z2 + 0.4, Z1 - 0.4);
      pieces.coquillage.push(k % 2
        ? new THREE.ConeGeometry(0.025, 0.07, 7).rotateZ(Math.PI / 2).rotateY(alea() * 6).translate(x, 0.035, z)
        : new THREE.SphereGeometry(0.035, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 0.85).rotateY(alea() * 6).translate(x, 0.02, z));
    }
    const etoile = new THREE.Shape();
    for (let k = 0; k <= 10; k++) {
      const a = k / 10 * Math.PI * 2, r = k % 2 ? 0.035 : 0.11;
      if (k === 0) etoile.moveTo(Math.cos(a) * r, Math.sin(a) * r); else etoile.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    for (const [x, z, a] of [[DX + 1.2, Z2 + 0.75, 0.4], [DX - 1.9, Z2 + 1.1, 1.3]]) {
      pieces.etoile.push(new THREE.ExtrudeGeometry(etoile, { depth: 0.018, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 })
        .rotateX(-Math.PI / 2).rotateY(a).translate(x, 0.03, z));
    }
    // un tronc de bois flotté, au fond à gauche
    pieces.bois.push(new THREE.CylinderGeometry(0.07, 0.1, 1.5, 9).rotateZ(Math.PI / 2 - 0.05).rotateY(0.25).translate(XG + 1.2, 0.09, Z2 + 0.35));
    pieces.bois.push(new THREE.CylinderGeometry(0.03, 0.045, 0.45, 7).rotateZ(0.9).translate(XG + 1.55, 0.2, Z2 + 0.45));
    // des touffes d'herbe de dune, au pied des murs
    for (let k = 0; k < 10; k++) {
      const surGauche = k < 4, surDroite = k >= 4 && k < 7;
      const x = surGauche ? XG + 0.25 : surDroite ? XD - 0.25 : entre(XG + 0.5, XD - 0.5);
      const z = surGauche || surDroite ? entre(Z2 + 0.5, Z1 - 0.3) : Z2 + 0.45;
      for (let j = 0; j < 9; j++) {
        pieces.herbe.push(new THREE.ConeGeometry(0.012, entre(0.25, 0.5), 3).translate(0, 0.15, 0)
          .rotateX(entre(-0.5, 0.5)).rotateZ(entre(-0.5, 0.5)).translate(x + entre(-0.08, 0.08), 0.02, z + entre(-0.08, 0.08)));
      }
    }
    const couleurs = { coco: 0x5e4a26, coquillage: 0xefe2cf, etoile: 0xd8643a, bois: 0x8e8270, herbe: 0x8ba04c };
    for (const [nom, geos] of Object.entries(pieces)) {
      if (!geos.length) continue;
      const liste = geos.map((g) => { if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv'); return g; });
      groupe.add(new THREE.Mesh(mergeGeometries(liste), new THREE.MeshStandardMaterial({ color: couleurs[nom], roughness: 0.85 })));
    }
  }

  // =====================================================================
  //  LA LUMIÈRE DU JOUR (chaude, du côté de l'entrée ; plus bleue, du côté de la baie)
  // =====================================================================
  const soleil = new THREE.PointLight(0xfff0d8, 9, 4.6, 1.2);
  soleil.position.set(DX - 1.4, HG - 0.4, Z1 - 1.3);
  const jour = new THREE.PointLight(0xe6f2ff, 6, 4.6, 1.2);
  jour.position.set(DX + 1.4, HG - 0.5, Z2 + 1.1);
  groupe.add(soleil, jour);

  // =====================================================================
  //  LES COLLISIONS, LA PLACE DE L'AFFICHE, CE QUI BOUGE
  // =====================================================================
  const blocs = [
    [XG - EP, -WP / 2, Z1, Z1 + EP], [WP / 2, XD + EP, Z1, Z1 + EP],     // le mur d'entrée, de chaque côté du passage
    [XG - EP, XD + EP, Z2 - EP, Z2 + 0.3],                               // le mur du fond (et l'appui de la baie)
    [XG - EP, XG, Z2 - EP, Z1 + EP], [XD, XD + EP, Z2 - EP, Z1 + EP],    // les murs de côté
    [XG + 0.6, XG + 1.7, ZM - 1.75, ZM + 1.15],                          // la pirogue
    [XG + 0.6, XG + 0.95, Z1 - 0.75, Z1 - 0.45],                         // les cocotiers
    [XD - 0.8, XD - 0.5, Z2 + 0.6, Z2 + 0.9], [XD - 0.7, XD - 0.4, Z1 - 0.7, Z1 - 0.4],
  ];
  const affiche = { x: XD - 0.01, y: 1.75, z: ZM, rotation: -Math.PI / 2, face: { x: -1, z: 0 }, xLecture: XD - 1.3, zLecture: ZM };

  const teinte = new THREE.Color();
  let horloge = 0, vent = 0;
  return {
    groupe, blocs, affiche,
    baie: { x: DX, y: BAIE.bas + BAIE.hauteur / 2, z: Z2, largeurMilieu: 2 * MONTANT - 0.08 },
    // dans la salle (ou dans son couloir) ; sur le sable (pour le bruit des pas)
    dansLaSalle: (x, z) => (x > XG - 0.2 && x < XD + 0.2 && z < Z1 + EP && z > Z2 - EP) || (Math.abs(x) < WP / 2 + 0.2 && z < 0.05 && z >= Z1),
    surLeSable: (x, z) => z < -LC * 0.35 && x > XG - 0.2 && x < XD + 0.2 && z > Z2 - EP,
    animer(dt) {
      horloge += dt;
      for (const { couronne, phase } of couronnes) {
        couronne.rotation.z = (0.015 + 0.05 * vent) * Math.sin(horloge * (0.8 + 1.2 * vent) + phase);
        couronne.rotation.x = (0.01 + 0.04 * vent) * Math.cos(horloge * 0.9 + phase);
      }
    },
    meteo(tempete, eclair) {
      vent = tempete;
      const k = 1 - 0.5 * tempete + 0.8 * eclair;
      teinte.setRGB(k * (1 - 0.18 * tempete), k * (1 - 0.1 * tempete), k);
      for (const m of peints) m.color.copy(teinte);
      soleil.intensity = 9 * (1 - 0.65 * tempete) + 16 * eclair;
      jour.intensity = 6 * (1 - 0.45 * tempete) + 12 * eclair;
    },
  };
}
