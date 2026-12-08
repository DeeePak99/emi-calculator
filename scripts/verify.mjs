/**
 * Lightweight zero-dependency verification suite for RupeeEMI static site.
 * Run: node scripts/verify.mjs
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const SITE_ORIGIN = "https://deeepak99.github.io/emi-calculator";
const GTM_ID = "GTM-P5ZJS3BM";

const calc = require(path.join(ROOT_DIR, "js", "calculator.js"));

let checksPassed = 0;
function pass(label) {
  checksPassed += 1;
  console.log(`PASS: ${label}`);
}

function walkFiles(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, result);
    } else {
      result.push(path.relative(ROOT_DIR, fullPath).replace(/\\/g, "/"));
    }
  }
  return result;
}

/* ------------------------------------------------------------------------
   1. JS Syntax Checks
   ------------------------------------------------------------------------ */
for (const jsFile of ["js/calculator.js", "js/main.js", "scripts/verify.mjs"]) {
  execFileSync(process.execPath, ["--check", path.join(ROOT_DIR, jsFile)], {
    stdio: "pipe",
  });
}
pass("JS syntax checks passed (calculator.js, main.js, verify.mjs)");

/* ------------------------------------------------------------------------
   2. Calculator Math, Prepayment, Decimal Tenure & CSV Edge Cases
   ------------------------------------------------------------------------ */
{
  const home = calc.buildAmortizationSchedule(3000000, 8.5, 240, 0);
  assert.equal(Math.round(home.emi), 26035);
  assert.equal(home.actualMonths, 240);
  assert.equal(home.years.length, 20);
  assert.equal(home.flatMonths[home.flatMonths.length - 1].closingBalance, 0);

  const car = calc.buildAmortizationSchedule(800000, 9.2, 60, 0);
  assert.equal(Math.round(car.emi), 16684);
  assert.equal(car.actualMonths, 60);
  assert.equal(car.flatMonths[car.flatMonths.length - 1].closingBalance, 0);

  const personal = calc.buildAmortizationSchedule(500000, 12, 36, 0);
  assert.equal(Math.round(personal.emi), 16607);
  assert.equal(personal.actualMonths, 36);
  assert.equal(personal.flatMonths[personal.flatMonths.length - 1].closingBalance, 0);

  const zeroRate = calc.buildAmortizationSchedule(120000, 0, 12, 0);
  assert.equal(zeroRate.emi, 10000);
  assert.equal(zeroRate.totalInterest, 0);
  assert.equal(zeroRate.flatMonths[11].closingBalance, 0);

  const withPrepay = calc.buildAmortizationSchedule(3000000, 8.5, 240, 5000);
  assert.ok(withPrepay.monthsSaved > 0);
  assert.ok(withPrepay.interestSaved > 0);
  assert.ok(withPrepay.actualMonths < 240);
  assert.equal(withPrepay.flatMonths[withPrepay.flatMonths.length - 1].closingBalance, 0);

  const hugePrepay = calc.buildAmortizationSchedule(100000, 10, 24, 100000);
  assert.equal(hugePrepay.actualMonths, 1);
  assert.equal(hugePrepay.monthsSaved, 23);
  assert.equal(hugePrepay.flatMonths[0].closingBalance, 0);

  const maxBounds = calc.buildAmortizationSchedule(1000000000, 50, 600, 0);
  assert.equal(maxBounds.actualMonths, 600);
  assert.equal(maxBounds.flatMonths[599].closingBalance, 0);

  const csvLines = calc.scheduleToCSV(withPrepay).split("\r\n");
  assert.equal(csvLines.length, withPrepay.actualMonths + 1);
  assert.equal(
    csvLines[0],
    "Year,Month,Opening Balance (INR),Total Payment (INR),Principal Paid (INR),Interest Paid (INR),Closing Balance (INR)"
  );

  // Verify 1..600 months -> decimal years -> months round-trip matches main.js logic
  for (let m = 1; m <= 600; m += 1) {
    const yrs = Math.max(0.1, Number((m / 12).toFixed(2)));
    assert.equal(Math.round(yrs * 12), m, `Round-trip failed for ${m} months -> ${yrs} yrs`);
  }
}
pass("EMI math, 0% interest, prepayment savings, CSV export, and decimal-year round-trip checks passed");

/* ------------------------------------------------------------------------
   3. HTML, Google Tag, SEO, Links, Ad Slots, Contact Form & Sitemap Checks
   ------------------------------------------------------------------------ */
const allFiles = walkFiles(ROOT_DIR);
const htmlFiles = allFiles.filter(
  (f) => f.endsWith(".html") && f !== "google950360d544c07339.html"
);
assert.equal(htmlFiles.length, 16, `Expected 16 HTML pages, found ${htmlFiles.length}`);

const gtmHeadPattern = new RegExp(
  `^<head>\\r?\\n\\s*<script async src="https://www\\.googletagmanager\\.com/gtm\\.js\\?id=${GTM_ID}"></script>\\r?\\n\\s*<script>\\r?\\n\\s*window\\.dataLayer = window\\.dataLayer \\|\\| \\[\\];\\r?\\n\\s*function gtag\\(\\)\\{dataLayer\\.push\\(arguments\\);\\}\\r?\\n\\s*gtag\\('js', new Date\\(\\)\\);\\r?\\n\\s*</script>`,
  "m"
);

const titles = new Map();
const descriptions = new Map();
const calcPages = new Set([
  "index.html",
  "home-loan-emi-calculator.html",
  "car-loan-emi-calculator.html",
  "personal-loan-emi-calculator.html",
]);

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(ROOT_DIR, file), "utf8");

  // Google Tag immediately after <head>, no duplicates
  const gtmMatches = html.match(new RegExp(GTM_ID, "g")) || [];
  assert.equal(gtmMatches.length, 1, `${file}: expected 1 ${GTM_ID} tag, found ${gtmMatches.length}`);
  assert.match(html, gtmHeadPattern, `${file}: Google Tag snippet must appear immediately after <head>`);

  // Title & Meta Description uniqueness
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  assert.ok(titleMatch, `${file}: missing <title>`);
  const title = titleMatch[1].trim();
  assert.ok(!titles.has(title), `Duplicate <title> between ${file} and ${titles.get(title)}`);
  titles.set(title, file);

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  assert.ok(descMatch, `${file}: missing <meta name="description">`);
  const desc = descMatch[1].trim();
  assert.ok(desc.length >= 90, `${file}: meta description unexpectedly short (${desc.length})`);
  assert.ok(!descriptions.has(desc), `Duplicate meta description between ${file} and ${descriptions.get(desc)}`);
  descriptions.set(desc, file);

  // Exactly one <h1>
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  assert.equal(h1Count, 1, `${file}: expected 1 <h1>, found ${h1Count}`);

  // Canonical & og:url for indexable pages
  if (file !== "404.html") {
    const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i)?.[1];
    const ogUrl = html.match(/<meta\s+property="og:url"\s+content="([^"]*)"/i)?.[1];
    assert.ok(canonical?.startsWith(`${SITE_ORIGIN}/`), `${file}: invalid canonical (${canonical})`);
    assert.equal(canonical, ogUrl, `${file}: canonical != og:url`);
  }

  // JSON-LD parsing
  for (const match of html.matchAll(/<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    JSON.parse(match[1]);
  }

  // Internal relative link & hash integrity
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/gi)) {
    const ref = match[1];
    if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(ref)) continue;
    if (ref.startsWith("#")) {
      const id = ref.slice(1);
      if (id) {
        assert.ok(
          new RegExp(`id="${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(html),
          `${file}: broken same-page anchor ${ref}`
        );
      }
      continue;
    }
    const [targetRel, hash] = ref.split("#");
    const resolved = path.posix.normalize(
      path.posix.join(path.posix.dirname(file), targetRel)
    );
    const fullTarget = path.join(ROOT_DIR, resolved);
    assert.ok(fs.existsSync(fullTarget), `${file}: broken relative target "${ref}" -> ${resolved}`);
    if (hash) {
      const targetHtml = fs.readFileSync(fullTarget, "utf8");
      assert.ok(
        new RegExp(`id="${hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(targetHtml),
        `${file}: broken target anchor "${ref}"`
      );
    }
  }

  // Calculator-specific checks
  if (calcPages.has(file)) {
    assert.ok(!/AdSense[\s\S]*Placeholder/i.test(html), `${file}: still contains literal AdSense placeholder text`);
    const emptySlots = html.match(/<aside\s+class="ad-slot\s+ad-slot--(?:banner|incontent)"\s+aria-label="Advertisement"><\/aside>/g) || [];
    assert.equal(emptySlots.length, 2, `${file}: expected 2 clean empty .ad-slot containers`);
    assert.match(html, /id="loan-tenure"[\s\S]*?min="0\.1"/, `${file}: #loan-tenure should have min="0.1"`);
    assert.match(html, /id="loan-tenure-slider"[\s\S]*?min="0\.5"[\s\S]*?step="0\.5"/, `${file}: #loan-tenure-slider should allow 0.5 yr steps`);
  }
}
pass("All 16 HTML pages passed Google Tag, SEO metadata, JSON-LD, ad-slot, tenure, and link checks");

/* ------------------------------------------------------------------------
   4. CSS, Contact Form, Sitemap, Robots & Hygiene Checks
   ------------------------------------------------------------------------ */
const styleCss = fs.readFileSync(path.join(ROOT_DIR, "css", "style.css"), "utf8");
assert.match(styleCss, /\.ad-slot:empty/, "css/style.css must hide .ad-slot:empty");
assert.match(styleCss, /\.ad-slot:not\(:has\(\.adsbygoogle,\s*iframe\)\)/, "css/style.css must hide unpopulated .ad-slot containers");

const contactHtml = fs.readFileSync(path.join(ROOT_DIR, "contact.html"), "utf8");
assert.match(contactHtml, /<select[\s\S]*id="contactTopic"[\s\S]*?<option value="">Select a topic\.\.\.<\/option>/, "contact.html must have empty default topic prompt option");
assert.ok(!contactHtml.includes("YOUR_WEB3FORMS_ACCESS_KEY"), "contact.html must not contain placeholder access key");

const robotsTxt = fs.readFileSync(path.join(ROOT_DIR, "robots.txt"), "utf8");
assert.match(robotsTxt, new RegExp(`^Sitemap:\\s*${SITE_ORIGIN.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/sitemap\\.xml\\s*$`, "m"));

const sitemapXml = fs.readFileSync(path.join(ROOT_DIR, "sitemap.xml"), "utf8");
const sitemapLocs = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const expectedPublicUrls = htmlFiles
  .filter((f) => f !== "404.html")
  .map((f) => (f === "index.html" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/${f}`));
assert.deepEqual([...sitemapLocs].sort(), [...expectedPublicUrls].sort(), "sitemap.xml URLs must match all 15 indexable pages");

for (const file of allFiles) {
  if (file === "scripts/verify.mjs") continue;
  const content = fs.readFileSync(path.join(ROOT_DIR, file), "utf8");
  for (const forbidden of [/\b127\.0\.0\.1\b/, /\blocalhost\b/i, /yourdomain\.com/i, /contact@rupeecalc\.in/i]) {
    assert.ok(!forbidden.test(content), `${file}: matched forbidden pattern ${forbidden}`);
  }
}
pass("CSS ad-hiding, contact topic validation, sitemap.xml, robots.txt, and placeholder hygiene checks passed");

console.log(`\nALL CHECKS PASSED (${checksPassed}/${checksPassed} groups).`);
