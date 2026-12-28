FROM node:24-slim AS build
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@11.28.0
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN DATABASE_URL=postgres://x:x@localhost:5432/x pnpm --filter @memehub/api db:generate
RUN pnpm build

FROM build AS api
ENV NODE_ENV=production
WORKDIR /app/apps/api
CMD ["sh", "-c", "pnpm db:deploy && exec node dist/index.js"]

FROM caddy:2-alpine AS web
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/apps/web/dist /srv