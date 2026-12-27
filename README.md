<p align="center">
  <a href="https://quarry-ui.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-light.png">
      <img alt="Quarry UI" src=".github/assets/logo-dark.png" width="320">
    </picture>
  </a>
</p>

<p align="center">
  Free React components and full app templates, with real motion.<br>
  Copy one into your project with a single command. It is your code from then on.
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-111111?style=flat-square"></a>
  <img alt="shadcn registry" src="https://img.shields.io/badge/shadcn-registry-111111?style=flat-square">
</p>

<p align="center">
  <img alt="Quarry UI home" src=".github/assets/home.jpg" width="100%">
</p>

## Install something

```bash
npx shadcn@latest add https://quarry-ui.vercel.app/r/mega-footer.json
```

That copies the file into your project. Then use it:

```tsx
import { MegaFooter } from "@/components/mega-footer";

export default function Page() {
  return <MegaFooter brand="Northwind" />;
}
```

You need a React project with Tailwind and shadcn/ui. If you have not set shadcn up yet, run `npx shadcn@latest init` once first.

Read the [documentation](https://quarry-ui.vercel.app/docs/introduction) for the full guide, or grab the [PDF](https://quarry-ui.vercel.app/quarry-ui-documentation.pdf).

Prefer an AI tool? Open any component on the site, press **Copy prompt**, and paste it into Claude Code, Cursor, v0 or whatever you use.

## What is in it

| | |
|---|---|
| **Components** | Sections and elements: footers, pricing, testimonials, navbars, galleries, video, forms and more |
| **Templates** | Whole apps you install and make your own: AI Chat, File Manager, Learning Platform, Abyss. And seven 3D scroll websites: a night train, a pizzeria, a dentist, a salon, an eye clinic, a florist and a soda brand |
| **Backgrounds** | Living scenes for a hero or a whole page: liquid chrome, light beams, a marble coast, a painted valley with fireflies, a windy sea cliff, a lake under blossom, loops of molten glass, palm shadows on a wall, an erupting volcano, clouds pouring over a ridge, a rainy window you can wipe, the Milky Way, an ASCII aquarium and more. Each has controls and four looks |
| **Loaders** | Small loading motions |
| **Design systems** | DESIGN.md briefs for 78 well known brands, to hand to your AI tool |

<p align="center">
  <img alt="Components" src=".github/assets/components.jpg" width="49%">
  <img alt="Design systems" src=".github/assets/design.jpg" width="49%">
</p>

### Scroll websites

Each one is a full landing page that opens with a 3D film you play by scrolling. They work on phones, respect reduced motion, and come with a menu, prices and a booking or order form.

<p align="center">
  <a href="https://quarry-ui.vercel.app/templates"><img alt="Seven scroll website templates: Corvelle, Tizzone, Mintwell, Ondée, Aperta, Field Day and Tickle" src=".github/assets/scroll-sites.jpg"></a>
</p>

```bash
npx shadcn@latest add https://quarry-ui.vercel.app/r/tickle.json
```

### Skill for AI agents

Want a scroll website that isn't a template? The `3d-scroll-websites` skill teaches your AI agent how we make them: it asks a few questions, finds an idea that fits the business, makes the pictures with the image tool you have, builds the film and checks its own work.

```bash
npx skills add PRODHOSH/quarry-ui --skill 3d-scroll-websites
```

Then ask for what you want, for example "build a 3D scroll website for my bakery". The files are in [skills/3d-scroll-websites](skills/3d-scroll-websites).

## A few rules we keep

- **Your theme, not ours.** Components only use shadcn tokens, so they match your colours and dark mode.
- **One file each.** Open it and you can read the whole thing.
- **Motion that explains.** Things move to show what changed, never just to show off.

## Run it locally

```bash
git clone https://github.com/PRODHOSH/quarry-ui.git
cd quarry-ui
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). Sign in and bookmarks need a free [Supabase](https://supabase.com) project. Copy `.env.example` to `.env.local`, fill in the two keys, and run the files in `supabase/migrations` in order. The site works without it.

## Add a component

1. Create `registry/quarry/<name>.tsx` with a named export and a `className` prop.
2. Add it to `registry.json` and give it a preview in `registry/demos.tsx`.
3. Run `npm run registry:build`, then `node scripts/make-thumbs.mjs <name>` for its thumbnail.

The full checklist is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Roadmap

- [x] Components, backgrounds, loaders and eleven templates
- [x] Copy prompts for the major AI tools
- [ ] MCP server so agents can install components directly
- [x] Landing page templates with 3D scrolling
- [x] Agent skill for building 3D scroll websites
- [ ] More templates: portfolio, blog
- [ ] Pro collection

## Contributing

Pull requests are welcome, from a typo to a whole new component. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Found a security issue? Please see [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Contributors

<table>
  <tr>
    <td align="center" width="160">
      <a href="https://github.com/PRODHOSH"><img src="https://github.com/PRODHOSH.png?size=120" width="72" alt="PRODHOSH"></a><br>
      <a href="https://github.com/PRODHOSH"><b>PRODHOSH</b></a><br>
      <sub>Creator and maintainer</sub>
    </td>
    <td align="center" width="160">
      <a href="https://claude.com/claude-code"><img src="https://avatars.githubusercontent.com/u/81847?s=120&v=4" width="72" alt="Claude"></a><br>
      <a href="https://claude.com/claude-code"><b>Claude</b></a><br>
      <sub>Pair programmer</sub>
    </td>
    <td align="center" width="160">
      <a href="https://github.com/apps/vercel"><img src="https://avatars.githubusercontent.com/in/8329?s=120&v=4" width="72" alt="Vercel"></a><br>
      <a href="https://github.com/apps/vercel"><b>vercel[bot]</b></a><br>
      <sub>Web analytics setup</sub>
    </td>
    <td align="center" width="160">
      <a href="https://github.com/sanjayontech"><img src="https://github.com/sanjayontech.png?size=120" width="72" alt="sanjayontech"></a><br>
      <a href="https://github.com/sanjayontech"><b>sanjayontech</b></a><br>
      <sub>Hero Card Flight</sub>
    </td>
  </tr>
</table>

Want to see your name here? Read [CONTRIBUTING.md](CONTRIBUTING.md) and open a pull request.

## License

[MIT](LICENSE). Use it anywhere, no credit needed. Third party credits are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
