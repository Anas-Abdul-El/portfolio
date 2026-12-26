# Portfolio

Personal site of Anas Ahmad Abdul El: one continuous camera move through a ray-marched hall, with four backend projects explained along the way.

Each project has an interactive piece that runs its real rules. The logic lives in `src/lib` and links to the source file it was ported from.

## Run it

```sh
pnpm install
pnpm dev         # http://localhost:3000
pnpm test        # tests for the ported logic
pnpm typecheck
pnpm build       # static site in out/
```

Needs Node 24 or newer (the tests run TypeScript directly).

## Deploy

The build is fully static, so any static host works.

On Vercel: import the repository and deploy; Next.js is detected automatically. Set `NEXT_PUBLIC_SITE_URL` to the final address, for example `https://example.com`. It is used for canonical links, the sitemap and social previews.

## Edit it

- Projects: `src/content/projects.ts`
- Stack and interests: `src/content/stack.ts`, `src/content/interests.ts`
- Camera moves and colors of the hall: `src/components/scene/shots.ts`

After changing a shot, re-render the matching frame in `public/stills`. Those are shown when WebGL2 isn't available.

More in `docs/`: [research](docs/research.md), [art direction](docs/art-direction.md), [architecture](docs/architecture.md).
