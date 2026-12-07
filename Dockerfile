FROM node:20-alpine

WORKDIR /app

# Install production dependencies first for better Docker layer caching
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy application source files
COPY --chown=node:node server.js ./
COPY --chown=node:node models ./models
COPY --chown=node:node routes ./routes
COPY --chown=node:node public ./public

ENV NODE_ENV=production
ENV PORT=3000

USER node

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
