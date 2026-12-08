FROM node:24-alpine

ENV NODE_ENV=production

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev \
    && npm cache clean --force \
    && mkdir logs \
    && chown node:node logs

COPY --chown=node:node . .

USER node

EXPOSE 5000

CMD ["node", "server.js"]