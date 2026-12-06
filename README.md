# Maison Aveline — Boutique One-Page Template

A responsive, dependency-free boutique website built with plain HTML, CSS and JavaScript. All photography, fonts and icons are local, so the site works on GitHub Pages without a build step or third-party asset requests.

## Preview locally

Open `index.html` directly, or serve the folder for the most consistent browser behavior:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy to GitHub Pages

1. Create a GitHub repository.
2. Upload **the contents of this folder** to the repository root, including `.nojekyll`.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/(root)`, then save.

Your site will be available at the GitHub Pages URL shown in that settings panel. No GitHub Actions workflow or package installation is required.

## Included sections and features

- Full-screen editorial hero with scroll-driven treatment
- Brand philosophy and curated product collection
- Working category filters and product quick-view dialogs
- Size selection and a shopping bag saved in this browser’s local storage
- Email-based reservation handoff; no simulated payment or checkout
- Horizontal lookbook with accessible previous/next controls
- Brand story, material standards, services and testimonials
- Journal articles with readable in-page dialogs
- Boutique address, opening hours and contact links
- Appointment and newsletter forms with native validation and email handoff
- FAQ, newsletter, full footer and mobile navigation
- Keyboard-accessible native dialogs, visible focus states and reduced-motion support

## Customize

- **Brand and page copy:** edit `index.html`.
- **Colors, spacing and layout:** edit the tokens and rules in `styles.css`.
- **Products:** edit the `products` object in `script.js` and the matching product cards in `index.html`.
- **Boutique email:** replace `hello@maisonaveline.example` in `index.html` and update `boutiqueEmail` near the top of `script.js`.
- **Address, phone and social links:** replace the illustrative values in `index.html`.
- **Images:** replace files in `assets/images/`, keeping the same file names or updating their references. Add appropriate credits in `CREDITS.md`.

### Forms and shopping bag

This is a static template. Appointment requests, reservations and newsletter requests open the visitor’s email application with a prepared message; the website does not transmit or store form submissions. The shopping bag is stored only in the current browser and is not synchronized between devices. Connect your preferred backend or form service before using these features in production. Replace the illustrative contact details before launch.

## File structure

```text
index.html
styles.css
script.js
.nojekyll
README.md
CREDITS.md
assets/
  favicon.svg
  fonts/
  images/
```

## Browser support

Designed for current versions of Chrome, Edge, Firefox and Safari. It uses native `<dialog>`, CSS Grid, custom properties and `prefers-reduced-motion`. No framework, package manager, API key or build tool is needed.

See `CREDITS.md` for photography and font sources.
