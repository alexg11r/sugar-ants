export interface ChangelogEntry {
  version: string;
  date: string;
  titleRu: string;
  titleEn: string;
  highlightsRu: string[];
  highlightsEn: string[];
}

export const GAME_VERSION = 'v1.7.0';

/** Newest versions & most impactful changes always at the top! */
export const CHANGELOG: ChangelogEntry[] = [
  {
    version: 'v1.7.0',
    date: '27.12.2026',
    titleRu: 'Кованый UI, Доктрины, Испытания, Заброшенный Разлом и HD-таймлапс',
    titleEn: 'Forged Sanctuary UI, Doctrines, Challenges, Abyssal Rift & HD Timelapse',
    highlightsRu: [
      'Полное обновление интерфейса и графики: авторские пиксель-арт иконки во всех меню и HUD, чистый нижний док муравьёв без лишних рамок, единый «Кодекс колонии», переработанная Лавка со сравнением скинов (Текущий vs Примерка) и наглядные схемы эффектов на Алтаре Благословений.',
      'Живой пиксель-арт мир: детализированная анатомия муравьёв (HD-кэш 104×104), перерисованные сегментированные паразиты, послойно развивающийся пиксельный фон Главного меню по мере прохождения карт, бесшовный туман войны за границами карты (с обрушением породы в космос на 100%) и убран лишний маркер в центре старта.',
      'Доктрины колонии с пиксельными картами Таро (открываются после 3 пройденных карт, выбираются перед каждым забегом и просматриваются по наведению в HUD): «Рой Матриарха», «Осадный молот» и «Едкий синтез» — мощные усиления с ощутимыми ограничениями под свой стиль игры.',
      'Новые режимы: «Испытания колонии» (6 особых правил с наградой +1 🍬) и переработанный бесконечный «Заброшенный Разлом» (8 резных монументов, 4 рамы, тайные мини-реликвии +2 ♦ и бесконечные этажи с рекордом).',
      'Новые удобства и тактильность: 1 бесплатный сброс Древа навыков (Респек) на карту, HD-таймлапс раскопок с экспортом видео (WebM), быстрый обзор карты (Space), радар остатков после 95%, быстрый просмотр билда в HUD, живой индикатор прочности породы под курсором и «История колонии» в итогах 100%.',
      '2 новых режима Авто-призыва («Дочистка краёв» и «Точка клика»), 3 роли Подземных форпостов (Казарма / Синтезатор / Ускоритель), усиленный боковой «Сейсмический молот» Воина (4–5 пикс. в стороны), световой резонанс открываемых линий рисунка и более спокойная медитативная скорость роя.',
      'Звук и события: мягкий органичный хруст копания с оттенками по породам строго при приближении камеры (без надоедливого стука при большом рое), подлёт камеры при находке Артефакта, понятный выбор после Сахара («Остаться до 100% за +1 ✨») и кнопка «Итоги и далее →» после режима «Любоваться».',
      'Исправления багов: устранена задержка прорисовки тоннелей, исправлено сохранение Золотых жил и Эхо-кристаллов при автосохранении, изолирован прогресс Разлома от Классики, исправлено сохранение новых режимов Авто-призыва, тултипы статов и замок поздних общих навыков.'
    ],
    highlightsEn: [
      'Complete UI & iconography overhaul: handcrafted pixel-art icons across all menus and HUD, clean floating bottom ant dock, unified Colony Codex, revamped Colony Shop with live side-by-side skin comparison, and visual effect formulas on the Altar of Blessings.',
      'Living pixel-art world: upgraded HD 104×104 ant anatomy, redesigned segmented parasites, evolving layered pixel-art Main Menu cavern as you clear maps, seamless Fog of War hiding map borders (crumbling into cosmos at 100%), and a clean clutter-free starting clearing.',
      'Colony Doctrines with pixel-art Tarot cards (unlock after 3 maps, selectable before every run, inspectable on hover in HUD): Matriarch Brood, Siege Hammer & Caustic Synthesis — high-impact playstyles with real trade-offs.',
      'New game modes: Colony Challenges (6 rule-bending runs awarding +1 🍬) and rebuilt Endless Abyssal Rift (8 sculptural monuments, 4 frames, hidden corner mini-relics +2 ♦ & infinite depth floors).',
      'Quality of life & tactile feel: 1× Skill Tree Respec per map, HD Excavation Timelapse with WebM video export, Quick Map Overview (Space), 95%+ remaining block radar, quick HUD build tooltips, live hovered rock HP inspector, and Colony Chronicle highlights on 100% clear.',
      '2 new Auto-Summon strategies (Edge Cleanup & Last Click), 3 Subterranean Outpost roles (Barracks / Synthesizer / Accelerator), widened sideways Warrior Seismic Hammer (4–5px), luminous artwork line resonance waves, and calmer meditative swarm pacing.',
      'Audio & discovery polish: soft organic material-aware digging crunch heard strictly when zoomed in close (zero repetitive knocking with big swarms), cinematic camera glide on Artifact finds, clear post-Sugar 100% Blessing callout, and floating "Summary & Next →" button after "Admire".',
      'Bug fixes: eliminated tunnel redraw lag, fixed Golden Vein & Echo Crystal mid-map save preservation, isolated Rift runs from Classic progress, fixed Auto-Summon mode persistence, accurate build tooltips, and locked side-panel skill badges.'
    ]
  },
  {
    version: 'v1.6.0',
    date: '01.12.2026',
    titleRu: 'Косметика, баланс, новые эволюции и исправления',
    titleEn: 'Visual Overhaul, Balance, New Evolutions & Bug Fixes',
    highlightsRu: [
      'Новый живой пиксель-арт стиль меню и игры: анимированные диорамы в окнах, муравейник в Древе навыков, верхний вид пещеры в главном меню и улучшенная графика пород, кристаллов и Гнезда.',
      '2 новые альтернативные эволюции: «Сейсмический молот» для Воина (округлая ударная волна каждый 3-й удар) и «Плазменный рикошет» для Разведчика (стаки плазмы и пробивающий луч). У «Императрицы роя» аура теперь медленно выжигает породу вокруг Матки.',
      'Переработан баланс кристаллов, навыков и ачивок: открытие каждого нового класса муравьёв (+ Фазовый) даёт +1 ♦ за кристаллы и 5-мин. бонус, +1 бесплатный переброс мутаций за сахар, каждая ачивка даёт +1% к скорости и урону, усилена сложность ачивок и обновлены цены навыков.',
      'Озвучка всех меню, отдельные звуки открытия муравьёв, эволюций и покупок в Лавке + 5 новых секретных пасхалок и достижений.',
      'Перенос сохранений по коду игрока (SA1-...), масштаб интерфейса (85%–120%) и объединённые плашки громкости в Настройках, подсветка доступных благословений и умные подсказки для новичков.',
      'Фикс багов и оптимизация: исправлено управление камерой по умолчанию на мобильных, возвращены все анимации интро в окне itch.io на ПК, убраны лаги на мобилках, исправлены блики у стен и зависание стартовой подсказки.'
    ],
    highlightsEn: [
      'Fresh living pixel-art Sanctuary UI & in-game visuals: animated modal dioramas, subterranean Anthill Skill Tree, top-down cavern Main Menu, and upgraded rock, crystal & Nest pixel art.',
      '2 new alternative Evolutions: Warrior "Seismic Hammer" (circular shockwave every 3rd strike) and Scout "Plasma Ricochet" (stacking plasma charge & piercing wall beam). Swarm Empress Queen now wields a scorching aura that burns surrounding rock.',
      'Rebalanced crystals, skills & achievements: unlocking each new ant class (+ Phase Ant) adds +1 ♦ to crystals & 5-min drops, 1 free mutation reroll per Sugar, +1% speed AND +1% damage per achievement, tougher milestones, and tuned skill costs.',
      'Complete UI hover/click SFX across all menus, distinct milestone fanfares for new ants, evolutions & Colony Shop purchases, plus 5 new hidden Easter eggs & secret achievements.',
      'Save Transfer via Player Code (SA1-...), UI Scale (85%–120%) & integrated mute volume plaques in Settings, glowing indicators for available Blessings, and new-player contextual hints.',
      'Bug fixes & optimization: pan-by-default mobile touch controls, restored full PC intro animations inside itch.io embeds, smoother mobile FPS, fixed wall glints and stuck tutorial hint.'
    ]
  },
  {
    version: 'v1.5.0',
    date: '28.11.2026',
    titleRu: 'Мега-карты ×5, Благословения, Форпосты, Паразиты и Ветки мутаций',
    titleEn: '5× Mega-Maps, Blessings, Outposts, Parasites & Branching Mutations',
    highlightsRu: [
      'Две гигантские карты в 5 раз больше 8-й (2080×1360): Карта 9 «Эпоха Гигантов» (скелет тираннозавра и наскальная живопись) и Карта 10 «Ковчег Пришельцев» (инопланетный монолит, НЛО и круги на полях).',
      'Алтарь Благословений: за каждую из 10 карт, открытую на 100%, вы получаете +1 ✨ Благословение для открытия 10 постоянных механик (Импульс колонии, Магнит кристаллов, Ранние форпосты, Кристальный отголосок, Цепная детонация, Золотые жилы, Сонар глубин, Древняя память, Щедрый рой и Алмазные жвалы).',
      'Альтернативные эволюции (выбор 1 из 2): у Рабочего («Титан-труженик» или новый «Муравей-наездник» за 50 ♦ — лимит рабочих ÷2, садится на союзника и усиливает его атрибуты и эволюцию на +25%!), у Матки («Императрица роя» с 10% шансом и ×1.5 радиусом взрывного жучка или «Матриарх-титан») и у Фазового («Квантовые искры» или «Разлом сингулярности» со взрывом в ОБЕИХ точках — старта и приземления!).',
      'Мощная оптимизация мега-карт и фиксы: рендерер переведён на тайловую сетку 64×64 с нулевой перерисовкой при движении/зуме камеры (плавный FPS даже на максимальном отдалении на 9–10 картах!), компактная вёрстка дерева навыков без прокрутки и обрезаний, чтение скиллов перед покупкой на телефонах, картины в Галерее теперь открываются строго за 100% зачистку.',
      'Подземные форпосты на Картах 9–10: захватите спящий форпост и выберите, каких ДОПОЛНИТЕЛЬНЫХ муравьёв он будет автоматически спавнить (3 Рабочих, 2 Разведчика, 1 Воин, 1 Матка или 1 Фазовый).',
      'Спящие подземные паразиты (с 4-го уровня, можно отключить в настройках): постепенно засыпают тоннели и поедают беспечных муравьёв. Убиваются Воинами, ядом Разведчиков и мутациями Фазового с наградой в ♦ (добавлена подсказка при первой встрече!).',
      'Объёмный пиксельный рельеф рисунков с 3-тоновым светом, тенями и минеральными вкраплениями + переработанные детальные не-овальные контуры карт 2, 3, 4, 5 и 7.',
      'Скины «Инопланетный рой» и «Космический флот» теперь меняют стиль всего UI! Убрана яркая засветка у обычных муравьёв (спокойная аура только с эволюцией), а Рабочий и Разведчик со скином пришельцев чётко различаются цветом и силуэтом.',
      'Умный Маяк с Flow-Field (BFS-навигацией вокруг стен, 30 сек база + улучшения), реворк эволюции Воина (фланкеры всегда в 2 раза слабее и огибают стены) и Разведчика (самонаводящиеся кислотные брызги + синергия с выводком Матки).',
      '16 разнообразных мутаций (исправлен баг остановки на 7/9), постоянные небольшие бафы муравьёв у всех 10 секретных находок, новые породы, лимит сахарной валюты увеличен до 12 и глубокие кинематографичные звуковые эффекты.'
    ],
    highlightsEn: [
      'Two massive 5× Mega-Maps (2080×1360): Map 9 "Age of Giants" (T-Rex skeleton & cave art) and Map 10 "Alien Ark" (extraterrestrial monolith, UFO core & crop circles).',
      'Altar of Blessings: clearing any of the 10 maps to 100% awards +1 ✨ Blessing to permanently unlock 10 gameplay mechanics (Colony Overdrive Pulse, Crystal Magnet, Forward Outposts, Crystal Echo, Chain Spores, Golden Veins, Abyssal Sonar, Ancient Memory, Bountiful Harvest, and Diamond Mandibles).',
      'Branching 1-of-2 Evolutions: Worker (Titan Worker vs new 50 SP Ant Rider — halves Worker cap, mounts nearby allies to boost ALL their attributes & evolution by +25%!), Queen (Swarm Empress with 10% chance & 1.5× beetle blast vs Brood Matriarch), and Phase Ant (Quantum Sparks vs Singularity Rift — blasts rock & parasites at BOTH departure and arrival!).',
      'Massive Mega-Map Optimization & Fixes: upgraded renderer to a 64×64 dirty-tile grid with zero CPU rebuilds on camera pan/zoom (buttery FPS even zoomed all the way out on Maps 9–10!), scrollbar-free auto-fitting Skill Tree, fixed mobile touch read-before-buy, and Gallery artworks now unlock strictly on 100% map clear.',
      'Subterranean Outposts on Maps 9–10: capture dormant outposts and assign ADDITIONAL bonus ants that auto-spawn beyond your colony cap (3 Workers, 2 Scouts, 1 Warrior, 1 Queen, or 1 Phase Ant).',
      'Sleeping Subterranean Parasites (Level 4+, toggleable in Settings): slowly refill tunnels and devour careless ants. Defeated by Warriors, Scout venom, or Evolved Phase Ants for bonus ♦ (with a helpful first-encounter tip!).',
      'Sculptural 3-tone beveled pixel relief with mineral crevice glints + brand-new detailed non-oval silhouettes for Maps 2, 3, 4, 5, and 7.',
      'Alien Swarm & Cosmic Fleet skins now dynamically theme the entire game UI! Removed overly bright glow circles from non-evolved ants (calm subtle aura on evolved ants only) and clearly distinguished Alien Worker vs Alien Scout.',
      'Smart Flow-Field Beacon (routes around walls, 30s base + upgrades), Warrior Evolution rework (wall-hugging flankers always 2× weaker) & Scout Evolution Acid Volley (homing globules + Queen Brood synergy).',
      '16 diverse Mutations (fixed 7/9 picker bug), unique permanent ant buffs on all 10 Secret Artifacts, new rocks, Sugar Currency cap raised to 12, and deeper cinematic Sound Effects.'
    ]
  },
  {
    version: 'v1.4.0',
    date: '26.11.2026',
    titleRu: 'Лавка колонии, Фазовый муравей, скины и космический финал',
    titleEn: 'Colony Shop, Phase Ant, Skins & Cosmic Clear Finale',
    highlightsRu: [
      'Лавка колонии и сахарная валюта: +1 валюта за каждый найденный сахар (8 за уровни) и +2 за уникальные ачивки Telegram и Boosty (всего до 10).',
      'Секретный тип муравья — Фазовый муравей (2 валюты): раз в 6 сек телепортируется сквозь толщу породы, создавая квантовый импульс в точке входа и выхода.',
      '2 косметических скина с живым предпросмотром (по 4 валюты): «Инопланетный рой» и «Космический» (полная версия) — выбор скина прямо в главном меню.',
      'Баланс и эволюции: общая скорость муравьёв снижена на 20%, Разведчиков и выводка ещё на −10%, Матки на −50%, взрывной жучок замедлен; Эволюция Воина теперь создаёт до 2 призрачных клонов (в 2 раза слабее) на каждого призванного Воина.',
      'Гигантские уровни 6–8 (+60% площади) и +50% прочности пород на 7 и 8 уровнях + оптимизация рендера (dirty-rect / viewport) для плавной работы без лагов.',
      'Космический финал 100% карты: после полного открытия рисунка за пределами нерушимых блоков появляется анимированная космическо-фрактальная текстура, а камеру нельзя увести далеко за границы.',
      'Новый органический стиль иконок дерева навыков, элегантная Гайд-книга с анимациями блоков и муравьёв при наведении, кнопка выхода и разгруженное главное меню.',
      'Новые секретные ачивки (включая клик по ползущему муравью в «Авторах» и на фоне меню), кнопка «Full Game» с описанием полной версии и расширенная демо-версия (4 уровня).',
      'В «Авторах» добавлена особая благодарность за тестирование pintupagar.'
    ],
    highlightsEn: [
      'Colony Shop & Sugar Currency: earn +1 currency per unique Sugar found (8 across levels) and +2 from Telegram & Boosty community achievements (10 max).',
      'New Secret Ant — Phase Ant (2 currency): blinks through solid rock every 6s, triggering a quantum pulse at both departure and arrival.',
      '2 Cosmetic Skins with live animated preview (4 currency each): Alien Swarm and Cosmic (Full Game) — switchable anytime from the Main Menu.',
      'Colony Rebalance & Evolutions: all ant speeds reduced by 20%, Scouts & Brood by an extra 10%, Queen by 50%, Exploding Beetle slowed; Evolved Warriors now spawn up to 2 half-strength spectral clones per summoned Warrior.',
      'Massive Levels 6–8 (+60% larger area) & +50% tougher rocks on Levels 7–8, paired with dirty-rect / viewport rendering optimization for zero lag.',
      'Cosmic 100% Finale: clearing an entire map unveils a living animated cosmic-fractal backdrop beyond the indestructible artwork, with camera clamping to keep the artwork in frame.',
      'Redesigned organic Skill Tree icons & nodes, refined Guide Book with block zoom & ant wiggle hover animations, streamlined Main Menu, and Exit button.',
      'New secret Easter-egg achievements (including clicking the crawling ant in Credits & Main Menu), Full Game showcase button, and expanded 4-level Demo.',
      'Added special testing thanks to pintupagar in Credits.'
    ]
  }
];
