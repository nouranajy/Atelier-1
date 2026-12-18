/**
 * ==============================================================================
 * TP 1 : Inscription Universitaire - Wizard Form Multi-Étapes
 * Version COMPLÈTE
 * ==============================================================================
 */

// ------------------------------------------------------------------------------
// 1. ÉTAT APPLICATIF (STATE MANAGEMENT)
// ------------------------------------------------------------------------------
let currentStep = 1;
const totalSteps = 4;

const formData = {
  fullname: "",
  email: "",
  phone: "",
  track: "",
  level: "Débutant",
  skills: [],
  password: ""
};

// Clé de persistance (Étape 7 optionnelle)
const STORAGE_KEY = "uit_wizard_state";

// ------------------------------------------------------------------------------
// 2. SÉLECTION DES ÉLÉMENTS DU DOM
// ------------------------------------------------------------------------------
const form = document.querySelector("#wizard-form");
const stepContents = document.querySelectorAll(".step-content");
const stepIndicators = document.querySelectorAll(".step-indicator");
const progressBar = document.querySelector("#progress-bar");

const btnPrev = document.querySelector("#btn-prev");
const btnNext = document.querySelector("#btn-next");
const btnSubmit = document.querySelector("#btn-submit");
const wizardFooter = document.querySelector("#wizard-footer");
const successScreen = document.querySelector("#success-screen");
const btnRestart = document.querySelector("#btn-restart");

// Champs de formulaire
const fullnameInput = document.querySelector("#fullname");
const emailInput = document.querySelector("#email");
const phoneInput = document.querySelector("#phone");
const trackSelect = document.querySelector("#track");
const pwdInput = document.querySelector("#password");
const confirmPwdInput = document.querySelector("#confirm-password");
const pwdStrengthBar = document.querySelector("#pwd-strength-bar");
const pwdFeedback = document.querySelector("#pwd-feedback");

// Éléments du récapitulatif
const sumFullname = document.querySelector("#sum-fullname");
const sumEmail = document.querySelector("#sum-email");
const sumPhone = document.querySelector("#sum-phone");
const sumTrack = document.querySelector("#sum-track");
const sumLevel = document.querySelector("#sum-level");
const sumSkills = document.querySelector("#sum-skills");

// ------------------------------------------------------------------------------
// 3. FONCTIONS D'AFFICHAGE ET D'ERREURS
// ------------------------------------------------------------------------------

/**
 * Affiche un message d'erreur sous un champ invalide
 */
const showError = (inputEl, errorId, message) => {
  if (inputEl) inputEl.classList.add("is-invalid");
  const errorEl = document.getElementById(errorId);
  if (errorEl) errorEl.textContent = message;
};

/**
 * Efface le message d'erreur et retire la classe d'invalidation
 */
const clearError = (inputEl, errorId) => {
  if (inputEl) inputEl.classList.remove("is-invalid");
  const errorEl = document.getElementById(errorId);
  if (errorEl) errorEl.textContent = "";
};

// ------------------------------------------------------------------------------
// 4. VALIDATION DES ÉTAPES
// ------------------------------------------------------------------------------

/**
 * Validation de l'Étape 1 : Nom, Email et Téléphone
 */
const validateStep1 = () => {
  let isValid = true;

  // Nom complet : au moins 3 caractères
  const fullname = fullnameInput.value.trim();
  if (fullname.length < 3) {
    showError(fullnameInput, "err-fullname", "Le nom complet doit contenir au moins 3 caractères.");
    isValid = false;
  } else {
    clearError(fullnameInput, "err-fullname");
  }

  // Email : format valide
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const email = emailInput.value.trim();
  if (!emailRegex.test(email)) {
    showError(emailInput, "err-email", "Veuillez saisir une adresse email valide.");
    isValid = false;
  } else {
    clearError(emailInput, "err-email");
  }

  // Téléphone : 10 chiffres commençant par 05/06/07
  const phoneRegex = /^0[5-7][0-9]{8}$/;
  const phone = phoneInput.value.trim();
  if (!phoneRegex.test(phone)) {
    showError(phoneInput, "err-phone", "Le numéro doit comporter 10 chiffres (ex: 0612345678).");
    isValid = false;
  } else {
    clearError(phoneInput, "err-phone");
  }

  // Enregistrement dans formData si valide
  if (isValid) {
    formData.fullname = fullname;
    formData.email = email;
    formData.phone = phone;
    saveStateToStorage();
  }

  return isValid;
};

/**
 * Validation de l'Étape 2 : Filière, Niveau et Compétences
 */
const validateStep2 = () => {
  let isValid = true;

  // Filière sélectionnée
  if (trackSelect.value === "") {
    showError(trackSelect, "err-track", "Veuillez sélectionner une filière.");
    isValid = false;
  } else {
    clearError(trackSelect, "err-track");
  }

  // Niveau (radio coché)
  const levelRadio = document.querySelector('input[name="level"]:checked');
  formData.level = levelRadio ? levelRadio.value : "Débutant";

  // Compétences : au moins une case cochée
  const checkedBoxes = document.querySelectorAll('input[name="skills"]:checked');
  const skills = Array.from(checkedBoxes).map((cb) => cb.value);

  if (skills.length < 1) {
    const skillsError = document.getElementById("err-skills");
    if (skillsError) skillsError.textContent = "Veuillez cocher au moins une technologie.";
    isValid = false;
  } else {
    const skillsError = document.getElementById("err-skills");
    if (skillsError) skillsError.textContent = "";
  }

  if (isValid) {
    formData.track = trackSelect.value;
    formData.skills = skills;
    saveStateToStorage();
  }

  return isValid;
};

/**
 * Validation de l'Étape 3 : Mot de passe et Confirmation
 */
const validateStep3 = () => {
  let isValid = true;

  const pwd = pwdInput.value;
  const confirmPwd = confirmPwdInput.value;

  // Mot de passe : au moins 8 caractères + score minimal 3/4
  if (pwd.length < 8) {
    showError(pwdInput, "err-password", "Le mot de passe doit contenir au moins 8 caractères.");
    isValid = false;
  } else if (calculatePasswordScore(pwd) < 3) {
    showError(pwdInput, "err-password", "Mot de passe trop faible (ajoutez majuscule, chiffre et caractère spécial).");
    isValid = false;
  } else {
    clearError(pwdInput, "err-password");
  }

  // Confirmation strictement égale
  if (confirmPwd !== pwd || confirmPwd === "") {
    showError(confirmPwdInput, "err-confirm-password", "Les mots de passe ne correspondent pas.");
    isValid = false;
  } else {
    clearError(confirmPwdInput, "err-confirm-password");
  }

  if (isValid) {
    formData.password = pwd;
    saveStateToStorage();
  }

  return isValid;
};

/**
 * Calcule le score de force du mot de passe (0 à 4)
 */
const calculatePasswordScore = (pwd) => {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  return score;
};

/**
 * Évalue la force du mot de passe en direct (Événement 'input')
 */
const evaluatePasswordStrength = (pwd) => {
  const score = calculatePasswordScore(pwd);

  const configs = [
    { width: "0%",   color: "#E2E8F0", label: "Entrez un mot de passe" },
    { width: "25%",  color: "#E63946", label: "Très faible" },
    { width: "50%",  color: "#F4A261", label: "Faible" },
    { width: "75%",  color: "#3B82F6", label: "Moyen" },
    { width: "100%", color: "#2A9D8F", label: "Robuste" }
  ];

  const cfg = configs[score];
  pwdStrengthBar.style.width = cfg.width;
  pwdStrengthBar.style.backgroundColor = cfg.color;
  pwdFeedback.textContent = cfg.label;
  pwdFeedback.style.color = cfg.color;
};

// ------------------------------------------------------------------------------
// 5. NAVIGATION DU WIZARD
// ------------------------------------------------------------------------------

/**
 * Met à jour l'affichage de l'étape active, des boutons et de la barre de progression
 */
const updateUI = () => {
  // 1. Activer le bloc d'étape correspondant
  stepContents.forEach((step) => {
    const stepNum = Number(step.dataset.step);
    step.classList.toggle("active", stepNum === currentStep);
  });

  // 2. Mettre à jour les indicateurs numérotés en haut
  stepIndicators.forEach((indicator) => {
    const stepNum = Number(indicator.dataset.step);
    indicator.classList.toggle("active", stepNum === currentStep);
    indicator.classList.toggle("completed", stepNum < currentStep);
  });

  // 3. Mettre à jour la jauge de progression
  const progressPercent = (currentStep / totalSteps) * 100;
  progressBar.style.width = `${progressPercent}%`;

  // 4. Mettre à jour les boutons Précédent / Suivant / Confirmer
  btnPrev.disabled = currentStep === 1;

  if (currentStep === totalSteps) {
    btnNext.style.display = "none";
    btnSubmit.style.display = "inline-flex";
    populateSummary();
  } else {
    btnNext.style.display = "inline-flex";
    btnSubmit.style.display = "none";
  }
};

/**
 * Remplir l'Étape 4 de récapitulatif (textContent uniquement → anti-XSS)
 */
const populateSummary = () => {
  sumFullname.textContent = formData.fullname || "-";
  sumEmail.textContent = formData.email || "-";
  sumPhone.textContent = formData.phone || "-";

  // Libellé lisible de la filière
  const trackLabels = {
    GL: "Génie Logiciel & Systèmes d'Information",
    WM: "Développement Web & Applications Mobiles",
    IA: "Intelligence Artificielle & Data Science",
    RSI: "Réseaux & Sécurité Informatique"
  };
  sumTrack.textContent = trackLabels[formData.track] || formData.track || "-";

  sumLevel.textContent = formData.level || "-";
  sumSkills.textContent = formData.skills.length > 0 ? formData.skills.join(", ") : "-";
};

// ------------------------------------------------------------------------------
// 6. GESTION DES ÉVÉNEMENTS (EVENT LISTENERS)
// ------------------------------------------------------------------------------

btnNext.addEventListener("click", () => {
  let isCurrentStepValid = false;

  if (currentStep === 1) isCurrentStepValid = validateStep1();
  else if (currentStep === 2) isCurrentStepValid = validateStep2();
  else if (currentStep === 3) isCurrentStepValid = validateStep3();

  if (isCurrentStepValid) {
    currentStep++;
    updateUI();
    saveStateToStorage();
  }
});

btnPrev.addEventListener("click", () => {
  if (currentStep > 1) {
    currentStep--;
    updateUI();
    saveStateToStorage();
  }
});

// Jauge de mot de passe en direct
pwdInput.addEventListener("input", (e) => {
  evaluatePasswordStrength(e.target.value);
  // Effacer l'erreur dès que la saisie redevient valide
  if (e.target.value.length >= 8) {
    clearError(pwdInput, "err-password");
  }
});

// Effacement réactif des erreurs à la saisie
fullnameInput.addEventListener("input", () => {
  if (fullnameInput.value.trim().length >= 3) clearError(fullnameInput, "err-fullname");
});

emailInput.addEventListener("input", () => {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) {
    clearError(emailInput, "err-email");
  }
});

phoneInput.addEventListener("input", () => {
  if (/^0[5-7][0-9]{8}$/.test(phoneInput.value.trim())) {
    clearError(phoneInput, "err-phone");
  }
});

trackSelect.addEventListener("change", () => {
  if (trackSelect.value !== "") clearError(trackSelect, "err-track");
});

document.querySelectorAll('input[name="skills"]').forEach((cb) => {
  cb.addEventListener("change", () => {
    const checked = document.querySelectorAll('input[name="skills"]:checked');
    if (checked.length >= 1) {
      const skillsError = document.getElementById("err-skills");
      if (skillsError) skillsError.textContent = "";
    }
  });
});

confirmPwdInput.addEventListener("input", () => {
  if (confirmPwdInput.value === pwdInput.value && confirmPwdInput.value !== "") {
    clearError(confirmPwdInput, "err-confirm-password");
  }
});

// ------------------------------------------------------------------------------
// 7. SOUMISSION ASYNCHRONE FINALE (Promise + setTimeout)
// ------------------------------------------------------------------------------

/**
 * Simule une requête réseau vers le serveur d'inscription
 */
const submitRegistration = (payload) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const ref = `UIT-2025-${Math.floor(1000 + Math.random() * 9000)}`;
      resolve({ status: 201, reference: ref });
    }, 1500);
  });
};

btnSubmit.addEventListener("click", async () => {
  // Désactiver le bouton + afficher un spinner
  btnSubmit.disabled = true;
  const originalHTML = btnSubmit.innerHTML;
  btnSubmit.innerHTML = '<span class="spinner"></span> Envoi en cours...';

  try {
    const result = await submitRegistration(formData);

    // Masquer le wizard et afficher l'écran de succès
    document.querySelector(".steps-nav").style.display = "none";
    document.querySelector(".progress-bar-container").style.display = "none";
    document.querySelectorAll(".step-content").forEach((s) => s.classList.remove("active"));
    wizardFooter.style.display = "none";
    form.style.display = "none";

    successScreen.style.display = "block";
    document.querySelector("#dossier-number").textContent = result.reference;

    // Nettoyer le stockage (inscription terminée)
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error("Erreur lors de la soumission :", err);
    btnSubmit.disabled = false;
    btnSubmit.innerHTML = originalHTML;
  }
});

btnRestart.addEventListener("click", () => {
  // Réinitialiser l'état
  currentStep = 1;
  formData.fullname = "";
  formData.email = "";
  formData.phone = "";
  formData.track = "";
  formData.level = "Débutant";
  formData.skills = [];
  formData.password = "";

  // Réinitialiser le formulaire
  form.reset();
  evaluatePasswordStrength("");
  document.querySelectorAll(".error-msg").forEach((el) => (el.textContent = ""));
  document.querySelectorAll(".form-control").forEach((el) => el.classList.remove("is-invalid"));

  // Réafficher le wizard
  form.style.display = "block";
  document.querySelector(".steps-nav").style.display = "flex";
  document.querySelector(".progress-bar-container").style.display = "block";
  wizardFooter.style.display = "flex";
  successScreen.style.display = "none";
  btnSubmit.disabled = false;
  btnSubmit.innerHTML = "<span>Confirmer l'inscription</span>";

  // Nettoyer le stockage
  sessionStorage.removeItem(STORAGE_KEY);

  updateUI();
});

// ------------------------------------------------------------------------------
// 8. PERSISTANCE LOCALE (sessionStorage) — Étape 7 optionnelle
// ------------------------------------------------------------------------------

/**
 * Sauvegarde l'état courant dans sessionStorage
 */
const saveStateToStorage = () => {
  try {
    const state = { currentStep, formData };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn("Impossible de sauvegarder l'état :", e);
  }
};

/**
 * Restaure l'état depuis sessionStorage au chargement de la page
 */
const restoreStateFromStorage = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const state = JSON.parse(raw);

    // Restaurer formData
    if (state.formData) {
      Object.assign(formData, state.formData);
    }

    // Restaurer les champs du DOM
    fullnameInput.value = formData.fullname || "";
    emailInput.value = formData.email || "";
    phoneInput.value = formData.phone || "";
    trackSelect.value = formData.track || "";

    const levelRadio = document.querySelector(`input[name="level"][value="${formData.level}"]`);
    if (levelRadio) levelRadio.checked = true;

    document.querySelectorAll('input[name="skills"]').forEach((cb) => {
      cb.checked = formData.skills.includes(cb.value);
    });

    pwdInput.value = formData.password || "";
    confirmPwdInput.value = formData.password || "";

    if (formData.password) evaluatePasswordStrength(formData.password);

    // Restaurer l'étape courante
    currentStep = state.currentStep || 1;
    updateUI();
  } catch (e) {
    console.warn("Impossible de restaurer l'état :", e);
  }
};

// Restauration au chargement
window.addEventListener("DOMContentLoaded", () => {
  restoreStateFromStorage();
  updateUI();
});