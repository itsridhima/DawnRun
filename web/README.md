# Dawn Run, mobile version

The phone-first browser game, built with three.js and Vite. It lives beside the Unreal project and does not touch it. This is the version we work on and ship.

    cd web
    npm install
    npm run dev      # play at http://localhost:5173
    npm run phone    # same, reachable from a phone on your Wi-Fi
    npm run build    # static site in web/dist

## What you play

- **Modes:** Survive the Night (stay alive 5 minutes until sunrise) or Five Missions (keycard, lab, cure, boss, helipad).
- **Difficulty:** Easy, Medium and Hard change how well you can see (fog, light, zombie markers) and the score multiplier.
- **Health and gear:** 100 HP plus Valorant-style armor, credits from kills, and a buy menu (B, or the BUY button).
- **Reload is manual** (R, or the RELOAD button).
- **Score:** personal bests are saved on the device for each mode and difficulty.

Solo changes from the Unreal game: hold F to get yourself back up (3, 2 or 1 tries by difficulty), scripted Dr. Vale lines instead of the AI server, and a smaller horde and boss for one player. All models, textures and sounds are generated in code.

## Deploying: GitHub and Vercel

Everything ships from the `mobile-version` branch of `https://github.com/itsridhima/DawnRun.git`.

    git push origin HEAD:mobile-version

Vercel project settings: Production Branch `mobile-version`, Root Directory `web`, Framework Preset Vite (build command `npm run build`, output `dist`). Each push to `mobile-version` deploys automatically.

When asked to "push it to GitHub and Vercel", Claude pushes to `mobile-version` and nothing else.
