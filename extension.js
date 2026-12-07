const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const art = require('./art');

const lightTheme = require('./themes/neko-light.json');
const darkTheme = require('./themes/neko-dark.json');

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('neko.applyLight', () => applyTheme(lightTheme)),
    vscode.commands.registerCommand('neko.applyDark', () => applyTheme(darkTheme)),
    vscode.commands.registerCommand('neko.enableArt', () => enableArt(context, false)),
    vscode.commands.registerCommand('neko.disableArt', () => disableArt(context)),
  );
  checkArtSurvived(context);
}

// Switches to the theme. If the user has global colorCustomizations that would mask
// the theme's colors, those colors are scoped to this theme so it actually shows up.
async function applyTheme(theme) {
  const workbench = vscode.workspace.getConfiguration('workbench');
  const target = vscode.ConfigurationTarget.Global;
  const currentColors = workbench.get('colorCustomizations', {});
  const globalColors = workbench.inspect('colorCustomizations')?.globalValue ?? {};
  const themeScope = `[${theme.name}]`;
  const namedColors = currentColors[themeScope] ?? {};

  const maskedColors = Object.fromEntries(
    Object.entries(theme.colors).filter(([id]) => id in currentColors && !(id in namedColors)),
  );
  if (Object.keys(maskedColors).length > 0) {
    await workbench.update('colorCustomizations', {
      ...globalColors,
      [themeScope]: { ...maskedColors, ...globalColors[themeScope] },
    }, target);
  }

  await workbench.update('colorTheme', theme.name, target);
}

// ---- Artwork -------------------------------------------------------------
// VS Code themes can't draw images in the editor, so the artwork is a CSS block that is
// added to (and can be removed from) VS Code's own workbench.desktop.main.css.

function workbenchCss() {
  return path.join(vscode.env.appRoot, 'out', 'vs', 'workbench', 'workbench.desktop.main.css');
}

function explain(err, file) {
  if (err && (err.code === 'EACCES' || err.code === 'EPERM')) {
    return `VS Code can't write to its own files (${file}). Run VS Code as administrator once, or use a per-user VS Code install.`;
  }
  if (err && err.code === 'ENOENT') {
    return `Couldn't find ${file}. This VS Code version may keep its CSS somewhere else.`;
  }
  return `Artwork change failed: ${err && err.message ? err.message : err}`;
}

async function offerReload(text) {
  const pick = await vscode.window.showInformationMessage(text, 'Reload Window');
  if (pick === 'Reload Window') {
    await vscode.commands.executeCommand('workbench.action.reloadWindow');
  }
}

async function enableArt(context, skipConfirm) {
  if (vscode.env.uiKind !== vscode.UIKind.Desktop) {
    vscode.window.showErrorMessage('Neko artwork only works in the desktop version of VS Code.');
    return;
  }
  if (!skipConfirm) {
    const pick = await vscode.window.showWarningMessage(
      'Neko artwork works by adding a block of CSS to VS Code\u2019s own workbench.desktop.main.css. ' +
        'VS Code may then show an \u201cinstallation appears to be corrupt\u201d notice (it\u2019s safe to dismiss), ' +
        'and the art disappears after VS Code updates \u2014 just run this command again. ' +
        'Undo any time with \u201cNeko: Disable Artwork\u201d.',
      { modal: true },
      'Enable',
    );
    if (pick !== 'Enable') return;
  }
  const file = workbenchCss();
  try {
    const css = await fs.promises.readFile(file, 'utf8');
    const backup = file + '.neko-backup';
    if (!art.hasBlock(css) && !fs.existsSync(backup)) {
      await fs.promises.writeFile(backup, css, 'utf8');
    }
    const block = art.buildBlock(path.join(context.extensionPath, 'media'));
    await fs.promises.writeFile(file, art.injectBlock(css, block), 'utf8');
    await context.globalState.update('artEnabled', true);
    await offerReload('Neko artwork enabled. Reload the window to see it.');
  } catch (err) {
    vscode.window.showErrorMessage(explain(err, file));
  }
}

async function disableArt(context) {
  const file = workbenchCss();
  try {
    const css = await fs.promises.readFile(file, 'utf8');
    if (art.hasBlock(css)) {
      await fs.promises.writeFile(file, art.stripBlock(css), 'utf8');
    }
    await context.globalState.update('artEnabled', false);
    await offerReload('Neko artwork removed. Reload the window to finish.');
  } catch (err) {
    vscode.window.showErrorMessage(explain(err, file));
  }
}

// A VS Code update replaces workbench.desktop.main.css and drops the block. Tell the user once.
async function checkArtSurvived(context) {
  try {
    if (vscode.env.uiKind !== vscode.UIKind.Desktop) return;
    if (!context.globalState.get('artEnabled', false)) return;
    const css = await fs.promises.readFile(workbenchCss(), 'utf8');
    if (art.hasBlock(css)) return;
    const pick = await vscode.window.showInformationMessage(
      'Neko artwork was removed (probably by a VS Code update).',
      'Re-enable',
      'Turn off',
    );
    if (pick === 'Re-enable') await enableArt(context, true);
    if (pick === 'Turn off') await context.globalState.update('artEnabled', false);
  } catch (_) {
    // Never bother the user because of this check.
  }
}

function deactivate() {}

module.exports = { activate, deactivate };
