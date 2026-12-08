# RupeeEMI — Indian Loan EMI Calculator & Financial Guides

A fast, zero-dependency, AdSense-ready EMI Calculator website built with plain HTML, CSS, and vanilla JavaScript. Designed for Indian borrowers (`₹` / `en-IN` lakh-crore formatting), works offline by opening `index.html`, and deploys directly to GitHub Pages or Netlify.

---

## Site Architecture

- **Calculators:** `index.html`, `home-loan-emi-calculator.html`, `car-loan-emi-calculator.html`, `personal-loan-emi-calculator.html`
- **Financial Guides (`/guides/`):** `guides/index.html` hub + 6 standalone long-form guides (`how-prepayment-reduces-home-loan-emi.html`, `reducing-balance-vs-flat-interest-rate.html`, `fixed-vs-floating-interest-rate.html`, `ideal-emi-to-income-ratio.html`, `how-credit-score-impacts-loan-emi.html`, `loan-amortization-schedule-explained.html`)
- **Trust & Legal:** `about.html`, `contact.html` (Web3Forms + accessible validation), `privacy-policy.html` (Google AdSense / DoubleClick DART disclosure), `terms.html` (Financial Disclaimer), `404.html` (GitHub Pages not-found fallback)
- **Assets, SEO & Checks:** `css/style.css`, `js/calculator.js`, `js/main.js`, `favicon.svg`, `sitemap.xml`, `robots.txt`, `scripts/verify.mjs` (`node scripts/verify.mjs`)

---

## Configuration Status & Remaining Setup

1. **Production Domain (`https://deeepak99.github.io/emi-calculator`)**
   - Canonical URLs, Open Graph `og:url` tags, JSON-LD URLs, `sitemap.xml` (all 15 `<loc>` entries), and `robots.txt` (`Sitemap:` URL) are configured for `https://deeepak99.github.io/emi-calculator`.
2. **Google Tag (`GTM-P5ZJS3BM`)**
   - The Google Tag (`https://www.googletagmanager.com/gtm.js?id=GTM-P5ZJS3BM`) is installed immediately after `<head>` across all root HTML pages, `404.html`, and all `guides/` pages.
3. **Web3Forms Access Key (Configured)**
   - `contact.html` is already configured with its live Web3Forms `access_key` (`d0e48428-8a3d-45fa-8c36-050ee79afae3`) and accessible topic/field validation. Only rotate it in `contact.html` if you create a new Web3Forms endpoint.
4. **Contact Email (`dk2851065@gmail.com`)**
   - Contact links and fallback text are already configured to `dk2851065@gmail.com` in `contact.html`, `js/main.js`, `about.html`, `privacy-policy.html`, and `terms.html`.
5. **Google AdSense Slots & Script**
   - Empty `<aside class="ad-slot ad-slot--banner">` and `<aside class="ad-slot ad-slot--incontent">` containers on the 4 calculator pages stay cleanly hidden (`display: none`) until populated with live `<ins class="adsbygoogle">` units alongside your AdSense `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>` tag. Keeping `.ad-slot` preserves fixed `min-block-size` and zero CLS once active ads are added.
6. **Author Name / Portfolio Link (`Deepak kumar`)**
   - Update author text or link target in `about.html`, article JSON-LD `"author"`, and site footers if needed.

---

## Deploying to GitHub Pages

1. Push the folder contents to a GitHub repository (`main` branch).
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select **`main`** and **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes for deployment and verify `https://deeepak99.github.io/emi-calculator/` resolves cleanly.

### Deploying to Netlify (Alternative)
Drag and drop this folder into [Netlify Drop](https://app.netlify.com/drop) or connect your GitHub repository with an empty build command and publish directory `.`.
