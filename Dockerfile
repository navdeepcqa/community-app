# Mifos X community-app — Angular 22 hybrid image (spec MIFOS-NG-MIGRATION, slice S0a).
# Stage 1 builds the legacy AngularJS app with the existing Grunt/Bower/Compass toolchain (removed in slice S0b).
# Stage 2 builds the Angular 22 shell. Stage 3 serves both from nginx with the hybrid index.html and version.json.

# --- 1. Legacy AngularJS build (amd64 only: phantomjs, used by the legacy test tooling, has no arm64 binary)
FROM --platform=linux/amd64 timbru31/ruby-node:2.7 AS legacy
WORKDIR /usr/src/app
ENV PATH=/usr/src/app/node_modules/.bin:$PATH
RUN npm install -g bower grunt-cli
COPY package.json /usr/src/app/package.json
COPY . /usr/src/app
RUN rm -rf ng
RUN bower --allow-root install
RUN npm install
RUN bundle install
RUN grunt prod

# --- 2. Angular 22 shell
FROM node:22-alpine AS ng
WORKDIR /usr/src/ng
COPY ng/package.json ng/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY ng/ ./
RUN npx ng build --configuration production \
 && node --test tools/patch-legacy-index.test.mjs

# --- 3. Assemble the hybrid page
FROM node:22-alpine AS assemble
ARG GIT_SHA=unknown
WORKDIR /out
COPY --from=legacy /usr/src/app/dist/community-app/ ./
COPY --from=ng /usr/src/ng/dist/mifos-ng/browser/ ./ng/
COPY --from=ng /usr/src/ng/tools/patch-legacy-index.mjs /tools/patch-legacy-index.mjs
COPY --from=ng /usr/src/ng/node_modules/@angular/core/package.json /tools/angular-core.json
COPY --from=legacy /usr/src/app/app/bower_components/angular/package.json /tools/angularjs.json
RUN ANGULAR_VERSION=$(node -p "require('/tools/angular-core.json').version") \
 && ANGULARJS_VERSION=$(node -p "require('/tools/angularjs.json').version") \
 && test "$ANGULARJS_VERSION" = "1.8.3" \
 && node /tools/patch-legacy-index.mjs index.html "$GIT_SHA" "$ANGULAR_VERSION" "$ANGULARJS_VERSION"

# --- 4. Serve
FROM nginx:1.27-alpine
COPY --from=assemble /out /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
