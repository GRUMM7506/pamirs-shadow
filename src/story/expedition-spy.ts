import type {Lang} from '../game/settings';

/** A single local album image. This is not Sitora's journal or a story-stage flag. */
export const SPY_ALBUM='l_spy_album';

export function spyAlbumKnown(flags:Readonly<Record<string,unknown>>):boolean {
  const value=flags[SPY_ALBUM];
  return value===true||typeof value==='number'&&Number.isFinite(value)&&value>0;
}

type SpyWords={
  inspect:string;album:string;lensTitle:string;aim:string;hold:string;aligned:string;miss:string;
  above:string;below:string;same:string;close:string;
};

export const SPY_WORDS:Record<Lang,SpyWords>={
  ru:{
    inspect:'Заглянуть в глазок',album:'Открыть снимок',lensTitle:'Глазок Ситоры',
    aim:'← → повернуть    ↑ снять    ↓ выйти',
    hold:'Дай изображению успокоиться.',aligned:'Кадр держится.',miss:'Линии ещё расходятся.',
    above:'Над водой',below:'Под водой',same:'Линия стены продолжается под водой.',close:'Закрыть',
  },
  tg:{
    inspect:'Ба дурбин нигаристан',album:'Аксро кушодан',lensTitle:'Дурбини Ситора',
    aim:'← → гардондан    ↑ акс гирифтан    ↓ баромадан',
    hold:'Бигзор тасвир ором шавад.',aligned:'Тасвир устувор аст.',miss:'Хатҳо ҳанӯз ба ҳам наомадаанд.',
    above:'Болои об',below:'Зери об',same:'Хати девор зери об идома дорад.',close:'Пӯшидан',
  },
  en:{
    inspect:'Look through the lens',album:'Open the photograph',lensTitle:"Sitora's Lens",
    aim:'← → turn    ↑ capture    ↓ exit',
    hold:'Let the image settle.',aligned:'The frame is steady.',miss:'The lines have not met yet.',
    above:'Above the water',below:'Below the water',same:'The line of the wall continues below the water.',close:'Close',
  },
};
