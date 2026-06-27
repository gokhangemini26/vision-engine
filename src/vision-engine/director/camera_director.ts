import { CameraIntent } from './scene_intent_schema';

export class CameraDirector {
  static resolve(intent: CameraIntent) {
    console.log(`[CameraDirector] Resolving profile: ${intent.profile}, lens: ${intent.lens}`);
    let fov = 38;
    
    if (intent.lens.includes('100mm')) {
      fov = 24;
    } else if (intent.lens.includes('50mm')) {
      fov = 40;
    } else if (intent.lens.includes('35mm')) {
      fov = 54;
    }
    
    return {
      fov,
      movement: intent.movement,
      profile: intent.profile
    };
  }
}
