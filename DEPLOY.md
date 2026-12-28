# Deploying inu.bet

Static site. No build step, no packages, no environment variables.

**Do not deploy until Lloyd says the page is approved.**

## Steps
1. Put the whole folder in a private GitHub repo, images, fonts and videos included. The largest file is film.mp4 at 12 MB, so Git LFS is not needed.
2. Serve the folder root as static files. `index.html` is the home page, the other pages are `privacy.html` and `investors.html`.
3. Do not use GitHub Pages: its rules do not allow hosting an online business. Check that the host accepts gambling sites before you point the domain at it.
4. Point inu.bet at the host, with HTTPS on and www redirected to the bare domain.

## Server settings
- Serve `.mp4` as `video/mp4` and allow range requests. Safari will not play the trailer without them.
- Cache `assets/` for a long time. Do not cache `index.html`, `config.js`, `app.js` or `styles.css` for more than a few minutes.
- Do not publish `README.md`, `DEPLOY.md` or `emails/`.

## Leave as they are
- The wording, the blocked countries list, the 18+ tick box and the footer.
- `api: ""` in `config.js` is preview mode: the form sends nothing and saves nothing. **A public launch needs the real sign-up address there.** README.md has the API.

## Investor page
- `investors.html` holds the investor text encrypted. Copy the file exactly as it is. It cannot be edited by hand.
- It only opens on https or localhost.
- Never put the password in the repo, an issue, a commit or a log. Lloyd has it.
- To change the text or the password, ask Lloyd for a new `investors.html`.

## Staging first
Put it on a password-protected staging address and send Lloyd the link. Add `<meta name="robots" content="noindex">` to both pages on staging only, and take it out for the live site.

## Check after deploying
- The silent trailer loops behind the headline on a real iPhone and a real Android phone, tall and full screen.
- "Watch the film" opens the 43 second film with sound, on a phone and a computer. Close it and the background trailer carries on.
- On a computer the wide trailer plays instead.
- Joining with a test email gives a real number, not 0412, and the confirmation email arrives.
- A blocked country is refused.
- `investors.html` refuses a wrong password and opens with the right one.
- The link preview shows an image when inu.bet is pasted into Telegram and X.
