# MTM — tickets & checkout (front-end)

Responsive ticket selection and checkout for medievaltorturemuseum.com. Plain HTML, CSS and JavaScript, no build step and no dependencies.

```
index.html        markup + pricing config (<script id="mtm-config">)
css/tickets.css   styles, mobile first (breakpoints 375 / 640 / 1024 px)
js/tickets.js     state, pricing, rolling numbers, bracelet popup, review & pay
assets/img/       bracelet photos (WebP)
```

## Pricing

All prices live in the `mtm-config` JSON block in `index.html`, in cents. For WordPress, print this block per city page. `?city=Chicago` switches city for testing.

- 1st ticket: full price (`first`); 2nd: 50% off the 1st; 3rd: `third`; 4th and later: `next`.
- Museum Only: flat `museum` per ticket.
- Insurance: `insurance` per ticket, on by default on the review step.
- Tax: `tax` rate on tickets after promo; insurance and bracelets are not taxed (same as the design).

## Checkout hook

Payment buttons do not charge anything. They fire a `mtm:checkout` event on `document`:

```js
document.addEventListener('mtm:checkout', (e) => {
  const { method, order } = e.detail; // method: 'apple_pay' | 'google_pay' | 'card'
  // order: { city, plan, tickets, insurance, bracelets, promoCode, lines, totals, currency }
});
```

Card fields in `#card-container` are placeholders: attach the Square Web Payments card element there. `window.MTMTickets.getOrder()` returns the current order.

## To fill in before launch

- Real URLs for Terms & Conditions, Refund Policy and insurance terms (`links` in the config).
- Insurance claim conditions (the `[ADD CLAIM WINDOW AND CONDITIONS]` line).
- Promo codes are demo values; validate codes on the server.
