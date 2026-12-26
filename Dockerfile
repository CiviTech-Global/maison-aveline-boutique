# The whole shop in one image: storefront and API on one origin.
FROM node:24-slim AS build
WORKDIR /shop
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY studio/package.json studio/
RUN npm ci --no-audit --no-fund
COPY tsconfig.base.json ./
COPY scripts scripts
COPY packages packages
COPY apps apps
ARG SITE_URL=http://localhost:8787
ENV SITE_URL=$SITE_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build:full

FROM node:24-slim
WORKDIR /shop
ENV NODE_ENV=production PORT=8787 WEB_DIR=apps/web/dist-full
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN npm ci --omit=dev --workspace @noire/api --workspace @noire/shared --no-audit --no-fund && npm cache clean --force
COPY packages/shared packages/shared
COPY apps/api/src apps/api/src
COPY apps/api/migrations apps/api/migrations
COPY --from=build /shop/apps/web/dist-full apps/web/dist-full
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://localhost:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "apps/api/src/server.ts"]
