/* ===== Dossier d'exemple =====
   Carnet d'une élève inventée (Camille), affiché par « Découvrir avec un exemple » dans le Coaching.
   Même format qu'un dossier importé. Les parties sont inventées, vérifiées avec Stockfish.
   Il n'est jamais mélangé au carnet de l'utilisateur ni mis dans ses sauvegardes : voir D dans js/app.js. */
const DOSSIER_EXEMPLE = {
 "format": "chess-trainer-dossier",
 "version": 1,
 "eleve": "Camille (exemple)",
 "maj": "2026-12-16",
 "profil": [
  [
   "Élève",
   "Camille, un personnage inventé pour montrer à quoi ressemble un carnet rempli"
  ],
  [
   "Niveau",
   "environ 620 en parties rapides"
  ],
  [
   "Bilan analysé",
   "4 parties : 2 victoires, 2 défaites"
  ],
  [
   "Objectif",
   "800, puis 1000"
  ],
  [
   "Format",
   "20 minutes par jour : quelques exercices et une partie"
  ]
 ],
 "priorites": [
  {
   "titre": "Que menace le dernier coup adverse ?",
   "pourquoi": "Le 08/12, la dame en e2 préparait un mat, et la partie s'est arrêtée au 6e coup. Un coup adverse qui semble bizarre a souvent une raison.",
   "liens": [
    [
     "exercices",
     "exemple-b2",
     "Exercice : évite le piège"
    ],
    [
     "lecons",
     "m-etouffe",
     "Leçon : le mat à l'étouffée"
    ]
   ]
  },
  {
   "titre": "Ma pièce peut-elle bouger ? La case est-elle sûre ?",
   "pourquoi": "Le 16/12, le cavalier cloué est parti et la dame a été prise. Le 12/12, 24...Re1 donnait une tour que l'adversaire n'a pas vue.",
   "liens": [
    [
     "exercices",
     "securite",
     "Exercice « pièce en sécurité ? »"
    ],
    [
     "exercices",
     "exemple-c3",
     "Exercice : la tour offerte"
    ],
    [
     "lecons",
     "t-clouage",
     "Leçon : le clouage"
    ]
   ]
  },
  {
   "titre": "Calculer avant de sacrifier",
   "pourquoi": "Le 05/12, 11.Bxh7+ a gagné la partie, mais seulement parce que l'adversaire s'est mal défendu. Le 16/12, c'est l'inverse : le sacrifice 5.Nxe5 marchait et n'a pas été joué.",
   "liens": [
    [
     "exercices",
     "exemple-d1",
     "Exercice : le sacrifice qui marche"
    ],
    [
     "lecons",
     "p-londres",
     "Leçon : Londres, cavalier e5 et attaque"
    ]
   ]
  }
 ],
 "routine": [
  "5 positions « pièce en sécurité ? » pour l'échauffement",
  "1 ligne d'ouverture en révision",
  "1 partie contre Maia, en se demandant à chaque coup ce que menace l'adversaire",
  "Lancer la revue de la partie et l'ajouter au carnet"
 ],
 "tags": {
  "sacrifice": "Sacrifice mal calculé",
  "cloue": "Pièce clouée déplacée"
 },
 "forts": {},
 "parties": [
  {
   "id": "exemple-a",
   "date": "05/12/2026",
   "blancs": "Camille (exemple)",
   "noirs": "Adversaire 1",
   "cadence": "10 min",
   "couleur": "Blancs",
   "resultat": "Victoire par mat (1-0)",
   "ouverture": "Système de Londres",
   "resume": "Ouverture propre et attaque spectaculaire. Le sacrifice en h7 était faux, mais l'adversaire s'est trompé, et le mat en 2 est bien trouvé.",
   "erreurs": [
    "sacrifice"
   ],
   "forts": [
    "ouverture",
    "punit",
    "attaque",
    "mat"
   ],
   "pgn": "[Event \"Exemple du programme\"]\n[Site \"?\"]\n[Date \"2026.12.05\"]\n[Round \"?\"]\n[White \"Camille (exemple)\"]\n[Black \"Adversaire 1\"]\n[Result \"1-0\"]\n[WhiteElo \"612\"]\n[BlackElo \"598\"]\n[Opening \"Système de Londres\"]\n[Annotator \"Coach\"]\n\n{Bilan : une belle attaque, mais elle reposait sur un sacrifice qui ne marchait pas. L'ouverture est propre, le mat final est bien trouvé. À retenir : avant de donner une pièce, cherche la meilleure défense de l'adversaire.} 1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 Bd6 5. Bg3 O-O 6. Bd3 c5 7. c3 Nc6 8. Nbd2 Re8 9. Ne5! {[%csl Ge5] Le plan type du Londres : le cavalier s'installe en e5.} 9... Bxe5 10. dxe5 Nd7 11. Bxh7+? {[%cal Gd3h7,Gd1h5] Le sacrifice est tentant, mais il ne marche pas ici : les Noirs ont de quoi se défendre. 11.Nf3 gardait un petit avantage sans rien risquer.} (11. Nf3 {Le cavalier d2 se rapproche du roi noir, sans rien donner.}) 11... Kxh7 12. Qh5+ Kg8 13. Nf3 b6? {[%csl Ye5] Les Noirs laissent passer leur chance : 13...f6 empêchait le cavalier de venir en g5.} 14. Ng5 {[%cal Rh5h7,Rh5f7] La dame et le cavalier visent h7 et f7.} 14... Nf6?? {La faute décisive. 14...Ncxe5 gardait la case f7 et restait gagnant pour les Noirs.} (14... Ncxe5) 15. exf6 Qxf6 16. Qh7+ Kf8 17. Bd6+! {[%cal Gd6f8] L'échec du fou prépare le retour de la dame en h8.} 17... Ne7 18. Qh8# {La dame mate sur la dernière rangée, avec l'appui du fou d6 et du cavalier g5.} 1-0\n"
  },
  {
   "id": "exemple-b",
   "date": "08/12/2026",
   "blancs": "Adversaire 2",
   "noirs": "Camille (exemple)",
   "cadence": "10 min",
   "couleur": "Noirs",
   "resultat": "Défaite par mat (1-0)",
   "ouverture": "Défense Caro-Kann",
   "resume": "Un piège classique de la Caro-Kann. 5.Qe2 cloue le pion e7, et 5...Ngf6 permet le mat à l'étouffée en d6.",
   "erreurs": [
    "menace"
   ],
   "forts": [],
   "pgn": "[Event \"Exemple du programme\"]\n[Site \"?\"]\n[Date \"2026.12.08\"]\n[Round \"?\"]\n[White \"Adversaire 2\"]\n[Black \"Camille (exemple)\"]\n[Result \"1-0\"]\n[WhiteElo \"640\"]\n[BlackElo \"620\"]\n[Opening \"Défense Caro-Kann\"]\n[Annotator \"Coach\"]\n\n{Bilan : une défaite en six coups, mais une excellente leçon. Tu as joué ton coup prévu sans te demander ce que préparait la dame en e2. Tout le monde tombe un jour dans ce piège : l'important est de ne pas y tomber deux fois.} 1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Qe2 {[%cal Re2e7,Re4d6] Un coup bizarre doit t'alerter : pourquoi la dame bloque-t-elle son propre fou ? Elle cloue le pion e7 sur ton roi.} 5... Ngf6?? {Le coup naturel, et la gaffe. 5...Ndf6 donnait une case de fuite au roi en d7 et attaquait le cavalier e4.} (5... Ndf6) 6. Nd6# {[%cal Re2e8] Mat à l'étouffée : le pion e7 est cloué et ne peut pas prendre le cavalier.} 1-0\n"
  },
  {
   "id": "exemple-c",
   "date": "12/12/2026",
   "blancs": "Adversaire 3",
   "noirs": "Camille (exemple)",
   "cadence": "15+10",
   "couleur": "Noirs",
   "resultat": "Victoire par mat (0-1)",
   "ouverture": "Défense est-indienne",
   "resume": "Tu gagnes une pièce, puis du matériel en plus, et tu finis par un mat. Une seule frayeur : 24...Re1 laissait une tour en prise.",
   "erreurs": [
    "lent",
    "en-prise"
   ],
   "forts": [
    "gratuit",
    "punit",
    "conversion",
    "attaque",
    "mat"
   ],
   "pgn": "[Event \"Exemple du programme\"]\n[Site \"?\"]\n[Date \"2026.12.12\"]\n[Round \"?\"]\n[White \"Adversaire 3\"]\n[Black \"Camille (exemple)\"]\n[Result \"0-1\"]\n[WhiteElo \"605\"]\n[BlackElo \"612\"]\n[Opening \"Défense est-indienne\"]\n[Annotator \"Coach\"]\n\n{Bilan : une partie bien menée. Tu punis tout de suite la pièce laissée sans défense, puis tu attaques le roi. Un seul gros trou : 24...Re1 donnait une tour, et l'adversaire ne l'a pas vu.} 1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 Ne7 9. b4 Nh5 10. Re1 Nf4 11. Bf1 h6?! {Un coup lent. 11...a5 attaquait tout de suite les pions blancs.} 12. Bxf4 exf4 {[%cal Gg7c3] En reprenant, tu ouvres la diagonale de ton fou g7 jusqu'au cavalier c3, que rien ne défend.} 13. a4?? {Les Blancs continuent leur plan sans voir la menace.} 13... Bxc3! {Tu prends la pièce gratuite, et ton fou attaque en plus la tour e1.} 14. Rc1 Bxe1 {Encore une tour contre un fou : tu continues à prendre ce qui est offert.} 15. Qxe1 g5 16. h3 Ng6 17. Nd4 Qf6 18. Nf5 Bxf5 {Bon réflexe : quand on a plus de matériel, on échange les pièces.} 19. exf5 Qxf5 20. Qc3 Rae8 21. c5 Re5 22. cxd6 cxd6 23. Qc7 Nh4 24. Qxb7 Re1?? {[%cal Rc1e1] La tour n'est défendue par personne : 25.Rxe1 la gagnait gratuitement. Avant de poser une pièce, vérifie que la case d'arrivée est sûre.} (24... g4 {Continuait l'attaque sans rien laisser en prise.}) 25. a5?? {Les Blancs ne regardent pas ce que tu viens de jouer.} 25... f3 26. g3 Rxf1+ 27. Rxf1 Qh3! {[%cal Gh3g2,Gf3g2] Menace mat en g2, avec l'appui du pion f3.} 28. gxh4 Qg2# {La dame est protégée par le pion f3 : mat.} 0-1\n"
  },
  {
   "id": "exemple-d",
   "date": "16/12/2026",
   "blancs": "Camille (exemple)",
   "noirs": "Adversaire 4",
   "cadence": "10 min",
   "couleur": "Blancs",
   "resultat": "Défaite par abandon (0-1)",
   "ouverture": "Défense Philidor",
   "resume": "Le cavalier f3 était cloué sur ta dame. Au 5e coup, il pouvait partir en force ; au 7e, il a coûté la dame.",
   "erreurs": [
    "occasion-ratee",
    "cloue"
   ],
   "forts": [],
   "pgn": "[Event \"Exemple du programme\"]\n[Site \"?\"]\n[Date \"2026.12.16\"]\n[Round \"?\"]\n[White \"Camille (exemple)\"]\n[Black \"Adversaire 4\"]\n[Result \"0-1\"]\n[WhiteElo \"624\"]\n[BlackElo \"651\"]\n[Opening \"Défense Philidor\"]\n[Annotator \"Coach\"]\n\n{Bilan : la même idée au bon et au mauvais moment. Au 5e coup, le cavalier f3 pouvait partir en laissant la dame, car un mat suivait. Au 7e coup, il est parti sans rien derrière, et la dame était perdue.} 1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 {[%cal Rg4d1] Le fou cloue ton cavalier f3 sur ta dame.} 4. Nc3 g6 5. d3?! {Prudent, mais tu avais beaucoup mieux : 5.Nxe5!, malgré le clouage.} (5. Nxe5! {Si le fou prend la dame, c'est mat en deux coups.} 5... Bxd1 (5... dxe5 6. Qxg4 {Et les Blancs ont gagné un pion.}) 6. Bxf7+ Ke7 7. Nd5#) 5... Nd7 6. O-O Ngf6 7. Ng5?? {[%cal Rg4d1] Le cavalier était cloué : dès qu'il bouge, le fou prend ta dame. Ici, aucun mat ne suit.} 7... Bxd1 8. Bxf7+ Ke7 9. Rxd1 h6 10. Ne6 Qc8 11. Nd5+ Kxf7 {Les Blancs abandonnent : il manque une dame et il n'y a plus d'attaque.} 0-1\n"
  }
 ],
 "exercices": [
  {
   "id": "exemple-a1",
   "partie": "exemple-a",
   "titre": "Le mat en 2",
   "fen": "r1b1rk2/p4ppQ/1pn1pq2/2pp2N1/8/2P1P1B1/PP3PPP/R3K2R w KQ - 2 17",
   "t": "mate",
   "n": 2,
   "text": "Partie du 05/12, Camille a les Blancs. La dame est en h7, le roi noir en f8. Trouve l'échec qui force le mat en 2.",
   "after": "17.Bd6+ oblige les Noirs à s'interposer en e7, puis la dame mate en h8."
  },
  {
   "id": "exemple-b1",
   "partie": "exemple-b",
   "titre": "Le mat à l'étouffée",
   "fen": "r1bqkb1r/pp1npppp/2p2n2/8/3PN3/8/PPP1QPPP/R1B1KBNR w KQkq - 3 6",
   "t": "mate",
   "n": 1,
   "text": "Partie du 08/12, à la place des Blancs : mat en 1. Regarde bien quel pion noir est cloué.",
   "after": "Nd6# : le pion e7 est cloué par la dame e2, il ne peut pas prendre."
  },
  {
   "id": "exemple-b2",
   "partie": "exemple-b",
   "titre": "Évite le piège",
   "fen": "r1bqkbnr/pp1npppp/2p5/8/3PN3/8/PPP1QPPP/R1B1KBNR b KQkq - 2 5",
   "t": "line",
   "sol": [
    [
     "Ndf6",
     "Qc7",
     "e6",
     "Nb6"
    ]
   ],
   "text": "Partie du 08/12, Camille a les Noirs. Les Blancs viennent de jouer 5.Qe2 et menacent quelque chose. Trouve un coup qui règle le problème.",
   "after": "La menace était Nd6#. 5...Ndf6 est le plus simple : le cavalier libère la case d7 et attaque e4. 5...Qc7, 5...e6 et 5...Nb6 évitent aussi le mat."
  },
  {
   "id": "exemple-c1",
   "partie": "exemple-c",
   "titre": "La pièce sans défense",
   "fen": "r1bq1rk1/ppp1npb1/3p2pp/3P4/PPP1Pp2/2N2N2/5PPP/R2QRBK1 b - - 0 13",
   "t": "line",
   "sol": [
    [
     "Bxc3"
    ]
   ],
   "text": "Partie du 12/12, Camille a les Noirs. Les Blancs viennent de jouer 13.a4. Quelle pièce n'est plus défendue ?",
   "after": "Bxc3 gagne le cavalier, et le fou attaque ensuite la tour e1."
  },
  {
   "id": "exemple-c3",
   "partie": "exemple-c",
   "titre": "La tour offerte",
   "fen": "5rk1/pQ3p2/3p3p/3P1qp1/PP3p1n/7P/5PP1/2R1rBK1 w - - 1 25",
   "t": "line",
   "sol": [
    [
     "Rxe1"
    ]
   ],
   "text": "Même partie, à la place des Blancs : les Noirs viennent de jouer 24...Re1. Est-ce que cette tour est défendue ?",
   "after": "Rxe1 gagne une tour entière. Dans la partie, les Blancs ne l'ont pas vu : ne compte pas là-dessus !"
  },
  {
   "id": "exemple-c2",
   "partie": "exemple-c",
   "titre": "Finis le travail",
   "fen": "5rk1/pQ3p2/3p3p/P2P1qp1/1P5n/5pPP/5P2/5RK1 b - - 0 27",
   "t": "mate",
   "n": 3,
   "text": "Même partie, Camille a les Noirs. Le pion f3 est très avancé : comment t'en servir pour mater en 3 au plus ?",
   "after": "La dame va en h3 et menace mat en g2, protégée par le pion f3."
  },
  {
   "id": "exemple-d1",
   "partie": "exemple-d",
   "titre": "Le sacrifice qui marche",
   "fen": "rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5",
   "t": "line",
   "sol": [
    [
     "Nxe5"
    ],
    "Bxd1",
    [
     "Bxf7+"
    ],
    "Ke7",
    [
     "Nd5#"
    ]
   ],
   "text": "Partie du 16/12, Camille a les Blancs. Le cavalier f3 est cloué sur la dame, et pourtant il peut partir. Trouve l'idée.",
   "after": "C'est le mat de Légal : les trois pièces légères matent pendant que le fou noir prend la dame. Si les Noirs répondent plutôt 5...dxe5, 6.Qxg4 gagne un pion."
  },
  {
   "id": "exemple-d2",
   "partie": "exemple-d",
   "titre": "Le clouage oublié",
   "fen": "r2qkb1r/pppn1p1p/3p1np1/4p1N1/2B1P1b1/2NP4/PPP2PPP/R1BQ1RK1 b kq - 4 7",
   "t": "line",
   "sol": [
    [
     "Bxd1"
    ]
   ],
   "text": "Même partie, à la place des Noirs : les Blancs viennent de jouer 7.Ng5. Que pouvait-on prendre ?",
   "after": "Bxd1 gagne la dame. Avant de bouger une pièce, regarde ce qu'il y a derrière elle."
  }
 ]
};
