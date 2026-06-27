import fs from 'fs'

export function detectBlender(): { path: string, version: string } | null {
  if (process.env.BLENDER_PATH && fs.existsSync(process.env.BLENDER_PATH)) {
    return { path: process.env.BLENDER_PATH, version: '5.x (Env)' }
  }
  return null
}
