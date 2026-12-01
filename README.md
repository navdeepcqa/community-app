# MifosX Community App [![Join the chat at https://gitter.im/openMF/community-app](https://badges.gitter.im/openMF/community-app.svg)](https://gitter.im/openMF/community-app?utm_source=badge&utm_medium=badge&utm_campaign=pr-badge&utm_content=badge)  [![Build Status](https://travis-ci.com/openMF/community-app.svg?branch=develop)](https://travis-ci.com/github/openMF/community-app)  [![Docker Hub](https://img.shields.io/docker/pulls/openmf/community-app.svg)](https://hub.docker.com/r/openmf/community-app)  [![Docker Build](https://img.shields.io/docker/cloud/build/openmf/community-app.svg)](https://hub.docker.com/r/openmf/community-app/builds)

This is the default web application built on top of the MifosX platform for the mifos user community. It is a Single-Page App (SPA) written in web standard technologies like JavaScript, CSS and HTML5. It leverages common popular frameworks/libraries such as AngularJS, Bootstrap and Font Awesome.


## Getting started / Online Demo

The latest version of this UI is continuously re-deployed immediately (CI/CD) at openmf.github.io/community-app every time a Pull Request with a new feature or bugfix is merged.  You should always specify the backend via `baseApiUrl` (see details below), so for example to access the https://www.fineract.dev online demo environment, use:

https://openmf.github.io/community-app?baseApiUrl=https://demo.fineract.dev&tenantIdentifier=default

## Building from source

The app is built by the Angular 22 CLI (it runs the AngularJS screens inside an Angular hybrid shell; see
[ng/README.md](ng/README.md)). There is no Bower, Grunt, Compass or Ruby step any more.

1. Install Node.js 22 (https://nodejs.org) and clone this repository (default branch is `develop`):

   ```
   git clone https://github.com/openMF/community-app.git
   cd community-app
   ```

2. Install the dependencies and build:

   ```
   npm ci
   npm run build
   ```

   The site is written to `dist/mifos-ng/browser`. Serve that folder with any static web server, for example
   `npx http-server dist/mifos-ng/browser -p 9002`, and open http://localhost:9002/?baseApiUrl=https://localhost:8443&tenantIdentifier=default.

3. For development, `npm run watch` rebuilds on every change.

You are done.

### Connecting to a MifosX Platform using OAuth 2 authentication:

Edit the value of property "security" in <a href="https://github.com/openMF/community-app/blob/develop/app/scripts/modules/configurations.js#L6">configurations.js</a> to "oauth".

### Connecting to a MifosX Platform running on a different host:

By default, when the app is running from the local filesystem, it will connect to the platform (fineract-provider REST API) deployed on demo.mifos.io, but that environment is no longer actively updated; we recommend using https://www.fineract.dev instead, as above.

The app connects to the platform running on the same host/port when deployed on a server.

If you want to connect to the Fineract API running elsewhere, then append the `baseApiUrl` and `tenantIdentifier` as query parameters, for example:

* http://localhost:9002/?baseApiUrl=https://localhost:8443&tenantIdentifier=default if you are running the Fineract backend locally; note that because of the default self signed SSL certification, on the first time use (or after you have cleared the cookies from your browser), you will need to first bypass the security warning by accepting the SSL in your browser by going once to https://localhost:8443/fineract-provider/api/v1&tenantIdentifier=default and accepting it.

* http://localhost:9002/?baseApiUrl=https://demo.fineract.dev&tenantIdentifier=default to use https://www.fineract.dev which always automatically runs the very latest Fineract back-end


## Adding dependencies

Add libraries with `npm install --save-exact <package>@<version>`. A legacy AngularJS library or source file must
also be added, in load order, to `ng/tools/legacy-scripts.mjs` (then run `node ng/tools/legacy-scripts.mjs --write`).
Libraries that are not on npm go under `ng/vendor/<name>/<version>/` with their licence.

## Build tasks

| Task | Command |
|---|---|
| Production build | `npm run build` |
| Development build, rebuilt on change | `npm run watch` |
| Angular unit tests | `npm test` |
| Build-tool tests (script order, DI annotations, host page) | `npm run test:tools` |

### Docker

This project publishes a Docker image (since #[3112](https://github.com/openMF/community-app/issues/3112)) available on https://hub.docker.com/r/openmf/community-app/.  Our [Dockerfile](Dockerfile) builds the current repo with Node.js and the Angular CLI and deploys the app on Nginx, which is exposed on port 80 within the container.  It can be used like this to access the webapp on http://localhost:9090 in your browser:

    docker run --name community-app -it -p 9090:80 openmf/community-app


To locally build this Docker image from source (after `git clone` this repo), run:
```
docker build -t mifos-community-app .
```
You can then run a Docker Container from the image above like this:
```
docker run --name mifos-ui -it -d -p 80:80 mifos-community-app
```

Access the webapp on http://localhost in your browser.


### Compile sass to css

The legacy stylesheet `app/styles-dev/styles.scss` is compiled by `npm run build`.

## Running the tests

`npm test` and `npm run test:tools`. The old Jasmine specs in `test/` ran through RequireJS and Grunt/Karma and are
no longer wired to a runner; their scenarios are covered by the migration's ContextQA test suites.

## Getting Started doc

https://docs.google.com/document/d/1oXQ2mNojyDFkY_x4RBRPaqS-xhpnDE9coQnbmI3Pobw/edit#heading=h.vhgp8hu9moqn

## Contribution guidelines

Please read the <a href="https://github.com/openMF/community-app/blob/develop/Contributing.md" >contribution guidelines</a>

Note: This application will hit the demo server by default.
