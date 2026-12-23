import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
export const SHEARS_SETTLED='a_shears_settled';
export const SHEARS_TIMING={early:14,late:25,pause:40,hold:8} as const;
export function shearsSettled(s:Pick<SaveData,'flags'>):boolean{return s.flags[SHEARS_SETTLED]===1;}
export const SHEARS_WORDS={
  ru:{start:'Щёлкнуть ножницами',ready:'Ещё щелчок',first:'Раз. Дождись, пока ножницы раскроются.',
    second:'Два. Теперь тихо, дай овцам осмотреться.',reset:'Ритм сбился. Попробуй два коротких щелчка.',
    done:'Овцы сами пошли к широкому загону. Так спокойнее и людям, и стаду.',note:'На просторной площадке стадо не толкается.'},
  tg:{start:'Қайчиро ҷарс задан',ready:'Боз як ҷарс',first:'Як. Сабр кун, то қайчӣ боз шавад.',
    second:'Ду. Акнун ором бош, бигзор гӯсфандон атрофро бинанд.',reset:'Зарб вайрон шуд. Ду ҷарси кӯтоҳро аз нав зан.',
    done:'Гӯсфандон худ ба оғили васеъ рафтанд. Ҳам одамон, ҳам рама оромтаранд.',note:'Дар ҷойи васеъ рама якдигарро тела намедиҳад.'},
  en:{start:'Click the shears',ready:'Click again',first:'One. Wait for the jaws to open.',
    second:'Two. Stay quiet and let the sheep look around.',reset:'The rhythm broke. Try two short clicks again.',
    done:'The sheep chose the wide pen. Easier on both the flock and the shepherd.',note:'The flock has room to stand without jostling.'},
} as const satisfies Readonly<Record<Lang,Record<'start'|'ready'|'first'|'second'|'reset'|'done'|'note',string>>>;
