(function () {
  const GH_STORAGE_KEY = "newora_github_config";

  // DOM Elements
  const sidebar = document.getElementById("adminSidebar");
  const sidebarBackdrop = document.getElementById("sidebarBackdrop");
  const mobileSidebarBtn = document.getElementById("mobileSidebarBtn");
  const sidebarTabs = document.querySelectorAll(".sidebar-tab");
  const tabPanels = document.querySelectorAll(".tab-panel");
  const topbarTitle = document.getElementById("topbarTitle");
  const adminToast = document.getElementById("adminToast");

  const ghStatusPill = document.getElementById("ghStatusPill");
  const ghStatusDot = document.getElementById("ghStatusDot");
  const ghStatusText = document.getElementById("ghStatusText");

  // Visibility
  const visibilityToggle = document.getElementById("collectionsVisibilityToggle");
  const visibilityBadge = document.getElementById("visibilityBadge");

  // Add Collection Form
  const addCollectionForm = document.getElementById("addCollectionForm");
  const uploadDropzone = document.getElementById("uploadDropzone");
  const photoInput = document.getElementById("photoInput");
  const photoPreviewGrid = document.getElementById("photoPreviewGrid");
  const dressCodeInput = document.getElementById("dressCodeInput");
  const titleInput = document.getElementById("titleInput");
  const priceInput = document.getElementById("priceInput");
  const discountInput = document.getElementById("discountInput");
  const pricePreviewBar = document.getElementById("pricePreviewBar");
  const bioInput = document.getElementById("bioInput");
  const limitedEditionToggle = document.getElementById("limitedEditionToggle");
  const tagInput = document.getElementById("tagInput");
  const addTagBtn = document.getElementById("addTagBtn");
  const quickTagBtns = document.querySelectorAll(".quick-tag-btn");
  const selectedTagsList = document.getElementById("selectedTagsList");
  const publishBtn = document.getElementById("publishBtn");
  const resetFormBtn = document.getElementById("resetFormBtn");
  const publishProgress = document.getElementById("publishProgress");

  // List & Maintenance
  const collectionsAdminList = document.getElementById("collectionsAdminList");
  const collectionsCount = document.getElementById("collectionsCount");
  const cleanHistoryBtn = document.getElementById("cleanHistoryBtn");

  // GitHub Settings Form
  const githubSettingsForm = document.getElementById("githubSettingsForm");
  const ghTokenInput = document.getElementById("ghTokenInput");
  const ghOwnerInput = document.getElementById("ghOwnerInput");
  const ghRepoInput = document.getElementById("ghRepoInput");
  const ghBranchInput = document.getElementById("ghBranchInput");
  const toggleTokenVisBtn = document.getElementById("toggleTokenVisBtn");
  const saveGithubBtn = document.getElementById("saveGithubBtn");
  const clearGithubBtn = document.getElementById("clearGithubBtn");
  const ghVerifyMsg = document.getElementById("ghVerifyMsg");

  // State
  let selectedPhotos = []; // Array<{ file, previewUrl, name }>
  let selectedTags = [];
  let toastTimer = null;

  // =========================================================================
  // Utilities & Tab Switching
  // =========================================================================
  function showToast(message, type = "success") {
    if (!adminToast) return;
    clearTimeout(toastTimer);
    adminToast.textContent = message;
    adminToast.className = `admin-toast ${type}`;
    adminToast.hidden = false;
    toastTimer = setTimeout(() => {
      adminToast.hidden = true;
    }, 6000);
  }

  function formatFirebaseError(err) {
    if (!err) return "Unknown Firebase error.";
    if (err.code === "permission-denied") {
      return "Firebase permission denied. Please publish firestore.rules in Firebase Console → Firestore Database → Rules.";
    }
    return err.message || String(err);
  }

  function setSidebarOpen(isOpen) {
    sidebar?.classList.toggle("open", isOpen);
    if (sidebarBackdrop) sidebarBackdrop.hidden = !isOpen;
  }

  function switchTab(tabName) {
    sidebarTabs.forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    tabPanels.forEach(panel => {
      const isTarget = panel.id === `tab-${tabName}`;
      panel.classList.toggle("active", isTarget);
      panel.hidden = !isTarget;
    });
    if (topbarTitle) {
      topbarTitle.textContent = tabName === "github-settings" ? "GitHub & Token Settings" : "Manage Collections";
    }
    setSidebarOpen(false);
  }

  sidebarTabs.forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  ghStatusPill?.addEventListener("click", () => switchTab("github-settings"));

  mobileSidebarBtn?.addEventListener("click", e => {
    e.stopPropagation();
    setSidebarOpen(!sidebar?.classList.contains("open"));
  });

  sidebarBackdrop?.addEventListener("click", () => setSidebarOpen(false));

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && sidebar?.classList.contains("open")) {
      setSidebarOpen(false);
    }
  });

  document.addEventListener("click", e => {
    if (sidebar?.classList.contains("open") && !sidebar.contains(e.target) && e.target !== mobileSidebarBtn) {
      setSidebarOpen(false);
    }
  });

  // =========================================================================
  // GitHub Configuration (Saved in localStorage)
  // =========================================================================
  function getGithubConfig() {
    try {
      const raw = localStorage.getItem(GH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          token: (parsed.token || "").trim(),
          owner: (parsed.owner || "").trim(),
          repo: (parsed.repo || "").trim(),
          branch: (parsed.branch || "main").trim() || "main"
        };
      }
    } catch (err) {
      console.warn("Could not read GitHub config:", err);
    }
    return { token: "", owner: "", repo: "", branch: "main" };
  }

  function saveGithubConfig(cfg) {
    localStorage.setItem(GH_STORAGE_KEY, JSON.stringify(cfg));
  }

  function populateGithubForm() {
    const cfg = getGithubConfig();

    if (!cfg.owner && window.location.hostname.endsWith(".github.io")) {
      cfg.owner = window.location.hostname.split(".")[0];
      const parts = window.location.pathname.split("/").filter(Boolean);
      if (parts.length > 0 && !cfg.repo) {
        cfg.repo = parts[0];
      }
    }

    if (ghTokenInput) ghTokenInput.value = cfg.token;
    if (ghOwnerInput) ghOwnerInput.value = cfg.owner;
    if (ghRepoInput) ghRepoInput.value = cfg.repo;
    if (ghBranchInput) ghBranchInput.value = cfg.branch || "main";

    updateGithubStatusUI(cfg);
  }

  function updateGithubStatusUI(cfg) {
    const isReady = Boolean(cfg.token && cfg.owner && cfg.repo);
    ghStatusDot?.classList.toggle("connected", isReady);
    if (ghStatusText) {
      ghStatusText.textContent = isReady ? `GitHub: ${cfg.owner}/${cfg.repo}` : "GitHub Not Configured";
    }
  }

  toggleTokenVisBtn?.addEventListener("click", () => {
    const isPass = ghTokenInput.type === "password";
    ghTokenInput.type = isPass ? "text" : "password";
    toggleTokenVisBtn.textContent = isPass ? "Hide" : "Show";
  });

  async function ghFetch(url, token, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.headers || {})
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = data?.message || `GitHub API error (${res.status})`;
      const err = new Error(errMsg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  githubSettingsForm?.addEventListener("submit", async e => {
    e.preventDefault();
    const cfg = {
      token: ghTokenInput.value.trim(),
      owner: ghOwnerInput.value.trim(),
      repo: ghRepoInput.value.trim(),
      branch: ghBranchInput.value.trim() || "main"
    };

    if (!cfg.token || !cfg.owner || !cfg.repo) {
      showToast("Please enter your GitHub token, username, and repository name.", "error");
      return;
    }

    saveGithubBtn.disabled = true;
    saveGithubBtn.textContent = "Verifying...";
    ghVerifyMsg.hidden = true;

    try {
      const repoInfo = await ghFetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}`, cfg.token);
      if (!cfg.branch && repoInfo.default_branch) {
        cfg.branch = repoInfo.default_branch;
        ghBranchInput.value = cfg.branch;
      }
      saveGithubConfig(cfg);
      updateGithubStatusUI(cfg);

      ghVerifyMsg.textContent = `Connected to ${repoInfo.full_name} (branch: ${cfg.branch}). Token saved.`;
      ghVerifyMsg.hidden = false;
      showToast("GitHub token saved and verified.", "success");
    } catch (err) {
      showToast(`GitHub verification failed: ${err.message}`, "error");
    } finally {
      saveGithubBtn.disabled = false;
      saveGithubBtn.textContent = "Save & Verify Connection";
    }
  });

  clearGithubBtn?.addEventListener("click", () => {
    localStorage.removeItem(GH_STORAGE_KEY);
    ghTokenInput.value = "";
    ghVerifyMsg.hidden = true;
    updateGithubStatusUI(getGithubConfig());
    showToast("Saved GitHub token cleared from this browser.", "success");
  });

  // =========================================================================
  // Photo Upload & Preview + Client-Side Optimization
  // =========================================================================
  function renderPhotoPreviews() {
    photoPreviewGrid.innerHTML = "";
    if (selectedPhotos.length === 0) {
      photoPreviewGrid.hidden = true;
      return;
    }

    photoPreviewGrid.hidden = false;
    selectedPhotos.forEach((item, idx) => {
      const box = document.createElement("div");
      box.className = "photo-preview-item";

      const img = document.createElement("img");
      img.src = item.previewUrl;
      img.alt = item.name;
      box.appendChild(img);

      if (idx === 0) {
        const cover = document.createElement("span");
        cover.className = "photo-cover-label";
        cover.textContent = "Cover";
        box.appendChild(cover);
      }

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "photo-remove-btn";
      removeBtn.textContent = "×";
      removeBtn.setAttribute("aria-label", "Remove photo");
      removeBtn.addEventListener("click", () => {
        URL.revokeObjectURL(item.previewUrl);
        selectedPhotos.splice(idx, 1);
        renderPhotoPreviews();
      });
      box.appendChild(removeBtn);

      photoPreviewGrid.appendChild(box);
    });
  }

  function addFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => f.type.startsWith("image/"));
    if (!files.length) return;

    files.forEach(file => {
      selectedPhotos.push({
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name
      });
    });
    renderPhotoPreviews();
  }

  uploadDropzone?.addEventListener("click", () => photoInput?.click());

  photoInput?.addEventListener("change", () => {
    addFiles(photoInput.files);
    photoInput.value = "";
  });

  uploadDropzone?.addEventListener("dragover", e => {
    e.preventDefault();
    uploadDropzone.classList.add("is-dragover");
  });

  uploadDropzone?.addEventListener("dragleave", () => {
    uploadDropzone.classList.remove("is-dragover");
  });

  uploadDropzone?.addEventListener("drop", e => {
    e.preventDefault();
    uploadDropzone.classList.remove("is-dragover");
    addFiles(e.dataTransfer?.files);
  });

  async function fileToOptimizedBase64(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1600;
        let { width, height } = img;

        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
        const base64 = dataUrl.split(",")[1];
        resolve({ base64, ext: "jpg" });
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error(`Could not process image: ${file.name}`));
      };

      img.src = objectUrl;
    });
  }

  // =========================================================================
  // Special Tags Management
  // =========================================================================
  function renderTags() {
    selectedTagsList.innerHTML = "";
    if (selectedTags.length === 0) {
      selectedTagsList.hidden = true;
      return;
    }
    selectedTagsList.hidden = false;
    selectedTags.forEach((tag, idx) => {
      const chip = document.createElement("span");
      chip.className = "selected-tag-chip";
      chip.textContent = tag;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "×";
      btn.setAttribute("aria-label", `Remove ${tag}`);
      btn.addEventListener("click", () => {
        selectedTags.splice(idx, 1);
        renderTags();
      });
      chip.appendChild(btn);
      selectedTagsList.appendChild(chip);
    });
  }

  function addTag(rawTag) {
    const clean = String(rawTag || "").trim();
    if (!clean) return;
    if (!selectedTags.some(t => t.toLowerCase() === clean.toLowerCase())) {
      selectedTags.push(clean);
      renderTags();
    }
  }

  addTagBtn?.addEventListener("click", () => {
    addTag(tagInput.value);
    tagInput.value = "";
    tagInput.focus();
  });

  tagInput?.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag(tagInput.value);
      tagInput.value = "";
    }
  });

  quickTagBtns.forEach(btn => {
    btn.addEventListener("click", () => addTag(btn.dataset.tag));
  });

  function formatLkr(amount) {
    const n = Math.round(Number(amount) || 0);
    return `LKR ${n.toLocaleString("en-US")}`;
  }

  function computePricing() {
    const rawPrice = parseFloat(priceInput?.value || "0");
    const price = Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(rawPrice) : 0;
    const rawDisc = parseFloat(discountInput?.value || "0");
    const discountPercent =
      price > 0 && Number.isFinite(rawDisc) && rawDisc > 0
        ? Math.min(99, Math.round(rawDisc))
        : 0;
    const finalPrice = discountPercent > 0 ? Math.round(price * (1 - discountPercent / 100)) : price;
    return { price, discountPercent, finalPrice };
  }

  function updatePricePreview() {
    if (!pricePreviewBar) return;
    const { price, discountPercent, finalPrice } = computePricing();
    if (price <= 0) {
      pricePreviewBar.hidden = true;
      pricePreviewBar.innerHTML = "";
      return;
    }

    pricePreviewBar.hidden = false;
    if (discountPercent > 0) {
      pricePreviewBar.innerHTML = `
        <span>Website Price: <span class="price-preview-old">${formatLkr(price)}</span><strong>${formatLkr(finalPrice)}</strong></span>
        <span class="price-preview-badge">${discountPercent}% OFF</span>
      `;
    } else {
      pricePreviewBar.innerHTML = `<span>Website Price: <strong>${formatLkr(price)}</strong></span>`;
    }
  }

  priceInput?.addEventListener("input", updatePricePreview);
  discountInput?.addEventListener("input", updatePricePreview);

  function resetAddForm() {
    addCollectionForm?.reset();
    selectedPhotos.forEach(p => URL.revokeObjectURL(p.previewUrl));
    selectedPhotos = [];
    selectedTags = [];
    renderPhotoPreviews();
    renderTags();
    updatePricePreview();
    if (publishProgress) publishProgress.hidden = true;
  }

  resetFormBtn?.addEventListener("click", resetAddForm);

  // =========================================================================
  // Firebase Initialization & Operations
  // =========================================================================
  const db = window.NeworaFirebase && window.NeworaFirebase.db;

  function updateVisibilityUI(enabled) {
    const isOn = enabled !== false;
    if (visibilityToggle) visibilityToggle.checked = isOn;
    if (visibilityBadge) {
      visibilityBadge.textContent = isOn ? "Live on Website" : "Hidden from Website";
      visibilityBadge.classList.toggle("is-off", !isOn);
    }
  }

  if (db) {
    db.collection("settings").doc("site").onSnapshot(
      snapshot => {
        const enabled = snapshot.exists ? snapshot.data().collectionsEnabled : true;
        updateVisibilityUI(enabled);
      },
      err => {
        console.warn("Could not read site settings:", err);
        updateVisibilityUI(true);
      }
    );
  } else {
    updateVisibilityUI(true);
  }

  visibilityToggle?.addEventListener("change", async () => {
    if (!db) {
      showToast("Firebase is not connected. Check your internet connection.", "error");
      visibilityToggle.checked = !visibilityToggle.checked;
      return;
    }
    const enabled = visibilityToggle.checked;
    updateVisibilityUI(enabled);
    try {
      await db.collection("settings").doc("site").set(
        {
          collectionsEnabled: enabled,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        },
        { merge: true }
      );
      showToast(
        enabled
          ? "Collections section and tab are now enabled on the website."
          : "Collections section and tab are now hidden from the website.",
        "success"
      );
    } catch (err) {
      updateVisibilityUI(!enabled);
      showToast(`Failed to update visibility: ${formatFirebaseError(err)}`, "error");
    }
  });

  // Publish Collection (GitHub Photos + Firebase Firestore Metadata)
  function slugify(str) {
    return String(str || "piece")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "piece";
  }

  addCollectionForm?.addEventListener("submit", async e => {
    e.preventDefault();

    if (!db) {
      showToast("Firebase is not connected. Please reload with internet access.", "error");
      return;
    }

    const gh = getGithubConfig();
    if (!gh.token || !gh.owner || !gh.repo) {
      showToast("Please configure your GitHub token & repository first.", "error");
      switchTab("github-settings");
      return;
    }

    const dressCode = dressCodeInput.value.trim();
    const title = titleInput.value.trim();
    const bio = bioInput.value.trim();
    const limitedEdition = limitedEditionToggle.checked;
    const { price, discountPercent, finalPrice } = computePricing();

    if (selectedPhotos.length === 0) {
      showToast("Please upload at least one dress photo.", "error");
      return;
    }
    if (!dressCode || !title) {
      showToast("Dress Code and Title are required.", "error");
      return;
    }

    publishBtn.disabled = true;
    publishProgress.hidden = false;

    const folderId = `${slugify(dressCode)}-${Date.now()}`;
    const uploadedImages = [];

    try {
      for (let i = 0; i < selectedPhotos.length; i++) {
        publishProgress.textContent = `Uploading photo ${i + 1} of ${selectedPhotos.length} to GitHub...`;
        const { base64, ext } = await fileToOptimizedBase64(selectedPhotos[i].file);
        const filePath = `assets/collections/${folderId}/photo-${i + 1}.${ext}`;

        const result = await ghFetch(
          `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/${filePath}`,
          gh.token,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: `Add collection photo: ${dressCode} (${i + 1}/${selectedPhotos.length})`,
              content: base64,
              branch: gh.branch
            })
          }
        );

        const rawUrl = `https://raw.githubusercontent.com/${gh.owner}/${gh.repo}/${gh.branch}/${filePath}`;
        uploadedImages.push({
          url: rawUrl,
          path: filePath,
          sha: result?.content?.sha || ""
        });
      }

      publishProgress.textContent = "Saving dress details to Firebase...";
      await db.collection("collections").add({
        dressCode,
        title,
        price,
        discountPercent,
        finalPrice,
        bio,
        limitedEdition,
        tags: [...selectedTags],
        images: uploadedImages,
        imageUrls: uploadedImages.map(img => img.url),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      resetAddForm();
      showToast(`"${title}" (${dressCode}) published successfully!`, "success");
    } catch (err) {
      console.error("Publish error:", err);
      showToast(`Failed to publish: ${formatFirebaseError(err)}`, "error");
      publishProgress.hidden = true;
    } finally {
      publishBtn.disabled = false;
    }
  });

  // Delete from BOTH Firebase & GitHub
  async function deleteGithubFile(gh, filePath, knownSha) {
    let sha = knownSha;
    const apiUrl = `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/${filePath}`;

    if (!sha) {
      try {
        const info = await ghFetch(`${apiUrl}?ref=${encodeURIComponent(gh.branch)}`, gh.token);
        sha = info.sha;
      } catch (err) {
        if (err.status === 404) return;
        throw err;
      }
    }

    try {
      await ghFetch(apiUrl, gh.token, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Remove collection photo: ${filePath}`,
          sha,
          branch: gh.branch
        })
      });
    } catch (err) {
      if (err.status === 409 || err.status === 422) {
        const fresh = await ghFetch(`${apiUrl}?ref=${encodeURIComponent(gh.branch)}`, gh.token);
        await ghFetch(apiUrl, gh.token, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: `Remove collection photo: ${filePath}`,
            sha: fresh.sha,
            branch: gh.branch
          })
        });
      } else if (err.status !== 404) {
        throw err;
      }
    }
  }

  async function handleDeleteCollection(item, btn) {
    const gh = getGithubConfig();
    if (!gh.token || !gh.owner || !gh.repo) {
      showToast("Configure your GitHub token first so photos can also be deleted from GitHub.", "error");
      switchTab("github-settings");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${item.title}" (${item.dressCode})?\n\nThis will permanently delete the dress from Firebase and remove its photos from GitHub.`
    );
    if (!confirmed) return;

    btn.disabled = true;
    btn.textContent = "Deleting...";

    try {
      const imgs = Array.isArray(item.images) ? item.images : [];
      for (const img of imgs) {
        if (img && img.path) {
          await deleteGithubFile(gh, img.path, img.sha);
        }
      }

      await db.collection("collections").doc(item.id).delete();
      showToast(`Deleted "${item.title}" from Firebase and GitHub.`, "success");
    } catch (err) {
      console.error("Delete error:", err);
      showToast(`Delete failed: ${formatFirebaseError(err)}`, "error");
      btn.disabled = false;
      btn.textContent = "Delete";
    }
  }

  function getTimestampMillis(ts) {
    if (!ts) return Date.now();
    if (typeof ts.toMillis === "function") return ts.toMillis();
    if (typeof ts.seconds === "number") return ts.seconds * 1000;
    return 0;
  }

  if (db) {
    db.collection("collections").onSnapshot(
      snapshot => {
        const items = snapshot.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));

        collectionsCount.textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;
        collectionsAdminList.innerHTML = "";

        if (items.length === 0) {
          collectionsAdminList.innerHTML = '<p class="muted-empty">No collections published yet. Add your first piece on the left.</p>';
          return;
        }

        items.forEach(item => {
          const row = document.createElement("div");
          row.className = "admin-item-row";

          const thumbUrl =
            (Array.isArray(item.images) && item.images[0]?.url) ||
            (Array.isArray(item.imageUrls) && item.imageUrls[0]) ||
            "";

          const img = document.createElement("img");
          img.className = "admin-item-thumb";
          if (thumbUrl) img.src = thumbUrl;
          img.alt = item.title || "";
          img.onerror = () => { img.style.visibility = "hidden"; };
          row.appendChild(img);

          const info = document.createElement("div");
          info.className = "admin-item-info";

          const top = document.createElement("div");
          top.className = "admin-item-top";

          const code = document.createElement("span");
          code.className = "admin-item-code";
          code.textContent = item.dressCode || "NWR";
          top.appendChild(code);

          if (item.limitedEdition) {
            const lim = document.createElement("span");
            lim.className = "admin-item-limited";
            lim.textContent = "Limited Edition";
            top.appendChild(lim);
          }

          const title = document.createElement("div");
          title.className = "admin-item-title";
          title.textContent = item.title || "Untitled";

          const photoCount = Array.isArray(item.images)
            ? item.images.length
            : Array.isArray(item.imageUrls)
              ? item.imageUrls.length
              : 0;
          const tagsText = Array.isArray(item.tags) && item.tags.length > 0 ? ` • ${item.tags.join(", ")}` : "";
          const itemPrice = Number(item.price) || 0;
          const itemDisc = Number(item.discountPercent) || 0;
          const itemFinal = Number(item.finalPrice) || (itemDisc > 0 ? Math.round(itemPrice * (1 - itemDisc / 100)) : itemPrice);
          const priceText =
            itemPrice > 0
              ? itemDisc > 0
                ? `${formatLkr(itemFinal)} (${itemDisc}% OFF) • `
                : `${formatLkr(itemPrice)} • `
              : "";

          const meta = document.createElement("div");
          meta.className = "admin-item-meta";
          meta.textContent = `${priceText}${photoCount} ${photoCount === 1 ? "photo" : "photos"}${tagsText}`;

          info.appendChild(top);
          info.appendChild(title);
          info.appendChild(meta);
          row.appendChild(info);

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn-delete-item";
          delBtn.textContent = "Delete";
          delBtn.addEventListener("click", () => handleDeleteCollection(item, delBtn));
          row.appendChild(delBtn);

          collectionsAdminList.appendChild(row);
        });
      },
      err => {
        console.error("Failed to load collections:", err);
        collectionsAdminList.innerHTML = `<p class="muted-empty">${formatFirebaseError(err)}</p>`;
      }
    );
  } else {
    collectionsAdminList.innerHTML = '<p class="muted-empty">Firebase SDK unavailable. Please check your internet connection.</p>';
  }

  // =========================================================================
  // Clean GitHub Commit History (Orphan Root Commit Squash via Git Data API)
  // =========================================================================
  cleanHistoryBtn?.addEventListener("click", async () => {
    const gh = getGithubConfig();
    if (!gh.token || !gh.owner || !gh.repo) {
      showToast("Please configure your GitHub token and repository first.", "error");
      switchTab("github-settings");
      return;
    }

    const confirmed = window.confirm(
      `Clean GitHub commit history for ${gh.owner}/${gh.repo} (${gh.branch})?\n\nAll current files and photos will remain untouched, and past commits will be squashed into a single clean commit.`
    );
    if (!confirmed) return;

    cleanHistoryBtn.disabled = true;
    const labelSpan = cleanHistoryBtn.querySelector("span");
    if (labelSpan) labelSpan.textContent = "Cleaning history...";

    try {
      const refData = await ghFetch(
        `https://api.github.com/repos/${gh.owner}/${gh.repo}/git/ref/heads/${encodeURIComponent(gh.branch)}`,
        gh.token
      );
      const currentCommitSha = refData.object.sha;

      const commitData = await ghFetch(
        `https://api.github.com/repos/${gh.owner}/${gh.repo}/git/commits/${currentCommitSha}`,
        gh.token
      );
      const treeSha = commitData.tree.sha;

      const newCommit = await ghFetch(
        `https://api.github.com/repos/${gh.owner}/${gh.repo}/git/commits`,
        gh.token,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: "Clean repository history (Newora Admin)",
            tree: treeSha,
            parents: []
          })
        }
      );

      await ghFetch(
        `https://api.github.com/repos/${gh.owner}/${gh.repo}/git/refs/heads/${encodeURIComponent(gh.branch)}`,
        gh.token,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sha: newCommit.sha,
            force: true
          })
        }
      );

      showToast("GitHub commit history cleaned successfully (squashed to 1 commit).", "success");
    } catch (err) {
      console.error("Clean history error:", err);
      showToast(`Failed to clean history: ${err.message}`, "error");
    } finally {
      cleanHistoryBtn.disabled = false;
      if (labelSpan) labelSpan.textContent = "Clean GitHub History";
    }
  });

  // Initialize
  populateGithubForm();
})();
