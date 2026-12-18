/* ===== Leçons : toutes accessibles, progression sauvegardée =====
   Formes : "a:e1e8:r" = flèche e1→e8 rouge, "c:g8:g" = cercle vert en g8 (couleurs g r b y) */
const LESSON_THEMES = [
  { id: 'tactique', name: 'Tactique de base' },
  { id: 'mats', name: 'Mats types' },
  { id: 'finales', name: 'Finales essentielles' },
  { id: 'plans', name: 'Plans dans tes ouvertures' }
];
const LESSONS = [
/* ---------------- TACTIQUE ---------------- */
{ id: 't-fourchette', theme: 'tactique', title: 'La fourchette', sum: 'Une pièce attaque deux cibles à la fois.', steps: [
  { t: 'info', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', shapes: 'a:d5c7:g a:c7e8:y a:c7a8:y',
    text: "Une fourchette, c'est une pièce qui attaque deux cibles en même temps. L'adversaire ne peut en sauver qu'une. Le cavalier est le spécialiste : en c7, il attaquerait à la fois le roi et la tour." },
  { t: 'line', fen: 'r3k3/pp3ppp/8/1N6/8/8/PPP2PPP/4K3 w - - 0 1', sol: [['Nc7+'], 'Ke7', ['Nxa8']],
    text: "À toi : trouve la fourchette du cavalier.", after: "Nc7+ attaque le roi et la tour a8. Le roi doit bouger, et la tour tombe." },
  { t: 'line', fen: 'r1bqkb1r/pppp1ppp/2n1n3/8/3P4/2P5/PP3PPP/RNBQKBNR w KQkq - 0 1', sol: [['d5'], 'Ne5', ['dxe6']],
    text: "Le simple pion fait aussi des fourchettes. Trouve le coup qui attaque les deux cavaliers.", after: "d5 attaque c6 et e6 en même temps : un des deux cavaliers est perdu." },
  { t: 'line', fen: 'r5k1/6pp/8/8/8/8/6PP/3Q2K1 w - - 0 1', sol: [['Qd5+'], 'Kf8', ['Qxa8+']],
    text: "La dame attaque dans toutes les directions. Trouve un échec qui attaque aussi la tour.", after: "Qd5+ attaque le roi et la tour a8, sur deux diagonales différentes. Le roi s'écarte, la tour tombe." }
]},
{ id: 't-clouage', theme: 'tactique', title: 'Le clouage', sum: 'Une pièce ne peut pas bouger sans exposer plus précieux.', steps: [
  { t: 'info', fen: '4k3/8/4n3/8/8/8/8/4R1K1 w - - 0 1', shapes: 'a:e1e8:r c:e6:r',
    text: "Le cavalier e6 est cloué : s'il bouge, son roi serait en échec, ce qui est interdit. Une pièce clouée ne peut pas fuir. On en profite en l'attaquant encore." },
  { t: 'line', fen: '4k3/5p2/4n3/8/3P4/8/8/4RK2 w - - 0 1', sol: [['d5'], 'Kd7', ['dxe6+']],
    text: "Le cavalier e6 est cloué par ta tour. Attaque-le avec un pion !", after: "Le cavalier ne peut pas fuir : il est perdu contre un simple pion." },
  { t: 'quiz', fen: 'rn1qkbnr/pp2pppp/2p5/3p4/4P1b1/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 2 4', shapes: 'a:g4d1:r c:f3:r',
    q: "Après ...Bg4 (Caro-Kann), qu'arrive-t-il au cavalier f3 ?",
    opts: ["Il est cloué contre la dame d1 : s'il bouge, la dame est prise", "Il est cloué contre le roi : il ne peut pas bouger du tout", "Rien : il n'est pas gêné"], ok: 0,
    after: "C'est un clouage « relatif » : le cavalier a le droit de bouger, mais la dame d1 serait alors prise par le fou." }
]},
{ id: 't-compter', theme: 'tactique', title: 'Pièce en prise : compter', sum: 'Attaquants, défenseurs, et ce que la pièce défendait.', steps: [
  { t: 'info', fen: 'r1bq2k1/p4pp1/1p2r2p/1BppP3/1n1P2n1/5NP1/PP1NQ1PP/R3R1K1 w - - 2 17', shapes: 'a:f3g5:y a:h6g5:r a:d8g5:r c:g5:r',
    text: "Avant chaque coup, deux questions. 1) La case d'arrivée : combien de fois est-elle attaquée, combien de fois défendue ? 2) La case de départ : que défendait cette pièce ? Exemple tiré de ta partie : en g5, ton cavalier serait attaqué 2 fois (pion h6, dame d8) et défendu 0 fois." },
  { t: 'quiz', fen: 'r1bq2k1/6p1/pp2p3/1BppP2p/3n2n1/P2Q2P1/1P1N2PP/R4RK1 w - - 0 22', shapes: 'a:b5c6:y',
    q: "Ta partie, coup 22 : le fou est-il en sécurité en c6 ?",
    opts: ["Oui, il est défendu", "Non : le cavalier d4 l'attaque et rien ne le défend", "Non : le pion b6 l'attaque"], ok: 1,
    after: "Le cavalier d4 attaque c6, et aucune pièce blanche ne défend cette case. Le pion b6 attaque a5 et c5, pas c6." },
  { t: 'quiz', fen: 'r1bqr1k1/p4pp1/1p5p/2ppP3/1n1P2n1/3B1NP1/PP1NQ1PP/R3R1K1 w - c6 0 16', shapes: 'a:d3b5:y c:c2:r',
    q: "Ta partie, coup 16 : que défendait le fou en d3 avant 16.Bb5 ?",
    opts: ["La case c2, contre la fourchette ...Nc2", "Le pion e5", "Rien d'important"], ok: 0,
    after: "Le fou d3 gardait c2. Une fois parti en b5, ...Nc2 devient possible et attaque les tours a1 et e1." },
  { t: 'quiz', fen: '2bq2k1/5rp1/p3p3/1p1pP2p/2pQ2n1/P5P1/1P1N2PP/R2B1RK1 w - - 1 26', shapes: 'a:d1g4:y',
    q: "Ta partie, coup 26 : Bxg4 gagne-t-il une pièce gratuite ?",
    opts: ["Oui, rien ne peut reprendre en g4", "Non : le pion h5 peut reprendre"], ok: 1,
    after: "Le pion h5 protège g4. Ton adversaire n'a pas repris, mais il aurait pu." },
  { t: 'line', fen: '2bq2k1/r5p1/p3p3/1p1pP2p/2pn2n1/P2Q2P1/1P1N2PP/R2B1RK1 w - - 0 25', sol: [['Qxd4']],
    text: "Ta partie, coup 25 : ta dame est attaquée par le pion c4. Avant de la sauver, cherche s'il y a quelque chose de gratuit.", after: "En avançant, le pion c5 a abandonné le cavalier d4 : il n'est plus défendu. Ta dame le prend et se met à l'abri du même coup." }
]},
{ id: 't-decouverte', theme: 'tactique', title: 'L\'attaque à la découverte', sum: 'Une pièce s\'écarte et en démasque une autre.', steps: [
  { t: 'info', fen: '3qk3/pp3ppp/8/4N3/8/8/PPP2PPP/4R1K1 w - - 0 1', shapes: 'a:e1e8:y c:e5:g',
    text: "Le cavalier e5 cache la tour e1. S'il bouge, la tour donne échec : c'est une attaque à la découverte. Pendant que l'adversaire pare l'échec, le cavalier peut attaquer autre chose." },
  { t: 'line', fen: '3qk3/pp3ppp/8/4N3/8/8/PPP2PPP/4R1K1 w - - 0 1', sol: [['Nc6+'], 'Kf8', ['Nxd8']],
    text: "À toi : déplace le cavalier avec échec à la découverte, en attaquant la dame.", after: "Nc6+ : la tour donne échec, le cavalier attaque la dame. Les Noirs ne peuvent pas tout parer." }
]},
/* ---------------- MATS ---------------- */
{ id: 'm-couloir', theme: 'mats', title: 'Le mat du couloir', sum: 'Le roi enfermé derrière ses pions.', steps: [
  { t: 'info', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', shapes: 'a:d1d8:r',
    text: "Le roi noir est enfermé derrière ses propres pions f7, g7, h7. Une tour ou une dame qui arrive sur la 8e rangée donne mat." },
  { t: 'mate', n: 1, fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', text: "Mat en 1." },
  { t: 'mate', n: 2, fen: '3r2k1/2q2ppp/8/8/8/8/3R1PPP/3Q2K1 w - - 0 1',
    text: "Mat en 2. La tour d8 est défendue par la dame c7 : comment la détourner ?", after: "Rxd8+ oblige ...Qxd8, puis Qxd8 est mat." },
  { t: 'info', fen: '6k1/5pp1/7p/8/8/7P/5PP1/3R2K1 w - - 0 1', shapes: 'c:h3:g c:h6:g',
    text: "Pour te protéger, le « trou d'air » : un pion h3 (ou h6 chez les Noirs) donne une case de fuite à ton roi. À jouer quand rien ne presse." }
]},
{ id: 'm-escalier', theme: 'mats', title: 'Le mat de l\'escalier', sum: 'Deux pièces lourdes qui se relaient.', steps: [
  { t: 'info', fen: '6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', shapes: 'a:a7h7:y a:b1b8:r',
    text: "Deux tours (ou dame + tour) se relaient : l'une coupe une rangée, l'autre donne échec sur la suivante. Le roi recule marche par marche jusqu'au bord." },
  { t: 'mate', n: 2, fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', text: "Mat en 2 avec les deux tours." },
  { t: 'defi', goal: 'mate', fen: '8/8/4k3/8/8/8/8/R5RK w - - 0 1',
    text: "Défi : mate Stockfish avec deux tours. Pousse le roi vers un bord, une rangée après l'autre. Si une tour est attaquée par le roi, éloigne-la sur la même rangée.", after: "Mat ! Tu maîtrises l'escalier." }
]},
{ id: 'm-baiser', theme: 'mats', title: 'Le mat du baiser', sum: 'La dame au contact du roi, protégée.', steps: [
  { t: 'info', fen: '6k1/5p1p/6pB/8/3Q4/8/5PPP/6K1 w - - 0 1', shapes: 'a:d4g7:g a:h6g7:g',
    text: "La dame vient au contact du roi, protégée par une autre pièce : le roi ne peut pas la prendre. Ici le fou h6 protégera la case g7." },
  { t: 'mate', n: 1, fen: '6k1/5p1p/6pB/8/3Q4/8/5PPP/6K1 w - - 0 1', text: "Mat en 1 : la dame au contact du roi. (Un mat du couloir marche aussi ici : tu l'as vu ?)" },
  { t: 'mate', n: 1, fen: '5rk1/5ppp/8/8/6Q1/2B5/5PPP/6K1 w - - 0 1', text: "Mat en 1 : trouve le soutien de la dame." }
]},
{ id: 'm-etouffe', theme: 'mats', title: 'Le mat à l\'étouffée', sum: 'Le roi bloqué par ses propres pièces.', steps: [
  { t: 'info', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', shapes: 'a:g5f7:g',
    text: "Le roi est entouré de ses propres pièces : il ne peut plus bouger. Un seul cavalier suffit pour le mater." },
  { t: 'mate', n: 1, fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', text: "Mat en 1." },
  { t: 'mate', n: 2, fen: '5r1k/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1',
    text: "Mat en 2 : le célèbre mat de Philidor. Il faut d'abord forcer la tour à boucher la case g8.", after: "Qg8+ ! Le roi ne peut pas prendre (le cavalier protège g8), la tour doit prendre, et Nf7 est mat." }
]},
/* ---------------- FINALES ---------------- */
{ id: 'f-dame', theme: 'finales', title: 'Roi + dame contre roi', sum: 'Réduire la boîte, puis amener le roi.', steps: [
  { t: 'info', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1',
    text: "Méthode : 1) place ta dame à un saut de cavalier du roi adverse, ce qui réduit sa « boîte » ; 2) suis-le en gardant ce saut de cavalier jusqu'au bord ; 3) amène ton roi ; 4) donne mat." },
  { t: 'info', fen: 'k7/2Q5/1K6/8/8/8/8/8 b - - 0 1', shapes: 'c:a8:r',
    text: "Attention au pat : ici les Noirs n'ont aucun coup légal et ne sont pas en échec. Partie nulle ! Laisse toujours une case au roi tant que tu ne donnes pas mat." },
  { t: 'defi', goal: 'mate', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', text: "Défi : mate Stockfish avec roi et dame.", after: "Mat ! Une finale à savoir par cœur." }
]},
{ id: 'f-tour', theme: 'finales', title: 'Roi + tour contre roi', sum: 'La tour coupe, le roi pousse.', steps: [
  { t: 'info', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', shapes: 'a:a1a4:g',
    text: "Avec une tour, il faut l'aide du roi. La tour coupe le roi adverse sur une rangée ; ton roi vient se placer en face du sien (opposition) ; alors l'échec de la tour le fait reculer d'une rangée. On recommence jusqu'au bord." },
  { t: 'defi', goal: 'mate', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', text: "Défi : mate Stockfish avec roi et tour. C'est plus long : prends ton temps.", after: "Mat ! C'est la finale de base la plus utile." }
]},
{ id: 'f-opposition', theme: 'finales', title: 'Roi et pion : l\'opposition', sum: 'Le roi devant son pion.', steps: [
  { t: 'info', fen: '8/8/3k4/8/3K4/3P4/8/8 w - - 0 1', shapes: 'c:d4:g c:d6:r',
    text: "L'opposition : deux rois face à face, une case entre eux. Celui qui doit jouer est obligé de céder le passage. Dans les finales de pions, c'est souvent elle qui décide." },
  { t: 'info', fen: '3k4/8/3K4/3P4/8/8/8/8 w - - 0 1', shapes: 'c:d6:g',
    text: "Règle d'or : ton roi doit marcher DEVANT son pion. Quand il atteint la 6e rangée devant le pion (sauf pion de la colonne a ou h), c'est gagné, quel que soit le trait." },
  { t: 'defi', goal: 'promo', fen: '3k4/8/3K4/3P4/8/8/8/8 w - - 0 1', text: "Défi : fais passer ton pion à dame contre Stockfish, sans qu'il puisse le prendre.", after: "Promotion réussie ! Le reste est la finale roi + dame." }
]},
/* ---------------- PLANS ---------------- */
{ id: 'p-londres', theme: 'plans', title: 'Londres : cavalier e5 et attaque', sum: 'Le plan type une fois le développement fini.', steps: [
  { t: 'quiz', fen: 'r2q1rk1/pb3ppp/1pnbpn2/2pp4/3P4/2PBPNB1/PP1N1PPP/R2Q1RK1 w - - 2 10',
    q: "Développement terminé (ligne principale du répertoire). Quel est le coup typique du Londres ici ?",
    opts: ["Ne5, appuyé par le pion d4", "e4 tout de suite", "a4 pour attaquer à l'aile dame"], ok: 0,
    after: "Ne5 : le cavalier s'installe au centre, appuyé par d4, et ne peut pas être chassé par un pion noir d." },
  { t: 'info', fen: 'r2q1rk1/pb3ppp/1pnbpn2/2ppN3/3P4/2PBP1B1/PP1N1PPP/R2Q1RK1 b - - 3 10', shapes: 'a:d1f3:g a:f2f4:g a:d3h7:y',
    text: "La suite du plan : Qf3 (ou f4) pour amener des pièces vers le roi noir. Le fou d3 vise déjà h7. Si les Noirs échangent en e5, on reprend dxe5 et le cavalier f6 est chassé." },
  { t: 'info', fen: 'r2q1rk1/pb2nppp/1p1bpn2/2ppN3/3P1P2/2PBP1B1/PP1N2PP/R2Q1RK1 b - f3 0 11', shapes: 'a:f1f3:g a:f3h3:g',
    text: "Avec le pion en f4, la tour peut passer par f3, puis h3 ou g3, pour rejoindre l'attaque contre le roque." }
]},
{ id: 'p-caro', theme: 'plans', title: 'Caro-Kann : le fou sort d\'abord', sum: 'Le fou c8 avant ...e6, puis ...c5.', steps: [
  { t: 'quiz', fen: 'rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3',
    q: "Variante d'avance : les Blancs ont joué 3.e5. Que joues-tu ?",
    opts: ["...Bf5 : le fou sort d'abord", "...e6 tout de suite", "...Nd7"], ok: 0,
    after: "...Bf5 ! Après ...e6, le fou c8 serait enfermé derrière les pions e6 et d5. C'est toute la différence avec la défense française." },
  { t: 'info', fen: 'rn1qkbnr/pp2pppp/2p5/3pPb2/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 1 4', shapes: 'c:f5:g a:e7e6:g',
    text: "Le fou est dehors : maintenant ...e6 ferme la chaîne sans rien enfermer." },
  { t: 'info', fen: 'rn1qkbnr/pp3ppp/4p3/2ppPb2/3P4/5N2/PPP1BPPP/RNBQK2R w KQkq - 0 6', shapes: 'a:c5d4:g a:b8c6:g',
    text: "Le plan : attaquer la base de la chaîne blanche, d4, avec ...c5 puis ...Nc6. Si d4 tombe, e5 devient faible." }
]}
];
function shp(str) {
  if (!str) return [];
  return str.split(' ').filter(Boolean).map(x => {
    const [t, sq, c] = x.split(':');
    return t === 'a' ? { t: 'a', f: sqIdx(sq.slice(0, 2)), to: sqIdx(sq.slice(2, 4)), c } : { t: 'c', s: sqIdx(sq), c };
  });
}
