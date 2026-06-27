import { SceneIntent } from './scene_intent_schema';

export class ArtDirector {
  static generateSceneIntent(prompt: string): SceneIntent {
    const p = prompt.toLowerCase();
    const slug = prompt.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase().replace(/-+/g, '-');
    
    // Mock LLM parsing logic
    if (p.includes('ice cream') || p.includes('colorful')) {
      return {
        name: slug,
        asset: {
          category: 'food',
          type: 'ice_cream',
          generator: 'create_ice_cream',
          materials: ['cream', 'waffle', 'sprinkles']
        },
        camera: {
          profile: 'food_commercial',
          fov: 35,
          movement: 'playful'
        },
        lighting: {
          style: 'daylight',
          key: 'soft_sun',
          mood: 'happy'
        },
        environment: {
          background: 'park',
          sky: 'white_clouds',
          atmosphere: 'summer'
        },
        typography: {
          headline: 'SWEET SUMMER',
          subtitle: 'RAINBOW ICE CREAM'
        }
      };
    }

    // Default fallback to luxury whiskey
    return {
      name: slug,
      asset: {
        category: 'spirits',
        type: 'bottle',
        generator: 'create_bottle',
        materials: ['glass', 'gold', 'foil']
      },
      camera: {
        profile: 'macro_product',
        fov: 24,
        movement: 'slow_dolly'
      },
      lighting: {
        style: 'dark_studio',
        key: 'warm_amber',
        mood: 'mystery'
      },
      environment: {
        background: 'studio',
        sky: 'void',
        atmosphere: 'dark'
      },
      typography: {
        headline: 'OBSIDIAN',
        subtitle: 'AGED SPIRIT'
      }
    };
  }

  static direct(prompt: string) {
    console.log(`[ArtDirector] Analyzing brief: "${prompt}"`);
    return this.generateSceneIntent(prompt);
  }
}
