import { build } from './expedition-build';
import { FANN_SIPHON_GATE } from './fann-siphon';

export const FANN_DRAIN_LAYOUT = {
  returnMouth: [13, 16, 0],
  catch: [12, 17, 2],
  dryTreads: [[12, 17, 5], [12, 18, 8], [35, 42, 12], [36, 42, 15], [35, 41, 18],
    [36, 42, 21], [35, 41, 24], [36, 42, 27], [35, 39, 30], [35, 39, 33], [33, 36, 35]],
  baffle: [40, 31, 46, 38],
  basin: [34, 36, 51, 44],
  dryBench: [52, 36, 54, 44],
  note: [54, 35],
  airMouth: [59, 23, 27],
  siphon: [13, 16, 50],
  siphonShaft: [55, 58, 36],
} as const;

const d = FANN_DRAIN_LAYOUT;
export const fannDrain = build('k_fann_drain', 'Отвод ручья', -19, 22, ['11', '01', '11'], {
  sealBoundaries: true,
  piers: [],
  blocks: [
    [1, 1, 11, 16], [12, 9, 35, 16], [18, 1, 35, 4], [36, 1, 43, 6], [44, 1, 58, 8], [44, 9, 58, 22],
    [30, 17, 34, 33], [43, 23, 58, 30], [40, 29, 42, 30], [...d.baffle],
    [1, 34, 33, 34], [1, 35, 30, 45], [1, 46, 12, 49], [31, 35, 33, 44], [47, 31, 58, 31], [...d.dryBench],
    [31, 45, 54, 45],
  ],
  steps: [[...d.catch], ...d.dryTreads.map(([a,b,y]):[number,number,number] => [a,b,y]), [55,58,38], [55,58,41], [55,58,44], [55,58,47], [12,17,48]],
  openings: [[d.returnMouth[0],d.returnMouth[2],d.returnMouth[1],d.returnMouth[2]], [d.siphon[0],d.siphon[2],d.siphon[1],d.siphon[2]], [43,d.airMouth[1],d.airMouth[0],d.airMouth[2]]],
  water: [[...d.basin]],
}, [
  { type: 'start', x: 15, y: 1 },
  { type: 'hint', x: 12, y: 0, w: 6, h: 3,
    text: 'В Колодец — прыжком вверх. К ручью — удерживай {down} на досках.',
    textTg: 'Ба Чоҳ ба боло ҷаҳ. Ба сӯи ҷӯй рӯйи тахтаҳо {down}-ро нигоҳ дор.',
    textEn: 'Jump up to the Well. Hold {down} on the boards for the brook.' },
  { type: 'sign', x: 34, y: 8, wall: true,
    text: 'Сухой путь к Колодцу — налево и вверх по доскам. Ручей внизу.',
    textTg: 'Роҳи хушки Чоҳ — ба чапу аз тахтаҳо ба боло. Ҷӯй дар поён аст.',
    textEn: 'The dry way to the Well is left and up the boards. The brook is below.' },
  { type: 'sign', x: 37, y: 32, wall: true,
    text: 'Камень уходит под воду. Умеешь плавать — нырни ниже струи, потом всплыви справа. К Колодцу можно вернуться сухими досками.',
    textTg: 'Санг зери об меравад. Агар шино карда тавонӣ, зери ҷараён ғӯта зану аз рост ба рӯйи об баро. Ба Чоҳ аз тахтаҳои хушк баргаштан мумкин.',
    textEn: 'The rock drops beneath the water. If you can swim, dive below the current and surface on the right. The dry boards still lead back to the Well.' },
  { type: 'current', x: 36, y: 40, w: 13, h: 4, flow: 0.55, readable: true },
  { type: 'gate', x: d.siphonShaft[0], y: d.siphonShaft[2], w: 4, h: 1, flag: FANN_SIPHON_GATE, style: 'stone' },
  { type: 'gate', x: d.siphon[0], y: d.siphon[2], w: 4, h: 1, flag: FANN_SIPHON_GATE, style: 'stone' },
  { type: 'sign', x: 52, y: 35, wall: true,
    text: 'Сифон внизу. Люк ждёт плавания, Крыльев и победы над Стражем тьмы. Если он открыт, удерживай {down} на досках. Под камнем иди налево.',
    textTg: 'Сифон поён аст. Дарича баъди шиноварӣ, Болҳо ва пирӯзӣ бар Посбони торикӣ кушода мешавад. Рӯйи тахтаҳо {down}-ро нигоҳ дор. Зери санг ба чап рав.',
    textEn: 'The hatch below needs Swimming, Wings and victory over the Dark Guardian. Hold {down} on the boards, then go left under the rock.' },
  { type: 'sign', x: d.note[0], y: d.note[1], wall: true,
    text: 'Наверху решили, что здесь никого. Мы услышали ответ из-под воды и вернулись за ними. Назад — под камнем налево.',
    textTg: 'Боло гумон карданд, ки ин ҷо касе нест. Мо ҷавобро аз зери об шунидему аз пасашон баргаштем. Бозгашт — ба чап аз зери санг.',
    textEn: 'They thought no one was down here. We heard an answer from under the water and went back for them. Return left beneath the rock.' },
], {
  zone:'caves', indoor:true, dark:.47, sceneryDensity:.016, platformRating:5,
  note:'Сухие доски ведут к Колодцу. Под каменным языком короткий заплыв к старой надписи.',
});
