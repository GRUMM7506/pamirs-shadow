import type {Lang} from '../game/settings';

export const VANE_WORDS:Readonly<Record<Lang,{
  take:string;hang:string;miss:string;settled:string;already:string;
}>>={
  ru:{take:'Взять груз',hang:'Поставить груз',miss:'Груз вернулся к нижнему упору по тросу.',
    settled:'Груз на упоре. Заслон опустился.',already:'Груз держит заслон.'},
  tg:{take:'Гирифтани бор',hang:'Гузоштани бор',miss:'Бор аз рӯи таноб ба такягоҳи поён баргашт.',
    settled:'Бор дар такягоҳ аст. Бодпаноҳ поён фаромад.',already:'Бор бодпаноҳро нигоҳ медорад.'},
  en:{take:'Take the weight',hang:'Set the weight down',miss:'The weight slid back to the lower stop along its line.',
    settled:'The weight is on the stop. The windbreak dropped.',already:'The weight is holding the windbreak.'},
};
