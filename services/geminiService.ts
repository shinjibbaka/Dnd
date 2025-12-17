import { GoogleGenAI, Chat, GenerateContentResponse, Schema, Type, Content, Part } from "@google/genai";
import { generateSystemPrompt } from '../constants';
import { AIResponseParsed, CharacterState, Equipment, InventoryItem, ChatMessage } from '../types';

let chatSession: Chat | null = null;
let currentSystemInstruction: string = "";

const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable is not set");
  }
  return new GoogleGenAI({ apiKey });
};

// --- SCHEMA DEFINITION FOR STRUCTURED OUTPUT ---

const INVENTORY_ITEM_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    description: { type: Type.STRING },
    type: { type: Type.STRING },
    rarity: { type: Type.STRING },
  },
  required: ["name"]
};

const GAME_STATE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    hp: { type: Type.INTEGER },
    maxHp: { type: Type.INTEGER },
    gold: { type: Type.INTEGER },
    xp: { type: Type.INTEGER },
    location: { type: Type.STRING },
    inventory: { 
      type: Type.ARRAY, 
      items: INVENTORY_ITEM_SCHEMA 
    },
    quests: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING } 
    },
    equipment: { 
      type: Type.OBJECT,
      properties: {
        head: { type: Type.STRING },
        body: { type: Type.STRING },
        mainHand: { type: Type.STRING },
        offHand: { type: Type.STRING },
        ranged: { type: Type.STRING },
        boots: { type: Type.STRING },
        gloves: { type: Type.STRING },
        cloak: { type: Type.STRING },
        amulet: { type: Type.STRING },
        ring1: { type: Type.STRING },
        ring2: { type: Type.STRING },
        instrument: { type: Type.STRING },
      }
    },
    features: { type: Type.ARRAY, items: { type: Type.STRING } },
    heroicInspiration: { type: Type.BOOLEAN },
    exhaustion: { type: Type.INTEGER },
    classResource: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        current: { type: Type.INTEGER },
        max: { type: Type.INTEGER }
      }
    }
  }
};

// New Combat Schema
const COMBAT_ENCOUNTER_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        enemies: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING },
                    hp: { type: Type.INTEGER },
                    ac: { type: Type.INTEGER },
                    attackName: { type: Type.STRING },
                    attackBonus: { type: Type.INTEGER },
                    damageString: { type: Type.STRING, description: "e.g. 1d6+2" }
                },
                required: ["name", "hp", "ac", "attackName", "attackBonus", "damageString"]
            }
        }
    },
    required: ["enemies"]
};

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    narrative: { type: Type.STRING, description: "The storytelling part of the response in Russian. Use Markdown (bold, italic) for emphasis." },
    actions: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of 4 possible actions for the user." 
    },
    gameState: GAME_STATE_SCHEMA,
    visualPrompt: { type: Type.STRING, description: "Optional English description of the environment. Only include if location changes." },
    combatEncounter: COMBAT_ENCOUNTER_SCHEMA // Optional field to trigger combat
  },
  required: ["narrative", "actions", "gameState"]
};

const ASCII_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        art: { type: Type.STRING, description: "The raw ASCII art string." }
    },
    required: ["art"]
};

const NARRATIVE_ONLY_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        text: { type: Type.STRING, description: "Short vivid description of the action (1-2 sentences)." }
    },
    required: ["text"]
};

// --- HELPER FUNCTIONS ---

const getCharacterContext = (char: CharacterState): string => {
    const eq = Object.entries(char.equipment)
        .filter(([_, v]) => v) // only equipped
        .map(([k, v]) => `${k}: ${v?.name}`)
        .join(", ");
    
    const inv = char.inventory.map(i => i.name).join(", ");
    
    return `
[SYSTEM STATE UPDATE - DO NOT IGNORE]
Name: ${char.name} (${char.race} ${char.class} Lvl ${char.level})
HP: ${char.hp}/${char.maxHp} | AC: ${char.ac} | Gold: ${char.gold}
Stats: Str${char.stats.str} Dex${char.stats.dex} Con${char.stats.con} Int${char.stats.int} Wis${char.stats.wis} Cha${char.stats.cha}
Equipped: ${eq || "Nothing"}
Backpack: ${inv || "Empty"}
Active Quests: ${char.quests.join(", ") || "None"}
Location: ${char.location}
Remember: You are the Dungeon Master. Use this current state to determine the outcome.
`;
};

// Re-creates the prompt logic to restore system instructions
const setupContext = (character: CharacterState, plot: string) => {
  const mainHandName = character.equipment.mainHand?.name || "Unarmed";
  const bodyName = character.equipment.body?.name || "Clothes";
  const inventoryList = character.inventory.length > 0 
    ? character.inventory.map(i => i.name).join(", ") 
    : "Empty";

  const charDesc = `${character.name}, a level ${character.level} ${character.race} ${character.class}. 
  Stats: STR ${character.stats.str}, DEX ${character.stats.dex}, CON ${character.stats.con}, INT ${character.stats.int}, WIS ${character.stats.wis}, CHA ${character.stats.cha}. 
  Equipment: ${mainHandName}, ${bodyName}.
  Inventory: ${inventoryList}.`;
  
  return generateSystemPrompt(plot, charDesc);
}

// --- ASCII ART GENERATION ---

export const generateAsciiArt = async (prompt: string): Promise<string | null> => {
  if (!prompt) return null;
  const ai = getAIClient();
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { 
        parts: [{ 
          text: `Create a widescreen ASCII art landscape for: "${prompt}".
          Technical Rules:
          1. Width: exactly 100 characters.
          2. Height: exactly 35 lines.
          3. Use block characters (@, #, %, 8, W) for dark masses/ground.
          4. Use light characters (., :, -, ~, ') for sky/shading.
          5. NO TEXT LABELS.` 
        }] 
      },
      config: {
          responseMimeType: 'application/json',
          responseSchema: ASCII_SCHEMA
      }
    });

    const json = JSON.parse(response.text || "{}");
    return json.art || null;

  } catch (error) {
    console.warn("ASCII generation failed:", error);
    return null;
  }
};


// --- MAIN FUNCTIONS ---

export const initializeGame = async (character: CharacterState, plot: string): Promise<AIResponseParsed> => {
  const ai = getAIClient();
  currentSystemInstruction = setupContext(character, plot);

  chatSession = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: currentSystemInstruction,
      temperature: 0.9,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA
    },
  });

  const message = "Начни приключение. Опиши стартовую сцену. Если ситуация опасная, начни БОЙ (Combat Encounter).";
  
  try {
    const response: GenerateContentResponse = await chatSession.sendMessage({ message });
    return parseAIResponse(response.text || "", character);
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      narrative: "Связь с астральным планом (API) прервана. Проверьте настройки.",
      actions: [],
    };
  }
};

export const restoreSession = async (
  historyMessages: ChatMessage[], 
  character: CharacterState, 
  plot: string
): Promise<void> => {
  const ai = getAIClient();
  currentSystemInstruction = setupContext(character, plot);

  const history: Content[] = historyMessages.map(msg => {
    const role = msg.role === 'model' ? 'model' : 'user';
    return {
      role: role,
      parts: [{ text: msg.text }] as Part[]
    };
  });

  chatSession = ai.chats.create({
    model: 'gemini-2.5-flash',
    history: history,
    config: {
      systemInstruction: currentSystemInstruction,
      temperature: 0.9,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA
    },
  });
};

export const sendAction = async (actionText: string, currentCharacter: CharacterState): Promise<AIResponseParsed> => {
  if (!chatSession) {
    throw new Error("Game session not initialized");
  }

  const stateContext = getCharacterContext(currentCharacter);
  const fullPrompt = `${stateContext}\n\nPLAYER ACTION: "${actionText}"\n\nIf the player initiates combat or is attacked, return a 'combatEncounter' object with enemy stats.`;

  try {
    const response: GenerateContentResponse = await chatSession.sendMessage({ message: fullPrompt });
    return parseAIResponse(response.text || "", currentCharacter);
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      narrative: "Мастер задумался слишком глубоко и потерял нить (API Error). Попробуйте снова.",
      actions: ["Ждать пока Мастер очнется"],
    };
  }
};

// --- LIGHTWEIGHT COMBAT NARRATION ---

export const generateCombatNarrative = async (
    context: string,
    actionType: 'INITIATIVE' | 'ATTACK' | 'DAMAGE' | 'ENEMY_ATTACK',
    actor: string,
    target: string,
    roll: number,
    resultDetail: string // e.g., "Hit AC 15", "Crit", "Miss", "Damage 5"
): Promise<string> => {
    const ai = getAIClient();
    
    let prompt = `Roleplay a short, vivid D&D combat description (1-2 sentences) in Russian.
    Context: ${context}.
    Actor: ${actor}. Target: ${target}.
    Action Type: ${actionType}.
    Roll/Value: ${roll}.
    Outcome: ${resultDetail}.
    
    Output strictly JSON { "text": "..." }`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: prompt }] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: NARRATIVE_ONLY_SCHEMA
            }
        });
        const json = JSON.parse(response.text || "{}");
        return json.text || "Мастер молча кивает.";
    } catch (e) {
        return `[${actionType}]: ${actor} совершает действие (Roll ${roll}).`;
    }
};

// --- PARSING & RECONCILIATION ---

const normalizeEquipmentUpdate = (eq: any): Equipment => {
    const newEq: any = {};
    if (!eq) return newEq;
    
    for (const [key, value] of Object.entries(eq)) {
        if (typeof value === 'string') {
            newEq[key] = { name: value, description: "Экипировано.", type: 'misc', rarity: 'common' } as InventoryItem;
        } else if (typeof value === 'object' && value !== null) {
            newEq[key] = value;
        }
    }
    return newEq;
};

const reconcileInventory = (aiInventory: any[], currentInventory: InventoryItem[]): InventoryItem[] => {
    if (!Array.isArray(aiInventory)) return currentInventory;
    
    return aiInventory.map(aiItem => {
        let name = "";
        let description = "";
        let type = "misc";
        
        if (typeof aiItem === 'string') {
            name = aiItem;
        } else if (typeof aiItem === 'object' && aiItem !== null) {
            name = aiItem.name;
            description = aiItem.description;
            type = aiItem.type || "misc";
        }

        if (!name) return null;

        const existingItem = currentInventory.find(i => 
            i.name.toLowerCase() === name.toLowerCase() || 
            (name.length > 5 && i.name.toLowerCase().includes(name.toLowerCase()))
        );

        if (existingItem) {
            return existingItem;
        }

        return {
            name: name,
            description: description || "Найденный предмет.",
            type: (type as any) || 'misc',
            rarity: 'common'
        } as InventoryItem;

    }).filter(i => i !== null) as InventoryItem[];
};

const parseAIResponse = (jsonText: string, currentCharacter: CharacterState): AIResponseParsed => {
  try {
    const parsed = JSON.parse(jsonText);
    
    const narrative = parsed.narrative || "Мастер молчит...";
    const actions = parsed.actions || [];
    const rawUpdate = parsed.gameState || {};
    const visualPrompt = parsed.visualPrompt || undefined;
    const combatEncounter = parsed.combatEncounter || undefined;

    if (rawUpdate.equipment) {
        rawUpdate.equipment = normalizeEquipmentUpdate(rawUpdate.equipment);
    }

    if (rawUpdate.inventory) {
        rawUpdate.inventory = reconcileInventory(rawUpdate.inventory, currentCharacter.inventory);
    }

    return {
      narrative: narrative,
      actions: actions,
      stateUpdate: rawUpdate,
      visualPrompt: visualPrompt,
      combatEncounter: combatEncounter
    };
  } catch (e) {
    console.error("Failed to parse AI response", e);
    return {
      narrative: "Мастер запнулся... (Ошибка обработки ответа)",
      actions: ["Попробовать еще раз"],
    };
  }
};