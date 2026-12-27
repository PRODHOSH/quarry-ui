# Contributing to Quarry UI

Thanks for wanting to help. Quarry UI is small enough that one good pull request makes a real difference, and we are happy to help you get yours over the line.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug.** Something looks off, breaks in dark mode, or fails to install? [Open a bug report](https://github.com/PRODHOSH/quarry-ui/issues/new?template=bug_report.yml).
- **Suggest a component.** Tell us what you reach for and cannot find. [Open a component request](https://github.com/PRODHOSH/quarry-ui/issues/new?template=component_request.yml).
- **Improve one we have.** Better motion, better accessibility, tidier code. All welcome.
- **Build a new component.** The steps are below.
- **Fix the docs.** Typos, unclear wording, missing steps.

For anything bigger than a small fix, please open an issue first so we can agree on the direction before you spend a weekend on it.

## Getting set up

You need Node.js 20 or newer and npm.

```bash
git clone https://github.com/<your-username>/quarry-ui.git
cd quarry-ui
npm install
npm run dev
```

The site runs at [http://localhost:3000](http://localhost:3000). Fork the repo first if you plan to open a pull request, then create a branch:

```bash
git checkout -b add-paper-lantern
```

## Adding a component

1. **Write the file** at `registry/quarry/<name>.tsx`. Use kebab case for the filename and PascalCase for the export.
2. **Register it** in `registry.json`. Copy a neighbouring entry and change the name, title, description, dependencies, usage snippet (`docs`) and `meta`.
   - `meta.stage` is `center` for small things that sit in the middle of the preview, or `fill` for full width sections.
   - `meta.wide` is `true` when the piece should be shown at desktop width.
3. **Say what kind it is** in `lib/kinds.ts`. That puts it in the sidebar, the search and on the right page. If you forget, it lands under "More".
4. **Add the preview** as `registry/demos/<name>.tsx` with a default export, then run `npm run demos`. If the piece needs a scene around it, such as a headline or a scroll area, build that here and keep the component clean.
5. **Give it a picture.** Save a 900 by 563 still as `public/thumbs/<name>.webp`. A short muted film of someone using it, 800 by 500 and under about 500 KB, goes in `public/clips/<name>.mp4`. Then run `npm run media`. If you can't record one, say so in the pull request and we will.
6. **Build the registry** so the install file is made:

   ```bash
   npm run registry:build
   ```

7. **Look at it.** Open `/components/<name>`, try it at phone width, with only the keyboard, and with reduced motion turned on.
8. **Run the checks** (see below), then open your pull request.

## What a good component looks like

The first question is the hard one: **would someone send this to a friend?** We removed 91 components in one go because the answer was no. A tidy testimonial slider is useful, but there are hundreds of them. A sticker you can peel off the page is not something people see every day.

After that, we look at these:

- **An idea, not an effect.** It should be about something: a lamp, a letter, a coat. Gradients, glows and floating blobs on their own are not an idea.
- **It behaves like the real thing.** Things have weight. They can be grabbed, let go of and interrupted halfway. Springs for what people drag, short eased moves (150 to 400 ms) for the interface.
- **One self contained file.** It can import `@/lib/utils`, and packages such as `framer-motion` and `lucide-react` when it truly needs them. Nothing else from the repo.
- **A named export and a `className` prop** merged with `cn()`, so people can adjust it without editing the file.
- **Colours are props or tokens.** Interface pieces use the shadcn tokens (`bg-background`, `text-foreground`, `border`). Pieces with a look of their own take their colours as props with good defaults.
- **The words are real.** Headings, links and buttons are in the page from the start, so search engines, screen readers and browsers without WebGL get everything.
- **Accessible.** Real buttons and links, visible focus, labels on icon buttons, and a keyboard way to do whatever the pointer does.
- **Kind to the machine.** Stop drawing when it is off screen. Hold still for `prefers-reduced-motion`. Aim for 60 frames a second on an ordinary laptop.
- **Works at phone width.** Try it at 320 and 390 pixels.
- **Pictures you may share.** Your own, generated ones, or public domain. Never someone else's photos or logos. Credit goes in `THIRD_PARTY_NOTICES.md`.
- **No network calls and no secrets** in the component itself.

## Code style

- TypeScript, strict. No `any` unless there is no other way.
- Match the files around yours. Two space indent, double quotes, semicolons.
- Comments explain *why*, not *what*. A short doc comment above the component that says what it does is welcome.
- React Compiler lint rules are on. Do not call `setState` directly inside an effect, and do not create components inside render.

## Before you open a pull request

Run all three and make sure they pass:

```bash
npm run typecheck
npm run lint
npm run build
```

If you changed the registry, commit the regenerated files in `public/r/` and `lib/media.json` too.

## Pull request tips

- Keep each pull request to one change. A new component and an unrelated refactor should be two pull requests.
- Add a screenshot or a short screen recording for anything visual. It speeds up review a lot.
- Say what you tested: browsers, light and dark mode, phone width, keyboard.
- Be patient and kind. Reviews can take a few days, and feedback is about the code, never about you.

## Commit messages

Short and in the imperative: `add faq search`, `fix dock hover on touch`, `docs: clarify template install`. No need for anything fancier.

## Licensing

By contributing you agree that your work is released under the [MIT License](LICENSE), the same as the rest of the project.

## Questions

Not sure about something? Open a [discussion](https://github.com/PRODHOSH/quarry-ui/discussions) or ask in your pull request draft. There are no silly questions here.
