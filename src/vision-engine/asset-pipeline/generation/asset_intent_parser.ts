import { ArtDirector } from '../../director/art_director';

export function parseIntent(prompt: string) {
  // Use the AI Art Director to generate the full cinematic scene intent
  const intent = ArtDirector.generateSceneIntent(prompt);
  
  // Format the slug for folder generation
  const slug = prompt.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase().replace(/-+/g, '-');
  
  return {
    name: slug,
    ...intent
  };
}

export const parseAssetIntent = parseIntent;
