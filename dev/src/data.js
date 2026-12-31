/* PAO — Progress · Adapt · Overcome
   Données : matériel, muscles, exercices, objectifs, sources. */
'use strict';

const EQUIP = [
  ['barre', 'Barre olympique + disques + rack'],
  ['banc', 'Banc (plat / inclinable)'],
  ['halteres', 'Haltères'],
  ['kb', 'Kettlebells'],
  ['machines', 'Machines guidées (presse, leg curl…)'],
  ['poulie', 'Poulie / vis-à-vis'],
  ['traction', 'Barre de traction / station dips'],
  ['elastiques', 'Élastiques'],
  ['box', 'Box / step'],
  ['medball', 'Médecine-ball / slam ball'],
  ['trx', 'TRX / sangles'],
  ['sled', 'Traîneau (sled push / pull)'],
  ['skierg', 'SkiErg'],
  ['rower', 'Rameur (ergomètre)'],
  ['ropes', 'Battle ropes (cordes ondulatoires)'],
  ['swiss', 'Swiss ball'],
  ['sandbag', 'Sandbag (sac lesté)'],
];
const EQUIP_PRESETS = {
  salle: { label: 'Salle complète (FeelGood…)', items: EQUIP.map(e => e[0]).filter(k => k !== 'sandbag') },
  maison: { label: 'Home gym (haltères, élastiques)', items: ['halteres', 'banc', 'elastiques', 'kb', 'traction'] },
  pdc: { label: 'Poids du corps seulement', items: [] },
};

const MUSCLES = {
  pec: 'Pectoraux', dos: 'Dos', epa: 'Épaules', bic: 'Biceps', tri: 'Triceps',
  quad: 'Quadriceps', isch: 'Ischios', fess: 'Fessiers', mol: 'Mollets', tronc: 'Tronc',
};

/* Format : id, nom, pattern, type, charge, muscles principaux, secondaires,
   matériel ("a+b|c" = a ET b, OU c ; "" = rien), niveau mini (1-3),
   drapeaux (u = unilatéral, s = adapté santé/senior, t = en secondes, c = contacts),
   consignes, alternatives */
const EX_RAW = [
  // ---- Squat
  ['squat_barre', 'Squat arrière (barre)', 'squat', 'comp', 'barre', 'quad,fess', 'isch,tronc', 'barre', 1, '', ['Barre sur les trapèzes, gainage avant de descendre', 'Genoux dans l’axe des pieds', 'Descendre au moins cuisses parallèles si la mobilité le permet'], ['squat_avant', 'hack', 'presse', 'squat_goblet']],
  ['squat_avant', 'Squat avant (front squat)', 'squat', 'comp', 'barre', 'quad', 'fess,tronc', 'barre', 2, '', ['Coudes hauts, barre posée sur les deltoïdes', 'Buste le plus vertical possible', 'Pousser le sol en gardant le gainage'], ['squat_barre', 'squat_goblet', 'hack']],
  ['squat_goblet', 'Goblet squat', 'squat', 'comp', 'halteres', 'quad,fess', 'tronc', 'halteres|kb', 1, 's', ['Charge tenue contre la poitrine', 'Coudes entre les genoux en bas', 'Talons au sol'], ['squat_pdc', 'presse', 'squat_barre']],
  ['presse', 'Presse à cuisses', 'squat', 'comp', 'machine', 'quad,fess', 'isch', 'machines', 1, 's', ['Bas du dos plaqué au dossier', 'Ne pas verrouiller les genoux en haut', 'Descendre sans décoller le bassin'], ['hack', 'squat_goblet']],
  ['hack', 'Hack squat / squat guidé', 'squat', 'comp', 'machine', 'quad', 'fess', 'machines', 1, 's', ['Pieds largeur de bassin', 'Descente contrôlée', 'Pousser dans tout le pied'], ['presse', 'squat_barre']],
  ['squat_pdc', 'Squat poids du corps (assis-debout possible)', 'squat', 'comp', 'poids', 'quad,fess', 'tronc', '', 1, 's', ['Bras devant pour l’équilibre', 'Version santé : effleurer une chaise sans s’y affaler', 'Remonter en poussant dans les talons'], ['squat_goblet', 'presse']],
  // ---- Unilatéral jambes
  ['bulgare', 'Squat bulgare', 'uni_jambe', 'comp', 'halteres', 'quad,fess', 'isch', '', 1, 'u', ['Pied arrière posé sur un banc', 'Descendre verticalement, genou avant dans l’axe', 'Buste un peu penché pour cibler les fessiers'], ['fente_arr', 'step_up', 'fente_marchee']],
  ['fente_arr', 'Fente arrière', 'uni_jambe', 'comp', 'halteres', 'quad,fess', 'isch', '', 1, 'us', ['Grand pas en arrière, genou arrière près du sol', 'Poids sur la jambe avant', 'Version santé : se tenir à un support'], ['bulgare', 'step_up']],
  ['fente_marchee', 'Fentes marchées', 'uni_jambe', 'comp', 'halteres', 'quad,fess', 'isch', '', 1, 'u', ['Pas long, buste droit', 'Genou arrière effleure le sol', 'Pousser avec la jambe avant'], ['fente_arr', 'bulgare']],
  ['step_up', 'Step-up sur box', 'uni_jambe', 'comp', 'halteres', 'quad,fess', '', 'box|banc', 1, 'us', ['Tout le pied sur la box', 'Monter avec la jambe du haut, pas en poussant avec celle du bas', 'Redescendre en contrôle'], ['fente_arr', 'bulgare']],
  ['split_squat', 'Fente statique (split squat)', 'uni_jambe', 'comp', 'halteres', 'quad,fess', 'isch', '', 1, 'us', ['Pieds décalés, largeur de hanches', 'Descendre verticalement, genou arrière vers le sol', 'Pousser dans le pied avant'], ['bulgare', 'fente_arr']],
  ['fente_avant', 'Fente avant', 'uni_jambe', 'comp', 'halteres', 'quad,fess', 'isch', '', 1, 'u', ['Grand pas devant, freiner avec la jambe avant', 'Genou avant dans l’axe du pied', 'Repousser pour revenir'], ['fente_arr', 'split_squat']],
  ['fente_lat', 'Fente latérale', 'uni_jambe', 'comp', 'halteres', 'quad,fess', '', '', 1, 'us', ['Grand pas sur le côté, fesses vers l’arrière', 'Jambe opposée tendue, pieds à plat', 'Repousser pour revenir au centre'], ['fente_arr']],
  ['step_down', 'Step-down (descente sur une jambe)', 'uni_jambe', 'comp', 'halteres', 'quad,fess', '', 'box|banc', 1, 'us', ['Debout sur la box, une jambe dans le vide', 'Descendre lentement (3 s) jusqu’à effleurer le sol du talon', 'Genou dans l’axe, bassin horizontal'], ['step_up', 'split_squat']],
  ['squat_uni_box', 'Squat unipodal sur box', 'uni_jambe', 'comp', 'poids', 'quad,fess', 'tronc', 'box|banc', 2, 'u', ['Assis sur une box à hauteur de genou', 'Se lever sur une jambe sans élan', 'Redescendre en contrôle'], ['bulgare', 'step_up']],
  ['presse_uni', 'Presse à cuisses unilatérale', 'uni_jambe', 'comp', 'machine', 'quad,fess', 'isch', 'machines', 1, 'us', ['Un pied au centre du plateau', 'Bassin plaqué, genou dans l’axe', 'Ne pas verrouiller en haut'], ['presse', 'bulgare']],
  ['pistol', 'Pistol squat assisté', 'uni_jambe', 'comp', 'poids', 'quad,fess', 'tronc', '', 3, 'u', ['Se tenir à un support ou un TRX', 'Descendre lentement sur une jambe', 'Talon au sol'], ['bulgare', 'step_up']],
  // ---- Charnière de hanche
  ['sdt', 'Soulevé de terre', 'hinge', 'comp', 'barre', 'fess,isch', 'dos,quad,tronc', 'barre', 1, '', ['Barre au-dessus du milieu du pied', 'Dos neutre, épaules au-dessus de la barre', 'Pousser le sol, barre collée aux jambes'], ['sdt_roumain', 'sdt_roumain_h', 'hip_thrust']],
  ['sdt_roumain', 'Soulevé de terre roumain (barre)', 'hinge', 'comp', 'barre', 'isch,fess', 'dos', 'barre', 1, '', ['Genoux légèrement fléchis et fixes', 'Hanches vers l’arrière, dos neutre', 'Descendre jusqu’à bien sentir les ischios'], ['sdt_roumain_h', 'good_morning', 'sdt']],
  ['sdt_roumain_h', 'Soulevé de terre roumain (haltères)', 'hinge', 'comp', 'halteres', 'isch,fess', 'dos', 'halteres|kb', 1, 's', ['Haltères le long des cuisses', 'Hanches vers l’arrière, dos neutre', 'Remonter en serrant les fessiers'], ['sdt_roumain', 'sdt_uni']],
  ['sdt_uni', 'Soulevé de terre roumain unilatéral', 'hinge', 'comp', 'halteres', 'isch,fess', 'tronc', 'halteres|kb', 1, 'u', ['Bassin parallèle au sol', 'Jambe libre alignée avec le buste', 'Une main sur un support si besoin'], ['sdt_roumain_h', 'pont_uni']],
  ['hip_thrust', 'Hip thrust (barre)', 'hinge', 'comp', 'barre', 'fess', 'isch', 'barre+banc', 1, '', ['Haut du dos sur le banc, menton rentré', 'Pousser dans les talons', 'Serrer les fessiers en haut sans cambrer'], ['pont_fessier', 'sdt_roumain']],
  ['hip_thrust_uni', 'Hip thrust unilatéral', 'hinge', 'comp', 'halteres', 'fess', 'isch', 'banc', 1, 'u', ['Haut du dos sur le banc, une jambe repliée', 'Pousser dans le talon d’appui', 'Bassin horizontal en haut'], ['pont_uni', 'hip_thrust']],
  ['pont_fessier', 'Pont fessier au sol', 'hinge', 'comp', 'poids', 'fess', 'isch', '', 1, 's', ['Pieds proches des fesses', 'Monter le bassin en serrant les fessiers', 'Ne pas cambrer en haut'], ['hip_thrust', 'pont_uni']],
  ['pont_uni', 'Pont fessier unilatéral', 'hinge', 'comp', 'poids', 'fess', 'isch', '', 1, 'us', ['Une jambe tendue ou genou vers la poitrine', 'Bassin bien horizontal', 'Pause 1 s en haut'], ['pont_fessier']],
  ['good_morning', 'Good morning', 'hinge', 'comp', 'barre', 'isch,fess', 'dos', 'barre', 2, '', ['Barre sur les trapèzes', 'Hanches vers l’arrière, dos neutre', 'Charge légère, amplitude contrôlée'], ['sdt_roumain']],
  ['hyperext', 'Extension lombaire (banc à lombaires)', 'hinge', 'comp', 'poids', 'fess,isch', 'dos', 'machines', 1, 's', ['Charnière au niveau des hanches', 'Ne pas hyper-cambrer en haut', 'Disque contre la poitrine pour charger'], ['pont_fessier', 'sdt_roumain_h']],
  // ---- Jambes isolation
  ['leg_curl', 'Leg curl (machine)', 'leg_curl', 'iso', 'machine', 'isch', '', 'machines', 1, 's', ['Genou aligné avec l’axe de la machine', 'Contrôler la descente'], ['nordic', 'pont_uni']],
  ['nordic', 'Nordic hamstring curl', 'leg_curl', 'iso', 'poids', 'isch', '', '', 2, '', ['Chevilles bloquées (partenaire ou support)', 'Descendre le plus lentement possible', 'Mains prêtes à amortir'], ['leg_curl']],
  ['leg_ext', 'Leg extension', 'quad_iso', 'iso', 'machine', 'quad', '', 'machines', 1, 's', ['Genou aligné avec l’axe de la machine', 'Pause 1 s jambes tendues'], ['step_up', 'squat_pdc']],
  ['mollets', 'Mollets debout', 'mollets', 'iso', 'poids', 'mol', '', '', 1, 's', ['Monter le plus haut possible, pause 1 s', 'Talons sous la marche si possible', 'Tenir un haltère pour charger'], ['mollets_machine']],
  ['mollet_uni', 'Mollets debout unipodal', 'mollets', 'iso', 'halteres', 'mol', '', '', 1, 'us', ['Sur une marche, une main au mur', 'Monter haut, pause 1 s', 'Descendre lentement talon sous la marche'], ['mollets']],
  ['mollet_assis', 'Mollets assis (soléaire)', 'mollets', 'iso', 'machine', 'mol', '', 'machines|halteres', 1, 's', ['Genoux fléchis à 90° (cible le soléaire)', 'Amplitude complète, pause en haut'], ['mollet_uni']],
  ['tibial', 'Relevés de pointes (tibial antérieur)', 'mollets', 'iso', 'poids', 'mol', '', '', 1, 's', ['Dos au mur, talons à 30 cm du mur', 'Relever les pointes de pied le plus haut possible', 'Redescendre lentement'], ['mollets']],
  ['flex_hanche', 'Flexion de hanche unilatérale (poulie ou élastique)', 'hip_flex', 'iso', 'machine', 'quad', 'tronc', 'poulie|elastiques', 1, 'us', ['Attache à la cheville, debout en appui', 'Monter le genou vers la poitrine', 'Buste droit, sans élan'], ['releves']],
  ['marche_lat', 'Marche latérale à l’élastique (moyen fessier)', 'abd', 'iso', 'elastique', 'fess', '', 'elastiques', 1, 's', ['Élastique au-dessus des genoux ou aux chevilles', 'Demi-squat, pas latéraux sans relâcher la tension', 'Pieds parallèles'], ['abd_couche']],
  ['abd_couche', 'Abduction de hanche couché sur le côté', 'abd', 'iso', 'poids', 'fess', '', '', 1, 'us', ['Allongé sur le côté, jambe du dessus tendue', 'Monter la jambe légèrement en arrière', 'Bassin immobile'], ['marche_lat']],
  ['mollets_machine', 'Mollets à la machine / presse', 'mollets', 'iso', 'machine', 'mol', '', 'machines', 1, 's', ['Amplitude complète', 'Pause en bas et en haut'], ['mollets']],
  // ---- Poussée horizontale
  ['dc_barre', 'Développé couché (barre)', 'push_h', 'comp', 'barre', 'pec', 'tri,epa', 'barre+banc', 1, '', ['Omoplates serrées, pieds ancrés', 'Barre vers le bas des pectoraux', 'Coudes à ~45° du buste'], ['dc_halteres', 'chest_press', 'pompes']],
  ['dc_halteres', 'Développé couché (haltères)', 'push_h', 'comp', 'halteres', 'pec', 'tri,epa', 'halteres+banc', 1, 's', ['Omoplates serrées', 'Descendre les haltères au niveau de la poitrine', 'Pousser en rapprochant légèrement les haltères'], ['dc_barre', 'chest_press', 'pompes']],
  ['dc_incline_h', 'Développé incliné (haltères)', 'push_h', 'comp', 'halteres', 'pec', 'epa,tri', 'halteres+banc', 1, 's', ['Banc à 30-45°', 'Omoplates serrées', 'Trajectoire au-dessus du haut de la poitrine'], ['dc_incline_b', 'dc_halteres', 'pompes']],
  ['dc_incline_b', 'Développé incliné (barre)', 'push_h', 'comp', 'barre', 'pec', 'epa,tri', 'barre+banc', 2, '', ['Banc à 30-45°', 'Barre vers le haut de la poitrine'], ['dc_incline_h']],
  ['pompes', 'Pompes', 'push_h', 'comp', 'poids', 'pec', 'tri,epa,tronc', '', 1, '', ['Corps gainé, une ligne des talons à la tête', 'Mains un peu plus larges que les épaules', 'Poitrine près du sol'], ['pompes_inclinees', 'dc_halteres']],
  ['pompes_inclinees', 'Pompes mains surélevées (banc ou box basse)', 'push_h', 'comp', 'poids', 'pec', 'tri', '', 1, 's', ['Plus les mains sont hautes, plus c’est facile', 'Corps gainé', 'Coudes à ~45°'], ['pompes']],
  ['chest_press', 'Chest press (machine)', 'push_h', 'comp', 'machine', 'pec', 'tri,epa', 'machines', 1, 's', ['Poignées à hauteur de poitrine', 'Dos plaqué', 'Ne pas verrouiller les coudes'], ['dc_halteres']],
  ['dips', 'Dips', 'push_h', 'comp', 'poids', 'pec,tri', 'epa', 'traction', 2, '', ['Épaules basses, buste légèrement penché', 'Descendre jusqu’à ~90° aux coudes', 'Version assistée si besoin'], ['dc_barre', 'pompes']],
  ['dc_uni', 'Développé couché unilatéral (haltère)', 'push_h', 'comp', 'halteres', 'pec', 'tri,tronc', 'halteres+banc', 2, 'u', ['Un haltère, l’autre main sur la hanche', 'Le corps ne doit pas tourner', 'Omoplates serrées'], ['dc_halteres']],
  ['ecarte_poulie', 'Écarté à la poulie', 'pec_iso', 'iso', 'machine', 'pec', 'epa', 'poulie', 1, 's', ['Coudes légèrement fléchis et fixes', 'Rapprocher les mains devant la poitrine'], ['pompes']],
  // ---- Poussée verticale
  ['dm_barre', 'Développé militaire debout (barre)', 'push_v', 'comp', 'barre', 'epa', 'tri,tronc', 'barre', 1, '', ['Fessiers et abdos serrés', 'La barre passe près du visage', 'Finir bras tendus, tête sous la barre'], ['dm_halteres', 'landmine']],
  ['dm_halteres', 'Développé épaules (haltères)', 'push_v', 'comp', 'halteres', 'epa', 'tri', 'halteres', 1, 's', ['Assis dos calé ou debout gainé', 'Haltères à hauteur d’oreilles en bas', 'Pousser à la verticale'], ['dm_barre', 'shoulder_press_m']],
  ['dm_uni', 'Développé épaule unilatéral debout', 'push_v', 'comp', 'halteres', 'epa', 'tri,tronc', 'halteres|kb', 1, 'u', ['Gainage anti-inclinaison', 'Pousser à la verticale', 'Ne pas se pencher du côté opposé'], ['dm_halteres', 'landmine']],
  ['landmine', 'Landmine press', 'push_v', 'comp', 'barre', 'epa,pec', 'tri,tronc', 'barre', 1, 'u', ['Extrémité de la barre calée dans un coin', 'Pousser vers l’avant et le haut', 'Tronc gainé'], ['dm_uni']],
  ['shoulder_press_m', 'Shoulder press (machine)', 'push_v', 'comp', 'machine', 'epa', 'tri', 'machines', 1, 's', ['Dos calé', 'Poignées à hauteur d’épaules', 'Pousser sans verrouiller'], ['dm_halteres']],
  ['pike', 'Pompes piquées (pike push-up)', 'push_v', 'comp', 'poids', 'epa', 'tri', '', 2, '', ['Bassin haut, corps en V inversé', 'Tête vers le sol entre les mains', 'Pousser à la verticale'], ['dm_halteres', 'pompes_inclinees']],
  ['elev_lat', 'Élévations latérales', 'epa_iso', 'iso', 'halteres', 'epa', '', 'halteres|poulie|elastiques', 1, 's', ['Monter jusqu’à hauteur d’épaules', 'Coudes légèrement fléchis', 'Pas d’élan'], ['face_pull']],
  ['face_pull', 'Face pull', 'arr_epa', 'iso', 'machine', 'epa', 'dos', 'poulie|elastiques', 1, 's', ['Tirer vers le front, coudes hauts', 'Rotation externe en fin de mouvement'], ['oiseau']],
  ['ytw', 'Y-T-W allongé sur le ventre', 'arr_epa', 'iso', 'poids', 'epa', 'dos', '', 1, 's', ['Front au sol, pouces vers le ciel', 'Décoller les bras en Y, puis T, puis W', 'Omoplates serrées, sans cambrer'], ['face_pull']],
  ['rot_ext', 'Rotation externe d’épaule (élastique)', 'arr_epa', 'iso', 'elastique', 'epa', '', 'elastiques|poulie|halteres', 1, 'us', ['Coude au corps, serviette roulée sous le bras', 'Tourner l’avant-bras vers l’extérieur', 'Lentement, sans hausser l’épaule'], ['face_pull']],
  ['oiseau', 'Oiseau (élévations buste penché)', 'arr_epa', 'iso', 'halteres', 'epa', 'dos', 'halteres', 1, 's', ['Buste penché, dos neutre', 'Écarter les bras sans élan'], ['face_pull']],
  // ---- Tirage vertical
  ['tractions', 'Tractions', 'pull_v', 'comp', 'poids', 'dos', 'bic', 'traction', 2, '', ['Partir bras tendus, épaules engagées', 'Monter la poitrine vers la barre', 'Descente contrôlée'], ['tractions_assist', 'tirage_vert']],
  ['tractions_assist', 'Tractions assistées (élastique ou machine)', 'pull_v', 'comp', 'poids', 'dos', 'bic', 'traction+elastiques|machines', 1, 's', ['Élastique sous les pieds ou les genoux', 'Monter la poitrine vers la barre', 'Réduire l’assistance au fil des semaines'], ['tirage_vert', 'tractions']],
  ['tirage_vert', 'Tirage vertical (poulie)', 'pull_v', 'comp', 'machine', 'dos', 'bic', 'poulie', 1, 's', ['Tirer la barre vers le haut de la poitrine', 'Buste légèrement en arrière', 'Coudes vers les hanches'], ['tractions_assist', 'tractions']],
  ['tirage_vert_uni', 'Tirage vertical unilatéral', 'pull_v', 'comp', 'machine', 'dos', 'bic', 'poulie', 1, 'us', ['Coude vers la hanche', 'Pas de rotation du buste'], ['tirage_vert']],
  ['pullover', 'Pull-over bras tendus (poulie haute)', 'pull_v', 'iso', 'machine', 'dos', 'tri,tronc', 'poulie|elastiques', 1, 's', ['Bras presque tendus, buste penché', 'Ramener la barre vers les cuisses', 'Gainage, sans cambrer'], ['tirage_vert']],
  ['tirage_elast', 'Tirage vertical à l’élastique', 'pull_v', 'comp', 'elastique', 'dos', 'bic', 'elastiques', 1, 's', ['Élastique accroché en hauteur', 'Coudes vers les hanches', 'Omoplates vers le bas'], ['tirage_vert']],
  // ---- Tirage horizontal
  ['rowing_barre', 'Rowing barre buste penché', 'pull_h', 'comp', 'barre', 'dos', 'bic,tronc', 'barre', 2, '', ['Buste penché ~45°, dos neutre', 'Tirer la barre vers le nombril', 'Omoplates serrées en fin de mouvement'], ['rowing_h_uni', 'tirage_horiz']],
  ['rowing_h_uni', 'Rowing haltère unilatéral', 'pull_h', 'comp', 'halteres', 'dos', 'bic', 'halteres', 1, 'us', ['Main et genou en appui sur le banc', 'Tirer le coude vers la hanche', 'Ne pas tourner le buste'], ['rowing_barre', 'tirage_horiz']],
  ['tirage_horiz', 'Tirage horizontal (poulie)', 'pull_h', 'comp', 'machine', 'dos', 'bic', 'poulie', 1, 's', ['Buste droit', 'Tirer vers le bas du sternum', 'Omoplates serrées'], ['rowing_h_uni']],
  ['tirage_horiz_uni', 'Tirage horizontal unilatéral (poulie)', 'pull_h', 'comp', 'machine', 'dos', 'bic,tronc', 'poulie', 1, 'us', ['Debout en fente ou assis', 'Tirer le coude vers la hanche', 'Laisser l’omoplate avancer en fin de retour'], ['rowing_h_uni']],
  ['rowing_machine', 'Rowing machine (appui poitrine)', 'pull_h', 'comp', 'machine', 'dos', 'bic', 'machines', 1, 's', ['Poitrine contre l’appui', 'Coudes le long du corps'], ['tirage_horiz']],
  ['rowing_inverse', 'Rowing inversé (TRX ou barre basse)', 'pull_h', 'comp', 'poids', 'dos', 'bic,tronc', 'trx|barre', 1, 's', ['Corps gainé, une ligne', 'Poitrine vers les poignées', 'Plus le corps est vertical, plus c’est facile'], ['rowing_h_uni']],
  ['rowing_table', 'Rowing inversé sous une table solide', 'pull_h', 'comp', 'poids', 'dos', 'bic', '', 1, '', ['Allongé sous une table stable, mains au bord', 'Corps gainé, tirer la poitrine vers la table', 'Vérifier que la table ne peut pas basculer'], ['rowing_inverse']],
  ['rowing_elast', 'Rowing à l’élastique', 'pull_h', 'comp', 'elastique', 'dos', 'bic', 'elastiques', 1, 's', ['Élastique à hauteur de poitrine', 'Omoplates serrées en fin de mouvement'], ['rowing_h_uni']],
  // ---- Bras
  ['curl_h', 'Curl haltères', 'biceps', 'iso', 'halteres', 'bic', '', 'halteres', 1, 's', ['Coudes fixes le long du corps', 'Pas d’élan'], ['curl_marteau', 'curl_poulie']],
  ['curl_marteau', 'Curl marteau', 'biceps', 'iso', 'halteres', 'bic', '', 'halteres|kb', 1, 's', ['Prise neutre (pouces vers le haut)', 'Coudes fixes'], ['curl_h']],
  ['curl_poulie', 'Curl à la poulie', 'biceps', 'iso', 'machine', 'bic', '', 'poulie', 1, 's', ['Coudes fixes', 'Contrôler la descente'], ['curl_h']],
  ['curl_barre', 'Curl barre', 'biceps', 'iso', 'barre', 'bic', '', 'barre', 1, '', ['Coudes fixes', 'Pas de balancement du buste'], ['curl_h']],
  ['ext_tri_poulie', 'Extension triceps à la poulie', 'triceps', 'iso', 'machine', 'tri', '', 'poulie', 1, 's', ['Coudes collés au corps', 'Extension complète en bas'], ['ext_tri_h']],
  ['barre_front', 'Barre au front', 'triceps', 'iso', 'barre', 'tri', '', 'barre+banc', 2, '', ['Coudes pointés vers le plafond', 'Descendre la barre vers le front en contrôle'], ['ext_tri_h']],
  ['ext_tri_h', 'Extension triceps nuque (haltère)', 'triceps', 'iso', 'halteres', 'tri', '', 'halteres', 1, 's', ['Coudes serrés près de la tête', 'Amplitude complète'], ['ext_tri_poulie']],
  ['dips_banc', 'Dips entre deux bancs / chaise', 'triceps', 'iso', 'poids', 'tri', 'pec', '', 1, '', ['Épaules basses', 'Descendre jusqu’à ~90° aux coudes'], ['ext_tri_h']],
  // ---- Tronc / porté
  ['planche', 'Planche (gainage ventral)', 'tronc', 'core', 'poids', 'tronc', '', '', 1, 'st', ['Coudes sous les épaules', 'Bassin aligné, fessiers serrés', 'Respirer sans relâcher'], ['dead_bug']],
  ['planche_lat', 'Planche latérale', 'tronc', 'core', 'poids', 'tronc', '', '', 1, 'ust', ['Coude sous l’épaule', 'Corps aligné, bassin haut', 'Version santé : genoux au sol'], ['pallof']],
  ['dead_bug', 'Dead bug', 'tronc', 'core', 'poids', 'tronc', '', '', 1, 's', ['Bas du dos plaqué au sol', 'Bras et jambe opposés s’allongent lentement'], ['bird_dog']],
  ['bird_dog', 'Bird dog', 'tronc', 'core', 'poids', 'tronc', 'fess', '', 1, 'us', ['À quatre pattes, dos neutre', 'Allonger bras et jambe opposés sans tourner le bassin'], ['dead_bug']],
  ['pallof', 'Pallof press (anti-rotation)', 'tronc', 'core', 'machine', 'tronc', '', 'poulie|elastiques', 1, 'us', ['Debout de profil face à la poulie', 'Pousser les mains devant soi sans laisser le buste tourner'], ['planche_lat']],
  ['releves', 'Relevés de jambes suspendu', 'tronc', 'core', 'poids', 'tronc', '', 'traction', 2, '', ['Pas de balancement', 'Enrouler le bassin en fin de mouvement'], ['dead_bug']],
  ['ab_rollout', 'Rollout abdominal (barre ou TRX)', 'tronc', 'core', 'poids', 'tronc', '', 'barre|trx', 2, '', ['Bassin rentré, dos neutre', 'Aller aussi loin que le dos reste neutre'], ['planche']],
  ['copenhague', 'Gainage Copenhague (adducteurs)', 'tronc', 'core', 'poids', 'tronc', '', 'banc', 2, 'ust', ['Planche latérale, jambe du dessus posée sur le banc', 'Version facile : genou sur le banc', 'Bassin haut, corps aligné'], ['planche_lat']],
  ['farmer', 'Farmer walk (marche chargée)', 'carry', 'core', 'halteres', 'tronc', 'epa,fess', 'halteres|kb', 1, 'st', ['Épaules basses, buste droit', 'Pas courts et réguliers'], ['suitcase']],
  ['suitcase', 'Suitcase carry (une main)', 'carry', 'core', 'halteres', 'tronc', '', 'halteres|kb', 1, 'ust', ['Charge d’un seul côté', 'Rester parfaitement droit'], ['farmer']],
  // ---- Pliométrie
  ['pogo', 'Pogo jumps (sauts de cheville)', 'plyo', 'plyo', 'poids', 'mol', '', '', 1, 'c', ['Genoux presque tendus, rebond sur l’avant-pied', 'Contact au sol très court'], ['squat_jump']],
  ['squat_jump', 'Squat jump', 'plyo', 'plyo', 'poids', 'quad,fess', '', '', 1, 'c', ['Descente rapide à mi-squat', 'Sauter le plus haut possible', 'Atterrir souple, genoux dans l’axe'], ['cmj']],
  ['cmj', 'Saut en contre-mouvement (CMJ)', 'plyo', 'plyo', 'poids', 'quad,fess', '', '', 1, 'c', ['Descente rapide puis saut maximal', 'Bras actifs', 'Atterrissage stable'], ['squat_jump']],
  ['recep_uni', 'Saut et réception sur une jambe (stabilisée)', 'plyo', 'plyo', 'poids', 'quad,fess', '', '', 1, 'uc', ['Petit saut en avant sur 2 pieds', 'Réception sur 1 pied, genou souple dans l’axe', 'Tenir 2 s immobile'], ['cmj']],
  ['box_jump', 'Box jump', 'plyo', 'plyo', 'poids', 'quad,fess', '', 'box', 1, 'c', ['Atterrir en quart de squat', 'Redescendre en marchant, pas en sautant'], ['squat_jump']],
  ['broad_jump', 'Saut en longueur sans élan', 'plyo', 'plyo', 'poids', 'quad,fess', '', '', 1, 'c', ['Bras qui lancent le saut', 'Atterrir et tenir 2 s'], ['cmj']],
  ['skater', 'Bonds latéraux (skater)', 'plyo', 'plyo', 'poids', 'fess,quad', '', '', 2, 'uc', ['Bondir latéralement d’une jambe sur l’autre', 'Stabiliser 1 s à chaque réception'], ['broad_jump']],
  ['saut_uni', 'Sauts unipodaux sur place', 'plyo', 'plyo', 'poids', 'quad,mol', '', '', 2, 'uc', ['Rebonds courts sur une jambe', 'Genou dans l’axe'], ['pogo']],
  ['bounds', 'Bondissements (foulées bondissantes)', 'plyo', 'plyo', 'poids', 'quad,fess,mol', '', '', 3, 'uc', ['Foulées longues et hautes', 'Attaque active du pied au sol'], ['skater']],
  ['drop_jump', 'Drop jump', 'plyo', 'plyo', 'poids', 'quad,mol', '', 'box', 3, 'c', ['Se laisser tomber d’une box basse (~30 cm)', 'Rebondir immédiatement le plus haut possible'], ['cmj']],
  // ---- Puissance
  ['mb_chest', 'Lancer médecine-ball poitrine (mur)', 'power', 'power', 'medball', 'pec,tri', 'epa', 'medball', 1, '', ['Lancer le plus fort possible', 'Rattraper et relancer sans pause longue'], ['pompes_expl']],
  ['mb_slam', 'Slam ball', 'power', 'power', 'medball', 'dos,tronc', 'epa', 'medball', 1, '', ['Ballon au-dessus de la tête', 'Écraser au sol avec tout le corps'], ['mb_chest']],
  ['mb_rot', 'Lancer rotatif médecine-ball', 'power', 'power', 'medball', 'tronc', 'epa', 'medball', 1, 'u', ['De profil au mur', 'La rotation part des hanches'], ['mb_slam']],
  ['pompes_expl', 'Pompes explosives', 'power', 'power', 'poids', 'pec', 'tri', '', 2, '', ['Pousser fort pour décoller les mains', 'Réception souple'], ['mb_chest']],
  ['swing', 'Kettlebell swing', 'power', 'power', 'kb', 'fess,isch', 'tronc', 'kb', 1, '', ['Charnière de hanche, pas un squat', 'Extension explosive des hanches', 'La cloche flotte à hauteur de poitrine'], ['jump_squat']],
  ['hang_clean', 'Hang power clean', 'power', 'power', 'barre', 'quad,fess,isch', 'dos', 'barre', 2, '', ['Départ barre au-dessus des genoux', 'Extension explosive, puis réception en quart de squat', 'Coudes vite vers l’avant'], ['swing', 'jump_squat']],
  ['power_clean', 'Power clean', 'power', 'power', 'barre', 'quad,fess,isch', 'dos', 'barre', 3, '', ['Départ du sol comme un soulevé de terre', 'Accélérer au-dessus des genoux', 'Réception en quart de squat'], ['hang_clean']],
  ['push_press', 'Push press', 'power', 'power', 'barre', 'epa,quad', 'tri', 'barre', 2, '', ['Petite flexion de jambes puis impulsion', 'Finir bras tendus au-dessus de la tête'], ['mb_chest']],
  ['jump_squat', 'Jump squat léger (haltères)', 'power', 'power', 'halteres', 'quad,fess', '', 'halteres', 2, '', ['Charge légère (≈ 30 % du 1RM squat)', 'Sauter le plus haut possible', 'Atterrissage souple'], ['squat_jump']],
  ['assis_debout_rapide', 'Assis-debout rapide', 'power', 'power', 'poids', 'quad,fess', '', '', 1, 's', ['Se lever le plus vite possible, en sécurité', 'Redescendre lentement', 'Tenir une charge légère contre soi si c’est facile'], ['squat_pdc']],
  // ---- Box, en plus
  ['box_squat', 'Box squat (barre)', 'squat', 'comp', 'barre', 'quad,fess', 'isch,tronc', 'barre+box|barre+banc', 1, '', ['Box à hauteur de genou, pieds un peu plus larges que les hanches', 'S’asseoir en contrôle, sans se laisser tomber', 'Rester gainé sur la box, puis remonter'], ['squat_barre', 'squat_goblet']],
  ['step_up_lat', 'Step-up latéral sur box', 'uni_jambe', 'comp', 'halteres', 'quad,fess', '', 'box|banc', 1, 'us', ['De profil à la box, pied intérieur bien posé', 'Monter avec la jambe du haut', 'Bassin horizontal, descente lente'], ['step_up', 'step_down']],
  ['pompes_declinees', 'Pompes pieds surélevés', 'push_h', 'comp', 'poids', 'pec', 'epa,tri,tronc', 'box|banc', 2, '', ['Pieds sur la box, corps aligné', 'Ne pas creuser le bas du dos', 'Plus la box est haute, plus c’est difficile'], ['pompes', 'dc_incline_h']],
  ['box_jump_assis', 'Box jump départ assis', 'plyo', 'plyo', 'poids', 'quad,fess', '', 'box', 2, 'c', ['Assis sur un banc, pieds à plat, sans élan', 'Se lever et sauter d’un seul geste', 'Atterrir souple, redescendre en marchant'], ['box_jump', 'squat_jump']],
  ['step_over_box', 'Passages de box en marchant (step-over)', 'cardio', 'cond', 'poids', 'quad,fess', 'mol,tronc', 'box', 1, 's', ['Monter un pied, puis redescendre de l’autre côté', 'Alterner la jambe qui monte', 'Haltères le long du corps pour durcir'], ['step_up', 'burpee_box']],
  ['burpee_box', 'Burpee saut par-dessus la box', 'cardio', 'cond', 'poids', 'quad,pec', 'fess,epa,tronc', 'box', 2, '', ['Poitrine au sol face à la box', 'Se relever, sauter ou monter sur la box', 'Redescendre de l’autre côté en contrôle'], ['burpee_saut', 'step_over_box']],
  // ---- Traîneau
  ['sled_push', 'Sled push (pousser le traîneau)', 'cardio', 'cond', 'sled', 'quad,fess', 'mol,isch,tronc', 'sled', 1, 't', ['Bras tendus ou fléchis, dos neutre, corps penché vers l’avant', 'Petits pas puissants, pousser le sol derrière soi', 'Bassin bas, regard au sol devant'], ['step_over_box', 'fente_disque', 'presse']],
  ['sled_pull', 'Sled pull (tirer le traîneau à la corde)', 'cardio', 'cond', 'sled', 'dos', 'bic,isch,fess,tronc', 'sled', 1, 't', ['Appuis solides, hanches en arrière, dos neutre', 'Tirer avec les hanches puis les bras', 'Ranger la corde sur le côté pour ne pas marcher dessus'], ['tirage_horiz', 'cordes_slam', 'ski_erg']],
  ['sled_arriere', 'Marche arrière avec traîneau', 'cardio', 'cond', 'sled', 'quad', 'mol', 'sled', 1, 'st', ['Sangles ou poignées, bras tendus, buste droit', 'Reculer sur l’avant-pied, genoux fléchis', 'Pas courts et réguliers'], ['leg_ext', 'sled_push']],
  ['sled_avant', 'Marche avant en tirant le traîneau (harnais ou sangles)', 'cardio', 'cond', 'sled', 'fess,isch', 'quad,mol', 'sled', 1, 'st', ['Légère inclinaison vers l’avant', 'Pousser loin derrière à chaque pas', 'Bassin stable'], ['sled_push', 'hip_thrust']],
  ['sled_rowing', 'Rowing avec traîneau (sangles)', 'cardio', 'cond', 'sled', 'dos', 'bic,epa', 'sled', 1, 't', ['Demi-squat, bras tendus, sangles tendues', 'Tirer les coudes en arrière d’un coup sec', 'Reculer de quelques pas pour retendre les sangles'], ['tirage_horiz', 'sled_pull']],
  // ---- Ergomètres
  ['ski_erg', 'SkiErg', 'cardio', 'cond', 'poids', 'dos,tri', 'tronc,epa', 'skierg', 1, 'st', ['Bras hauts, puis enrouler le buste en tirant vers le bas', 'Finir les mains près des cuisses', 'Remonter relâché, en respirant'], ['cordes_alt', 'rameur']],
  ['ski_erg_alt', 'SkiErg bras alternés', 'cardio', 'cond', 'poids', 'dos,tri', 'tronc,epa', 'skierg', 1, 'st', ['Un bras tire pendant que l’autre remonte', 'Légère rotation du buste, bassin stable', 'Rythme régulier'], ['ski_erg', 'cordes_alt']],
  ['rameur', 'Rameur', 'cardio', 'cond', 'poids', 'quad,dos', 'fess,isch,bic,tronc', 'rower', 1, 'st', ['Pousser d’abord avec les jambes, puis ouvrir le buste, puis tirer les bras', 'Retour dans l’ordre inverse, plus lent que la traction', 'Dos neutre, poignée vers le bas des côtes'], ['ski_erg', 'burpee_saut']],
  ['rameur_jambes', 'Rameur, jambes seules (technique)', 'cardio', 'cond', 'poids', 'quad', 'fess', 'rower', 1, 'st', ['Bras tendus et buste fixe', 'Pousser fort dans les cale-pieds', 'Sentir la poussée des jambes avant de remettre le buste et les bras'], ['rameur', 'leg_ext']],
  // ---- Battle ropes
  ['cordes_alt', 'Battle ropes : vagues alternées', 'cardio', 'cond', 'poids', 'epa', 'tronc,bic', 'ropes', 1, 'st', ['Demi-squat, dos neutre', 'Vagues rapides, un bras puis l’autre', 'Épaules basses, respirer'], ['cordes_double', 'ski_erg']],
  ['cordes_double', 'Battle ropes : vagues simultanées', 'cardio', 'cond', 'poids', 'epa', 'tronc,dos,quad', 'ropes', 1, 'st', ['Les deux bras montent et descendent ensemble', 'Aider avec les jambes', 'Vagues jusqu’à l’ancrage'], ['cordes_alt', 'cordes_slam']],
  ['cordes_slam', 'Battle ropes : slams', 'cardio', 'cond', 'poids', 'epa,tronc', 'dos,quad,fess', 'ropes', 1, 't', ['Monter les cordes au-dessus de la tête', 'Les écraser au sol avec tout le corps', 'Dos neutre, fléchir les genoux'], ['mb_slam', 'cordes_double']],
  ['cordes_cercles', 'Battle ropes : cercles vers l’extérieur', 'cardio', 'cond', 'poids', 'epa', 'tronc,pec', 'ropes', 1, 'st', ['Grands cercles des deux bras', 'Changer de sens à mi-temps', 'Buste immobile'], ['cordes_alt']],
  // ---- Swiss ball
  ['leg_curl_swiss', 'Leg curl au Swiss ball', 'leg_curl', 'iso', 'poids', 'isch', 'fess,tronc', 'swiss', 1, '', ['Allongé sur le dos, talons sur le ballon, bassin haut', 'Ramener le ballon vers les fesses', 'Garder le bassin haut pendant toute la série'], ['leg_curl', 'nordic', 'leg_curl_swiss_uni']],
  ['leg_curl_swiss_uni', 'Leg curl au Swiss ball, une jambe', 'leg_curl', 'iso', 'poids', 'isch', 'fess,tronc', 'swiss', 2, 'u', ['Un talon sur le ballon, l’autre jambe en l’air', 'Bassin horizontal', 'Retour lent'], ['leg_curl_swiss', 'nordic']],
  ['pont_swiss', 'Pont fessier pieds sur Swiss ball', 'hinge', 'comp', 'poids', 'fess', 'isch,tronc', 'swiss', 1, 's', ['Mollets ou talons sur le ballon, bras au sol', 'Monter le bassin sans cambrer', 'Pause 1 s en haut'], ['pont_fessier', 'leg_curl_swiss']],
  ['squat_swiss', 'Squat au mur avec Swiss ball', 'squat', 'comp', 'poids', 'quad,fess', '', 'swiss', 1, 's', ['Ballon entre le bas du dos et le mur', 'Pieds un peu en avant', 'Descendre à une hauteur confortable, talons au sol'], ['squat_pdc', 'squat_goblet']],
  ['dc_swiss', 'Développé haltères sur Swiss ball', 'push_h', 'comp', 'halteres', 'pec', 'tri,epa,tronc', 'halteres+swiss', 2, '', ['Haut du dos sur le ballon, bassin haut', 'Prendre plus léger que sur un banc', 'Pieds larges pour la stabilité'], ['dc_halteres', 'pompes']],
  ['pompes_swiss', 'Pompes mains sur Swiss ball', 'push_h', 'comp', 'poids', 'pec', 'tri,epa,tronc', 'swiss', 2, '', ['Mains sur les côtés du ballon', 'Corps gainé, descente lente', 'Caler le ballon contre un mur pour débuter'], ['pompes', 'pompes_inclinees']],
  ['planche_swiss', 'Planche avant-bras sur Swiss ball', 'tronc', 'core', 'poids', 'tronc', 'epa', 'swiss', 1, 't', ['Avant-bras sur le ballon, corps aligné', 'Fessiers serrés, ne pas creuser le dos', 'Pieds écartés pour plus de stabilité'], ['planche', 'pot_swiss']],
  ['pot_swiss', 'Planche avec cercles sur Swiss ball (stir the pot)', 'tronc', 'core', 'poids', 'tronc', 'epa', 'swiss', 3, 't', ['Depuis la planche sur le ballon, dessiner de petits cercles avec les coudes', 'Bassin immobile', 'Changer de sens à mi-temps'], ['planche_swiss', 'rollout_swiss']],
  ['rollout_swiss', 'Rollout au Swiss ball', 'tronc', 'core', 'poids', 'tronc', 'dos', 'swiss', 1, '', ['À genoux, avant-bras ou mains sur le ballon', 'Rouler vers l’avant en gardant le dos neutre', 'Revenir en serrant les abdos'], ['ab_rollout', 'planche_swiss']],
  ['pike_swiss', 'Pike au Swiss ball', 'tronc', 'core', 'poids', 'tronc', 'epa,dos', 'swiss', 3, '', ['En position de pompe, tibias sur le ballon', 'Monter les hanches, jambes tendues', 'Redescendre lentement, sans creuser'], ['genoux_swiss', 'rollout_swiss']],
  ['genoux_swiss', 'Genoux-poitrine au Swiss ball', 'tronc', 'core', 'poids', 'tronc', 'epa,quad', 'swiss', 2, '', ['En position de pompe, tibias sur le ballon', 'Ramener les genoux vers la poitrine', 'Épaules au-dessus des mains'], ['pike_swiss', 'dead_bug']],
  ['crunch_swiss', 'Crunch sur Swiss ball', 'tronc', 'core', 'poids', 'tronc', '', 'swiss', 1, 's', ['Bas du dos sur le ballon, pieds larges', 'Enrouler le haut du buste, sans tirer sur la nuque', 'Retour lent'], ['dead_bug', 'rollout_swiss']],
  ['ext_dos_swiss', 'Extension du dos sur Swiss ball', 'hinge', 'comp', 'poids', 'fess', 'isch,dos', 'swiss', 1, 's', ['Ventre sur le ballon, pieds calés contre un mur', 'Remonter jusqu’à l’alignement, sans hyper-cambrer', 'Mouvement lent'], ['hyperext', 'pont_fessier']],
  // ---- Fentes lestées sur le dos, HYROX
  ['fente_disque', 'Fentes marchées, disque sur le dos', 'uni_jambe', 'comp', 'disque', 'quad,fess', 'isch,tronc', 'barre', 1, 'u', ['Disque à plat sur le haut du dos, tenu à deux mains', 'Pas long, buste droit, genou arrière qui effleure le sol', 'Se faire poser le disque sur le dos s’il est lourd'], ['fente_marchee', 'fente_sac']],
  ['fente_sac', 'Fentes marchées, sandbag sur les épaules', 'uni_jambe', 'comp', 'sac', 'quad,fess', 'isch,tronc', 'sandbag', 1, 'u', ['Sac posé sur les deux épaules', 'Genou arrière qui touche le sol, se redresser à chaque pas', 'Alterner les jambes, buste droit'], ['fente_disque', 'fente_marchee']],
  // ---- Mouvements de WOD
  ['devil_press_uni', 'Devil press à un haltère', 'cardio', 'cond', 'halteres', 'epa,fess', 'pec,quad,isch,dos,tri,tronc', 'halteres', 2, '', ['Burpee, une main sur l’haltère', 'Haltère entre les pieds, dos neutre', 'L’envoyer au-dessus de la tête d’un seul geste avec les hanches, alterner les bras'], ['db_snatch', 'thruster']],
  ['db_snatch', 'Snatch haltère (arraché à un bras)', 'cardio', 'cond', 'halteres', 'fess,epa', 'isch,quad,dos,tronc', 'halteres', 2, '', ['Haltère au sol entre les pieds, dos neutre', 'Pousser fort dans les jambes, haltère proche du corps', 'Bras tendu en haut, alterner à chaque rep'], ['swing', 'devil_press_uni']],
  ['fente_oh', 'Fentes, haltère au-dessus de la tête', 'uni_jambe', 'comp', 'halteres', 'quad,fess', 'epa,tronc,isch', 'halteres', 2, '', ['Bras tendu, haltère au-dessus de l’épaule', 'Côtes basses, tronc gainé', 'Compter chaque fente, changer de bras à mi-série'], ['fente_marchee', 'split_squat']],
  ['burpee_barre', 'Burpee, toucher la barre', 'cardio', 'cond', 'poids', 'quad,pec', 'fess,epa,tri,tronc', 'traction', 1, '', ['Poitrine au sol', 'Se relever puis sauter pour toucher la barre', 'Barre un peu au-dessus de la main levée'], ['burpee_box', 'burpee_saut']],
  ['t2b', 'Toes to bar (pieds à la barre)', 'tronc', 'core', 'poids', 'tronc', 'dos,quad', 'traction', 3, '', ['Épaules actives, corps gainé', 'Monter les pieds jusqu’à la barre', 'Plus facile : genoux vers la poitrine'], ['releves', 'sit_up']],
  ['sit_up', 'Sit-up', 'tronc', 'core', 'poids', 'tronc', 'quad', '', 1, '', ['Plantes de pieds jointes ou pieds à plat', 'Monter le buste sans tirer sur la nuque', 'Contrôler la descente'], ['dead_bug', 'crunch_swiss']],
  ['atr_tenue', 'Équilibre sur les mains contre un mur', 'tronc', 'core', 'poids', 'epa', 'tri,tronc', '', 3, 't', ['Mains à largeur d’épaules, bras tendus', 'Pousser le sol, corps aligné', 'Plus facile : pieds sur une box, hanches hautes'], ['pike', 'planche']],
  ['course_pied', 'Course à pied', 'cardio', 'cond', 'poids', 'quad,mol', 'isch,fess', '', 1, 't', ['Foulée courte et rapide', 'Épaules relâchées', 'Repartir progressivement après une station'], ['rameur', 'ski_erg']],
  // ---- Variantes plus accessibles
  ['pompes_neg', 'Pompes négatives (descente lente)', 'push_h', 'comp', 'poids', 'pec', 'tri,epa,tronc', '', 1, '', ['Descendre en 3 à 5 s, corps gainé', 'Poser les genoux pour remonter', 'Arrêter quand la descente n’est plus contrôlée'], ['pompes', 'pompes_inclinees']],
  ['pompes_genoux', 'Pompes sur les genoux', 'push_h', 'comp', 'poids', 'pec', 'tri,epa', '', 1, 's', ['Genoux sur un tapis, ligne droite des genoux à la tête', 'Fessiers serrés, ne pas casser les hanches', 'Poitrine près du sol'], ['pompes_inclinees', 'pompes_hautes']],
  ['pompes_hautes', 'Pompes mains sur support haut (box, table)', 'push_h', 'comp', 'poids', 'pec', 'tri', '', 1, 's', ['Support stable, à hauteur de cuisse ou plus', 'Corps gainé de la tête aux talons', 'Baisser le support au fil des semaines'], ['pompes_genoux', 'pompes_mur']],
  ['pompes_mur', 'Pompes au mur', 'push_h', 'comp', 'poids', 'pec', 'tri', '', 1, 's', ['Mains au mur à hauteur de poitrine', 'Reculer les pieds pour durcir', 'Corps gainé, coudes à ~45°'], ['pompes_hautes']],
  ['tractions_neg', 'Tractions négatives (descente lente)', 'pull_v', 'comp', 'poids', 'dos', 'bic', 'traction', 1, '', ['Monter avec une box ou un saut', 'Descendre en 3 à 5 s jusqu’aux bras tendus', 'Arrêter quand la descente n’est plus contrôlée'], ['tractions', 'tractions_assist']],
  ['suspension', 'Suspension à la barre', 'pull_v', 'core', 'poids', 'dos', 'bic', 'traction', 1, 'st', ['Épaules actives, loin des oreilles', 'Garder les pieds au sol pour alléger si besoin', 'Respirer calmement'], ['tractions_assist', 'rowing_inverse']],
  ['dips_banc_genoux', 'Dips sur banc, genoux fléchis', 'triceps', 'iso', 'poids', 'tri', 'pec', '', 1, 's', ['Pieds proches, genoux à 90°', 'Descente courte et confortable pour l’épaule', 'Épaules basses'], ['dips_banc', 'ext_tri_h']],
  ['fente_appui', 'Fente statique avec appui', 'uni_jambe', 'comp', 'poids', 'quad,fess', 'isch', '', 1, 'us', ['Une main sur un mur ou une chaise', 'Descendre seulement jusqu’où c’est confortable', 'Genou avant dans l’axe du pied'], ['split_squat', 'squat_chaise']],
  ['squat_chaise', 'Squat sur chaise ou box', 'squat', 'comp', 'poids', 'quad,fess', '', '', 1, 's', ['S’asseoir en contrôle', 'Se relever sans élan', 'Chaise plus haute = plus facile'], ['squat_pdc', 'squat_appui']],
  ['squat_appui', 'Squat avec appui des mains', 'squat', 'comp', 'poids', 'quad,fess', '', '', 1, 's', ['Tenir un support fixe devant soi', 'S’aider des bras juste ce qu’il faut', 'Amplitude confortable'], ['squat_chaise']],
  ['planche_genoux', 'Planche sur les genoux', 'tronc', 'core', 'poids', 'tronc', '', '', 1, 'st', ['Coudes sous les épaules, genoux au sol', 'Ligne droite des genoux à la tête', 'Fessiers serrés'], ['planche', 'planche_haute']],
  ['planche_haute', 'Planche mains sur support haut', 'tronc', 'core', 'poids', 'tronc', '', '', 1, 'st', ['Mains sur un banc, une box ou un mur', 'Corps gainé', 'Baisser le support pour durcir'], ['planche_genoux']],
  ['planche_lat_genoux', 'Planche latérale sur les genoux', 'tronc', 'core', 'poids', 'tronc', '', '', 1, 'ust', ['Coude sous l’épaule, genoux fléchis', 'Bassin haut', 'Respirer'], ['planche_lat']],
  ['releves_genoux', 'Relevés de genoux suspendu', 'tronc', 'core', 'poids', 'tronc', '', 'traction', 1, '', ['Sans balancement', 'Monter les genoux vers la poitrine', 'Redescendre lentement'], ['releves', 'genoux_assis']],
  ['genoux_assis', 'Genoux-poitrine assis au sol', 'tronc', 'core', 'poids', 'tronc', '', '', 1, 's', ['Assis, mains derrière soi', 'Ramener les genoux vers la poitrine', 'Dos long, sans à-coups'], ['releves_genoux', 'dead_bug']],
  ['crunch_sol', 'Crunch au sol', 'tronc', 'core', 'poids', 'tronc', '', '', 1, 's', ['Décoller seulement le haut du dos', 'Ne pas tirer sur la nuque', 'Souffler en montant'], ['sit_up', 'dead_bug']],
  ['burpee_simple', 'Burpee sans pompe ni saut', 'cardio', 'cond', 'poids', 'quad', 'pec,fess,epa,tronc', '', 1, 's', ['Mains au sol, reculer un pied puis l’autre', 'Revenir en marchant', 'Se relever, bras en l’air'], ['burpee_haut', 'burpee_box']],
  ['burpee_haut', 'Burpee mains sur box ou banc', 'cardio', 'cond', 'poids', 'quad', 'pec,fess,epa,tronc', '', 1, 's', ['Mains sur un support stable', 'Reculer les pieds en marchant, corps gainé', 'Revenir et se redresser'], ['burpee_simple']],
  ['box_bas', 'Saut sur step bas (20 à 30 cm)', 'plyo', 'plyo', 'poids', 'quad,fess', 'mol', '', 1, 'cs', ['Petit saut, réception souple', 'Redescendre en marchant', 'Genoux dans l’axe des pieds'], ['box_jump', 'box_montee']],
  ['box_montee', 'Montée sur box en marchant, sans saut', 'cardio', 'cond', 'poids', 'quad,fess', 'mol', 'box|banc', 1, 's', ['Tout le pied sur la box', 'Alterner la jambe qui monte', 'Redescendre en contrôle'], ['step_up', 'step_over_box']],
  ['atr_box', 'Appui sur les mains, pieds ou genoux sur box', 'tronc', 'core', 'poids', 'epa', 'tri,tronc', 'box|banc', 1, 't', ['Hanches hautes, au-dessus des épaules', 'Bras tendus, pousser le sol', 'Genoux sur la box pour débuter'], ['atr_tenue', 'planche']],
  ['leg_curl_glisse', 'Leg curl glissé au sol (serviette ou sliders)', 'leg_curl', 'iso', 'poids', 'isch', 'fess', '', 1, 's', ['Sur le dos, talons sur une serviette, bassin haut', 'Laisser glisser les talons lentement', 'Plus facile : poser le bassin pour revenir'], ['leg_curl_swiss', 'nordic']],
  ['marche_rapide', 'Marche rapide', 'cardio', 'cond', 'poids', 'quad,mol', 'isch,fess', '', 1, 'st', ['Pas dynamique, bras actifs', 'Pouvoir parler, un peu essoufflé', 'Ajouter de la pente pour durcir'], ['course_pied']],
  ['mb_squat', 'Squat, médecine-ball contre la poitrine', 'squat', 'comp', 'medball', 'quad,fess', 'tronc', 'medball', 1, '', ['Ballon serré contre la poitrine à deux bras', 'Buste droit, descente contrôlée', 'Ramasser et reposer le ballon dos neutre, avec les jambes'], ['squat_goblet', 'squat_pdc']],
  ['mb_porte', 'Porté de médecine-ball contre la poitrine', 'carry', 'core', 'medball', 'tronc', 'dos,fess,bic', 'medball', 1, 't', ['Ballon serré haut contre la poitrine', 'Petits pas réguliers, ne pas se pencher en arrière', 'Respirer court sans relâcher le gainage'], ['farmer', 'suitcase']],
  ['mb_epaule', 'Médecine-ball du sol à l’épaule', 'power', 'power', 'medball', 'fess,isch', 'dos,quad,tronc', 'medball', 2, '', ['Ballon entre les pieds, dos neutre', 'Le monter sur les cuisses, puis étendre les hanches d’un coup', 'Le recevoir sur l’épaule, alterner les côtés'], ['swing', 'mb_slam']],
  ['wall_ball', 'Wall ball', 'cardio', 'cond', 'medball', 'quad,fess', 'epa,tri,tronc', 'medball', 1, '', ['Ballon contre la poitrine, squat sous la parallèle', 'Pousser avec les jambes puis lancer vers la cible', 'Rattraper en descendant dans le squat suivant'], ['thruster', 'squat_goblet']],
  ['thruster', 'Thruster haltères (squat + développé)', 'cardio', 'cond', 'halteres', 'quad,epa', 'fess,tri,tronc', 'halteres|kb', 1, '', ['Haltères aux épaules, squat complet', 'Remonter vite et pousser dans l’élan', 'Tronc gainé, bras tendus en haut'], ['wall_ball', 'dm_halteres']],
  ['burpee_saut', 'Burpee avec saut en longueur', 'cardio', 'cond', 'poids', 'quad,pec', 'fess,epa,tri,tronc', '', 1, 't', ['Poitrine au sol, ramener les pieds près des mains', 'Sauter vers l’avant à deux pieds', 'Garder un rythme régulier plutôt que des sauts maximaux'], ['burpee_box', 'broad_jump']],
  // ---- Équilibre
  ['unipodal', 'Équilibre sur une jambe', 'equilibre', 'bal', 'poids', 'tronc', '', '', 1, 'ust', ['À côté d’un support', 'Progresser : yeux fermés, surface instable'], ['tandem']],
  ['tandem', 'Marche talon-pointe', 'equilibre', 'bal', 'poids', 'tronc', '', '', 1, 'st', ['Talon contre la pointe du pied arrière', 'Le long d’un mur au début'], ['unipodal']],
];

/* Tests de terrain sport santé — normes Rikli & Jones (intervalle « normal » = 50 % centraux) */
const CHAIR_NORMS = {
  F: { '60': [12, 17], '65': [11, 16], '70': [10, 15], '75': [10, 15], '80': [9, 14], '85': [8, 13], '90': [4, 11] },
  M: { '60': [14, 19], '65': [12, 18], '70': [12, 17], '75': [11, 17], '80': [10, 15], '85': [8, 14], '90': [7, 12] },
};
const CHAIR_CRIT = { F: { '60': 15, '65': 15, '70': 14, '75': 13, '80': 12, '85': 11, '90': 9 }, M: { '60': 17, '65': 16, '70': 15, '75': 14, '80': 13, '85': 11, '90': 9 } };

/* Nombre d’haltères / kettlebells utilisés (la charge saisie = poids d’UN haltère). Par défaut 2. */
const IMPL_ONE = new Set(['squat_goblet', 'fente_lat', 'sdt_uni', 'hip_thrust_uni', 'mollet_uni', 'dc_uni', 'dm_uni', 'rowing_h_uni', 'ext_tri_h', 'suitcase', 'swing', 'devil_press_uni', 'db_snatch', 'fente_oh']);

const EX = {};
EX_RAW.forEach(r => {
  const [id, n, p, t, load, m, s, eq, lvl, fl, cues, alt] = r;
  EX[id] = {
    id, n, p, t, load,
    m: m ? m.split(',') : [], s: s ? s.split(',') : [],
    eq: eq ? eq.split('|').map(o => o.split('+')) : [],
    lvl, uni: fl.includes('u'), senior: fl.includes('s'), timed: fl.includes('t'), contacts: fl.includes('c'),
    cues, alt,
  };
});

/* types d’exercices qui ne comptent pas comme musculation classique (volume, équilibre du programme) */
const NOSTR = ['plyo', 'power', 'bal', 'cond'];
/* Efforts spécifiques (traîneau, ergomètres, cordes, HYROX) : dose par série, en mètres (m), secondes (s) ou reps (r) ; spu = secondes par unité, pour estimer la durée.
   Doses choisies pour l’appli. */
const COND = {
  sled_push: { m: [15, 25], spu: 1.6 }, sled_pull: { m: [12, 25], spu: 2.2 }, sled_arriere: { m: [20, 30], spu: 1.5 }, sled_avant: { m: [20, 30], spu: 1.3 }, sled_rowing: { m: [12, 20], spu: 2.5 },
  ski_erg: { m: [200, 400], spu: 0.27 }, ski_erg_alt: { m: [200, 300], spu: 0.29 }, rameur: { m: [250, 500], spu: 0.25 }, rameur_jambes: { m: [150, 250], spu: 0.32 },
  cordes_alt: { s: [20, 30] }, cordes_double: { s: [20, 30] }, cordes_slam: { s: [15, 25] }, cordes_cercles: { s: [20, 30] },
  burpee_saut: { m: [15, 25], spu: 3.5 }, fente_disque: { m: [20, 40], spu: 2.4 }, fente_sac: { m: [20, 40], spu: 2.4 }, wall_ball: { r: [15, 25] }, thruster: { r: [10, 15] }, step_over_box: { r: [15, 25] }, burpee_box: { r: [8, 12] }, burpee_barre: { r: [8, 12] }, devil_press_uni: { r: [6, 10] }, db_snatch: { r: [10, 16] }, course_pied: { m: [200, 400], spu: 0.36 }, marche_rapide: { m: [200, 400], spu: 0.6 }, burpee_simple: { r: [8, 12] }, burpee_haut: { r: [8, 12] }, box_montee: { r: [12, 20] }, farmer: { s: [30, 45] },
};
const condM = (id, role) => !!(COND[id] && COND[id].m && (role === 'cond' || EX[id].t === 'cond'));
const uTxt = (ps, ex) => ps && ps.unit === 'm' ? ' m' : ps && ps.unit === 'cal' ? ' cal' : (ps && ps.unit === 's') || (ex && ex.timed) ? ' s' : '';

const PATTERN_LABEL = {
  squat: 'Squat', uni_jambe: 'Unilatéral jambes', hinge: 'Charnière de hanche', leg_curl: 'Ischios (isolation)',
  quad_iso: 'Quadriceps (isolation)', mollets: 'Mollets', push_h: 'Poussée horizontale', pec_iso: 'Pectoraux (isolation)',
  push_v: 'Poussée verticale', epa_iso: 'Épaules (isolation)', arr_epa: 'Arrière d’épaule', pull_v: 'Tirage vertical',
  pull_h: 'Tirage horizontal', biceps: 'Biceps', triceps: 'Triceps', tronc: 'Tronc / gainage', carry: 'Portés',
  plyo: 'Pliométrie', power: 'Puissance', equilibre: 'Équilibre', hip_flex: 'Fléchisseurs de hanche', abd: 'Abducteurs / moyen fessier', cardio: 'Cardio, HYROX et WOD',
};

/* Listes de préférence par emplacement de séance */
const SLOTS = {
  squatA: ['squat_barre', 'hack', 'presse', 'squat_goblet', 'squat_pdc'],
  squatB: ['squat_avant', 'squat_goblet', 'presse', 'hack', 'squat_pdc'],
  hingeA: ['sdt', 'sdt_roumain_h', 'hyperext', 'pont_fessier'],
  hingeB: ['sdt_roumain', 'sdt_roumain_h', 'sdt_uni', 'pont_uni'],
  hingeC: ['hip_thrust', 'pont_fessier', 'pont_uni'],
  uniA: ['bulgare', 'split_squat', 'fente_arr', 'step_up', 'fente_marchee'],
  uniB: ['fente_arr', 'step_up', 'fente_marchee', 'bulgare'],
  uniC: ['step_up', 'presse_uni', 'fente_avant', 'split_squat'],
  uniSpA: ['bulgare', 'split_squat', 'fente_arr', 'step_up'],
  uniSpB: ['step_up', 'fente_arr', 'fente_avant', 'split_squat'],
  uniSpC: ['presse_uni', 'step_down', 'squat_uni_box', 'fente_lat', 'fente_avant'],
  hingeUni: ['sdt_uni', 'hip_thrust_uni', 'pont_uni'],
  hingeUni2: ['hip_thrust_uni', 'sdt_uni', 'pont_uni'],
  hingeSp: ['sdt', 'hip_thrust', 'sdt_roumain', 'sdt_roumain_h', 'pont_fessier'],
  squatSp: ['squat_barre', 'presse', 'hack', 'squat_goblet', 'squat_pdc'],
  calfUni: ['mollet_uni', 'mollets'],
  calfSol: ['mollet_assis', 'mollet_uni'],
  tibial: ['tibial'],
  hipFlex: ['flex_hanche', 'releves', 'dead_bug'],
  abd: ['marche_lat', 'abd_couche'],
  copen: ['copenhague', 'planche_lat', 'pallof'],
  rotExt: ['rot_ext', 'face_pull'],
  pullover: ['pullover', 'tirage_vert'],
  pullHUni: ['rowing_h_uni', 'tirage_horiz_uni', 'rowing_inverse', 'rowing_elast', 'rowing_table'],
  pushVUni: ['dm_uni', 'landmine', 'dm_halteres', 'pike'],
  pushHA: ['dc_barre', 'dc_halteres', 'chest_press', 'pompes', 'pompes_inclinees'],
  pushHB: ['dc_incline_h', 'dc_incline_b', 'dc_halteres', 'pompes', 'pompes_inclinees'],
  pushVA: ['dm_barre', 'dm_halteres', 'shoulder_press_m', 'landmine', 'pike', 'pompes_inclinees'],
  pushVB: ['dm_uni', 'dm_halteres', 'landmine', 'shoulder_press_m', 'pike'],
  pullVA: ['tractions', 'tirage_vert', 'tractions_assist', 'tirage_elast', 'rowing_inverse', 'rowing_table'],
  pullVB: ['tirage_vert', 'tractions_assist', 'tirage_vert_uni', 'tirage_elast', 'rowing_inverse', 'rowing_table'],
  pullHA: ['rowing_barre', 'tirage_horiz', 'rowing_h_uni', 'rowing_machine', 'rowing_inverse', 'rowing_elast', 'rowing_table'],
  pullHB: ['rowing_h_uni', 'tirage_horiz', 'rowing_machine', 'rowing_inverse', 'rowing_elast', 'rowing_table'],
  coreA: ['planche', 'dead_bug', 'bird_dog'],
  coreB: ['pallof', 'planche_lat', 'dead_bug', 'bird_dog'],
  coreC: ['releves', 'ab_rollout', 'rollout_swiss', 'dead_bug', 'planche'],
  hyxPush: ['sled_push', 'step_over_box', 'burpee_box', 'burpee_saut'],
  hyxPull: ['sled_pull', 'cordes_slam', 'ski_erg', 'rameur', 'burpee_saut'],
  hyxSki: ['ski_erg', 'rameur', 'cordes_double', 'burpee_saut'],
  hyxRow: ['rameur', 'ski_erg', 'cordes_alt', 'burpee_saut'],
  hyxLunge: ['fente_sac', 'fente_disque', 'fente_marchee'],
  hyxWall: ['wall_ball', 'thruster', 'squat_jump', 'burpee_saut'],
  hyxCarry: ['farmer', 'planche_lat'],
  carry: ['farmer', 'suitcase', 'planche_lat'],
  bic: ['curl_h', 'curl_poulie', 'curl_marteau', 'curl_barre'],
  bic2: ['curl_marteau', 'curl_poulie', 'curl_h'],
  tri: ['ext_tri_poulie', 'ext_tri_h', 'barre_front', 'dips_banc'],
  tri2: ['barre_front', 'ext_tri_h', 'ext_tri_poulie', 'dips_banc'],
  latr: ['elev_lat'],
  rear: ['face_pull', 'oiseau', 'ytw'],
  pecIso: ['ecarte_poulie', 'dips', 'pompes'],
  lcurl: ['leg_curl', 'leg_curl_swiss', 'nordic', 'pont_uni'],
  qiso: ['leg_ext', 'step_up', 'squat_pdc'],
  calf: ['mollets', 'mollets_machine'],
  plyoL: ['squat_jump', 'cmj', 'box_jump', 'broad_jump', 'drop_jump'],
  plyoL2: ['pogo', 'recep_uni', 'broad_jump', 'skater', 'saut_uni'],
  plyoRun: ['pogo', 'squat_jump', 'skater', 'bounds', 'saut_uni', 'drop_jump'],
  plyoRun2: ['recep_uni', 'cmj', 'broad_jump', 'skater', 'saut_uni', 'bounds'],
  powerU: ['mb_chest', 'pompes_expl', 'push_press', 'mb_slam'],
  powerT: ['hang_clean', 'power_clean', 'swing', 'jump_squat', 'mb_slam'],
  powerSenior: ['assis_debout_rapide'],
  bal: ['unipodal', 'tandem'],
};

/* Séances types : [emplacement, rôle] */
const SPLITS = {
  FB_A: { name: 'Full body A', slots: [['plyoL', 'plyo'], ['powerT', 'power'], ['squatA', 'main'], ['pushHA', 'main'], ['pullVA', 'sec'], ['hingeB', 'sec'], ['uniA', 'sec'], ['coreA', 'core'], ['bic', 'acc']] },
  FB_B: { name: 'Full body B', slots: [['plyoL2', 'plyo'], ['powerU', 'power'], ['hingeA', 'main'], ['pushVA', 'main'], ['pullHA', 'sec'], ['uniB', 'sec'], ['pushHB', 'acc'], ['coreB', 'core'], ['tri', 'acc']] },
  FB_C: { name: 'Full body C', slots: [['plyoL', 'plyo'], ['powerT', 'power'], ['squatB', 'main'], ['pushHB', 'main'], ['pullVB', 'sec'], ['uniC', 'sec'], ['hingeUni2', 'acc'], ['pullHB', 'acc'], ['carry', 'core'], ['latr', 'acc']] },
  U1: { name: 'Haut du corps 1', slots: [['powerU', 'power'], ['pushHA', 'main'], ['pullHA', 'main'], ['pushVA', 'sec'], ['pullVB', 'sec'], ['latr', 'acc'], ['bic', 'acc'], ['tri', 'acc']] },
  L1: { name: 'Bas du corps 1', slots: [['plyoL', 'plyo'], ['powerT', 'power'], ['squatA', 'main'], ['hingeB', 'sec'], ['uniA', 'sec'], ['lcurl', 'acc'], ['calf', 'acc'], ['coreA', 'core']] },
  U2: { name: 'Haut du corps 2', slots: [['powerU', 'power'], ['pushVA', 'main'], ['pullVA', 'main'], ['pushHB', 'sec'], ['pullHB', 'sec'], ['rear', 'acc'], ['bic2', 'acc'], ['tri2', 'acc']] },
  L2: { name: 'Bas du corps 2', slots: [['plyoL2', 'plyo'], ['powerT', 'power'], ['hingeA', 'main'], ['squatB', 'sec'], ['uniB', 'sec'], ['hingeC', 'acc'], ['qiso', 'acc'], ['coreB', 'core']] },
  PUSH: { name: 'Poussée', slots: [['powerU', 'power'], ['pushHA', 'main'], ['pushVA', 'sec'], ['pushHB', 'sec'], ['latr', 'acc'], ['tri', 'acc'], ['coreB', 'core']] },
  PULL: { name: 'Tirage', slots: [['powerT', 'power'], ['pullVA', 'main'], ['pullHA', 'sec'], ['pullHB', 'acc'], ['rear', 'acc'], ['bic', 'acc'], ['bic2', 'acc']] },
  LEGS: { name: 'Jambes', slots: [['plyoL', 'plyo'], ['squatA', 'main'], ['hingeB', 'sec'], ['uniA', 'sec'], ['lcurl', 'acc'], ['qiso', 'acc'], ['calf', 'acc']] },
  PUSH2: { name: 'Poussée 2', slots: [['powerU', 'power'], ['pushVA', 'main'], ['pushHB', 'sec'], ['pecIso', 'acc'], ['latr', 'acc'], ['tri2', 'acc'], ['coreC', 'core']] },
  PULL2: { name: 'Tirage 2', slots: [['powerT', 'power'], ['pullHA', 'main'], ['pullVB', 'sec'], ['pullHB', 'acc'], ['rear', 'acc'], ['bic2', 'acc'], ['carry', 'core']] },
  LEGS2: { name: 'Jambes 2', slots: [['plyoL2', 'plyo'], ['hingeA', 'main'], ['squatB', 'sec'], ['uniB', 'sec'], ['hingeC', 'acc'], ['qiso', 'acc'], ['calf', 'acc']] },
};

/* Objectifs.
   main : progression linéaire (reps de hi → lo, RPE de rpe[0] → rpe[1]) ;
   dup : types de jour (ondulatoire) ; blocks : accumulation / intensification / réalisation ;
   acc : accessoires. Sources : voir SOURCES et l'écran « Méthode ». */
const GOALS = {
  hypertrophie: {
    label: 'Hypertrophie', desc: 'Prendre du muscle', src: ['acsm2026', 'acsm2009', 'schoenfeld2017', 'schoenfeld2021'],
    main: { hi: 15, lo: 6, rpe: [7, 9], sets: 3, rest: 150 },
    dup: [{ k: 'Lourd', r: [6, 8], rpe: 8, rest: 180 }, { k: 'Modéré', r: [8, 12], rpe: 8, rest: 120 }, { k: 'Léger', r: [12, 15], rpe: 8.5, rest: 90 }],
    blocks: { acc: { r: [10, 15], rpe: 7.5, sets: 1 }, int: { r: [6, 10], rpe: 8, sets: 0 }, real: { r: [6, 8], rpe: 8.5, sets: 0 } },
    acc: { r: [10, 15], rpe: 8.5, sets: 3, rest: 75 }, volumeTarget: [10, 20],
  },
  force: {
    label: 'Force', desc: 'Soulever plus lourd', src: ['acsm2026', 'schoenfeld2021', 'acsm2009'],
    main: { hi: 10, lo: 3, rpe: [7, 9], sets: 4, rest: 210 },
    dup: [{ k: 'Lourd', r: [2, 4], rpe: 8.5, rest: 240 }, { k: 'Modéré', r: [4, 6], rpe: 8, rest: 180 }, { k: 'Volume', r: [6, 8], rpe: 7.5, rest: 150 }],
    blocks: { acc: { r: [6, 8], rpe: 7.5, sets: 1 }, int: { r: [3, 5], rpe: 8, sets: 0 }, real: { r: [1, 3], rpe: 8.5, sets: -1 } },
    acc: { r: [8, 12], rpe: 8, sets: 2, rest: 90 },
  },
  puissance: {
    label: 'Puissance / vitesse', desc: 'Explosivité, détente, vitesse', src: ['acsm2026', 'acsm2009', 'potach', 'devillarreal'],
    main: { hi: 10, lo: 3, rpe: [7, 8.5], sets: 3, rest: 180 },
    dup: [{ k: 'Force', r: [3, 5], rpe: 8, rest: 180 }, { k: 'Vitesse', r: [3, 3], rpe: 6, rest: 150, speed: true }, { k: 'Mixte', r: [4, 6], rpe: 7.5, rest: 150 }],
    blocks: { acc: { r: [6, 8], rpe: 7.5, sets: 0 }, int: { r: [3, 5], rpe: 8, sets: 0 }, real: { r: [3, 3], rpe: 6, sets: 0, speed: true } },
    acc: { r: [8, 12], rpe: 7.5, sets: 2, rest: 75 }, plyo: true, power: true,
  },
  endurance: {
    label: 'Endurance musculaire', desc: 'Tenir l’effort plus longtemps', src: ['acsm2009', 'schoenfeld2021'],
    main: { hi: 20, lo: 15, rpe: [7, 8.5], sets: 3, rest: 60 },
    dup: [{ k: 'A', r: [12, 15], rpe: 8, rest: 75 }, { k: 'B', r: [15, 20], rpe: 8, rest: 60 }, { k: 'C', r: [20, 25], rpe: 8, rest: 45 }],
    blocks: { acc: { r: [12, 15], rpe: 7, sets: 0 }, int: { r: [15, 20], rpe: 7.5, sets: 0 }, real: { r: [20, 25], rpe: 8, sets: 0 } },
    acc: { r: [15, 20], rpe: 8, sets: 2, rest: 45 },
  },
  recompo: {
    label: 'Recomposition / perte de gras', desc: 'Garder ou prendre du muscle en perdant du gras (l’alimentation reste décisive)', src: ['acsm2026', 'schoenfeld2017'],
    main: { hi: 12, lo: 6, rpe: [7, 9], sets: 3, rest: 120 },
    dup: [{ k: 'Lourd', r: [6, 8], rpe: 8, rest: 150 }, { k: 'Modéré', r: [8, 12], rpe: 8, rest: 90 }, { k: 'Léger', r: [12, 15], rpe: 8.5, rest: 60 }],
    blocks: { acc: { r: [10, 15], rpe: 7.5, sets: 1 }, int: { r: [6, 10], rpe: 8, sets: 0 }, real: { r: [6, 8], rpe: 8.5, sets: 0 } },
    acc: { r: [10, 15], rpe: 8.5, sets: 3, rest: 60 }, volumeTarget: [10, 20],
  },
  sport: {
    label: 'Prépa sport d’endurance', desc: 'Course, natation, triathlon : force lourde + pliométrie, volume réduit', src: ['ronnestad2014', 'acsm2026', 'schumann2022', 'wilson2012'],
    main: { hi: 10, lo: 4, rpe: [7, 8.5], sets: 3, rest: 180 },
    dup: [{ k: 'Lourd', r: [3, 5], rpe: 8, rest: 180 }, { k: 'Explosif', r: [3, 3], rpe: 6, rest: 150, speed: true }, { k: 'Modéré', r: [6, 8], rpe: 7.5, rest: 120 }],
    blocks: { acc: { r: [8, 10], rpe: 7, sets: 0 }, int: { r: [4, 6], rpe: 8, sets: 0 }, real: { r: [3, 5], rpe: 8, sets: -1 } },
    acc: { r: [8, 12], rpe: 7, sets: 2, rest: 60 }, plyo: true, run: true,
  },
  hyrox: {
    label: 'Prépa HYROX', desc: 'Course + 8 stations : force, stations spécifiques et séance HYROX de la semaine', src: ['brandt2025', 'acsm2026', 'schumann2022', 'bosquet2007'],
    main: { hi: 10, lo: 4, rpe: [7, 8.5], sets: 3, rest: 150 },
    dup: [{ k: 'Lourd', r: [4, 6], rpe: 8, rest: 180 }, { k: 'Modéré', r: [6, 10], rpe: 8, rest: 120 }, { k: 'Endurance de force', r: [12, 15], rpe: 7.5, rest: 75 }],
    blocks: { acc: { r: [8, 12], rpe: 7.5, sets: 0 }, int: { r: [4, 6], rpe: 8, sets: 0 }, real: { r: [12, 15], rpe: 8, sets: -1 } },
    acc: { r: [10, 15], rpe: 7.5, sets: 2, rest: 60 }, hyrox: true,
  },
  sante: {
    label: 'Forme & santé', desc: 'Remise en forme, sport santé, seniors', src: ['oms2020', 'fragala2019', 'acsm2026'],
    main: { hi: 15, lo: 8, rpe: [5, 7], sets: 2, rest: 120 },
    dup: [{ k: 'A', r: [10, 12], rpe: 6, rest: 120 }, { k: 'B', r: [12, 15], rpe: 6, rest: 90 }, { k: 'C', r: [8, 10], rpe: 6.5, rest: 120 }],
    blocks: { acc: { r: [12, 15], rpe: 5.5, sets: 0 }, int: { r: [10, 12], rpe: 6.5, sets: 0 }, real: { r: [8, 12], rpe: 7, sets: 1 } },
    acc: { r: [10, 15], rpe: 6, sets: 2, rest: 75 },
  },
};

/* Intensité des exercices de pliométrie (1 faible · 2 modérée · 3 élevée), d’après Potach & Chu (NSCA) */
const PLYO_INT = { pogo: 1, squat_jump: 1, cmj: 1, recep_uni: 1, box_jump: 2, box_jump_assis: 2, broad_jump: 2, skater: 2, saut_uni: 3, bounds: 3, drop_jump: 3 };

/* Phases de la périodisation par blocs (séquence : volume → force → puissance).
   r : reps de l’exercice principal ; plyo / power : intensité max autorisée (0 = pas encore) */
const PHASES = {
  aa: { l: 'Adaptation anatomique', r: [12, 15], rpe: [6.5, 7.5], sets: 0, rest: 75, plyo: 0, power: 0 },
  hyp: { l: 'Hypertrophie', r: [8, 12], rpe: [7.5, 8.5], sets: 1, rest: 120, plyo: 0, power: 0 },
  hypf: { l: 'Hypertrophie fonctionnelle', r: [5, 8], rpe: [7.5, 8.5], sets: 0, rest: 150, plyo: 0, power: 0 },
  force: { l: 'Force', r: [3, 5], rpe: [8, 9], sets: 0, rest: 210, plyo: 1, power: 1 },
  fv: { l: 'Force-vitesse', r: [2, 4], rpe: [7.5, 8.5], sets: -1, rest: 180, plyo: 3, power: 2 },
  vit: { l: 'Vitesse / puissance', r: [3, 3], rpe: [6, 6], sets: 0, rest: 150, plyo: 3, power: 3, speed: true },
  pic: { l: 'Pic de force', r: [1, 3], rpe: [8.5, 9], sets: -1, rest: 240, plyo: 1, power: 1 },
  end: { l: 'Force-endurance', r: [15, 20], rpe: [7.5, 8.5], sets: 0, rest: 60, plyo: 0, power: 0 },
  end2: { l: 'Endurance musculaire', r: [20, 25], rpe: [8, 8.5], sets: 0, rest: 45, plyo: 0, power: 0 },
  renfo: { l: 'Renforcement', r: [10, 12], rpe: [6, 7], sets: 0, rest: 90, plyo: 0, power: 0 },
  fonc: { l: 'Force fonctionnelle', r: [8, 10], rpe: [6.5, 7], sets: 0, rest: 120, plyo: 0, power: 1 },
};
const PHASE_SEQ = {
  hyrox: [['hyp', .3], ['force', .4], ['end', .3]],
  sport: [['hyp', .25], ['hypf', .25], ['force', .25], ['fv', .25]],
  force: [['hyp', .3], ['hypf', .25], ['force', .3], ['pic', .15]],
  puissance: [['hyp', .2], ['hypf', .2], ['force', .3], ['fv', .3]],
  hypertrophie: [['aa', .2], ['hyp', .5], ['hypf', .3]],
  recompo: [['aa', .2], ['hyp', .5], ['hypf', .3]],
  endurance: [['aa', .35], ['end', .35], ['end2', .3]],
  sante: [['aa', .4], ['renfo', .35], ['fonc', .25]],
};
const SPORTS = { course: 'Course à pied', velo: 'Vélo', natation: 'Natation' };

const LEVELS = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };
const PUBLICS = {
  standard: 'Sportif / adulte en bonne santé',
  sante: 'Sport santé / reprise / pathologie stabilisée',
  senior: 'Senior (65 ans et +)',
};
const PERIODS = {
  lineaire: { label: 'Linéaire', desc: 'Les reps baissent et l’intensité monte de semaine en semaine, puis décharge.' },
  ondulatoire: { label: 'Ondulatoire (DUP)', desc: 'Chaque séance de la semaine a sa zone : lourd, modéré, léger/vitesse.' },
  blocs: { label: 'Par phases (recommandé)', desc: 'Une qualité après l’autre : volume puis force puis puissance. La pliométrie arrive après la phase de volume.' },
};

/* Mobilité : doses selon l'ACSM (tenues statiques 10-30 s, 30-60 s chez les seniors) */
const MOBI = [
  { id: 'chat_vache', n: 'Chat-vache', z: 'Rachis', dose: '8-10 reps', cue: 'Enrouler puis creuser le dos lentement, en rythme avec la respiration' },
  { id: 'wgs', n: 'World’s greatest stretch', z: 'Hanches', dose: '5 par côté', cue: 'Fente avant, coude vers le sol puis rotation du buste bras vers le ciel' },
  { id: 'hanche_9090', n: 'Transitions 90/90', z: 'Hanches', dose: '6-8 transitions', cue: 'Assis, genoux à 90°, basculer les deux genoux d’un côté à l’autre' },
  { id: 'cheville_mur', n: 'Genou au mur (cheville)', z: 'Chevilles', dose: '10 par côté', cue: 'Talon au sol, pousser le genou vers le mur au-dessus des orteils' },
  { id: 'thoracique', n: 'Ouverture thoracique (livre ouvert)', z: 'Thoracique', dose: '8 par côté', cue: 'Allongé sur le côté, genoux pliés, ouvrir le bras du dessus en suivant la main des yeux' },
  { id: 'dislocations', n: 'Dislocations d’épaules (bâton / élastique)', z: 'Épaules', dose: '10 reps', cue: 'Prise large, passer le bâton devant puis derrière sans plier les coudes' },
  { id: 'cars_epaules', n: 'Cercles contrôlés d’épaule', z: 'Épaules', dose: '5 par sens', cue: 'Le plus grand cercle possible, lentement, sans bouger le buste' },
  { id: 'cars_hanches', n: 'Cercles contrôlés de hanche', z: 'Hanches', dose: '5 par sens', cue: 'Debout en appui, genou qui dessine le plus grand cercle possible' },
  { id: 'squat_profond', n: 'Squat profond tenu', z: 'Hanches', dose: 'tenue 30 s', cue: 'Talons au sol, coudes poussent les genoux vers l’extérieur' },
  { id: 'psoas', n: 'Étirement des fléchisseurs de hanche', z: 'Hanches', dose: 'tenue 30 s / côté', cue: 'Fente genou au sol, rétroversion du bassin, serrer le fessier' },
  { id: 'pigeon', n: 'Pigeon (fessiers)', z: 'Hanches', dose: 'tenue 30 s / côté', cue: 'Jambe avant pliée devant soi, buste qui s’avance doucement' },
  { id: 'ischios', n: 'Étirement des ischios', z: 'Ischios', dose: 'tenue 30 s / côté', cue: 'Talon sur un support bas, dos neutre, pencher depuis les hanches' },
  { id: 'pectoraux', n: 'Étirement des pectoraux (cadre de porte)', z: 'Épaules', dose: 'tenue 30 s / côté', cue: 'Avant-bras contre le cadre, avancer doucement le buste' },
  { id: 'mollets_et', n: 'Étirement des mollets', z: 'Chevilles', dose: 'tenue 30 s / côté', cue: 'Mains au mur, jambe arrière tendue, talon au sol' },
];

/* Sources : citées dans l'appli (écran Méthode) */
const SOURCES = {
  santos2021: 'Santos Junior ERT et al. (2021). Classification and Determination Model of Resistance Training Status. Strength Cond J 43(5):77-86.',
  mckay2022: 'McKay AKA et al. (2022). Defining Training and Performance Caliber: A Participant Classification Framework. Int J Sports Physiol Perform 17(2):317-331.',
  mcbride2009: 'McBride JM et al. (2009). Comparison of methods to quantify volume during resistance exercise. J Strength Cond Res 23(1):106-110.',
  deleva1996: 'de Leva P (1996). Adjustments to Zatsiorsky-Seluyanov’s segment inertia parameters. J Biomech 29(9):1223-1230.',
  vigouroux2024: 'Vigouroux L, Devise M (2024). Pull-Up Performance Is Affected Differently by the Muscle Contraction Regimens Practiced during Training among Climbers. Bioengineering 11(1):85.',
  ribeiro2020: 'Ribeiro B, Pereira A, Neves PP et al. (2020). The Role of Specific Warm-up during Bench Press and Squat Exercises: A Novel Approach. Int J Environ Res Public Health 17(18):6882.',
  ipf2026: 'International Powerlifting Federation (2026). Technical Rulebook, 1er mars 2026.',
  izquierdo2006: 'Izquierdo M et al. (2006). Differential effects of strength training leading to failure versus not to failure on hormonal responses, strength, and muscle power gains. J Appl Physiol 100(5):1647-1656.',
  kotarsky2018: 'Kotarsky CJ, Christensen BK, Miller JS, Hackney KJ (2018). Effect of progressive calisthenic push-up training on muscle strength and thickness. J Strength Cond Res 32(3):651-659.',
  kikuchi2017: 'Kikuchi N, Nakazato K (2017). Low-load bench press and push-up induce similar muscle hypertrophy and strength gain. J Exerc Sci Fit 15(1):37-42.',
  brandt2025: 'Brandt T et al. (2025). Acute physiological responses and performance determinants in Hyrox© – a new running-focused high intensity functional fitness trend. Front Physiol 16:1519240.',
  bosquet2007: 'Bosquet L, Montpetit J, Arvisais D, Mujika I (2007). Effects of tapering on performance: a meta-analysis. Med Sci Sports Exerc 39(8):1358-1365.',
  maddigan2014: 'Maddigan ME, Button DC, Behm DG (2014). Lower-limb and trunk muscle activation with back squats and weighted sled apparatus. J Strength Cond Res 28(12):3346-3353.',
  escamilla2010: 'Escamilla RF et al. (2010). Core muscle activation during Swiss ball and traditional abdominal exercises. J Orthop Sports Phys Ther 40(5):265-276.',
  salzgeber2019: 'Salzgeber AJ, Porcari J et al. (2019). Muscle activation during battle rope exercises. University of Wisconsin–La Crosse.',
  spiering2021: 'Spiering BA, Mujika I, Sharp MA, Foulis SA (2021). Maintaining physical performance: the minimal dose of exercise needed to preserve endurance and strength over time. J Strength Cond Res 35(5):1449-1458.',
  ebben2011: 'Ebben WP et al. (2011) et Wurm B et al. (2010). Kinetic analysis of several variations of push-ups.',
  schoenfeld2015: 'Schoenfeld BJ, Ogborn DI, Krieger JW (2015). Effect of repetition duration during resistance training on muscle hypertrophy: a systematic review and meta-analysis. Sports Med 45(4):577-585.',
  wilk2020: 'Wilk M et al. (2020). Impact du tempo sur le 1RM au développé couché, 90 hommes, descente de 2 à 10 s. J Hum Kinet 72.',
  wilk2020b: 'Wilk M et al. (2020). Impact of Duration of Eccentric Movement in the One-Repetition Maximum Test Result in the Bench Press among Women. J Sports Sci Med 19(2):317-322.',
  headley2011: 'Headley SA et al. (2011). Effects of lifting tempo on one repetition maximum and hormonal responses to a bench press protocol. J Strength Cond Res 25(2):406-413.',
  acsm2026: 'Currier BS et al. (2026). ACSM Position Stand — Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews. Med Sci Sports Exerc 58(4):851-872.',
  acsm2009: 'American College of Sports Medicine (2009). Position stand — Progression models in resistance training for healthy adults. Med Sci Sports Exerc 41(3):687-708.',
  schoenfeld2021: 'Schoenfeld BJ, Grgic J, Van Every DW, Plotkin DL (2021). Loading recommendations for muscle strength, hypertrophy, and local endurance: a re-examination of the repetition continuum. Sports 9(2):32.',
  schoenfeld2017: 'Schoenfeld BJ, Ogborn D, Krieger JW (2017). Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis. J Sports Sci 35(11):1073-1082.',
  bazvalle2022: 'Baz-Valle E et al. (2022). A systematic review of the effects of different resistance training volumes on muscle hypertrophy. J Hum Kinet 81:199-210.',
  zourdos2016: 'Zourdos MC et al. (2016). Novel resistance training-specific rating of perceived exertion scale measuring repetitions in reserve. J Strength Cond Res 30(1):267-275.',
  helms2016: 'Helms ER, Cronin J, Storey A, Zourdos MC (2016). Application of the repetitions in reserve-based rating of perceived exertion scale for resistance training. Strength Cond J 38(4):42-49.',
  reynolds2006: 'Reynolds JM, Gordon TJ, Robergs RA (2006). Prediction of one repetition maximum strength from multiple repetition maximum testing and anthropometry. J Strength Cond Res 20(3):584-592.',
  epley: 'Formules d’estimation du 1RM : Epley (1985) 1RM = charge × (1 + reps/30) ; Brzycki (1993) 1RM = charge / (1,0278 − 0,0278 × reps).',
  mayhew2008: 'Mayhew JL et al. (2008). Accuracy of prediction equations for determining one repetition maximum bench press in women before and after resistance training. J Strength Cond Res 22(5):1570-1577. — Reynolds JM et al. (2006). J Strength Cond Res 20(3):584-592 : pas plus de 10 reps pour estimer le 1RM.',
  rogerson2024: 'Rogerson D et al. (2024). Deloading practices in strength and physique sports: a cross-sectional survey. Sports Med Open 10:26.',
  grgic2017: 'Grgic J, Mikulic P, Podnar H, Pedisic Z (2017). Effects of linear and daily undulating periodized resistance training programs on measures of muscle hypertrophy: a systematic review and meta-analysis. PeerJ 5:e3695.',
  issurin2010: 'Issurin VB (2010). New horizons for the methodology and physiology of training periodization. Sports Med 40(3):189-206.',
  potach: 'Potach DH, Chu DA — chapitre « Plyometric training » in NSCA, Essentials of Strength Training and Conditioning : repères de 80-100 / 100-120 / 120-140 contacts par séance (débutant / intermédiaire / avancé).',
  devillarreal: 'de Villarreal ES, Kellis E, Kraemer WJ, Izquierdo M (2009). Determining variables of plyometric training for improving vertical jump height performance: a meta-analysis. J Strength Cond Res 23(2):495-506.',
  wilson2012: 'Wilson JM et al. (2012). Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. J Strength Cond Res 26(8):2293-2307.',
  schumann2022: 'Schumann M et al. (2022). Compatibility of concurrent aerobic and strength training for skeletal muscle size and function: an updated systematic review and meta-analysis. Sports Med 52:601-612.',
  ronnestad2014: 'Rønnestad BR, Mujika I (2014). Optimizing strength training for running and cycling endurance performance: a review. Scand J Med Sci Sports 24(4):603-612.',
  fragala2019: 'Fragala MS et al. (2019). Resistance training for older adults: position statement from the National Strength and Conditioning Association. J Strength Cond Res 33(8):2019-2052.',
  oms2020: 'OMS (2020). Lignes directrices de l’OMS sur l’activité physique et la sédentarité.',
  christen2016: 'Christen J et al. (2016). Temporal Robustness of the Session Rating of Perceived Exertion. Int J Sports Physiol Perform 11:1088-1093.',
  scantlebury2018: 'Scantlebury S et al. (2018). Validity of Retrospective Session Rating of Perceived Exertion to Quantify Training Load in Youth Athletes. J Strength Cond Res 32(7):1975-1980.',
  hotfiel2018: 'Hotfiel T et al. (2018). Advances in Delayed-Onset Muscle Soreness (DOMS): Part I: Pathogenesis and Diagnostics. Sportverletz Sportschaden 32(4):243-250.',
  foster2001: 'Foster C et al. (2001). A new approach to monitoring exercise training. J Strength Cond Res 15(1):109-115. — Haddad M et al. (2017). Session-RPE method for training load monitoring. Front Neurosci 11:612.',
  hooper1995: 'Hooper SL, Mackinnon LT (1995). Monitoring overtraining in athletes. Sports Med 20(5):321-327.',
  silbernagel2007: 'Silbernagel KG et al. (2007). Continued sports activity, using a pain-monitoring model, during rehabilitation in patients with Achilles tendinopathy. Am J Sports Med 35(6):897-906.',
  bompa2022: 'Bompa TO, Buzzichelli C (2022). Periodization of Strength Training for Sports, 4e éd. Human Kinetics : phases adaptation anatomique → hypertrophie → force maximale → conversion (puissance ou endurance musculaire) → maintien.',
  haff2016: 'Haff GG, Triplett NT (dir.) (2016). Essentials of Strength Training and Conditioning, 4e éd. (NSCA) : modèle linéaire hypertrophie/endurance (10-20 reps) → force de base (4-8) → force/puissance (2-5) → pic (1-3).',
  suchomel2018: 'Suchomel TJ, Nimphius S, Bellon CR, Stone MH (2018). The importance of muscular strength: training considerations. Sports Med 48(4):765-785 — les athlètes moins forts développent d’abord la force avant de mettre l’accent sur la puissance.',
  ronnestad2010: 'Rønnestad BR, Hansen EA, Raastad T (2010). Effect of heavy strength training on thigh muscle cross-sectional area, performance determinants, and performance in well-trained cyclists. Eur J Appl Physiol 108(5):965-975 — demi-squat, presse à une jambe, flexion de hanche à une jambe, mollets ; 3 × 4-10 RM, 2 fois/semaine.',
  iversen2021: 'Iversen VM, Norum M, Schoenfeld BJ, Fimland MS (2021). No time to lift? Designing time-efficient training programs for strength and hypertrophy: a narrative review. Sports Med 51(10):2079-2095.',
  rikli1999: 'Jones CJ, Rikli RE, Beam WC (1999). A 30-s chair-stand test as a measure of lower body strength in community-residing older adults. Res Q Exerc Sport 70(2):113-119. — Normes : Rikli RE, Jones CJ, Senior Fitness Test Manual (2001/2013) ; seuils d’autonomie : Rikli & Jones (2013).',
  tug: 'Shumway-Cook A, Brauer S, Woollacott M (2000). Predicting the probability for falls in community-dwelling older adults using the Timed Up & Go Test. Phys Ther 80(9):896-903 (seuil 13,5 s). — CDC STEADI : risque de chute accru à partir de 12 s.',
  enright1998: 'Enright PL, Sherrill DL (1998). Reference equations for the six-minute walk in healthy adults. Am J Respir Crit Care Med 158(5):1384-1387 (adultes de 40 à 80 ans).',
  tabata1996: 'Tabata I et al. (1996). Effects of moderate-intensity endurance and high-intensity intermittent training on anaerobic capacity and VO2max. Med Sci Sports Exerc 28(10):1327-1330 (protocole 20 s / 10 s × 8).',
  acsmflex: 'ACSM’s Guidelines for Exercise Testing and Prescription (11e éd.) / Garber CE et al. (2011) Med Sci Sports Exerc 43(7):1334-1359 : étirements ≥ 2-3 j/sem, tenues de 10-30 s (30-60 s chez les seniors).',
};
