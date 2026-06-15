# syntax=docker/dockerfile:1.7
# Multi-stage para que la imagen final no incluya devDependencies ni el código TS.

FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
COPY db ./db
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

# Solo runtime deps
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Artefactos compilados + SQL de init
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/db ./db

# Usuario no-root para que el container no corra como root.
RUN addgroup -S app && adduser -S app -G app
USER app

EXPOSE 8080
CMD ["node", "dist/index.js"]
