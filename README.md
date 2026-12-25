# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

## Versions

The version shown on the profile page is the `version` of `package.json`. Bump it in each pull request that users will notice:

```bash
npm version minor --no-git-tag-version # new feature
npm version patch --no-git-tag-version # fix
```

Once merged on `master`, the `Tag version` workflow creates the matching git tag (`v1.2.0`).

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
