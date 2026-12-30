import type { GalleryEchoRole } from '../world/fann-gallery';

type FannFoley = 'galleryDrip' | 'galleryBell' | 'galleryLatch' | 'galleryStep';
type GalleryCaption = 'drip' | 'bell' | 'latch' | 'latchAgain' | 'step' | 'stepAgain' | 'stepAfter' | 'ask' | 'lamp' | 'guard' | 'road';
interface Beat { at: number; caption: GalleryCaption; tone?: FannFoley; pitch?: number }

export const GALLERY_ECHO: Record<GalleryEchoRole, readonly Beat[]> = {
  caller: [
    { at:0,caption:'drip',tone:'galleryDrip' },
    { at:42,caption:'bell',tone:'galleryBell' },
    { at:70,caption:'ask' },
    { at:148,caption:'lamp' },
  ],
  keeper: [
    { at:0,caption:'latch',tone:'galleryLatch' },
    { at:24,caption:'latchAgain',tone:'galleryLatch',pitch:.86 },
    { at:56,caption:'guard' },
  ],
  traveler: [
    { at:0,caption:'step',tone:'galleryStep' },
    { at:14,caption:'stepAgain',tone:'galleryStep',pitch:.96 },
    { at:49,caption:'stepAfter',tone:'galleryStep',pitch:.84 },
    { at:81,caption:'road' },
  ],
};

export const galleryWords = {
  ru: {
    listen:'Прислушаться', caller:'Огонь звавшего', keeper:'У двери', traveler:'У сапожного верстака',
    drip:'[Капля падает в чашу.]', bell:'[После паузы звякает один колокольчик.]',
    latch:'[Скрипит засов.]', latchAgain:'[Засов скрипит снова.]',
    step:'[Слышен шаг.]', stepAgain:'[Ещё шаг.]', stepAfter:'[После паузы слышен шаг.]',
    ask:'Ты тоже это слышишь?', lamp:'Дожил. У лампы спрашиваю.',
    guard:'Сторожиха: «Я ждала у двери. Огонь горел вон там».',
    road:'Сапожник: «К утру подшил ему подошву. За сапогами он не пришёл».',
  },
  tg: {
    listen:'Гӯш кардан', caller:'Назди оташи нидокунанда', keeper:'Назди дар', traveler:'Назди мизи кафшдӯз',
    drip:'[Қатра ба коса меафтад.]', bell:'[Пас аз таваққуф як зангӯла садо медиҳад.]',
    latch:'[Забонаи дар ғиҷиррос мезанад.]', latchAgain:'[Забонаи дар боз садо медиҳад.]',
    step:'[Садои қадам меояд.]', stepAgain:'[Боз як қадам.]', stepAfter:'[Пас аз таваққуф садои қадам меояд.]',
    ask:'Ту ҳам инро мешунавӣ?', lamp:'Ана расидем. Аз чароғ мепурсам.',
    guard:'Бонуи посбон: «Назди дар мунтазир будам. Оташ он ҷо месӯхт».',
    road:'Кафшдӯз: «То саҳар таги мӯзаашро дӯхтам. Ӯ барои мӯзаҳояш наомад».',
  },
  en: {
    listen:'Listen', caller:"By the caller's fire", keeper:'By the door', traveler:"At the cobbler's bench",
    drip:'[A drop falls into the bowl.]', bell:'[After a pause, a single bell rings.]',
    latch:'[The latch creaks.]', latchAgain:'[The latch creaks again.]',
    step:'[A footstep.]', stepAgain:'[Another footstep.]', stepAfter:'[After a pause, another step.]',
    ask:'Do you hear it too?', lamp:"Look at me. Now I'm asking a lamp.",
    guard:'The watchwoman: "I waited by the door. The fire was over there."',
    road:'The cobbler: "I stitched his sole by morning. He never came for the boots."',
  },
} as const;
