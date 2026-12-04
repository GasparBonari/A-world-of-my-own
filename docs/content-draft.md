# Content draft (step 4.1)

Extracted on 2026-12-04 from <https://gasparbonari.netlify.app/> and the
public READMEs / `package.json` files at <https://github.com/GasparBonari>.
Step 4.2 turned this into `src/content/*`, which is now the source of truth:
edit content there. This file stays as the record of where each fact came from.

Legend: **[site]** = copied from the portfolio, **[repo]** = from the GitHub
repo, **[check]** = an assumption to confirm, `TODO(owner)` = missing.

---

## Profile

- **name**: Gaspar Bonari [site]
- **role**: Full Stack Developer [site]
- **pitch**: `TODO(owner)` (one line; the site's hero only says "Hello, I'm Gaspar Bonari, Full Stack Developer")
- **location**: Remote [site]
- **photo**: `TODO(owner)` (optional)
- **about** [site, verbatim]:
  1. Hi, I am a curiosity-driven Full Stack Developer.
  2. My passion for web development began in my teenage years and has continued to grow ever since.
  3. With over five years of professional experience, I've had the opportunity to work across a wide range of technologies and real-world projects.
  4. I thrive on tackling new challenges and enjoy pushing myself to build thoughtful, high-quality solutions.
  5. I'm deeply committed to continuous learning, constantly refining my skills and expanding my expertise to stay current in an ever-evolving industry.
- **links**: LinkedIn <https://www.linkedin.com/in/gaspar-bonari/>, GitHub <https://github.com/GasparBonari> [site]

## Contact

- **email**: gasparbonari@gmail.com [site]
- **links**: LinkedIn, GitHub (as above) [site]
- **availability**: `TODO(owner)` (optional)

## Skills

The site lists one flat list [site]: JavaScript, TypeScript, React.js,
Next.js, Vue.js, Node.js, Express.js, React Native, Python, Jest, Cypress,
Docker, Tailwind, Git, Nginx, CSS/HTML, MongoDB.

Suggested grouping [check], with no levels until you set them:

- **Languages**: JavaScript, TypeScript, Python, CSS/HTML
- **Frontend**: React.js, Next.js, Vue.js, React Native, Tailwind
- **Backend & data**: Node.js, Express.js, MongoDB
- **Testing**: Jest, Cypress
- **Tooling & ops**: Docker, Git, Nginx
- **3D & games** [check, from the project repos, not the site's list]: Three.js, React Three Fiber, Phaser

## Experience

`TODO(owner)`: the site mentions "over six years of professional experience"
but names no employers. For each job: company, role, start, end, location,
summary, highlights, tech.

## Education

`TODO(owner)`: not on the site. The GitHub account has many `lab-*` repos
(Ironhack-style labs, `project-ironhack`), so maybe a web development
bootcamp at Ironhack [check]: confirm the institution, title and dates.

## CV

`TODO(owner)`: provide `public/cv.pdf` (the site doesn't link one).

---

## Projects

Order as on the site (001 → 009). For every project, `period`, `role`,
`responsibilities` and `challenges` are `TODO(owner)`: neither the site nor the
repos say them. Screenshots are copied to `public/content/projects/`.

### 1. SURFBIT: Beach Town
- **slug**: `surfbit`
- **summary** [repo]: More than a store. A world to explore. A pixel-art e-commerce site for a surf and lifestyle brand.
- **description** [repo]: Walk around a beach town, step into Boards, Wear, Gear, Goods, the Workshop or the Beach Club, inspect products in the world and place a demo order. Uses a mock commerce provider (demo catalogue and checkout).
- **tech** [repo]: Next.js 16, React 19, TypeScript, Phaser 3, Zustand, Vitest, Vercel
- **live**: <https://surfbit-surf.vercel.app/> [site] (the repo's homepage field says `surfbit-zeta.vercel.app` [check] which one is canonical)
- **repo**: <https://github.com/GasparBonari/SURFBIT>
- **image**: `surfbit.png` 1848×964

### 2. SkyGrid: Retro Pixel
- **slug**: `skygrid`
- **summary / description**: `TODO(owner)` (site title only: "SkyGrid")
- **tech**: `TODO(owner)` (no public repo found)
- **live**: <https://skygridops.vercel.app/> [site]
- **image**: `skygrid.png` 1825×960

### 3. Vertexa Labs: 3D Parallax
- **slug**: `vertexa`
- **summary / description**: `TODO(owner)`
- **tech** [repo, check]: React 19, TypeScript, Three.js, React Three Fiber, drei, Rapier, Vite
- **live**: <https://vertexalabs.vercel.app/> [site]
- **repo** [check]: <https://github.com/GasparBonari/3D_parallax> probably this one, but its homepage field points to `nexora-sepia.vercel.app`
- **image**: `vertexa.jpg` 1833×961 (re-encoded from a 1.1 MB PNG in 4.2)

### 4. ExoAstroverse: 3D Solar System
- **slug**: `exoastroverse`
- **summary / description**: `TODO(owner)`
- **tech** [repo, check]: React 18, Three.js, React Three Fiber, drei, GSAP, Vite
- **live**: <https://exoastroverse.vercel.app/> [site]
- **repo** [check]: <https://github.com/GasparBonari/space_three> probably this one (homepage field: `space-three-peach.vercel.app`)
- **image**: `exoastroverse.png` 720×400

### 5. SwiftCart: E-commerce
- **slug**: `swiftcart`
- **summary / description**: `TODO(owner)` (README is empty)
- **tech**: `TODO(owner)` (repo language: JavaScript)
- **live**: <https://e-swiftcart.netlify.app/> [site]
- **repo**: <https://github.com/GasparBonari/e-swiftcart>
- **image**: `swiftcart.png` 720×400

### 6. Dentist: Website
- **slug**: `dentist`
- **summary** [repo]: Portfolio website for a client, Dr. Rodrigo Cecilia, a dentist.
- **description** [repo]: Shows the dentist's expertise, certifications and services, before-and-after patient showcases, and a contact section for booking appointments. The client agreed to make the site open source.
- **role** [repo, check]: freelance/client work
- **tech** [repo]: HTML, CSS, JavaScript (Colorlib template base [check])
- **live**: <https://rodrigocecilia.netlify.app/> [site]
- **repo**: <https://github.com/GasparBonari/Dentist>
- **image**: `dentist.png` 720×400

### 7. Sofia's Stellar: 3D Game
- **slug**: `sofias-stellar`
- **summary** [repo]: A 3D space survival game built with Three.js.
- **description** [repo]: Sofia dreams of becoming an astronaut, and her ambition has pulled her into a dream world. The player helps her survive a cosmic adventure among stars, asteroids, the sun and a black hole, collecting resources against a time limit until she wakes up.
- **tech** [repo]: Three.js, JavaScript, Vite
- **live**: <https://sofiastellargame.netlify.app/> [site]
- **repo**: <https://github.com/GasparBonari/Sofia-s-Stellar>
- **image**: `sofias-stellar.jpg` 720×400

### 8. Hyades: Bank
- **slug**: `hyades`
- **summary** [repo]: A template bank: a marketing website plus a demo online-banking app (no data is saved).
- **description** [repo]: The website is a responsive bank landing site. The app has account balances and transaction history, transfers between accounts, and loan requests based on the current balance, with test accounts to log in.
- **tech** [repo]: HTML, CSS, JavaScript
- **live**: <https://hyadesbank.netlify.app/> [site]
- **repo**: <https://github.com/GasparBonari/Hyades-Online-Bank> and <https://github.com/GasparBonari/Hyades> [check] which to link
- **image**: `hyades.png` 720×400

### 9. Revelio: Guessing Game
- **slug**: `revelio`
- **summary / description**: `TODO(owner)` (README is empty)
- **tech**: `TODO(owner)` (repo language: JavaScript)
- **live**: <https://reveliogame.netlify.app/> [site]
- **repo**: <https://github.com/GasparBonari/Revelio>
- **image**: `revelio.png` 720×400

---

## Image alt text

Every screenshot needs a description in its `alt`. I'll draft them from the
images in 4.2 unless you write your own.
