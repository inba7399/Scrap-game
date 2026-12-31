@echo off
title Scrapyard Stampede server
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist dist\server.mjs call npm run build
start "" http://localhost:8787
echo Close this window to stop the game server.
node dist\server.mjs
pause
