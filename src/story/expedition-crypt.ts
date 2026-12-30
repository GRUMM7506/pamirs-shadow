import { local } from './lost-address';

export function cryptLampToast(count: number): string {
  return count >= 2 ? local(
    'Обе лампы горят. Внутренняя решётка поднялась.',
    'Ҳар ду чароғак фурӯзонанд. Панҷараи дарунӣ боло рафт.',
    'Both lamps are lit. The inner grille has lifted.',
  ) : local(
    'Одна лампа горит. Вторая стоит на другом ярусе.',
    'Як чароғак фурӯзон аст. Чароғи дуюм дар ошёнаи дигар аст.',
    'One lamp is lit. The other is on a different level.',
  );
}
