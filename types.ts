
export interface CharacterStats {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'very_rare' | 'legendary' | 'artifact';

export interface InventoryItem {
  name: string;
  description: string;
  type?: 'weapon' | 'armor' | 'accessory' | 'consumable' | 'misc';
  slot?: keyof Equipment; // Helper to know where it goes
  rarity?: ItemRarity;
}

// BG3 Style Equipment Slots - Now stores FULL ITEMS to preserve metadata
export interface Equipment {
  head?: InventoryItem;
  cloak?: InventoryItem;
  body?: InventoryItem;
  gloves?: InventoryItem;
  boots?: InventoryItem;
  
  amulet?: InventoryItem;
  ring1?: InventoryItem;
  ring2?: InventoryItem;
  instrument?: InventoryItem;
  
  mainHand?: InventoryItem;
  offHand?: InventoryItem; // Shield or dual wield
  ranged?: InventoryItem;
}

export interface CharacterState {
  name: string;
  class: string;
  subclass?: string;
  race: string;
  background: string;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  ac: number;
  gold: number;
  stats: CharacterStats;
  inventory: InventoryItem[];
  equipment: Equipment;
  quests: string[];
  location: string;
  features: string[];
  heroicInspiration: boolean;
  exhaustion: number;
  originFeat?: string;
  classResource?: {
    name: string;
    current: number;
    max: number;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
}

export type GamePhase = 'START' | 'PLOT_SELECTION' | 'CHARACTER_CREATION' | 'GAME';

// --- COMBAT TYPES ---

export interface Enemy {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  ac: number;
  initiative: number;
  attacks: {
      name: string;
      bonus: number;
      damage: string; // e.g. "1d6+2"
  }[];
  isDead: boolean;
}

export type CombatStep = 'INITIATIVE' | 'PLAYER_ACTION_SELECT' | 'PLAYER_ROLL_ATTACK' | 'PLAYER_ROLL_DAMAGE' | 'ENEMY_TURN_RESOLVE' | 'VICTORY' | 'DEFEAT';

export interface CombatState {
  isActive: boolean;
  enemies: Enemy[];
  step: CombatStep;
  round: number;
  log: string[]; // Combat log messages
  currentEnemyId?: string | null; // Target
  lastRoll?: number; // Store last roll for context
  lastDamage?: number;
}

export interface GameState {
  character: CharacterState;
  messages: ChatMessage[];
  isLoading: boolean;
  gameStarted: boolean;
  availableActions: string[];
  phase: GamePhase;
  selectedPlot: string;
  currentAsciiArt?: string; 
  combat: CombatState; // Added combat state
}

export interface AIResponseParsed {
  narrative: string;
  actions: string[];
  stateUpdate?: Partial<CharacterState>;
  visualPrompt?: string; 
  combatEncounter?: { // Optional: AI triggers combat with this
      enemies: {
          name: string;
          hp: number;
          ac: number;
          attackName: string;
          attackBonus: number;
          damageString: string;
      }[];
  };
}
