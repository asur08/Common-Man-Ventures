/**
 * Common Man Ventures — Main JavaScript
 * Vanilla JS: accessible mobile drawer, ARIA product tabs, and contact helpers.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Navigation Drawer
  const navToggle = document.querySelector('.nav-toggle');
  const navMenu = document.querySelector('.nav-menu');
  let outsideClickBound = false;

  const setMenuOpen = (open) => {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    navMenu.classList.toggle('is-open', open);

    if (open && !outsideClickBound) {
      document.addEventListener('click', handleOutsideClick);
      document.addEventListener('keydown', handleMenuKeydown);
      outsideClickBound = true;
    } else if (!open && outsideClickBound) {
      document.removeEventListener('click', handleOutsideClick);
      document.removeEventListener('keydown', handleMenuKeydown);
      outsideClickBound = false;
    }
  };

  const handleOutsideClick = (event) => {
    if (!navToggle.contains(event.target) && !navMenu.contains(event.target)) {
      setMenuOpen(false);
    }
  };

  const handleMenuKeydown = (event) => {
    if (event.key === 'Escape') {
      setMenuOpen(false);
      navToggle.focus();
    }
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isExpanded);
    });
  }

  // 2. Accessible Signature Product Switcher (ARIA Tabs + Keyboard Nav)
  const tabList = document.querySelector('[role="tablist"]');
  if (tabList) {
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    const panels = tabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls')))
      .filter(Boolean);

    const activateTab = (nextTab, moveFocus = false) => {
      const targetPanelId = nextTab.getAttribute('aria-controls');
      const productTheme = nextTab.getAttribute('data-theme');
      const stage = tabList.closest('.product-stage');

      tabs.forEach((tab) => {
        const selected = tab === nextTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        tab.classList.toggle('is-active', selected);
      });

      panels.forEach((panel) => {
        const isMatch = panel.id === targetPanelId;
        panel.hidden = !isMatch;
        panel.classList.toggle('is-active', isMatch);
      });

      if (stage && productTheme) {
        stage.setAttribute('data-active-product', productTheme);
      }

      if (moveFocus) nextTab.focus();
    };

    // Event delegation on tablist
    tabList.addEventListener('click', (event) => {
      const clicked = event.target.closest('[role="tab"]');
      if (clicked) activateTab(clicked);
    });

    tabList.addEventListener('keydown', (event) => {
      const currentIndex = tabs.indexOf(document.activeElement);
      if (currentIndex === -1) return;

      let targetIndex = null;
      if (event.key === 'ArrowRight') targetIndex = (currentIndex + 1) % tabs.length;
      if (event.key === 'ArrowLeft') targetIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') targetIndex = 0;
      if (event.key === 'End') targetIndex = tabs.length - 1;

      if (targetIndex !== null) {
        event.preventDefault();
        activateTab(tabs[targetIndex], true);
      }
    });
  }

  // 3. Copy Business Email Helper (Contact Page)
  const copyButtons = document.querySelectorAll('[data-copy-email]');
  copyButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-copy-email');
      const statusEl = document.getElementById('copy-status');
      const originalText = btn.textContent;

      try {
        await navigator.clipboard.writeText(email);
        btn.textContent = 'Copied';
        if (statusEl) statusEl.textContent = `${email} copied to clipboard.`;
      } catch {
        // Fallback when clipboard API is unavailable (e.g., file:// context)
        const temp = document.createElement('textarea');
        temp.value = email;
        temp.setAttribute('readonly', '');
        temp.style.position = 'absolute';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        btn.textContent = 'Copied';
        if (statusEl) statusEl.textContent = `${email} copied to clipboard.`;
      }

      window.setTimeout(() => {
        btn.textContent = originalText;
      }, 2200);
    });
  });

  // 4. Static Contact Form -> Compose Mailto Draft (No Fake Alert / No Backend Needed)
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    const statusBox = document.getElementById('form-status');
    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    const subjectSelect = document.getElementById('contact-subject');
    const messageInput = document.getElementById('contact-message');

    const showFieldError = (input, errorId, message) => {
      const err = document.getElementById(errorId);
      if (!err) return;
      err.textContent = message;
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
    };

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const subjectLabel = subjectSelect.options[subjectSelect.selectedIndex].text;
      const message = messageInput.value.trim();

      let firstInvalid = null;

      if (!name) {
        showFieldError(nameInput, 'error-name', 'Enter your name so we know who to reply to.');
        firstInvalid = firstInvalid || nameInput;
      } else {
        showFieldError(nameInput, 'error-name', '');
      }

      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!emailValid) {
        showFieldError(emailInput, 'error-email', 'Enter a valid email address.');
        firstInvalid = firstInvalid || emailInput;
      } else {
        showFieldError(emailInput, 'error-email', '');
      }

      if (message.length < 10) {
        showFieldError(messageInput, 'error-message', 'Add a short message (at least 10 characters).');
        firstInvalid = firstInvalid || messageInput;
      } else {
        showFieldError(messageInput, 'error-message', '');
      }

      if (firstInvalid) {
        firstInvalid.focus();
        if (statusBox) {
          statusBox.hidden = false;
          statusBox.className = 'form-status is-error';
          statusBox.textContent = 'Check the highlighted fields and try again.';
        }
        return;
      }

      const subject = `[Common Man Ventures] ${subjectLabel} from ${name}`;
      const body = `${message}\n\n---\nFrom: ${name}\nReply to: ${email}`;
      const mailtoUrl = `mailto:support@commonmanventures.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      if (statusBox) {
        statusBox.hidden = false;
        statusBox.className = 'form-status is-success';
        statusBox.textContent = 'Opening your email app with this draft ready to send to support@commonmanventures.com.';
      }

      window.location.href = mailtoUrl;
    });

    [
      [nameInput, 'error-name'],
      [emailInput, 'error-email'],
      [messageInput, 'error-message'],
    ].forEach(([input, errorId]) => {
      input.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true') {
          showFieldError(input, errorId, '');
        }
      });
    });
  }
});
