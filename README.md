# PixelPath

Static QR generator and reference site at [pixelpath-pink.vercel.app](https://pixelpath-pink.vercel.app/). Serve this directory as the document root. No build, API keys, database or package install required for the site.

## Local preview

```sh
cd /Users/kailashrao/pixelpath
python3 -m http.server 8271 --bind 127.0.0.1
```

Open http://127.0.0.1:8271/ in a browser. Root-relative links require an HTTP server. Use Ctrl+C to stop it.

- Each public route has a complete index.html. Keep the shared header, footer, unique metadata and sitemap in sync when adding pages.
- assets/site.css controls layout. assets/generator.js formats the six payload types, draws the preview and exports PNG and SVG. The locally hosted [qrcode-generator 1.4.4](https://www.npmjs.com/package/qrcode-generator/v/1.4.4) is distributed with its MIT notice in assets/qrcode-LICENSE.txt.
- assets/sample.svg encodes the production guides URL. assets/share.png includes that example. Regenerate both if the domain changes. Also update all canonical and OpenGraph URLs, robots.txt and sitemap.xml.
- Contact opens a mailto draft. There is no form backend. Never use customer data or genuine credentials in tests.

## Release checks

```sh
node --check assets/generator.js
node --check assets/qrcode.js
npx --yes html-validate '**/*.html'
git diff --check
```

1. Visit all 11 sitemap URLs locally at 320, 390, 900 and 1440 CSS pixels. Check the console, network, horizontal overflow, footer reachability and layout shifts on reload. Exercise keyboard navigation and long article scrolling.
2. Enter example.com, change both colors and try L, M, Q and H. Save PNG and SVG and scan both for https://example.com. Verify export dimensions, a complete quiet zone and an unchanged preview footprint. Try oversized text and confirm downloads disable until valid input returns.
3. Check Unicode text, escaped guest Wi-Fi punctuation, an open network, vCard import, email subject and phone number. Inspect the decoded content. Confirm editing causes no network requests. Test an actual print on multiple phones before distribution.
4. Confirm each canonical matches its sitemap entry and og:url. Check the Contact draft without sending.

## Publish

```sh
git add -- .gitignore README.md index.html about/index.html contact/index.html generator/index.html privacy/index.html terms/index.html guides/ assets/ ads.txt robots.txt sitemap.xml
git diff --cached --stat
git commit -m "Improve QR generation, publish scan and print guides, and remove ad placements"
git push origin main
```

Confirm Vercel has deployed this commit to the production domain. If automatic deploys are disabled, deploy the same commit in Vercel. Verify the production responses before requesting review.

```sh
curl -i https://pixelpath-pink.vercel.app/ads.txt
curl -fsS https://pixelpath-pink.vercel.app/robots.txt
curl -fsS https://pixelpath-pink.vercel.app/sitemap.xml
```

Expect HTTP 200 and plain text at /ads.txt with exactly one record.

```text
google.com, pub-2824959172169836, DIRECT, f08c47fec0942fa0
```

## Search Console

1. Open [Search Console](https://search.google.com/search-console). Select or add the URL-prefix property https://pixelpath-pink.vercel.app/ and verify ownership. If using HTML tag verification, add the exact Google-provided tag to the homepage head, deploy and click Verify. Retain it. The AdSense tag serves a separate purpose.
2. Under Indexing → Sitemaps submit sitemap.xml for this property. Check for Success and 11 discovered URLs after processing.
3. In [URL Inspection](https://support.google.com/webmasters/answer/9012289) paste each full production URL for /, /generator/, /guides/ and the four guides. Run Test live URL, inspect rendered text and crawl availability, then Request indexing for eligible URLs. Let the sitemap cover the remaining pages.
4. Return to Page indexing and URL Inspection after recrawling. Compare the Google-selected canonical with the declared canonical and investigate exclusions. Submission does not guarantee indexing.

## AdSense review

- Confirm the site entry and account match the production hostname and publisher ID. Use the existing google-adsense-account meta tag for ownership if offered. No ad scripts, empty slots or Auto ads code ship with this release.
- In Sites select the production site. Under ads.txt use Check for updates if available. Look for Authorized. If missing, compare the raw record to the account, check crawler access, redirects and production routing. Allow time for recrawling. See the [ads.txt guide](https://support.google.com/adsense/answer/12171612).
- Review the specific flagged URLs on mobile and desktop. Confirm accessible original guides, working navigation and exports, visible contact details and accurate policies. Keep generator, output, contact, navigation-only, error and empty states ad-free.
- For a [site readiness issue](https://support.google.com/adsense/answer/12176698), open Sites, select the site, confirm the fixes and choose Request review when available. For a [Policy center issue](https://support.google.com/adsense/answer/7003627), open the affected issue, choose Start review process and submit the requested explanation. Follow any date shown in the account.
- Suggested note after deployment — “We removed ad scripts and placeholder placements, added four original QR design and testing guides, and linked the generator to concrete usage instructions, privacy information and contact details. The root ads.txt lists our publisher ID.”
- Before enabling future ads, review Google consent requirements, implement applicable consent controls, update privacy disclosures and restrict placements to substantive editorial pages. Reserve layout space and keep ads clear of controls. Only Google determines approval.
