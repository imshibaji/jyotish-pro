# Stage 1: Build Vite frontend & compile native sweph addon
FROM node:20-bookworm-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci || (rm -f package-lock.json && npm install --no-audit --no-fund)

COPY vite.config.js index.html knexfile.js ./
COPY public ./public
COPY src ./src
COPY server ./server
COPY seeds ./seeds

RUN npm run build
RUN npm prune --omit=dev

# Stage 2: Lightweight production runtime (Web App + API + MCP)
FROM node:20-bookworm-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3456 \
    HOST=0.0.0.0 \
    ALLOW_CORS=true \
    JYOTISH_DATA_DIR=/data

RUN mkdir -p /data

COPY --from=builder /app/package*.json /app/knexfile.js ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/server ./server
COPY --from=builder /app/seeds ./seeds
COPY --from=builder /app/src/data ./src/data
COPY --from=builder /app/dist ./dist

VOLUME ["/data"]

EXPOSE 3456

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3456)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/server.js"]
