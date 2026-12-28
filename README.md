# inu.bet pre-launch site

Plain HTML, CSS and JavaScript. No build step, no packages. Serve the folder and it runs.

    python3 -m http.server 8080

| File | What it is |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page |
| `config.js` | API address, Telegram link, launch month, blocked countries |
| `investors.html`, `investors.js`, `investors.css` | Investor page. The text is encrypted in the file and opens with a password |
| `assets/show/` | Screens and meme cards from the design file |
| `privacy.html` | Launch list privacy page. Draft, needs the company details and a legal check |
| `emails/emails.md` | Copy for the three emails |
| `assets/video/trailer.mp4` | The heist, 20 seconds, 1080p, dirty swagger soundtrack. Ends on Inu, not the title card, because the page headline sits over it |
| `assets/video/film.mp4`, `film-phone.mp4` | The full film, 43 seconds with sound (The heist and The chase). Opens from "Watch the film" and loads only then. 1080p for desktop, 720p for phones |
| `assets/video/trailer-phone.mp4` | The same film cut for tall screens, used at 760px wide and under |

## Preview mode
While `api` in `config.js` is empty, the form sends and saves nothing and always shows sample number 0412. **Do not go live with it empty.**

## What the devs need to build

`POST {api}/join`, JSON body:

    {"email":"a@b.co","name":"Lloyd","country":"CA","adult":true,"ref":"k3x9"}

`name` and `ref` can be empty strings. `country` is an ISO code. Success, status 200:

    {"number":57,"code":"abc123","dog":"moby"}

- `number`: the player's list number. The page pads it to four digits.
- `code`: their invite code. The page builds `{site}/?ref={code}`.
- `dog`: one of `max paws rug buried insider moby brenda`. Pick once and store it.

Errors, with JSON `{"error":"country"}` (403), `{"error":"email"}` (422), `{"error":"exists"}` (409), or anything else for a general failure.

Server rules:
- If the email is already on the list, return `{"error":"exists"}` (409) and email that address its card link. Never return the existing number or code to the browser.
- Check the country by IP as well as by the form. The browser check alone is easy to skip.
- Send a confirmation email. Only confirmed emails count, for the list and for invites.
- An invite counts once, when the friend confirms. Ignore a person inviting themselves.
- Limit requests per IP and add a bot check. The form has a hidden `website` field that the page already uses as a trap.
- Allow cross-origin requests from the site if the API is on another domain.
- Decide how many places one confirmed invite is worth. The page only says it moves you up.

## Before going live
- [ ] `api` and `telegram` set in `config.js`
- [x] Final trailer in place, and a new `poster.jpg`
- [ ] Blocked countries checked against the licence papers
- [ ] Company details in `privacy.html`, and a legal check of the page
- [ ] partners@inu.bet and help@inu.bet receive mail
- [ ] Hosting: GitHub Pages does not allow hosting an online business, so use the repo as the source and deploy to a host that accepts gambling sites
