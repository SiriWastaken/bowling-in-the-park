// Runs the typecheck, lint and unit tests side by side and fails if any of them does.
import { spawn } from 'node:child_process';

const run = (script) =>
  new Promise((done) => {
    spawn(`npm run --silent ${script}`, { stdio: 'inherit', shell: true }).on('exit', done);
  });

const codes = await Promise.all(['typecheck', 'lint', 'test'].map(run));
process.exitCode = codes.every((code) => code === 0) ? 0 : 1;
