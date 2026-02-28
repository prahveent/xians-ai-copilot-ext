# XiansAI SDK Extension (`xians-ai-copilot-ext`)

A VS Code extension that lets you browse and download XiansAI SDK files — Copilot instructions, prompt files, coding guidelines, and project templates — directly into your workspace.

---

## Features

- **Sidebar panel** in the Activity Bar showing all SDK files organized by category
- **Preview** any file before downloading
- **Download** individual files or all files at once into the correct `.github/` or `templates/` folder structure
- Bundled files: Copilot Instructions, Instructions, Prompts, and .NET project Templates

---

## Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [VS Code](https://code.visualstudio.com/) v1.85+

### Install dependencies

```bash
cd xians-ai-copilot-ext
npm install
```

---

## Making Changes

### 1. Update bundled files

All files that the extension can download are stored under `resources/`:

```
resources/
├─ icon.svg
├─ .github/                         ← Copilot instructions, instructions, prompts
│  ├─ copilot-instructions.md
│  ├─ instructions/
│  └─ prompts/
└─ templates/                       ← .NET project templates
   ├─ business-process/
   └─ conversational-agent/
```

To update a bundled file, simply replace the file inside `resources/` with the new version. No code changes needed — the extension reads directly from this folder.

To **add a new file**, also register it in `src/treeProvider.ts`:

- For `.github` files → add an entry to `SDK_CATEGORIES`
- For new templates → add an entry to `TEMPLATE_FOLDERS` (or add a new `TemplateFolder` object)

### 2. Modify extension behaviour

The source is in `src/`:

| File | Purpose |
|---|---|
| `src/extension.ts` | Command registration, download logic |
| `src/treeProvider.ts` | Sidebar tree structure, file catalog |

After editing, compile:

```bash
npm run compile
```

To watch for changes continuously during development:

```bash
npm run watch
```

### 3. Run and test in VS Code

Press **F5** in VS Code (with the `xians-ai-copilot-ext` folder open). This opens an **Extension Development Host** window with your local build loaded.

Test the sidebar panel, preview, and download commands in the host window.

---

## Building the `.vsix` Package

Run the package command to produce an installable `.vsix` file:

```bash
npx @vscode/vsce package
```

This outputs `xians-ai-copilot-ext-<version>.vsix` in the project root.

> The version is taken from the `version` field in `package.json`. Bump it before releasing.

### Install the built package

> ⚠️ **Do NOT double-click the `.vsix` file** — on Windows this opens the Visual Studio IDE installer which cannot install VS Code extensions.

**VS Code (stable)** — via the Command Palette:
1. Open VS Code
2. `Ctrl+Shift+P` → **Extensions: Install from VSIX...**
3. Select the `.vsix` file

Or from the terminal:
```bash
code --install-extension xians-ai-copilot-ext-0.1.0.vsix
```

**VS Code Insiders** — via the Command Palette:
1. Open VS Code Insiders
2. `Ctrl+Shift+P` → **Extensions: Install from VSIX...**
3. Select the `.vsix` file

Or from the terminal:
```bash
code-insiders --install-extension xians-ai-copilot-ext-0.1.0.vsix
```

The same `.vsix` file works for both VS Code stable and VS Code Insiders.

---

## Releasing a New Version

1. Update bundled files in `resources/` if needed
2. Register any new files in `src/treeProvider.ts`
3. Bump `version` in `package.json` (e.g. `0.1.0` → `0.2.0`)
4. Compile and package:
   ```bash
   npm run compile
   npx @vscode/vsce package
   ```
5. Distribute the new `.vsix`

---

## Project Structure

```
xians-ai-copilot-ext/
├─ src/
│  ├─ extension.ts          # Activation, commands, download logic
│  └─ treeProvider.ts       # Sidebar tree data provider & file catalog
├─ resources/
│  ├─ icon.svg              # Activity bar icon
│  ├─ .github/              # Bundled .github files
│  └─ templates/            # Bundled .NET project templates
├─ out/                     # Compiled JS (generated, do not edit)
├─ package.json             # Extension manifest & npm scripts
├─ tsconfig.json            # TypeScript config
├─ .vscodeignore            # Files excluded from the .vsix package
└─ LICENSE
```
