/** Simulation ticks, not an animation or wall clock; muted players see the
 * same physical drying/firm/fraying transition as everyone else. */
export const NET_DRY_TICKS=24;
export const NET_FIRM_TICKS=330;
export const NET_LOOSEN_TICKS=42;
export const NET_RAISE_TICKS=36;
export const NET_WORDS={
  ru:{
    start:'Подтянуть узлы',drying:'Мокрые петли ещё провисают. Дождись, пока они натянутся.',
    finish:'Поднять невод',miss:'Узлы ослабли. Страховка удержит; вернись к ближайшему берегу.',
    incomplete:'Сначала проверь натянутые узлы на всём неводе.',
    raising:'Три узла держат. Невод поднимается.',
    read:'Осмотреть невод',
    raised:'На краю осталась маленькая петля для детской руки. Кажется, здесь учили не только ловить рыбу, но и отпускать её.',
  },
  tg:{
    start:'Гиреҳҳоро таранг кун',drying:'Ҳалқаҳои тар ҳанӯз овезонанд. Мунтазир шав, то таранг шаванд.',
    finish:'Тӯри моҳигириро бардор',miss:'Гиреҳҳо суст шуданд. Тӯри эҳтиётӣ нигоҳ медорад; ба соҳили наздик баргард.',
    incomplete:'Аввал гиреҳҳои тарангро дар тамоми тӯр бисанҷ.',
    raising:'Се гиреҳ устуворанд. Тӯри моҳигирӣ боло меравад.',
    read:'Тӯрро аз назар гузарон',
    raised:'Дар канор ҳалқаи хурде барои дасти кӯдак мондааст. Гӯё ин ҷо на танҳо моҳигирӣ, балки сар додани моҳиро ҳам меомӯхтанд.',
  },
  en:{
    start:'Tighten the knots',drying:'The wet loops still sag. Wait for them to tighten.',
    finish:'Raise the seine',miss:'The knots have loosened. The hammock will catch you; return to the nearer bank.',
    incomplete:'First test the taut knots across the entire seine.',
    raising:'All three knots hold. The seine is rising.',
    read:'Inspect the seine',
    raised:'A little loop for a child\'s hand remains at the edge. It seems they taught children here not only to catch fish, but to let them go.',
  },
} as const;
