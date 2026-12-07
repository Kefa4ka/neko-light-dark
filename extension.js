const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const light = require('./themes/neko-light.json');
const dark = require('./themes/neko-dark.json');

const START = '/* neko-art:start';
const END = '/* neko-art:end */';

// VS Code updates replace its own CSS and wipe the art, so on every start
// check that it is still there and put it back if it is not.
async function syncArt(context) {
  const version = context.extension.packageJSON.version;
  const target = path.join(vscode.env.appRoot, 'out', 'vs', 'workbench', 'workbench.desktop.main.css');
  try {
    const css = fs.readFileSync(target, 'utf8');
    const tag = `${START} v${version} */`;
    if (css.includes(tag)) return;

    const art = ['light', 'dark']
      .map((n) => fs.readFileSync(path.join(__dirname, 'media', `editor-art-${n}.css`), 'utf8'))
      .join('\n');
    const clean = css.replace(/\n?\/\* neko-art:start[\s\S]*?\/\* neko-art:end \*\/\n?/, '');
    const tmp = `${target}.neko.tmp`;
    fs.writeFileSync(tmp, `${clean}\n${tag}\n${art}\n${END}\n`);
    fs.renameSync(tmp, target);

    const pick = await vscode.window.showInformationMessage('Neko art is set. Reload to see it.', 'Reload');
    if (pick === 'Reload') vscode.commands.executeCommand('workbench.action.reloadWindow');
  } catch (e) {
    vscode.window.showWarningMessage(`Neko art not applied: ${e.message}`);
  }
}

function activate(context) {
  syncArt(context);
  fixIfNeko();
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('workbench.colorTheme')) fixIfNeko();
    }),
    vscode.commands.registerCommand('neko.applyLight', () => applyTheme(light)),
    vscode.commands.registerCommand('neko.applyDark', () => applyTheme(dark)),
  );
}

// Runs by itself whenever Neko Light or Neko Dark is picked, so no command is needed.
async function fixIfNeko() {
  const name = vscode.workspace.getConfiguration('workbench').get('colorTheme');
  const theme = [light, dark].find((t) => t.name === name);
  if (theme) await fixMasked(theme);
}

async function applyTheme(theme) {
  await fixMasked(theme);
  await vscode.workspace.getConfiguration('workbench').update('colorTheme', theme.name, vscode.ConfigurationTarget.Global);
}

async function fixMasked(theme) {
  const workbench = vscode.workspace.getConfiguration('workbench');
  const target = vscode.ConfigurationTarget.Global;
  const currentColors = workbench.get('colorCustomizations', {});
  const globalColors = workbench.inspect('colorCustomizations')?.globalValue ?? {};
  const themeScope = `[${theme.name}]`;
  const namedColors = currentColors[themeScope] ?? {};

  // User-wide overrides can mask the new theme. Scope those colors to this theme.
  const maskedColors = Object.fromEntries(
    Object.entries(theme.colors).filter(([id]) => id in currentColors && !(id in namedColors)),
  );
  if (Object.keys(maskedColors).length > 0) {
    await workbench.update('colorCustomizations', {
      ...globalColors,
      [themeScope]: { ...maskedColors, ...globalColors[themeScope] },
    }, target);
  }
}

module.exports = { activate };
