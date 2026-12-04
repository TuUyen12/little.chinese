FROM node:22.22.0-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    LITTLE_PRELOAD_SPEECH=true \
    LITTLE_SPEECH_MODEL_DIR=/app/.little-data/speech-model

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY speech-recognition.js ./
RUN install -d -o node -g node /app/.little-data /app/.little-data/speech-model
USER node
RUN node speech-recognition.js

COPY server.js database.js dictionary.js vocabulary-xlsx.js writing-data.js ./
COPY public ./public
COPY data ./data

EXPOSE 8080
CMD ["node", "server.js"]
