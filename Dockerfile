FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.js index.html style.css app.js sw.js manifest.webmanifest icon-192.png icon-512.png ./
COPY lib ./lib
COPY api ./api
ENV PORT=3000 DATA_DIR=/app/data
VOLUME /app/data
EXPOSE 3000
HEALTHCHECK CMD wget -qO- http://127.0.0.1:3000/api/v1?op=health >/dev/null || exit 1
CMD ["node", "server.js"]
