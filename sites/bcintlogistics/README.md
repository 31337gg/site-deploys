# BC International Logistics — website

Static one-page website for BC International Logistics (vehicle shipping from US auctions to Europe).
It uses plain HTML, CSS and vanilla JavaScript, with no framework and no build step required to host it.

## Structure

```
index.html            The page
css/styles.css        All styles (self-hosted fonts, base layer, component classes)
js/main.js            Mobile menu, quote dialog, forms, VIN tracker demo, route calculator, stats counters, hero route map
assets/fonts/         Inter, Inter Tight (woff2, latin + latin-ext)
assets/logos/         Brand and partner logos (SVG)
assets/icons/         Favicons, touch icon, car icon
assets/og-image.jpg   Social share image (1200×630)
robots.txt, sitemap.xml, site.webmanifest
```

## Before going live

1. **Custom domain:** canonical URL, Open Graph and the sitemap point to `https://bcintlogistics.com/`.
   For GitHub Pages, add a `CNAME` file containing `bcintlogistics.com` and set the DNS records, or host the folder on any static host.
2. **Forms:** the quote dialog and the contact form currently show the thank-you screen only.
   Put a form endpoint (for example from Formspree) in `data-endpoint=""` on both `<form class="pop-f">` elements.
   The script then POSTs the fields and shows the thank-you screen.
3. **VIN tracking:** the tracker is a demo. It shows the entered VIN on an example timeline.
   Connect it to the real tracking system (or link to it) before launch.
4. **Placeholders:** the example timeline shows `ETA [DATE]`.
5. **Polish version and legal pages:** the EN/PL switch and the Terms and Conditions / Privacy Policy links in the footer are placeholders until those pages exist.
6. **Prices:** route and pickup prices are in the HTML (`#routes`, `#land-transport`) and in the route data in `js/main.js` (`ROUTES`). Update both when prices change.

## Notes

- All text is in the HTML, so the page works without JavaScript; JavaScript adds motion, the dialog, the menu and the route calculator.
- The animations respect `prefers-reduced-motion`, and the hero map only runs while it is on screen and the tab is visible.
- The styles in `css/styles.css` use a cascade layer (`@layer base`) for the shared rules.
  The generated component classes (`hero-1`, `routes-3`, …) are unlayered, so they always win over the base rules.
