# [franz-e.net](https://www.franz-e.net)

![Deployment Status](https://github.com/franz-net/franz-net.github.io/workflows/pages-ci/badge.svg)

Personal site. Static HTML and CSS, with a three.js scene that loads after the page is readable.

- `index.html`: all the copy
- `src/style.css`: styling
- `src/main.js`: facet switching and the checks that decide whether to load the scene
- `src/scene.js`: the 3D objects
- `src/contact.js`: sends the contact form through Web3Forms (the key is in `index.html`)
- `vite.config.js`: adds the content security policy at build time

```sh
npm install
npm run dev
```

Pushing to `main` builds the site and publishes it to the `gh-pages` branch. Pull requests are only built.
