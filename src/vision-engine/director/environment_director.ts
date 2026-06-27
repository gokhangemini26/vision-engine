import { EnvironmentIntent } from './scene_intent_schema';

export class EnvironmentDirector {
  static resolve(intent: EnvironmentIntent) {
    console.log(`[EnvironmentDirector] Resolving scene: ${intent.scene}, background: ${intent.background}`);
    
    let backgroundColor = '#000000';
    let fogDensity = 0.05;

    if (intent.scene.includes('park') || intent.background.includes('sky')) {
      backgroundColor = '#87CEEB';
      fogDensity = 0.01;
    } else if (intent.scene.includes('studio') || intent.atmosphere.includes('dark')) {
      backgroundColor = '#030303';
      fogDensity = 0.08;
    }

    return {
      backgroundColor,
      fogDensity,
      scene: intent.scene
    };
  }
}
