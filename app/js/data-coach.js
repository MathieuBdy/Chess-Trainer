/* ===== Vocabulaire commun du coaching =====
   Le carnet de chaque élève n'est plus dans le code : il arrive par son dossier (voir js/dossier.js
   et docs/dossier.md). Ici, seulement les libellés des étiquettes les plus courantes, que le dossier
   peut compléter ou remplacer avec ses propres champs « tags » et « forts ». */
const TAGS_DEFAUT = {
  'en-prise': 'Pièce laissée en prise',
  'fourchette': 'Fourchette adverse non vue',
  'defenseur': 'Défenseur retiré sans le voir',
  'colonne': 'Tour retirée d\'une colonne ouverte',
  'menace': 'Menace adverse non vue (mat, découverte)',
  'demasque': 'Ligne ouverte contre soi-même',
  'lent': 'Coups lents en ouverture',
  'mat-rate': 'Mat en 1 raté',
  'mat2-rate': 'Mat en 2 raté',
  'prise-ratee': 'Prise gratuite ratée',
  'fourchette-ratee': 'Fourchette de cavalier ratée',
  'intermediaire': 'Coup intermédiaire adverse non vu',
  'mat3-rate': 'Mat en 3 ou plus raté',
  'occasion-ratee': 'Gaffe adverse non punie'
};
const FORTS_DEFAUT = {
  'ouverture': 'Ouverture jouée proprement',
  'gratuit': 'Prend ce qui est gratuit',
  'conversion': 'Simplifie quand il mène',
  'mat': 'Finit la partie par un mat',
  'combat': 'Se bat après une grosse erreur',
  'punit': 'Punit les gaffes adverses',
  'attaque': 'Trouve une attaque de mat',
  'menace-vue': 'Voit et pare une menace de mat',
  'combinaison': 'Trouve une combinaison (découverte, fourchette)'
};
