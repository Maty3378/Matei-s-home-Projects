# Matei's Homelab

My notebook for everything I self-host at home: Home Assistant, TrueNAS, the \*arr media stack, Frigate for the cameras, and a dashboard I'm building myself.

**Live site:** https://maty3378.github.io/Matei-s-home-Projects/

## How it's built

Plain HTML and CSS, plus a bit of vanilla JavaScript. No framework and no build step: the files in this repo are exactly what gets served.

What the JavaScript adds (the content itself reads fine without it):

- light/dark theme that follows the system setting until you pick one
- search, area filters and expand/collapse for the field notes (`/` jumps to the search box)
- a `#` link on every note that copies a direct link to it, and copy buttons on code blocks
- a photo viewer you can page through with the arrow keys
- the nav highlights the section you're reading

## What's where

```
index.html      the whole site
404.html        not-found page (GitHub Pages picks it up automatically)
style.css       all the styles; the colours are custom properties at the top
script.js       the interactive bits
theme-init.js   sets the theme before the page paints (own file because the CSP blocks inline scripts)
fonts/          self-hosted fonts + their licences, so nothing is loaded from Google
images/         photos; the -640 / -760 files are the small versions used in the grid
robots.txt      crawler rules + where the sitemap is
sitemap.xml     sitemap (it's one page)
.nojekyll       tells GitHub Pages to serve the files as they are
```

## Running it locally

Any static file server works, for example:

```
python3 -m http.server 8000
```

then open http://localhost:8000. Opening `index.html` straight from disk mostly works too, but the copy buttons need `http://localhost` or `https`. The 404 page uses absolute `/Matei-s-home-Projects/` paths, so it only looks right on GitHub Pages.

## Adding a field note

Copy one of the `<details class="note">` blocks in `index.html`, give it a new `id` (that's its permalink, so don't change it afterwards) and set `data-tag` to one of the filter names. The counts on the filter buttons update themselves.

## Deploying

GitHub Pages serves it straight from the root of `main`. There's no CI or workflow file, pushing to `main` is all it takes.

## AI use

The homelab, the photos, and the problems in the field notes are all mine. That stuff actually happened on my server.

I used Claude Code as a coding assistant along the way. It helped me write and check the HTML, CSS and JavaScript, organise the files, and run some final checks before shipping.

## License

- **Code and text** (HTML, CSS, JS, the writing): MIT, see [LICENSE](LICENSE).
- **Fonts** in `fonts/` are *not* covered by the MIT license. Bricolage Grotesque,
  IBM Plex Sans and IBM Plex Mono are under the SIL Open Font License 1.1; each
  font's license sits next to it in `fonts/`. "Plex" is a Reserved Font Name of IBM.
- **Product names and logos** (TrueNAS, Home Assistant, Plex, Jellyfin, Frigate,
  etc.) belong to their owners. I'm not affiliated with any of them.

---

Still very much a work in progress, and that's kind of the point.
