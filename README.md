![Neko Light / Dark preview](images/PreviewTheme.png)

# Neko Light / Dark

Two themes. One cat.

A minimal pair of VS Code themes: a soft, bright light theme and a true-black dark theme, both with a blue accent and optional artwork in the bottom-right corner of the editor.

## Themes

- **Neko Light**: warm off-white background, soft blue accents.
- **Neko Dark**: near-black background with violet accents.

## Install

1. Open Extensions (`Ctrl+Shift+X`), search for **Neko Light / Dark** and click Install.
2. Open the Command Palette (`Ctrl+Shift+P`) and run **Preferences: Color Theme**.
3. Pick **Neko Light** or **Neko Dark**.

You can also run **Neko: Apply Neko Light** / **Neko: Apply Neko Dark**. These switch the theme and make sure your own `workbench.colorCustomizations` don't hide its colors.

## Artwork (optional)

The themes work on their own. The corner artwork is an extra:

- Run **Neko: Enable Artwork** from the Command Palette and reload the window.
- Run **Neko: Disable Artwork** to remove it completely.

VS Code themes can't draw images by themselves, so the artwork is added as a small CSS block to VS Code's own `workbench.desktop.main.css`. Because of that:

- VS Code may show an "installation appears to be corrupt" notice. It's safe to dismiss.
- A VS Code update removes the artwork. The extension will offer to bring it back.
- It needs write access to the VS Code install folder (on a system-wide install, start VS Code as administrator once).
- It only works in the desktop version of VS Code.

## Credits

- Theme by **kinetix**
- Artwork generated with local MOSS-Image

## Feedback

Found a bug or have an idea? Open an issue on the repository.
