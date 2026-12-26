(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const money = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
  const boutiqueEmail = "hello@maisonaveline.example";

  const products = {
    "sculpted-coat": {
      name: "The Sculpted Coat", price: 420, category: "Tailoring", image: "./assets/images/sculpted-coat.webp",
      description: "A softly structured wrap coat with a clean lapel and an easy, waist-defining belt. Cut to move between everyday denim and evening tailoring.",
      details: ["Double-faced wool blend", "Relaxed silhouette with removable belt", "Welt pockets and full lining"], sizes: ["XS", "S", "M", "L", "XL"]
    },
    "scarlet-dress": {
      name: "The Scarlet Dress", price: 295, category: "Dresses", image: "./assets/images/scarlet-dress.webp",
      description: "Fluid, expressive and intentionally uncomplicated. A sweeping hem and clean neckline let the color do the talking.",
      details: ["Silk-blend crepe", "Concealed side fastening", "Small-batch production"], sizes: ["XS", "S", "M", "L"]
    },
    "mini-top-handle": {
      name: "The Mini Top Handle", price: 240, category: "Accessories", image: "./assets/images/mini-top-handle.webp",
      description: "A compact structured bag with just enough room for the essentials. Carry it by the sculpted handle or add the detachable shoulder strap.",
      details: ["Grained leather", "Suede-lined interior", "Detachable strap included"], sizes: ["One size"]
    },
    "city-trench": {
      name: "The City Trench", price: 360, category: "Tailoring", image: "./assets/images/city-trench.webp",
      description: "Classic trench codes, redrawn in an unexpected sky blue. Generous lapels and a relaxed sleeve make layering effortless.",
      details: ["Cotton gabardine", "Water-resistant finish", "Horn-effect buttons"], sizes: ["XS", "S", "M", "L", "XL"]
    },
    "evening-coat": {
      name: "The Evening Coat", price: 390, category: "Tailoring", image: "./assets/images/evening-coat.webp",
      description: "An elongated checked coat with a softly brushed finish. Understated from afar, beautifully detailed up close.",
      details: ["Brushed wool blend", "Single-breasted closure", "Back vent for easy movement"], sizes: ["S", "M", "L"]
    },
    "statement-shoe": {
      name: "The Statement Shoe", price: 185, category: "Accessories", image: "./assets/images/statement-shoe.webp",
      description: "An embroidered satin heel designed to turn a simple outfit into an occasion. A cushioned footbed keeps the drama comfortable.",
      details: ["Embroidered satin upper", "Leather sole", "85 mm heel"], sizes: ["36", "37", "38", "39", "40", "41"]
    }
  };

  /* Header and scroll-driven hero */
  const header = $("[data-header]");
  const heroShell = $(".hero-shell");
  const hero = $(".hero");
  let scrollFrame = 0;
  const updateScroll = () => {
    scrollFrame = 0;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
    if (!reduceMotion.matches && heroShell && hero) {
      const distance = Math.max(heroShell.offsetHeight - window.innerHeight, 1);
      const progress = Math.min(Math.max(window.scrollY / distance, 0), 1);
      hero.style.setProperty("--hero-progress", progress.toFixed(3));
    }
  };
  const requestScrollUpdate = () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  };
  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  reduceMotion.addEventListener("change", requestScrollUpdate);
  updateScroll();

  /* Accessible native dialogs */
  const menuDialog = $("[data-menu-dialog]");
  const productDialog = $("[data-product-dialog]");
  const bagDialog = $("[data-bag-dialog]");
  const articleDialog = $("[data-article-dialog]");
  const dialogs = [menuDialog, productDialog, bagDialog, articleDialog];
  const openDialog = dialog => {
    dialogs.forEach(item => { if (item !== dialog && item.open) item.close(); });
    if (!dialog.open) dialog.showModal();
  };
  dialogs.forEach(dialog => {
    dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  });
  $("[data-open-menu]").addEventListener("click", () => openDialog(menuDialog));
  $("[data-close-menu]").addEventListener("click", () => menuDialog.close());
  $$("a", menuDialog).forEach(link => link.addEventListener("click", () => menuDialog.close()));
  $("[data-close-product]").addEventListener("click", () => productDialog.close());
  $("[data-close-bag]").addEventListener("click", () => bagDialog.close());
  $("[data-close-article]").addEventListener("click", () => articleDialog.close());
  $("[data-article-appointment]").addEventListener("click", () => articleDialog.close());

  /* Collection filters */
  const filterButtons = $$("[data-filter]");
  const productCards = $$(".product-card");
  const filterStatus = $("[data-filter-status]");
  filterButtons.forEach(button => button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    let visible = 0;
    productCards.forEach(card => {
      const show = filter === "all" || card.dataset.category === filter;
      card.hidden = !show;
      if (show) visible += 1;
    });
    filterStatus.textContent = `Showing ${visible} ${visible === 1 ? "piece" : "pieces"}${filter === "all" ? "" : ` in ${filter}`}`;
  }));

  /* Product quick view */
  let activeProductId = null;
  const openProduct = id => {
    const product = products[id];
    if (!product) return;
    activeProductId = id;
    const image = $("[data-dialog-image]");
    image.src = product.image;
    image.alt = product.name;
    $("[data-dialog-category]").textContent = product.category;
    $("[data-dialog-name]").textContent = product.name;
    $("[data-dialog-price]").textContent = money(product.price);
    $("[data-dialog-description]").textContent = product.description;
    $("[data-dialog-details]").innerHTML = product.details.map(detail => `<li>${detail}</li>`).join("");
    $("#product-size").innerHTML = `<option value="">Choose your size</option>${product.sizes.map(size => `<option value="${size}">${size}</option>`).join("")}`;
    openDialog(productDialog);
  };
  $$('[data-product]').forEach(button => button.addEventListener("click", () => openProduct(button.dataset.product)));

  let toastTimer;
  const showToast = message => {
    const toast = $("[data-toast]");
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("is-visible");
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
  };

  /* Persistent, browser-local shopping bag */
  let bag = [];
  try {
    const stored = JSON.parse(localStorage.getItem("aveline-bag") || "[]");
    if (Array.isArray(stored)) bag = stored.filter(item => products[item.id] && typeof item.size === "string" && Number.isInteger(item.qty) && item.qty > 0);
  } catch (_) { bag = []; }

  const saveBag = () => {
    try { localStorage.setItem("aveline-bag", JSON.stringify(bag)); } catch (_) { /* The bag still works for this session. */ }
  };
  const bagCount = () => bag.reduce((total, item) => total + item.qty, 0);
  const bagSubtotal = () => bag.reduce((total, item) => total + products[item.id].price * item.qty, 0);

  const renderBag = () => {
    const count = bagCount();
    $$('[data-bag-count]').forEach(node => { node.textContent = `(${count})`; });
    $("[data-open-bag]").setAttribute("aria-label", `Open shopping bag, ${count} ${count === 1 ? "item" : "items"}`);
    $("[data-bag-heading-count]").textContent = `(${count})`;
    $("[data-bag-subtotal]").textContent = money(bagSubtotal());
    $("[data-reserve]").disabled = bag.length === 0;
    $("[data-bag-empty]").hidden = bag.length > 0;
    const items = $("[data-bag-items]");
    items.hidden = bag.length === 0;
    items.innerHTML = bag.map((item, index) => {
      const product = products[item.id];
      return `<article class="bag-item">
        <img src="${product.image}" alt="" width="80" height="104">
        <div><h3>${product.name}</h3><p>Size ${item.size}</p><div class="quantity-control" aria-label="Quantity for ${product.name}">
          <button type="button" data-cart-action="decrease" data-index="${index}" aria-label="Decrease quantity"><svg class="icon" aria-hidden="true"><use href="#icon-minus"/></svg></button>
          <span aria-live="polite">${item.qty}</span>
          <button type="button" data-cart-action="increase" data-index="${index}" aria-label="Increase quantity"><svg class="icon" aria-hidden="true"><use href="#icon-plus"/></svg></button>
        </div><button class="bag-remove" type="button" data-cart-action="remove" data-index="${index}">Remove</button></div>
        <p class="bag-item-price">${money(product.price * item.qty)}</p>
      </article>`;
    }).join("");
    saveBag();
  };

  $("[data-product-form]").addEventListener("submit", event => {
    event.preventDefault();
    if (!activeProductId) return;
    const size = $("#product-size").value;
    if (!size) { $("#product-size").focus(); return; }
    const existing = bag.find(item => item.id === activeProductId && item.size === size);
    if (existing) existing.qty = Math.min(existing.qty + 1, 9);
    else bag.push({ id: activeProductId, size, qty: 1 });
    renderBag();
    productDialog.close();
    showToast(`${products[activeProductId].name}, size ${size}, added to your bag.`);
  });

  $("[data-open-bag]").addEventListener("click", () => { renderBag(); openDialog(bagDialog); });
  $("[data-bag-items]").addEventListener("click", event => {
    const button = event.target.closest("[data-cart-action]");
    if (!button) return;
    const index = Number(button.dataset.index);
    const item = bag[index];
    if (!item) return;
    if (button.dataset.cartAction === "increase") item.qty = Math.min(item.qty + 1, 9);
    if (button.dataset.cartAction === "decrease") { item.qty -= 1; if (item.qty <= 0) bag.splice(index, 1); }
    if (button.dataset.cartAction === "remove") bag.splice(index, 1);
    renderBag();
  });
  $("[data-bag-explore]").addEventListener("click", () => {
    bagDialog.close();
    $("#collection").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
  });
  $("[data-reserve]").addEventListener("click", () => {
    if (!bag.length) return;
    const lines = bag.map(item => {
      const product = products[item.id];
      return `• ${product.name} — size ${item.size} — quantity ${item.qty} — ${money(product.price * item.qty)}`;
    });
    const body = ["Hello Maison Aveline,", "", "I would like to reserve the following pieces:", ...lines, "", `Estimated subtotal: ${money(bagSubtotal())}`, "", "Please confirm availability and the next steps.", "", "Thank you."];
    showToast("Opening your email app with the reservation ready to send.");
    window.location.href = `mailto:${boutiqueEmail}?subject=${encodeURIComponent("Boutique reservation request")}&body=${encodeURIComponent(body.join("\n"))}`;
  });
  renderBag();

  /* Lookbook carousel */
  const lookbookTrack = $("[data-lookbook-track]");
  const previousLook = $("[data-lookbook-prev]");
  const nextLook = $("[data-lookbook-next]");
  const moveLookbook = direction => lookbookTrack.scrollBy({ left: direction * lookbookTrack.clientWidth * .72, behavior: reduceMotion.matches ? "auto" : "smooth" });
  previousLook.addEventListener("click", () => moveLookbook(-1));
  nextLook.addEventListener("click", () => moveLookbook(1));
  const updateLookbookControls = () => {
    const end = lookbookTrack.scrollWidth - lookbookTrack.clientWidth;
    previousLook.disabled = lookbookTrack.scrollLeft < 4;
    nextLook.disabled = lookbookTrack.scrollLeft > end - 4;
  };
  lookbookTrack.addEventListener("scroll", updateLookbookControls, { passive: true });
  window.addEventListener("resize", updateLookbookControls, { passive: true });
  updateLookbookControls();

  /* Testimonials */
  const testimonials = [
    { quote: "“I came in for one coat and left with a clearer sense of my own style. Nothing felt rushed, and every suggestion felt considered.”", name: "Amelia R.", detail: "Personal styling client" },
    { quote: "“They talked me out of two pieces and into the one I now wear every week. That tells you everything about the kind of boutique this is.”", name: "Clara M.", detail: "Boutique client" },
    { quote: "“The fitting was warm, honest and completely unpressured. I finally have an event outfit that actually feels like me.”", name: "Nina S.", detail: "Occasion styling client" }
  ];
  let testimonialIndex = 0;
  let testimonialTimer;
  const renderTestimonial = direction => {
    testimonialIndex = (testimonialIndex + direction + testimonials.length) % testimonials.length;
    const quote = $(".testimonial-quote");
    clearTimeout(testimonialTimer);
    const update = () => {
      const item = testimonials[testimonialIndex];
      $("[data-testimonial-quote]").textContent = item.quote;
      $("[data-testimonial-name]").textContent = item.name;
      $("[data-testimonial-detail]").textContent = item.detail;
      $("[data-testimonial-current]").textContent = testimonialIndex + 1;
      quote.classList.remove("is-changing");
    };
    if (reduceMotion.matches) update();
    else { quote.classList.add("is-changing"); testimonialTimer = setTimeout(update, 150); }
  };
  $("[data-testimonial-prev]").addEventListener("click", () => renderTestimonial(-1));
  $("[data-testimonial-next]").addEventListener("click", () => renderTestimonial(1));
  $("[data-testimonial-total]").textContent = testimonials.length;

  /* Journal reader */
  const articles = {
    care: {
      meta: "Care guide · 5 min read", title: "How to make beautiful clothes last",
      body: ["The most sustainable garment is usually the one already in your wardrobe. A little attention between wears preserves shape, surface and color far better than frequent cleaning.", "Begin with rest: give tailoring a day on a shaped hanger, knitwear a gentle fold and shoes a chance to dry away from direct heat. Brush wool lightly, air pieces near an open window and spot-clean small marks before reaching for a full wash.", "When cleaning is necessary, follow the care label rather than habit. Use a trusted specialist for structured coats and silk. Between seasons, store everything clean and completely dry in breathable garment bags—never plastic.", "Finally, repair early. A loose button or lifted hem is a five-minute fix now and a larger problem later. Bring your Aveline pieces to us; we are always happy to advise on care or arrange an alteration."]
    },
    palette: {
      meta: "Style notes · 4 min read", title: "Finding your signature palette",
      body: ["A signature palette is not a rulebook. It is a small group of colors that make getting dressed feel easier because they work with your complexion, your existing wardrobe and, most importantly, your instincts.", "Start with three pieces you reach for repeatedly. Lay them together and look for a shared temperature rather than an exact match: warm oat, soft rust and deep brown might tell you more than a seasonal color chart.", "Choose two quiet base colors and one accent. The accent can change with your mood—a coral bag, a scarlet dress or an unexpected blue trench—while the base keeps everything connected.", "Then ignore the palette whenever something delights you. Personal style is built through recognition, not restriction. A good fitting room gives you space to discover both."]
    },
    fitting: {
      meta: "Behind the scenes · 3 min read", title: "Inside an Aveline fitting",
      body: ["Before you arrive, we ask a few simple questions: where you are going, what you already wear and how you want to feel. The answers help us prepare a rail without making assumptions.", "Your first pieces are anchors—perhaps a coat silhouette, an easy dress or a trouser shape you have wanted to try. From there, we add, subtract and adjust. Sometimes the right choice is the first piece; sometimes it is the one you did not expect to love.", "We will talk honestly about fit, movement and care. If a piece needs a small alteration, we explain what is possible. If it is not right, there is no pressure to make it so.", "The goal is not to leave with the largest bag. It is to leave with something you will reach for without thinking."]
    }
  };
  $$('[data-article]').forEach(button => button.addEventListener("click", () => {
    const article = articles[button.dataset.article];
    if (!article) return;
    $("[data-article-meta]").textContent = article.meta;
    $("[data-article-title]").textContent = article.title;
    $("[data-article-body]").innerHTML = article.body.map(paragraph => `<p>${paragraph}</p>`).join("");
    openDialog(articleDialog);
  }));

  /* Static-site form handoff: validate, then prepare a transparent email request. */
  const appointmentDate = $("#appointment-date");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  appointmentDate.min = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().split("T")[0];
  $("[data-appointment-form]").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const body = ["Hello Maison Aveline,", "", "I would like to request a styling appointment.", "", `Name: ${data.get("name")}`, `Email: ${data.get("email")}`, `Service: ${data.get("service")}`, `Preferred date: ${data.get("date")}`, `Preferred time: ${data.get("time")}`, `Notes: ${data.get("notes") || "None"}`, "", "Please let me know what is available.", "", "Thank you."];
    $("[data-appointment-status]").textContent = "Your request is ready—opening your email app now.";
    window.location.href = `mailto:${boutiqueEmail}?subject=${encodeURIComponent(`Appointment request — ${data.get("date")}`)}&body=${encodeURIComponent(body.join("\n"))}`;
  });
  $("[data-newsletter-form]").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const email = new FormData(form).get("email");
    $("[data-newsletter-status]").textContent = "Opening your email app to complete your request.";
    window.location.href = `mailto:${boutiqueEmail}?subject=${encodeURIComponent("Newsletter subscription request")}&body=${encodeURIComponent(`Hello Maison Aveline,\n\nPlease add ${email} to your newsletter list.\n\nThank you.`)}`;
  });

  /* Keep the FAQ concise by opening one answer at a time. */
  $$(".accordion-list details").forEach(detail => detail.addEventListener("toggle", () => {
    if (detail.open) $$(".accordion-list details").forEach(other => { if (other !== detail) other.open = false; });
  }));

  /* A restrained editorial cursor, enabled only for precise pointers. */
  if (window.matchMedia("(pointer: fine)").matches && !reduceMotion.matches) {
    const cursor = $("[data-cursor-dot]");
    const cursorText = $("span", cursor);
    let targetX = 0, targetY = 0, currentX = 0, currentY = 0, cursorFrame = 0;
    const renderCursor = () => {
      currentX += (targetX - currentX) * .2;
      currentY += (targetY - currentY) * .2;
      cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      if (Math.abs(targetX - currentX) > .1 || Math.abs(targetY - currentY) > .1) cursorFrame = requestAnimationFrame(renderCursor);
      else cursorFrame = 0;
    };
    document.addEventListener("mousemove", event => {
      targetX = event.clientX; targetY = event.clientY;
      cursor.classList.add("is-visible");
      if (!cursorFrame) cursorFrame = requestAnimationFrame(renderCursor);
    }, { passive: true });
    document.addEventListener("mouseover", event => {
      const target = event.target.closest("[data-cursor]");
      cursor.classList.toggle("is-active", Boolean(target));
      cursorText.textContent = target ? target.dataset.cursor : "";
    });
    document.documentElement.addEventListener("mouseleave", () => cursor.classList.remove("is-visible"));
  }

  $("[data-current-year]").textContent = new Date().getFullYear();
})();
