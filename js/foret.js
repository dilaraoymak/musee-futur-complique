// =====================================================================
//  LA FORÊT : épicéas, pins, bouleaux, buissons et herbes hautes
// =====================================================================
// Chaque espèce est fabriquée en quelques variantes, puis "copiée" des centaines
// de fois à des tailles différentes (ce sont des "instances", très rapides à afficher).
//
// creerForet(THREE, outils, options) renvoie un groupe qu'on peut cacher ou montrer.
//   outils  : { mergeGeometries, mergeVertices }
//   options : { alea, distanceClairiere(x, z), exclureHerbe(x, z), centreZ, nbArbres, nbBuissons, nbHerbes, vue }
//   vue (facultatif) : { x, z, max } : les arbres et les buissons à plus de max mètres de (x, z) ne sont pas posés (ils
//   seraient tout à fait dans la brume) ; ils comptent quand même, pour que la forêt reste aussi dense près du joueur
//   et que les autres arbres ne bougent pas.

function creerForet(THREE, outils, options) {
  const { mergeGeometries, mergeVertices } = outils;
  const { alea, distanceClairiere, exclureHerbe } = options;
  const groupe = new THREE.Group();

  // Petit "bruit" : un nombre entre 0 et 1 qui dépend de la position (toujours le même au même endroit)
  function bruit(x, y, z) {
    const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    return s - Math.floor(s);
  }

  // Garde uniquement la forme (pour pouvoir assembler les morceaux entre eux)
  function nettoyer(geo) {
    geo.deleteAttribute('uv');
    geo.deleteAttribute('normal');
    return mergeVertices(geo);
  }

  // Donne une couleur à chaque point de la forme
  function colorer(geo, fonction) {
    const pos = geo.attributes.position;
    const couleurs = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      fonction(c, pos.getX(i), pos.getY(i), pos.getZ(i));
      couleurs[i * 3] = c.r; couleurs[i * 3 + 1] = c.g; couleurs[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    return geo;
  }

  // Une boule de feuillage irrégulière
  function touffe(rayon, detail, cabossage) {
    const geo = nettoyer(new THREE.IcosahedronGeometry(rayon, detail));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const f = 1 + (bruit(x * 1.7, y * 2.1, z * 1.3) - 0.5) * cabossage;
      pos.setXYZ(i, x * f, y * f, z * f);
    }
    return geo;
  }

  // Une branche entre deux points
  function branche(depart, arrivee, rayon) {
    const direction = new THREE.Vector3().subVectors(arrivee, depart);
    const longueur = direction.length();
    const geo = new THREE.CylinderGeometry(rayon * 0.5, rayon, longueur, 5, 1);
    geo.translate(0, longueur / 2, 0);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    geo.translate(depart.x, depart.y, depart.z);
    return geo;
  }

  function tronc(rayonBas, rayonHaut, hauteur) {
    return new THREE.CylinderGeometry(rayonHaut, rayonBas, hauteur, 8, 1).translate(0, hauteur / 2, 0);
  }

  // ----- Textures d'écorce -----
  function texture(largeur, hauteur, dessin) {
    const canvas = document.createElement('canvas');
    canvas.width = largeur; canvas.height = hauteur;
    dessin(canvas.getContext('2d'), largeur, hauteur);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }
  function traitsVerticaux(ctx, l, h, couleurs, nombre) {
    for (let i = 0; i < nombre; i++) {
      ctx.fillStyle = couleurs[i % couleurs.length];
      ctx.fillRect(Math.random() * l, Math.random() * h, 1 + Math.random() * 3, 10 + Math.random() * 60);
    }
  }
  const ecorceEpicea = texture(64, 512, (ctx, l, h) => {
    ctx.fillStyle = '#4b3d33'; ctx.fillRect(0, 0, l, h);
    traitsVerticaux(ctx, l, h, ['#3a2f27', '#5e5047', '#6d625a'], 500);
  });
  const ecorcePin = texture(64, 512, (ctx, l, h) => {
    const degrade = ctx.createLinearGradient(0, 0, 0, h);   // haut du tronc orangé, bas plus sombre
    degrade.addColorStop(0, '#c0703c');
    degrade.addColorStop(0.45, '#a8653a');
    degrade.addColorStop(0.7, '#5a4436');
    degrade.addColorStop(1, '#3f322a');
    ctx.fillStyle = degrade; ctx.fillRect(0, 0, l, h);
    traitsVerticaux(ctx, l, h, ['rgba(40,28,20,0.6)', 'rgba(220,140,80,0.4)'], 400);
  });
  const ecorceBouleau = texture(64, 512, (ctx, l, h) => {
    ctx.fillStyle = '#e9e6dc'; ctx.fillRect(0, 0, l, h);
    for (let i = 0; i < 120; i++) {   // les petites marques noires du bouleau
      ctx.fillStyle = Math.random() < 0.7 ? '#26221e' : '#7d776d';
      ctx.fillRect(Math.random() * l, Math.random() * h, 6 + Math.random() * 22, 2 + Math.random() * 4);
    }
    const bas = ctx.createLinearGradient(0, h * 0.8, 0, h);
    bas.addColorStop(0, 'rgba(40,34,28,0)');
    bas.addColorStop(1, 'rgba(40,34,28,0.9)');
    ctx.fillStyle = bas; ctx.fillRect(0, h * 0.8, l, h * 0.2);
  });

  const matFeuillage = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const matEpicea = new THREE.MeshLambertMaterial({ map: ecorceEpicea });
  const matPin = new THREE.MeshLambertMaterial({ map: ecorcePin });
  const matBouleau = new THREE.MeshLambertMaterial({ map: ecorceBouleau });

  // ----- Épicéa : un sapin en étages de branches tombantes (hauteur de référence 20 m) -----
  function variantEpicea() {
    const morceaux = [];
    const nbEtages = 13;
    for (let k = 0; k < nbEtages; k++) {
      const t = k / (nbEtages - 1);
      const rayon = 0.3 + 2.9 * Math.pow(1 - t, 1.05) * (0.85 + alea() * 0.3);
      const hauteur = 2.5 - t * 1.1;
      let geo = nettoyer(new THREE.ConeGeometry(rayon, hauteur, 11, 2, true));
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const f = Math.hypot(x, z) / rayon;           // 0 à la pointe, 1 au bout des branches
        const n = bruit(x * 3.1 + k, y * 2.3, z * 3.7);
        const etirement = 1 + (n - 0.5) * 0.55 * f;
        x *= etirement; z *= etirement;
        y -= f * f * (0.25 + n * 0.5) * hauteur * 0.4; // les bouts des branches retombent
        pos.setXYZ(i, x, y, z);
      }
      geo.rotateY(alea() * Math.PI * 2);
      geo.translate(0, 3 + t * 16 + hauteur * 0.3, 0);
      colorer(geo, (c, x, y, z) => {
        const f = Math.min(1, Math.hypot(x, z) / 3);
        c.setHSL(0.35 + bruit(x, y, z) * 0.03, 0.42, 0.08 + f * 0.11 + bruit(z, x, y) * 0.03);
      });
      geo.computeVertexNormals();
      morceaux.push(geo);
    }
    return { tronc: tronc(0.32, 0.05, 20), feuillage: mergeGeometries(morceaux), materiau: matEpicea };
  }

  // ----- Pin : long tronc nu et orangé, houppier en haut (hauteur de référence 22 m) -----
  function variantPin() {
    const touffes = [], branches = [tronc(0.34, 0.1, 21)];
    const nb = 6 + Math.floor(alea() * 4);
    for (let i = 0; i < nb; i++) {
      const angle = alea() * Math.PI * 2;
      const y = 14.5 + alea() * 6.5;
      const distance = (0.6 + alea() * 2.2) * (1 - (y - 14.5) / 9);
      const rayon = 1.3 + alea() * 1.2;
      const centre = new THREE.Vector3(Math.cos(angle) * distance, y, Math.sin(angle) * distance);
      const geo = touffe(rayon, 2, 0.6).scale(1, 0.5, 1).translate(centre.x, centre.y, centre.z);
      colorer(geo, (c, x, yy, z) => {
        const dessus = Math.max(0, Math.min(1, (yy - centre.y) / rayon + 0.5));
        c.setHSL(0.29 + bruit(x, yy, z) * 0.04, 0.4, 0.1 + dessus * 0.12);
      });
      geo.computeVertexNormals();
      touffes.push(geo);
      branches.push(branche(new THREE.Vector3(0, y - 1.5, 0), centre, 0.12));
    }
    return { tronc: mergeGeometries(branches), feuillage: mergeGeometries(touffes), materiau: matPin };
  }

  // ----- Bouleau : tronc blanc, feuillage clair et léger (hauteur de référence 15 m) -----
  function variantBouleau() {
    const touffes = [], branches = [tronc(0.17, 0.05, 14.5)];
    const nb = 9 + Math.floor(alea() * 5);
    for (let i = 0; i < nb; i++) {
      const angle = alea() * Math.PI * 2;
      const y = 6.5 + alea() * 8;
      const distance = (0.3 + alea() * 1.6) * (1 - (y - 6.5) / 12);
      const rayon = 0.9 + alea() * 0.9;
      const centre = new THREE.Vector3(Math.cos(angle) * distance, y, Math.sin(angle) * distance);
      const geo = touffe(rayon, 1, 0.8).scale(1, 0.85, 1).translate(centre.x, centre.y, centre.z);
      colorer(geo, (c, x, yy, z) => {
        const dessus = Math.max(0, Math.min(1, (yy - centre.y) / rayon + 0.5));
        c.setHSL(0.22 + bruit(x, yy, z) * 0.05, 0.5, 0.18 + dessus * 0.14);
      });
      geo.computeVertexNormals();
      touffes.push(geo);
      if (i % 2 === 0) branches.push(branche(new THREE.Vector3(0, y - 1.2, 0), centre, 0.06));
    }
    return { tronc: mergeGeometries(branches), feuillage: mergeGeometries(touffes), materiau: matBouleau };
  }

  // ----- Buisson du sous-bois (myrtilles, fougères) -----
  function variantBuisson() {
    const touffes = [];
    const nb = 3 + Math.floor(alea() * 3);
    for (let i = 0; i < nb; i++) {
      const rayon = 0.45 + alea() * 0.4;
      const geo = touffe(rayon, 1, 0.7).scale(1, 0.6, 1)
        .translate((alea() - 0.5) * 1.2, rayon * 0.4, (alea() - 0.5) * 1.2);
      colorer(geo, (c, x, y, z) => c.setHSL(0.26 + bruit(x, y, z) * 0.05, 0.5, 0.12 + y * 0.12));
      geo.computeVertexNormals();
      touffes.push(geo);
    }
    return { feuillage: mergeGeometries(touffes) };
  }

  // ----- Où pousse chaque arbre ? -----
  const especes = {
    epicea: { variantes: [variantEpicea(), variantEpicea(), variantEpicea()], arbres: [] },
    pin: { variantes: [variantPin(), variantPin(), variantPin()], arbres: [] },
    bouleau: { variantes: [variantBouleau(), variantBouleau(), variantBouleau()], arbres: [] },
    buisson: { variantes: [variantBuisson(), variantBuisson()], arbres: [] },
  };

  const centreZ = options.centreZ || 0;
  const vue = options.vue;
  const tropLoin = (x, z) => !!vue && Math.hypot(x - vue.x, z - vue.z) > vue.max;
  let plantes = 0;
  for (let essai = 0; essai < 40000 && plantes < options.nbArbres; essai++) {
    const x = (alea() - 0.5) * 340;
    const z = centreZ + (alea() - 0.5) * 340;
    const d = distanceClairiere(x, z);
    if (d < 1 + bruit(x * 0.1, 0, z * 0.1) * 6) continue;   // lisière irrégulière

    // Les bouleaux aiment la lisière, les pins poussent en groupes, les épicéas partout ailleurs
    const zonePins = Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05 - 0.7);
    let espece = 'epicea';
    if (d < 18 && alea() < 0.4) espece = 'bouleau';
    else if (zonePins > 0.25 && alea() < 0.75) espece = 'pin';
    else if (alea() < 0.1) espece = 'bouleau';

    let taille;
    if (espece === 'epicea') taille = alea() < 0.18 ? 0.12 + alea() * 0.3 : 0.5 + alea() * 0.85;  // quelques jeunes sapins
    else if (espece === 'pin') taille = 0.7 + alea() * 0.6;
    else taille = 0.6 + alea() * 0.6;

    const arbre = { x, z, taille, largeur: 0.8 + alea() * 0.4, angle: alea() * Math.PI * 2,
                    penche: espece === 'bouleau' ? (alea() - 0.5) * 0.12 : (alea() - 0.5) * 0.03 };
    if (!tropLoin(x, z)) especes[espece].arbres.push(arbre);
    plantes++;
  }
  for (let i = 0; i < options.nbBuissons; i++) {
    const x = (alea() - 0.5) * 200;
    const z = centreZ + (alea() - 0.5) * 200;
    const d = distanceClairiere(x, z);
    if (d < bruit(x, 1, z) * 4 || d > 60) continue;
    const buisson = { x, z, taille: 0.6 + alea() * 0.9, largeur: 1, angle: alea() * Math.PI * 2, penche: 0 };
    if (!tropLoin(x, z)) especes.buisson.arbres.push(buisson);
  }

  // ----- On place toutes les copies -----
  const modele = new THREE.Object3D();
  const teinte = new THREE.Color();
  for (const nom in especes) {
    const { variantes, arbres } = especes[nom];
    variantes.forEach((variante, v) => {
      const liste = arbres.filter((_, i) => i % variantes.length === v);
      if (!liste.length) return;
      const feuillage = new THREE.InstancedMesh(variante.feuillage, matFeuillage, liste.length);
      const tronc = variante.tronc ? new THREE.InstancedMesh(variante.tronc, variante.materiau, liste.length) : null;
      liste.forEach((a, i) => {
        modele.position.set(a.x, 0, a.z);
        modele.rotation.set(a.penche, a.angle, a.penche * 0.7);
        modele.scale.set(a.taille * a.largeur, a.taille, a.taille * a.largeur);
        modele.updateMatrix();
        feuillage.setMatrixAt(i, modele.matrix);
        if (tronc) tronc.setMatrixAt(i, modele.matrix);
        const f = 0.85 + alea() * 0.3;
        teinte.setRGB(f, f * (0.95 + alea() * 0.1), f * 0.95);
        feuillage.setColorAt(i, teinte);
      });
      groupe.add(feuillage);
      if (tronc) groupe.add(tronc);
    });
  }

  // ----- Herbes hautes dans la prairie et le sous-bois -----
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const x = 10 + Math.random() * 108;
    const hauteur = 50 + Math.random() * 75;
    ctx.strokeStyle = `hsl(${60 + Math.random() * 40}, ${40 + Math.random() * 25}%, ${35 + Math.random() * 25}%)`;
    ctx.lineWidth = 1.5 + Math.random() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 20, 128 - hauteur / 2, x + (Math.random() - 0.5) * 40, 128 - hauteur);
    ctx.stroke();
  }
  const texHerbe = new THREE.CanvasTexture(canvas);
  texHerbe.colorSpace = THREE.SRGBColorSpace;
  const plan1 = new THREE.PlaneGeometry(1.1, 0.75).translate(0, 0.37, 0);
  const plan2 = plan1.clone().rotateY(Math.PI / 2);
  const geoHerbe = mergeGeometries([plan1, plan2]);
  const herbes = new THREE.InstancedMesh(geoHerbe,
    new THREE.MeshLambertMaterial({ map: texHerbe, alphaTest: 0.4, side: THREE.DoubleSide }), options.nbHerbes);
  let n = 0;
  for (let essai = 0; essai < options.nbHerbes * 3 && n < options.nbHerbes; essai++) {
    const x = (alea() - 0.5) * 150;
    const z = centreZ + (alea() - 0.5) * 150;
    if (exclureHerbe(x, z)) continue;
    const dansBois = distanceClairiere(x, z) > 3;
    modele.position.set(x, 0, z);
    modele.rotation.set(0, alea() * Math.PI, 0);
    const s = 0.6 + alea() * 0.8;
    modele.scale.set(s, s * (dansBois ? 0.8 : 1), s);
    modele.updateMatrix();
    herbes.setMatrixAt(n, modele.matrix);
    if (dansBois) teinte.setRGB(0.55, 0.7, 0.45);
    else teinte.setRGB(1, 0.95 + alea() * 0.1, 0.75);
    herbes.setColorAt(n, teinte);
    n++;
  }
  herbes.count = n;
  groupe.add(herbes);

  return groupe;
}
