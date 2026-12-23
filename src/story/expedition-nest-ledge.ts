import type {Lang} from '../game/settings';

export const NEST_LEDGE_WORDS:Readonly<Record<Lang,{brake:string;light:string;lit:string}>>={
  ru:{brake:'При падении удерживай ↑ у каната',light:'Зажечь красный фонарь',lit:'Красный фонарь горит.'},
  tg:{brake:'Ҳангоми фуромадан назди таноб ↑-ро нигоҳ дор',light:'Фурӯзон кардани чароғаки сурх',lit:'Чароғаки сурх фурӯзон аст.'},
  en:{brake:'Hold ↑ by the rope while falling',light:'Light the red lantern',lit:'The red lantern is lit.'},
};
