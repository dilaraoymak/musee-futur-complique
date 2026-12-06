// =====================================================================
//  LES SONS DU JEU
// =====================================================================
// creerSonEnBoucle(fichier, { volume, fondu, reprise }) : un son d'ambiance (la forêt de 1800...) qui
//   tourne en boucle sans qu'on entende où il recommence : un peu avant la fin, une deuxième copie du
//   son repart, et les deux se fondent l'une dans l'autre pendant « fondu » secondes.
//   Le son est lu par des balises <audio> : ça marche aussi en double-cliquant sur index.html.
//   volume  : le volume le plus fort (de 0 à 1) ;
//   reprise : où la boucle repart, en secondes (après le tout début du fichier, s'il commence en silence).
//   Renvoie :
//     allerVers(niveau, duree) : le son monte ou baisse doucement jusqu'à ce niveau (de 0 : silence,
//                                à 1 : le volume le plus fort), en « duree » secondes ;
//     maj(dt)                  : à appeler à chaque image ;
//     debloquer()              : à appeler pendant un clic du joueur (les navigateurs refusent de
//                                jouer un son tant qu'on n'a pas cliqué dans la page).
//   Quand le niveau arrive à 0, le son s'arrête (il reprend là où il en était s'il remonte).
//
// (plus bas : creerSonsCourts, pour les petits bruits : les pas, les portes, les leviers...)
//
// creerSon(fichier, { volume, boucle }) : un son qu'on joue d'un coup (l'alarme, la glace qui craque...),
//   en boucle ou une seule fois. Renvoie :
//     jouer()          : le joue depuis le début ;
//     arreter()        : l'arrête ;
//     suspendre(oui)   : le met en pause pendant les menus du jeu, puis le reprend là où il en était ;
//     regler(niveau)   : change son volume (de 0 : silence, à 1 : son volume normal), pour le faire
//                        baisser doucement ;
//     debloquer()      : comme pour creerSonEnBoucle (à appeler pendant un clic du joueur).

function creerSonEnBoucle(fichier, { volume = 1, fondu = 4, reprise = 0 } = {}) {
  const pistes = [new Audio(fichier), new Audio(fichier)];
  for (const piste of pistes) {
    piste.preload = 'auto';
    piste.volume = 0;
  }
  let active = 0;                    // la piste qu'on entend
  let enchaine = false;              // vrai pendant le fondu : l'autre piste a déjà repris le début
  let enLecture = false;
  let niveau = 0, cible = 0, vitesse = 1;

  const jouer = (piste) => { const p = piste.play(); if (p) p.catch(() => {}); };
  function arreter() {
    for (const piste of pistes) piste.pause();
    enLecture = false;
  }
  // Quand la page est cachée (un autre onglet...), le jeu s'arrête : le son aussi
  document.addEventListener('visibilitychange', () => { if (document.hidden) arreter(); });

  function maj(dt) {
    // Le niveau va doucement vers la cible
    const pas = vitesse * dt;
    niveau += Math.max(-pas, Math.min(pas, cible - niveau));
    if (niveau <= 0) {
      niveau = 0;
      if (enLecture) arreter();
      return;
    }
    if (document.hidden) return;
    let a = pistes[active], b = pistes[1 - active];
    if (!enLecture) {
      jouer(a);
      if (enchaine) jouer(b);
      enLecture = true;
    }
    // La boucle : un peu avant la fin, l'autre piste repart du début (après la reprise)
    const duree = a.duration;
    if (!enchaine && duree && (a.currentTime > duree - fondu || a.ended)) {
      b.currentTime = reprise;
      jouer(b);
      enchaine = true;
    }
    let gainA = 1, gainB = 0;
    if (enchaine) {
      // Le fondu suit le temps de la nouvelle piste : il reste juste, même si le jeu ralentit
      const k = Math.min(1, Math.max(0, (b.currentTime - reprise) / fondu));
      gainA = Math.cos(k * Math.PI / 2);
      gainB = Math.sin(k * Math.PI / 2);
      if (k >= 1 || a.ended) {
        a.pause();
        active = 1 - active;
        enchaine = false;
        [a, b] = [b, a];
        gainA = 1;
        gainB = 0;
      }
    }
    // Le niveau au carré : la baisse s'entend plus régulière (l'oreille est ainsi faite)
    const v = volume * niveau * niveau;
    a.volume = Math.min(1, v * gainA);
    b.volume = Math.min(1, v * gainB);
  }

  return {
    pistes,                          // les deux balises <audio> (pour vérifier)
    get niveau() { return niveau; },
    allerVers(nouveau, duree) {
      cible = Math.min(1, Math.max(0, nouveau));
      vitesse = Math.max(Math.abs(cible - niveau), 0.001) / Math.max(duree, 0.001);
    },
    maj,
    debloquer() {
      // On lance la piste sans bruit pendant le clic : ensuite, le navigateur la laisse jouer
      if (enLecture) return;
      const piste = pistes[active];
      piste.volume = 0;
      const p = piste.play();
      if (p) p.then(() => { if (!enLecture) piste.pause(); }).catch(() => {});
    },
  };
}

function creerSon(fichier, { volume = 1, boucle = false } = {}) {
  const audio = new Audio(fichier);
  audio.preload = 'auto';
  audio.loop = boucle;
  audio.volume = volume;
  let actif = false;                 // le jeu veut l'entendre
  let suspendu = false;              // mis en pause pendant un menu
  const jouerAudio = () => { const p = audio.play(); if (p) p.catch(() => {}); };
  audio.addEventListener('ended', () => { if (!audio.loop) actif = false; });
  // Quand la page est cachée, le jeu s'arrête : le son aussi (il reprend avec le jeu)
  document.addEventListener('visibilitychange', () => { if (document.hidden && actif && !audio.paused) { audio.pause(); suspendu = true; } });
  return {
    audio,
    jouer() {
      actif = true;
      suspendu = false;
      audio.volume = volume;
      audio.currentTime = 0;
      jouerAudio();
    },
    arreter() {
      actif = false;
      suspendu = false;
      audio.pause();
    },
    regler(niveau) {
      audio.volume = volume * Math.min(1, Math.max(0, niveau));
    },
    suspendre(oui) {
      if (!actif) return;
      if (oui && !audio.paused) { audio.pause(); suspendu = true; }
      else if (!oui && suspendu && !document.hidden) { suspendu = false; jouerAudio(); }
    },
    debloquer() {
      if (actif) return;
      audio.volume = 0;
      const p = audio.play();
      if (p) p.then(() => { if (!actif) { audio.pause(); audio.currentTime = 0; } audio.volume = volume; })
              .catch(() => { audio.volume = volume; });
    },
  };
}

// creerSonsCourts(fichiers, { volume, variation, copies }) : de petits bruits courts (les pas, une porte, un
//   levier...). À chaque fois, l'un des fichiers au hasard (jamais deux fois de suite le même : avec deux
//   fichiers, ils alternent, comme le tic-tac d'une horloge), un peu plus aigu ou plus grave et un peu plus ou
//   moins fort (variation : 0,08 = jusqu'à 8 %), pour que ça ne sonne jamais exactement pareil. Chaque fichier
//   a plusieurs copies (copies), qui peuvent jouer en même temps. Renvoie :
//     jouer(niveau) : joue un des bruits (niveau : de 0 à 1, multiplié par le volume) ;
//     debloquer()   : comme pour creerSonEnBoucle (à appeler pendant un clic du joueur).
function creerSonsCourts(fichiers, { volume = 1, variation = 0.08, copies = 2 } = {}) {
  const pistes = fichiers.map((fichier) => Array.from({ length: copies }, () => {
    const audio = new Audio(fichier);
    audio.preload = 'auto';
    audio.preservesPitch = audio.webkitPreservesPitch = false;     // plus vite = plus aigu
    return audio;
  }));
  let dernier = -1;
  return {
    pistes,
    jouer(niveau = 1) {
      if (document.hidden || niveau <= 0) return;
      let k = Math.floor(Math.random() * pistes.length);
      if (pistes.length > 1 && k === dernier) k = (k + 1) % pistes.length;
      dernier = k;
      const audio = pistes[k].find((a) => a.paused || a.ended) || pistes[k][0];
      audio.currentTime = 0;
      audio.volume = Math.min(1, Math.max(0, volume * niveau * (1 - variation * Math.random())));
      audio.playbackRate = 1 + variation * (2 * Math.random() - 1);
      const p = audio.play();
      if (p) p.catch(() => {});
    },
    debloquer() {
      for (const liste of pistes) {
        for (const audio of liste) {
          if (!audio.paused) continue;
          audio.muted = true;
          const p = audio.play();
          if (p) p.then(() => { audio.pause(); audio.currentTime = 0; audio.muted = false; }).catch(() => { audio.muted = false; });
        }
      }
    },
  };
}
