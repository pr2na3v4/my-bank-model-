/**
 * My Bank Model — script.js
 * Handles: prediction form validation, FastAPI fetch call (loading/success/
 * error/timeout), result rendering, mobile nav, scroll reveal, button ripple.
 */

(() => {
  "use strict";

  /* ============================================================
     CONFIG
  ============================================================= */
  const API_URL = "https://ml-model-api-creation.onrender.com/predict";
  const REQUEST_TIMEOUT_MS = 15000;

  /**
   * The live Pydantic schema types `country` and `gender` as `int`, so the
   * model was trained on label-encoded values, not raw strings. These maps
   * assume the standard alphabetical LabelEncoder ordering for this dataset
   * (France=0, Germany=1, Spain=2 / Female=0, Male=1).
   *
   * ⚠️ Verify this against the actual encoder used at training time — if
   * predictions look inverted or off, this mapping is the first thing to check.
   */
  const COUNTRY_CODE = { France: 0, Germany: 1, Spain: 2 };
  const GENDER_CODE = { Female: 0, Male: 1 };

  /* ============================================================
     FOOTER YEAR
  ============================================================= */
  const yearEl = document.getElementById("footerYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ============================================================
     MOBILE NAV TOGGLE
  ============================================================= */
  const navToggle = document.getElementById("navToggle");
  const mobileNav = document.getElementById("mobileNav");

  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = mobileNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.classList.toggle("is-active", isOpen);
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ============================================================
     SCROLL REVEAL
  ============================================================= */
  const revealTargets = document.querySelectorAll(
    ".about-card, .feature-card, .timeline-step, .faq-item, .section-head"
  );

  revealTargets.forEach((el) => el.classList.add("reveal"));

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  /* ============================================================
     BUTTON RIPPLE EFFECT
  ============================================================= */
  document.querySelectorAll(".btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.classList.remove("is-rippling");
      // restart animation
      requestAnimationFrame(() => btn.classList.add("is-rippling"));
      setTimeout(() => btn.classList.remove("is-rippling"), 650);
    });
  });

  /* ============================================================
     PREDICTION FORM
  ============================================================= */
  const form = document.getElementById("predictForm");
  const submitBtn = document.getElementById("submitBtn");
  const errorSummary = document.getElementById("form-error-summary");

  const resultEmpty = document.getElementById("resultEmpty");
  const resultContent = document.getElementById("resultContent");
  const resultErrorBox = document.getElementById("resultError");
  const resultErrorText = document.getElementById("resultErrorText");
  const retryBtn = document.getElementById("retryBtn");

  const resultLabel = document.getElementById("resultLabel");
  const resultIllustration = document.getElementById("resultIllustration");
  const ringProgress = document.getElementById("ringProgress");
  const probabilityValue = document.getElementById("probabilityValue");
  const confidenceBarFill = document.getElementById("confidenceBarFill");
  const confidenceValue = document.getElementById("confidenceValue");
  const resultNote = document.getElementById("resultNote");

  const RING_CIRCUMFERENCE = 2 * Math.PI * 60; // r=60, matches SVG

  // Field-level validation rules
  const validators = {
    creditScore: (v) => v >= 300 && v <= 900,
    geography: (v) => Object.prototype.hasOwnProperty.call(COUNTRY_CODE, v),
    gender: (v) => Object.prototype.hasOwnProperty.call(GENDER_CODE, v),
    age: (v) => v >= 18 && v <= 100,
    tenure: (v) => v >= 0 && v <= 20,
    balance: (v) => v >= 0,
    numOfProducts: (v) => v >= 1 && v <= 4,
    estimatedSalary: (v) => v >= 0,
    hasCrCard: (v) => v === "0" || v === "1",
    isActiveMember: (v) => v === "0" || v === "1",
  };

  const errorMessages = {
    creditScore: "Enter a credit score between 300 and 900.",
    geography: "Select a country.",
    gender: "Select a gender.",
    age: "Enter an age between 18 and 100.",
    tenure: "Enter a tenure between 0 and 20 years.",
    balance: "Enter a balance of 0 or more.",
    numOfProducts: "Enter a value between 1 and 4.",
    estimatedSalary: "Enter a salary of 0 or more.",
    hasCrCard: "Select whether the customer has a credit card.",
    isActiveMember: "Select whether the customer is an active member.",
  };

  function setFieldError(name, message) {
    const input = form.elements[name];
    const fieldWrap = input.closest(".field");
    const errorEl = document.getElementById(`${name}-error`);
    fieldWrap.classList.add("has-error");
    if (errorEl) errorEl.textContent = message;
  }

  function clearFieldError(name) {
    const input = form.elements[name];
    const fieldWrap = input.closest(".field");
    const errorEl = document.getElementById(`${name}-error`);
    fieldWrap.classList.remove("has-error");
    if (errorEl) errorEl.textContent = "";
  }

  function validateForm(formData) {
    let isValid = true;
    let firstInvalidField = null;

    for (const [name, validate] of Object.entries(validators)) {
      const raw = formData.get(name);
      const value =
        name === "geography" || name === "gender" || name === "hasCrCard" || name === "isActiveMember"
          ? raw
          : raw === "" || raw === null
          ? NaN
          : Number(raw);

      const valid = raw !== null && raw !== "" && validate(value);

      if (!valid) {
        isValid = false;
        setFieldError(name, errorMessages[name]);
        if (!firstInvalidField) firstInvalidField = name;
      } else {
        clearFieldError(name);
      }
    }

    return { isValid, firstInvalidField };
  }

  function showErrorSummary(message) {
    errorSummary.textContent = message;
    errorSummary.hidden = false;
  }

  function hideErrorSummary() {
    errorSummary.hidden = true;
    errorSummary.textContent = "";
  }

  function setLoading(isLoading) {
    submitBtn.classList.toggle("is-loading", isLoading);
    submitBtn.disabled = isLoading;
    submitBtn.setAttribute("aria-busy", String(isLoading));
  }

  function showResultState(state) {
    resultEmpty.hidden = state !== "empty";
    resultContent.hidden = state !== "success";
    resultErrorBox.hidden = state !== "error";
  }

  /**
   * Maps form field names to the live FastAPI Pydantic schema:
   * { credit_score: int, country: int, gender: int, age: int, tenure: int,
   *   balance: float, products_number: int, credit_card: int,
   *   active_member: int, estimated_salary: float }
   *
   * `country` and `gender` must be sent as label-encoded integers, not
   * strings — Pydantic's `int` type will reject "France" / "Male" with a
   * 422, since it won't silently coerce a non-numeric string.
   */
  function buildPayload(formData) {
    return {
      credit_score: Number(formData.get("creditScore")),
      country: COUNTRY_CODE[formData.get("geography")],
      gender: GENDER_CODE[formData.get("gender")],
      age: Number(formData.get("age")),
      tenure: Number(formData.get("tenure")),
      balance: Number(formData.get("balance")),
      products_number: Number(formData.get("numOfProducts")),
      credit_card: Number(formData.get("hasCrCard")),
      active_member: Number(formData.get("isActiveMember")),
      estimated_salary: Number(formData.get("estimatedSalary")),
    };
  }

  /**
   * Normalizes the live API's response shape into:
   * { willChurn: boolean, churnProbability: 0..1, confidence: 0..1 }
   *
   * Real response shape (from the FastAPI /predict route):
   * {
   *   "prediction": 0 | 1,
   *   "prediction_label": "Churn" | "Not Churn",
   *   "probability": { "not_churn": 0..1, "churn": 0..1 }
   * }
   *
   * `prediction` (not a 0.5 cutoff on the probability) is the source of
   * truth for the churn/stay label, since it comes straight from
   * `model.predict()` and reflects whatever decision threshold the model
   * actually uses. The probability of the predicted class is shown as the
   * headline number and reused as the confidence score.
   */
  function normalizePredictionResponse(data) {
    if (
      typeof data.prediction !== "number" ||
      !data.probability ||
      typeof data.probability.churn !== "number" ||
      typeof data.probability.not_churn !== "number"
    ) {
      throw new Error("Unexpected response shape from prediction API.");
    }

    const willChurn = data.prediction === 1;
    const churnProbability = data.probability.churn;
    const confidence = willChurn ? data.probability.churn : data.probability.not_churn;

    return {
      willChurn,
      churnProbability: Number(churnProbability),
      confidence: Number(confidence),
    };
  }

  function renderResult({ willChurn, churnProbability, confidence }) {
    const churnPct = Math.round(churnProbability * 100);
    const confidencePct = Math.round(confidence * 100);

    resultLabel.textContent = willChurn ? "Likely to Churn" : "Likely to Stay";
    resultLabel.classList.toggle("is-churn", willChurn);
    resultLabel.classList.toggle("is-stay", !willChurn);

    resultIllustration.innerHTML = willChurn
      ? `<svg width="48" height="48" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="21" stroke="#DC2626" stroke-width="2"/><path d="M17 17l14 14M31 17L17 31" stroke="#DC2626" stroke-width="2.4" stroke-linecap="round"/></svg>`
      : `<svg width="48" height="48" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="21" stroke="#16A34A" stroke-width="2"/><path d="M15 24l6 6 12-13" stroke="#16A34A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    probabilityValue.textContent = `${churnPct}%`;
    const offset = RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * churnPct) / 100;
    ringProgress.style.stroke = willChurn ? "var(--color-danger)" : "var(--color-success)";
    // Force reflow so the transition reliably animates from the reset state
    ringProgress.style.strokeDashoffset = RING_CIRCUMFERENCE;
    requestAnimationFrame(() => {
      ringProgress.style.strokeDashoffset = String(offset);
    });

    confidenceValue.textContent = `${confidencePct}%`;
    confidenceBarFill.style.width = "0%";
    requestAnimationFrame(() => {
      confidenceBarFill.style.width = `${confidencePct}%`;
    });

    resultNote.textContent = willChurn
      ? "This customer shows a strong churn signal. Consider proactive outreach."
      : "This customer shows a low churn signal based on current attributes.";

    showResultState("success");
  }

  async function submitPrediction(payload) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // FastAPI/Pydantic validation errors land here as 422, with a body
        // shaped like { "detail": [...] } — surface that detail when present.
        let detailMessage = "";
        try {
          const errorBody = await response.json();
          if (Array.isArray(errorBody.detail)) {
            detailMessage = errorBody.detail.map((d) => d.msg).join(" ");
          } else if (typeof errorBody.detail === "string") {
            detailMessage = errorBody.detail;
          }
        } catch {
          /* response body wasn't JSON — ignore and fall back below */
        }
        throw new Error(
          detailMessage
            ? `Prediction API rejected the request: ${detailMessage}`
            : `Prediction API returned status ${response.status}.`
        );
      }

      const data = await response.json();
      return normalizePredictionResponse(data);
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        throw new Error("The request took too long to respond. Please try again.");
      }
      if (err instanceof TypeError) {
        throw new Error("Couldn't reach the prediction service. Check your connection and try again.");
      }
      throw err;
    }
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      hideErrorSummary();

      const formData = new FormData(form);
      const { isValid, firstInvalidField } = validateForm(formData);

      if (!isValid) {
        showErrorSummary("Please fix the highlighted fields before submitting.");
        const el = form.elements[firstInvalidField];
        if (el) el.focus();
        return;
      }

      setLoading(true);

      try {
        const payload = buildPayload(formData);
        const result = await submitPrediction(payload);
        renderResult(result);
      } catch (err) {
        resultErrorText.textContent = err.message || "Something went wrong. Please try again.";
        showResultState("error");
      } finally {
        setLoading(false);
      }
    });

    // Clear an individual field's error as soon as the user fixes it
    Object.keys(validators).forEach((name) => {
      const el = form.elements[name];
      if (!el) return;
      el.addEventListener("input", () => clearFieldError(name));
      el.addEventListener("change", () => clearFieldError(name));
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      showResultState("empty");
      form.requestSubmit();
    });
  }
})();
