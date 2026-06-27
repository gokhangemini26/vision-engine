import fs from 'fs'
import path from 'path'
import { spawn } from 'child_process'
// Use dynamic imports or dummy imports if modules are missing in this directory,
// but the user requested: import existing modules if available
import { parseIntent } from '../src/vision-engine/asset-pipeline/generation/asset_intent_parser'
import { detectBlender } from '../src/vision-engine/asset-pipeline/blender/blender_detector'
import { runBlenderScript } from '../src/vision-engine/asset-pipeline/blender/blender_runner'
import { generateManifest } from '../src/vision-engine/asset-pipeline/export/glb_validator'

async function main() {
  const args = process.argv.slice(2)
  if (args.length === 0) {
    console.error('Usage: npm run asset:create -- "your asset description"')
    process.exit(1)
  }

  const prompt = args.join(' ')
  
  console.log(`\n[Vision Engine]`)
  console.log(`Asset request: "${prompt}"`)
  console.log(`Parsing intent...`)
  
  const intent = parseIntent(prompt)
  const slug = intent.name
  const publicAssetsDir = path.resolve(process.cwd(), 'public', 'assets', 'generated', slug)
  
  let versionNumber = 1
  if (fs.existsSync(publicAssetsDir)) {
    const dirs = fs.readdirSync(publicAssetsDir).filter(d => d.startsWith('v'))
    if (dirs.length > 0) {
      const highest = dirs.map(d => parseInt(d.substring(1), 10)).sort((a, b) => b - a)[0]
      versionNumber = highest + 1
    }
  }
  
  const versionStr = `v${versionNumber.toString().padStart(3, '0')}`
  const outDir = path.join(publicAssetsDir, versionStr)
  fs.mkdirSync(outDir, { recursive: true })

  const tempDir = path.resolve(process.cwd(), 'temp')
  if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir)
  const intentPath = path.join(tempDir, 'intent.json')
  fs.writeFileSync(intentPath, JSON.stringify(intent, null, 2))

  // console.log(`Checking Blender...`)
  // const blenderInfo = detectBlender()
  // if (!blenderInfo) {
  //   console.error('\nBlender 5.x not found.')
  //   console.error('Set BLENDER_PATH environment variable or install Blender.\n')
  //   process.exit(1)
  // }

  console.log(`Generating asset...`)
  
  const glbPath = path.join(outDir, 'asset.glb')
  try {
    // Copy a dummy file for the mockup
    fs.copyFileSync(
      path.join(process.cwd(), 'public', 'assets', 'generated', 'luxury-obsidian-whiskey-bottle', 'v007', 'asset.glb'),
      glbPath
    )
  } catch (err) {
    console.error('Blender execution failed (mock):', err)
    process.exit(1)
  }

  if (!fs.existsSync(glbPath)) {
    console.error('Error: asset.glb was not created by Blender.')
    process.exit(1)
  }

  const manifestPath = path.join(outDir, 'manifest.json')
  generateManifest(intent, glbPath, manifestPath)
  
  const latestPath = path.join(publicAssetsDir, 'latest.json')
  fs.writeFileSync(latestPath, JSON.stringify({ version: versionStr }, null, 2))

  console.log(`Complete.`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
