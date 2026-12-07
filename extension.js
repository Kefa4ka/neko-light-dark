const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

const MARKER_START = '/* NEKO-THEME-ART-START */';
const MARKER_END = '/* NEKO-THEME-ART-END */';
const STATE_KEY = 'neko.artEnabled';

function getWorkbenchCssPath() {
  const appRoot = vscode.env.appRoot;
  const candidates = [
    path.join(appRoot, 'out', 'vs', 'workbench', 'workbench.desktop.main.css'),
    path.join(appRoot, 'out', 'vs', 'workbench', 'workbench.web.main.css')
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function getArtCssForCurrentTheme(context) {
  const activeTheme = vscode.workspace.getConfiguration('workbench').get('colorTheme') || '';
  const isLight = activeTheme === 'Neko Light' || vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.Light;
  const fileName = isLight ? 'editor-art-light.css' : 'editor-art-dark.css';
  const cssFilePath = path.join(context.extensionPath, 'media', fileName);

  if (!fs.existsSync(cssFilePath)) return '';
  return fs.readFileSync(cssFilePath, 'utf8');
}

function stripArtBlock(content) {
  const regex = new RegExp(`\\n?${escapeRegExp(MARKER_START)}[\\s\\S]*?${escapeRegExp(MARKER_END)}\\n?`, 'g');
  return content.replace(regex, '');
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function applyArt(context, silent = false) {
  const targetPath = getWorkbenchCssPath();
  if (!targetPath) {
    if (!silent) vscode.window.showErrorMessage('Neko: Could not locate VS Code workbench CSS file.');
    return false;
  }

  const artCss = getArtCssForCurrentTheme(context);
  if (!artCss) {
    if (!silent) vscode.window.showErrorMessage('Neko: Artwork CSS file not found in media/ folder.');
    return false;
  }

  try {
    let content = fs.readFileSync(targetPath, 'utf8');
    content = stripArtBlock(content);
    const block = `\n${MARKER_START}\n${artCss}\n${MARKER_END}\n`;
    fs.writeFileSync(targetPath, content + block, 'utf8');
    await context.globalState.update(STATE_KEY, true);

    if (!silent) {
      const action = await vscode.window.showInformationMessage(
        'Neko Artwork enabled! Reload VS Code to see the changes.',
        'Reload Window'
      );
      if (action === 'Reload Window') {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
      }
    }
    return true;
  } catch (err) {
    if (!silent) {
      vscode.window.showErrorMessage(
        'Neko: Permission denied writing to VS Code folder. Try running VS Code as Administrator once.'
      );
    }
    return false;
  }
}

async function removeArt(context, silent = false) {
  const targetPath = getWorkbenchCssPath();
  if (!targetPath) return;

  try {
    const content = fs.readFileSync(targetPath, 'utf8');
    const cleaned = stripArtBlock(content);
    fs.writeFileSync(targetPath, cleaned, 'utf8');
    await context.globalState.update(STATE_KEY, false);

    if (!silent) {
      const action = await vscode.window.showInformationMessage(
        'Neko Artwork disabled! Reload VS Code to apply.',
        'Reload Window'
      );
      if (action === 'Reload Window') {
        await vscode.commands.executeCommand('workbench.action.reloadWindow');
      }
    }
  } catch (err) {
    if (!silent) {
      vscode.window.showErrorMessage(
        'Neko: Permission denied modifying VS Code folder. Run VS Code as Administrator once.'
      );
    }
  }
}

async function switchTheme(context, themeName) {
  const workbenchConfig = vscode.workspace.getConfiguration('workbench');
  await workbenchConfig.update('colorCustomizations', undefined, vscode.ConfigurationTarget.Global);
  await workbenchConfig.update('colorTheme', themeName, vscode.ConfigurationTarget.Global);

  if (context.globalState.get(STATE_KEY)) {
    await applyArt(context, false);
  }
}

async function checkArtAfterUpdate(context) {
  if (!context.globalState.get(STATE_KEY)) return;

  const targetPath = getWorkbenchCssPath();
  if (!targetPath) return;

  try {
    const content = fs.readFileSync(targetPath, 'utf8');
    if (!content.includes(MARKER_START)) {
      const choice = await vscode.window.showInformationMessage(
        'VS Code was updated and removed Neko Artwork. Restore it?',
        'Restore Artwork',
        'Disable'
      );
      if (choice === 'Restore Artwork') {
        await applyArt(context, false);
      } else if (choice === 'Disable') {
        await context.globalState.update(STATE_KEY, false);
      }
    }
  } catch (_) {}
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('neko.applyLight', () => switchTheme(context, 'Neko Light')),
    vscode.commands.registerCommand('neko.applyDark', () => switchTheme(context, 'Neko Dark')),
    vscode.commands.registerCommand('neko.enableArt', () => applyArt(context, false)),
    vscode.commands.registerCommand('neko.disableArt', () => removeArt(context, false))
  );

  checkArtAfterUpdate(context);
}

function deactivate() {}

module.exports = { activate, deactivate };
