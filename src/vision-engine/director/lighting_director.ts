import { LightingIntent } from './scene_intent_schema';

export class LightingDirector {
  static resolve(intent: LightingIntent) {
    console.log(`[LightingDirector] Resolving type: ${intent.type}, mood: ${intent.mood}`);
    
    let keyColor = '#ffffff';
    let rimColor = '#ffffff';
    let fillIntensity = 0.5;

    if (intent.type === 'dark_studio' || intent.mood === 'mystery') {
      keyColor = '#fff1d6';
      rimColor = '#bcd2ff';
      fillIntensity = 0.1;
    } else if (intent.type === 'daylight' || intent.mood === 'happy') {
      keyColor = '#fffff0';
      rimColor = '#ffeaa7';
      fillIntensity = 0.8;
    }

    return {
      keyColor,
      rimColor,
      fillIntensity,
      type: intent.type
    };
  }
}
