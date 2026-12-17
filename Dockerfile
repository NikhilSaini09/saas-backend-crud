FROM node:26-bookworm-slim AS base
WORKDIR /app
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/

FROM base AS builder
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY prisma.config.ts ./
COPY src ./src
ENV POSTGRES_DB_URL=postgresql://build:build@localhost:5432/build
RUN npm run prisma:generate && npm run build

FROM base AS runner
ENV NODE_ENV=development
WORKDIR /app
COPY package*.json ./
RUN npm ci && npm cache clean --force
COPY --from=builder /app/dist ./dist
EXPOSE 4000
CMD ["node", "dist/main.js"]