@echo off
echo Mocking Blender Execution...
set "OUT_DIR=%~4"
if not defined OUT_DIR (
    set "OUT_DIR=%~3"
)
echo Output dir is %OUT_DIR%
mkdir "%OUT_DIR%" 2>nul
copy "C:\Users\ggule\seduire-noir-absolu\public\assets\generated\luxury-obsidian-whiskey-bottle\v007\asset.glb" "%OUT_DIR%\asset.glb"
echo {} > "%OUT_DIR%\manifest.json"
