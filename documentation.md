# Angular Material Modal Dialog — Documentation

A step-by-step guide to understanding every file in this project and how `MatDialog` works from open to close.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Folder Structure](#folder-structure)
3. [How the Flow Works (Big Picture)](#how-the-flow-works-big-picture)
4. [File-by-File Explanation](#file-by-file-explanation)
   - [main.ts](#maints)
   - [app.config.ts](#appconfigts)
   - [app.component.ts](#appcomponentts)
   - [app.component.html](#appcomponenthtml)
   - [app.component.scss](#appcomponentscss)
   - [components/api.ts (Barrel Export)](#componentsapits--barrel-export)
   - [modal-dialog.component.ts](#modal-dialogcomponentts)
   - [modal-dialog.component.html](#modal-dialogcomponenthtml)
   - [modal-dialog.component.scss](#modal-dialogcomponentscss)
   - [styles.scss](#stylesscss)
   - [index.html](#indexhtml)
5. [Key Concepts Explained](#key-concepts-explained)
   - [What is MatDialog?](#what-is-matdialog)
   - [What is MatDialogRef?](#what-is-matdialogref)
   - [What is MAT_DIALOG_DATA?](#what-is-mat_dialog_data)
   - [afterClosed() — Getting the Result Back](#afterclosed--getting-the-result-back)
   - [Barrel Exports (api.ts)](#barrel-exports-apits)
   - [Standalone Components](#standalone-components)
6. [How to Run the Project](#how-to-run-the-project)
7. [How .gitignore Works](#how-gitignore-works)
8. [What Files to Push to GitHub](#what-files-to-push-to-github)
9. [How to Create This Project Without Claude](#how-to-create-this-project-without-claude)
10. [Common Questions](#common-questions)
    - [If npm start runs the app, why do I ever need npm run build?](#q-if-npm-start-runs-the-app-why-do-i-ever-need-npm-run-build)
    - [Where is the dist folder?](#q-where-is-the-dist-folder)
    - [Is the dist folder only needed when deploying?](#q-is-the-dist-folder-only-needed-when-deploying)
    - [I have multiple Angular libraries and one main app — how do I test them locally together?](#q-i-have-multiple-angular-libraries-and-one-main-app--how-do-i-test-them-locally-together)
   - [Option A — Using the Angular CLI (Recommended)](#option-a--using-the-angular-cli-recommended)
   - [Option B — Fully Manual (No CLI)](#option-b--fully-manual-no-cli)

---

## Project Overview

This project is a minimal Angular 18 application that demonstrates:

- How to **open** a modal dialog using Angular Material's `MatDialog` service.
- How to **pass data** from the parent component into the dialog.
- How to **receive a result** back from the dialog after it closes.
- How to use a **barrel export file (`api.ts`)** to cleanly re-export components.
- The **standalone component** pattern (no `NgModule` needed).

---

## Folder Structure

```
src/
├── index.html                          # HTML shell — Angular mounts here
├── main.ts                             # App entry point — bootstraps AppComponent
├── styles.scss                         # Global styles (font, body reset)
│
└── app/
    ├── app.config.ts                   # App-level providers (animations, zone)
    ├── app.component.ts                # Main component — opens the dialog
    ├── app.component.html              # Main component template
    ├── app.component.scss              # Main component styles
    │
    └── components/
        ├── api.ts                      # Barrel export — re-exports all components
        │
        └── modal-dialog/
            ├── modal-dialog.component.ts    # Dialog logic
            ├── modal-dialog.component.html  # Dialog template
            └── modal-dialog.component.scss  # Dialog styles
```

---

## How the Flow Works (Big Picture)

```
User clicks "Open Modal Dialog"
        │
        ▼
AppComponent.openModal()
  └── MatDialog.open(ModalDialogComponent, { data: {...} })
        │
        │  Angular creates ModalDialogComponent dynamically
        │  and overlays it on top of the page
        │
        ▼
ModalDialogComponent is shown
  ├── Receives data via @Inject(MAT_DIALOG_DATA)
  ├── User clicks "Confirm" → dialogRef.close('confirmed')
  └── User clicks "Cancel"  → dialogRef.close('cancelled')
        │
        ▼
dialogRef.afterClosed() emits the result
  └── AppComponent receives 'confirmed' or 'cancelled'
        └── Displays a result banner on the page
```

---

## File-by-File Explanation

---

### `main.ts`

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
```

**What it does:**
This is the very first file Angular executes. It calls `bootstrapApplication()` — the Angular 17+ way to start an app **without** an `NgModule`.

- `AppComponent` is the root component that Angular renders inside `<app-root>` in `index.html`.
- `appConfig` provides all the global services (like animations) the app needs.

---

### `app.config.ts`

```typescript
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideAnimationsAsync(),
  ],
};
```

**What it does:**
This file sets up the global **providers** — the services that are available everywhere in the app.

| Provider | Why it's needed |
|---|---|
| `provideZoneChangeDetection` | Tells Angular to batch multiple DOM events together before triggering change detection (better performance). |
| `provideAnimationsAsync` | Required by Angular Material. All Material components use animations; without this, the dialog won't animate in/out. |

---

### `app.component.ts`

```typescript
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  lastResult: string | undefined;

  constructor(private dialog: MatDialog) {}

  openModal(): void {
    const dialogRef = this.dialog.open(ModalDialogComponent, {
      width: '420px',
      disableClose: false,
      data: {
        title: 'Confirm Action',
        message: 'Are you sure you want to proceed?...',
      },
    });

    dialogRef.afterClosed().subscribe((result: string) => {
      this.lastResult = result;
    });
  }
}
```

**What it does — step by step:**

1. **`standalone: true`** — This component does not belong to any `NgModule`. It declares its own imports directly.

2. **`imports: [MatButtonModule, MatIconModule]`** — The template uses `mat-raised-button` and `<mat-icon>`, so these modules must be listed here. Think of it like explicitly declaring your dependencies.

3. **`constructor(private dialog: MatDialog)`** — Angular's dependency injection (DI) gives us the `MatDialog` service. We never create it with `new`; Angular manages it.

4. **`this.dialog.open(...)`** — This is the key call. It:
   - Takes the **component class** (`ModalDialogComponent`) as its first argument — Angular will instantiate it dynamically.
   - Takes a **config object** as the second argument:
     - `width` — width of the dialog panel.
     - `disableClose: false` — allows closing by clicking the backdrop or pressing Escape.
     - `data` — the payload you want to send INTO the dialog.
   - Returns a **`MatDialogRef`** — a reference to the dialog instance.

5. **`dialogRef.afterClosed().subscribe(...)`** — `afterClosed()` returns an RxJS `Observable`. It emits exactly once — the value passed to `dialogRef.close(value)` inside the dialog. This is how the parent gets the result back.

---

### `app.component.html`

```html
<button mat-raised-button color="primary" (click)="openModal()">
  <mat-icon>open_in_new</mat-icon>
  Open Modal Dialog
</button>

@if (lastResult) {
  <div class="result-banner" [class.confirmed]="lastResult === 'confirmed'">
    You clicked: <strong>{{ lastResult }}</strong>
  </div>
}
```

**What it does:**

- `(click)="openModal()"` — Event binding. When the button is clicked, it calls `openModal()` in the component class.
- `@if (lastResult)` — Angular 17+ control flow syntax. The banner only renders when there is a result to show (i.e., after the dialog has been closed).
- `[class.confirmed]="lastResult === 'confirmed'"` — Dynamic CSS class binding. Applies the `confirmed` class when the user clicked Confirm, and `cancelled` otherwise.

---

### `app.component.scss`

Styles the page layout and the result banner. Key ideas:

- `.page-container` centers the card on screen using Flexbox.
- `.result-banner.confirmed` uses green colors; `.result-banner.cancelled` uses red — giving immediate visual feedback on the user's choice.

---

### `components/api.ts` — Barrel Export

```typescript
export { ModalDialogComponent } from './modal-dialog/modal-dialog.component';
export type { DialogData } from './modal-dialog/modal-dialog.component';
```

**What it does:**

This is a **barrel file** — a single entry point that re-exports everything from the `components/` folder.

**Why use it?**

Without `api.ts`, the import in `app.component.ts` would look like this:
```typescript
// Without barrel — tightly coupled to the file path
import { ModalDialogComponent } from './components/modal-dialog/modal-dialog.component';
```

With `api.ts`, it becomes:
```typescript
// With barrel — clean, stable, decoupled from internal structure
import { ModalDialogComponent } from './components/api';
```

If you ever rename or reorganize the `modal-dialog/` folder, you only update `api.ts` — not every file that imports from it. This is a standard pattern in Angular and library development.

---

### `modal-dialog.component.ts`

```typescript
export interface DialogData {
  title: string;
  message: string;
}

@Component({
  selector: 'app-modal-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule],
  templateUrl: './modal-dialog.component.html',
  styleUrl: './modal-dialog.component.scss',
})
export class ModalDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ModalDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData
  ) {}

  onConfirm(): void {
    this.dialogRef.close('confirmed');
  }

  onCancel(): void {
    this.dialogRef.close('cancelled');
  }
}
```

**What it does — step by step:**

1. **`DialogData` interface** — Defines the shape of the data object passed into the dialog. TypeScript will enforce that whoever opens this dialog must provide `title` and `message`.

2. **`imports: [MatDialogModule, MatButtonModule]`** — The dialog template uses `mat-dialog-title`, `mat-dialog-content`, and `mat-dialog-actions` (from `MatDialogModule`), and `mat-button` / `mat-raised-button` (from `MatButtonModule`).

3. **`MatDialogRef<ModalDialogComponent>`** — Injected automatically by Angular Material. It is the dialog's handle — you use it to close the dialog from inside.

4. **`@Inject(MAT_DIALOG_DATA) public data: DialogData`** — This is how Angular injects the `data: { ... }` object that was passed to `dialog.open(...)`. `MAT_DIALOG_DATA` is a special **injection token** (not a class) — you must use `@Inject()` to receive it.

5. **`dialogRef.close('confirmed')`** — Closes the dialog and emits `'confirmed'` to the `afterClosed()` observable back in `AppComponent`.

---

### `modal-dialog.component.html`

```html
<h2 mat-dialog-title>{{ data.title }}</h2>

<mat-dialog-content>
  <p>{{ data.message }}</p>
</mat-dialog-content>

<mat-dialog-actions align="end">
  <button mat-button (click)="onCancel()">Cancel</button>
  <button mat-raised-button color="primary" (click)="onConfirm()">Confirm</button>
</mat-dialog-actions>
```

**What it does:**

Angular Material provides structured layout directives for dialogs:

| Directive/Element | Role |
|---|---|
| `mat-dialog-title` | Styles the `<h2>` as the dialog header. |
| `<mat-dialog-content>` | Scrollable body area of the dialog. |
| `<mat-dialog-actions>` | Footer row for action buttons. `align="end"` right-aligns them. |

`{{ data.title }}` and `{{ data.message }}` are interpolation bindings — they display the values from the `data` object injected via `MAT_DIALOG_DATA`.

---

### `modal-dialog.component.scss`

Styles the dialog's inner content. Keeps the title, body text, and action buttons visually clean. Because the overall dialog container (overlay panel, backdrop) is styled by Angular Material's theme, you only need to style the content inside.

---

### `styles.scss`

```scss
html, body {
  height: 100%;
  margin: 0;
  font-family: Roboto, 'Helvetica Neue', sans-serif;
}
```

Global baseline reset. Sets the font to Roboto (required by Material Design) and ensures full-height layout works.

---

### `index.html`

```html
<body class="mat-typography">
  <app-root></app-root>
</body>
```

- `<app-root>` is where Angular mounts the app (matching `selector: 'app-root'` in `AppComponent`).
- `class="mat-typography"` applies Angular Material's global typography styles to the entire page.

---

## Key Concepts Explained

### What is MatDialog?

`MatDialog` is a **service** provided by `@angular/material/dialog`. It manages creating, displaying, and destroying dialog overlays. You inject it into any component and call `.open()` to show a dialog.

You do **not** need to add the dialog component to any template — Angular Material dynamically creates and destroys it at runtime using the CDK Overlay.

---

### What is MatDialogRef?

`MatDialogRef<T>` is a reference to an open dialog instance. Think of it as a remote control for the dialog you just opened.

Key methods:
- `dialogRef.close(result?)` — Closes the dialog and optionally passes a result back.
- `dialogRef.afterClosed()` — Returns an Observable that emits the result when the dialog closes.
- `dialogRef.backdropClick()` — Observable that emits when the user clicks outside the dialog.

---

### What is MAT_DIALOG_DATA?

`MAT_DIALOG_DATA` is an **InjectionToken** — a special Angular concept used when you need to inject a value (not a class/service) through DI.

When you call `dialog.open(MyComponent, { data: { key: 'value' } })`, Angular Material registers that `data` object under the `MAT_DIALOG_DATA` token. Inside the dialog, `@Inject(MAT_DIALOG_DATA)` retrieves it.

---

### afterClosed() — Getting the Result Back

```typescript
dialogRef.afterClosed().subscribe((result) => {
  // result = whatever was passed to dialogRef.close(result)
});
```

This is RxJS at work. `afterClosed()` returns a `Observable<any>` that:
- Emits **once** when the dialog closes.
- Emits `undefined` if the dialog is closed without a result (e.g., pressing Escape or clicking the backdrop).
- **Completes** automatically after emitting — no need to unsubscribe manually.

---

### Barrel Exports (api.ts)

A barrel file re-exports multiple things under one path:

```typescript
// api.ts
export { ModalDialogComponent } from './modal-dialog/modal-dialog.component';
export type { DialogData }      from './modal-dialog/modal-dialog.component';
```

This pattern is used heavily in Angular libraries (e.g., `@angular/material` itself). It keeps import paths short and hides internal folder structure from consumers.

---

### Standalone Components

Before Angular 14, every component had to belong to an `NgModule`. Starting with Angular 17, `standalone: true` is the default.

A standalone component declares its own dependencies via `imports: []` in the `@Component` decorator instead of in a shared module. This means:

- Less boilerplate (no module files).
- Dependencies are explicit and co-located with the component.
- Tree-shaking works better — Angular only bundles what you actually import.

---

## How to Run the Project

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm start

# 3. Open in browser
# Navigate to http://localhost:4200
```

Click the **"Open Modal Dialog"** button to see the dialog appear. Click **Confirm** or **Cancel** and watch the result banner update below the button.

---

## How .gitignore Works

### What is it?

`.gitignore` is a plain text file that sits in your project root. It tells Git: **"ignore these files and folders — never track them, never show them in `git status`, never include them in commits."**

Git reads this file every time you run any git command. Whatever matches the patterns inside it is completely invisible to Git.

---

### How exactly does it work?

Normally, when you create or change a file, `git status` shows it as "untracked" or "modified":

```
Untracked files:
  node_modules/
  dist/
  .DS_Store
```

Once those paths are listed in `.gitignore`, Git stops seeing them entirely. Running `git status` after that shows:

```
nothing to commit, working tree clean
```

Git never mentions those files again — they do not appear in `git status`, `git diff`, or `git add .`.

---

### The .gitignore in this project

```
# Dependencies — never commit these (too large, re-installed via npm install)
node_modules/

# Build output — generated files, not source
dist/
.angular/cache/

# OS junk
.DS_Store
Thumbs.db

# IDE folders
.idea/
.vscode/

# Environment files — may contain secrets
.env
*.env.local
```

What each line means:

| Pattern | What it ignores | Why |
|---|---|---|
| `node_modules/` | The entire `node_modules` folder | ~300MB of downloaded packages. Anyone who clones your repo runs `npm install` to get them. No point storing them in Git. |
| `dist/` | The compiled build output folder | Generated automatically by `npm run build`. It is produced FROM your source code, so there is no reason to store it — you can always regenerate it. |
| `.angular/cache/` | Angular's internal build cache | Machine-specific temp files Angular creates to speed up builds. Useless to anyone else. |
| `.DS_Store` | macOS folder metadata files | Created automatically by macOS Finder. Invisible system files with no relevance to the code. |
| `Thumbs.db` | Windows thumbnail cache | Same idea — Windows creates these automatically. |
| `.idea/` | JetBrains IDE settings (WebStorm) | IDE-specific config. Different developers use different IDEs, so these are personal, not project-wide. |
| `.vscode/` | VS Code settings | Same reason — personal editor config. |
| `.env` | Environment variable files | Often contain API keys, passwords, secrets. Never commit these. |
| `*.env.local` | Any file ending in `.env.local` | The `*` is a wildcard — it matches any filename ending with `.env.local`. |

---

### The trailing slash rule

`node_modules/` with a trailing slash means "ignore this **folder**".
`node_modules` without a slash would ignore both a file and a folder with that name.

For folders, always use the trailing slash — it makes your intent explicit.

---

### The wildcard — `*`

```
*.env.local
```

`*` means "any characters". So this matches:
- `.env.local`
- `development.env.local`
- `staging.env.local`

You use wildcards when there are multiple files that follow a naming pattern you want to ignore all at once.

---

### Important: .gitignore only works on UNTRACKED files

This is the most common confusion people have.

If a file has **never been committed**, `.gitignore` works perfectly — Git ignores it from the start.

But if you **already committed a file** and then add it to `.gitignore` later, Git will NOT ignore it. The file is already in Git's history and will keep showing up as tracked.

To fix that, you have to explicitly tell Git to stop tracking it:

```bash
git rm --cached node_modules/ -r
```

This removes it from Git's tracking without deleting the actual file from your computer. After that, `.gitignore` takes effect.

**Lesson: Add your `.gitignore` before your first commit.**

---

### Verifying .gitignore is working

After setting up `.gitignore`, you can confirm a path is being ignored:

```bash
git check-ignore -v node_modules
# Output: .gitignore:2:node_modules/    node_modules
# This tells you: line 2 of .gitignore is the rule that matched
```

If a file you expected to be ignored still shows up in `git status`, run this command to find out why.

---

## What Files to Push to GitHub

When you push to GitHub, you push your **source code** — not generated or downloaded files.

### Push these files (your source code)

```
.gitignore                          ← tells Git what to ignore
angular.json                        ← Angular workspace configuration
package.json                        ← dependency list
tsconfig.json                       ← TypeScript base config
tsconfig.app.json                   ← TypeScript app config
documentation.md                    ← this file
src/
├── index.html
├── main.ts
├── styles.scss
└── app/
    ├── app.config.ts
    ├── app.component.ts
    ├── app.component.html
    ├── app.component.scss
    └── components/
        ├── api.ts
        └── modal-dialog/
            ├── modal-dialog.component.ts
            ├── modal-dialog.component.html
            └── modal-dialog.component.scss
```

### Never push these folders

| Folder | Why not |
|---|---|
| `node_modules/` | Contains thousands of files downloaded by `npm install`. Anyone who clones your repo just runs `npm install` to get them back. Pushing this would bloat the repo by ~300MB. |
| `dist/` | The compiled build output. Generated from source — not the source itself. |
| `.angular/cache/` | Angular's internal build cache. Machine-specific, not useful to others. |

The `.gitignore` file already excludes all of these automatically.

### Git commands to push

```bash
# First time — inside the project folder
git init
git add .
git commit -m "feat: add Angular Material modal dialog example"

# Link to your GitHub repo and push
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main

# Future pushes (after changes)
git add .
git commit -m "your message"
git push
```

---

## How to Create This Project Without Claude

Yes — you can create this 100% manually. There are two ways:

---

### Option A — Using the Angular CLI (Recommended)

The Angular CLI (`ng`) is a command-line tool that generates the project scaffold and boilerplate for you. You then only write your own business logic files.

**Step 1 — Install the CLI (one-time, global)**

```bash
npm install -g @angular/cli
```

**Step 2 — Create a new Angular project**

```bash
ng new angular-mat-dialog-popup
# Prompts:
#   Which stylesheet format? → SCSS
#   Enable SSR? → No
cd angular-mat-dialog-popup
```

This generates the full project structure: `angular.json`, `package.json`, `tsconfig.json`, `src/`, everything.

**Step 3 — Add Angular Material**

```bash
ng add @angular/material
# Prompts:
#   Choose a prebuilt theme → Azure/Blue (or any you like)
#   Set up global typography? → Yes
#   Include animations? → Yes
```

This installs the Material packages and updates `angular.json` and `styles.scss` for you.

**Step 4 — Generate the dialog component**

```bash
ng generate component components/modal-dialog --standalone
```

This creates:
- `src/app/components/modal-dialog/modal-dialog.component.ts`
- `src/app/components/modal-dialog/modal-dialog.component.html`
- `src/app/components/modal-dialog/modal-dialog.component.scss`

**Step 5 — Create the barrel export file manually**

The CLI does not create `api.ts` for you. Create the file yourself:

```
src/app/components/api.ts
```

Paste this into it:
```typescript
export { ModalDialogComponent } from './modal-dialog/modal-dialog.component';
export type { DialogData } from './modal-dialog/modal-dialog.component';
```

**Step 6 — Write your code**

Now open each generated file and write the code as shown in the [File-by-File Explanation](#file-by-file-explanation) section above. The CLI gave you empty shells; you fill in the logic.

Files you need to edit:
- `src/app/app.component.ts` — inject `MatDialog`, write `openModal()`
- `src/app/app.component.html` — add the button and result banner
- `src/app/app.component.scss` — add layout styles
- `src/app/components/modal-dialog/modal-dialog.component.ts` — add `DialogData`, `onConfirm()`, `onCancel()`
- `src/app/components/modal-dialog/modal-dialog.component.html` — add Material dialog layout directives
- `src/app/components/modal-dialog/modal-dialog.component.scss` — add dialog content styles

**Step 7 — Run it**

```bash
npm start
# Open http://localhost:4200
```

---

### Option B — Fully Manual (No CLI)

If you cannot or do not want to use the CLI, you create every file yourself from scratch using a text editor or your IDE (VS Code, WebStorm, etc.).

**Step 1 — Create the folder structure**

Create these folders and empty files:

```
my-project/
├── .gitignore
├── angular.json
├── package.json
├── tsconfig.json
├── tsconfig.app.json
└── src/
    ├── index.html
    ├── main.ts
    ├── styles.scss
    └── app/
        ├── app.config.ts
        ├── app.component.ts
        ├── app.component.html
        ├── app.component.scss
        └── components/
            ├── api.ts
            └── modal-dialog/
                ├── modal-dialog.component.ts
                ├── modal-dialog.component.html
                └── modal-dialog.component.scss
```

You can create folders and empty files in VS Code by right-clicking the Explorer panel, or from the terminal:

```bash
mkdir -p src/app/components/modal-dialog
touch angular.json package.json tsconfig.json tsconfig.app.json .gitignore
touch src/index.html src/main.ts src/styles.scss
touch src/app/app.config.ts src/app/app.component.ts
touch src/app/app.component.html src/app/app.component.scss
touch src/app/components/api.ts
touch src/app/components/modal-dialog/modal-dialog.component.ts
touch src/app/components/modal-dialog/modal-dialog.component.html
touch src/app/components/modal-dialog/modal-dialog.component.scss
```

**Step 2 — Copy the code**

Open each file in this documentation's [File-by-File Explanation](#file-by-file-explanation) section and copy the code shown there into the corresponding file you just created.

**Step 3 — Install dependencies**

Once `package.json` is written with the correct dependencies:

```bash
npm install
```

npm reads `package.json` and downloads everything into `node_modules/`.

**Step 4 — Run it**

```bash
npm start
```

---

### Comparison: CLI vs Manual

| | Angular CLI | Fully Manual |
|---|---|---|
| Generates boilerplate | Yes — automatically | No — you write every file |
| Speed | Fast | Slow |
| Learning value | Lower (files appear "by magic") | Higher (you see exactly what's needed) |
| Risk of typos in config | Low | Higher — `angular.json` is easy to get wrong |
| Requires global install | Yes (`npm install -g @angular/cli`) | No |
| Recommended for | Real projects, day-to-day work | Learning what each file does |

**Bottom line:** For learning, do the fully manual approach once so you understand every file. For real work, always use the CLI.

---

## Common Questions

This section captures real questions that came up while building this project — answered plainly so you can refer back anytime.

---

### Q: If `npm start` runs the app, why do I ever need `npm run build`?

This is one of the most common points of confusion in Angular. Here is the clear answer:

**`npm start` is for YOU (the developer) while you are writing code.**

When you run `npm start`, Angular:
- Compiles your code **in memory** (nothing is written to disk)
- Starts a local web server at `http://localhost:4200`
- Watches your files — every time you save a file, it instantly recompiles and refreshes the browser

This is called a **development server**. It is fast and convenient, but it is only running on your own machine. Nobody else in the world can visit `http://localhost:4200` — that address only exists on your computer.

**`npm run build` is for DEPLOYMENT — putting your app on the internet.**

When you run `npm run build`, Angular:
- Compiles your code into plain HTML, CSS, and JavaScript files
- Writes those files into the `dist/` folder on disk
- Optimises and minifies everything so the files are as small as possible

Those files in `dist/` are what you upload to a real web server (Netlify, Vercel, AWS S3, your company's server). Once uploaded, anyone in the world can visit your app via its URL.

**The simplest way to remember it:**

| Command | Purpose | Who can see it? | Creates `dist/`? |
|---|---|---|---|
| `npm start` | Writing and testing code | Only you, on your machine | No — served from memory |
| `npm run build` | Deploying to a real server | Everyone, via a public URL | Yes |

**The flow of a real project looks like this:**

```
Write code
    │
    ▼
npm start  ──→  Open http://localhost:4200  ──→  Test it, fix bugs
    │
    │  (repeat until the feature is done)
    │
    ▼
npm run build  ──→  dist/ folder is created
    │
    ▼
Upload dist/ to hosting service (Netlify / Vercel / server)
    │
    ▼
Your app is LIVE on the internet
```

**Bottom line:** During development, always use `npm start`. Only run `npm run build` when you are done and ready to put the app somewhere people can actually visit it.

---

### Q: Where is the `dist` folder?

The `dist` folder does not exist until you run `npm run build`. It is generated, not written by hand.

After running `npm run build`, it appears here:

```
Angular_MatDialogPopup/
└── dist/
    └── angular-mat-dialog-popup/
        └── browser/
            ├── index.html
            ├── main-XXXXXXXX.js      ← your entire app compiled into one JS file
            ├── styles-XXXXXXXX.css   ← all your styles compiled into one CSS file
            └── chunk-XXXXXXXX.js     ← lazy-loaded code chunks (if any)
```

The hashes in the filenames (e.g. `main-4f3a91bc.js`) are added by Angular automatically. They change every time you build, which forces the browser to download the new version instead of using a stale cached copy.

The output path (`dist/angular-mat-dialog-popup`) is set in `angular.json`:

```json
"outputPath": "dist/angular-mat-dialog-popup"
```

You can change that path if your deployment setup requires a different folder name.

**Why `dist/` is in `.gitignore`:**

There is no reason to commit `dist/` to Git. It is a generated output — you can always recreate it by running `npm run build`. Committing it would:
- Add thousands of minified, unreadable files to your repo
- Cause unnecessary conflicts when teammates build on their own machines
- Bloat the repo history with files that change on every build

---

### Q: Is the `dist` folder only needed when deploying?

**Yes — that is exactly correct.**

The `dist` folder has one purpose: **deployment**. It plays no role in development at all.

Here is how to think about it:

```
Development  →  npm start   →  app runs in memory  →  dist/ NOT involved
Deployment   →  npm run build  →  dist/ is created  →  dist/ is uploaded to server
```

During the entire time you are writing code, testing features, and fixing bugs — `dist/` is irrelevant. You never open it, never touch it, never think about it.

Only when you are ready to put your app on the internet do you run `npm run build`, which creates `dist/`, and then you hand that folder to your hosting provider.

**A real-world analogy:**

Think of your source code (`src/`) as a recipe, and `dist/` as the finished meal.
- `npm start` lets you taste-test while you cook (development).
- `npm run build` plates the final dish (dist/) ready to serve to guests (users on the internet).

You do not need the plated dish while you are still cooking.

---

### Q: I have multiple Angular libraries and one main app — how do I test them locally together?

**Yes — you are correct.** When you have one or more Angular libraries and a separate main Angular application, you cannot just run `npm start` in the main app and expect the library to be picked up automatically. You have to build the library first and then link it.

Here is exactly how it works and why.

---

**Why `npm run build` is needed in the library (not just `npm start`)**

An Angular library is not a runnable app — it is a package of reusable code (components, services, pipes) meant to be consumed by another app. It has no `index.html`, no dev server, and `npm start` does not apply to it.

The only way to make a library usable by another project is to **compile it first** using `npm run build` (or `ng build`). This produces the compiled output — type definitions, JavaScript modules, and metadata — inside the `dist/` folder of the library.

---

**The full workflow — step by step**

Assume you have this setup:

```
projects/
├── my-library/        ← Angular library (reusable components)
└── main-app/          ← Main Angular application
```

**Step 1 — Build the library**

```bash
cd my-library
npm run build
# This creates: my-library/dist/my-library/
```

**Step 2 — Link the library to the main app**

You have two ways to do this:

**Way 1 — `npm link` (most common)**

```bash
# Inside the library's dist folder
cd my-library/dist/my-library
npm link

# Inside the main app
cd main-app
npm link my-library
```

`npm link` creates a symbolic link — the main app thinks the library is installed in `node_modules/`, but it actually points to your local `dist/` folder. No need to publish to npm.

**Way 2 — reference via file path in `package.json`**

In `main-app/package.json`, add the library as a local dependency:

```json
"dependencies": {
  "my-library": "file:../my-library/dist/my-library"
}
```

Then run `npm install` in the main app. npm copies the library from the local path into `node_modules/`.

**Step 3 — Run the main app**

```bash
cd main-app
npm start
```

Now the main app runs with your locally built library — no npm publish needed.

---

**What if you make changes to the library?**

Every time you change code inside the library, you must rebuild it:

```bash
cd my-library
npm run build
```

Then go back to the main app and refresh the browser (or restart `npm start` if the change is not picked up automatically).

To avoid doing this manually every time, you can run the library build in **watch mode** in a separate terminal — it rebuilds automatically on every file save:

```bash
# Terminal 1 — keeps rebuilding the library on every save
cd my-library
ng build --watch

# Terminal 2 — runs the main app
cd main-app
npm start
```

With this two-terminal setup, you save a file in the library → it rebuilds → the main app picks up the change and refreshes. This is the standard local development workflow for Angular library projects.

---

**Summary**

```
Library project                      Main app project
──────────────────                   ──────────────────
npm run build  →  dist/              npm link my-library (or file: path)
ng build --watch  →  auto rebuild    npm start  →  http://localhost:4200
```

| Scenario | Library command | Main app command |
|---|---|---|
| One-time test | `npm run build` | `npm start` |
| Active development (both changing) | `ng build --watch` (Terminal 1) | `npm start` (Terminal 2) |
| Deploy the main app | `npm run build` (library) | `npm run build` (main app) → upload `dist/` |

---

### Q: Can you give me a theoretical example of how the library + main app workflow works — with real folder names, commands, and steps?

Sure. Here is a complete theoretical walkthrough using a realistic scenario.

---

**The scenario**

You are building a company internal tool. You have:

- A **shared UI library** called `ui-components` — contains reusable buttons, modals, cards used across multiple apps.
- A **main application** called `employee-portal` — the actual app users log into.

Both live on your machine as separate projects.

---

**Folder structure on your machine**

```
C:/Projects/                          (or ~/Projects/ on Mac)
├── ui-components/                    ← Angular library
│   ├── src/
│   │   └── lib/
│   │       ├── button/
│   │       │   └── button.component.ts
│   │       └── modal/
│   │           └── modal.component.ts
│   ├── package.json                  ← name: "ui-components"
│   └── dist/                         ← created ONLY after npm run build
│       └── ui-components/
│
└── employee-portal/                  ← Main Angular app
    ├── src/
    │   └── app/
    │       └── dashboard/
    │           └── dashboard.component.ts
    ├── package.json
    └── node_modules/
        └── ui-components  ← will point here after npm link
```

---

**Step-by-step walkthrough**

**Step 1 — Open your terminal and go into the library**

```bash
cd C:/Projects/ui-components
```

**Step 2 — Build the library**

```bash
npm run build
```

What happens:
- Angular compiles `src/lib/button/` and `src/lib/modal/` into JavaScript
- A new folder appears: `ui-components/dist/ui-components/`
- That `dist/` folder contains the compiled, ready-to-use version of your library

```
ui-components/dist/ui-components/
├── esm2022/
│   ├── button/button.component.mjs
│   └── modal/modal.component.mjs
├── index.d.ts                        ← TypeScript type definitions
└── package.json                      ← name: "ui-components"
```

**Step 3 — Register the library globally with npm link**

```bash
cd C:/Projects/ui-components/dist/ui-components
npm link
```

What happens:
- npm creates a global symlink on your machine pointing to this `dist/ui-components/` folder
- Think of it like telling npm: *"whenever someone asks for the package named `ui-components`, point them here"*

**Step 4 — Go into the main app and connect it to the library**

```bash
cd C:/Projects/employee-portal
npm link ui-components
```

What happens:
- npm creates a symlink inside `employee-portal/node_modules/ui-components/`
- That symlink points directly to `ui-components/dist/ui-components/` on your machine
- The main app now thinks `ui-components` is an installed package — just like `@angular/material`

**Step 5 — Use the library inside the main app**

In `employee-portal/src/app/dashboard/dashboard.component.ts` you can now import from it normally:

```typescript
import { ButtonComponent } from 'ui-components';
import { ModalComponent }  from 'ui-components';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [ButtonComponent, ModalComponent],
  template: `
    <ui-button>Click Me</ui-button>
    <ui-modal title="Hello">Modal content here</ui-modal>
  `
})
export class DashboardComponent {}
```

**Step 6 — Run the main app**

```bash
cd C:/Projects/employee-portal
npm start
```

Open `http://localhost:4200` — the main app runs using your locally built `ui-components` library. No npm publish, no GitHub package registry, nothing public.

---

**What happens when you change something in the library?**

Say you fix a bug in `button.component.ts`. The main app will NOT pick it up automatically because it is using the compiled `dist/` — not your raw source.

You have two options:

**Option 1 — Rebuild manually (simple, slower)**

Every time you change the library:
```bash
# Terminal 1
cd C:/Projects/ui-components
npm run build          ← rebuild after every change

# Terminal 2
cd C:/Projects/employee-portal
npm start              ← restart if changes are not picked up
```

**Option 2 — Watch mode (recommended for active development)**

Open two terminals and leave them both running:

```bash
# Terminal 1 — watches library files, rebuilds on every save
cd C:/Projects/ui-components
ng build --watch

# Terminal 2 — runs the main app
cd C:/Projects/employee-portal
npm start
```

Now the flow is:
```
You save button.component.ts
        │
        ▼
Terminal 1: ng build --watch detects the change → rebuilds dist/ automatically
        │
        ▼
Terminal 2: npm start detects the dist/ change → recompiles the main app
        │
        ▼
Browser refreshes → you see the updated button instantly
```

---

**Full picture — all commands in order**

```bash
# --- ONE TIME SETUP ---

# 1. Build the library
cd C:/Projects/ui-components
npm run build

# 2. Register the library globally
cd C:/Projects/ui-components/dist/ui-components
npm link

# 3. Link it into the main app
cd C:/Projects/employee-portal
npm link ui-components


# --- DAILY DEVELOPMENT ---

# Terminal 1: auto-rebuild library on every file save
cd C:/Projects/ui-components
ng build --watch

# Terminal 2: run the main app
cd C:/Projects/employee-portal
npm start


# --- WHEN DONE AND READY TO DEPLOY ---

# 1. Final build of the library
cd C:/Projects/ui-components
npm run build

# 2. Final build of the main app
cd C:/Projects/employee-portal
npm run build
# Upload employee-portal/dist/ to your server
```

---

**Key things to remember**

| Rule | Why |
|---|---|
| Always build the library BEFORE running the main app | The main app reads from `dist/` — if `dist/` is outdated or missing, it uses old code or crashes |
| `npm link` is only for local development | When you deploy, the library must be published to npm (or a private registry) and installed properly |
| `ng build --watch` saves time | Without it, you have to manually rebuild the library after every single change |
| `dist/` of the library is NOT committed to Git | Just like the main app's `dist/`, the library's `dist/` is generated output — not source code |
