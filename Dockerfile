# Mifos X community-app — Angular 22 image (spec MIFOS-NG-MIGRATION; AngularJS removed in S10).
# One Node stage builds everything with the Angular CLI (the app with Bootstrap 5, Chart.js and Font Awesome from npm,
# the Sass, static files); nginx serves the result. No Bower, Grunt, RequireJS, Compass or Ruby, and no platform pin:
# the image builds natively on arm64 and amd64.

# --- 1. Build
FROM node:22-alpine AS build
ARG GIT_SHA=unknown
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production \
 && node --test ng/tools/*.test.mjs \
 && ANGULAR_VERSION=$(node -p "require('@angular/core/package.json').version") \
 && test ! -d node_modules/angular \
 && node ng/tools/patch-legacy-index.mjs dist/mifos-ng/browser/index.html "$GIT_SHA" "$ANGULAR_VERSION"

# --- 2. Serve
FROM nginx:1.27-alpine
COPY --from=build /usr/src/app/dist/mifos-ng/browser /usr/share/nginx/html
COPY ng/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY ng/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
