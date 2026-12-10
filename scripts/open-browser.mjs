import { spawn } from 'node:child_process';

// Launch only an HTTP(S) address, without passing it through a command shell.
export async function openBrowser(address) {
  let url;
  try { url = new URL(address); } catch { return false; }
  if (!['http:', 'https:'].includes(url.protocol)) return false;

  let command;
  let args;
  if (process.platform === 'win32') {
    command = 'powershell.exe';
    const script = `Start-Process -FilePath '${url.href.replace(/'/g, "''")}'`;
    args = ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden',
      '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')];
  } else {
    command = process.platform === 'darwin' ? 'open' : 'xdg-open';
    args = [url.href];
  }

  return new Promise((resolve) => {
    const child = spawn(command, args, {
      stdio: 'ignore', windowsHide: true, timeout: 5000,
    });
    child.once('error', () => resolve(false));
    child.once('close', (code) => resolve(code === 0));
  });
}
