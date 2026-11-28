import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const [, , tool, ...extraArgs] = process.argv;

if (tool !== 'vite' && tool !== 'vitest') {
  console.error('Usage: node scripts/with-clean-root.mjs <vite|vitest> [...args]');
  process.exit(1);
}

const binRelative =
  tool === 'vite'
    ? join('node_modules', 'vite', 'bin', 'vite.js')
    : join('node_modules', 'vitest', 'vitest.mjs');

function findFreeDriveLetter() {
  for (const code of 'ZYXWVUTSRQPONM') {
    const drive = `${code}:`;
    if (!existsSync(`${drive}\\`)) {
      return drive;
    }
  }
  return null;
}

const cwd = process.cwd();
const needsCleanRoot = process.platform === 'win32' && cwd.includes('#');

if (!needsCleanRoot) {
  const child = spawn(process.execPath, [binRelative, ...extraArgs], {
    cwd,
    stdio: 'inherit',
  });
  child.on('exit', (code) => process.exit(code ?? 0));
} else {
  const folderName = basename(cwd);
  const parentDir = dirname(cwd);
  const drive = findFreeDriveLetter();

  if (!drive || folderName.includes('#')) {
    console.warn(
      'Workspace path contains "#" and could not be mapped cleanly; running directly.',
    );
    const child = spawn(process.execPath, [binRelative, ...extraArgs], {
      cwd,
      stdio: 'inherit',
    });
    child.on('exit', (code) => process.exit(code ?? 0));
  } else {
    execFileSync('subst', [drive, parentDir], { stdio: 'ignore' });
    const cleanRoot = `${drive}/${folderName}`;
    const cleanCwd = `${drive}\\${folderName}`;

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      try {
        execFileSync('subst', [drive, '/D'], { stdio: 'ignore' });
      } catch {
        // Ignore cleanup errors if drive already unmounted
      }
    };

    const hasRootArg = extraArgs.some((arg) => arg === '--root' || arg.startsWith('--root='));
    const toolArgs =
      tool === 'vitest'
        ? hasRootArg
          ? extraArgs
          : [...extraArgs, '--root', cleanRoot]
        : [cleanRoot, ...extraArgs];

    const child = spawn(process.execPath, [binRelative, ...toolArgs], {
      cwd: cleanCwd,
      stdio: 'inherit',
    });

    const forwardSignal = (signal) => {
      if (!child.killed) {
        child.kill(signal);
      }
    };

    process.on('SIGINT', () => forwardSignal('SIGINT'));
    process.on('SIGTERM', () => forwardSignal('SIGTERM'));
    process.on('exit', cleanup);

    child.on('exit', (code) => {
      cleanup();
      process.exit(code ?? 0);
    });
  }
}
