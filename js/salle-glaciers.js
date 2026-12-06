// =====================================================================
//  LA SALLE DES GLACIERS (à côté de la salle 2010 – 2020)
// =====================================================================
// creerSalleGlaciers(THREE, outils, options) : un petit couloir ouvert (sans porte) qui part du mur de
//   droite de la salle 2010 – 2020, puis une petite salle toute en glace, comme dans un glacier ou en
//   Antarctique : un sol de glace avec de la neige, des murs et un plafond de glace bosselés, des
//   stalactites de glace, une lumière froide et de petits cristaux de glace qui flottent dans l'air.
//   Dans le couloir, la glace gagne peu à peu : au début, on voit encore la pierre et le parquet du
//   musée, puis du givre, puis seulement de la glace (les murs de pierre du couloir sont faits dans
//   index.html ; ici, la glace qui les recouvre).
//   options : { longueurCouloir, largeurPassage, hauteurPassage (le couloir), largeur (la salle, de son
//               entrée à son fond), longueur (la salle, d'un côté à l'autre), hauteur, epaisseur (des murs
//               de glace), murSalle (l'épaisseur du mur de la salle 2010 – 2020), reflets (ce que la glace
//               reflète) }
//   Repère : x = 0 à la face extérieure du mur de la salle 2010 – 2020 (là où commence le couloir), le
//   couloir puis la salle vers les x positifs ; z = 0 au milieu du couloir ; y = 0 : le sol du musée.
//   Renvoie { groupe, blocs (les murs de glace, pour les collisions : [x1, x2, z1, z2]),
//             places (les 5 places des affiches : { x, y, z, rotation, face: { x, z }, xLecture, zLecture },
//             dans l'ordre : mur de gauche, les trois du fond de gauche à droite, mur de droite, quand on
//             entre), animer(dt) }.

function creerSalleGlaciers(THREE, outils, options) {
  const { mergeGeometries } = outils;
  const LC = options.longueurCouloir ?? 1.6;
  const WP = options.largeurPassage ?? 2.4, HP = options.hauteurPassage ?? 3.0;
  const W = options.largeur ?? 4.3, L = options.longueur ?? 7.6, HG = options.hauteur ?? 4.0;
  const EP = options.epaisseur ?? 0.3;
  const MUR = options.murSalle ?? 0.4;          // l'épaisseur du mur de la salle 2010 – 2020 (avant le couloir)
  const reflets = options.reflets || null;
  const lisse = lisseExpo;
  let graine = 1957;
  const alea = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
  const entre = (a, b) => a + alea() * (b - a);
  const groupe = new THREE.Group();

  const X1 = LC + EP, X2 = LC + EP + W;        // l'intérieur de la salle, de son entrée à son fond (en x)
  const XM = (X1 + X2) / 2;

  // =====================================================================
  //  LES TEXTURES : la glace (murs, plafond, sol), la neige, et le givre qui avance dans le couloir
  // =====================================================================
  function textureGlace(clair, fonce, nbFissures) {
    const [toile, c] = toileExpo(512, 512);
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, clair);
    g.addColorStop(1, fonce);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    // De grandes taches plus bleues, plus profondes
    for (let k = 0; k < 40; k++) {
      const x = entre(0, 512), y = entre(0, 512), r = entre(30, 110);
      const d = c.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, `rgba(${Math.round(entre(70, 120))}, ${Math.round(entre(150, 190))}, ${Math.round(entre(205, 230))}, ${entre(0.12, 0.3)})`);
      d.addColorStop(1, 'rgba(120, 180, 215, 0)');
      c.fillStyle = d;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // Des traînées claires (de l'eau qui a gelé en coulant)
    for (let k = 0; k < 50; k++) {
      c.strokeStyle = `rgba(255, 255, 255, ${entre(0.08, 0.22)})`;
      c.lineWidth = entre(1, 4);
      c.beginPath();
      let x = entre(0, 512), y = entre(-50, 512);
      c.moveTo(x, y);
      for (let s = 0; s < 8; s++) { x += entre(-6, 6); y += entre(10, 30); c.lineTo(x, y); }
      c.stroke();
    }
    // Des fissures blanches, avec leur ombre bleue
    for (let k = 0; k < nbFissures; k++) {
      let x = entre(0, 512), y = entre(0, 512), a = entre(0, Math.PI * 2);
      const points = [[x, y]];
      for (let s = 0, n = Math.round(entre(4, 12)); s < n; s++) {
        a += entre(-0.7, 0.7);
        x += Math.cos(a) * entre(8, 22);
        y += Math.sin(a) * entre(8, 22);
        points.push([x, y]);
      }
      for (const [couleur, decalage, epaisseur] of [['rgba(60, 120, 165, 0.35)', 1.5, 2], ['rgba(255, 255, 255, 0.6)', 0, 1.2]]) {
        c.strokeStyle = couleur;
        c.lineWidth = epaisseur;
        c.beginPath();
        points.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px + decalage, py + decalage));
        c.stroke();
      }
    }
    // De petites bulles d'air prises dans la glace
    for (let k = 0; k < 260; k++) {
      c.fillStyle = `rgba(255, 255, 255, ${entre(0.25, 0.6)})`;
      c.beginPath();
      c.arc(entre(0, 512), entre(0, 512), entre(0.6, 2.4), 0, Math.PI * 2);
      c.fill();
    }
    const texture = textureExpo(THREE, toile);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }
  const texMur = textureGlace('#e6f5fb', '#a9d6ea', 26);
  const texSol = textureGlace('#cfe9f4', '#8cc3dc', 34);

  const [toileNeige, cN] = toileExpo(256, 256);
  cN.fillStyle = '#f3f7fa';
  cN.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 1400; k++) {
    cN.fillStyle = alea() < 0.5 ? `rgba(190, 205, 220, ${entre(0.1, 0.3)})` : `rgba(255, 255, 255, ${entre(0.4, 0.9)})`;
    cN.fillRect(entre(0, 256), entre(0, 256), entre(1, 3), entre(1, 3));
  }
  const texNeige = textureExpo(THREE, toileNeige);
  texNeige.wrapS = texNeige.wrapT = THREE.RepeatWrapping;

  // Le givre du couloir : noir (pas de glace) au début, blanc (que de la glace) vers la fin, avec un
  // bord qui avance en dents de scie, comme du givre qui pousse (en gris : lu par alphaMap)
  const [toileGivre, cG] = toileExpo(512, 128);
  {
    const image = cG.createImageData(512, 128);
    for (let j = 0; j < 128; j++) {
      for (let i = 0; i < 512; i++) {
        const u = i / 511, v = j / 127;
        const bord = 0.28 * (bruitDetailleExpo(u * 7, v * 3, 11, 4) - 0.5);
        const a = lisse(0.12, 0.62, u + bord) * 255;
        const k = (j * 512 + i) * 4;
        image.data[k] = image.data[k + 1] = image.data[k + 2] = a;
        image.data[k + 3] = 255;
      }
    }
    cG.putImageData(image, 0, 0);
  }
  const texGivre = textureExpo(THREE, toileGivre);
  texGivre.colorSpace = THREE.NoColorSpace;

  // =====================================================================
  //  LES MATÉRIAUX
  // =====================================================================
  const matMur = new THREE.MeshStandardMaterial({ map: texMur, color: 0xbcdaea, roughness: 0.22, metalness: 0.05,
    emissive: 0x174a5e, emissiveIntensity: 0.3, envMap: reflets, envMapIntensity: 0.6 });
  const matSol = new THREE.MeshStandardMaterial({ map: texSol, color: 0xa9cde0, roughness: 0.08, metalness: 0.1,
    emissive: 0x0f3546, emissiveIntensity: 0.25, envMap: reflets, envMapIntensity: 0.9 });
  const matNeige = new THREE.MeshStandardMaterial({ map: texNeige, color: 0xe6eef3, roughness: 1,
    emissive: 0x24343c, emissiveIntensity: 0.12 });
  const matStalactite = new THREE.MeshStandardMaterial({ color: 0xd8f1fb, roughness: 0.08, metalness: 0.05,
    transparent: true, opacity: 0.82, emissive: 0x2a6077, emissiveIntensity: 0.4, envMap: reflets, envMapIntensity: 1.1 });
  // La glace qui recouvre peu à peu le couloir (transparente au début, opaque à la fin)
  // (emissive : sa propre lueur, pour une glace tournée vers le bas, que les lampes du dessus n'éclairent pas)
  const matGivre = (texture, emissive = 0x174a5e, force = 0.3) => new THREE.MeshStandardMaterial({ map: texture,
    color: 0xbcdaea, alphaMap: texGivre, transparent: true, depthWrite: false, roughness: 0.2, metalness: 0.05,
    emissive, emissiveIntensity: force, envMap: reflets, envMapIntensity: 0.6,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  // =====================================================================
  //  LES MURS ET LE PLAFOND DE GLACE : bosselés (creusés vers l'arrière, jamais vers la salle), lisses
  //  sur leurs bords pour bien se raccorder dans les coins
  // =====================================================================
  // Une plaque de glace de « largeur » sur « hauteur », dans le plan (x, y), tournée vers les z positifs,
  // son coin en bas à gauche en (0, 0). La texture se répète tous les 1,6 m.
  function plaqueGlace(largeur, hauteur, numero, profondeur = 0.2) {
    const geo = new THREE.PlaneGeometry(largeur, hauteur, Math.max(2, Math.round(largeur / 0.12)), Math.max(2, Math.round(hauteur / 0.12)))
      .translate(largeur / 2, hauteur / 2, 0);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const bord = Math.min(x, largeur - x, y, hauteur - y);
      const creux = bruitDetailleExpo(x * 1.4 + numero * 13, y * 1.4, numero, 3);
      p.setZ(i, -profondeur * lisse(0, 0.35, bord) * lisse(0.25, 0.85, creux));
      uv.setXY(i, (x + numero * 0.37) / 1.6, y / 1.6);
    }
    geo.computeVertexNormals();
    return geo;
  }
  function poser(geo, materiau, x, y, z, ry = 0, rx = 0) {
    const m = new THREE.Mesh(geo, materiau);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0, 'YXZ');
    groupe.add(m);
    return m;
  }
  // Le mur du fond (tourné vers l'entrée : vers les x négatifs)
  poser(plaqueGlace(L, HG, 1), matMur, X2, 0, -L / 2, -Math.PI / 2);
  // Les murs de côté
  poser(plaqueGlace(W, HG, 2), matMur, X1, 0, -L / 2, 0);                 // à gauche quand on entre (z négatifs)
  poser(plaqueGlace(W, HG, 3), matMur, X2, 0, L / 2, Math.PI);            // à droite
  // Le mur d'entrée, autour du passage (tourné vers le fond : vers les x positifs)
  poser(plaqueGlace(L / 2 - WP / 2, HG, 4), matMur, X1, 0, -WP / 2, Math.PI / 2);
  poser(plaqueGlace(L / 2 - WP / 2, HG, 5), matMur, X1, 0, L / 2, Math.PI / 2);
  poser(plaqueGlace(WP, HG - HP, 6, 0.1), matMur, X1, HP, WP / 2, Math.PI / 2);
  // Le plafond (tourné vers le bas)
  poser(plaqueGlace(W, L, 7, 0.25), matMur, X1, HG, -L / 2, 0, Math.PI / 2);

  // Le sol de glace, brillant
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), matSol);
  sol.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? L : W) / 2; });
  sol.position.set(XM, 0.012, 0);
  groupe.add(sol);

  // =====================================================================
  //  LE COULOIR : un plafond, et la glace qui recouvre peu à peu ses murs, son plafond et son sol
  // =====================================================================
  const LCT = LC + EP;                          // le couloir va jusqu'à l'intérieur de la salle
  // (les lampes sont au-dessus de lui et ne l'éclairent pas : il a sa propre lueur, comme les plafonds du musée)
  // (il commence dès le mur de la salle 2010 – 2020, sous le haut de son ouverture, sinon tout noir)
  const plafondCouloir = new THREE.Mesh(new THREE.PlaneGeometry(LCT + MUR, WP).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe0d8ca, roughness: 0.9, emissive: 0xc9c1b3, emissiveIntensity: 0.55 }));
  plafondCouloir.position.set((LCT - MUR) / 2, HP - 0.003, 0);
  groupe.add(plafondCouloir);
  // Une plaque de givre : u (de 0 à 1) va toujours du début du couloir vers la salle
  function plaqueGivre(largeur, hauteur, retourner = false) {
    const geo = new THREE.PlaneGeometry(largeur, hauteur);
    if (retourner) {
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    }
    return geo;
  }
  const texMurCouloir = texMur.clone();
  texMurCouloir.repeat.set(LCT / 1.6, HP / 1.6);
  texMurCouloir.needsUpdate = true;
  const texSolCouloir = texSol.clone();
  texSolCouloir.repeat.set(LCT / 2, WP / 2);
  texSolCouloir.needsUpdate = true;
  const givreMur = matGivre(texMurCouloir), givreSol = matGivre(texSolCouloir), givrePlafond = matGivre(texMurCouloir, 0x9cc6da, 0.6);
  const decale = 0.075;                         // devant les murs de pierre (et leur plinthe)
  poser(plaqueGivre(LCT, HP), givreMur, LCT / 2, HP / 2, -WP / 2 + decale, 0);
  poser(plaqueGivre(LCT, HP, true), givreMur, LCT / 2, HP / 2, WP / 2 - decale, Math.PI);
  poser(plaqueGivre(LCT, WP), givrePlafond, LCT / 2, HP - 0.01, 0, 0, Math.PI / 2);
  poser(plaqueGivre(LCT, WP), givreSol, LCT / 2, 0.008, 0, 0, -Math.PI / 2);

  // =====================================================================
  //  LA NEIGE : des plaques sur le sol et des congères au pied des murs (de plus en plus vers la salle)
  // =====================================================================
  {
    const pieces = [];
    const plaque = (x, z, r, allonge, rot) => pieces.push(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2)
      .scale(r * allonge, 1, r).rotateY(rot).translate(x, 0.016 + 0.001 * pieces.length % 0.004, z));
    for (let k = 0; k < 16; k++) plaque(entre(X1 + 0.3, X2 - 0.3), entre(-L / 2 + 0.3, L / 2 - 0.3), entre(0.25, 0.7), entre(1, 2), entre(0, 3));
    for (let k = 0; k < 5; k++) plaque(entre(LC * 0.55, LCT), entre(-WP / 2 + 0.3, WP / 2 - 0.3), entre(0.12, 0.3), entre(1, 1.8), entre(0, 3));
    // Les congères : des bosses de neige allongées, au pied des murs
    const congere = (x, z, longueur, haut, profond, rot) => pieces.push(
      new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).deleteAttribute('uv').toNonIndexed()
        .scale(longueur, haut, profond).rotateY(rot).translate(x, 0, z));
    for (let k = 0; k < 7; k++) congere(entre(X1 + 0.4, X2 - 0.4), -L / 2 + 0.05, entre(0.4, 0.9), entre(0.1, 0.22), entre(0.25, 0.45), 0);
    for (let k = 0; k < 7; k++) congere(entre(X1 + 0.4, X2 - 0.4), L / 2 - 0.05, entre(0.4, 0.9), entre(0.1, 0.22), entre(0.25, 0.45), 0);
    for (let k = 0; k < 9; k++) congere(X2 - 0.05, entre(-L / 2 + 0.4, L / 2 - 0.4), entre(0.4, 0.9), entre(0.1, 0.24), entre(0.25, 0.45), Math.PI / 2);
    for (const s of [-1, 1]) {
      congere(X1 + 0.05, s * entre(WP / 2 + 0.5, L / 2 - 0.4), entre(0.4, 0.8), entre(0.1, 0.2), entre(0.25, 0.4), Math.PI / 2);
      congere(LC * 0.8, s * (WP / 2 - 0.05), 0.35, 0.08, 0.18, 0);
    }
    const geos = pieces.map((g) => { if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv'); return g; });
    const neige = new THREE.Mesh(mergeGeometries(geos), matNeige);
    // (sans coordonnées de texture : la neige est unie, juste un peu bleutée par la lumière)
    neige.material = matNeige.clone();
    neige.material.map = null;
    groupe.add(neige);
  }

  // =====================================================================
  //  LES STALACTITES DE GLACE, au plafond de la salle (et quelques petites au bout du couloir)
  // =====================================================================
  {
    const pieces = [];
    const stalactite = (x, z, yHaut, r, longueur) => pieces.push(new THREE.ConeGeometry(r, longueur, 7, 1).rotateX(Math.PI)
      .translate(x, yHaut - longueur / 2, z));
    for (let k = 0; k < 55; k++) {
      const x = entre(X1 + 0.2, X2 - 0.2), z = entre(-L / 2 + 0.2, L / 2 - 0.2);
      // plus longues près des murs, plus courtes au milieu (on ne se cogne pas la tête)
      const pres = 1 - Math.min(x - X1, X2 - x, z + L / 2, L / 2 - z) / (W / 2);
      stalactite(x, z, HG - 0.02, entre(0.025, 0.07), entre(0.12, 0.35) + 0.45 * pres * alea());
    }
    for (let k = 0; k < 10; k++) {
      const x = entre(LC * 0.5, LCT - 0.05);
      stalactite(x, entre(-WP / 2 + 0.15, WP / 2 - 0.15), HP - 0.01, entre(0.015, 0.035), entre(0.05, 0.18) * (x / LCT));
    }
    groupe.add(new THREE.Mesh(mergeGeometries(pieces.map((g) => g.toNonIndexed())), matStalactite));
  }

  // =====================================================================
  //  LA LUMIÈRE FROIDE, et de petits cristaux de glace qui flottent et scintillent
  // =====================================================================
  const lumiere = new THREE.PointLight(0xcfe6ff, 14, 6.5, 1.3);
  lumiere.position.set(XM, HG - 0.7, 0);
  groupe.add(lumiere);
  const NB = 180;
  const positions = new Float32Array(NB * 3), vitesses = [];
  for (let k = 0; k < NB; k++) {
    positions.set([entre(X1 + 0.1, X2 - 0.1), entre(0.2, HG - 0.3), entre(-L / 2 + 0.1, L / 2 - 0.1)], k * 3);
    vitesses.push([entre(-0.04, 0.04), entre(-0.06, -0.015), entre(-0.04, 0.04)]);
  }
  const geoCristaux = new THREE.BufferGeometry();
  geoCristaux.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const [toileCristal, cC] = toileExpo(64, 64);
  {
    const d = cC.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, 'rgba(255, 255, 255, 1)');
    d.addColorStop(0.35, 'rgba(220, 240, 255, 0.55)');
    d.addColorStop(1, 'rgba(200, 230, 255, 0)');
    cC.fillStyle = d;
    cC.fillRect(0, 0, 64, 64);
  }
  const matCristaux = new THREE.PointsMaterial({ map: textureExpo(THREE, toileCristal), size: 0.035, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
  const cristaux = new THREE.Points(geoCristaux, matCristaux);
  groupe.add(cristaux);

  // =====================================================================
  //  LES COLLISIONS ET LES PLACES DES AFFICHES
  // =====================================================================
  const blocs = [
    [LC, X1, -L / 2 - EP, -WP / 2], [LC, X1, WP / 2, L / 2 + EP],        // le mur d'entrée, de chaque côté du passage
    [X2, X2 + EP, -L / 2 - EP, L / 2 + EP],                              // le mur du fond
    [LC, X2 + EP, -L / 2 - EP, -L / 2], [LC, X2 + EP, L / 2, L / 2 + EP], // les murs de côté
  ];
  const Y_AFFICHE = 1.75, LECTURE = 1.3, PAS = 1.52 + 0.45;
  const places = [
    { x: XM, y: Y_AFFICHE, z: -L / 2 + 0.01, rotation: 0, face: { x: 0, z: 1 }, xLecture: XM, zLecture: -L / 2 + LECTURE },
    ...[-1, 0, 1].map((k) => ({ x: X2 - 0.01, y: Y_AFFICHE, z: k * PAS, rotation: -Math.PI / 2, face: { x: -1, z: 0 },
                                xLecture: X2 - LECTURE, zLecture: k * PAS })),
    { x: XM, y: Y_AFFICHE, z: L / 2 - 0.01, rotation: Math.PI, face: { x: 0, z: -1 }, xLecture: XM, zLecture: L / 2 - LECTURE },
  ];

  let horloge = 0;
  return {
    groupe, blocs, places,
    animer(dt) {
      horloge += dt;
      const p = geoCristaux.attributes.position;
      for (let k = 0; k < NB; k++) {
        const [vx, vy, vz] = vitesses[k];
        let x = p.getX(k) + (vx + 0.02 * Math.sin(horloge * 0.7 + k)) * dt, y = p.getY(k) + vy * dt, z = p.getZ(k) + vz * dt;
        if (y < 0.1) y = HG - 0.3;
        if (x < X1 + 0.1 || x > X2 - 0.1) vitesses[k][0] = -vx;
        if (z < -L / 2 + 0.1 || z > L / 2 - 0.1) vitesses[k][2] = -vz;
        p.setXYZ(k, x, y, z);
      }
      p.needsUpdate = true;
      matCristaux.opacity = 0.65 + 0.2 * Math.sin(horloge * 2.3);
    },
  };
}
