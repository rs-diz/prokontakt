function prepareEmail(recipient, subject, body) {
  location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const catalogueMenu = document.querySelector("[data-catalogue-menu]");
if (catalogueMenu) {
  document.addEventListener("click", event => {
    if (catalogueMenu.open && !catalogueMenu.contains(event.target)) catalogueMenu.open = false;
  });
  catalogueMenu.addEventListener("keydown", event => {
    if (event.key === "Escape" && catalogueMenu.open) {
      event.preventDefault();
      catalogueMenu.open = false;
      catalogueMenu.querySelector("summary").focus();
    }
  });
}

for (const gallery of document.querySelectorAll("[data-gallery]")) {
  const strip = gallery.querySelector(".document-strip");
  for (const button of gallery.querySelectorAll("[data-scroll]")) {
    button.addEventListener("click", () => {
      const direction = Number(button.dataset.scroll);
      const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      strip.scrollBy({ left: Math.round(strip.clientWidth * 0.7) * direction, behavior: smooth ? "smooth" : "auto" });
    });
  }
}

for (const form of document.querySelectorAll("[data-email-form]")) {
  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    const message = [data.get("name"), data.get("tel"), data.get("email"), "", data.get("message")].join("\n");
    prepareEmail(form.dataset.recipient, form.dataset.subject, message);
  });
}

for (const form of document.querySelectorAll("[data-order]")) {
  const fields = [...form.querySelectorAll("[data-product]")];
  const listing = form.querySelector("[data-items]");
  const empty = form.querySelector("[data-empty]");
  const button = form.querySelector('button[type="submit"]');

  function items() {
    return fields.filter(field => field.validity.valid && field.valueAsNumber > 0)
      .map(field => `${field.dataset.product} × ${field.valueAsNumber}`);
  }

  function refresh() {
    const entries = items();
    listing.replaceChildren(...entries.map(entry => {
      const li = document.createElement("li");
      li.textContent = entry;
      return li;
    }));
    empty.hidden = entries.length > 0;
    button.disabled = entries.length === 0;
  }

  form.addEventListener("input", refresh);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const entries = items();
    if (entries.length) prepareEmail(form.dataset.recipient, form.dataset.subject, [form.dataset.intro, "", ...entries].join("\n"));
  });
  refresh();
}
