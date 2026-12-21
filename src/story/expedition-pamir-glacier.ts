// Fixed field signs, not objectives: independent of guidance mode and never
// describe a sealed edge as an exit.
export const PAMIR_GLACIER_SIGNS={
  return:{
    text:'По нижним уступам можно вернуться на Ледяной склон.',
    textTg:'Аз лабаҳои поён ба Нишеби яхӣ баргаштан мумкин.',
    textEn:'The lower ledges return to the Ice Slope.',
  },
  shrine:{
    text:'За решёткой Святилище крюка. К склону — обратно по уступам.',
    textTg:'Паси панҷара Маъбади чангак аст. Ба нишебӣ аз лабаҳо баргард.',
    textEn:'The Hook Shrine is beyond the grate. The ledges return to the slope.',
  },
  lookout:{
    text:'На камне две насечки. По ним когда-то мерили край льда.',
    textTg:'Дар санг ду хатча ҳаст. Пештар бо онҳо канори яхро чен мекарданд.',
    textEn:'Two notches in the stone once marked the edge of the ice.',
  },
} as const;
