import { local } from './lost-address';

export const daylightWords = {
  prime: () => local(
    'Сначала проведи луч по медной жилке: он поднимет противовес.',
    'Аввал нурро қад-қади рахи мис гузарон, то вазна боло равад.',
    'First guide light along the copper rail to raise the counterweight.',
  ),
  release: () => local(
    'Спустить противовес',
    'Вазнаро фурор',
    'Lower the counterweight',
  ),
  finished: () => local(
    'Противовес опустился. Дневные ставни остались открыты.',
    'Вазна поён фуромад. Даричаҳои рӯшноӣ боз монданд.',
    'The counterweight is down. The daylight shutters will stay open.',
  ),
} as const;
