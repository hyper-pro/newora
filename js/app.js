/**
 * NEWORA FASHION - Official Website Logic
 * Ultra-Fast Vanilla JavaScript (No Heavy Dependencies)
 * Seamless Facebook Page Posts, Messenger & WhatsApp Integration
 */

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // 1. BRAND & SOCIAL MEDIA CONFIGURATION
  // =========================================================================
  const NEWORA_CONFIG = {
    brandName: "Newora",
    brandFullName: "Newora Collection",
    // Official Facebook Page
    facebookPageUrl: "https://www.facebook.com/profile.php?id=61596531761510",
    facebookPageId: "61596531761510",
    messengerUrl: "https://m.me/61596531761510",
    // WhatsApp Hotline: 0722434555 (Formatted as 94722434555 for wa.me)
    whatsappNumber: "94722434555",
    whatsappDisplay: "0722434555",
    whatsappMessage: "can I get more informations about this!",
    instagramHandle: "neworafashion"
  };

  // =========================================================================
  // 2. DYNAMIC SOCIAL & CHAT ACTION LINKS
  // =========================================================================
  // WhatsApp default order inquiry link with requested short message
  const defaultWhatsAppText = encodeURIComponent(NEWORA_CONFIG.whatsappMessage);
  const waFullUrl = `https://wa.me/${NEWORA_CONFIG.whatsappNumber}?text=${defaultWhatsAppText}`;

  // Update all WhatsApp buttons
  document.querySelectorAll('.dynamic-wa-link').forEach(link => {
    link.href = waFullUrl;
  });

  // Update Facebook and Messenger buttons
  document.querySelectorAll('.dynamic-fb-link').forEach(link => {
    link.href = NEWORA_CONFIG.facebookPageUrl;
  });

  document.querySelectorAll('.dynamic-messenger-link').forEach(link => {
    link.href = NEWORA_CONFIG.messengerUrl;
  });

  // =========================================================================
  // 3. SEO FAQ ACCORDION
  // =========================================================================
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    if (!question) return;

    question.addEventListener('click', () => {
      const isActive = item.classList.contains('active');
      faqItems.forEach(i => {
        i.classList.remove('active');
        const qBtn = i.querySelector('.faq-question');
        if (qBtn) qBtn.setAttribute('aria-expanded', 'false');
      });

      if (!isActive) {
        item.classList.add('active');
        question.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // =========================================================================
  // 4. MOBILE NAVIGATION MENU TOGGLE (Enhanced Responsive Behavior)
  // =========================================================================
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  if (menuToggle && navLinks) {
    function toggleMenu(open) {
      const willOpen = typeof open === 'boolean' ? open : !navLinks.classList.contains('active');
      navLinks.classList.toggle('active', willOpen);
      menuToggle.classList.toggle('active', willOpen);
      menuToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    }

    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMenu();
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        toggleMenu(false);
      });
    });

    // Close when clicking outside menu on mobile
    document.addEventListener('click', (e) => {
      if (navLinks.classList.contains('active') && !navLinks.contains(e.target) && e.target !== menuToggle) {
        toggleMenu(false);
      }
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('active')) {
        toggleMenu(false);
      }
    });
  }

  // =========================================================================
  // 5. INTERACTIVE FROCKS MEASUREMENTS CHART & LIGHTBOX
  // =========================================================================
  const sizePills = document.querySelectorAll('.size-pill');
  const unitButtons = document.querySelectorAll('.unit-btn');
  const measurementRows = document.querySelectorAll('#measurementTable tbody tr');

  const activeSizeHeading = document.getElementById('activeSizeHeading');
  const activeUnitBadge = document.getElementById('activeUnitBadge');
  const valEls = [
    document.getElementById('valShoulder'),
    document.getElementById('valBust'),
    document.getElementById('valWaist'),
    document.getElementById('valHip'),
    document.getElementById('valKnee'),
    document.getElementById('valAnchor')
  ];

  let currentSize = 'M';
  let currentUnit = 'in';

  function formatMeasurement(inchesValue, unit, includeSuffix) {
    if (unit === 'cm') {
      const cm = (inchesValue * 2.54).toFixed(1).replace(/\.0$/, '');
      return includeSuffix ? `${cm} cm` : cm;
    }
    const whole = Math.floor(inchesValue);
    const hasHalf = Math.abs(inchesValue - whole - 0.5) < 0.01;
    const text = hasHalf ? `${whole} ½` : `${whole}`;
    return includeSuffix ? `${text}″` : text;
  }

  function renderMeasurements() {
    sizePills.forEach(pill => {
      const isSelected = pill.dataset.size === currentSize;
      pill.classList.toggle('active', isSelected);
      pill.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });

    unitButtons.forEach(btn => {
      const isSelected = btn.dataset.unit === currentUnit;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });

    if (activeUnitBadge) {
      activeUnitBadge.textContent = currentUnit === 'cm' ? 'Measurements in CM' : 'Measurements in Inches';
    }

    measurementRows.forEach(row => {
      const isSelected = row.dataset.size === currentSize;
      row.classList.toggle('is-selected', isSelected);

      const cells = row.querySelectorAll('td[data-in]');
      cells.forEach((cell, idx) => {
        const inches = parseFloat(cell.dataset.in);
        cell.textContent = formatMeasurement(inches, currentUnit, false);
        if (isSelected && valEls[idx]) {
          valEls[idx].textContent = formatMeasurement(inches, currentUnit, true);
        }
      });
    });

    if (activeSizeHeading) {
      activeSizeHeading.textContent = `Size ${currentSize}`;
    }
  }

  if (measurementRows.length > 0) {
    sizePills.forEach(pill => {
      pill.addEventListener('click', () => {
        currentSize = pill.dataset.size;
        renderMeasurements();
      });
    });

    measurementRows.forEach(row => {
      row.addEventListener('click', () => {
        currentSize = row.dataset.size;
        renderMeasurements();
      });
    });

    unitButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        currentUnit = btn.dataset.unit;
        renderMeasurements();
      });
    });

    renderMeasurements();
  }

  // Visual Chart Zoom Lightbox
  const chartLightbox = document.getElementById('chartLightbox');
  const openChartZoom = document.getElementById('openChartZoom');
  const chartPreviewImg = document.getElementById('chartPreviewImg');
  const closeChartZoom = document.getElementById('closeChartZoom');
  const chartLightboxBackdrop = document.getElementById('chartLightboxBackdrop');

  function setLightboxOpen(isOpen) {
    if (!chartLightbox) return;
    chartLightbox.hidden = !isOpen;
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  if (chartLightbox) {
    if (openChartZoom) openChartZoom.addEventListener('click', () => setLightboxOpen(true));
    if (chartPreviewImg) chartPreviewImg.addEventListener('click', () => setLightboxOpen(true));
    if (closeChartZoom) closeChartZoom.addEventListener('click', () => setLightboxOpen(false));
    if (chartLightboxBackdrop) chartLightboxBackdrop.addEventListener('click', () => setLightboxOpen(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !chartLightbox.hidden) {
        setLightboxOpen(false);
      }
    });
  }

  // =========================================================================
  // 6. SMOOTH SCROLL SPY FOR NAVIGATION
  // =========================================================================
  const sections = document.querySelectorAll('section[id]');
  window.addEventListener('scroll', () => {
    const scrollY = window.pageYOffset;
    sections.forEach(current => {
      const sectionHeight = current.offsetHeight;
      const sectionTop = current.offsetTop - 120;
      const sectionId = current.getAttribute('id');
      const targetNavLink = document.querySelector(`.nav-links a[href*='${sectionId}']`);

      if (targetNavLink) {
        if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
          document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
          targetNavLink.classList.add('active');
        }
      }
    });
  });
});
