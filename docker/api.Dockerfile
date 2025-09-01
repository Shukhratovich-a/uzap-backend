FROM node:20-alpine

RUN apk add --no-cache python3 make g++ # если нужны нативные модули
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

WORKDIR /usr/src/app

COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/api ./apps/api

# Устанавливаем зависимости (включая dev) для компиляции/наблюдения
RUN pnpm -C apps/api install

EXPOSE 3000
CMD ["pnpm", "-C", "apps/api", "start"]
