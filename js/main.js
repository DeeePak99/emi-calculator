/**
 * RupeeEMI — Theme Toggle, Navigation, Calculator UI, and Contact Form
 * Pure vanilla JavaScript. No frameworks or external dependencies.
 */
(function () {
  "use strict";

  const THEME_STORAGE_KEY = "color-scheme";
  const darkMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  /* ========================================================================
     1. Light / Dark Mode Toggle (System-aware + Persistent)
     ======================================================================== */
  function getStoredTheme() {
    try {
      const value = localStorage.getItem(THEME_STORAGE_KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch {
      return null;
    }
  }

  function setStoredTheme(value) {
    try {
      if (value === null) {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, value);
      }
    } catch {
      // Ignore storage errors when cookies/storage are blocked
    }
  }

  function applyColorScheme(stored) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const content = stored ?? "light dark";
    if (meta) {
      meta.content = content;
    }
    if (stored === "light" || stored === "dark") {
      document.documentElement.dataset.theme = stored;
    } else {
      delete document.documentElement.dataset.theme;
    }
  }

  function initThemeToggle() {
    const toggleBtn = document.querySelector(".theme-toggle");
    applyColorScheme(getStoredTheme());

    if (!toggleBtn) return;

    toggleBtn.addEventListener("click", () => {
      const stored = getStoredTheme();
      const systemScheme = darkMediaQuery.matches ? "dark" : "light";
      const currentRendered = stored ?? systemScheme;
      const targetScheme = currentRendered === "dark" ? "light" : "dark";

      // Store override only if it differs from system; otherwise revert to system
      if (targetScheme === systemScheme) {
        setStoredTheme(null);
        applyColorScheme(null);
      } else {
        setStoredTheme(targetScheme);
        applyColorScheme(targetScheme);
      }
    });

    // Keep multiple tabs synchronized
    window.addEventListener("storage", (event) => {
      if (event.key === THEME_STORAGE_KEY) {
        applyColorScheme(getStoredTheme());
      }
    });
  }

  /* ========================================================================
     2. Responsive Navigation (Popover on Mobile, Inline on Desktop)
     ======================================================================== */
  function initNavigation() {
    const menuBtn = document.querySelector(".menu-button");
    const siteMenu = document.getElementById("site-menu");
    if (!menuBtn || !siteMenu) return;

    const desktopMedia = window.matchMedia("(min-width: 64rem)");
    const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");

    function syncNavMode() {
      if (desktopMedia.matches) {
        if (supportsPopover && siteMenu.matches(":popover-open")) {
          siteMenu.hidePopover();
        }
        siteMenu.removeAttribute("popover");
        siteMenu.classList.remove(":popover-open");
        menuBtn.setAttribute("aria-expanded", "false");
      } else {
        siteMenu.setAttribute("popover", "auto");
      }
    }

    syncNavMode();
    desktopMedia.addEventListener("change", syncNavMode);

    if (supportsPopover) {
      siteMenu.addEventListener("toggle", (event) => {
        menuBtn.setAttribute("aria-expanded", String(event.newState === "open"));
      });
    } else {
      // Fallback for older browsers without native Popover API
      menuBtn.addEventListener("click", () => {
        const isOpen = siteMenu.classList.toggle(":popover-open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && siteMenu.classList.contains(":popover-open")) {
          siteMenu.classList.remove(":popover-open");
          menuBtn.setAttribute("aria-expanded", "false");
          menuBtn.focus();
        }
      });

      document.addEventListener("click", (event) => {
        if (
          !desktopMedia.matches &&
          siteMenu.classList.contains(":popover-open") &&
          !siteMenu.contains(event.target) &&
          !menuBtn.contains(event.target)
        ) {
          siteMenu.classList.remove(":popover-open");
          menuBtn.setAttribute("aria-expanded", "false");
        }
      });
    }
  }

  /* ========================================================================
     3. EMI Calculator Controller
     ======================================================================== */
  function initCalculator() {
    const rootEl = document.getElementById("emi-calculator");
    const form = document.getElementById("emi-form");
    if (!rootEl || !form || !window.EMICalc) return;

    const {
      formatINR,
      formatNumberIN,
      buildAmortizationSchedule,
      scheduleToCSV,
    } = window.EMICalc;

    // Elements
    const amountInput = document.getElementById("loan-amount");
    const amountSlider = document.getElementById("loan-amount-slider");
    const amountError = document.getElementById("loan-amount-error");

    const rateInput = document.getElementById("interest-rate");
    const rateSlider = document.getElementById("interest-rate-slider");
    const rateError = document.getElementById("interest-rate-error");

    const tenureInput = document.getElementById("loan-tenure");
    const tenureSlider = document.getElementById("loan-tenure-slider");
    const tenureError = document.getElementById("loan-tenure-error");
    const tenureMinLabel = document.getElementById("tenure-min-label");
    const tenureMaxLabel = document.getElementById("tenure-max-label");
    const unitButtons = Array.from(form.querySelectorAll("[data-tenure-unit]"));

    const prepayInput = document.getElementById("prepayment-amount");
    const prepaySlider = document.getElementById("prepayment-slider");
    const prepayError = document.getElementById("prepayment-error");

    const resetBtn = document.getElementById("reset-btn");
    const printBtn = document.getElementById("print-btn");
    const csvBtn = document.getElementById("csv-btn");
    const expandAllBtn = document.getElementById("expand-all-btn");
    const liveStatus = document.getElementById("calc-live-status");

    // Outputs
    const emiValueEl = document.getElementById("result-emi");
    const emiSubtextEl = document.getElementById("result-emi-subtext");
    const principalResultEl = document.getElementById("result-principal");
    const principalPctEl = document.getElementById("result-principal-pct");
    const interestResultEl = document.getElementById("result-interest");
    const interestPctEl = document.getElementById("result-interest-pct");
    const totalResultEl = document.getElementById("result-total");
    const prepayBannerEl = document.getElementById("prepay-banner");
    const prepayMonthsSavedEl = document.getElementById("prepay-months-saved");
    const prepayInterestSavedEl = document.getElementById("prepay-interest-saved");

    const donutPrincipalCircle = document.getElementById("donut-principal-arc");
    const donutCenterVal = document.getElementById("donut-center-val");
    const legendPrincipalEl = document.getElementById("legend-principal");
    const legendInterestEl = document.getElementById("legend-interest");
    const scheduleBody = document.getElementById("schedule-body");

    // Preset configuration from page data attributes
    const defaults = {
      amount: Number(rootEl.dataset.defaultAmount) || 1000000,
      rate: Number(rootEl.dataset.defaultRate) || 8.5,
      tenure: Number(rootEl.dataset.defaultTenure) || 20,
      unit: rootEl.dataset.defaultUnit === "months" ? "months" : "years",
      maxYears: Number(rootEl.dataset.maxYears) || 30,
      prepayment: 0,
    };

    const LIMITS = {
      minAmount: 1000,
      maxAmount: 1000000000,
      minRate: 0,
      maxRate: 50,
      minMonths: 1,
      maxMonths: 600,
    };

    let currentUnit = defaults.unit;
    let lastValidResult = null;
    let allExpanded = false;

    const DONUT_RADIUS = 58;
    const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

    function syncSliderFill(slider, value, valueText) {
      if (!slider) return;
      const min = Number(slider.min);
      const max = Number(slider.max);
      const safeMin = Number.isFinite(min) ? min : 0;
      const safeMax = Number.isFinite(max) ? max : 100;
      const clamped = Math.min(
        safeMax,
        Math.max(safeMin, Number.isFinite(value) ? value : safeMin)
      );
      slider.value = String(clamped);
      const synced = Number(slider.value);
      const displayValue = Number.isFinite(synced) ? synced : clamped;
      slider.style.setProperty("--attr-min", String(safeMin));
      slider.style.setProperty("--attr-max", String(safeMax));
      slider.style.setProperty("--control-value", String(displayValue));
      if (valueText) {
        slider.setAttribute("aria-valuetext", valueText);
      }
    }

    function setFieldError(inputEl, errorEl, message) {
      const wrapper = inputEl.closest(".input-affix");
      if (message) {
        inputEl.setAttribute("aria-invalid", "true");
        wrapper?.classList.add("is-invalid");
        errorEl.textContent = message;
        errorEl.hidden = false;
      } else {
        inputEl.removeAttribute("aria-invalid");
        wrapper?.classList.remove("is-invalid");
        errorEl.textContent = "";
        errorEl.hidden = true;
      }
    }

    function updateTenureBounds() {
      if (currentUnit === "years") {
        tenureInput.min = "0.1";
        tenureInput.max = String(LIMITS.maxMonths / 12);
        tenureSlider.min = "0.5";
        tenureSlider.max = String(defaults.maxYears);
        tenureSlider.step = "0.5";
        if (tenureMinLabel) tenureMinLabel.textContent = "0.5 yr";
        if (tenureMaxLabel) tenureMaxLabel.textContent = `${defaults.maxYears} yrs`;
      } else {
        const maxM = defaults.maxYears * 12;
        tenureInput.min = String(LIMITS.minMonths);
        tenureInput.max = String(LIMITS.maxMonths);
        tenureSlider.min = "1";
        tenureSlider.max = String(maxM);
        tenureSlider.step = "1";
        if (tenureMinLabel) tenureMinLabel.textContent = "1 mo";
        if (tenureMaxLabel) tenureMaxLabel.textContent = `${maxM} mos`;
      }

      for (const btn of unitButtons) {
        const isSelected = btn.dataset.tenureUnit === currentUnit;
        btn.setAttribute("aria-pressed", String(isSelected));
      }
    }

    function getTenureInMonths(rawTenure) {
      if (!Number.isFinite(rawTenure)) return NaN;
      return currentUnit === "years"
        ? Math.round(rawTenure * 12)
        : Math.round(rawTenure);
    }

    function validateAll() {
      const amount = Number(amountInput.value);
      const rate = Number(rateInput.value);
      const rawTenure = Number(tenureInput.value);
      const prepayment = prepayInput.value.trim() === "" ? 0 : Number(prepayInput.value);

      let valid = true;

      if (amountInput.value.trim() === "" || !Number.isFinite(amount)) {
        setFieldError(amountInput, amountError, "Please enter a valid loan amount.");
        valid = false;
      } else if (amount < LIMITS.minAmount || amount > LIMITS.maxAmount) {
        setFieldError(
          amountInput,
          amountError,
          `Enter an amount between ${formatINR(LIMITS.minAmount)} and ${formatINR(LIMITS.maxAmount)}.`
        );
        valid = false;
      } else {
        setFieldError(amountInput, amountError, "");
      }

      if (rateInput.value.trim() === "" || !Number.isFinite(rate)) {
        setFieldError(rateInput, rateError, "Please enter an annual interest rate.");
        valid = false;
      } else if (rate < LIMITS.minRate || rate > LIMITS.maxRate) {
        setFieldError(
          rateInput,
          rateError,
          `Interest rate must be between ${LIMITS.minRate}% and ${LIMITS.maxRate}%.`
        );
        valid = false;
      } else {
        setFieldError(rateInput, rateError, "");
      }

      const months = getTenureInMonths(rawTenure);
      if (tenureInput.value.trim() === "" || !Number.isFinite(rawTenure) || rawTenure <= 0) {
        setFieldError(tenureInput, tenureError, "Please enter a valid loan tenure.");
        valid = false;
      } else if (months < LIMITS.minMonths || months > LIMITS.maxMonths) {
        const maxDisplay =
          currentUnit === "years"
            ? `${LIMITS.maxMonths / 12} years`
            : `${LIMITS.maxMonths} months`;
        const minDisplay = currentUnit === "years" ? "0.1 years (1 month)" : "1 month";
        setFieldError(
          tenureInput,
          tenureError,
          `Tenure must be between ${minDisplay} and ${maxDisplay}.`
        );
        valid = false;
      } else {
        setFieldError(tenureInput, tenureError, "");
      }

      if (!Number.isFinite(prepayment) || prepayment < 0) {
        setFieldError(
          prepayInput,
          prepayError,
          "Extra monthly payment cannot be negative."
        );
        valid = false;
      } else if (Number.isFinite(amount) && prepayment > amount) {
        setFieldError(
          prepayInput,
          prepayError,
          "Extra monthly payment cannot exceed the loan amount."
        );
        valid = false;
      } else {
        setFieldError(prepayInput, prepayError, "");
      }

      return valid ? { amount, rate, months, prepayment } : null;
    }

    function renderDonut(principalPct, interestPct, totalPayment) {
      if (!donutPrincipalCircle) return;
      const principalArc = (Math.max(0, Math.min(100, principalPct)) / 100) * DONUT_CIRCUMFERENCE;
      donutPrincipalCircle.setAttribute(
        "stroke-dasharray",
        `${principalArc.toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`
      );
      if (donutCenterVal) {
        donutCenterVal.textContent = formatINR(totalPayment);
      }
      if (legendPrincipalEl) {
        legendPrincipalEl.textContent = `${principalPct.toFixed(1)}%`;
      }
      if (legendInterestEl) {
        legendInterestEl.textContent = `${interestPct.toFixed(1)}%`;
      }
    }

    function createCell(text) {
      const td = document.createElement("td");
      td.textContent = text;
      return td;
    }

    function renderSchedule(result) {
      if (!scheduleBody) return;
      const fragment = document.createDocumentFragment();
      allExpanded = false;
      if (expandAllBtn) {
        expandAllBtn.setAttribute("aria-expanded", "false");
        expandAllBtn.textContent = "Expand all years";
      }

      for (const yr of result.years) {
        const yearRow = document.createElement("tr");
        yearRow.className = "year-row";

        const yearCell = document.createElement("th");
        yearCell.scope = "row";

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "year-toggle";
        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.dataset.yearGroupToggle = String(yr.year);

        const chevron = document.createElement("span");
        chevron.className = "year-chevron";
        chevron.setAttribute("aria-hidden", "true");
        chevron.textContent = "▸";

        const labelText = document.createElement("span");
        labelText.textContent = `Year ${yr.year}`;

        toggleBtn.append(chevron, labelText);
        yearCell.appendChild(toggleBtn);
        yearRow.append(
          yearCell,
          createCell(formatINR(yr.openingBalance)),
          createCell(formatINR(yr.principalPaid)),
          createCell(formatINR(yr.interestPaid)),
          createCell(formatINR(yr.closingBalance))
        );
        fragment.appendChild(yearRow);

        for (const m of yr.months) {
          const monthRow = document.createElement("tr");
          monthRow.className = "month-row";
          monthRow.dataset.yearGroup = String(yr.year);
          monthRow.hidden = true;

          const monthHeader = document.createElement("th");
          monthHeader.scope = "row";
          monthHeader.textContent = `Month ${m.monthIndex} (Y${m.year}·M${m.monthInYear})`;

          monthRow.append(
            monthHeader,
            createCell(formatINR(m.openingBalance)),
            createCell(formatINR(m.principalPaid)),
            createCell(formatINR(m.interestPaid)),
            createCell(formatINR(m.closingBalance))
          );
          fragment.appendChild(monthRow);
        }
      }

      scheduleBody.replaceChildren(fragment);
    }

    function renderResults(result) {
      lastValidResult = result;

      emiValueEl.textContent = formatINR(result.emi);
      if (emiSubtextEl) {
        emiSubtextEl.textContent =
          result.prepayment > 0
            ? `Base EMI for ${result.scheduledMonths} mos (+ ${formatINR(result.prepayment)}/mo extra)`
            : `Payable for ${result.scheduledMonths} months`;
      }

      principalResultEl.textContent = formatINR(result.principal);
      principalPctEl.textContent = `${result.principalPct.toFixed(1)}% of total`;

      interestResultEl.textContent = formatINR(result.totalInterest);
      interestPctEl.textContent = `${result.interestPct.toFixed(1)}% of total`;

      totalResultEl.textContent = formatINR(result.totalPayment);

      if (prepayBannerEl) {
        if (result.prepayment > 0 && (result.monthsSaved > 0 || result.interestSaved > 0)) {
          prepayBannerEl.hidden = false;
          prepayMonthsSavedEl.textContent = `${result.monthsSaved} ${
            result.monthsSaved === 1 ? "month" : "months"
          }`;
          prepayInterestSavedEl.textContent = formatINR(result.interestSaved);
        } else {
          prepayBannerEl.hidden = true;
        }
      }

      renderDonut(result.principalPct, result.interestPct, result.totalPayment);
      renderSchedule(result);
    }

    function syncAllSlidersFromInputs() {
      const amount = Number(amountInput.value);
      const rate = Number(rateInput.value);
      const tenure = Number(tenureInput.value);
      const prepay = Number(prepayInput.value) || 0;

      syncSliderFill(amountSlider, amount, formatINR(amount || 0));
      syncSliderFill(rateSlider, rate, `${rate || 0}%`);
      syncSliderFill(
        tenureSlider,
        tenure,
        `${tenure || 0} ${currentUnit}`
      );
      syncSliderFill(prepaySlider, prepay, formatINR(prepay));
    }

    function updateCalculation(announce = false) {
      syncAllSlidersFromInputs();
      const validated = validateAll();
      if (!validated) return false;

      const result = buildAmortizationSchedule(
        validated.amount,
        validated.rate,
        validated.months,
        validated.prepayment
      );
      renderResults(result);

      if (announce && liveStatus) {
        liveStatus.textContent = `Calculated monthly EMI is ${formatINR(
          result.emi
        )}. Total interest payable is ${formatINR(
          result.totalInterest
        )} and total payment is ${formatINR(result.totalPayment)}.`;
      }
      return true;
    }

    // Bind Input <-> Slider syncing
    function bindPair(numberEl, sliderEl) {
      numberEl.addEventListener("input", () => {
        updateCalculation(false);
      });

      sliderEl.addEventListener("input", () => {
        numberEl.value = sliderEl.value;
        updateCalculation(false);
      });
    }

    bindPair(amountInput, amountSlider);
    bindPair(rateInput, rateSlider);
    bindPair(tenureInput, tenureSlider);
    bindPair(prepayInput, prepaySlider);

    // Tenure Unit Toggle (Years <-> Months)
    for (const btn of unitButtons) {
      btn.addEventListener("click", () => {
        const nextUnit = btn.dataset.tenureUnit;
        if (nextUnit === currentUnit) return;

        const currentVal = Number(tenureInput.value);
        let converted = currentVal;
        if (Number.isFinite(currentVal) && currentVal > 0) {
          if (nextUnit === "months") {
            converted = Math.max(1, Math.round(currentVal * 12));
          } else {
            converted = Math.max(0.1, Number((currentVal / 12).toFixed(2)));
          }
        } else {
          converted = nextUnit === "years" ? 1 : 12;
        }

        currentUnit = nextUnit;
        updateTenureBounds();
        tenureInput.value = String(converted);
        updateCalculation(true);
      });
    }

    // Explicit Calculate button (Submit)
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const ok = updateCalculation(true);
      if (!ok) {
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        firstInvalid?.focus();
      }
    });

    // Reset to page defaults
    resetBtn?.addEventListener("click", () => {
      currentUnit = defaults.unit;
      updateTenureBounds();
      amountInput.value = String(defaults.amount);
      rateInput.value = String(defaults.rate);
      tenureInput.value = String(defaults.tenure);
      prepayInput.value = String(defaults.prepayment);
      updateCalculation(true);
    });

    // Expand / Collapse individual Year rows via delegation
    scheduleBody?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-year-group-toggle]");
      if (!btn) return;
      const year = btn.dataset.yearGroupToggle;
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const nextState = !expanded;
      btn.setAttribute("aria-expanded", String(nextState));

      const rows = scheduleBody.querySelectorAll(`tr[data-year-group="${year}"]`);
      for (const row of rows) {
        row.hidden = !nextState;
      }
    });

    // Expand / Collapse All Years
    expandAllBtn?.addEventListener("click", () => {
      if (!scheduleBody) return;
      allExpanded = !allExpanded;
      expandAllBtn.setAttribute("aria-expanded", String(allExpanded));
      expandAllBtn.textContent = allExpanded ? "Collapse all years" : "Expand all years";

      const toggles = scheduleBody.querySelectorAll("[data-year-group-toggle]");
      for (const btn of toggles) {
        btn.setAttribute("aria-expanded", String(allExpanded));
      }
      const monthRows = scheduleBody.querySelectorAll("tr.month-row");
      for (const row of monthRows) {
        row.hidden = !allExpanded;
      }
    });

    // Print Schedule
    printBtn?.addEventListener("click", () => {
      window.print();
    });

    // Download CSV
    csvBtn?.addEventListener("click", () => {
      if (!lastValidResult) return;
      const csvContent = scheduleToCSV(lastValidResult);
      const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `emi-schedule-${formatNumberIN(lastValidResult.principal).replace(/,/g, "")}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    });

    // Initial render
    updateTenureBounds();
    updateCalculation(false);
  }

  /* ========================================================================
     4. Contact Form Handler (Web3Forms + Accessible Validation)
     ======================================================================== */
  function initContactForm() {
    const contactForm = document.getElementById("contactForm");
    const statusBox = document.getElementById("formStatus");
    if (!contactForm || !statusBox) return;

    const nameInput = document.getElementById("contactName");
    const emailInput = document.getElementById("contactEmail");
    const topicSelect = document.getElementById("contactTopic");
    const messageInput = document.getElementById("contactMessage");
    const submitBtn = document.getElementById("contactSubmitBtn");

    const nameError = document.getElementById("nameError");
    const emailError = document.getElementById("emailError");
    const topicError = document.getElementById("topicError");
    const messageError = document.getElementById("messageError");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function setContactError(control, errorEl, message) {
      if (!control || !errorEl) return;
      if (message) {
        control.setAttribute("aria-invalid", "true");
        control.classList.add("is-invalid");
        errorEl.textContent = message;
        errorEl.hidden = false;
      } else {
        control.removeAttribute("aria-invalid");
        control.classList.remove("is-invalid");
        errorEl.textContent = "";
        errorEl.hidden = true;
      }
    }

    function validateName() {
      const val = (nameInput?.value || "").trim();
      if (val.length < 2) {
        setContactError(nameInput, nameError, "Please enter your full name (at least 2 characters).");
        return false;
      }
      setContactError(nameInput, nameError, "");
      return true;
    }

    function validateEmail() {
      const val = (emailInput?.value || "").trim();
      if (!emailRegex.test(val)) {
        setContactError(emailInput, emailError, "Please enter a valid email address (e.g., name@example.com).");
        return false;
      }
      setContactError(emailInput, emailError, "");
      return true;
    }

    function validateTopic() {
      const val = (topicSelect?.value || "").trim();
      if (!val) {
        setContactError(topicSelect, topicError, "Please choose a topic for your message.");
        return false;
      }
      setContactError(topicSelect, topicError, "");
      return true;
    }

    function validateMessage() {
      const val = (messageInput?.value || "").trim();
      if (val.length < 10) {
        setContactError(
          messageInput,
          messageError,
          "Please write a message of at least 10 characters."
        );
        return false;
      }
      setContactError(messageInput, messageError, "");
      return true;
    }

    function setStatus(type, text) {
      statusBox.className = `status-banner ${
        type === "success" ? "status-banner--success" : "status-banner--error"
      }`;
      statusBox.textContent = text;
    }

    // Validate on blur (if edited) and clear errors as soon as valid
    nameInput?.addEventListener("blur", validateName);
    nameInput?.addEventListener("input", () => {
      if (nameInput.hasAttribute("aria-invalid")) validateName();
    });

    emailInput?.addEventListener("blur", validateEmail);
    emailInput?.addEventListener("input", () => {
      if (emailInput.hasAttribute("aria-invalid")) validateEmail();
    });

    topicSelect?.addEventListener("change", validateTopic);

    messageInput?.addEventListener("blur", validateMessage);
    messageInput?.addEventListener("input", () => {
      if (messageInput.hasAttribute("aria-invalid")) validateMessage();
    });

    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const okName = validateName();
      const okEmail = validateEmail();
      const okTopic = validateTopic();
      const okMessage = validateMessage();

      if (!okName || !okEmail || !okTopic || !okMessage) {
        setStatus("error", "Please fix the highlighted fields above before sending.");
        const firstInvalid = contactForm.querySelector('[aria-invalid="true"]');
        firstInvalid?.focus();
        return;
      }

      const originalLabel = submitBtn ? submitBtn.textContent : "Send Message";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending message...";
      }
      statusBox.className = "status-banner";
      statusBox.textContent = "";

      try {
        const formData = new FormData(contactForm);
        const accessKey = String(formData.get("access_key") || "").trim();
        if (!accessKey || accessKey === "YOUR_WEB3FORMS_ACCESS_KEY") {
          throw new Error(
            "Contact form is not activated yet (Web3Forms access key placeholder is still set). Please email dk2851065@gmail.com directly."
          );
        }

        const response = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { Accept: "application/json" },
          body: formData,
        });

        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to send message right now. Please try again or email us directly."
          );
        }

        setStatus(
          "success",
          "Thank you! Your message has been sent successfully. We usually reply within 1–2 business days."
        );
        contactForm.reset();
        setContactError(nameInput, nameError, "");
        setContactError(emailInput, emailError, "");
        setContactError(topicSelect, topicError, "");
        setContactError(messageInput, messageError, "");
      } catch (err) {
        setStatus(
          "error",
          err instanceof Error && err.message
            ? err.message
            : "Network error while sending your message. Please email dk2851065@gmail.com."
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
        }
      }
    });
  }

  /* ========================================================================
     Initialize
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initNavigation();
    initCalculator();
    initContactForm();
  });
})();
