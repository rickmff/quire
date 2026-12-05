FROM mcr.microsoft.com/playwright:v1.65.1-noble
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.mjs ./
ENV PORT=8080 MEDIA_DIR=/data/media
EXPOSE 8080
CMD ["node", "server.mjs"]
