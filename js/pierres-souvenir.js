// =====================================================================
//  LES PIERRES DU SOUVENIR (dehors, de part et d'autre de la machine à voyager dans le temps)
// =====================================================================
// Une pierre de granit taillée en pupitre (basse devant, plus haute derrière), posée au bord de l'allée. Sur sa face
// penchée, une plaque de pierre noire polie, avec des citations gravées en lettres dorées et leur référence, plus
// petite, dessous. On la lit de près avec E, comme une pancarte.
// Avant la machine (1800) : une pierre claire, un peu de mousse au pied, de l'herbe verte et quelques fleurs autour.
// Après (2100) : la même pierre, grisée et salie, dans les mauvaises herbes sèches.
//
// creerPierreSouvenir(THREE, { citations, legende, epoque, graine }) :
//   citations : une liste de textes (un paragraphe chacun) ; legende : la référence (les mots entre deux * sont en
//   italique) ; epoque : 'passe' ou 'futur' ; graine : pour le hasard (les herbes autour).
//   La face de la pierre regarde vers les z positifs ; le milieu de la pierre est en (0, 0, 0), posée sur le sol.
//   Renvoie { groupe, panneau, largeur, hauteur, normale, haut, rayon } : de quoi la lire de près (comme une pancarte),
//   et rayon : la place qu'elle prend au sol, herbes comprises.

function creerPierreSouvenir(THREE, { citations = [], legende = '', epoque = 'passe', graine = 1 } = {}) {
  const groupe = new THREE.Group();
  const futur = epoque === 'futur';
  let s = (graine * 7919) % 233280;
  const hasard = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const entre = (a, b) => a + (b - a) * hasard();

  // --- Le granit (une petite image qui se répète : des grains clairs et sombres) ---
  const tGranit = 256;
  const toileGranit = document.createElement('canvas');
  toileGranit.width = toileGranit.height = tGranit;
  {
    const c = toileGranit.getContext('2d');
    c.fillStyle = futur ? '#7c7870' : '#a29d93';
    c.fillRect(0, 0, tGranit, tGranit);
    for (let i = 0; i < 2600; i++) {
      const clair = hasard() < 0.5;
      c.fillStyle = clair ? `rgba(235, 230, 220, ${entre(0.15, 0.45)})` : `rgba(40, 38, 35, ${entre(0.15, 0.5)})`;
      const r = entre(0.6, 2.2);
      c.fillRect(hasard() * tGranit, hasard() * tGranit, r, r);
    }
    if (futur) {                                   // des coulures de suie
      for (let i = 0; i < 14; i++) {
        const x = hasard() * tGranit, l = entre(3, 9);
        const g = c.createLinearGradient(0, 0, 0, tGranit);
        g.addColorStop(0, 'rgba(20, 18, 15, 0)');
        g.addColorStop(entre(0.3, 0.7), `rgba(20, 18, 15, ${entre(0.15, 0.3)})`);
        g.addColorStop(1, 'rgba(20, 18, 15, 0.05)');
        c.fillStyle = g;
        c.fillRect(x, 0, l, tGranit);
      }
    }
  }
  const texGranit = new THREE.CanvasTexture(toileGranit);
  texGranit.colorSpace = THREE.SRGBColorSpace;
  texGranit.wrapS = texGranit.wrapT = THREE.RepeatWrapping;
  texGranit.repeat.set(1.6, 1.6);

  // --- La pierre : un bloc taillé en pupitre, les arêtes arrondies ---
  // Profil (de côté) : devant, en bas, puis derrière ; extrudé sur la largeur de la pierre.
  const L = 1.7, P = 0.8, hDevant = 0.42, hDerriere = 1.02, arrondi = 0.045;
  const profil = new THREE.Shape();
  profil.moveTo(-P / 2, -0.05);                     // (u : vers l'arrière ; v : la hauteur ; un peu sous le sol)
  profil.lineTo(P / 2, -0.05);
  profil.lineTo(P / 2, hDerriere);
  profil.lineTo(-P / 2, hDevant);
  profil.closePath();
  const geoPierre = new THREE.ExtrudeGeometry(profil, { depth: L, bevelEnabled: true, bevelThickness: arrondi,
                                                         bevelSize: arrondi, bevelSegments: 3 });
  geoPierre.translate(0, 0, -L / 2).rotateY(Math.PI / 2);      // (u devient -z : le devant est vers les z positifs)
  geoPierre.computeVertexNormals();
  // De la mousse au pied (1800), ou une salissure sombre (2100) : plus on est bas, plus c'est marqué
  {
    const pos = geoPierre.attributes.position, couleurs = [];
    const bas = futur ? new THREE.Color(0x4a4236) : new THREE.Color(0x6f8a4a), haut = new THREE.Color(0xffffff);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), x = pos.getX(i);
      const part = Math.max(0, Math.min(1, (0.32 + 0.08 * Math.sin(x * 7.3) - y) / 0.32));
      c.copy(haut).lerp(bas, part * (futur ? 0.8 : 0.9));
      couleurs.push(c.r, c.g, c.b);
    }
    geoPierre.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
  }
  const pierre = new THREE.Mesh(geoPierre, new THREE.MeshStandardMaterial({ map: texGranit, vertexColors: true, roughness: 0.92 }));
  groupe.add(pierre);

  // --- La face penchée : où elle est, et dans quelle direction elle regarde ---
  const pente = Math.atan2(hDerriere - hDevant, P);                       // (par rapport à l'horizontale)
  const normale = new THREE.Vector3(0, Math.cos(pente), Math.sin(pente));
  const milieuFace = new THREE.Vector3(0, (hDevant + hDerriere) / 2, 0).addScaledVector(normale, arrondi);
  const longueurFace = Math.hypot(P, hDerriere - hDevant);

  // --- La plaque de pierre noire polie, un peu en relief, avec ses citations ---
  const lPlaque = L - 0.2, hPlaque = longueurFace - 0.14;
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(lPlaque + 0.04, hPlaque + 0.04, 0.02),
    new THREE.MeshStandardMaterial({ color: futur ? 0x1c1b1a : 0x161616, roughness: futur ? 0.55 : 0.28, metalness: 0.1 }));
  plaque.position.copy(milieuFace).addScaledVector(normale, 0.01);
  plaque.rotation.x = -(Math.PI / 2 - pente);
  groupe.add(plaque);
  const largeur = lPlaque, hauteur = hPlaque;
  const LT = 2304, HT = Math.round(LT * hauteur / largeur);
  const toile = document.createElement('canvas');
  toile.width = LT; toile.height = HT;
  dessinerCitations(toile.getContext('2d'), LT, HT, citations, legende, futur, hasard);
  const texte = new THREE.CanvasTexture(toile);
  texte.colorSpace = THREE.SRGBColorSpace;
  texte.anisotropy = 8;
  const panneau = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur),
    new THREE.MeshBasicMaterial({ map: texte, color: futur ? 0xc4c4c4 : 0xdedede, toneMapped: false }));
  panneau.position.copy(milieuFace).addScaledVector(normale, 0.0215);
  panneau.rotation.x = -(Math.PI / 2 - pente);
  groupe.add(panneau);

  // --- Autour : de l'herbe et quelques fleurs (1800), ou des mauvaises herbes sèches (2100) ---
  groupe.add(creerHerbesAutour(THREE, { L, P, futur, hasard, entre }));

  return { groupe, panneau, largeur, hauteur, normale: new THREE.Vector3(0, 0, 1), haut: new THREE.Vector3(0, 1, 0),
           rayon: Math.hypot(L / 2, P / 2) + 0.45 };
}

// Les citations, gravées en lettres dorées sur la pierre noire, et la référence dessous, plus petite. La taille des
// lettres est la plus grande qui laisse tout tenir sur la plaque.
function dessinerCitations(c, LT, HT, citations, legende, futur, hasard) {
  // le fond : la pierre noire polie, avec un grain très fin, un double filet doré
  const fond = c.createLinearGradient(0, 0, LT, HT);
  fond.addColorStop(0, futur ? '#2b2926' : '#262628');
  fond.addColorStop(1, futur ? '#1f1d1b' : '#19191b');
  c.fillStyle = fond;
  c.fillRect(0, 0, LT, HT);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = `rgba(255, 255, 255, ${0.02 + 0.05 * hasard()})`;
    c.fillRect(hasard() * LT, hasard() * HT, 1.5, 1.5);
  }
  const dore = futur ? '#b8a479' : '#d9c48f';
  c.strokeStyle = dore;
  c.globalAlpha = 0.75;
  c.lineWidth = 5; c.strokeRect(44, 44, LT - 88, HT - 88);
  c.lineWidth = 2; c.strokeRect(62, 62, LT - 124, HT - 124);
  c.globalAlpha = 1;
  if (futur) {                                     // des taches de saleté, sans gêner la lecture
    for (let i = 0; i < 18; i++) {
      const x = hasard() * LT, y = hasard() * HT, r = 40 + 160 * hasard();
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(70, 60, 45, 0.18)');
      g.addColorStop(1, 'rgba(70, 60, 45, 0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }

  // gravé : une ombre sombre sous des lettres dorées
  ecrireCitations(c, LT, HT, citations, legende, { couleur: futur ? '#d6c69c' : '#ead9a8',
    couleurLegende: futur ? '#b9ad8f' : '#cfc3a3', couleurFilet: dore, ombre: 'rgba(0, 0, 0, 0.9)' });
}

// ecrireCitations(c, LT, HT, citations, legende, options) : écrit des citations (une par paragraphe), centrées, sur
//   une image de LT × HT pixels (c : son contexte de dessin), puis un petit filet et la référence (legende), plus
//   petite. La taille des lettres est la plus grande qui laisse tout tenir. Dans les textes, les mots entre deux *
//   changent d'italique. options : couleur (les citations), couleurLegende, couleurFilet, italique (les citations
//   en italique), ombre (sous les lettres : « gravées »), margeX, margeY (en pixels), tailleMax (la plus grande
//   taille de lettres, en pixels).
function ecrireCitations(c, LT, HT, citations, legende, { couleur = '#ead9a8', couleurLegende = '#cfc3a3',
                         couleurFilet = '#d9c48f', italique = false, ombre = 'rgba(0, 0, 0, 0.9)', margeX = 150,
                         margeY = 120, tailleMax = 76 } = {}) {
  // Un texte coupé en lignes, mot à mot (les mots entre deux * en italique). Renvoie les lignes :
  // [{ morceaux: [[mot, italique]], largeur }]
  const SERIF = 'Georgia, "Times New Roman", serif';
  const police = (taille, italique) => `${italique ? 'italic ' : ''}${taille}px ${SERIF}`;
  function couper(texte, taille, largeurMax, italiqueDeBase = false) {
    // (en français, les guillemets et « : ; ! ? » ne quittent jamais leur mot : une espace insécable les y attache)
    texte = texte.replace(/« /g, '«\u00a0').replace(/ (»|:|;|!|\?)/g, '\u00a0$1');
    const mots = [];
    texte.split('*').forEach((bout, i) => {
      const italique = italiqueDeBase !== (i % 2 === 1);
      for (const mot of bout.split(' ')) if (mot) mots.push([mot, italique]);
      if (bout.endsWith(' ') && mots.length) mots[mots.length - 1].espace = true;
    });
    const lignes = [];
    let ligne = [], l = 0;
    const espace = (italique) => { c.font = police(taille, italique); return c.measureText(' ').width; };
    for (const [mot, italique] of mots) {
      c.font = police(taille, italique);
      const lm = c.measureText(mot).width;
      const avec = ligne.length ? l + espace(italique) + lm : lm;
      if (avec > largeurMax && ligne.length) { lignes.push({ morceaux: ligne, largeur: l }); ligne = [[mot, italique]]; l = lm; }
      else { ligne.push([mot, italique]); l = avec; }
    }
    if (ligne.length) lignes.push({ morceaux: ligne, largeur: l });
    return lignes;
  }
  function ecrire(lignes, taille, y, interligne, couleur) {
    c.fillStyle = couleur;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    for (const { morceaux, largeur } of lignes) {
      let x = (LT - largeur) / 2;
      morceaux.forEach(([mot, italique], k) => {
        c.font = police(taille, italique);
        if (k > 0) x += c.measureText(' ').width;
        c.fillText(mot, x, y);
        x += c.measureText(mot).width;
      });
      y += interligne;
    }
    return y;
  }

  // La plus grande taille de lettres qui laisse tout tenir
  const largeurTexte = LT - 2 * margeX, hauteurDispo = HT - 2 * margeY;
  let choix = null;
  for (let taille = tailleMax; taille >= 26; taille -= 2) {
    const tL = Math.max(24, Math.round(taille * 0.6));
    const paragraphes = citations.map((t) => couper(t, taille, largeurTexte, italique));
    const lignesLegende = couper(legende, tL, largeurTexte * 0.92);
    const hCitations = paragraphes.reduce((h, p) => h + p.length * taille * 1.36, 0) + (paragraphes.length - 1) * taille * 0.55;
    const hTotal = hCitations + taille * 0.9 + lignesLegende.length * tL * 1.34;
    if (hTotal <= hauteurDispo) { choix = { taille, tL, paragraphes, lignesLegende, hTotal, hCitations }; break; }
  }
  if (!choix) return;
  const { taille, tL, paragraphes, lignesLegende, hTotal, hCitations } = choix;
  c.shadowColor = ombre;
  c.shadowOffsetX = 2; c.shadowOffsetY = 3; c.shadowBlur = 2;
  let y = (HT - hTotal) / 2 + taille * 0.95;
  for (const p of paragraphes) y = ecrire(p, taille, y, taille * 1.36, couleur) + taille * 0.55;
  y -= taille * 0.55;
  // un petit filet, puis la référence
  const yFilet = (HT - hTotal) / 2 + hCitations + taille * 0.35;
  c.shadowColor = 'rgba(0, 0, 0, 0)';
  c.fillStyle = couleurFilet;
  c.globalAlpha = 0.7;
  c.fillRect(LT / 2 - 120, yFilet, 240, 3);
  c.globalAlpha = 1;
  c.shadowColor = ombre;
  ecrire(lignesLegende, tL, yFilet + taille * 0.55 + tL * 0.9, tL * 1.34, couleurLegende);
  c.shadowColor = 'rgba(0, 0, 0, 0)';
}

// Des touffes d'herbe tout autour de la pierre (L × P : sa taille au sol), en un seul objet. En 1800 : de l'herbe
// verte, quelques fleurs. En 2100 : des mauvaises herbes sèches et ébouriffées, quelques tiges montées en graines.
function creerHerbesAutour(THREE, { L, P, futur, hasard, entre }) {
  const positions = [], couleurs = [];
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  // un brin : un triangle un peu courbé (deux morceaux), du pied (x, z) vers le haut, penché dans la direction a
  function brin(x, z, h, l, a, penche, bas, haut) {
    const dx = Math.cos(a), dz = Math.sin(a);                 // (la direction où il penche)
    const px = -dz * l / 2, pz = dx * l / 2;                  // (sa largeur, en travers)
    const mi = [x + dx * penche * 0.35, h * 0.55, z + dz * penche * 0.35];
    const bout = [x + dx * penche, h, z + dz * penche];
    const p = [[x - px, 0, z - pz], [x + px, 0, z + pz], [mi[0] - px * 0.6, mi[1], mi[2] - pz * 0.6], [mi[0] + px * 0.6, mi[1], mi[2] + pz * 0.6], bout];
    const cm = c1.copy(bas).lerp(haut, 0.55);
    for (const [i, j, k, cA, cB, cC] of [[0, 1, 3, bas, bas, cm], [0, 3, 2, bas, cm, cm], [2, 3, 4, cm, cm, haut]]) {
      positions.push(...p[i], ...p[j], ...p[k]);
      couleurs.push(cA.r, cA.g, cA.b, cB.r, cB.g, cB.b, cC.r, cC.g, cC.b);
    }
  }
  // une petite fleur ou une tête de graines : un losange plat à plat, tourné vers le ciel, au bout d'une tige
  function tete(x, y, z, r, couleur) {
    const p = [[x - r, y, z], [x, y + r * 0.3, z - r], [x + r, y, z], [x, y + r * 0.3, z + r]];
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) {
      positions.push(...p[i], ...p[j], ...p[k]);
      for (let n = 0; n < 3; n++) couleurs.push(couleur.r, couleur.g, couleur.b);
    }
  }
  const verts = [0x3f6b2a, 0x4e7d31, 0x5f8f3a, 0x6f9a42].map((v) => new THREE.Color(v));
  const secs = [0x6f6a3c, 0x7d7446, 0x857a4c, 0x5f6236, 0x8c8253].map((v) => new THREE.Color(v));
  const fleurs = [0xf4f1e6, 0xf2d64b, 0xb89be0, 0xf4f1e6].map((v) => new THREE.Color(v));
  const graines = [0xe8e2d0, 0xb8a98a].map((v) => new THREE.Color(v));
  // Un point juste autour de la pierre (sur le bord d'un rectangle un peu plus grand qu'elle), loin : de combien il
  // s'en écarte encore ; devant : il est du côté de la plaque (les herbes y sont plus basses, pour ne pas la cacher)
  function pointAutour(loin) {
    const a = L / 2 + 0.14, b = P / 2 + 0.14;
    let u = hasard() * 4 * (a + b);
    if (u < 2 * a) return [-a + u, b + loin, true];
    u -= 2 * a;
    if (u < 2 * b) return [a + loin, b - u, false];
    u -= 2 * b;
    if (u < 2 * a) return [a - u, -b - loin, false];
    u -= 2 * a;
    return [-a - loin, -b + u, false];
  }
  const nbTouffes = futur ? 34 : 40;
  for (let t = 0; t < nbTouffes; t++) {
    const [cx, cz, devant] = pointAutour(entre(0, futur ? 0.45 : 0.32));
    const bas = devant ? 0.6 : 1;                   // (devant la plaque : plus bas)
    const nb = futur ? 5 + Math.floor(hasard() * 5) : 7 + Math.floor(hasard() * 6);
    for (let b = 0; b < nb; b++) {
      const x = cx + entre(-0.07, 0.07), z = cz + entre(-0.07, 0.07);
      if (futur) {
        const sec = secs[Math.floor(hasard() * secs.length)];
        brin(x, z, bas * entre(0.18, 0.62), entre(0.025, 0.05), hasard() * Math.PI * 2, entre(0.05, 0.3), c2.copy(sec).multiplyScalar(0.6), sec);
      } else {
        const vert = verts[Math.floor(hasard() * verts.length)];
        brin(x, z, bas * entre(0.14, 0.38), entre(0.02, 0.035), hasard() * Math.PI * 2, entre(0.02, 0.12), c2.copy(vert).multiplyScalar(0.55), vert);
      }
    }
    if (!futur && hasard() < 0.35) {                // une fleur
      const h = bas * entre(0.2, 0.36);
      brin(cx, cz, h, 0.012, 0, 0.01, verts[0], verts[1]);
      tete(cx, h, cz, entre(0.025, 0.04), fleurs[Math.floor(hasard() * fleurs.length)]);
    }
    if (futur && !devant && hasard() < 0.45) {      // une tige montée en graines (pas devant la plaque)
      const h = entre(0.5, 0.85);
      brin(cx, cz, h, 0.014, hasard() * Math.PI * 2, 0.06, secs[0], secs[2]);
      tete(cx + 0.03, h, cz, entre(0.03, 0.05), graines[Math.floor(hasard() * graines.length)]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 }));
}
