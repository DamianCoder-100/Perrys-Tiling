// MAIN JS FOR PERRY'S WEBSITE

// ===== ELEMENTS =====
// ===== LIGHTBOX =====
function openLightbox(img) {
  document.getElementById("lightboxImage").src = img.src;
  const title = img.getAttribute("data-title");
  document.getElementById("lightboxTitle").textContent = title;
}

// ===== VALIDATE FUNCTIONS =====
function validate(input) {
  if (!input.checkValidity()) {
    input.classList.add('is-invalid');
    input.classList.remove('is-valid');
    return false;
  } else {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
    return true;
  }
}

function validatePhone(input) {
  const phonePattern = /^[0-9+\s()-]{7,15}$/;
  if (!phonePattern.test(input.value.trim())) {
    input.classList.add('is-invalid');
    input.classList.remove('is-valid');
    return false;
  } else {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
    return true;
  }
}

function validateSelect(select) {
  if (!select.value) {
    select.classList.add('is-invalid');
    select.classList.remove('is-valid');
    return false;
  } else {
    select.classList.remove('is-invalid');
    select.classList.add('is-valid');
    return true;
  }
}

const form = document.getElementById('contactForm');
const popup = document.getElementById('successPopup');
const closeBtn = document.getElementById('closePopup');
const statusMessage = document.getElementById('contactStatus');

function showContactStatus(text, type) {
  if (!statusMessage) return;
  statusMessage.textContent = text;
  statusMessage.className = `alert alert-${type}`;
}

if (form) {
  const nameInput = document.getElementById('name');
  const email = document.getElementById('email');
  const phone = document.getElementById('phone');
  const service = document.getElementById('service');
  const message = document.getElementById('message');

  [nameInput, email, message].forEach(input => {
    input.addEventListener('input', () => validate(input));
  });

  phone.addEventListener('input', () => validatePhone(phone));
  service.addEventListener('change', () => validateSelect(service));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearValidation();
    if (statusMessage) {
      statusMessage.textContent = '';
      statusMessage.className = 'alert d-none';
    }

    const isNameValid = validate(nameInput);
    const isEmailValid = validate(email);
    const isPhoneValid = validatePhone(phone);
    const isServiceValid = validateSelect(service);
    const isMessageValid = validate(message);

    if (!isNameValid || !isEmailValid || !isPhoneValid || !isServiceValid || !isMessageValid) {
      form.classList.add('was-validated');
      return;
    }

    const formData = Object.fromEntries(new FormData(form));
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';

    try {
      const apiBaseUrl = document.querySelector('meta[name="api-base-url"]')?.content.trim().replace(/\/+$/, '');
      const response = await fetch(`${apiBaseUrl || window.location.origin}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error('The server returned an invalid response. Please try again later.');
      }

      if (!response.ok || !data.success) {
        const validationMessage = data.errors?.map(error => error.msg).join(' ');
        throw new Error(validationMessage || data.message || 'Unable to send your message. Please try again.');
      }

      showContactStatus(data.message || 'Your message has been sent successfully.', 'success');
      showPopup();
      form.reset();
      clearValidation();
    } catch (error) {
      const errorMessage = error instanceof TypeError
        ? 'Unable to reach the server. Please try again later.'
        : error.message;
      showContactStatus(errorMessage, 'danger');
      console.error('Contact form submission failed:', error);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Message';
    }
  });
}

// ===== CLEANUP =====
function clearValidation() {
  document.querySelectorAll('.is-invalid, .is-valid').forEach(el => {
    el.classList.remove('is-invalid', 'is-valid');
  });
  form?.classList.remove('was-validated');
}

// ===== POPUP CONTROLS =====
function showPopup() {
  popup?.classList.remove('hidden');
  closeBtn?.focus();
}

closeBtn?.addEventListener('click', () => popup?.classList.add('hidden'));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && popup && !popup.classList.contains('hidden')) {
    popup.classList.add('hidden');
  }
});