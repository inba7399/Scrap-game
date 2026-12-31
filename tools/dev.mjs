// Starts the game server and the web client together.
import { spawn } from 'node:child_process';
const run = (args) => spawn(process.execPath, args, { stdio: 'inherit' });
const kids = [run(['node_modules/tsx/dist/cli.mjs', 'watch', '--clear-screen=false', 'server/main.ts']), run(['node_modules/vite/bin/vite.js', '--host'])];
const stop = () => { kids.forEach((k) => k.kill()); process.exit(); };
kids.forEach((k) => k.on('exit', stop)); process.on('SIGINT', stop); process.on('SIGTERM', stop);
