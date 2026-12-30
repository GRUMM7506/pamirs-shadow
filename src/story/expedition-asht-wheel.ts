export const AXIS_BRIDGE_SPEED=2;
export const AXIS_STOP_TICKS=14;
export const AXIS_LOCK_TICKS=36;
export const AXIS_DOCK_TICKS=60;
export const AXIS_WORDS={
  ru:{
    press:'Придавить жердь',watch:'Следить за осью',early:'Мостик ещё не дошёл до упора.',late:'Упор уже пройден. Дождись обратного хода.',
    locked:'Жердь удержала ось. Переходи на настил.',miss:'Мостик ушёл. Под ним есть страховка; попробуй снова.',
    ride:'Настил пошёл к стригалю.',take:'Взять жердь',needRide:'Сначала придержи ось и довези жердь на мостике.',
    carrying:'Жердь у тебя. Отнеси её стригалю.',give:'Вернуть жердь',read:'Поговорить со стригалем',
    done:'Эту жердь мой отец выстругал. Я подвешу на ней навес: и нам тень, и ягнятам спокойнее. Спасибо, что довёз её целой.',
  },
  tg:{
    press:'Чӯбро зер кун',watch:'Меҳварро мушоҳида кун',early:'Пулча ҳанӯз ба такягоҳ нарасидааст.',late:'Такягоҳ гузаштааст. Бозгашти пулчаро интизор шав.',
    locked:'Чӯб меҳварро нигоҳ дошт. Ба тахта гузар.',miss:'Пулча рафт. Зераш такягоҳи эҳтиётӣ ҳаст; боз кӯшиш кун.',
    ride:'Тахта ба сӯи пашмтарош ҳаракат кард.',take:'Чӯбро бигир',needRide:'Аввал меҳварро нигоҳ дор ва чӯбро бо пулча бирасон.',
    carrying:'Чӯб назди туст. Онро ба пашмтарош расон.',give:'Чӯбро баргардон',read:'Бо пашмтарош суҳбат кун',
    done:'Ин чӯбро падарам тарошида буд. Соябонро ба он меовезам: ҳам ба мо соя, ҳам ба барраҳо оромӣ. Раҳмат, ки онро солим расондӣ.',
  },
  en:{
    press:'Press the pole',watch:'Watch the axle',early:'The bridge has not reached its stop yet.',late:'The stop has passed. Wait for the return.',
    locked:'The pole caught the axle. Step onto the deck.',miss:'The bridge has moved on. The catch below is safe; try again.',
    ride:'The deck is carrying the pole towards the shearer.',take:'Take the pole',needRide:'First steady the axle and carry the pole across on the bridge.',
    carrying:'You have the pole. Take it to the shearer.',give:'Return the pole',read:'Talk to the shearer',
    done:'My father carved that pole. I will hang a shadecloth on it, for us and for the lambs. Thank you for bringing it back whole.',
  },
} as const;
