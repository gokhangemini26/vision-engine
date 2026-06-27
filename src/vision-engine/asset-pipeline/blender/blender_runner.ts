import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'

export async function runBlenderScript(scriptPath: string, args: string[] = []): Promise<void> {
  const blenderPath = process.env.BLENDER_PATH || 'blender'
  
  return new Promise((resolve, reject) => {
    console.log("Starting clean Blender factory session")
    const processArgs = ['--factory-startup', '--background', '--python', scriptPath, '--', ...args]
    const child = spawn(blenderPath, processArgs, { stdio: 'pipe' })
    
    let outputLog = ''
    
    child.stdout.on('data', (data) => {
      process.stdout.write(data)
      outputLog += data.toString()
    })
    
    child.stderr.on('data', (data) => {
      process.stderr.write(data)
      outputLog += data.toString()
    })

    child.on('close', (code) => {
      const outDir = args[1]
      const glbPath = path.join(outDir, 'asset.glb')
      
      let failReason = ''
      
      if (code !== 0) {
        failReason = `Blender process exited with code ${code}.`
      } else if (!fs.existsSync(glbPath)) {
        failReason = `asset.glb was not created at ${glbPath}`
      } else {
        const stats = fs.statSync(glbPath)
        if (stats.size < 10240) {
          failReason = `asset.glb is less than 10KB (Size: ${stats.size} bytes), export failed.`
        }
      }

      if (failReason) {
        console.error(`\n[Blender Pipeline Error]: ${failReason}`)
        console.error(`\n--- BLENDER OUTPUT ---`)
        console.error(outputLog)
        console.error(`----------------------\n`)
        reject(new Error(failReason))
      } else {
        resolve()
      }
    })
  })
}

export const runBlender = runBlenderScript;
