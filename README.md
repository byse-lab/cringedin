# CringedIn

A local preview of a professional network. The feed publishes two things: a job opening, or a note that someone is looking for work.

There is no status post, no article, and no announcement. Comments stay short and attached to one of those posts. Messages and applications stay off the feed.

## Run it locally

```bash
npm install
npm test
npm run dev
```

Open [http://127.0.0.1:5173/cringedin/](http://127.0.0.1:5173/cringedin/).

Every sample account uses the password `notice`. Mara Ellison is a good place to start: she is hiring, and she already has messages.

Accounts live in this browser only. Restore sample data from your own profile if you want the original board back.

## Build a static site

`npm run build` writes a static site to `dist/`. Asset paths use the project base `/cringedin/`, so the folder can sit on GitHub Pages at `https://<user>.github.io/cringedin/`. Deep links fall back through `dist/404.html`. `dist/.nojekyll` is included so Pages serves every file.

```bash
npm run build
```

This preview is not deployed.
