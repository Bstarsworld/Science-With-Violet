# Planet Violet game server. Small Node image, runs as a normal (non-root) user.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production DB_FILE=/data/violet.db
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
COPY test ./test
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8787 8788
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8787/health || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "src/main.ts"]
