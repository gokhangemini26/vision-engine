import fs from 'fs'

export function generateManifest(intent: any, glbPath: string, manifestPath: string) {
  const stats = fs.statSync(glbPath)
  let existing = {}
  if (fs.existsSync(manifestPath)) {
    existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  }
  const manifest = {
    name: intent.slug || intent.name,
    type: intent.type,
    style: intent.style,
    material: intent.material,
    mood: intent.mood,
    quality: intent.quality,
    created_date: new Date().toISOString(),
    size_bytes: stats.size,
    ...existing
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
  return manifest
}
