// Pure helpers for the artwork CSS block. No VS Code API in here, so it can be tested with plain node.
const fs = require('fs');
const path = require('path');

const START = '/* Neko art: start */';
const END = '/* Neko art: end */';

function dataUri(file) {
  return 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');
}

function buildBlock(mediaDir) {
  const template = fs.readFileSync(path.join(mediaDir, 'art.template.css'), 'utf8');
  return template
    .replace('{{LIGHT_ART}}', () => dataUri(path.join(mediaDir, 'light-art.png')))
    .replace('{{DARK_ART}}', () => dataUri(path.join(mediaDir, 'dark-art.png')))
    .replace('{{DARK_MASK}}', () => dataUri(path.join(mediaDir, 'dark-mask.png')))
    .trim();
}

function hasBlock(css) {
  return css.includes(START) && css.includes(END);
}

function stripBlock(css) {
  let out = css;
  // Remove every block between the markers (and the newline we put before it).
  for (;;) {
    const s = out.indexOf(START);
    if (s === -1) break;
    const e = out.indexOf(END, s);
    if (e === -1) break;
    let from = s;
    if (from > 0 && out[from - 1] === '\n') from -= 1;
    let to = e + END.length;
    if (out[to] === '\n') to += 1;
    out = out.slice(0, from) + out.slice(to);
  }
  return out;
}

function injectBlock(css, block) {
  return stripBlock(css) + '\n' + block + '\n';
}

module.exports = { START, END, buildBlock, hasBlock, stripBlock, injectBlock };
