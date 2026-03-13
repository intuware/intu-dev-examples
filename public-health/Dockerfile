FROM node:22-alpine AS build
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src/ src/
RUN npm run build

FROM node:22-alpine
RUN apk add --no-cache tini && npm install -g intu-dev
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json /app/tsconfig.json ./
COPY src/ src/
COPY intu.yaml intu.*.yaml ./
COPY .env* ./
RUN mkdir -p /app/output /app/input /app/input/processed
EXPOSE 6661 6663 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://localhost:3000/ || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["intu", "serve", "--dir", ".", "--profile", "prod"]
