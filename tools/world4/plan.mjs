// Draft survey only. Coordinates and links do not create gameplay or reserve cells in saves.
export function survey(live) {
  const plan = [],
    routes = [];
  function add(
    id,
    zone,
    x,
    y,
    name,
    skill,
    puzzle,
    idea,
    shape = ["1"],
    secret = false,
  ) {
    plan.push({
      id,
      zone,
      x,
      y,
      name,
      skill,
      puzzle,
      idea,
      w: shape[0].length,
      h: shape.length,
      shape,
      secret,
      status: "План",
      tags: [idea],
      links: [],
    });
  }
  function line(
    zone,
    prefix,
    from,
    x,
    y,
    dx,
    dy,
    idea,
    items,
    to,
    secret = false,
  ) {
    let prev = from;
    items.split("|").forEach((str, i) => {
      const [skill, puzzle, ...words] = str.split(" ");
      const id = prefix + "_" + String(i + 1).padStart(2, "0");
      add(
        id,
        zone,
        x + i * dx,
        y + i * dy,
        words.join(" "),
        +skill,
        +puzzle,
        idea,
        ["1"],
        secret,
      );
      routes.push([prev, id]);
      prev = id;
    });
    if (to) routes.push([prev, to]);
  }
  add("k_sharif_arch", "caves", -9, 10, "Над сапожной", 6, 1, "Настил", [
    "111",
    "101",
  ]);
  add("k_sharif_shop", "caves", -8, 11, "Сапожная Шарифа", 1, 0, "Разговор");
  routes.push(["k_sharif_arch", "k_sharif_shop"]);
  line(
    "caves",
    "k_resonance",
    "k_sharif_arch",
    -10,
    11,
    -1,
    0,
    "Эхо",
    "5 2 Каблук проводника|7 2 Двойной забой|6 3 Камертон|2 1 Стол смены|8 3 Слепая жила|9 4 Кладовая тишины",
  );
  line(
    "caves",
    "k_sill",
    "k_sharif_arch",
    -6,
    11,
    1,
    0,
    "Рывок",
    "7 2 Порог водомера",
    "k_fann_drain",
  );
  line(
    "city",
    "c_rental",
    "c_rating_ramp",
    5,
    9,
    1,
    0,
    "Крыши",
    "3 1 Окно проката|4 1 Витрина часов|6 2 Трос антенщика|2 1 Летняя кухня|7 2 Щитовая|8 3 Кран печатника|2 1 Ночной автобус",
    "t_heart",
  );
  line(
    "city",
    "c_wire",
    "c_last_call",
    11,
    4,
    1,
    0,
    "Рывок",
    "4 1 Мачта связи|6 2 Перекрёстные провода|8 3 Над проспектом|2 1 Окно Седы",
  );
  line(
    "varzob",
    "v_flour",
    "v_mill_counterweight",
    2,
    -4,
    1,
    0,
    "Удар вниз",
    "4 1 Приёмка зерна|5 2 Глухой жёрнов|7 2 Кулачковый вал|6 3 Мучная пыль|2 1 Хлебная смена|8 3 Скат мукомола|9 4 Обратный привод",
  );
  line(
    "varzob",
    "v_pier",
    "v_mill_drying",
    5,
    -3,
    1,
    0,
    "Стены",
    "5 1 Носилки|7 2 Мокрая стойка|6 2 Старая опалубка|3 1 Причал лесоруба",
    "v_flour_07",
  );
  line(
    "lake",
    "l_basin",
    "l_home_stairs",
    -9,
    1,
    -1,
    0,
    "Течение",
    "5 1 Под окнами|6 2 Каменный сифон|2 1 Воздушный колокол|7 3 Наклонный слив|8 3 Перевёрнутый причал|9 4 Второе дно",
  );
  line(
    "lake",
    "l_foam",
    "l_basin_06",
    -14,
    2,
    1,
    0,
    "Отражение",
    "3 1 Тихая заводь|5 2 Отмель рыбачки|7 3 Лунная сеть|6 2 Зеркальный плёс|5 2 Сухая лодка|2 1 Дом бакенщика",
    "l_basin_01",
  );
  line(
    "ruins",
    "r_ash",
    "r_measure_pivot",
    -11,
    4,
    -1,
    0,
    "Свет",
    "5 1 Печь обжигальщика|6 2 Красная сажа|7 3 Стена поручений|2 1 Дом Дарьи|8 3 Окно над воротами|9 4 Поддельная тень",
  );
  line(
    "ruins",
    "r_ink",
    "r_ash_06",
    -16,
    5,
    1,
    0,
    "Эвакуация",
    "4 1 Ключница|6 2 Стопка изразцов|8 3 Двор свидетелей|5 3 Комната Робии|7 4 Последний оттиск|2 1 Стол писца",
    "r_ash_01",
  );
  line(
    "pamir",
    "p_cable",
    "p_watch_board",
    11,
    3,
    1,
    0,
    "Ветер",
    "7 1 Ледяное ухо|8 2 Шов палатки|2 1 Печь дежурного|8 3 Петля лебёдки|9 3 Белый прогон|7 2 Гребень облаков",
  );
  line(
    "pamir",
    "p_rope",
    "p_cable_06",
    16,
    2,
    -1,
    0,
    "Крюк",
    "8 2 Сорванный флаг|9 2 Тройной отвес|3 1 Вышка связи|8 3 Ловушка льда|7 3 Под линзой|8 2 Балкон смены",
    "p_watch_saddle",
  );
  line(
    "pamir",
    "p_track",
    "p_star_beacon",
    12,
    0,
    1,
    0,
    "Тропа без следов",
    "10 1 Сход с каретки|10 2 Два порыва|10 2 Глухая стена|10 2 Низкий карниз|10 3 Отбой на льду|10 3 Нить над пропастью|10 3 Без опоры|10 4 Теневой мост|10 4 Обратный шквал|10 5 Последний проводник",
    null,
    true,
  );
  line(
    "hisor",
    "h_inlay",
    "r_sogd_gate_top",
    -9,
    6,
    -1,
    0,
    "Печать",
    "7 2 Дозорная арка|7 3 Ниша фонаря|8 3 Ход писца|2 1 Комната ученика|8 3 Малый обод|9 4 Два караула|7 3 Деревянный навес|9 4 Верхний двор",
  );
  line(
    "hisor",
    "h_slate",
    "h_inlay_08",
    -16,
    7,
    1,
    0,
    "Память",
    "2 1 Чайник у стены|8 3 Скол стекла|9 4 Звон у порога|10 5 Слепое окно",
    null,
    true,
  );
  line(
    "tugai",
    "t_wake",
    "t_survey_fork",
    11,
    7,
    1,
    0,
    "Течение",
    "5 1 След камыша|6 2 Разлив|7 3 Белый отлив|2 1 Шалаш наблюдателя",
  );
  line(
    "asht",
    "a_well",
    "a_salt",
    -9,
    0,
    -1,
    0,
    "Вода",
    "4 1 Тропа гончара|5 2 Горькая вода|7 3 Два русла|2 1 Под тутовником",
  );
  line(
    "under",
    "x_mirror",
    "x_stage",
    2,
    10,
    1,
    0,
    "Изнанка",
    "8 2 Задник|9 3 Чужая реплика|8 3 Нулевая сцена|9 4 Встречный прыжок|10 4 Чёрный занавес|10 5 Место зрителя",
    null,
    true,
  );
  const rooms = [
    ...live,
    ...plan.filter((p) => !live.some((r) => r.id === p.id)),
  ];
  const ids = new Map(rooms.map((r) => [r.id, r])),
    cells = new Map();
  if (ids.size !== rooms.length) throw Error("duplicate id");
  for (const r of rooms)
    r.shape.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        if (ch === "0") return;
        const key = [r.x + i, r.y + j].join();
        if (cells.has(key))
          throw Error(key + " " + r.id + " / " + cells.get(key));
        cells.set(key, r.id);
      }),
    );
  for (const [a, b] of routes)
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const r = ids.get(from),
        n = ids.get(to);
      if (!r || !n) throw Error(from + " / " + to);
      if (r.status === "План" || n.status === "План")
        r.links.push({ to, kind: "Проект" });
    }
  return rooms;
}
