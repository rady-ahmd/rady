/* ============================================
   MAIN APPLICATION
   ============================================ */

class Portfolio {
  constructor() {
    this.header = document.querySelector('.header');
    this.mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    this.mobileNav = document.querySelector('.mobile-nav');
    this.themeToggle = document.querySelectorAll('.theme-toggle');
    this.animations = new AnimationController();
    this.currentTheme = 'dark';
  }

  init() {
    this.setupTheme();
    this.setupHeader();
    this.setupMobileMenu();
    this.setupSmoothScroll();
    this.setupContactForm();
    this.setupDashboard();
    this.animations.init();
    this.animations.setupButtonRipples();
    this.animations.setupSectionTitleAnimations();
    this.setupFloatingActions();

    // Small delay to ensure everything is rendered
    requestAnimationFrame(() => {
      document.body.classList.add('loaded');
    });
  }

  /* ══════════════════════════════════════
     FLOATING ACTIONS (FAB): contact, tour, CV
     ══════════════════════════════════════ */
  setupFloatingActions() {
    const fab = document.querySelector('.fab');
    if (!fab) return;

    const main = fab.querySelector('.fab-main');
    const actions = fab.querySelector('.fab-actions');

    const closeFab = () => fab.classList.remove('open');

    main.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = fab.classList.toggle('open');
      actions.setAttribute('aria-hidden', String(!isOpen));
      main.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (e) => {
      if (!fab.contains(e.target)) closeFab();
    });

    // Action handling
    fab.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      if (action === 'tour') {
        this.startSiteTour();
        closeFab();
        return;
      }
      // For link actions (whatsapp, cv) ensure FAB closes after click so it doesn't block navigation
      if (action === 'whatsapp' || action === 'cv') {
        // allow native link to proceed, but close the FAB
        closeFab();
      }
    });

    // Hide FAB when footer is visible to avoid overlap with footer links
    const footer = document.querySelector('footer.footer');
    if (footer && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (en.isIntersecting) fab.classList.add('fab-hidden'); else fab.classList.remove('fab-hidden');
        });
      }, { root: null, threshold: 0 });
      obs.observe(footer);
      this._fabObserver = obs;
    }

    // Hide FAB on scroll down, show on scroll up — performs well via rAF
    let lastY = window.scrollY || 0;
    let ticking = false;
    const delta = 10; // minimum px change to react

    const onScroll = () => {
      const currentY = window.scrollY || 0;
      if (!ticking) {
        window.requestAnimationFrame(() => {
          // if FAB is open, don't hide it while user interacts
          if (fab.classList.contains('open')) {
            // keep visible
            fab.classList.remove('fab-hidden-scroll');
            main.setAttribute('aria-expanded', 'true');
          } else if (currentY - lastY > delta) {
            // scrolling down
            fab.classList.add('fab-hidden-scroll');
          } else if (lastY - currentY > delta) {
            // scrolling up
            fab.classList.remove('fab-hidden-scroll');
          }

          lastY = currentY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    // Ensure FAB sits outside the main `.container` (avoids overlapping images/text)
    const updateFabPosition = () => {
      const container = document.querySelector('.container');
      const vw = window.innerWidth;

      // mobile: center
      if (vw <= 820) {
        fab.style.left = '50%';
        fab.style.right = 'auto';
        fab.style.transform = 'translateX(-50%)';
        // keep a smaller bottom on mobile
        fab.style.bottom = 'calc(env(safe-area-inset-bottom, 12px) + 2px)';
        return;
      }

      // desktop: place to the right of the main container
      if (container) {
        const rect = container.getBoundingClientRect();
        const gap = Math.max(22, vw - rect.right + 22); // place outside container with 22px padding
        fab.style.right = gap + 'px';
        fab.style.left = 'auto';
        // push outward horizontally so it sits beside the container
        const outset = vw > 1400 ? 28 : 16;
        fab.style.transform = `translateX(${outset}px)`;
      } else {
        // fallback: keep default right offset and nudge outwards
        fab.style.right = '22px';
        fab.style.left = 'auto';
        const outset = vw > 1400 ? 28 : 16;
        fab.style.transform = `translateX(${outset}px)`;
      }

      // Make the FAB peek out from the bottom edge (partially outside viewport)
      // negative bottom makes it appear as if coming out from the corner
      fab.style.bottom = window.innerHeight > 720 ? '-12px' : '8px';
    };

    // Throttle updates with rAF
    let fabTick = false;
    const scheduleFabUpdate = () => {
      if (!fabTick) {
        window.requestAnimationFrame(() => {
          updateFabPosition();
          fabTick = false;
        });
        fabTick = true;
      }
    };

    // Run initially and on resize/scroll
    scheduleFabUpdate();
    window.addEventListener('resize', scheduleFabUpdate, { passive: true });
    window.addEventListener('scroll', scheduleFabUpdate, { passive: true });
  }

  startSiteTour() {
    // Simple auto-scroll guided tour through key sections
    if (this.tourRunning) return;
    this.tourRunning = true;
    const sections = ['#hero', '#about', '#services', '#projects', '#contact'];
    let idx = 0;

    const overlay = document.createElement('div');
    overlay.className = 'tour-overlay';
    overlay.innerHTML = `<div class="tour-step">رحلة: <span class="tour-count">1/${sections.length}</span></div><button class="btn btn-ghost tour-stop">إيقاف</button>`;
    document.body.appendChild(overlay);

    const stop = () => {
      this.tourRunning = false;
      clearTimeout(this.tourTimeout);
      document.body.classList.remove('tour-active');
      document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
      overlay.remove();
    };

    overlay.querySelector('.tour-stop').addEventListener('click', stop);

    const step = () => {
      if (!this.tourRunning) return stop();
      if (idx >= sections.length) return stop();

      const sel = sections[idx];
      const el = document.querySelector(sel);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // highlight briefly
        el.classList.add('tour-highlight');
        setTimeout(() => el.classList.remove('tour-highlight'), 1600);
      }

      idx += 1;
      const count = overlay.querySelector('.tour-count');
      if (count) count.textContent = `${Math.min(idx, sections.length)}/${sections.length}`;

      this.tourTimeout = setTimeout(step, 2200);
    };

    // Start
    document.body.classList.add('tour-active');
    step();
  }

  /* ══════════════════════════════════════
     THEME MANAGEMENT
     ══════════════════════════════════════ */
  
  setupTheme() {
    // Check saved preference
    const saved = localStorage.getItem('portfolio-theme');
    if (saved) {
      this.currentTheme = saved;
    } else {
      // Check system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.currentTheme = prefersDark ? 'dark' : 'light'; // Fixed: was always 'dark'
    }

    this.applyTheme(this.currentTheme);

    // Theme toggle buttons
    this.themeToggle.forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
        this.applyTheme(this.currentTheme);
        localStorage.setItem('portfolio-theme', this.currentTheme);
      });
    });
  }

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  /* ══════════════════════════════════════
     HEADER / SCROLL
     ══════════════════════════════════════ */

  setupHeader() {
    let lastScroll = 0;

    const handleScroll = () => {
      const currentScroll = window.scrollY;
      
      // Add scrolled class
      if (currentScroll > 50) {
        this.header.classList.add('scrolled');
      } else {
        this.header.classList.remove('scrolled');
      }

      // Highlight active nav link
      this.updateActiveNavLink();
      
      lastScroll = currentScroll;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial check
  }

  updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    
    let currentSection = '';
    
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 100;
      const sectionHeight = section.offsetHeight;
      if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
        currentSection = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === '#' + currentSection) {
        link.classList.add('active');
      }
    });
  }

  /* ══════════════════════════════════════
     MOBILE MENU
     ══════════════════════════════════════ */

  setupMobileMenu() {
    if (!this.mobileMenuBtn) return;

    this.mobileMenuBtn.addEventListener('click', () => {
      this.toggleMobileMenu();
    });

    // Close on link click
    const mobileLinks = document.querySelectorAll('.mobile-nav-link');
    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        this.closeMobileMenu();
      });
    });

    // Close on escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.mobileNav.classList.contains('open')) {
        this.closeMobileMenu();
      }
    });
  }

  toggleMobileMenu() {
    const isOpen = this.mobileNav.classList.contains('open');
    if (isOpen) {
      this.closeMobileMenu();
    } else {
      this.openMobileMenu();
    }
  }

  openMobileMenu() {
    this.mobileMenuBtn.classList.add('active');
    this.mobileNav.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  closeMobileMenu() {
    this.mobileMenuBtn.classList.remove('active');
    this.mobileNav.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ══════════════════════════════════════
     SMOOTH SCROLL
     ══════════════════════════════════════ */

  setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (href === '#') return;
        
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  /* ══════════════════════════════════════
     CONTACT FORM
     ══════════════════════════════════════ */

  setupContactForm() {
    const form = document.getElementById('contact-form');
    const submitBtn = document.getElementById('contact-submit-btn');
    const formStatus = document.getElementById('form-status');
    const formSuccess = document.querySelector('.form-success');
    const successIcon = document.querySelector('.form-success-icon');
    const endpoint = 'https://formsubmit.co/ajax/radyahmed117@gmail.com';
    if (!form) return;

    if (successIcon) {
      successIcon.textContent = '\u2713';
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const formData = new FormData(form);
      const data = Object.fromEntries(formData);
      let isValid = true;

      if (!data.name?.trim()) isValid = false;
      if (!data.email?.trim() || !this.isValidEmail(data.email)) isValid = false;
      if (!data.message?.trim()) isValid = false;

      if (!isValid) {
        this.setFormStatus(formStatus, 'Please enter your name, a valid email, and your message.', 'error');
        return;
      }

      formData.set('_subject', data.subject?.trim()
        ? `Portfolio contact: ${data.subject.trim()}`
        : `Portfolio contact from ${data.name.trim()}`);
      formData.set('_replyto', data.email.trim());
      formData.set('_url', window.location.href);

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = 'Sending...';
      }

      form.classList.add('is-submitting');
      this.setFormStatus(formStatus, 'Sending your message...', 'success');

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          body: formData,
          headers: {
            Accept: 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error('Request failed');
        }

        const result = await response.json();
        if (result.success !== 'true' && result.success !== true && result.message?.toLowerCase().includes('success') !== true) {
          throw new Error('Submission was not accepted');
        }

        form.reset();
        form.style.display = 'none';
        formSuccess?.classList.add('show');
        this.setFormStatus(formStatus, '');
      } catch (error) {
        this.setFormStatus(
          formStatus,
          'The message could not be sent right now. Check your FormSubmit activation email, then try again.',
          'error'
        );
      } finally {
        form.classList.remove('is-submitting');

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = submitBtn.dataset.originalText || submitBtn.innerHTML;
        }
      }
    });
  }

  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  setFormStatus(element, message, type) {
    if (!element) return;

    element.textContent = message;
    element.className = 'form-status';

    if (!message) return;

    element.classList.add('show');
    element.classList.add(type === 'error' ? 'is-error' : 'is-success');
  }

  /* ══════════════════════════════════════
     DASHBOARD INTERACTIONS
     ══════════════════════════════════════ */

  setupDashboard() {
    // Animate bars when section is visible
    const dashboardSection = document.querySelector('#dashboard');
    if (!dashboardSection) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.animations.animateDashboardBars();
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    observer.observe(dashboardSection);
  }
}

/* ── Initialize on DOM Ready ── */
document.addEventListener('DOMContentLoaded', () => {
  const app = new Portfolio();
  app.init();
});
