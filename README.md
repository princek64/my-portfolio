# pixelprince.dev

My portfolio. Built with Next.js, Tailwind CSS and MDX, and hosted on Vercel.

## Run it

```bash
pnpm install
pnpm dev
```

It's at http://localhost:3000. The keys in `.env.example` are optional: without them there are no Pexels photos and no analytics.

## Where things are

- `content/` has the posts, and `content/work/` has the case studies.
- `app/config.ts` has the site's title, description and links.
- `app/work/work-data.tsx` and `app/components/showcase-data.ts` have the project lists.
- `app/playground/` has the experiments.
- `AGENTS.md` has the decisions for anyone, or any AI, working on the code. `.claude/skills/` has the steps for jobs that come up again.

## Checks

```bash
pnpm test    # the source: wording, pictures, caching, the pot
pnpm check   # the above, then a build, then the built site in Chrome
```

GitHub runs the same checks on every push, and looks for security holes in packages every Monday.

## Licence

MIT
