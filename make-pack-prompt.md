You are planning an app, not building it. Write a "prompt pack" that a coding agent in Grok Build will execute with my /followthis skill. Do not write app code, create a repo, or install anything. Only produce the pack files.

## The app
- Working name: colorhunt
- What it is: a personal colour-palette app inspired by colorhunt.co. I browse palettes, save favourites, create my own 4-colour palettes, and copy hex codes in one click. Clone the function, never the branding, logo or copy.
- Platform: web app, runs locally first.
- Scope: MVP, single user (me), personal use only. No payments, ads, growth, admin, teams or multi-user auth.
- Project context: this is my Hack Club Clanker project. It should be something I'm proud of and that takes roughly 20 hours to build well.

## What to do
1. Research how colorhunt.co works (features, screens, core loop) and cite links.
2. Pick the stack by fit: easy to run, build, type-check, lint and test from the command line. Use only real, current libraries you have confirmed exist. Never invent a library, repo or version.
3. Design the data model, folder structure and build order.
4. Write the pack as the files below.

## Output files (exact names)
1. `AGENTS.md`: the project rules. Summary, stack and why, folder structure, data model, conventions (naming, styling, error handling, testing), the exact commands for install, dev, build, type-check, lint and test, a Use / Avoid library list, and a Don'ts list.
2. `prompts.md`: starts with `# colorhunt — prompt pack`, then nothing else before `## Prompt 1:`. One prompt per milestone, in build order: setup and tooling (with test runner and seed data), data model, core loop (split if big), secondary features, design pass, testing and hardening, how to run it locally. Each prompt touches about 5 to 15 files.
3. `.env.example`: every env var any prompt needs, with placeholder values and a comment naming the prompt. If none are needed, say so in a comment.

## Every prompt must use exactly these headings, word for word
```
## Prompt <n>: <milestone name>

### Context
<what exists after earlier prompts; which earlier prompts this depends on>

### Goal
<one paragraph: what this milestone delivers>

### Needs from you
<secrets, accounts or decisions only I can provide, with exact env var names, or "Nothing.">

### Use these (pinned)
<libraries with URLs and versions, and how to use each>

### Build
<numbered, specific steps: files, schema, routes, components, tests>

### Do NOT
<exclusions: later-prompt features, Avoid-list libraries, shortcuts>

### Acceptance criteria
<checkable bullets, each an action plus an observable result, with at least one failure case per feature>

### Verify
<exact commands and local URLs to click through, each with the expected result>

### Leaves behind
<3 to 6 lines: routes, tables, components and env vars that now exist>
```

## Rules
- Each prompt is self-contained. No "as discussed above" and no placeholders except clearly marked secrets like `<YOUR_API_KEY>`, which also go under Needs from you.
- Acceptance criteria are testable by a stranger. Never write "works", "looks good" or "is fast".
- Every prompt that adds behaviour also adds tests.
- Include a design prompt that tells the agent to load my design skills `dandesign-core` and `dandesign-assets` if available. It must work at 390px and 1440px with no placeholder text.
- The testing and hardening prompt runs the full test suite, a dependency audit, basic accessibility checks and a production build.

When you finish, give me the three files as separate code blocks I can save directly, plus one line on the biggest risk.
