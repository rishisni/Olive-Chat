FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY prisma ./prisma
RUN npx prisma generate

COPY . .

RUN chmod +x scripts/entrypoint.sh

EXPOSE 4000

CMD ["sh", "scripts/entrypoint.sh"]
