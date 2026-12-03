# RupeeEMI — Indian Loan EMI Calculator & Financial Guides

A fast, zero-dependency, AdSense-ready EMI Calculator website built with plain HTML, CSS, and vanilla JavaScript. Designed for Indian borrowers (`₹` / `en-IN` lakh-crore formatting), works offline by opening `index.html`, and deploys directly to GitHub Pages or Netlify.

---

## Site Architecture

- **Calculators:** `index.html`, `home-loan-emi-calculator.html`, `car-loan-emi-calculator.html`, `personal-loan-emi-calculator.html`
- **Financial Guides (`/guides/`):** `guides/index.html` hub + 6 standalone long-form guides (`how-prepayment-reduces-home-loan-emi.html`, `reducing-balance-vs-flat-interest-rate.html`, `fixed-vs-floating-interest-rate.html`, `ideal-emi-to-income-ratio.html`, `how-credit-score-impacts-loan-emi.html`, `loan-amortization-schedule-explained.html`)
- **Trust & Legal:** `about.html`, `contact.html` (Web3Forms + accessible validation), `privacy-policy.html` (Google AdSense / DoubleClick DART disclosure), `terms.html` (Financial Disclaimer)
- **Assets & SEO:** `css/style.css`, `js/calculator.js`, `js/main.js`, `favicon.svg`, `sitemap.xml`, `robots.txt`

---

## Every Placeholder to Replace Before Going Live

1. **Production Domain (`https://yourdomain.com`)**
   - Search and replace `https://yourdomain.com` across all 15 HTML files (`<link rel="canonical">`, `<meta property="og:url">`, JSON-LD `"url"`/`"mainEntityOfPage"`, and footer author link), `sitemap.xml` (all 15 `<loc>` entries), and `robots.txt` (`Sitemap:` URL).
2. **Web3Forms Access Key (`YOUR_WEB3FORMS_ACCESS_KEY`)**
   - Get a free access key at [web3forms.com](https://web3forms.com/) and replace `YOUR_WEB3FORMS_ACCESS_KEY` inside `<input type="hidden" name="access_key" ...>` in `contact.html`.
3. **Contact Email (`dk2851065@gmail.com`)**
   - Contact links and fallback text are already configured to `dk2851065@gmail.com` in `contact.html`, `js/main.js`, `about.html`, `privacy-policy.html`, and `terms.html`.
4. **Google AdSense Slots & Script**
   - Replace the placeholder `<span>` inside `<aside class="ad-slot ad-slot--banner">` and `<aside class="ad-slot ad-slot--incontent">` on the 4 calculator pages with your `<ins class="adsbygoogle">` units, and add your AdSense `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>` tag. Keep the `.ad-slot` classes to preserve fixed `min-block-size` and zero CLS.
5. **Google Analytics (Optional)**
   - Paste your GA4 (`G-XXXXXXXXXX`) snippet into the HTML pages when ready.
6. **Author Name / Portfolio Link (`Deepak kumar`)**
   - Update author text or link target in `about.html`, article JSON-LD `"author"`, and site footers if needed.

---

## Deploying to GitHub Pages

1. Push the folder contents to a GitHub repository (`main` branch).
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select **`main`** and **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes for deployment, then replace `https://yourdomain.com` with your live URL.

### Deploying to Netlify (Alternative)
Drag and drop this folder into [Netlify Drop](https://app.netlify.com/drop) or connect your GitHub repository with an empty build command and publish directory `.`.
