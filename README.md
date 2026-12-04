# MifosX Community App [![Join the chat at https://gitter.im/openMF/community-app](https://badges.gitter.im/openMF/community-app.svg)](https://gitter.im/openMF/community-app?utm_source=badge&utm_medium=badge&utm_campaign=pr-badge&utm_content=badge)  [![Build Status](https://travis-ci.com/openMF/community-app.svg?branch=develop)](https://travis-ci.com/github/openMF/community-app)  [![Docker Hub](https://img.shields.io/docker/pulls/openmf/community-app.svg)](https://hub.docker.com/r/openmf/community-app)  [![Docker Build](https://img.shields.io/docker/cloud/build/openmf/community-app.svg)](https://hub.docker.com/r/openmf/community-app/builds)

This is the default web application built on top of the MifosX platform for the mifos user community. It is a Single-Page App (SPA) built with **Angular 22** (standalone components, Angular Router with hash `#/` URLs, `@ngx-translate`), Bootstrap 3 styles and Font Awesome. It is built by the Angular CLI; there is no AngularJS, RequireJS, Bower, Grunt, Compass or Ruby any more.

## Getting started / Online Demo

The latest version of this UI is continuously re-deployed immediately (CI/CD) at openmf.github.io/community-app every time a Pull Request with a new feature or bugfix is merged.  You should always specify the backend via `baseApiUrl` (see details below), so for example to access the https://www.fineract.dev online demo environment, use:

https://openmf.github.io/community-app?baseApiUrl=https://demo.fineract.dev&tenantIdentifier=default

## Building from source

1. Install Node.js 22 (https://nodejs.org; npm 11 as pinned in `package.json` `packageManager`) and clone this repository (default branch is `develop`):

   ```
   git clone https://github.com/openMF/community-app.git
   cd community-app
   ```

2. Install the dependencies and run the development server:

   ```
   npm ci
   npm start
   ```

   `npm start` (`ng serve`) serves the app on http://localhost:4200 and reloads on every change. Open
   http://localhost:4200/?baseApiUrl=https://localhost:8443&tenantIdentifier=default to use a local Fineract.

3. Production build:

   ```
   npm run build
   ```

   The site is written to `dist/mifos-ng/browser`. Serve that folder with any static web server, for example
   `npx http-server dist/mifos-ng/browser -p 9002`, and open http://localhost:9002/?baseApiUrl=https://localhost:8443&tenantIdentifier=default.
   `./build.sh` does the same as CI/Docker: `npm ci`, the production build, the tool tests, and stamps the build
   (`<meta name="build">` and `version.json` with the git commit).

### Connecting to a MifosX Platform using OAuth 2 authentication:

Set `SECURITY` in [`ng/src/app/core/session.service.ts`](ng/src/app/core/session.service.ts) to `'oauth'` and rebuild.

### Connecting to a MifosX Platform running on a different host:

The app connects to the platform (fineract-provider REST API) on the same host/port it is served from (`https://<host>[:port]`). On `*.mifos.io` hosts the tenant is taken from the host name.

If you want to connect to the Fineract API running elsewhere, then append the `baseApiUrl` and `tenantIdentifier` as query parameters, for example:

* http://localhost:9002/?baseApiUrl=https://localhost:8443&tenantIdentifier=default if you are running the Fineract backend locally; note that because of the default self signed SSL certification, on the first time use (or after you have cleared the cookies from your browser), you will need to first bypass the security warning by accepting the SSL in your browser by going once to https://localhost:8443/fineract-provider/api/v1&tenantIdentifier=default and accepting it.

* http://localhost:9002/?baseApiUrl=https://demo.fineract.dev&tenantIdentifier=default to use https://www.fineract.dev which always automatically runs the very latest Fineract back-end

### Runtime configuration

Files under `app/` are copied into the build at the same URLs and can be edited in a deployed site without rebuilding:

| File | Purpose |
|---|---|
| `app/scripts/config/UIconfig.json` | Hidden/read-only loan form fields and white-label login page options (`enableUIDisplayConfiguration`) |
| `app/scripts/config/LogoConfig.json` | Per-tenant logos |
| `app/release.json` | Version and release date shown on the login page (`./release.sh <version> <date>`) |
| `app/global-translations/locale-*.json` | UI labels per language (add new labels to `locale-en.json`) |
| `app/angular/i18n/locale_*.json` | Date/number formats per language |

## Adding dependencies

Add libraries with `npm install --save-exact <package>@<version>`. Libraries that are not on npm go under
`ng/vendor/<name>/<version>/` with their licence.

## Build tasks

| Task | Command |
|---|---|
| Development server (http://localhost:4200) | `npm start` |
| Production build → `dist/mifos-ng/browser` | `npm run build` |
| Development build, rebuilt on change | `npm run watch` |
| Angular unit tests (Vitest, jsdom) | `npm test` |
| Build-tool tests (host page stamping) | `npm run test:tools` |
| Full build as CI/Docker do it (+ build stamp) | `./build.sh` |
| WAR for a servlet container | `gradle war` (see below) |

Continuous integration: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `npm ci`, the production build,
`npm test`, `npm run test:tools`, `npm audit --omit=dev --audit-level=high` and a Docker image build (no push) on every
push and pull request to `develop` and `master`.

### Docker

This project publishes a Docker image (since #[3112](https://github.com/openMF/community-app/issues/3112)) available on https://hub.docker.com/r/openmf/community-app/.  Our [Dockerfile](Dockerfile) builds the current repo with Node.js 22 and the Angular CLI and serves `dist/mifos-ng/browser` with Nginx ([`ng/nginx/default.conf`](ng/nginx/default.conf)), exposed on port 80 within the container.  It can be used like this to access the webapp on http://localhost:9090 in your browser:

    docker run --name community-app -it -p 9090:80 openmf/community-app


To locally build this Docker image from source (after `git clone` this repo), run:
```
docker build --build-arg GIT_SHA=$(git rev-parse --short=8 HEAD) -t mifos-community-app .
```
You can then run a Docker Container from the image above like this:
```
docker run --name mifos-ui -it -d -p 80:80 mifos-community-app
```

Access the webapp on http://localhost in your browser.

### WAR (servlet container)

`gradle war` (Gradle 7 or newer) runs `./build.sh` and packages `dist/mifos-ng/browser` plus `app/WEB-INF/web.xml`
into `build/libs/community-app-<version>.war`; the WAR root serves `index.html`, and because routes are hash URLs the
container needs no rewrite rules. Deploy it as `ROOT.war` (or under any context path). `gradle war -PskipUiBuild`
packages an existing build; `gradle publishToMavenLocal` installs it as
`org.mifosplatform.angularui:community-app`.

### Styles

The stylesheet `app/styles-dev/styles.scss` (Sass, Bootstrap 3 via `bootstrap-sass`) is compiled by the Angular CLI as
part of `npm run build` / `npm start`.

## Running the tests

`npm test` runs the Angular unit tests (Vitest + jsdom, `*.spec.ts` next to the code) and `npm run test:tools` the
Node tests of the build tools in `ng/tools/`. End-to-end scenarios are covered by the ContextQA test suites.

## Developer guide

See [Getting-Started.md](Getting-Started.md) for the code layout and [ng/README.md](ng/README.md) for build details
and the migration history.

## Contribution guidelines

Please read the <a href="https://github.com/openMF/community-app/blob/develop/Contributing.md" >contribution guidelines</a>
