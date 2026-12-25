FROM node:22.23.5-alpine
WORKDIR /app
ENV NODE_ENV=production ADMIN_HOST=0.0.0.0 ADMIN_PORT=3002
COPY --chown=node:node server.mjs index.html app.js access.js catalog.js features.js beta.js styles.css ./
USER node
EXPOSE 3002
CMD ["node", "server.mjs"]
