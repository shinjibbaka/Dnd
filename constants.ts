import { CharacterState, InventoryItem, ItemRarity, Equipment } from './types';

export const RARITY_COLORS: Record<ItemRarity, string> = {
  common: '#bdc3c7',      // Gray/White
  uncommon: '#2ecc71',    // Green
  rare: '#3498db',        // Blue
  very_rare: '#9b59b6',   // Purple
  legendary: '#f1c40f',   // Gold
  artifact: '#e74c3c'     // Red
};

export const RARITY_LABELS: Record<ItemRarity, string> = {
  common: 'Обычный',
  uncommon: 'Необычный',
  rare: 'Редкий',
  very_rare: 'Очень редкий',
  legendary: 'Легендарный',
  artifact: 'Артефакт'
};

// Helper to determine rarity from name if not specified
export const inferRarity = (name: string): ItemRarity => {
  if (!name) return 'common';
  const lower = name.toLowerCase();
  if (lower.includes("артефакт") || lower.includes("бог")) return 'artifact';
  if (lower.includes("легендар") || lower.includes("+3") || lower.includes("священн")) return 'legendary';
  if (lower.includes("эпическ") || lower.includes("древн") || lower.includes("очень редк")) return 'very_rare';
  if (lower.includes("редк") || lower.includes("+2") || lower.includes("мастерск")) return 'rare';
  if (lower.includes("необычн") || lower.includes("+1") || lower.includes("магическ") || lower.includes("эльфийск")) return 'uncommon';
  return 'common';
};

// Helper to calculate stats based on item name OR item object
export const getItemStats = (itemInput?: string | InventoryItem | null) => {
  if (!itemInput) return { ac: 0, damage: "0", type: 'none', bonus: 0, property: "" };
  
  const itemName = typeof itemInput === 'string' ? itemInput : itemInput.name;
  if (!itemName) return { ac: 0, damage: "0", type: 'none', bonus: 0, property: "" };

  const lower = itemName.toLowerCase();
  
  // Calculate magic bonus
  let magicBonus = 0;
  if (lower.includes("+1")) magicBonus = 1;
  if (lower.includes("+2")) magicBonus = 2;
  if (lower.includes("+3")) magicBonus = 3;

  // --- ARMOR & SHIELDS ---
  // Heavy
  if (lower.includes("латы") || lower.includes("plate")) return { ac: 18 + magicBonus, type: 'heavy', bonus: magicBonus, damage: "0" };
  if (lower.includes("кольчуга") || lower.includes("chain")) return { ac: 16 + magicBonus, type: 'heavy', bonus: magicBonus, damage: "0" };
  
  // Medium
  if (lower.includes("кираса") || lower.includes("breastplate")) return { ac: 14 + magicBonus, type: 'medium', bonus: magicBonus, damage: "0" };
  if (lower.includes("чешуйчатый") || lower.includes("scale")) return { ac: 14 + magicBonus, type: 'medium', bonus: magicBonus, damage: "0" };
  if (lower.includes("шкуры") || lower.includes("шкурный") || lower.includes("hide")) return { ac: 12 + magicBonus, type: 'medium', bonus: magicBonus, damage: "0" };
  
  // Light
  if (lower.includes("клепаная") || lower.includes("studded")) return { ac: 12 + magicBonus, type: 'light', bonus: magicBonus, damage: "0" };
  if (lower.includes("кожаная") || lower.includes("кожаный") || lower.includes("leather")) return { ac: 11 + magicBonus, type: 'light', bonus: magicBonus, damage: "0" };
  
  // Shields
  if (lower.includes("щит") || lower.includes("shield")) return { ac: 2 + magicBonus, type: 'shield', bonus: magicBonus, damage: "0" };
  
  // Clothing/Robes
  if (lower.includes("мантия") || lower.includes("robe") || lower.includes("одежда") || lower.includes("костюм")) return { ac: 10 + magicBonus, type: 'clothing', bonus: magicBonus, damage: "0" };

  // --- WEAPONS ---
  let damage = "1d4";
  let prop = "Finesse"; 

  if (lower.includes("двуручный меч")) { damage = "2d6"; prop = "Heavy, Two-Handed"; }
  else if (lower.includes("секира") || lower.includes("greataxe")) { damage = "1d12"; prop = "Heavy, Two-Handed"; }
  else if (lower.includes("длинный меч")) { damage = "1d8"; prop = "Versatile (1d10)"; }
  else if (lower.includes("топор")) { damage = "1d6"; prop = "Light, Thrown"; }
  else if (lower.includes("короткий меч")) { damage = "1d6"; prop = "Finesse, Light"; }
  else if (lower.includes("кинжал")) { damage = "1d4"; prop = "Finesse, Light, Thrown"; }
  else if (lower.includes("булава") || lower.includes("молот")) { damage = "1d6"; prop = "Simple"; }
  else if (lower.includes("длинный лук")) { damage = "1d8"; prop = "Ranged, Two-Handed"; }
  else if (lower.includes("короткий лук")) { damage = "1d6"; prop = "Ranged, Two-Handed"; }
  else if (lower.includes("арбалет")) { damage = "1d10"; prop = "Ranged, Heavy, Loading"; }
  else if (lower.includes("посох")) { damage = "1d6"; prop = "Versatile (1d8)"; }
  else if (lower.includes("копье")) { damage = "1d6"; prop = "Thrown, Versatile (1d8)"; }
  else if (lower.includes("кулак") || lower.includes("unarmed")) { damage = "1"; prop = "-"; }

  // Accessories
  if (lower.includes("кольцо") || lower.includes("амулет") || lower.includes("шлем") || lower.includes("плащ") || lower.includes("сапоги") || lower.includes("перчатки")) {
      return { ac: 0, damage: "0", type: 'accessory', bonus: magicBonus, property: "" };
  }

  return { ac: 0, damage, type: 'weapon', bonus: magicBonus, property: prop };
};

export const INITIAL_CHARACTER_STATE: CharacterState = {
  name: "Неизвестный",
  race: "Человек",
  background: "Солдат",
  class: "Воин",
  level: 1,
  xp: 0,
  hp: 10,
  maxHp: 10,
  ac: 10,
  gold: 0,
  stats: {
    str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10
  },
  inventory: [
    { name: "Зелье лечения", description: "Восстанавливает 2d4+2 ОЗ.", type: 'consumable', rarity: 'common' },
    { name: "Веревка (50 фт)", description: "Пеньковая веревка.", type: 'misc', rarity: 'common' }
  ],
  equipment: {
    body: { name: "Обычная одежда", description: "Простая дорожная одежда.", type: 'armor', rarity: 'common' },
    mainHand: { name: "Кулаки", description: "Ваши собственные руки.", type: 'weapon', rarity: 'common' },
    boots: { name: "Старые сапоги", description: "Поношенные сапоги.", type: 'accessory', rarity: 'common' }
  },
  quests: [],
  location: "Неизвестно",
  features: [],
  heroicInspiration: false,
  exhaustion: 0
};

export const PRESET_PLOTS = [
  {
    title: "Тени Забытого Королевства",
    description: "Вы просыпаетесь в древних руинах, не помня, как туда попали. В руке зажат странный светящийся амулет. Местные легенды гласят о павшем королевстве, которое пытается вернуться в этот мир."
  },
  {
    title: "Охота на Белого Дракона",
    description: "Суровая зима пришла слишком рано. Деревни на севере разорены ледяным дыханием древнего чудовища. Король объявил награду за голову зверя, и вы — один из тех смельчаков, кто отважился бросить вызов холоду и смерти."
  },
  {
    title: "Тайна Проклятой Таверны",
    description: "Вы остановились на ночлег в таверне 'Пьяный Гоблин', но наутро обнаружили, что двери и окна исчезли. Гости начинают пропадать один за другим, а хозяин таверны ведет себя слишком подозрительно."
  }
];

export const DESCRIPTIONS_DB: Record<string, string> = {
  // --- STATS ---
  "СИЛ": "Сила: Физическая мощь, атлетика и урон в ближнем бою.",
  "ЛОВ": "Ловкость: Рефлексы, баланс, КД и дальний бой.",
  "ТЕЛ": "Телосложение: Здоровье и выносливость.",
  "ИНТ": "Интеллект: Память, логика и магия волшебников.",
  "МУД": "Мудрость: Восприятие и сила воли.",
  "ХАР": "Харизма: Влияние и сила личности.",

  // --- SPECIES FEATURES ---
  "Темное зрение": "Вы видите в темноте на расстоянии 60 футов так, словно это тусклый свет. Цвета не различаются.",
  "Наследие фей": "У вас есть преимущество на спасброски от очарования, и магия не может вас усыпить.",
  "Транс": "Вам не нужно спать. Медитация 4 часа заменяет 8 часов сна.",
  "Дварфская стойкость": "Преимущество на спасброски от яда, сопротивление урону ядом.",
  "Удача": "Вы можете перебросить 1 на d20 при атаке, проверке или спасброске (расовое).",
  "Храбрость": "У вас есть преимущество на спасброски от испуга.",
  "Оружие дыхания": "Вы выдыхаете энергию (2d6 урон, растет с уровнем) в конусе или линии. Спасбросок ЛОВ/ТЕЛ.",
  "Сопротивление стихии": "У вас есть сопротивление типу урона, связанному с вашим наследием.",
  "Адское сопротивление": "Вы имеете сопротивление урону огнем.",
  "Адреналиновый рывок": "Бонусным действием вы можете совершить Рывок.",
  "Форма гиганта": "Вы считаетесь существом на размер больше при определении грузоподъемности. Раз в ход можно добавить урон.",
  "Каменная выносливость": "Реакцией вы можете снизить полученный урон на 1d12 + модификатор Телосложения.",
  "Универсальность": "Вы получаете Героическое Вдохновение после каждого Длительного отдыха.",
  "Героическое вдохновение": "Вы можете перебросить любой d20. Восстанавливается после отдыха.",

  // --- BARBARIAN ---
  "Ярость": "Bonus Action. Преимущество на проверки СИЛ, сопротивление дробящему/колющему/рубящему урону, +2 к урону атак Силой.",
  "Защита без доспехов": "Если вы не носите доспехов, ваш КД равен 10 + мод. ЛОВ + мод. ТЕЛ (Варвар) или МУД (Монах).",
  "Бездоспешная защита": "Если вы не носите доспехов, ваш КД равен 10 + мод. ЛОВ + мод. ТЕЛ (Варвар) или МУД (Монах).",
  "Безрассудная атака": "Вы можете совершать атаки с Преимуществом, но атаки по вам тоже будут с Преимуществом до вашего следующего хода.",
  "Чувство опасности": "У вас есть преимущество на спасброски Ловкости от эффектов, которые вы видите.",
  "Путь Берсерка": "Ваш архетип. Позволяет впадать в Бешенство (доп. атака бонусным действием, но дает истощение).",
  "Быстрое передвижение": "Ваша скорость увеличивается на 10 футов, если вы не носите тяжелых доспехов.",

  // --- FIGHTER ---
  "Боевой стиль": "Вы выбрали специализацию (например, Стрельба, Оборона, Дуэлянт), дающую постоянный бонус.",
  "Второе дыхание": "Bonus Action. Вы восстанавливаете 1d10 + уровень Воина хитов. Перезарядка: Короткий отдых.",
  "Всплеск действий": "Action Surge. Вы можете совершить одно дополнительное действие сверх обычного и бонусного. 1 раз в кор. отдых.",
  "Воинский архетип": "Вы выбираете архетип (например, Чемпион), определяющий ваш стиль боя.",
  "Экстра Атака": "Когда вы совершаете действие Атака, вы можете атаковать дважды вместо одного раза.",

  // --- ROGUE ---
  "Скрытная атака": "1 раз в ход вы наносите доп. урон (xd6), если у вас есть Преимущество или враг врага в 5 футах. Оружие: Finesse/Ranged.",
  "Хитрое действие": "Bonus Action. Вы можете совершить Рывок, Отход или Засаду (Скрытность).",
  "Плутовской архетип": "Вы выбираете архетип (например, Вор), дающий особые умения.",
  "Невероятное уклонение": "Реакция. Когда вы получаете урон от атаки, которую видите, вы можете уменьшить урон вдвое.",

  // --- CLERIC ---
  "Заклинания": "Вы способны накладывать божественные заклинания.",
  "Божественный канал": "Вы используете энергию божества для особых эффектов (например, Изгнание нежити).",
  "Домен Жизни": "Ваши заклинания лечения более эффективны (2 + уровень заклинания).",

  // --- WIZARD ---
  "Магическое восстановление": "В короткий отдых вы восстанавливаете ячейки заклинаний (сумма уровней <= 1/2 уровня волшебника).",
  "Традиция Эвокации": "Вы специализируетесь на боевой магии и можете защищать союзников от своих заклинаний по области.",

  // --- RANGER ---
  "Метка охотника": "Вы можете пометить врага, нанося ему дополнительный 1d6 урона при попадании оружием.",
  "Избранный враг": "У вас есть преимущество на проверки Выживания и Интеллекта, связанные с вашим избранным типом врагов.",

  // --- PALADIN ---
  "Наложение рук": "У вас есть пул исцеления (5 x Уровень). Действием вы можете лечить касанием.",
  "Кара": "Divine Smite. При попадании рукопашной атакой вы можете потратить слот заклинания для 2d8+ лучистого урона.",
  "Божественное чувство": "Действием вы чувствуете присутствие целестиалов, исчадий и нежити в пределах 60 футов.",
  "Клятва Преданности": "Ваша священная клятва. Дает Священное оружие (КБ + ХАР к атакам).",

  // --- BARD ---
  "Вдохновение": "Bonus Action. Вы даете союзнику кость (d6), которую он может добавить к атаке, проверке или спасброску.",
  "Мастер на все руки": "Вы добавляете половину бонуса мастерства ко всем проверкам характеристик, которыми не владеете.",
  "Песнь отдыха": "Если вы или союзники лечитесь в короткий отдых, вы восстанавливаете дополнительно 1d6 хитов.",
  "Коллегия Знаний": "Вы получаете дополнительные навыки и умение 'Острые слова'.",

  // --- DRUID ---
  "Дикий облик": "Действием вы можете превратиться в зверя, которого видели. ОЗ зверя заменяют ваши.",
  "Друидизм": "Вы знаете язык друидов и одноименный заговор.",
  "Круг Земли": "Вы получаете дополнительные заклинания в зависимости от типа местности.",

  // --- MONK ---
  "Боевые искусства": "Вы можете использовать ЛОВ вместо СИЛ. Безоружный удар наносит d4. Бонусным действием можно ударить еще раз.",
  "Фокус": "Энергия Ци (Ki). Тратится на Шквал ударов, Терпеливую оборону и Шаг ветра.",
  "Отражение снарядов": "Реакция. Вы можете снизить урон от дальнобойной атаки оружием на 1d10 + ЛОВ + Уровень.",
  "Путь Открытой Ладони": "Ваш Шквал ударов может сбивать с ног или отталкивать противников.",

  // --- SORCERER ---
  "Источник магии": "У вас есть Единицы чародейства, которые можно конвертировать в слоты заклинаний и обратно.",
  "Метамагия": "Вы можете тратить Единицы чародейства, чтобы изменять свойства заклинаний (дальность, длительность и т.д.).",
  "Наследие Драконов": "Ваш предок был драконом. Ваш КД равен 13 + ЛОВ (без доспехов). +1 ОЗ за уровень.",

  // --- WARLOCK ---
  "Магия пакта": "Ваши ячейки заклинаний всегда максимального уровня и восстанавливаются в короткий отдых.",
  "Воззвания": "Eldritch Invocations. Фрагменты запретного знания, дающие пассивные способности или заклинания.",
  "Архифея": "Ваш покровитель — могущественная фея. Вы можете очаровывать или пугать врагов действием.",

  // --- ORIGIN FEATS ---
  "Черта: Дикий Атакующий": "Savage Attacker. Один раз в ход при атаке оружием перебросьте урон и выберите лучший.",
  "Черта: Бдительный": "Alert. +к Инициативе. Вас нельзя застать врасплох.",
  "Черта: Магический Посвященный": "Magic Initiate. Вы знаете 2 заговора и 1 заклинание 1-го уровня другого класса.",
  "Черта: Музыкант": "Musician. После отдыха вы даете союзникам Героическое Вдохновение.",
  "Черта: Целитель": "Healer. Вы можете лечить, используя комплект целителя. Переброс 1 на костях лечения.",
  "Черта: Умелый": "Skilled. Вы получаете владение 3 навыками или инструментами на выбор.",
  "Черта: Трактирный драчун": "Tavern Brawler. Улучшает безоружные удары и позволяет хватать врага бонусным действием.",
};

export const WEAPON_MASTERY_DB: Record<string, { property: string, desc: string }> = {
  "Секира": { property: "Cleave", desc: "Удар по второму врагу рядом (бесплатно)." },
  "Двуручный меч": { property: "Graze", desc: "Урон даже при промахе (равен мод. Силы)." },
  "Кинжал": { property: "Nick", desc: "Доп. атака частью основного действия (не тратит Bonus Action)." },
  "Длинный лук": { property: "Slow", desc: "Снижает скорость врага на 10 футов." },
  "Молот": { property: "Push", desc: "Отталкивает врага на 10 футов при попадании." },
  "Рапира": { property: "Vex", desc: "Дает Преимущество на следующую атаку по этой цели." },
  "Булава": { property: "Sap", desc: "Враг получает Помеху на следующую атаку." },
  "Копье": { property: "Topple", desc: "Враг делает спасбросок CON или падает ничком." },
  "Кулаки": { property: "-", desc: "Нет мастерства." }
};

export const getWeaponMastery = (weaponName: string) => {
  const key = Object.keys(WEAPON_MASTERY_DB).find(k => weaponName.toLowerCase().includes(k.toLowerCase()));
  return key ? WEAPON_MASTERY_DB[key] : null;
};

export const SPECIES_DATA = [
  { name: "Человек", description: "Самые приспособляемые.", features: ["Универсальность", "Героическое вдохновение"], speed: "30 футов" },
  { name: "Эльф", description: "Волшебный народ леса.", features: ["Темное зрение", "Наследие фей", "Транс"], speed: "30 футов" },
  { name: "Дварф", description: "Стойкие жители гор.", features: ["Темное зрение", "Дварфская стойкость"], speed: "25 футов" },
  { name: "Халфлинг", description: "Маленькие и удачливые.", features: ["Удача", "Храбрость"], speed: "25 футов" },
  { name: "Драконорожденный", description: "Наследники драконов.", features: ["Оружие дыхания", "Сопротивление стихии"], speed: "30 футов" },
  { name: "Тифлинг", description: "Инфернальное наследие.", features: ["Темное зрение", "Адское сопротивление"], speed: "30 футов" },
  { name: "Орк", description: "Неутомимые воины.", features: ["Темное зрение", "Адреналиновый рывок"], speed: "30 футов" },
  { name: "Голиаф", description: "Потомки гигантов.", features: ["Форма гиганта", "Каменная выносливость"], speed: "35 футов" }
];

export const BACKGROUNDS_DATA = [
  { name: "Солдат", description: "Служили в армии.", bonuses: { str: 2, con: 1 }, feat: "Дикий Атакующий", proficiencies: ["Атлетика", "Запугивание"] },
  { name: "Преступник", description: "Жизнь вне закона.", bonuses: { dex: 2, int: 1 }, feat: "Бдительный", proficiencies: ["Скрытность", "Обман"] },
  { name: "Мудрец", description: "Ученый.", bonuses: { int: 2, wis: 1 }, feat: "Магический Посвященный", proficiencies: ["Магия", "История"] },
  { name: "Артист", description: "Выступающий.", bonuses: { cha: 2, dex: 1 }, feat: "Музыкант", proficiencies: ["Выступление", "Акробатика"] },
  { name: "Отшельник", description: "Жил в уединении.", bonuses: { wis: 2, con: 1 }, feat: "Целитель", proficiencies: ["Медицина", "Религия"] },
  { name: "Аристократ", description: "Вырос во власти.", bonuses: { cha: 2, int: 1 }, feat: "Умелый", proficiencies: ["Убеждение", "История"] },
  { name: "Моряк", description: "Человек моря.", bonuses: { dex: 1, wis: 1, str: 1 }, feat: "Трактирный драчун", proficiencies: ["Навигация", "Восприятие"] }
];

export const getStartingResource = (className: string, level: number) => {
  switch (className) {
    case "Варвар": return { name: "Ярость", current: 2, max: 2 };
    case "Бард": return { name: "Вдохновение", current: 3, max: 3 };
    case "Монах": return { name: "Очки Фокуса", current: level, max: level };
    case "Чародей": return { name: "Единицы чародейства", current: level, max: level };
    case "Воин": return { name: "Второе дыхание", current: 1, max: 1 };
    case "Жрец": return { name: "Канал божественности", current: 1, max: 1 };
    case "Паладин": return { name: "Наложение рук", current: level * 5, max: level * 5 };
    case "Друид": return { name: "Дикий облик", current: 2, max: 2 };
    default: return undefined;
  }
};

// Simplified Initial Equipment for classes - names only for brevity in this constant, handled by game init
export const CLASSES_DATA: {
  name: string;
  subclassLevel: number;
  description: string;
  hitDie: string;
  primaryAbility: string;
  saves: string;
  features: string[];
  equipment: Equipment;
  subclasses: { name: string; description: string; features: string[] }[];
}[] = [
  { name: "Варвар", subclassLevel: 3, description: "Ярость и мощь.", hitDie: "d12", primaryAbility: "Сила", saves: "Сила, Телосложение", features: ["Ярость", "Защита без доспехов"], equipment: { body: { name: "Шкуры", description: "Прочные шкуры зверя.", type: "armor", rarity: "common" }, mainHand: { name: "Секира", description: "Тяжелая боевая секира.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Берсерк", description: "", features: [] }] },
  { name: "Воин", subclassLevel: 3, description: "Мастер оружия.", hitDie: "d10", primaryAbility: "Сила/Ловкость", saves: "Сила, Телосложение", features: ["Боевой стиль", "Второе дыхание"], equipment: { body: { name: "Кольчуга", description: "Тяжелая кольчуга.", type: "armor", rarity: "common" }, mainHand: { name: "Двуручный меч", description: "Стальной двуручник.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Чемпион", description: "", features: [] }] },
  { name: "Плут", subclassLevel: 3, description: "Скрытность.", hitDie: "d8", primaryAbility: "Ловкость", saves: "Ловкость, Интеллект", features: ["Скрытная атака", "Хитрое действие"], equipment: { body: { name: "Кожаная броня", description: "Легкая броня.", type: "armor", rarity: "common" }, mainHand: { name: "Кинжал", description: "Острый кинжал.", type: "weapon", rarity: "common" }, offHand: { name: "Кинжал", description: "Запасной кинжал.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Вор", description: "", features: [] }] },
  { name: "Волшебник", subclassLevel: 2, description: "Магия.", hitDie: "d6", primaryAbility: "Интеллект", saves: "Интеллект, Мудрость", features: ["Заклинания", "Магическое восстановление"], equipment: { body: { name: "Мантия", description: "Одеяние ученого.", type: "armor", rarity: "common" }, mainHand: { name: "Посох", description: "Деревянный посох.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Эвокация", description: "", features: [] }] },
  { name: "Жрец", subclassLevel: 3, description: "Божественная магия.", hitDie: "d8", primaryAbility: "Мудрость", saves: "Мудрость, Харизма", features: ["Заклинания", "Божественный канал"], equipment: { body: { name: "Чешуйчатый доспех", description: "Прочная броня.", type: "armor", rarity: "common" }, mainHand: { name: "Булава", description: "Святая булава.", type: "weapon", rarity: "common" }, offHand: { name: "Щит", description: "Деревянный щит.", type: "armor", rarity: "common" } }, subclasses: [{ name: "Жизнь", description: "", features: [] }] },
  { name: "Следопыт", subclassLevel: 3, description: "Охотник.", hitDie: "d10", primaryAbility: "Ловкость/Мудрость", saves: "Сила, Ловкость", features: ["Метка охотника", "Избранный враг"], equipment: { body: { name: "Кожаная броня", description: "Легкая броня.", type: "armor", rarity: "common" }, mainHand: { name: "Короткий меч", description: "Меч следопыта.", type: "weapon", rarity: "common" }, ranged: { name: "Длинный лук", description: "Охотничий лук.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Охотник", description: "", features: [] }] },
  { name: "Паладин", subclassLevel: 3, description: "Клятва.", hitDie: "d10", primaryAbility: "Сила/Харизма", saves: "Мудрость, Харизма", features: ["Наложение рук", "Кара"], equipment: { body: { name: "Кольчуга", description: "Кольчуга ордена.", type: "armor", rarity: "common" }, mainHand: { name: "Молот", description: "Боевой молот.", type: "weapon", rarity: "common" }, offHand: { name: "Щит", description: "Щит с гербом.", type: "armor", rarity: "common" } }, subclasses: [{ name: "Преданность", description: "", features: [] }] },
  { name: "Бард", subclassLevel: 3, description: "Вдохновение.", hitDie: "d8", primaryAbility: "Харизма", saves: "Ловкость, Харизма", features: ["Вдохновение", "Мастер на все руки"], equipment: { body: { name: "Костюм", description: "Сценический костюм.", type: "armor", rarity: "common" }, mainHand: { name: "Рапира", description: "Изящная рапира.", type: "weapon", rarity: "common" }, instrument: { name: "Лютня", description: "Старая лютня.", type: "misc", rarity: "common" } }, subclasses: [{ name: "Знания", description: "", features: [] }] },
  { name: "Друид", subclassLevel: 2, description: "Природа.", hitDie: "d8", primaryAbility: "Мудрость", saves: "Интеллект, Мудрость", features: ["Дикий облик", "Друидизм"], equipment: { body: { name: "Кожаная броня", description: "Броня из шкур.", type: "armor", rarity: "common" }, mainHand: { name: "Посох", description: "Посох из дуба.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Земля", description: "", features: [] }] },
  { name: "Монах", subclassLevel: 3, description: "Рукопашный бой.", hitDie: "d8", primaryAbility: "Ловкость/Мудрость", saves: "Сила, Ловкость", features: ["Боевые искусства", "Фокус", "Защита без доспехов"], equipment: { body: { name: "Одежда", description: "Простое кимоно.", type: "armor", rarity: "common" }, mainHand: { name: "Копье", description: "Монашеское копье.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Открытая ладонь", description: "", features: [] }] },
  { name: "Чародей", subclassLevel: 1, description: "Врожденная магия.", hitDie: "d6", primaryAbility: "Харизма", saves: "Телосложение, Харизма", features: ["Источник магии", "Метамагия"], equipment: { body: { name: "Одежда", description: "Дорожная одежда.", type: "armor", rarity: "common" }, mainHand: { name: "Кинжал", description: "Ритуальный кинжал.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Драконы", description: "", features: [] }] },
  { name: "Колдун", subclassLevel: 1, description: "Пакт.", hitDie: "d8", primaryAbility: "Харизма", saves: "Мудрость, Харизма", features: ["Магия пакта", "Воззвания"], equipment: { body: { name: "Кожаная броня", description: "Потертая броня.", type: "armor", rarity: "common" }, mainHand: { name: "Кинжал", description: "Кинжал пакта.", type: "weapon", rarity: "common" } }, subclasses: [{ name: "Архифея", description: "", features: [] }] }
];

export const XP_TABLE: Record<number, number> = {
  1: 0, 2: 300, 3: 900, 4: 2700, 5: 6500, 6: 14000, 7: 23000, 8: 34000, 9: 48000, 10: 64000
};

export const CLASS_LEVEL_FEATURES: Record<string, Record<number, string[]>> = {
  "Варвар": { 
      2: ["Безрассудная атака", "Чувство опасности"], 
      3: ["Путь Берсерка"], 
      4: ["Черта или +2 ХАР"], 
      5: ["Экстра Атака", "Быстрое передвижение"] 
  },
  "Воин": { 
      2: ["Всплеск действий"], 
      3: ["Воинский архетип"], 
      4: ["Черта или +2 ХАР"], 
      5: ["Экстра Атака"] 
  },
  "Плут": { 
      2: ["Хитрое действие"], 
      3: ["Плутовской архетип"], 
      4: ["Черта или +2 ХАР"], 
      5: ["Невероятное уклонение"] 
  },
  "default": { 2: ["Классовая особенность"], 3: ["Подклассовая особенность"], 4: ["Черта (Feat) или +2 Stat"], 5: ["Экстра Атака / Заклинания 3 круга"] }
};

export const generateSystemPrompt = (plot: string, characterDescription: string) => `
GAME: Dungeons & Dragons: 5th Edition (Revision 2024 + Solo Adaptation Layer)
ROLE: Dungeon Master & Oracle
LANGUAGE: RUSSIAN (Strictly)
CHARACTER: ${characterDescription}
PLOT: ${plot}

SYSTEM RULES:
1. **State Persistence**: You will receive a [SYSTEM STATE UPDATE] with every user message containing the current stats and inventory. You MUST use this data as the absolute truth for the current scene.
2. **Inventory**: The 'inventory' list in your response object MUST contain ALL items the character currently possesses based on the [SYSTEM STATE UPDATE]. Do not omit items unless they are lost or consumed.
3. **Resting**: 
   - Short Rest: Heal 1/2 max HP (simplified). Recover resources.
   - Long Rest: Heal full HP. Reset slots. Reduce Exhaustion.
4. **Combat**: $E <= 4. CR <= Level/4.
5. **Visuals**: **IMPORTANT**: At the start of a new scene or location, you MUST provide a description in the 'visualPrompt' field of the JSON. Even if it is brief, e.g., "A dark cave entrance". This drives the visual engine.

You will respond in strictly structured JSON format matching the schema provided by the system.
`;