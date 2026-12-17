# Build the SPA, then serve it with nginx; /api is proxied to the api service.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
# TypeScript 7 ships its compiler as one package per platform. If package-lock.json was rewritten on
# another OS (for example by `npm install` on Windows), the Linux one can be missing: add it here.
RUN P="@typescript/typescript-$(node -p 'process.platform+"-"+process.arch')"; \
    [ -d "node_modules/$P" ] || npm install --no-save "$P@$(node -p 'require("./node_modules/typescript/package.json").version')"
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
