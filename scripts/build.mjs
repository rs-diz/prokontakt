import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { en, ru } from "./content.mjs";

const source = dirname(fileURLToPath(import.meta.url));
const inRepository = basename(source) === "scripts";
const target = inRepository ? dirname(source) : join(source, "prokontakt");
const assets = {
  brand: "logo.png",
  cabinet: "cabinet.jpg",
  hero: "6ddf34ceb9a902ff.png",
  relay: "42dd78f44ab04922.png",
  indicators: "dbe073901a90ac95.png",
  stickers: "e601c56fcf7166f0.png",
  clients: "184bb292b24ccec7.png",
  documents: "146a64ee6a5d1d1f.png",
  rule: "2e606dfbd14e6f2e.svg",
  circle: "5be2b8c87966af8b.svg",
  arrowRight: "b1f6d2a8594a65e3.svg",
  arrowLeft: "6d9e2d94553aa114.svg"
};
const pageSlugs = ["relay", "indicators", "kaktus", "shop", "documentation"];
const pageLabel = (data, slug) => ({
  about: data.about,
  stickers: data.products.stickers.title
})[slug] ?? data.nav[pageSlugs.indexOf(slug)];
const email = "procontact01@gmail.com";
const catalogueOrigin = "https://procontakt.ru/";
const quote = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const typography = value => value
  .replace(/(?<![\p{L}\p{N}])([а-яё]{1,3}) (?=[\p{L}\p{N}«(])/giu, "$1\u00a0")
  .replace(/ (?=(?:же|ли|бы)\b)/giu, "\u00a0")
  .replace(/(\d) (?=[:\d%₽]|(?:до|минут|часов)\p{P}?(?: |$))/gu, "$1\u00a0")
  .replace(/ - /g, "\u00a0-\u00a0");
const copy = (value, lang) => quote(lang === "ru" ? typography(value) : value);
const pagePath = (lang, slug = "") => [lang === "en" ? "en" : "", slug, "index.html"].filter(Boolean).join("/");
const hrefFrom = (from, to) => relative(dirname(from), to).replaceAll("\\", "/");

function renderPage(data, slug = "", body) {
  const { lang } = data;
  const t = value => copy(value, lang);
  const from = pagePath(lang, slug);
  const path = href => hrefFrom(from, href);
  const href = (dest = "", hash = "") => path(pagePath(lang, dest)) + hash;
  const altLang = lang === "en" ? "ru" : "en";
  const pic = (key, alt, classes = "", lazy = true) => `<img class="${classes}" src="${path("assets/" + assets[key])}" alt="${t(alt)}"${lazy ? ' loading="lazy" decoding="async"' : ""}>`;
  const navLink = dest => `<a href="${href(dest)}"${slug === dest ? ' aria-current="page"' : ""}>${t(pageLabel(data, dest))}</a>`;
  const catalogue = `<details class="nav-catalogue" data-catalogue-menu>
      <summary>${t(data.catalog)}</summary>
      <ul class="nav-catalogue-links">
        ${["relay", "indicators", "stickers"].map(dest => `<li>${navLink(dest)}</li>`).join("")}
        ${data.shopCategories.map(([slug, label]) => `<li><a href="${catalogueOrigin + slug}">${t(label)} <span aria-hidden="true">↗</span></a></li>`).join("")}
        <li class="nav-catalogue-shop">${navLink("shop")}</li>
      </ul>
    </details>`;
  const navOrder = ["about", ...pageSlugs];
  const headerLinks = navOrder.map(dest => dest === "shop" ? catalogue : navLink(dest)).join("");
  const footerLinks = navOrder.map(navLink).join("");
  const logo = lazy => `<a class="brand" href="${href()}" aria-label="${t(data.name)}">${pic("brand", data.name, "", lazy)}</a>`;
  const pageTitle = slug ? `${pageLabel(data, slug)} | ${data.name}` : `${data.homeTitle} | ${data.name}`;
  const meta = !slug ? data.homeIntro : slug === "about" ? data.intro : data.products[slug]?.summary ?? `${pageLabel(data, slug)} - ${data.name}`;
  const header = `<header class="masthead wrap">
    ${logo(false)}
    <nav class="nav" aria-label="${lang === "ru" ? "Основная навигация" : "Main navigation"}">${headerLinks}</nav>
    <a class="language" lang="${altLang}" hreflang="${altLang}" href="${path(pagePath(altLang, slug))}" aria-label="${altLang === "en" ? "English" : "Русский"}">${altLang.toUpperCase()}</a>
    <a class="button header-contact" href="${href("", "#contact")}">${t(data.contact)}</a>
  </header>`;
  const footer = `<footer class="footer"><div class="wrap footer-grid">
    <div>${logo(true)}</div>
    <div><h2>${t(data.addressLabel)}</h2><p>${t(data.address)}</p><h2>${t(data.hoursLabel)}</h2><p>${t(data.hours)}</p></div>
    <div><h2>${t(data.emailLabel)}</h2><p><a href="mailto:${email}">${email}</a></p><h2>${t(data.phoneLabel)}</h2><p><a href="tel:+79051111280">+7 905 111-12-80</a></p></div>
    <nav class="footer-nav" aria-label="${lang === "ru" ? "Разделы сайта" : "Site sections"}">${footerLinks}</nav>
  </div></footer>`;
  const ctx = { t, href, pic };
  const output = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${quote(pageTitle)}</title>
  <meta name="description" content="${quote(meta)}">
  <link rel="alternate" hreflang="ru" href="${path(pagePath("ru", slug))}">
  <link rel="alternate" hreflang="en" href="${path(pagePath("en", slug))}">
  <link rel="stylesheet" href="${path("assets/site.css")}">
  <script defer src="${path("assets/site.js")}"></script>
</head>
<body>
  <a class="skip" href="#main">${t(data.skip)}</a>
  ${body(data, ctx, header)}
  ${footer}
</body>
</html>`;
  const filename = join(target, from);
  mkdirSync(dirname(filename), { recursive: true });
  writeFileSync(filename, output.replace(/^[ \t]+$/gm, ""));
}

function uses(product, t) {
  return `<ul class="uses">${product.uses.map(use => `<li>${t(use)}</li>`).join("")}</ul>`;
}

function documentGallery(data, { t, pic }) {
  return `<div class="document-gallery" data-gallery>
    <div class="document-strip" tabindex="0" aria-label="${t(data.documents)}">${pic("documents", data.documentsAlt)}</div>
    <div class="gallery-controls">
      <button type="button" data-scroll="-1" aria-label="${t(data.previous)}">${pic("circle", "", "gallery-circle")}${pic("arrowLeft", "", "gallery-arrow")}</button>
      <button type="button" data-scroll="1" aria-label="${t(data.next)}">${pic("circle", "", "gallery-circle")}${pic("arrowRight", "", "gallery-arrow")}</button>
    </div>
  </div>`;
}

function about(data, ctx, header) {
  const { t, href, pic } = ctx;
  const { experienceDetails: [finding, causes, causeList, result] } = data;
  return `<div class="about-page">
    <div class="inner-header">${header}</div>
    <main id="main">
      <div class="about-hero">
      ${pic("hero", "", "hero-photo", false)}
      <section class="hero wrap" aria-labelledby="main-title">
        <h1 id="main-title">${t(data.title)}</h1>
        <p class="hero-intro">${t(data.intro)}</p>
        <a class="button" href="#contact">${t(data.contact)}</a>
        <dl class="stats">${data.stats.map(([term, desc]) => `<div><dt>${t(term)}</dt><dd>${t(desc)}</dd></div>`).join("")}</dl>
      </section>
      </div>
      <section class="risks panel-gray"><div class="wrap">
        <h2>${t(data.problems)}</h2>
        <div class="risk-grid">${data.risks.map(([title, desc]) => `<div><h3>${t(title)}</h3><p>${t(desc)}</p></div>`).join("")}</div>
      </div></section>
      <section class="ecosystem"><div class="wrap">
        <h2>${t(data.ecosystem)}</h2>
        <p class="lead">${t(data.method)}</p>
        <ul class="benefits">${data.benefits.map(benefit => `<li>${t(benefit)}</li>`).join("")}</ul>
      </div></section>
      <section class="experience wrap"><h2>${t(data.experience)}</h2>
        <div class="experience-grid"><div>${pic("rule", "", "rule")}<p>${t(data.result)}</p></div>
          <div><p>${t(finding)}</p><p>${t(causes)}</p><ul>${causeList.map(cause => `<li>${t(cause)}</li>`).join("")}</ul><p>${t(result)}</p></div>
        </div>
      </section>
      <section class="clients wrap"><h2>${t(data.clients)}</h2>${pic("clients", data.logosAlt)}</section>
      <section class="documents wrap"><h2>${t(data.documents)}</h2>${documentGallery(data, ctx)}</section>
      <section class="contact wrap" id="contact"><div><h2>${t(data.questions)}</h2><p>${t(data.contactIntro)}</p></div>
        <form class="contact-form" data-email-form data-recipient="${email}" data-subject="${t(data.inquirySubject)}">
          <label><span>${t(data.nameLabel)}</span><input name="name" autocomplete="name" required></label>
          <label><span>${t(data.phoneLabel)}</span><input name="tel" type="tel" autocomplete="tel"></label>
          <label><span>${t(data.emailField)}</span><input name="email" type="email" autocomplete="email" required></label>
          <label><span>${t(data.messageField)}</span><textarea name="message" rows="2" required></textarea></label>
          <button class="button" type="submit">${t(data.submit)}</button>
          <p class="mail-note">${t(data.mailNote)}</p>
        </form>
      </section>
    </main>
  </div>`;
}

function home(data, ctx, header) {
  const { t, href, pic } = ctx;
  const productOrder = ["relay", "indicators", "stickers"];
  return `<div class="inner-header">${header}</div>
    <main id="main">
      <section class="home-hero">
        ${pic("cabinet", "", "cabinet-photo", false)}
        <div class="wrap home-hero-copy">
          <div class="hero-marker" aria-hidden="true"></div>
          <h1>${t(data.homeTitle)}</h1>
          <p class="lead">${t(data.homeIntro)}</p>
          <div class="actions">
            <a class="button button-ice" href="${href("shop")}">${t(data.toShop)} <span aria-hidden="true">→</span></a>
            <a class="button button-outline" href="#contact">${t(data.contact)} <span aria-hidden="true">→</span></a>
          </div>
          <ul class="hero-categories">${productOrder.map(key => `<li><a href="${href(key)}">${t(data.products[key].title)}</a></li>`).join("")}</ul>
        </div>
      </section>
      <section class="products wrap section-pad">
        <h2>${t(data.productTitle)}</h2><p class="lead">${t(data.productIntro)}</p>
        <div class="product-list home-products">${productOrder.map(key => {
          const product = data.products[key];
          return `<article class="card"><figure>${pic(key, product.title)}</figure><div class="card-copy"><h3>${t(product.title)}</h3><p>${t(product.summary)}</p><a class="button button-light" href="${href(key)}">${t(data.explore)} <span aria-hidden="true">→</span></a></div></article>`;
        }).join("")}</div>
      </section>
      <section class="protection section-pad"><div class="wrap">
        <h2>${t(data.protectionTitle)}</h2>
        <div class="protection-grid">${data.protection.map(([title, detail]) => `<article><h3>${t(title)}</h3><p>${t(detail)}</p></article>`).join("")}</div>
      </div></section>
      <section class="section-pad home-proof"><div class="wrap">
        <h2>${t(data.experience)}</h2><p class="lead">${t(data.experienceDetails[0])}</p>
        <a class="text-link" href="${href("about")}">${t(data.about)}</a>
        <h3>${t(data.trusted)}</h3>${pic("clients", data.logosAlt, "client-logos")}
        <h3>${t(data.documents)}</h3>${documentGallery(data, ctx)}
        <a class="text-link" href="${href("documentation")}">${t(data.nav[4])}</a>
      </div></section>
      <section class="wrap section-pad direct-contact" id="contact">
        <h2>${t(data.talk)}</h2><p>${t(data.hours)}</p>
        <p><a href="mailto:${email}">${email}</a></p><p><a href="tel:+79051111280">+7 905 111-12-80</a></p>
        <a class="button" href="mailto:${email}">${t(data.writeUs)}</a>
      </section>
    </main>`;
}

function inner(data, ctx, header, slug) {
  const { t, href, pic } = ctx;
  const product = data.products[slug];
  const title = product?.title ?? pageLabel(data, slug);
  return `<div class="inner-header">${header}</div>
    <main id="main" class="wrap inner"><h1>${t(title)}</h1>
    ${product ? `<div class="product-intro"><div><p class="lead">${t(product.summary)}</p>${uses(product, t)}
      <a class="button" href="${slug === "relay" ? href("", "#contact") : href("shop", "#" + slug)}">${t(slug === "relay" ? data.productInfo : data.order)}</a></div>
      ${pic(slug, product.title)}</div>` : ""}
    ${slug === "kaktus" ? `<p class="lead">${t(data.cactusIntro)}</p><a class="button" href="${href("", "#contact")}">${t(data.contact)}</a>` : ""}
    ${slug === "documentation" ? `<p class="lead">${t(data.documentIntro)}</p>${documentGallery(data, ctx)}` : ""}
    ${slug === "shop" ? `<p class="lead">${t(data.orderIntro)}</p>
      <form class="shop-form" data-order data-recipient="${email}" data-subject="${t(data.subject)}" data-intro="${t(data.mailIntro)}">
        <div class="product-list">
          ${["indicators", "stickers"].map(key => {
            const productInfo = data.products[key];
            const name = key === "indicators" ? "Mark XL (90 °C)" : productInfo.title;
            return `<article class="shop-product" id="${key}">${pic(key, productInfo.title)}
              <div><h2><a href="${href(key)}">${t(name)}</a></h2><p>${t(productInfo.summary)}</p>
              <label>${t(data.qty)} <input type="number" inputmode="numeric" name="${key}" min="0" max="99999" value="0" step="1" data-product="${t(name)}"></label></div>
            </article>`;
          }).join("")}
        </div>
        <div class="order-summary"><h2>${t(data.cart)}</h2>
          <p data-empty>${t(data.empty)}</p><ul data-items aria-live="polite"></ul>
          <button class="button" type="submit" disabled>${t(data.submit)}</button><p class="mail-note">${t(data.mailNote)}</p>
        </div>
      </form>
      <section class="shop-catalogue" aria-labelledby="shop-catalogue-title">
        <h2 id="shop-catalogue-title">${t(data.shopCatalogue)}</h2>
        <ul class="shop-catalogue-links">
          ${data.shopCategories.map(([slug, label]) => `<li><a href="${catalogueOrigin + slug}">${t(label)} <span aria-hidden="true">↗</span></a></li>`).join("")}
        </ul>
      </section>` : ""}
    </main>`;
}

if (!inRepository) {
  mkdirSync(join(target, "assets"), { recursive: true });
  for (const filename of Object.values(assets)) {
    const from = ["logo.png", "cabinet.jpg"].includes(filename) ? "heroes" : "figma-assets";
    cpSync(join(source, from, filename), join(target, "assets", filename));
  }
  for (const filename of ["site.css", "site.js"]) {
    cpSync(join(source, filename), join(target, "assets", filename));
  }
  mkdirSync(join(target, "scripts"), { recursive: true });
  for (const filename of ["build.mjs", "content.mjs"]) {
    cpSync(join(source, filename), join(target, "scripts", filename));
  }
}
writeFileSync(join(target, ".nojekyll"), "");
for (const content of [ru, en]) {
  renderPage(content, "", home);
  renderPage(content, "about", about);
  for (const slug of [...pageSlugs, "stickers"]) {
    renderPage(content, slug, (data, ctx, header) => inner(data, ctx, header, slug));
  }
}
