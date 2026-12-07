(function () {
  const WHATSAPP_NUMBER = "94722434555";

  const navCollectionsItem = document.getElementById("navCollectionsItem");
  const collectionsSection = document.getElementById("collections");
  const isSimpleMode = collectionsSection?.dataset.collectionsMode === "simple";

  const collectionsGrid = document.getElementById("collectionsGrid");
  const collectionsEmpty = document.getElementById("collectionsEmpty");
  const collectionsSimpleFooter = document.getElementById("collectionsSimpleFooter");

  // Detailed page elements (present on collections.html)
  const collectionsCatalogBody = document.getElementById("collectionsCatalogBody");
  const collectionsDisabledNotice = document.getElementById("collectionsDisabledNotice");
  const collectionsFilterBar = document.getElementById("collectionsFilterBar");
  const collectionsFilters = document.getElementById("collectionsFilters");
  const searchInput = document.getElementById("collectionSearchInput");
  const sortSelect = document.getElementById("collectionSortSelect");
  const catalogTotalCount = document.getElementById("catalogTotalCount");
  const collectionsResultsMeta = document.getElementById("collectionsResultsMeta");
  const collectionsResultsText = document.getElementById("collectionsResultsText");

  // Modal elements
  const modal = document.getElementById("collectionModal");
  const modalBackdrop = document.getElementById("collectionModalBackdrop");
  const modalClose = document.getElementById("collectionModalClose");
  const modalMainImage = document.getElementById("modalMainImage");
  const modalPrevBtn = document.getElementById("modalPrevBtn");
  const modalNextBtn = document.getElementById("modalNextBtn");
  const modalPhotoCounter = document.getElementById("modalPhotoCounter");
  const modalThumbs = document.getElementById("modalThumbs");
  const modalDressCode = document.getElementById("modalDressCode");
  const modalLimitedBadge = document.getElementById("modalLimitedBadge");
  const modalTitle = document.getElementById("modalTitle");
  const modalPriceBlock = document.getElementById("modalPriceBlock");
  const modalTags = document.getElementById("modalTags");
  const modalBio = document.getElementById("modalBio");
  const modalWhatsAppBtn = document.getElementById("modalWhatsAppBtn");
  const modalMainFrame = document.querySelector(".modal-main-frame");

  let allItems = [];
  let activeFilter = "all";
  let searchQuery = "";
  let sortBy = "newest";
  let slideTimers = [];

  // Modal state
  let modalImages = [];
  let modalIndex = 0;

  function setSectionVisibility(isEnabled) {
    const show = isEnabled !== false;
    if (navCollectionsItem) {
      navCollectionsItem.hidden = !show;
      navCollectionsItem.style.display = show ? "" : "none";
    }

    if (isSimpleMode) {
      if (collectionsSection) {
        collectionsSection.hidden = !show;
        collectionsSection.style.display = show ? "" : "none";
      }
    } else {
      if (collectionsCatalogBody) collectionsCatalogBody.hidden = !show;
      if (collectionsDisabledNotice) collectionsDisabledNotice.hidden = show;
    }
  }

  function clearSlideTimers() {
    slideTimers.forEach(id => clearInterval(id));
    slideTimers = [];
  }

  function getItemImages(item) {
    if (Array.isArray(item.images) && item.images.length > 0) {
      return item.images.map(img => (typeof img === "string" ? img : img && img.url)).filter(Boolean);
    }
    if (Array.isArray(item.imageUrls) && item.imageUrls.length > 0) {
      return item.imageUrls.filter(Boolean);
    }
    return [];
  }

  function getTimestampMillis(ts) {
    if (!ts) return 0;
    if (typeof ts.toMillis === "function") return ts.toMillis();
    if (typeof ts.seconds === "number") return ts.seconds * 1000;
    return 0;
  }

  function formatLkr(amount) {
    const n = Math.round(Number(amount) || 0);
    return `LKR ${n.toLocaleString("en-US")}`;
  }

  function parseNumeric(val) {
    if (typeof val === "number") return Number.isFinite(val) ? val : 0;
    if (typeof val === "string") {
      const cleaned = val.replace(/[^0-9.]/g, "");
      const num = parseFloat(cleaned);
      return Number.isFinite(num) ? num : 0;
    }
    return 0;
  }

  function getItemPricing(item) {
    const price = Math.round(parseNumeric(item.price));
    const discountPercent =
      price > 0 ? Math.min(99, Math.max(0, Math.round(parseNumeric(item.discountPercent)))) : 0;
    const rawFinal = Math.round(parseNumeric(item.finalPrice));
    const finalPrice =
      price > 0
        ? rawFinal > 0
          ? rawFinal
          : discountPercent > 0
            ? Math.round(price * (1 - discountPercent / 100))
            : price
        : 0;
    return { price, discountPercent, finalPrice };
  }

  function renderFilters() {
    if (isSimpleMode || !collectionsFilterBar || !collectionsFilters) return;

    const hasLimited = allItems.some(item => Boolean(item.limitedEdition));
    const tagSet = new Set();
    allItems.forEach(item => {
      if (Array.isArray(item.tags)) {
        item.tags.forEach(t => {
          const clean = String(t || "").trim();
          if (clean) tagSet.add(clean);
        });
      }
    });

    if (!hasLimited && tagSet.size === 0) {
      collectionsFilterBar.hidden = true;
      return;
    }

    const filterOptions = [{ key: "all", label: "All Pieces" }];
    if (hasLimited) {
      filterOptions.push({ key: "__limited__", label: "Limited Edition" });
    }
    Array.from(tagSet).sort().forEach(tag => {
      filterOptions.push({ key: `tag:${tag}`, label: tag });
    });

    if (!filterOptions.some(f => f.key === activeFilter)) {
      activeFilter = "all";
    }

    collectionsFilters.innerHTML = "";
    filterOptions.forEach(opt => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-pill${activeFilter === opt.key ? " active" : ""}`;
      btn.textContent = opt.label;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", activeFilter === opt.key ? "true" : "false");
      btn.addEventListener("click", () => {
        activeFilter = opt.key;
        renderFilters();
        renderGrid();
      });
      collectionsFilters.appendChild(btn);
    });

    collectionsFilterBar.hidden = false;
  }

  function getFilteredAndSortedItems() {
    let list = [...allItems];

    if (isSimpleMode) {
      return list.slice(0, 3);
    }

    if (activeFilter === "__limited__") {
      list = list.filter(item => Boolean(item.limitedEdition));
    } else if (activeFilter.startsWith("tag:")) {
      const tag = activeFilter.slice(4);
      list = list.filter(item => Array.isArray(item.tags) && item.tags.includes(tag));
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(item => {
        const title = (item.title || "").toLowerCase();
        const code = (item.dressCode || "").toLowerCase();
        const bio = (item.bio || "").toLowerCase();
        const tags = Array.isArray(item.tags) ? item.tags.join(" ").toLowerCase() : "";
        return title.includes(q) || code.includes(q) || bio.includes(q) || tags.includes(q);
      });
    }

    if (sortBy === "limited") {
      list.sort((a, b) => {
        if (Boolean(b.limitedEdition) !== Boolean(a.limitedEdition)) {
          return b.limitedEdition ? 1 : -1;
        }
        return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
      });
    } else if (sortBy === "code") {
      list.sort((a, b) => String(a.dressCode || "").localeCompare(String(b.dressCode || "")));
    }

    return list;
  }

  function buildCard(item) {
    const images = getItemImages(item);
    const card = document.createElement("article");
    card.className = "collection-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View ${item.title || "Collection item"}`);

    const media = document.createElement("div");
    media.className = "collection-media";

    if (images.length > 0) {
      const slideEls = [];
      const dotEls = [];

      images.forEach((src, idx) => {
        const img = document.createElement("img");
        img.className = `collection-slide${idx === 0 ? " is-active" : ""}`;
        img.src = src;
        img.alt = `${item.title || "Newora Dress"} - photo ${idx + 1}`;
        img.loading = idx === 0 ? "eager" : "lazy";
        media.appendChild(img);
        slideEls.push(img);
      });

      if (images.length > 1) {
        if (!isSimpleMode) {
          const countBadge = document.createElement("span");
          countBadge.className = "collection-photo-count";
          countBadge.textContent = `${images.length} photos`;
          media.appendChild(countBadge);
        }

        const dotsWrap = document.createElement("div");
        dotsWrap.className = "collection-slide-dots";
        images.forEach((_, idx) => {
          const dot = document.createElement("span");
          dot.className = `collection-slide-dot${idx === 0 ? " is-active" : ""}`;
          dotsWrap.appendChild(dot);
          dotEls.push(dot);
        });
        media.appendChild(dotsWrap);

        let currentSlide = 0;
        const timerId = setInterval(() => {
          slideEls[currentSlide].classList.remove("is-active");
          dotEls[currentSlide].classList.remove("is-active");
          currentSlide = (currentSlide + 1) % slideEls.length;
          slideEls[currentSlide].classList.add("is-active");
          dotEls[currentSlide].classList.add("is-active");
        }, 3800);
        slideTimers.push(timerId);
      }
    }

    if (item.limitedEdition) {
      const limited = document.createElement("span");
      limited.className = "collection-limited-pill";
      limited.textContent = "Limited Edition";
      media.appendChild(limited);
    }

    const { price, discountPercent, finalPrice } = getItemPricing(item);
    if (price > 0 && discountPercent > 0) {
      const discBadge = document.createElement("span");
      discBadge.className = "collection-discount-pill";
      discBadge.textContent = `${discountPercent}% OFF`;
      media.appendChild(discBadge);
    }

    const body = document.createElement("div");
    body.className = "collection-body";

    const metaTop = document.createElement("div");
    metaTop.className = "collection-meta-top";

    const code = document.createElement("span");
    code.className = "collection-code";
    code.textContent = item.dressCode || "NWR";
    metaTop.appendChild(code);

    if (!isSimpleMode) {
      const hint = document.createElement("span");
      hint.className = "collection-view-hint";
      hint.textContent = images.length > 1 ? `${images.length} photos` : "1 photo";
      metaTop.appendChild(hint);
    }

    const title = document.createElement("h3");
    title.className = "collection-title";
    title.textContent = item.title || "Untitled Piece";

    body.appendChild(metaTop);
    body.appendChild(title);

    if (price > 0) {
      const priceRow = document.createElement("div");
      priceRow.className = "collection-price-row";

      const finalEl = document.createElement("span");
      finalEl.className = "collection-price-final";
      finalEl.textContent = formatLkr(finalPrice);
      priceRow.appendChild(finalEl);

      if (discountPercent > 0) {
        const oldEl = document.createElement("span");
        oldEl.className = "collection-price-old";
        oldEl.textContent = formatLkr(price);
        priceRow.appendChild(oldEl);
      }

      body.appendChild(priceRow);
    }

    // Simple mode stops here (clean photo + limited badge + dress code + title)
    if (!isSimpleMode) {
      if (item.bio) {
        const bio = document.createElement("p");
        bio.className = "collection-bio";
        bio.textContent = item.bio;
        body.appendChild(bio);
      }

      if (Array.isArray(item.tags) && item.tags.length > 0) {
        const tagsWrap = document.createElement("div");
        tagsWrap.className = "collection-tags";
        item.tags.forEach(tagText => {
          const tag = document.createElement("span");
          tag.className = "collection-tag";
          tag.textContent = tagText;
          tagsWrap.appendChild(tag);
        });
        body.appendChild(tagsWrap);
      }

      const actions = document.createElement("div");
      actions.className = "collection-card-actions";

      const detailsBtn = document.createElement("button");
      detailsBtn.type = "button";
      detailsBtn.className = "card-btn-details";
      detailsBtn.textContent = images.length > 1 ? "View Photos & Details" : "View Details";
      detailsBtn.addEventListener("click", e => {
        e.stopPropagation();
        openModal(item);
      });

      const priceSuffix = price > 0 ? ` - ${formatLkr(finalPrice)}` : "";
      const waMsg = `can I get more informations about this! (${item.dressCode ? `Code: ${item.dressCode} - ` : ""}${item.title || "Newora Collection"}${priceSuffix})`;
      const waLink = document.createElement("a");
      waLink.className = "card-btn-wa";
      waLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMsg)}`;
      waLink.target = "_blank";
      waLink.rel = "noopener noreferrer";
      waLink.textContent = "Order";
      waLink.addEventListener("click", e => e.stopPropagation());

      actions.appendChild(detailsBtn);
      actions.appendChild(waLink);
      body.appendChild(actions);
    }

    card.appendChild(media);
    card.appendChild(body);

    const openHandler = () => openModal(item);
    card.addEventListener("click", openHandler);
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openHandler();
      }
    });

    return card;
  }

  function renderGrid() {
    if (!collectionsGrid) return;
    clearSlideTimers();

    if (catalogTotalCount) {
      catalogTotalCount.textContent = String(allItems.length);
    }

    const items = getFilteredAndSortedItems();
    collectionsGrid.innerHTML = "";

    if (collectionsResultsMeta && collectionsResultsText) {
      collectionsResultsMeta.hidden = allItems.length === 0;
      collectionsResultsText.textContent = `Showing ${items.length} of ${allItems.length} ${allItems.length === 1 ? "piece" : "pieces"}`;
    }

    if (collectionsSimpleFooter) {
      collectionsSimpleFooter.hidden = items.length === 0;
    }

    if (items.length === 0) {
      collectionsGrid.hidden = true;
      if (collectionsEmpty) collectionsEmpty.hidden = false;
      return;
    }

    collectionsGrid.hidden = false;
    if (collectionsEmpty) collectionsEmpty.hidden = true;

    const frag = document.createDocumentFragment();
    items.forEach(item => {
      frag.appendChild(buildCard(item));
    });
    collectionsGrid.appendChild(frag);
  }

  // Detailed page search & sort listeners
  searchInput?.addEventListener("input", () => {
    searchQuery = searchInput.value.trim();
    renderGrid();
  });

  sortSelect?.addEventListener("change", () => {
    sortBy = sortSelect.value;
    renderGrid();
  });

  // =========================================================================
  // Big Card Popup Modal
  // =========================================================================
  function updateModalPhoto() {
    if (!modalImages.length) {
      modalMainImage.removeAttribute("src");
      modalMainImage.alt = "";
      modalPhotoCounter.hidden = true;
      modalPrevBtn.hidden = true;
      modalNextBtn.hidden = true;
      return;
    }

    modalMainImage.src = modalImages[modalIndex];
    modalMainImage.alt = `${modalTitle.textContent} - photo ${modalIndex + 1}`;

    if (modalImages.length > 1) {
      modalPhotoCounter.textContent = `${modalIndex + 1} / ${modalImages.length}`;
      modalPhotoCounter.hidden = false;
      modalPrevBtn.hidden = false;
      modalNextBtn.hidden = false;
    } else {
      modalPhotoCounter.hidden = true;
      modalPrevBtn.hidden = true;
      modalNextBtn.hidden = true;
    }

    const thumbBtns = modalThumbs.querySelectorAll(".modal-thumb-btn");
    thumbBtns.forEach((btn, idx) => {
      btn.classList.toggle("is-active", idx === modalIndex);
    });
  }

  function openModal(item) {
    if (!modal) return;

    modalImages = getItemImages(item);
    modalIndex = 0;

    modalDressCode.textContent = `Code: ${item.dressCode || "NWR"}`;
    modalLimitedBadge.hidden = !item.limitedEdition;
    modalTitle.textContent = item.title || "Newora Piece";
    modalBio.textContent = item.bio || "Handcrafted small-batch apparel from Newora Collection.";

    const { price, discountPercent, finalPrice } = getItemPricing(item);
    if (modalPriceBlock) {
      if (price > 0) {
        modalPriceBlock.hidden = false;
        if (discountPercent > 0) {
          modalPriceBlock.innerHTML = `
            <span class="modal-price-final">${formatLkr(finalPrice)}</span>
            <span class="modal-price-old">${formatLkr(price)}</span>
            <span class="modal-price-save">Save ${discountPercent}%</span>
          `;
        } else {
          modalPriceBlock.innerHTML = `<span class="modal-price-final">${formatLkr(price)}</span>`;
        }
      } else {
        modalPriceBlock.hidden = true;
        modalPriceBlock.innerHTML = "";
      }
    }

    modalTags.innerHTML = "";
    if (Array.isArray(item.tags) && item.tags.length > 0) {
      item.tags.forEach(t => {
        const span = document.createElement("span");
        span.className = "collection-tag";
        span.textContent = t;
        modalTags.appendChild(span);
      });
      modalTags.hidden = false;
    } else {
      modalTags.hidden = true;
    }

    modalThumbs.innerHTML = "";
    if (modalImages.length > 1) {
      modalImages.forEach((src, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `modal-thumb-btn${idx === 0 ? " is-active" : ""}`;
        btn.setAttribute("aria-label", `View photo ${idx + 1}`);
        const img = document.createElement("img");
        img.src = src;
        img.alt = "";
        btn.appendChild(img);
        btn.addEventListener("click", () => {
          modalIndex = idx;
          updateModalPhoto();
        });
        modalThumbs.appendChild(btn);
      });
      modalThumbs.hidden = false;
    } else {
      modalThumbs.hidden = true;
    }

    updateModalPhoto();

    const priceSuffix = price > 0 ? ` - ${formatLkr(finalPrice)}` : "";
    const waMessage = `can I get more informations about this! (${item.dressCode ? `Code: ${item.dressCode} - ` : ""}${item.title || "Newora Collection"}${priceSuffix})`;
    modalWhatsAppBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;

    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  if (modal) {
    modalClose?.addEventListener("click", closeModal);
    modalBackdrop?.addEventListener("click", closeModal);

    modalPrevBtn?.addEventListener("click", () => {
      if (modalImages.length < 2) return;
      modalIndex = (modalIndex - 1 + modalImages.length) % modalImages.length;
      updateModalPhoto();
    });

    modalNextBtn?.addEventListener("click", () => {
      if (modalImages.length < 2) return;
      modalIndex = (modalIndex + 1) % modalImages.length;
      updateModalPhoto();
    });

    let touchStartX = 0;
    modalMainFrame?.addEventListener("touchstart", e => {
      touchStartX = e.changedTouches[0]?.clientX || 0;
    }, { passive: true });

    modalMainFrame?.addEventListener("touchend", e => {
      if (modalImages.length < 2) return;
      const touchEndX = e.changedTouches[0]?.clientX || 0;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) {
          modalIndex = (modalIndex + 1) % modalImages.length;
        } else {
          modalIndex = (modalIndex - 1 + modalImages.length) % modalImages.length;
        }
        updateModalPhoto();
      }
    }, { passive: true });

    document.addEventListener("keydown", e => {
      if (modal.hidden) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft" && modalImages.length > 1) {
        modalIndex = (modalIndex - 1 + modalImages.length) % modalImages.length;
        updateModalPhoto();
      }
      if (e.key === "ArrowRight" && modalImages.length > 1) {
        modalIndex = (modalIndex + 1) % modalImages.length;
        updateModalPhoto();
      }
    });
  }

  // =========================================================================
  // Firestore Real-time Listeners
  // =========================================================================
  const db = window.NeworaFirebase && window.NeworaFirebase.db;
  if (!db) {
    console.error("Firestore is not initialized.");
    if (collectionsGrid) {
      collectionsGrid.innerHTML = "";
      collectionsGrid.hidden = true;
    }
    if (collectionsEmpty) collectionsEmpty.hidden = false;
    return;
  }

  db.collection("settings").doc("site").onSnapshot(
    snapshot => {
      if (snapshot.exists) {
        const data = snapshot.data();
        setSectionVisibility(data && data.collectionsEnabled);
      } else {
        setSectionVisibility(true);
      }
    },
    err => {
      console.warn("Could not load site settings:", err);
      setSectionVisibility(true);
    }
  );

  db.collection("collections").onSnapshot(
    snapshot => {
      allItems = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
      renderFilters();
      renderGrid();
    },
    err => {
      console.error("Failed to load collections:", err);
      if (collectionsGrid) {
        collectionsGrid.innerHTML = "";
        collectionsGrid.hidden = true;
      }
      if (collectionsEmpty) collectionsEmpty.hidden = false;
    }
  );
})();
