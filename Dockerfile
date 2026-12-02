FROM node:24-alpine AS base
WORKDIR /app
COPY package*.json ./
FROM base AS test
RUN npm ci --fetch-retries=5 --fetch-timeout=600000 --no-audit --no-fund
COPY src ./src
COPY test ./test
RUN npm test
FROM base AS runtime
ENV NODE_ENV=production
RUN npm ci --omit=dev --fetch-retries=5 --fetch-timeout=600000 --no-audit --no-fund
COPY src ./src
USER node
EXPOSE 7511
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||7511)+'/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/servidor.js"]
