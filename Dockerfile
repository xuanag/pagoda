# Chánh Điện Online: web + chat (sourcecodes/server/server.mjs)
# Build:  docker build -t chanhdien .
# Run:    docker run -p 8080:8080 -e ADMIN_TOKEN=... chanhdien
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# dependencies first so they are cached between code changes
COPY sourcecodes/server/package.json sourcecodes/server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev && npm cache clean --force

# only what the server publishes: the site + the server itself (no live/, docs/, deploy/)
COPY sourcecodes/index.html sourcecodes/admin.html ./
COPY sourcecodes/assets ./assets
COPY sourcecodes/server/server.mjs sourcecodes/server/blocked-words.txt ./server/

# inside a container the server must listen on all interfaces; the platform's proxy is in front
ENV HOST=0.0.0.0 \
    PORT=8080

USER node
EXPOSE 8080
CMD ["node", "server/server.mjs"]
