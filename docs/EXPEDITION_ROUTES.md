# Экспедиция • маршрутные листы

Срез данных из WORLD_4_EXPEDITION.json на febef689. Играбельны участки 1–6, всего 16 уникальных комнат до Депо. Открыт и обратный подъём из метро на Базар. Продолжение к Телебашне пока в проекте. Условия проверяются при выходе из указанной комнаты. Знак + требует все ключи. Стрелки указывают сторону проёма. Обратная сторона читается отдельно. Прежние связи archiveOnly исключены.

## Очередь основных участков

Соседние строки делят одну комнату. Участок сдаётся после прохода туда и обратно с перечисленными ключами и без дополнительных наград. У односторонних срезов проверять путь до ближайшего самовара. Названия в квадратных скобках обозначают полученные ключи.

1. `c_roof` → `c_market` → `c_bazaar` → `c_shrine` [ab:dash] → `c_bazaar` → `c_teahouse`
2. `c_teahouse` → `c_dispatch_room` → `c_dispatch_practice` [c_dispatch_dash] → `c_dispatch_yard` [c_dispatch_signal]
3. `c_dispatch_yard` → `c_dispatch_shaft` → `c_dispatch_switch` [c_dispatch_called] → `c_dispatch_window` [c_dispatch_done]
4. `c_dispatch_window` → `c_dispatch_switch` → `c_last_call` [c_caller_shutter, c_caller_met]
5. `c_last_call` → `c_dispatch_switch` → `c_dispatch_shaft` → `c_dispatch_yard` → `c_dispatch_practice` → `c_dispatch_room` → `c_teahouse`
6. `c_teahouse` → `c_underpass` → `c_boss` [boss:serpent, c_depot_gate] → `c_metro` → `c_depot`
7. `c_depot` → `c_metro` → `c_bazaar` → `c_shrine` → `c_antenna`
8. `c_antenna` → `v_foot` [v_road_brief] → `v_road_canopies` → `v_road_transfer` [v_road_crossed, v_road_signal] → `v_road_canopies` → `v_foot` [v_road_done] → `v_gorge` [ab:pogo, v_river_sluice]
9. `v_gorge` → `v_river` → `v_falls` → `v_cliff` [v_cliff_braced, v_river_crossing] → `v_camp`
10. `v_camp` → `p_kishlak` → `v_camp` → `v_cliff` → `v_ledge` → `v_bridge` [boss:dev]
11. `v_bridge` → `v_wall` [ab:wall] → `v_pass` → `v_spring` → `v_upper_channel` → `v_upper_beacon` [v_upper_lantern]
12. `v_upper_beacon` → `v_top` → `v_spring` → `v_pass` → `l_shore`
13. `l_shore` → `l_cliffs` → `l_village` → `l_pier` → `l_ruinsub` → `l_cave` [ab:swim] → `l_guide_inlet` [l_guide_line]
14. `l_guide_inlet` → `l_guide_current` → `l_guide_bell` [l_guide_bell] → `l_guide_current` → `l_guide_inlet` [l_guide_done] → `l_cave`
15. `l_cave` → `l_tunnel` → `l_wreck` → `l_deep` [boss:nahang] → `l_wreck` → `l_tunnel` → `r_stair`
16. `r_stair` → `r_watch` → `r_threshold_yard` [r_threshold_lifted, r_threshold_witnessed] → `r_hall1` → `r_shrine` [ab:light]
17. `r_shrine` → `r_hall1` → `r_court` → `r_temple` [temple:open] → `r_sogd_rail` [r_sogd_rail] → `r_sogd_daylight` [r_sogd_shutters]
18. `r_sogd_daylight` → `r_market` → `r_crypt` [crypt:open] → `r_boss` [boss:bronze] → `r_deep`
19. `r_deep` → `r_sogd_edict` [sogd_edict:open] → `r_sogd_cloth` [sogd_cloth:open] → `r_sogd_gate_top` → `r_sogd_gate_inside` → `r_sogd_cistern` → `r_sogd_names` [sogd_public:open] → `k_entry`
20. `k_entry` → `k_crystal` → `k_shrine` [ab:double] → `k_maze` → `k_root`
21. `k_root` → `k_fann_ascent` → `k_fann_gallery` → `k_fann_echo` [fann_echo_addressed] → `k_fann_return` → `k_fann_ascent` → `k_root`
22. `k_root` → `k_boss` [boss:dark] → `k_root` → `k_fann_ascent` → `k_fann_return` → `k_fann_drain`
23. `k_fann_drain` → `k_siphon` → `k_bellows` → `k_bucket` → `k_lift` [design:lift] → `k_scale` → `l_weight` [design:west]
24. `l_weight` → `l_rock` → `l_spur` → `l_threads` → `l_crown` [design:net] → `l_ladder` → `l_pier`
25. `l_pier` → `l_ladder` → `l_crown` → `l_beach` [design:cliff] → `l_wheel` → `v_roof` → `v_ribs`
26. `v_ribs` → `p_shelter` → `p_sail` → `p_whistle` → `p_bowl` → `p_back` → `p_turn` [design:rear]
27. `p_turn` → `p_watch_board` → `p_watch_gully` [p_watch_route_clear] → `p_watch_board` [p_watch_route_call, p_watch_route_ready] → `p_watch_gully` → `p_wind` → `p_shrine` [ab:hook]
28. `p_shrine` → `p_relief_ledge` [pamir_rope_set] → `p_relief_winch` [pamir_relief_done] → `p_return_vane` [p_return_vane_raised, p_return_report_sent] → `p_relief_winch` → `p_relief_shelter`
29. `p_relief_shelter` → `p_bridge` → `p_peak` [boss:leopard] → `p_star` [design:lens] → `p_star_eaves` → `p_return_vane`
30. `p_return_vane` → `p_turn` → `p_scree` → `t_basket` [design:post] → `t_survey_lookout` → `t_camp` → `t_reeds`
31. `t_reeds` → `t_edge` → `c_underpass` → `c_teahouse` → `c_bazaar` → `c_shrine`
32. `c_shrine` → `c_bazaar` → `c_metro` → `c_bazaar` → `c_market` → `c_alley` → `h_gate`
33. `h_gate` → `h_seal_test` [hisor_trace_read] → `h_watch_change` [hisor_watch_kept] → `h_wall` → `h_tower` → `h_open_ledger` [h_ledger_order_read, h_ledger_receipt_read, h_ledger_witnessed]
34. `h_open_ledger` → `h_hall` [hall:open] → `h_dungeon` → `h_throne` [boss:shadow, hisor_finale_ready, h_hatch, ending:duty] → `h_gate`

## Ветви с собственной наградой

### За рёбрами лавины

v_ribs → rim_ridge_road → rim_ridge_end · ab:wall + boss:dev. В ущелье слышен удар камня. Видны две прочные полосы породы, а посередине стены крошатся. Держись полос, затем перескочи жёлоб. Козерог осыпи. Перед броском он царапает опору. Вымани его на трещину и ударь вниз с боковой полки; сорвался — поднимайся с нижнего уступа. Пояс чабана: экземпляр ремесленной находки и 80 монет за очищенную дорогу. Тайник — rim_ridge_cache.

### Над отзывом с воды

l_chime → rim_mirror_road → rim_mirror_end · ab:swim + ab:double + boss:nahang. Блики на потолке ведут к воздушному карману, а не к выходу. Из кармана дождись обратной струи и выпрыгни на сухой уступ. Сухой верхний колодец. Второй прыжок нужен после разворота под низким сводом. С кромки видно, как верхняя струя возвращается в озеро. Амулет «Тихая вода»: при экипировке даёт больше времени под водой. Основные маршруты рассчитаны без него. Тайник — rim_mirror_cache.

### По дыму гончаров

r_kiln → rim_kiln_road → rim_kiln_end · ab:light + boss:bronze. Освети вытяжные швы: два закопчённых отверстия дают тягу, гладкая полоса её не держит. Путь вверх считывается по наклону дыма. На стене сохранились следы рук. Встань так, чтобы чарог подсветил два противоположных отражателя, и открой нишу над печью. Амулет «Тёплая глина»: чарог дольше сохраняет свет при экипировке, без изменения обязательных загадок. Тайник — rim_kiln_cache.

### Дальняя смена

k_tools → rim_shift_road → rim_shift_end · ab:light + ab:double + fann_echo_addressed. Одна балка даёт два удара эха и держит вес, сгнившая отвечает один раз. Следующая балка видна до прыжка; снизу петля для повторной попытки. Каменный гул. Звон перед ударом показывает, какой ярус дрогнет; меняй ярус и атакуй после осыпи. Стартовая сухая ниша показывает оба яруса. 90 монет и фонарь смены для витрины находок; не новая песенная строка. Тайник — rim_shift_cache.

### Дальше Теневого моста

p_track_07 → rim_wind_road → rim_wind_end · ab:hook + boss:leopard. Два кольца звенят не одновременно. Зацепись за нижнее в затишье и выйди к верхнему после порыва; снизу есть полка для безопасного повтора. Порог чайханы виден издалека по тёплому окну. Последнее кольцо позволяет добраться до входа, аварийная лестница опущена с площадки. Самовар, первый привал с полным восстановлением и новая точка быстрого пути после отдыха. Тайник — rim_wind_cache.

### К наружной стене Хисора

h_watch_change → rim_court_road → rim_court_end · ab:hook + h_hatch. Кольца над бойницами ведут наружу. Не прыгай в узкие бойницы: цепь из двух крюков видна с широкой полки. Разверни наружное зеркало крюком с балкона, чтобы увидеть знак над закрытым ящиком. Арена Тени и её выбор не затрагиваются. Амулет «Медный отблеск»: показывает индикатор уже видимых поблизости тайников, не открывая двери. Тайник — rim_court_cache.

### За последним причалом

t_moor → rim_river_road → rim_river_end · ab:swim + boss:boar. Следы брода под водой уходят между корнями. Воздух у первой опоры; вторая держит пристанную лестницу, видимую снизу. На сухом островке за широкой протокой стоит чайхана. Сразу за порогом есть самовар, с террасы видно крышу Кордона. Самовар и точка быстрого пути после отдыха; разговор с паромщиком о том, почему он остался. Тайник — rim_river_cache.

### Выше выпаса

a_cloud → rim_cloud_road → rim_cloud_end · ab:double + boss:khurshed. Ткань на кольях показывает направление восходящего воздуха. Дождись, пока натянется верхняя лента, и используй второй прыжок над каменной губой. На дальней полке виден Оқсукон и путь, которым поднимались. На столе готова пиала для того, кто пришёл пешком. Самовар, точка быстрого пути после отдыха и подпись к панораме Оқсукон в дневнике. Тайник — rim_cloud_cache.

### За монтажной рамой

x_cut → rim_echo_road → rim_echo_end · ab:light + ab:hook. Чарог показывает неподвижные края кадра. Зацепись за край с цельной рамой — мерцающая пустая рама не держит. Дубль Курьера. Мимика сначала проигрывает твоё движение, затем выдаёт его с задержкой. Используй крюк, чтобы показать дублю один маршрут, а выйти по другому. 85 монет и новый узор для плаща; косметика, не новая концовка. Тайник — rim_echo_cache.

### За последней вывеской

c_last_call → rim_neon_road → rim_neon_end · ab:double + c_dispatch_done. Тканевые полотна показывают направление ветра, но не держат вес. После короткого рывка между опорами второй прыжок выводит на сухой карниз. Нижний жёлоб ведёт обратно к началу. Из тёплого окна видна вывеска Курьерской. Последний подъём идёт вдоль глухой стены, а за порогом открывается вид на весь пройденный городской круг. Самовар с восстановлением и новой точкой быстрого пути после отдыха. Из чайханы видно свет в окне на стартовых Крышах. Тайник — rim_neon_cache.

## Срезы

- v_camp → p_kishlak (v_river_crossing). После ремонта настила пастух спускает ступень. Кишлак доступен для ночлега задолго до тракта. Выход на тракт требует крыльев.
- v_gorge → v_river (ab:pogo). После удара под заслонкой видна сухая ступень. К водопаду можно идти по реке, оставив стоянку на возвращение.
- v_mill_sluice → v_upper_channel (mill_return + ab:double). После пуска привода поднять поплавок. С канала можно вернуться за мешком.
- l_shore → v_flume (ab:swim + v_upper_lantern). Обойти плёс под корнями и всплыть внутри холостого лотка. От Берега раньше открывается высокая разведка без возвращения к Перевалу.
- l_guide_current → r_watch (boss:nahang). С поднятым белым флагом пригнуться под засовом. Лодку подтягивает к низу дозорной башни. Дальше идти пешком.
- r_hall1 → r_threshold_yard (r_threshold_witnessed). Из двора пустить тень порога под арку. Пройти к колоннам, пропустив улицу у храма.
- r_sogd_gate_inside → k_trail_fault (sogd_public:open + k_trail_rope + ab:double). После возвращения верёвки через проём под воротами видна меловая тропа. Дальше сразу к зеркалу и Шарифу.
- k_crystal → k_shrine (sogd_public:open). По дрожащему отражению выбрать левую полость, пройти к крыльям сверху. На обратном пути выйти к мышам через Развилку.
- k_fann_gallery → k_sill_01 (ab:light + ab:double). По удару каблука отвести фонарь. От старых светильников к водомеру и мастерской без Обвала.
- p_watch_gully → p_relief_ledge (ab:hook + pamir_rope_set). Из желоба протянуться к оставленной скобе. При повторном заходе на станцию можно миновать святилище.
- p_star_eaves → p_return_vane (boss:leopard + ab:hook). Дёрнуть флажок с карниза купола. После боя спуститься от звёзд к Мадине и сверить запись.
- p_return_vane → p_turn (p_return_report_sent + ab:hook). Поймать ветром наружную петлю. После доклада открывается верхний выход на поворот и спуск к почте после Пика.
- h_tower → h_open_ledger (hisor_watch_kept). После передачи смены открыть решётку из башни. Свидетеля можно найти до зажигания зала.
- t_spoor → t_waves (ab:double). Пройти по следу из-под сухой изгороди. Уйти с добровольной арены через невод, в обход прежних следов.
- v_gorge → v_cliff (ab:pogo + v_river_crossing). После натяжения настила ударом вниз открыть возвращение к стоянке без повторного подъёма у струи.
- v_ledge → p_glacier (boss:leopard + ab:hook). После Пика и крюка видно место старой страховки над Карнизом. Это обратная дорога с ледника, не ранний вход к святилищу.
- l_crown → a_orchard (design:net + a_water_flowing). После спуска лестницы и подачи пресной воды от сада открывается подъём на верхний берег. В Ашт можно вернуться по сухой тропе.
- r_watch → r_hall1 (r_threshold_witnessed). Лоджия открывается с обеих сторон только после свидетельства у порога; от башни можно снова выйти к колоннам.
- k_crystal → k_bats (ab:double + fann_echo_addressed). После передачи ответа увидеть верхнюю щель в свете, вторым прыжком выйти к мышам без повтора у входа.
- p_star → p_relief_winch (boss:leopard + ab:hook + p_observatory_shutter). После Пика и открытия ставни спуститься с балкона по внешней скобе к лебёдке.
- h_open_ledger → r_well (boss:shadow + h_ledger_witnessed + ab:light). После победы и свидетельства открыть лестницу из архива. Другой конец позволяет вернуться к свидетелю без обхода крепости.
- a_fold → a_wool (a_water_flowing). После подачи пресной воды можно перейти от кошары к шерстяному двору без лишнего круга по солончаку.
- x_drop → x_frame (ab:light + k_fann_drain_latch). После открытия сухого хода подсветить шов на нижней раме. Возврат из Изнанки не требует повторять её обход.
- t_camp → t_whisper (design:discover_t_whisper + ab:swim). След, найденный внутри тайника, ведёт по тихой кромке к кордону. Снаружи раньше находки не открывается.
- c_rating_scan → c_address_storehouse (c_rating_wheel + c_service_bridge_hatch). Люк снимает засов, но само окно поднято только после возврата колеса на место. Когда сделано и то и другое, окно открыто в обе стороны: можно вернуться к Двору фонарщиков, не обходя всю петлю.
- l_home_stairs → r_line (boss:bronze + l_home_kitchen_seen). На верхней отметке лестницы видна кирпичная арка. Из руин убирают подпорку после стража; метка кухни показывает, на каком уровне искать дверь. Обратный ход сухой.
- c_lamplighters_yard → k_exit (boss:dark + k_hatch + c_rating_wheel). Тёплый воздух выдаёт боковую решётку. Она освобождается при открытом шахтном люке и работающем колесе в городе. Для выхода обратно идти по боковой лестнице.
- h_open_ledger → k_crystal (boss:shadow + h_hatch). За архивной полкой видны кристаллы. После Тени и открытия выхода появляется служебная ступень. Вернуться можно пешком через ту же дверь.
- c_dispatch_switch → t_reeds (boss:boar + t_survey_route + c_dispatch_done). Провод из Коммутатора выходит к камышам. Открывая просеку, егерь сверяет безопасную тропу, а диспетчер завершает вызов. Точка приземления видна с обеих сторон.

## Стражи

- Аждаҳо из вывесок · c_boss · основной путь. Подход из c_underpass, повтор от c_teahouse. Два сигнала Седы, подход с востока. За победой нужно отдельно нажать рычаг депо. Насиба доступна
- Дев моста · v_bridge · основной путь. Подход из v_ledge, повтор от v_camp. Настил закреплён. Запад ведёт к святилищу рук
- Наҳанг · l_deep · основной путь. Подход из l_wreck, повтор от l_shore. Белый флаг у обоих входов. От катера через тоннель к Ступеням
- Бронзовый страж · r_boss · основной путь. Подход из r_crypt, повтор от r_market. Дневные ставни и две лампы склепа либо чаша колодца. Провал ведёт к приказу, имена ещё закрыты
- Сердце тьмы · k_boss · основной путь. Подход из k_root, повтор от k_root. Путник назван. Можно вернуться к шахте, в проекте включается нижняя клеть
- Дух барса · p_peak · основной путь. Подход из p_bridge, повтор от p_relief_shelter. Спасение и доклад. Открываются спуск к лагерю, обсерватория и шестая печать
- Тень Памира · h_throne · основной путь. Подход из h_dungeon, повтор от h_gate. Шесть печатей, смена, архив и три чаши. Хранитель и люк активны до выбора
- Секач · t_den · по желанию. Подход из t_poplars, повтор от t_camp. Ветка рощи. Дальний тайник за камнем, выход обратно на восток
- Албасты · t_heart · по желанию. Подход из t_oxbow, повтор от t_camp. Из Старицы. Открывается дальняя часть логова. Назад на запад
- Чабан Хуршед · a_fold · по желанию. Подход из a_orchard, повтор от a_camp. Из сада. После боя появляется собеседник с чаем и доступ за каменную створку
- Тигран · x_stage · по желанию. Подход из x_hall, повтор от x_hall. От самовара за кулисы. Освобождение сцены, в проекте проход в монтажную через дубль

## Неоновый Душанбе

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `c_roof` Крыши · 010/111 | Увидеть доставку над городом, освоить высоту удержания прыжка. Позднее проверить накренившуюся букву | — | ↓ c_market (свободно) |
| `c_antenna` Телебашня · 1 | На верхнем карнизе напечатать имя Манижи после Змея. Надпись видна с остановки | — | ↑ v_foot (ab:dash) • → c_shrine (ab:dash + boss:serpent) |
| `c_market` Ночной рынок · 11 | Развести встречный поток под вывесками, выбрать башню или спуск к Рафику | — | ↑ c_roof (свободно) • ← c_alley (свободно) • → c_bazaar (свободно) |
| `c_tower` Старая башня · 11 | Осмотреть высокий выход на тракт. Вернуться за ним с крыльями | — | → p_road (ab:double) • ← c_shrine (ab:double) |
| `c_alley` Переулок · 1 | Запомнить шесть меток на воротах, уйти через подземку. Это обратный адрес похода | — | ← h_gate (boss:serpent + boss:dev + boss:nahang + boss:bronze + boss:dark + boss:leopard) • → c_market (свободно) • ↓ c_sewer (свободно) |
| `c_metro` Заброшенное метро · 11 | Пройти под рынком к синему выходу базара. На возврате это прямая дорога к шести меткам | — | ↑ c_bazaar (ab:dash) • ← c_depot (свободно) • ↓ c_lantern_stair (boss:serpent) • ↓ c_boss (boss:serpent + c_depot_gate + c_dispatch_done + c_caller_met) |
| `c_bazaar` Подземный базар · 1 | Встретить Рафика до его отъезда. Восточная ниша ведёт к первому знаку | — | ← c_market (свободно) • ↑ c_shrine (свободно) • → c_teahouse (ab:dash) • ↓ c_metro (ab:dash) |
| `c_shrine` Святилище рывка · 1 | Пробудить знак на сухой полке | Пробудить знак на сухой полке → ab:dash (свободно) | ↓ c_bazaar (свободно) • ← c_antenna (ab:dash + boss:serpent) • → c_tower (ab:double) |
| `c_teahouse` Чайхана «Сомон» · 11 | Отдохнуть у Сафара и заметить вторую пиалу. Отсюда идут к Седе и под Площадь | — | ← c_bazaar (ab:dash) • ↓ c_underpass (ab:dash) • → c_dispatch_room (свободно) |
| `c_underpass` Подземный переход · 11 | Сравнить состояние решётки с ответом за ставней. Отсюда виден путь в тугаи | — | → t_edge (после шести стражей, вызова диспетчерской, горного донесения и почтовой створки) • ↑ c_teahouse (ab:dash) • ↓ c_boss (c_dispatch_done + c_caller_met) |
| `c_boss` Площадь вывесок · 11111 | Переждать вспышку вывесок, победить Аждаҳо · Перевести рычаг у западного выхода | Переждать вспышку вывесок, победить Аждаҳо → boss:serpent (c_dispatch_done + c_caller_met) • Перевести рычаг у западного выхода → c_depot_gate (boss:serpent) | ↑ c_underpass (c_dispatch_done + c_caller_met) • ↑ c_metro (boss:serpent + c_depot_gate + c_dispatch_done + c_caller_met) • ↓ c_service_bridge (c_service_bridge_hatch + boss:serpent + c_dispatch_done + c_caller_met) |
| `c_depot` Депо · 1 | Взять письмо у решётки. Люк под ногами отпирается в Фанах | — | ↓ k_exit (k_hatch) • ← c_sewer (свободно) • → c_metro (свободно) |
| `c_sewer` Коллектор · 111/001/001 | Забрать письмо Бибигул над обратной дорогой и подняться в Переулок | — | ↑ c_alley (свободно) • → c_depot (свободно) |
| `c_lantern_stair` Лестница фонарщиков · 1 | Проверить запертый люк, идти в обход по бельевым мосткам | — | ↑ c_metro (boss:serpent) • ↓ c_lamplighters_yard (свободно) |
| `c_laundry_walkways` Бельевые мостки · 1/1 | Отмерить рывок по миганию вывески и выйти к фонарщикам | — | ← c_lamplighters_yard (свободно) • → c_night_yard (свободно) |
| `c_lamplighters_yard` Двор фонарщиков · 1/1 | Спуститься к складу, запомнить рисунок местных ворот | — | ↑ c_lantern_stair (свободно) • → c_laundry_walkways (свободно) • ↓ c_address_storehouse (свободно) • ← k_exit (boss:dark + k_hatch + c_rating_wheel) |
| `c_address_storehouse` Склад табличек · 1/1 | Найти гранат и синюю эмаль среди трёх табличек | — | → c_rating_scan (c_rating_wheel + c_service_bridge_hatch) • ↑ c_lamplighters_yard (свободно) |
| `c_night_yard` Ночной двор · 1/1 | Связаться с Рафиком по переговорнику | Связаться с Рафиком по переговорнику → q:rafik_rating (ab:dash) | ← c_laundry_walkways (свободно) • → c_service_bridge (свободно) • ↓ c_rating_scan (q:rafik_rating) |
| `c_service_bridge` Служебный мост · 111/100 | Откинуть люк на лестницу | Откинуть люк на лестницу → c_service_bridge_hatch (свободно) | ← c_night_yard (свободно) • ↓ c_rating_ramp (c_rating_wheel) • ↑ c_boss (c_service_bridge_hatch + boss:serpent + c_dispatch_done + c_caller_met) |
| `c_rating_scan` Старый турникет · 11 | Сверить отметку турникета | Сверить отметку турникета → c_rating_report (q:rafik_rating) | ← c_address_storehouse (c_rating_wheel + c_service_bridge_hatch) • ↑ c_night_yard (q:rafik_rating) • ↓ c_rating_ramp (c_rating_report) |
| `c_rating_ramp` Нижний пандус · 010/111 | Найти рычаг выше пандуса · Вернуть колесо на место | Найти рычаг выше пандуса → c_rating_gate (c_rating_report) • Вернуть колесо на место → c_rating_wheel (c_rating_gate) | ↑ c_rating_scan (c_rating_report) • ↑ c_service_bridge (c_rating_wheel) |
| `c_dispatch_room` Дежурная курьеров · 11 | Принять вызов Седы, проверить звук ответа, найти тренировочную рамку | — | ← c_teahouse (свободно) • → c_dispatch_practice (свободно) |
| `c_dispatch_practice` Заслонка курьерской · 1 | Пройти через рамку рывком, тормозить за синей полосой | Пройти через рамку рывком, тормозить за синей полосой → c_dispatch_dash (ab:dash) | ← c_dispatch_room (свободно) • → c_dispatch_yard (c_dispatch_dash) |
| `c_dispatch_yard` Двор сигнального реле · 11 | Пройти контрольную полосу до отключения реле | Пройти контрольную полосу до отключения реле → c_dispatch_signal (c_dispatch_dash) | ← c_dispatch_practice (c_dispatch_dash) • ↑ c_dispatch_shaft (c_dispatch_signal) |
| `c_dispatch_shaft` Шахта депеш · 11 | Развернуться в тесной шахте и выйти сверху к коммутатору | — | ↓ c_dispatch_yard (c_dispatch_signal) • ↑ c_dispatch_switch (свободно) |
| `c_dispatch_switch` Коммутатор · 11/01 | Ответить на коммутаторе | Ответить на коммутаторе → c_dispatch_called (c_dispatch_signal) | ↓ c_dispatch_shaft (свободно) • → c_dispatch_window (c_dispatch_called) • → c_last_call (c_dispatch_done) • ↓ t_reeds (boss:boar + t_survey_route + c_dispatch_done) |
| `c_dispatch_window` Окно диспетчерской · 11 | Зафиксировать ответ в окне | Зафиксировать ответ в окне → c_dispatch_done (c_dispatch_called) | ← c_dispatch_switch (c_dispatch_called) • ↑ c_last_call (c_dispatch_done) |
| `c_last_call` Будка вывесок · 11/11 | Развернуться над балкой, дотянуться до тяги · Выслушать человека за ставней | Развернуться над балкой, дотянуться до тяги → c_caller_shutter (c_dispatch_done) • Выслушать человека за ставней → c_caller_met (c_caller_shutter) | → rim_neon_road (ab:double + c_dispatch_done) • ↓ c_dispatch_window (c_dispatch_done) • ← c_dispatch_switch (c_dispatch_done) |
| `rim_neon_road` Мост полотняных теней · 10/11/01 | Тканевые полотна показывают направление ветра, но не держат вес. После короткого рывка между опорами второй прыжок выводит на сухой карниз. Нижний жёлоб ведёт обратно к началу. | Пройти испытание: Тканевые полотна показывают направление ветра, но не держат вес. После короткого рывка между опорами второй прыжок выводит на сухой карниз. Нижний жёлоб ведёт обратно к началу. → design:rim_neon_approach (ab:double + c_dispatch_done) | ← c_last_call (свободно) • → rim_neon_end (design:rim_neon_approach) • → rim_neon_cache (ab:double + c_dispatch_done) · скрыто |
| `rim_neon_end` Чайхана над проводами · 01/01/01/11 | Из тёплого окна видна вывеска Курьерской. Последний подъём идёт вдоль глухой стены, а за порогом открывается вид на весь пройденный городской круг. | Отдохнуть и открыть точку пути: Самовар с восстановлением и новой точкой быстрого пути после отдыха. Из чайханы видно свет в окне на стартовых Крышах. → design:rim_neon_payoff (design:rim_neon_approach) | ← rim_neon_road (свободно) |
| `rim_neon_cache` Чердак стекольщика · 11/10 | На широкой опоре повернуть к отражению и вторым прыжком подняться за обрешётку. | Открыть тайник: 40 монет и сменная пластина для вывески. Не нужна для входа в чайхану. → design:rim_neon_cache (ab:double + c_dispatch_done) | ← rim_neon_road (свободно) · скрыто |

## Ущелье Варзоб

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `v_foot` Подножие · 110/111 | Спросить Насибу о дневном рейсе · Показать Насибе, что обратный путь виден | Спросить Насибу о дневном рейсе → v_road_brief (boss:serpent) • Показать Насибе, что обратный путь виден → v_road_done (v_road_signal) | ← v_road_canopies (v_road_brief) • ↑ v_river (v_road_done) • ↓ c_antenna (ab:dash) • → v_gorge (v_road_done) |
| `v_road_canopies` Навесы старой дороги · 11/01 | Сравнить знак остановки с навесом. По пути назад виден дневной флажок | — | ← v_road_transfer (свободно) • → v_foot (v_road_brief) |
| `v_road_transfer` Канатная площадка · 11/10 | Пересесть на обратный ход каретки · Поднять дневной флажок | Пересесть на обратный ход каретки → v_road_crossed (v_road_brief) • Поднять дневной флажок → v_road_signal (v_road_crossed) | → v_road_canopies (свободно) |
| `v_camp` Стоянка у реки · 1/1 | Присесть у реки перед скобой и узнать про потерянный поплавок | — | ← v_gorge (свободно) • ↑ v_cliff (свободно) • → p_kishlak (v_river_crossing) |
| `v_gorge` Камнепад · 1/1/1 | Разбудить Звонкий клинок · Осадить заслонку ударом сверху | Разбудить Звонкий клинок → ab:pogo (v_road_done) • Осадить заслонку ударом сверху → v_river_sluice (ab:pogo) | ← v_foot (v_road_done) • → v_camp (свободно) • ← v_river (ab:pogo) • → v_cliff (ab:pogo + v_river_crossing) |
| `v_river` Река · 111/001/011 | Проверить направление потока у старой кладки, вернуться через водовод | — | ↓ v_foot (v_road_done) • → v_falls (свободно) • ← l_aqueduct (sim:river) · скрыто • → v_gorge (ab:pogo) |
| `v_falls` Водопад · 11/01/11/01 | Подняться вдоль брызг к мерке. Сверить воду после сброса | — | ← v_river (свободно) • → v_cliff (свободно) • ← v_spray (boss:dev + ab:wall) · скрыто |
| `v_cliff` Обрыв · 0011/0010/0110/0100/1110 | Ударить по левому устою, за 162 тика поймать правую скобу · Закрепить настил. Мерка лишь сообщает состояние | Ударить по левому устою, за 162 тика поймать правую скобу → v_cliff_braced (v_river_sluice + ab:pogo) • Закрепить настил. Мерка лишь сообщает состояние → v_river_crossing (v_cliff_braced) | ← v_falls (свободно) • ↑ v_ledge (v_river_crossing) • ↓ v_camp (свободно) • ← v_gorge (ab:pogo + v_river_crossing) |
| `v_ledge` Карниз · 001/111/101 | С карниза посмотреть на скобу и разбег Дева. Позднее сюда ведёт выход Лагеря | — | ← v_bridge (v_river_crossing) • ↑ v_eagle (ab:wall) • ↓ v_cliff (v_river_crossing) • → p_camp (sim:ledge) · скрыто • → p_glacier (boss:leopard + ab:hook) |
| `v_bridge` Мост Дева · 11111/00001 | Победить Дева на мосту | Победить Дева на мосту → boss:dev (v_river_crossing) | ← v_wall (boss:dev) • → v_ledge (v_river_crossing) • ↓ v_spray (design:discover_v_spray) · скрыто |
| `v_wall` Расщелина · 10/10/10/11 | Коснуться знака в расщелине | Коснуться знака в расщелине → ab:wall (boss:dev) | → v_bridge (boss:dev) • ↑ v_pass (ab:wall) |
| `v_pass` Перевал · 111/001 | Запомнить погасший фонарь на западе и поднять письмо. Сначала идти к источнику | — | ← l_shore (v_upper_lantern) • → v_spring (свободно) • ↑ v_mill_store (свободно) • ↓ v_wall (ab:wall) |
| `v_mill_store` Мельничный склад · 1/1 | Забрать заказ Халима. Позднее вернуть муку через мешочный люк | — | ↑ v_mill_sluice (ab:double) • ↓ v_pass (свободно) • ← v_flume (ab:swim) |
| `v_mill_sluice` Зубчатый лоток · 11/11/11 | Согласовать отскок и хватку между зубьями. Низ возвращает к складу | — | → v_mill_bag_chute (mill_return) • ↑ v_mill_counterweight (свободно) • ↓ v_mill_store (ab:double) • ← v_flume (mill_return + ab:double) • → v_upper_channel (mill_return + ab:double) |
| `v_mill_counterweight` Шахта противовеса · 01/01/11/01 | Включить муфту верхним рычагом | Включить муфту верхним рычагом → mill_clutch (ab:pogo) | → v_mill_drive (свободно) • ↓ v_mill_sluice (свободно) |
| `v_mill_drive` Привод колеса · 1111/0010 | Снять стопор ударом вниз · Открыть мешочный спуск | Снять стопор ударом вниз → mill_brake (mill_clutch) • Открыть мешочный спуск → mill_return (свободно) | ← v_mill_counterweight (свободно) • → v_mill_drying (mill_clutch + mill_brake) • ↓ v_mill_bag_chute (свободно) |
| `v_mill_drying` Сушильная галерея · 001/111/100 | Снять готовый мешок за остановленным приводом | — | ← v_mill_drive (mill_clutch + mill_brake) • → v_brake (mill_brake + mill_clutch + ab:double) • ↑ v_linen (mill_clutch + mill_brake + ab:double) · скрыто |
| `v_mill_bag_chute` Мешочный спуск · 11/10/10 | Ускорить обратный путь к складу после снятия засова | — | ← v_mill_sluice (mill_return) • ↑ v_mill_drive (свободно) |
| `v_spring` Горячий ключ · 011/111 | Сделать паузу у Чашмы. Канал ведёт к огню, скалы дают обратный путь | — | ← v_pass (свободно) • → v_top (свободно) • ↑ v_upper_channel (свободно) |
| `v_top` Орлиные скалы · 11/10/11/01 | Спуститься мимо уже горящего фонаря и увидеть Перевал с другой стороны | — | ← v_spring (свободно) • → v_eagle (свободно) • ↑ v_upper_beacon (v_upper_lantern) |
| `v_eagle` Гнездо · 111/100/100 | Поставить флажок у гнезда и испытать верхний обход скал | — | ← v_top (свободно) • ↓ v_ledge (ab:wall) • ↑ v_low (v_upper_lantern + ab:swim) |
| `v_upper_channel` Канал верхнего стока · 111/001 | Отработать отталкивание на двух стенах, выйти к линзе над ущельем | — | → v_upper_beacon (свободно) • ↓ v_spring (свободно) • ← v_mill_sluice (mill_return + ab:double) |
| `v_upper_beacon` Фонарь над ущельем · 010/011/110/010 | Зажечь верхний фонарь у края канала | Зажечь верхний фонарь у края канала → v_upper_lantern (ab:wall) | ← v_upper_channel (свободно) • ↓ v_top (v_upper_lantern) |
| `v_flume` Холостой лоток · 1000/1000/1000/1110/0010/0010/0111 | Снять стопор сухого желоба, спуститься до вилки, с края видна мельница | Освободить лоток над складом → design:mill (ab:swim) | ↑ l_wheel (design:mill) • → v_mill_store (ab:swim) • → v_mill_sluice (mill_return + ab:double) • ↓ l_shore (ab:swim + v_upper_lantern) |
| `v_roof` Над жерновами · 11111/10001 | Перепрыгнуть через ремни на тихую шестерню и затормозить на ткани | — | ← l_wheel (ab:wall + ab:swim) • → v_ribs (ab:wall + ab:swim) • ↓ v_linen (design:discover_v_linen) · скрыто |
| `v_ribs` Рёбра лавины · 00111/11100/00100 | Поймать тень гребня, распорядиться двумя прыжками над зубьями. Внизу натянут полог | — | ← v_roof (ab:wall + ab:swim) • ↓ v_brake (v_upper_lantern + ab:swim) • ↓ v_vane (ab:swim + v_upper_lantern) • → p_shelter (ab:swim) • ↑ rim_ridge_road (ab:wall + boss:dev) |
| `v_brake` Тяга сушильни · 11/01/01/11 | Выбрать вращение по развевающемуся ворсу и заблокировать шестерню снизу | — | ↑ v_ribs (v_upper_lantern + ab:swim) • ↓ v_low (v_upper_lantern + ab:swim) • ← v_mill_drying (mill_brake + mill_clutch + ab:double) |
| `v_vane` Флюгер пастуха · 10/11/01/01/11/10 | Перевесить груз на дальнюю полку до прихода боковой волны | — | ↑ v_ribs (ab:swim + v_upper_lantern) • ↓ v_low (ab:swim + v_upper_lantern) |
| `v_low` Уступ над гнездом · 11/01/01/11/01/01/11/10 | Погасить падение у стены и оглянуться на красный фонарь. Канат висит сверху | — | ↑ v_brake (v_upper_lantern + ab:swim) • ↓ v_eagle (v_upper_lantern + ab:swim) • ↑ v_vane (ab:swim + v_upper_lantern) |
| `v_spray` Луковица водопада · 01/11 | Оттолкнуться от мокрой стены за второй струёй и ударить по медному сливу. | Оттолкнуться от мокрой стены за второй струёй и ударить по медному сливу. → design:discover_v_spray (boss:dev + ab:wall) | → v_falls (boss:dev + ab:wall) · скрыто • ↑ v_bridge (design:discover_v_spray) · скрыто |
| `v_linen` Крыша на прищепках · 10/11 | Сложить груз на ближней ткани, переждать хлопок и прыгнуть с изнанки дальней. | Сложить груз на ближней ткани, переждать хлопок и прыгнуть с изнанки дальней. → design:discover_v_linen (mill_clutch + mill_brake + ab:double) | ↓ v_mill_drying (mill_clutch + mill_brake + ab:double) · скрыто • ↑ v_roof (design:discover_v_linen) · скрыто |
| `rim_ridge_road` Жёлоб пастушьих крюков · 011/110 | В ущелье слышен удар камня. Видны две прочные полосы породы, а посередине стены крошатся. Держись полос, затем перескочи жёлоб. | Пройти испытание: В ущелье слышен удар камня. Видны две прочные полосы породы, а посередине стены крошатся. Держись полос, затем перескочи жёлоб. → design:rim_ridge_approach (ab:wall + boss:dev) | ↓ v_ribs (свободно) • ↑ rim_ridge_end (design:rim_ridge_approach) • ← rim_ridge_cache (ab:wall + boss:dev) · скрыто |
| `rim_ridge_end` Круг под карнизом · 111/101 | Козерог осыпи. Перед броском он царапает опору. Вымани его на трещину и ударь вниз с боковой полки; сорвался — поднимайся с нижнего уступа. | Победить и забрать награду: Пояс чабана: экземпляр ремесленной находки и 80 монет за очищенную дорогу. → design:rim_ridge_payoff (design:rim_ridge_approach) | ↓ rim_ridge_road (свободно) |
| `rim_ridge_cache` Щель с овечьей меткой · 10/11 | На боковой полосе зацепиться за стену и оттолкнуться в шов за крюком. | Открыть тайник: 35 монет и пастуший жетон; жетон не нужен для боя. → design:rim_ridge_cache (ab:wall + boss:dev) | → rim_ridge_road (свободно) · скрыто |

## Озеро Искандеркуль

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `l_shore` Берег · 110/011/001 | Согреться у воды. Сравнить отражение окон с верхней кромкой при втором визите | — | ← l_cliffs (свободно) • → v_pass (v_upper_lantern) • ↓ l_shallows (ab:swim) • ↑ v_flume (ab:swim + v_upper_lantern) |
| `l_cliffs` Скалистый берег · 100/111/111/001 | Запомнить белые окна и уступ для страховки. До деревни идти по сухому карнизу | — | ← l_village (свободно) • → l_shore (свободно) • ↑ l_beach (design:cliff) |
| `l_village` Деревня · 111/100 | Найти дом Бибигул, поговорить с Зухрой до её отъезда | — | ← l_pier (свободно) • → l_cliffs (свободно) |
| `l_pier` Пирс · 0111/1110 | Выслушать Ситору, спуститься под настил в грот и найти затопленный косяк. | — | → l_village (свободно) • ↓ l_ruinsub (свободно) • ← a_trail (свободно) · скрыто • ↑ l_ladder (design:net) • ↓ l_reflect (ab:swim) · скрыто |
| `l_ruinsub` Грот · 110/111/010 | Забрать письмо и искать сухую кромку Пещеры пловца | — | ← l_cave (свободно) • → l_reeds (ab:swim) • ↑ l_pier (свободно) |
| `l_cave` Пещера пловца · 111/101 | Набрать дыхание на сухой площадке | Набрать дыхание на сухой площадке → ab:swim (v_upper_lantern) | ← l_guide_inlet (ab:swim) • → l_ruinsub (свободно) • ↓ l_tunnel (ab:swim) |
| `l_tunnel` Подводный ход · 101/111/100 | Услышать отголосок дома. Верхняя струя уносит к Ступеням после боя | — | ← r_stair (boss:nahang) • → l_wreck (свободно) • ↑ l_cave (ab:swim) |
| `l_wreck` Затонувший катер · 100/111/011 | Обследовать вход в кессоны и сверить белый флаг перед глубоким погружением | — | ← l_tunnel (свободно) • → l_deep (l_guide_done) • ↓ l_pier_caissons (свободно) |
| `l_pier_caissons` Кессоны пристани · 111/101/100 | Зафиксировать кессон | Зафиксировать кессон → lake_caisson_latch (ab:swim) | ← l_pier_spillway (свободно) • ↑ l_wreck (свободно) |
| `l_pier_spillway` Галерея водосброса · 111/001 | Ослабить напор у водосброса | Ослабить напор у водосброса → lake_spillway_latch (ab:swim) | → l_pier_caissons (свободно) • ↓ l_pier_settling_basin (свободно) |
| `l_pier_settling_basin` Затопленный отстойник · 11/01/01/01 | Сверить обе защёлки, найти строку журнала за решёткой | — | ↑ l_pier_spillway (свободно) • ↓ h_tower (boss:serpent + boss:dev + boss:nahang + boss:bronze + boss:dark + boss:leopard + lake_caisson_latch + lake_spillway_latch) |
| `l_reeds` Камыши · 00011/01111/11100 | Проверить дыхание на мелководье и забрать поплавок | — | ← l_ruinsub (ab:swim) • → l_shallows (свободно) • ↑ l_reflect (design:discover_l_reflect) · скрыто |
| `l_shallows` Отмели · 11111/10100/00111 | Отметить закрытый нижний спуск. После сигнала это второй вход к Наҳангу | — | ← l_reeds (свободно) • ↓ l_deep (l_guide_done) • ↑ l_shore (ab:swim) • ↓ l_aqueduct (ab:swim) · скрыто |
| `l_aqueduct` Старый водовод · 110/010/010/011 | Печать на стороне Реки разбивается с запада | Печать на стороне Реки разбивается с запада → sim:river (ab:swim) | → v_river (sim:river) · скрыто • ↑ l_shallows (ab:swim) · скрыто |
| `l_deep` Глубина · 001111/111100 | Держаться у пузырей, пережить выпад Наҳанга | Держаться у пузырей, пережить выпад Наҳанга → boss:nahang (l_guide_done) | ← l_wreck (l_guide_done) • ↑ l_shallows (l_guide_done) |
| `l_guide_inlet` Бухта ныряльщиков · 10/11 | Взять проводник Зебо · Вернуть Зебо проводник, увидеть белый флажок | Взять проводник Зебо → l_guide_line (ab:swim) • Вернуть Зебо проводник, увидеть белый флажок → l_guide_done (l_guide_bell) | ← l_guide_current (свободно) • → l_cave (ab:swim) |
| `l_guide_current` Раздвоенный поток · 111/100/110 | На запад идти по верхней нитке через воздух, назад плыть с нижней струёй | — | ← l_guide_bell (свободно) • → l_guide_inlet (свободно) • ↓ r_watch (boss:nahang) |
| `l_guide_bell` Звонок над водой · 11/10/10/10/10 | На сухой опоре дать два удара и услышать один ответ · Спросить Гулчехру об отметках | На сухой опоре дать два удара и услышать один ответ → l_guide_bell (l_guide_line) • Спросить Гулчехру об отметках → q:flooded_home (ab:swim) | ← l_home_kitchen (q:flooded_home) • → l_guide_current (свободно) • ↓ r_threshold_yard (r_threshold_witnessed) |
| `l_home_kitchen` Кухня под водой · 111/101 | Сравнить кухню с воспоминанием | Сравнить кухню с воспоминанием → l_home_kitchen_seen (q:flooded_home) | ← l_home_stairs (l_home_kitchen_seen) • → l_guide_bell (q:flooded_home) |
| `l_home_stairs` Лестница с отметками · 11/01/01 | Отпустить скобу под лестницей и снять оттиск с поднявшегося настила | Снять крючок спальни изнутри → design:room (q:flooded_home) | → l_home_kitchen (l_home_kitchen_seen) • ← l_door (design:room + design:west) • ↑ a_closet (l_home_kitchen_seen + ab:light) · скрыто • ↓ r_line (boss:bronze + l_home_kitchen_seen) |
| `l_weight` Окна водомера · 011/110/100/110 | Подняться между двумя струями по светлым меткам. За каждой есть карман воздуха | Поднять скобу сухой верёвкой → design:west (design:lift) | ↓ k_scale (design:lift) • ↑ l_rock (design:west) • ← r_kiln (ab:light) |
| `l_rock` Камень с ватерлинией · 0001/1111/0001/0001/0001 | Приложить дощечку Ситоры к тёмной полосе, отыскать прежний уровень воды | — | ↓ l_weight (design:west) • ↑ l_spur (design:west) • ↓ l_door (design:room + design:west) • ↑ a_step (ab:wall + design:west) • → a_wool (design:west) |
| `l_spur` Сломанный гребень · 00111/00100/11100/11000 | Развернуться от стены под скальным носом и дождаться затишья, за срывом сухой ковш | — | ↓ l_rock (design:west) • → l_threads (design:west) • ↑ a_wheel (design:west) • ← a_step (design:west) |
| `l_threads` Расстеленные сети · 111100/000111 | Пройти по поплавкам только по провисшей стороне, верхний ряд выдаёт ложный ритм | — | ← l_spur (design:west) • → l_crown (design:west) • ↑ a_horn (design:west) |
| `l_crown` Верхняя пристань · 11100000/11111110/10010011/10000010 | Выбрать плечо крана по стуку у нижней кромки. В правом пролёте опустить лестницу | Спустить с верхней пристани лестницу и трос → design:net (design:west) | ← l_threads (design:west) • ↓ l_rigger (свободно) • ↓ l_ladder (design:net) • → l_beach (design:net) • ↑ l_bird (design:net) • ↓ l_ladder (design:net) · в одну сторону • ← a_orchard (design:net + a_water_flowing) |
| `l_rigger` Будка вязальщицы · 1/1 | Примерить узел к сломанной рукояти в вырезе между стойками | — | ↑ l_crown (свободно) |
| `l_ladder` Обычная лестница · 10/10/11 | С верхней скобы сбить чеку. За коротким спуском видна палуба, рядом доступна лестница назад | — | ↑ l_crown (design:net) • ↓ l_pier (design:net) |
| `l_beach` Козырёк берега · 111000/001000/111110/000011/000001/000001 | Заглянуть через щель под настил, опознать три знакомых окна и оттолкнуться у крайнего | Закрепить нижнюю страховку у знакомых окон → design:cliff (design:net) | ← l_crown (design:net) • ↑ l_horn (design:net) • ← l_spy (design:net) • ↓ l_cliffs (design:cliff) • → l_wheel (design:net) |
| `l_spy` Глазок Ситоры · 11 | Совместить царапину на линзе и белую лодку на озере | — | → l_beach (design:net) |
| `l_wheel` Колесо облаков · 11111/10001/10001/10011/11100/10000/10000/10000 | Пока лопатки движутся, держаться за шероховатые вставки. Кисть показывает обратный ход | — | ← l_beach (design:net) • ← l_horn (design:net) • ↓ v_flume (design:mill) • → v_roof (ab:wall + ab:swim) |
| `l_bird` Гнездо над лодками · 111/010/011/010 | Подняться за отставшей птицей по выступам в тени, не сломать ветку | — | ↓ l_crown (design:net) • ↑ l_chime (design:net) • → l_horn (design:net) |
| `l_horn` Рупор смотрительницы · 001111/111000/100000 | Поймать отражённый сигнал от Пирса в паузе колеса | — | ↑ l_chime (design:net) • ↓ l_beach (design:net) • ← l_bird (design:net) • → l_wheel (design:net) |
| `l_door` Дверь со следом воды · 10/11 | Отличить ручку от её отражения, дёрнуть за сухой шнур | — | ↑ l_rock (design:room + design:west) • → l_home_stairs (design:room + design:west) |
| `l_chime` Отзыв с воды · 111100/000100/000111 | Настроить две трубки так, чтобы слышать один звук и его отражение | — | ↓ l_bird (design:net) • ↓ l_horn (design:net) • ↑ rim_mirror_road (ab:swim + ab:double + boss:nahang) |
| `l_reflect` Вторая луна · 100/111 | Нырнуть под диск света. Подышать в перевёрнутой лодке, дёрнуть оба шнура. | Нырнуть под диск света. Подышать в перевёрнутой лодке, дёрнуть оба шнура. → design:discover_l_reflect (ab:swim) | ↑ l_pier (ab:swim) · скрыто • ↓ l_reeds (design:discover_l_reflect) · скрыто |
| `a_closet` Антресоль над водой · 10/11 | Подсветить петли на сухой половине двери, проплыть к пузырю под сундуком. | Подсветить петли на сухой половине двери, проплыть к пузырю под сундуком. → design:discover_a_closet (l_home_kitchen_seen + ab:light) | ↓ l_home_stairs (l_home_kitchen_seen + ab:light) · скрыто • ↑ a_salt (design:discover_a_closet) · скрыто |
| `rim_mirror_road` Излом холодной струи · 11/11 | Блики на потолке ведут к воздушному карману, а не к выходу. Из кармана дождись обратной струи и выпрыгни на сухой уступ. | Пройти испытание: Блики на потолке ведут к воздушному карману, а не к выходу. Из кармана дождись обратной струи и выпрыгни на сухой уступ. → design:rim_mirror_approach (ab:swim + ab:double + boss:nahang) | ↓ l_chime (свободно) • ↑ rim_mirror_end (design:rim_mirror_approach) • ← rim_mirror_cache (ab:swim + ab:double + boss:nahang) · скрыто |
| `rim_mirror_end` Линза над Искандеркулем · 1111/0001 | Сухой верхний колодец. Второй прыжок нужен после разворота под низким сводом. С кромки видно, как верхняя струя возвращается в озеро. | Забрать амулет: Амулет «Тихая вода»: при экипировке даёт больше времени под водой. Основные маршруты рассчитаны без него. → design:rim_mirror_payoff (design:rim_mirror_approach) | ↓ rim_mirror_road (свободно) |
| `rim_mirror_cache` Кармашек под красным поплавком · 10/11 | Нырнуть вслед за поплавком против слабой боковой струи; внутри сразу есть воздух. | Открыть тайник: 40 монет и дощечка с именем мастерицы пристани. → design:rim_mirror_cache (ab:swim + ab:double + boss:nahang) | → rim_mirror_road (свободно) · скрыто |

## Руины Панджакента

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `r_stair` Ступени · 10/11/01/01 | Оценить тяжесть двери, уйти вдоль башни к смотрителю | — | ← r_watch (свободно) • → l_tunnel (boss:nahang) • ↓ r_hall1 (r_threshold_witnessed) |
| `r_watch` Дозорная башня · 11/10/10/10 | Прочитать фреску и осмотреть обе стороны порога с высоты | — | ← r_threshold_yard (свободно) • → r_stair (свободно) • ↑ l_guide_current (boss:nahang) • ↓ r_hall1 (r_threshold_witnessed) |
| `r_hall1` Колонный зал · 111111/100011/110010 | Опознать восточную шахту со знаком света и запомнить обратный поворот к храму | — | ← r_court (свободно) • ↓ r_frescoes (свободно) • ↑ r_stair (r_threshold_witnessed) • ↓ r_shrine (свободно) • ↑ r_threshold_yard (r_threshold_witnessed) • ↑ r_watch (r_threshold_witnessed) |
| `r_shrine` Святилище огня · 11/01 | Зажечь чароғ у чаши | Зажечь чароғ у чаши → ab:light (r_threshold_witnessed) | ↑ r_hall1 (свободно) • ↓ r_well (свободно) • ← r_palm (ab:light) · скрыто |
| `r_well` Колодец · 11/10/11 | Зажечь нижнюю чашу у колодца | Зажечь нижнюю чашу у колодца → well:open (ab:light) | ← r_boss (well:open + r_sogd_shutters) • ↑ r_shrine (свободно) • → h_tower (sim:well + boss:serpent + boss:dev + boss:nahang + boss:bronze + boss:dark + boss:leopard) · скрыто • ↓ h_open_ledger (boss:shadow + h_ledger_witnessed + ab:light) |
| `r_court` Двор · 110/011/010/011 | Забрать письмо Зухры. Различить два этажа по рисунку колонн | — | ← r_temple (свободно) • → r_hall1 (свободно) • ↓ r_market (свободно) • ↑ r_threshold_yard (r_threshold_witnessed) |
| `r_temple` Храм огня · 11/11 | Зажечь храмовую лампу | Зажечь храмовую лампу → temple:open (ab:light) | ← r_sogd_rail (temple:open) • → r_court (свободно) |
| `r_sogd_rail` Галерея медной жилки · 11/10/11 | Провести луч от правой чаши по медной жилке | Провести луч от правой чаши по медной жилке → r_sogd_rail (temple:open) | → r_temple (temple:open) • ↓ r_sogd_daylight (r_sogd_rail) • ↑ r_line (r_sogd_shutters) |
| `r_sogd_daylight` Шахта дневного окна · 11/01/01/11 | Спустить противовес и открыть дневные ставни | Спустить противовес и открыть дневные ставни → r_sogd_shutters (r_sogd_rail) | ← r_measure_workshop (q:market_measure) • → r_market (r_sogd_shutters) • ↑ r_sogd_rail (r_sogd_rail) |
| `r_market` Согдийский рынок · 01000/11111/10111 | Взять эталон Заррины | Взять эталон Заррины → q:market_measure (ab:light) | ← r_sogd_daylight (r_sogd_shutters) • ↓ r_crypt (свободно) • → r_frescoes (свободно) • ↑ r_court (свободно) |
| `r_measure_workshop` Мастерская мер · 11/10 | Взвесить на левой чаше · Повторить на правой чаше | Взвесить на левой чаше → r_measure_left (q:market_measure) • Повторить на правой чаше → r_measure_right (q:market_measure) | ← r_measure_pivot (r_measure_left + r_measure_right) • → r_sogd_daylight (q:market_measure) |
| `r_measure_pivot` Колодец противовеса · 10/11/10 | Выбить клин под балкой ударом вниз и повторить взвешивание | — | → r_measure_workshop (r_measure_left + r_measure_right) • ← r_coin (sogd_public:open + design:lift + r_measure_left + r_measure_right) · скрыто |
| `r_frescoes` Зал фресок · 111/100 | Сравнить две росписи в свете чароға | — | ← r_market (свободно) • ↑ r_hall1 (свободно) • ↑ r_palm (design:discover_r_palm) · скрыто |
| `r_crypt` Склеп · 11/01/01 | Зажечь две лампы склепа | Зажечь две лампы склепа → crypt:open (ab:light) | → r_boss (crypt:open + r_sogd_shutters) • ↑ r_market (свободно) |
| `r_boss` Зал стража · 11111111/00001000 | Открыть одну из двух сторон светом и победить Бронзового стража | Открыть одну из двух сторон светом и победить Бронзового стража → boss:bronze (r_sogd_shutters) | ← r_crypt (crypt:open + r_sogd_shutters) • → r_well (well:open + r_sogd_shutters) • ↓ r_deep (boss:bronze) |
| `r_deep` Провал · 111/001 | Обойти запечатанный нижний проём через две записи на западе | — | ← r_sogd_edict (свободно) • ↑ r_boss (boss:bronze) • ↓ k_entry (sogd_public:open) |
| `r_sogd_edict` Палата печатей · 11/10 | Прочитать официальный приказ | Прочитать официальный приказ → sogd_edict:open (ab:light + boss:bronze) | ← r_sogd_cloth (свободно) • → r_deep (свободно) |
| `r_sogd_cloth` Красильные своды · 111/100 | Просветить полотно изнутри | Просветить полотно изнутри → sogd_cloth:open (ab:light + boss:bronze) | ← r_sogd_gate_top (свободно) • → r_sogd_edict (свободно) • ↓ r_sogd_cistern (sogd_public:open) |
| `r_sogd_gate_top` Западные ворота · 110/111/100 | Сверить рассказ с наружной надписью. Вернуться к подписи после раскрытия имён | — | → r_sogd_cloth (свободно) • ↓ r_sogd_gate_inside (свободно) • ← r_clay (sogd_public:open) |
| `r_sogd_gate_inside` Под западными воротами · 111/001 | Увидеть окно со стороны запертых и вывести последнего за створку | — | → r_sogd_cistern (свободно) • ↑ r_sogd_gate_top (свободно) • ← r_dye (sogd_public:open) • ↓ k_trail_fault (sogd_public:open + k_trail_rope + ab:double) |
| `r_sogd_cistern` Двор водоносов · 111/001 | Отличить путь людей от пути изразцов и подойти к именам снизу | — | ← r_sogd_gate_inside (свободно) • → r_sogd_names (свободно) • ↑ r_sogd_cloth (sogd_public:open) |
| `r_sogd_names` Зал имён · 010/111/011 | Свести две записи у лампы и дать людям выйти | Свести две записи у лампы и дать людям выйти → sogd_public:open (sogd_edict:open + sogd_cloth:open) | ← r_sogd_cistern (свободно) • → k_entry (sogd_public:open) |
| `r_threshold_yard` Двор порога · 111/001/011 | Поднять груз у двери · Дождаться смотрителя у порога | Поднять груз у двери → r_threshold_lifted (boss:nahang) • Дождаться смотрителя у порога → r_threshold_witnessed (r_threshold_lifted) | → r_watch (свободно) • ↓ r_court (r_threshold_witnessed) • ↑ l_guide_bell (r_threshold_witnessed) • ← r_line (r_threshold_witnessed) • ↓ r_hall1 (r_threshold_witnessed) |
| `r_clay` Лоток гончаров · 111/001/011 | Повернуть оттиск по трещине, направить свет в глиняную матрицу | — | ↓ k_lift (sogd_public:open + boss:dark) • → r_sogd_gate_top (sogd_public:open) • ↑ r_ash (sogd_public:open) • ↓ r_dye (sogd_public:open) |
| `r_ash` Зольная · 11/10 | Отличить обгорелый груз от серой глины, поставить печать на нужный черепок | — | ↓ r_clay (sogd_public:open) |
| `r_dye` Стол красильщика · 11/10 | Смочить ткань, приложить тыльной стороной к точкам рамы | — | ↑ r_clay (sogd_public:open) • → r_sogd_gate_inside (sogd_public:open) |
| `r_vault` Свод мастерских · 1111/1101/0001 | Два касания стены под сводом, затем направить луч влево мимо ложной ниши | — | → r_line (r_threshold_witnessed) • ↓ r_rest (r_threshold_witnessed) |
| `r_line` Прямая угольщика · 111000/111110 | Взять поочерёдно две тени с одного места. Общий край указывает под башню | — | → r_threshold_yard (r_threshold_witnessed) • ← r_vault (r_threshold_witnessed) • ↓ r_sogd_rail (r_sogd_shutters) • ↑ l_home_stairs (boss:bronze + l_home_kitchen_seen) |
| `r_rest` Беседка гончара · 10/11 | Перевести дух перед взвешиванием, сопоставить оба оттиска | — | ↑ r_vault (r_threshold_witnessed) |
| `r_kiln` Круглая печь · 111/010 | Добровольный гонг. Волна в темноте и волна у ламп, рычаг отмены на старте | — | → l_weight (ab:light) • ↑ rim_kiln_road (ab:light + boss:bronze) |
| `r_palm` Ладонь под охрой · 11/01 | Уйти из луча. На тёмном фоне совместить тень ладони с краем чаши. | Уйти из луча. На тёмном фоне совместить тень ладони с краем чаши. → design:discover_r_palm (ab:light) | → r_shrine (ab:light) · скрыто • ↓ r_frescoes (design:discover_r_palm) · скрыто |
| `r_coin` Гирька без числа · 10/11 | Снять обе меры, положить гирьку на цепь. Прыгнуть к белой метке в миг совпадения. | Снять обе меры, положить гирьку на цепь. Прыгнуть к белой метке в миг совпадения. → design:discover_r_coin (sogd_public:open + design:lift + r_measure_left + r_measure_right) | → r_measure_pivot (sogd_public:open + design:lift + r_measure_left + r_measure_right) · скрыто • ← k_scale (design:discover_r_coin) · скрыто |
| `rim_kiln_road` Швы обожжённого свода · 11/11 | Освети вытяжные швы: два закопчённых отверстия дают тягу, гладкая полоса её не держит. Путь вверх считывается по наклону дыма. | Пройти испытание: Освети вытяжные швы: два закопчённых отверстия дают тягу, гладкая полоса её не держит. Путь вверх считывается по наклону дыма. → design:rim_kiln_approach (ab:light + boss:bronze) | ↓ r_kiln (свободно) • ↑ rim_kiln_end (design:rim_kiln_approach) • ← rim_kiln_cache (ab:light + boss:bronze) · скрыто |
| `rim_kiln_end` Последний обжиг · 1111/0010 | На стене сохранились следы рук. Встань так, чтобы чарог подсветил два противоположных отражателя, и открой нишу над печью. | Забрать амулет: Амулет «Тёплая глина»: чарог дольше сохраняет свет при экипировке, без изменения обязательных загадок. → design:rim_kiln_payoff (design:rim_kiln_approach) | ↓ rim_kiln_road (свободно) |
| `rim_kiln_cache` Кладка с росписью · 10/11 | Поднести чарог к завитку сбоку: в косом свете видны две съёмные плитки. | Открыть тайник: 45 монет и дополнительная запись гончара о ремонте печи. → design:rim_kiln_cache (ab:light + boss:bronze) | → rim_kiln_road (свободно) · скрыто |

## Фанские пещеры

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `k_entry` Устье пещер · 1111/0001 | Отметить выход из Зала имён у самовара. Выбрать Мышиный зал или путь к шахте | — | ← r_sogd_names (sogd_public:open) • → k_crystal (свободно) • ↑ r_deep (sogd_public:open) • ↓ k_bats (свободно) • ↑ k_paper (boss:leopard + hisor_watch_kept + h_ledger_witnessed) · скрыто |
| `k_crystal` Кристальный ход · 01110/11011/10001/00001 | Сверить отблеск на развилке с верхним выходом в Капель | — | ← k_entry (свободно) • ↓ k_maze (свободно) • → k_drip (свободно) • ↓ k_shrine (sogd_public:open) • ← k_bats (ab:double + fann_echo_addressed) • ↑ h_open_ledger (boss:shadow + h_hatch) |
| `k_drip` Капель · 1111/0001 | Выбить опору подпорки и проверить стабильный уступ по пути в шахту | — | ← k_crystal (свободно) • → k_pool (свободно) |
| `k_pool` Подземное озеро · 111111/100001 | Отметить расщелину под водой, выбрать люк Депо или спуск в грот | — | ← k_drip (свободно) • → k_exit (свободно) • ↓ k_chasm (свободно) • ↓ k_glass (ab:double + ab:swim) · скрыто |
| `k_exit` Старая шахта · 01/01/11/10/11 | Открыть люк изнутри шахты | Открыть люк изнутри шахты → k_hatch (ab:double) | ← k_pool (свободно) • ↑ c_depot (k_hatch) • → c_lamplighters_yard (boss:dark + k_hatch + c_rating_wheel) |
| `k_bats` Мышиный зал · 001111/111001 | Взять схему Вадима | Взять схему Вадима → q:fann_trail (ab:light) | ← k_trail_marks (q:fann_trail) • → k_maze (свободно) • ↑ k_entry (свободно) • → k_crystal (ab:double + fann_echo_addressed) |
| `k_trail_marks` Камни с мелом · 111/100 | Прочесть двойную насечку | Прочесть двойную насечку → k_trail_chalk (q:fann_trail) | ← k_trail_fault (k_trail_chalk) • → k_bats (q:fann_trail) • ↓ k_trail_rope (k_trail_rope) |
| `k_trail_fault` Обвал у штольни · 110/011/010 | Осмотреть край обвала | Осмотреть край обвала → k_trail_rim (k_trail_chalk) | → k_trail_marks (k_trail_chalk) • ↓ k_trail_mirror (k_trail_rim) • ↑ r_sogd_gate_inside (sogd_public:open + k_trail_rope + ab:double) |
| `k_trail_mirror` Камера отражений · 111/001 | Свести две метки отражённым светом | Свести две метки отражённым светом → k_trail_aligned (k_trail_rim) | ← k_resonance_01 (свободно) • → k_trail_rope (k_trail_aligned) • ↑ k_trail_fault (k_trail_rim) |
| `k_trail_rope` Шахта обратной верёвки · 10/11/10 | Закрепить обратную верёвку | Закрепить обратную верёвку → k_trail_rope (k_trail_aligned) | ← k_trail_mirror (k_trail_aligned) • ↑ k_trail_marks (k_trail_rope) |
| `k_maze` Развилка · 1111/0001/0011 | Выбрать восточный знак крыльев, затем испытать второй импульс на обратной полке | — | ← k_bats (свободно) • → k_shrine (свободно) • ↑ k_crystal (свободно) • ↓ k_root (свободно) |
| `k_shrine` Святилище крыльев · 111/001 | Пробудить Крылья симурга | Пробудить Крылья симурга → ab:double (sogd_public:open) | ← k_maze (свободно) • → k_glow (свободно) • ↑ k_crystal (sogd_public:open) |
| `k_glow` Светлячковый грот · 11111/10010/10010 | Найти след под фреской. Заглянуть к Сердцу через решётку после ответа | — | ← k_shrine (свободно) • ↑ k_chasm (свободно) • ↓ k_boss (fann_echo_addressed) • ↑ k_glass (design:discover_k_glass) · скрыто |
| `k_chasm` Расщелина · 1111/0001 | Пройти вертикальный обход между озером и светляками | — | ↓ k_glow (свободно) • ↑ k_pool (свободно) |
| `k_boss` Сердце тьмы · 1111111/0000001 | Вернуть луч адресату и одолеть Сердце тьмы | Вернуть луч адресату и одолеть Сердце тьмы → boss:dark (fann_echo_addressed) | ← k_root (fann_echo_addressed) • ↑ k_glow (fann_echo_addressed) |
| `k_root` Корни гор · 00011/11111/10001 | Осмотреть закрытую сторону арены, повернуть к галерее по направлению голоса | — | ← k_fann_ascent (свободно) • ↑ k_maze (свободно) • ↓ k_fann_bolt (k_fann_drain_latch) • → k_boss (fann_echo_addressed) • ↓ x_drop (свободно) · скрыто |
| `k_fann_ascent` Шахта сломанного трапа · 110/011/010 | Вторым прыжком преодолеть сломанный трап. Не тратить импульс под навесом | — | ← k_fann_gallery (свободно) • → k_root (свободно) • ↓ k_fann_return (fann_echo_addressed) |
| `k_fann_gallery` Галерея старых фонарей · 0110/0111/1100/0110 | Различить зовущего, сторожиху и путника по выдержанным паузам | — | → k_fann_ascent (свободно) • ↓ k_fann_echo (свободно) • ↓ k_sill_01 (ab:light + ab:double) |
| `k_fann_echo` Камера отзвука · 110/011 | Выбрать путника по песне галереи и удержать свет | Выбрать путника по песне галереи и удержать свет → fann_echo_addressed (ab:light + ab:double) | → k_fann_return (fann_echo_addressed) • ↑ k_fann_gallery (свободно) |
| `k_fann_return` Колодец ответа · 111/001/011 | Подняться вслед за ответом или уйти в нижний водослив к засову | — | ← k_fann_echo (fann_echo_addressed) • → k_fann_bolt (k_fann_drain_latch) • ↑ k_fann_ascent (fann_echo_addressed) • ↓ k_fann_drain (свободно) |
| `k_fann_drain` Отвод ручья · 11/01/11 | Нырнуть за струёй под закрытый засов. Позже открыть ход к водокачке | — | → k_fann_air (свободно) • ↑ k_fann_return (свободно) • ↓ k_siphon (boss:dark + ab:swim + ab:double) |
| `k_fann_air` Воздушный карман · 1111/0001 | Восполнить дыхание и выбрать шахту цепи по восходящим пузырям | — | ← k_fann_drain (свободно) • ↑ k_fann_bolt (свободно) • → x_negative (ab:double + k_fann_drain_latch) · скрыто |
| `k_fann_bolt` Шахта старого засова · 0111/1101/0001/0001 | Убрать засов из нижнего водяного обхода | Убрать засов из нижнего водяного обхода → k_fann_drain_latch (fann_echo_addressed) | ← k_fann_return (k_fann_drain_latch) • ↑ k_root (k_fann_drain_latch) • ↓ k_fann_air (свободно) |
| `k_resonance_01` Каблук проводника · 110/011/010/011 | Сравнить звук шагов на настиле и в кабине. Подъёмник возвращает вверх | — | → k_trail_mirror (свободно) • → k_sharif_arch (свободно) |
| `k_sharif_arch` Над сапожной · 11111/10001/10001 | Первый раз пройти над мастерской, после ремонта услышать новый шаг. Боковые двери ведут в разные края выреза | — | ← k_resonance_01 (свободно) • → k_sharif_shop (fj_sharif_open) • ← k_sharif_shop (ab:double) • → k_sill_01 (ab:double + ab:dash) |
| `k_sharif_shop` Сапожная Шарифа · 111/111 | Войти в мастерскую. Нижний срез открывается при загрузке комнаты | Войти в мастерскую. Нижний срез открывается при загрузке комнаты → fj_sharif_open (ab:double) | ← k_sharif_arch (fj_sharif_open) • → k_sharif_arch (ab:double) |
| `k_sill_01` Порог водомера · 1/1/1 | Сопоставить три отзвука, соединить второй прыжок с рывком над шипами. За решёткой монеты | — | ← k_sharif_arch (ab:double + ab:dash) • ↑ k_fann_gallery (ab:light + ab:double) |
| `k_siphon` Сифон с двумя горлами · 111111/100001/110000 | Нырнуть за пузырями, у развилки остановиться в сухом клюве и дождаться обратной струи | — | ↑ k_fann_drain (boss:dark + ab:swim + ab:double) • ← k_bellows (boss:dark + ab:swim + ab:double) • ↓ k_pipe (ab:swim) |
| `k_bellows` Меха водокачки · 11110000/00011111/00110001 | Ударить вниз по левой мембране, перебросить импульс на правую. Ловит сетка | — | → k_siphon (boss:dark + ab:swim + ab:double) • ← k_bucket (boss:dark + ab:swim + ab:double) • ↓ k_sump (ab:swim) |
| `k_bucket` Черпак машиниста · 110/010/010/010/011/001/001 | С борта по риске выставить уровень и зацепить пустую бадью. Ступени остаются снаружи | — | → k_bellows (boss:dark + ab:swim + ab:double) • ↑ k_lift (boss:dark + ab:swim + ab:double) • ← k_chain (свободно) |
| `k_lift` Шахта соляных вёдер · 000011/000010/111110/100100/100100/100100/100100/100100/100100/111100 | На движущейся клети перейти на вторую полку по звуку ведра, снизу страховочная клеть | Отпустить тормоз, открыть вызов на двух концах → design:lift (boss:dark) | ↓ k_bucket (boss:dark + ab:swim + ab:double) • ↓ k_oiler (свободно) • ↑ k_scale (design:lift) • ↑ r_clay (sogd_public:open + boss:dark) |
| `k_oiler` Маслёнка · 11/10 | В вырезе шахты снять с винта клочок полосатой ткани и определить направление намотки | — | ↑ k_lift (свободно) |
| `k_scale` Каменные весы · 011/001/011/010/110/100/100/100/100/110/010/010/010/011/001/001/011 | Перенести груз на дальнюю чашу с помощью двойного прыжка. Низ возвращает к рычагу | — | ↓ k_lift (design:lift) • ↑ l_weight (design:lift) • → r_coin (design:discover_r_coin) · скрыто |
| `k_sump` Затвор шахтёров · 1111/0001/0011 | Подплыть со стороны без пузырей за стопором, всплыть у запасной цепи | — | ↑ k_bellows (ab:swim) • → k_tools (ab:swim) • ← k_waves (свободно) |
| `k_tools` Стеллаж имён · 111/001 | По насечкам разнести два похожих инструмента на разные полки | — | ← k_sump (ab:swim) • → k_pipe (ab:swim) • ↓ rim_shift_road (ab:light + ab:double + fann_echo_addressed) |
| `k_pipe` Поющая труба · 11/01 | Сначала отбить удар о низкую грань, затем успеть на высокую скобу. Срыв в воду | — | ← k_tools (ab:swim) • ↑ k_siphon (ab:swim) |
| `k_chain` Цепь чужой смены · 11/10/10/11 | Отвести противовес к сухому краю и прочитать имя на звене | — | → k_bucket (свободно) • → k_waves (свободно) |
| `k_waves` Смена под камнем · 111/100 | Два захода с движущейся лампой и гаснущим полом. Отбой у цепи прекращает бой | — | ← k_chain (свободно) • → k_sump (свободно) |
| `k_glass` Потолок из воды · 01/11 | Вынырнуть из кармана под ним и задержать второй прыжок до просвета. | Вынырнуть из кармана под ним и задержать второй прыжок до просвета. → design:discover_k_glass (ab:double + ab:swim) | ↑ k_pool (ab:double + ab:swim) · скрыто • ↓ k_glow (design:discover_k_glass) · скрыто |
| `x_negative` Негатив смены · 11/10 | Погасить свет под квадратом, дождаться обратного звука капли. Шагнуть на проявившийся негатив. | Погасить свет под квадратом, дождаться обратного звука капли. Шагнуть на проявившийся негатив. → design:discover_x_negative (ab:double + k_fann_drain_latch) | ← k_fann_air (ab:double + k_fann_drain_latch) · скрыто • → x_frame (design:discover_x_negative) · скрыто |
| `k_paper` Шов переписчика · 11/10 | Направить огонь вдоль шва. Поднять лист за чистый край и отжать нижний засов. | Направить огонь вдоль шва. Поднять лист за чистый край и отжать нижний засов. → design:discover_k_paper (boss:leopard + hisor_watch_kept + h_ledger_witnessed) | ↓ k_entry (boss:leopard + hisor_watch_kept + h_ledger_witnessed) · скрыто • → h_open_ledger (design:discover_k_paper) · скрыто |
| `rim_shift_road` Мост пустых касок · 011/110 | Одна балка даёт два удара эха и держит вес, сгнившая отвечает один раз. Следующая балка видна до прыжка; снизу петля для повторной попытки. | Пройти испытание: Одна балка даёт два удара эха и держит вес, сгнившая отвечает один раз. Следующая балка видна до прыжка; снизу петля для повторной попытки. → design:rim_shift_approach (ab:light + ab:double + fann_echo_addressed) | ↑ k_tools (свободно) • ↓ rim_shift_end (design:rim_shift_approach) • ↓ rim_shift_cache (ab:light + ab:double + fann_echo_addressed) · скрыто |
| `rim_shift_end` Штольня немого забоя · 1100/0111 | Каменный гул. Звон перед ударом показывает, какой ярус дрогнет; меняй ярус и атакуй после осыпи. Стартовая сухая ниша показывает оба яруса. | Победить и забрать награду: 90 монет и фонарь смены для витрины находок; не новая песенная строка. → design:rim_shift_payoff (design:rim_shift_approach) | ↑ rim_shift_road (свободно) |
| `rim_shift_cache` Глухой карман маркшейдера · 11/01 | Зажечь чарог у тихой стены: метка высоты указывает вход за третьей балкой. | Открыть тайник: 50 монет и лист с прозвищами бригады: необязательный рассказ. → design:rim_shift_cache (ab:light + ab:double + fann_echo_addressed) | ↑ rim_shift_road (свободно) · скрыто |

## Памирский тракт

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `p_road` Памирский тракт · 01/11 | Отнести письмо, выбрать тёплую остановку или подъём на лёд | — | ← c_tower (ab:double) • ← p_kishlak (свободно + ab:double) • ↑ p_ice (свободно) |
| `p_kishlak` Кишлак Мургаб · 1/1 | Перевести дух у Давлата, встретить Рафика после пещер | — | → p_road (свободно + ab:double) • ← v_camp (v_river_crossing) |
| `p_ice` Ледяной склон · 01100/00111/11100/01100 | Освоить торможение до кромки льда. Справа начинается путь к стопору | — | ↓ p_road (свободно) • → p_wind (свободно) • ↑ p_glacier (свободно) |
| `p_wind` Ветреный уступ · 110/010/111/100 | Прочитать движение лент у закрытой шахты. Найти выступ Зухры | — | ← p_ice (свободно) • → p_watch_gully (свободно) • ↑ p_shrine (p_watch_route_ready + boss:dark) |
| `p_watch_gully` Ледяной желоб · 0111/0101/1100/1000 | Сбить замёрзшую чеку сверху | Сбить замёрзшую чеку сверху → p_watch_route_clear (ab:pogo) | ← p_wind (свободно) • → p_watch_board (p_watch_route_clear) • ↑ p_relief_ledge (ab:hook + pamir_rope_set) |
| `p_watch_board` Пост дежурных · 11/11/01/11/01 | Сопоставить журнал с ответом трубы · Отпереть заслонку рукоятью над постом | Сопоставить журнал с ответом трубы → p_watch_route_call (p_watch_route_clear) • Отпереть заслонку рукоятью над постом → p_watch_route_ready (p_watch_route_call) | ← p_watch_gully ((p_watch_route_clear либо design:rear)) • → p_turn (design:rear) • → p_mailbag (boss:leopard + ab:hook) · скрыто |
| `p_shrine` Святилище крюка · 111/100/100 | Пробудить Нить света | Пробудить Нить света → ab:hook (p_watch_route_ready + boss:dark) | ← p_glacier (p_watch_route_ready + boss:dark) • → p_relief_ledge (ab:hook) • ↓ p_wind (p_watch_route_ready + boss:dark) |
| `p_glacier` Ледник · 11/10/11/01/01/01 | Разведать обход к Лагерю. Шахту на западе святилища держит та же ручка | — | ↑ p_camp (свободно) • → p_shrine (p_watch_route_ready + boss:dark) • ↓ p_ice (свободно) • ← v_ledge (boss:leopard + ab:hook) |
| `p_camp` Лагерь · 10/11/10 | Разбить печать Карниза с востока | Разбить печать Карниза с востока → sim:ledge (ab:double) | → p_bridge (свободно) • ↑ p_peak (boss:leopard) • ↓ p_glacier (свободно) • ← v_ledge (sim:ledge) · скрыто |
| `p_bridge` Пропасть · 001/111 | Подтянуться по тройке колец в верхний разрыв. Спасение и доклад проверяются раздельно | — | ← p_camp (свободно) • → p_relief_shelter (свободно) • ↑ p_peak (pamir_relief_done + p_return_report_sent + ab:hook) |
| `p_peak` Пик · 1111111/0100010 | Подняться через разрыв и победить Духа барса | Подняться через разрыв и победить Духа барса → boss:leopard (p_return_report_sent + ab:hook) | ↓ p_camp (boss:leopard) • → p_star (boss:leopard) • ↓ p_bridge (pamir_relief_done + p_return_report_sent + ab:hook) |
| `p_star` Обсерватория · 0010/1111/0110/0110 | Выслушать Фархода | Выслушать Фархода → q:observatory (ab:hook + ab:light) • Отвести раму наружу, открыть выход на гребень → design:lens (boss:leopard) | ← p_peak (boss:leopard) • → p_star_eaves (свободно) • ↑ p_lens (design:lens) • ↓ p_relief_winch (boss:leopard + ab:hook + p_observatory_shutter) |
| `p_star_eaves` Карниз купола · 11/01/01 | Под куполом освоить два зацепа подряд с ловчим настилом | — | ← p_star (свободно) • → p_star_shutter (свободно) • ↓ p_return_vane (boss:leopard + ab:hook) |
| `p_star_shutter` Галерея ставни · 011/110/010 | Открыть ставню | Открыть ставню → p_observatory_shutter (q:observatory) | ← p_star_eaves (свободно) • → p_star_beacon (p_observatory_shutter) • ↓ p_copper (boss:leopard + p_observatory_shutter) · скрыто |
| `p_star_beacon` Фонарь над перевалом · 11/01/01 | Удержать луч в линзе, проверить видимость огня с тропы | — | ← p_star_shutter (p_observatory_shutter) • → p_back (boss:leopard + p_observatory_shutter) |
| `p_relief_ledge` Карниз страховки · 001/111/001 | Подцепить кольцо страховки | Подцепить кольцо страховки → pamir_rope_set (ab:hook) | ← p_shrine (ab:hook) • ↑ p_relief_winch (pamir_rope_set) • ↓ p_watch_gully (ab:hook + pamir_rope_set) |
| `p_relief_winch` Канатная станция · 11/11 | Поднять дозорного лебёдкой | Поднять дозорного лебёдкой → pamir_relief_done (pamir_rope_set) | ← p_relief_shelter (pamir_relief_done) • → p_return_vane (pamir_relief_done) • ↓ p_relief_ledge (pamir_rope_set) • ↑ p_star (boss:leopard + ab:hook + p_observatory_shutter) |
| `p_relief_shelter` Укрытие смены · 11/01/01 | Согреться, услышать голос дозорного. Записка Сафара добровольна | — | ← p_bridge (свободно) • → p_relief_winch (pamir_relief_done) |
| `p_return_vane` Сигнальный выступ · 1111/0001 | Поднять сигнальное полотно · Получить ответ из Хисора. Оставить время в журнале | Поднять сигнальное полотно → p_return_vane_raised (pamir_relief_done + ab:hook) • Получить ответ из Хисора. Оставить время в журнале → p_return_report_sent (p_return_vane_raised) | ← p_relief_winch (pamir_relief_done) • → p_watch_saddle (свободно) • ↑ p_star_eaves (boss:leopard + ab:hook) • → p_turn (p_return_report_sent + ab:hook) • ↑ p_copper (design:discover_p_copper) · скрыто |
| `p_watch_saddle` Дозорное седло · 11/11 | Отдельный вызов. Волки, кольцо, беркуты. Отбой влево в любой момент. Награда 20 монет и p_watch_saddle_done | Освободить почтовую корзину на седле → design:bag (p_return_report_sent) | ← p_return_vane (свободно) • ↓ p_turn (design:bag) |
| `p_shelter` Каменный навес · 111/100/110 | Расправить ленты в защищённой нише. Их тень на снегу предсказывает ветер | — | ← v_ribs (ab:swim) • → p_sail (boss:dark + ab:double) |
| `p_sail` Парус из кошмы · 1111000/0001000/0001000/0001111 | Отложить рывок до смены тени на ткани. Падение в складку, повтор с первой мачты | — | ← p_shelter (boss:dark + ab:double) • ↓ p_whistle (boss:dark + ab:double) • → p_bowl (ab:hook) |
| `p_lens` Шахта оптики · 11/01/01/01/11/01 | Узнать по двум вспышкам открывшийся снизу ставень и соскользнуть по наружной раме | — | → p_whistle (design:lens) • ↓ p_star (design:lens) |
| `p_whistle` Свисток смены · 11111/10001/00001 | По паузам найти защищённую впадину, короткий прыжок под второй поток | — | ↑ p_sail (boss:dark + ab:double) • → p_bowl (boss:dark + ab:double) • ← p_lens (design:lens) |
| `p_bowl` Снежная чаша · 000111/000100/000111/111101/000001/000001/000011 | Пройти через внутренний уступ, отпустить рывок до схода снежного языка | — | ← p_whistle (boss:dark + ab:double) • → p_back (boss:dark + ab:double) • ← p_sail (ab:hook) |
| `p_back` Тыл дозора · 1111/1001/1000/1100/0100/0111/0101/0111/0010/0010 | Спуститься за развевающимся флажком, соскользнуть под навес. Площадка под каждым отрывом | — | ← p_bowl (boss:dark + ab:double) • ↓ p_turn (boss:dark + ab:double) • ← p_star_beacon (boss:leopard + p_observatory_shutter) • → p_track_01 (ab:hook + boss:leopard) |
| `p_turn` Оборотная площадка · 0011111/0010001/0010000/1110000/0010000/0010000 | Заглянуть в жёлоб через зазор, нажать педаль высокого настила с внешней стороны | Спустить внешний настил к верхней полке желоба → design:rear (boss:dark) | ↑ p_back (boss:dark + ab:double) • ← p_watch_board (design:rear) • ↑ p_watch_saddle (design:bag) • ↓ p_scree (boss:leopard + ab:hook) • ↓ p_scree (boss:leopard + ab:hook) · в одну сторону • ← p_return_vane (p_return_report_sent + ab:hook) |
| `p_scree` Подвижная осыпь · 11/10/10/11/01/01/01 | Отпрыгнуть от оседающего щита на кольцо у стены. Видна ловчая сетка | — | ↑ p_turn (boss:leopard + ab:hook) • ↓ t_basket (boss:leopard + ab:hook) • ↑ p_mailbag (design:discover_p_mailbag) · скрыто |
| `p_track_01` Отрыв от саней · 11/10/11 | Соскочить до обратного хода саней, сетка под бегунком | — | ← p_back (ab:hook + boss:leopard) • → p_track_02 (ab:hook + boss:leopard) • ↓ p_rope (design:snow) |
| `p_track_02` Спор порывов · 0011/1110 | Сменить направление после второго стяга, входить в поток на спаде | — | ← p_track_01 (ab:hook + boss:leopard) • ↑ p_track_03 (ab:hook + boss:leopard) |
| `p_track_03` Рукавица · 11111/11001 | Сменить стену под низким потолком, уйти рывком над льдом | — | ↓ p_track_02 (ab:hook + boss:leopard) • ↓ p_track_04 (ab:hook + boss:leopard) |
| `p_track_04` Под скальным козырьком · 11/01/01/01 | Сберечь второй импульс до выхода из-под навеса и схватить край | — | ↑ p_track_03 (ab:hook + boss:leopard) • ← p_track_05 (ab:hook + boss:leopard) |
| `p_track_05` Отбой на льду · 111/100/110 | Погасить инерцию ударом вниз по светлой грани, развернуться на отскоке | — | → p_track_04 (ab:hook + boss:leopard) • ↓ p_track_06 (ab:hook + boss:leopard) |
| `p_track_06` Парные серьги · 111/001/001 | Выйти из первого кольца до вертикали и взять второе на падении | — | ↑ p_track_05 (ab:hook + boss:leopard) • ↓ p_track_07 (ab:hook + boss:leopard) |
| `p_track_07` Без земли · 111/100/111 | Смена стены, отбой, кольцо. Весь пролёт виден от столбика | — | ↑ p_track_06 (ab:hook + boss:leopard) • ← p_track_08 (ab:hook + boss:leopard) • → rim_wind_road (ab:hook + boss:leopard) |
| `p_track_08` Теневой мост · 1000/1111 | Отследить положение непрозрачного настила по его тени в лощине | — | → p_track_07 (ab:hook + boss:leopard) • ← p_track_09 (ab:hook + boss:leopard) |
| `p_track_09` Встречная струя · 1111/1001/1000 | Уйти против ветра за спиной каретки и затормозить перед иглами | — | → p_track_08 (ab:hook + boss:leopard) • ↑ p_track_10 (ab:hook + boss:leopard) |
| `p_track_10` Снег под навесом · 110/010/011 | Подряд выполнить отбой, два кольца и отложенный прыжок по трём полосам снега | Развязать верёвку в конце серии → design:snow (ab:hook) | ↓ p_track_09 (ab:hook + boss:leopard) • ↑ p_rope (design:snow) |
| `p_rope` Канат проводника · 11/10/10 | Сверить настоящий след с тенью и опустить канат к первому навесу | — | ↓ p_track_10 (design:snow) • ↑ p_track_01 (design:snow) |
| `p_copper` Северное стекло · 10/11 | Поймать нижнее кольцо на обратном порыве и открыть наружную раму. | Поймать нижнее кольцо на обратном порыве и открыть наружную раму. → design:discover_p_copper (boss:leopard + p_observatory_shutter) | ↑ p_star_shutter (boss:leopard + p_observatory_shutter) · скрыто • ↓ p_return_vane (design:discover_p_copper) · скрыто |
| `p_mailbag` Посылка без веса · 10/11 | Подвеситься под почтовым блоком и в полёте выщелкнуть кольцо из паза. | Подвеситься под почтовым блоком и в полёте выщелкнуть кольцо из паза. → design:discover_p_mailbag (boss:leopard + ab:hook) | ← p_watch_board (boss:leopard + ab:hook) · скрыто • ↓ p_scree (design:discover_p_mailbag) · скрыто |
| `rim_wind_road` Две серьги под ветром · 11/11 | Два кольца звенят не одновременно. Зацепись за нижнее в затишье и выйди к верхнему после порыва; снизу есть полка для безопасного повтора. | Пройти испытание: Два кольца звенят не одновременно. Зацепись за нижнее в затишье и выйди к верхнему после порыва; снизу есть полка для безопасного повтора. → design:rim_wind_approach (ab:hook + boss:leopard) | ← p_track_07 (свободно) • → rim_wind_end (design:rim_wind_approach) • ↑ rim_wind_cache (ab:hook + boss:leopard) · скрыто |
| `rim_wind_end` Чайхана последнего перевала · 01/01/11/10 | Порог чайханы виден издалека по тёплому окну. Последнее кольцо позволяет добраться до входа, аварийная лестница опущена с площадки. | Отдохнуть и открыть точку пути: Самовар, первый привал с полным восстановлением и новая точка быстрого пути после отдыха. → design:rim_wind_payoff (design:rim_wind_approach) | ← rim_wind_road (свободно) |
| `rim_wind_cache` Мешок под снеговой бровкой · 11/10 | Отпустить крюк над стропой и сесть на глубокую полку под бровкой. | Открыть тайник: 60 монет и нашивка проводников для витрины. → design:rim_wind_cache (ab:hook + boss:leopard) | ↓ rim_wind_road (свободно) · скрыто |

## Хисорская крепость

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `h_gate` Ворота Хисора · 111/100 | Проверить отклик сигнального окна. Перед постом согреться у последнего самовара | — | ← h_wall (свободно) • → c_alley (boss:serpent + boss:dev + boss:nahang + boss:bronze + boss:dark + boss:leopard) • ↑ h_seal_test (свободно) • ↓ h_throne (h_hatch) |
| `h_wall` Крепостная стена · 1111/1000 | Осмотреть место для флажка и след сменщика у стены | — | ← h_tower (свободно) • → h_gate (свободно) • ↑ h_watch_change (hisor_watch_kept) |
| `h_tower` Башня · 1111100/1111111/1010000/1100000 | Разбить печать Колодца с востока | Разбить печать Колодца с востока → sim:well (свободно) | → h_wall (свободно) • ↓ h_hall (свободно) • ← r_well (sim:well + boss:serpent + boss:dev + boss:nahang + boss:bronze + boss:dark + boss:leopard) · скрыто • ↑ l_pier_settling_basin (boss:serpent + boss:dev + boss:nahang + boss:bronze + boss:dark + boss:leopard + lake_caisson_latch + lake_spillway_latch) • ↓ h_open_ledger (hisor_watch_kept) |
| `h_hall` Тёмный зал · 1111/0001/0011 | Зажечь три чаши зала | Зажечь три чаши зала → hall:open (ab:light) | ↓ h_open_ledger (свободно) • → h_dungeon (hall:open + h_ledger_witnessed) • ↑ h_tower (свободно) |
| `h_dungeon` Подземелье · 1111/1001 | Сопоставить рисунок на фреске с увиденным у обода. Перейти к трону можно без осмотра | — | ← h_hall (hall:open + h_ledger_witnessed) • → h_throne (hisor_watch_kept) |
| `h_throne` Тронный зал · 0111/0100/1100 | Выдержать бой с Тенью и дождаться раскрытия обода · Снять боевую блокировку и обратиться к хранителю · Открыть выход к воротам · Вручить лампу. Сафар сам решает принять смену | Выдержать бой с Тенью и дождаться раскрытия обода → boss:shadow (hisor_watch_kept + h_ledger_witnessed + hall:open) • Снять боевую блокировку и обратиться к хранителю → hisor_finale_ready (boss:shadow + hisor_watch_kept) • Открыть выход к воротам → h_hatch (hisor_finale_ready) • Вручить лампу. Сафар сам решает принять смену → ending:duty (hisor_finale_ready) | ← h_dungeon (hisor_watch_kept) • ↑ h_gate (h_hatch) |
| `h_seal_test` Пробный затвор · 11/10 | Удержать просвет малой печати и отпустить | Удержать просвет малой печати и отпустить → hisor_trace_read (ab:light) | ← h_watch_change (hisor_trace_read) • ↓ h_gate (свободно) |
| `h_watch_change` Пост сменщика · 11111/10000 | Оставаться у обода, пока Сафар принимает пост | Оставаться у обода, пока Сафар принимает пост → hisor_watch_kept (hisor_trace_read) | → h_seal_test (hisor_trace_read) • ↓ h_wall (hisor_watch_kept) • ↑ rim_court_road (ab:hook + h_hatch) |
| `h_open_ledger` Архив открытой смены · 11111/11100 | Прочитать распоряжение · Сверить незаполненную книгу приёма · Засвидетельствовать пустую строку | Прочитать распоряжение → h_ledger_order_read (свободно) • Сверить незаполненную книгу приёма → h_ledger_receipt_read (свободно) • Засвидетельствовать пустую строку → h_ledger_witnessed (h_ledger_order_read + h_ledger_receipt_read + hisor_watch_kept) | ↑ h_hall (свободно) • ↑ h_tower (hisor_watch_kept) • ↑ r_well (boss:shadow + h_ledger_witnessed + ab:light) • ← k_paper (design:discover_k_paper) · скрыто • ↓ k_crystal (boss:shadow + h_hatch) |
| `rim_court_road` Внешний излом стены · 11/11 | Кольца над бойницами ведут наружу. Не прыгай в узкие бойницы: цепь из двух крюков видна с широкой полки. | Пройти испытание: Кольца над бойницами ведут наружу. Не прыгай в узкие бойницы: цепь из двух крюков видна с широкой полки. → design:rim_court_approach (ab:hook + h_hatch) | ↓ h_watch_change (свободно) • ↑ rim_court_end (design:rim_court_approach) • ← rim_court_cache (ab:hook + h_hatch) · скрыто |
| `rim_court_end` Караул над садом · 1110/0011 | Разверни наружное зеркало крюком с балкона, чтобы увидеть знак над закрытым ящиком. Арена Тени и её выбор не затрагиваются. | Забрать амулет: Амулет «Медный отблеск»: показывает индикатор уже видимых поблизости тайников, не открывая двери. → design:rim_court_payoff (design:rim_court_approach) | ↓ rim_court_road (свободно) |
| `rim_court_cache` Стык с медной заклёпкой · 10/11 | Подтянуться к боковому кольцу и осветить стык чарогом. | Открыть тайник: 55 монет и расписка о ремонте стены. → design:rim_court_cache (ab:hook + h_hatch) | → rim_court_road (свободно) · скрыто |

## Тигровая балка

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `t_edge` Край тугаёв · 111/001 | Обнаружить высокий путь над камышом и вернуться с крыльями | — | ← c_underpass (после шести стражей, вызова диспетчерской, горного донесения и почтовой створки) • → t_reeds (ab:double) |
| `t_reeds` Камышовое море · 00100/11111/11001/01111 | Слышать движение раньше, чем виден противник. Вверху кордон, внизу роща | — | ← t_edge (ab:double) • ↓ t_poplars (свободно) • → t_camp (свободно) • → t_whisper (ab:double + ab:swim) · скрыто • ↑ c_dispatch_switch (boss:boar + t_survey_route + c_dispatch_done) |
| `t_camp` Кордон егеря · 111/001/011 | Получить полевую карту Арзу | Получить полевую карту Арзу → q:tugai_survey (свободно) | ← t_reeds (свободно) • → t_survey_lookout (q:tugai_survey) • ↓ t_swamp (свободно) • ↓ t_whisper (design:discover_t_whisper + ab:swim) · скрыто |
| `t_poplars` Туранговая роща · 0111/1100/0111 | Выбрать сухую опору над грязью и заранее увидеть выход к Секачу | — | ← t_den (свободно) • ↑ t_reeds (свободно) • → t_swamp (свободно) • ↓ t_oxbow (свободно) |
| `t_swamp` Трясина · 1111/0001/0011 | Проверить новый маршрут Арзу, выйти на сухую сторону кордона | — | ← t_poplars (свободно) • → t_survey_fork (t_survey_route) • ↑ t_camp (свободно) • ↑ t_whisper (design:discover_t_whisper) · скрыто |
| `t_survey_lookout` Два створа · 1100/1111/1001/1111 | Проверить ближний настил · Оценить дальний створ | Проверить ближний настил → t_survey_bridge (q:tugai_survey) • Оценить дальний створ → t_survey_reeds (q:tugai_survey) | ← t_camp ((q:tugai_survey либо design:post)) • ↓ t_survey_fork (t_survey_bridge + t_survey_reeds) • → t_basket (design:post) |
| `t_survey_fork` Иловая развилка · 11/01/11 | Нанести безопасную тропу | Нанести безопасную тропу → t_survey_route (t_survey_bridge + t_survey_reeds) | ← t_swamp (t_survey_route) • ↑ t_survey_lookout (t_survey_bridge + t_survey_reeds) |
| `t_den` Кабанья лёжка · 111/001 | Отступать на высокий корень при разгоне Секача | Отступать на высокий корень при разгоне Секача → boss:boar (свободно) | → t_poplars (свободно) |
| `t_oxbow` Старица · 1000/1111/0001 | Выбрать воздушный карман перед логовом Албасты, идти назад по верхней кромке | — | → t_heart (свободно) • ↑ t_poplars (свободно) • ↓ t_willow (ab:double) |
| `t_heart` Сердце балки · 11111/00001 | Переждать выпад Албасты над омутом | Переждать выпад Албасты над омутом → boss:albasty (свободно) | ← t_oxbow (свободно) |
| `t_basket` Плетёная почта · 111/100/100 | Подтянуть крюком скользящую корзину над водой и перейти по её тени | Освободить боковую створку с почтовой стороны → design:post (boss:leopard + ab:hook) | ↑ p_scree (boss:leopard + ab:hook) • ← t_survey_lookout (design:post) • ↓ t_reed (ab:double) |
| `t_reed` Связки камыша · 111/001/001/011/010 | Тяжёлый тюк тонет, лёгкий держит. Определить по перевязи и оттолкнуться | — | ↑ t_basket (ab:double) • ↓ t_split (ab:double) |
| `t_split` Между протоками · 111/101 | По следу крыльев выбрать мелкий брод. Возвратный поток идёт под корнями | — | ↑ t_reed (ab:double) • ← t_nest (ab:double) |
| `t_nest` Пустое гнездо · 100/111/001 | Перенести выпавшие прутья по верхней ветке, внизу шуршат кабаны | — | → t_split (ab:double) • ← t_willow (ab:double) |
| `t_willow` Ива над омутом · 111/100/110 | Спрыгнуть через два настила вслед за кругами, обратно по иве | — | → t_nest (ab:double) • ↑ t_oxbow (ab:double) • ← t_spoor (ab:double) |
| `t_spoor` Затоптанный след · 111/100/100 | Отличить свежий отпечаток от обратного по направлению выбитой грязи | — | → t_willow (ab:double) • ← t_net (ab:double) • ← t_waves (ab:double) |
| `t_waves` Двор загонщиков · 111/001 | Только по гонгу. Две волны у двух сменяющихся сухих берегов. Белый канат прекращает пробу | — | ↑ t_net (свободно) • → t_spoor (ab:double) |
| `t_cotton` Хлопковая пристань · 11/10/11 | Поймать скатывающийся тюк до воды и подтянуть на выступ | — | → t_net (ab:double) • ← t_moor (ab:double) • ← t_moor (ab:double) · в одну сторону |
| `t_moor` Последний причал · 11/10/11 | Соскочить с троса на среднюю сваю и придержать лодку у синей ленты | — | → t_cotton (ab:double) • ↑ rim_river_road (ab:swim + boss:boar) |
| `t_net` Высокий невод · 0111/0101/1100/1000 | Пробежать наискосок по подсыхающим узлам и поднять ловчую сеть. Падение в гамак | — | → t_spoor (ab:double) • ← t_cotton (ab:double) • ↓ t_waves (свободно) |
| `t_whisper` Веер зимородка · 11/10 | Замереть на корне, поднырнуть с обратной стороны и отвести плетень. | Замереть на корне, поднырнуть с обратной стороны и отвести плетень. → design:discover_t_whisper (ab:double + ab:swim) | ← t_reeds (ab:double + ab:swim) · скрыто • ↓ t_swamp (design:discover_t_whisper) · скрыто • ↑ t_camp (design:discover_t_whisper + ab:swim) · скрыто |
| `rim_river_road` Навес над старицей · 11/11 | Следы брода под водой уходят между корнями. Воздух у первой опоры; вторая держит пристанную лестницу, видимую снизу. | Пройти испытание: Следы брода под водой уходят между корнями. Воздух у первой опоры; вторая держит пристанную лестницу, видимую снизу. → design:rim_river_approach (ab:swim + boss:boar) | ↓ t_moor (свободно) • ↑ rim_river_end (design:rim_river_approach) • ← rim_river_cache (ab:swim + boss:boar) · скрыто |
| `rim_river_end` Чайхана у туранги · 111/101 | На сухом островке за широкой протокой стоит чайхана. Сразу за порогом есть самовар, с террасы видно крышу Кордона. | Отдохнуть и открыть точку пути: Самовар и точка быстрого пути после отдыха; разговор с паромщиком о том, почему он остался. → design:rim_river_payoff (design:rim_river_approach) | ↓ rim_river_road (свободно) |
| `rim_river_cache` Нижнее гнездо под корнями · 10/11 | Проплыть за корень в тихий воздушный карман, не следуя главной струе. | Открыть тайник: 30 монет и вырезанная из коры птица для витрины. → design:rim_river_cache (ab:swim + boss:boar) | → rim_river_road (свободно) · скрыто |

## Ашт

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `a_trail` Овечья тропа · 110000/111111/100110 | Отвести ягнёнка с узкой тропы и отметить скрытый путь к озеру | — | ← a_pasture (свободно) • → l_pier (свободно) · скрыто |
| `a_pasture` Джайляу · 1100/0111/0001 | Найти ягнёнка за отарой и выбрать сад над стоянкой | — | ← a_camp (свободно) • ↑ a_orchard (свободно) • → a_trail (свободно) |
| `a_camp` Кош · 11/10 | Проверить загон и выслушать Умеда у чайника | — | ← a_salt (свободно) • → a_pasture (свободно) |
| `a_salt` Оқсукон · 001/111/111 | Под водой выбить шпильку, всплыть и открыть цистерну у дальнего края | — | → a_camp (свободно) • ↑ a_wool (design:west) • ↓ a_closet (design:discover_a_closet) · скрыто |
| `a_orchard` Урюковый сад · 111/010/110 | Забрать ягнёнка, запомнить просвет к кошаре | — | ← a_fold (свободно) • ↓ a_pasture (свободно) • → l_crown (design:net + a_water_flowing) |
| `a_fold` Кошара Хуршеда · 1111/0001 | Принять добровольный бой в Кошаре | Принять добровольный бой в Кошаре → boss:khurshed (свободно) | → a_orchard (свободно) • ↓ a_wool (a_water_flowing) |
| `a_wool` Шерстяной двор · 111/100 | Собрать выбитую пряжу по направлению ветра, край обрыва помечен колом | — | ← l_rock (design:west) • ↓ a_salt (design:west) • ↑ a_fold (a_water_flowing) |
| `a_step` Соляная ступень · 011/010/111/010 | Погасить скольжение о сухую грань и перейти к тёмной жиле соли | — | ↓ l_rock (ab:wall + design:west) • ← a_satchel (ab:wall + design:west) • → l_spur (design:west) |
| `a_satchel` Сумка пастуха · 011111/010000/110000/010000/011110 | Перебраться на внешнюю лямку над осыпью и снять застрявшую сумку | — | → a_step (ab:wall + design:west) • ↑ a_shears (ab:wall + design:west) |
| `a_shears` Площадка стригаля · 1111/0001/0011 | Отстучать ритм ножниц, чтобы стадо сместилось к широкой стороне | — | ↓ a_satchel (ab:wall + design:west) • → a_cloud (ab:wall + design:west) • ↓ a_wheel (design:west) |
| `a_cloud` Выпас над облаками · 00011/11111/10001 | Удержаться у края за один прыжок до сильного порыва, затем уйти в низину | — | ← a_shears (ab:wall + design:west) • → a_horn (ab:wall + design:west) • ↑ rim_cloud_road (ab:double + boss:khurshed) |
| `a_horn` Рог Умеда · 111/001/011/010/010 | Сравнить дальность двух зовов и позвать отставшего ягнёнка с нижнего края | — | ← a_cloud (ab:wall + design:west) • ↑ a_tea (ab:wall + design:west) • ↓ l_threads (design:west) |
| `a_tea` Чай в пиале · 11/10 | Остудить отвар на ветру и отдать его старшему на привале | — | ↓ a_horn (ab:wall + design:west) |
| `a_wheel` Ось кочевья · 111 | Придавить жердь в шаге от остановки, успеть на вращающийся мостик | — | ↑ a_shears (design:west) • ↓ l_spur (design:west) |
| `rim_cloud_road` Тёплая трещина над выпасом · 011/110 | Ткань на кольях показывает направление восходящего воздуха. Дождись, пока натянется верхняя лента, и используй второй прыжок над каменной губой. | Пройти испытание: Ткань на кольях показывает направление восходящего воздуха. Дождись, пока натянется верхняя лента, и используй второй прыжок над каменной губой. → design:rim_cloud_approach (ab:double + boss:khurshed) | ↓ a_cloud (свободно) • ↑ rim_cloud_end (design:rim_cloud_approach) • ← rim_cloud_cache (ab:double + boss:khurshed) · скрыто |
| `rim_cloud_end` Чайхана над солончаками · 1111/0010 | На дальней полке виден Оқсукон и путь, которым поднимались. На столе готова пиала для того, кто пришёл пешком. | Отдохнуть и открыть точку пути: Самовар, точка быстрого пути после отдыха и подпись к панораме Оқсукон в дневнике. → design:rim_cloud_payoff (design:rim_cloud_approach) | ↓ rim_cloud_road (свободно) |
| `rim_cloud_cache` Полка с выцветшим поясом · 10/11 | Сделать поздний второй прыжок к нижней полке по направлению пояса. | Открыть тайник: 45 монет и записка о том, кому принадлежал пояс. → design:rim_cloud_cache (ab:double + boss:khurshed) | → rim_cloud_road (свободно) · скрыто |

## Изнанка

| Комната и маска | Задача | Действие и ключ | Выход и условие |
|---|---|---|---|
| `x_drop` Ниже карты · 111/011/011 | Спуститься под контур карты, запомнить обратную стену у разрыва | — | → x_hall (свободно) • ↑ k_root (свободно) · скрыто • ↓ x_frame (ab:light + k_fann_drain_latch) |
| `x_hall` Недописанный зал · 1111/1001 | Сохраниться перед Сценой. Сопоставить незаконченный рисунок с движением героя | — | ← x_drop (свободно) • → x_stage (свободно) • ↓ x_frame (ab:double) |
| `x_stage` Сцена · 1111/0001 | Принять вызов на Сцене | Принять вызов на Сцене → boss:tigran (свободно) | ← x_hall (свободно) • ↓ x_retake (boss:tigran) |
| `x_frame` Съёмочная рама · 0111/0110/1111 | Прыгнуть по тени выступа в нижний кадр. Вернуться по реальной кромке | — | ↑ x_hall (ab:double) • → x_chalk (ab:double) • ↓ x_lamp (ab:double) • ↑ x_drop (ab:light + k_fann_drain_latch) • ← x_negative (design:discover_x_negative) · скрыто |
| `x_chalk` Меловая кулиса · 111/001 | Остановиться между двумя повторениями шага и выбрать немой настил | — | ← x_frame (ab:double) • → x_retake (ab:double) • ↓ x_cut (ab:double) |
| `x_retake` Вторая попытка · 1111/1001/0001 | Рывком пересечь чужой след на обратном ходу. Сетка под полом | — | ← x_chalk (ab:double) • ↓ x_waves (ab:double) • ↑ x_stage (boss:tigran) |
| `x_waves` Без зрителей · 11/01 | Три добровольные волны. Тени повторяют запоздалый прыжок, хлопушка прерывает показ | — | ↑ x_retake (ab:double) • ← x_cut (ab:double) |
| `x_cut` Монтажная · 11111/10000/11000 | Выбрать из трёх записей ту, где лишний шаг сделан до появления героя | — | → x_waves (ab:double) • ← x_lamp (ab:double) • ↑ x_chalk (ab:double) • ↓ rim_echo_road (ab:light + ab:hook) |
| `x_lamp` След прожектора · 111/100/111 | Двигаться за тёмным просветом, тормозить у мелового края | — | → x_cut (ab:double) • ↑ x_frame (ab:double) |
| `rim_echo_road` Галерея немых кадров · 11/11 | Чарог показывает неподвижные края кадра. Зацепись за край с цельной рамой — мерцающая пустая рама не держит. | Пройти испытание: Чарог показывает неподвижные края кадра. Зацепись за край с цельной рамой — мерцающая пустая рама не держит. → design:rim_echo_approach (ab:light + ab:hook) | ↑ x_cut (свободно) • ↓ rim_echo_end (design:rim_echo_approach) • → rim_echo_cache (ab:light + ab:hook) · скрыто |
| `rim_echo_end` Край незаконченной сцены · 100/111/010 | Дубль Курьера. Мимика сначала проигрывает твоё движение, затем выдаёт его с задержкой. Используй крюк, чтобы показать дублю один маршрут, а выйти по другому. | Победить и забрать награду: 85 монет и новый узор для плаща; косметика, не новая концовка. → design:rim_echo_payoff (design:rim_echo_approach) | ↑ rim_echo_road (свободно) |
| `rim_echo_cache` Вырезанный кадр · 11/01 | Обернуться с включённым чарогом и пройти за неподвижной тенью. | Открыть тайник: 50 монет и кадр для альбома, не часть условия 100% сюжетных предметов. → design:rim_echo_cache (ab:light + ab:hook) | ← rim_echo_road (свободно) · скрыто |
