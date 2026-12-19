import { local } from './lost-address';

export const expeditionRailWords = {
  walked: () => local(
    'Луч дошёл до упора. Противовес удерживает внутреннюю решётку.',
    'Нур ба истгоҳ расид. Вазнаи мувозинат панҷараи даруниро нигоҳ медорад.',
    'The beam reached the stop. The counterweight is holding the inner grille.',
  ),
  warmed: () => local(
    'Чаша горит. Иди влево по медной жилке и держи Свет.',
    'Коса фурӯзон аст. Қад-қади рахи мис ба чап рав ва нурро нигоҳ дор.',
    'The bowl is lit. Walk left along the copper rail and keep holding Light.',
  ),
  faded: () => local(
    'Луч погас. Вернись к правой чаше и начни заново.',
    'Нур хомӯш шуд. Ба косаи рост баргард ва аз нав оғоз кун.',
    'The beam went out. Return to the right bowl and start again.',
  ),
} as const;
