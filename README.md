# [franz-e.net](https://www.franz-e.net)

![Deployment Status](https://github.com/franz-net/franz-net.github.io/workflows/pages-ci/badge.svg)

Personal site. Static HTML and CSS, with a three.js scene that loads after the page is readable.

- `index.html`: all the copy
- `src/style.css`: styling
- `src/main.js`: facet switching and the checks that decide whether to load the scene
- `src/scene.js`: the 3D objects
- `src/contact.js`: sends the contact form to the service in `server/`
- `vite.config.js`: adds the content security policy at build time

```sh
npm install
npm run dev
```

Pushing to `main` builds the site and publishes it to the `gh-pages` branch. Pull requests are only built.

## Contact form service

`server/` is a small Node service with no dependencies. It checks each message and emails it through Resend. It runs on Railway at `contact.franz-e.net`; the site itself stays on GitHub Pages.

Railway settings: root directory `/server`, health check path `/healthz`, and these variables:

| Variable | Value |
| --- | --- |
| `RESEND_API_KEY` | A Resend key with sending access only |
| `MAIL_FROM` | A sender on a domain verified in Resend |
| `MAIL_TO` | The inbox that receives messages. Never commit it: this repo is public |
| `TURNSTILE_SECRET` | Cloudflare Turnstile secret key. Turns the human check on. Set it only after the matching site key is live in `index.html` |
| `ALLOWED_ORIGINS` | Optional. Defaults to the live site |

Run the tests with `cd server && npm test`.
