// ========================================
// PyData Indore - Main JavaScript
// ========================================

// ========================================
// Theme Switcher
// ========================================
const THEMES = [
    { id: 'lime',       label: 'Electric Lime', swatch: 'swatch-lime' },
    { id: 'cyberpunk',  label: 'Cyberpunk',     swatch: 'swatch-cyberpunk' },
    { id: 'coral',      label: 'Hot Coral',     swatch: 'swatch-coral' },
    { id: 'amber',      label: 'Amber Gold',    swatch: 'swatch-amber' },
];

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function applyTheme(id) {
    if (id === 'lime') {
        document.documentElement.removeAttribute('data-theme');
    } else {
        document.documentElement.setAttribute('data-theme', id);
    }
    try {
        localStorage.setItem('pydata-theme', id);
    } catch (error) {
        // Theme changes still work when the browser blocks storage.
    }

    // Update active state in panel
    document.querySelectorAll('.theme-option').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.theme === id);
    });
}

function injectThemeSwitcher() {
    const switcher = document.createElement('div');
    switcher.className = 'theme-switcher';
    switcher.innerHTML = `
        <div class="theme-panel" id="themePanel">
            <span class="theme-panel-label">Theme</span>
            ${THEMES.map(t => `
                <button class="theme-option" data-theme="${t.id}" title="${t.label}">
                    <span class="theme-swatch ${t.swatch}"></span>
                    ${t.label}
                </button>
            `).join('')}
        </div>
        <button class="theme-toggle-btn" id="themeToggleBtn" aria-label="Switch theme" title="Switch theme">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>
        </button>
    `;
    document.body.appendChild(switcher);

    const panel = document.getElementById('themePanel');
    const toggleBtn = document.getElementById('themeToggleBtn');

    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
        if (!switcher.contains(e.target)) {
            panel.classList.remove('open');
        }
    });

    switcher.querySelectorAll('.theme-option').forEach(btn => {
        btn.addEventListener('click', () => {
            applyTheme(btn.dataset.theme);
            panel.classList.remove('open');
        });
    });

    // Apply saved theme on load
    let saved = 'lime';
    try {
        saved = localStorage.getItem('pydata-theme') || saved;
    } catch (error) {
        // Keep initializing navigation and other controls without saved settings.
    }
    applyTheme(saved);
}

// ========================================
// Photo Carousel(s)
// ========================================
function initCarousels() {
    document.querySelectorAll('[data-carousel]').forEach(carousel => {
        const track = carousel.querySelector('[data-carousel-track]');
        const dotsContainer = carousel.querySelector('[data-carousel-dots]');
        const prevBtn = carousel.querySelector('[data-carousel-prev]');
        const nextBtn = carousel.querySelector('[data-carousel-next]');
        if (!track) return;

        let slides = Array.from(track.querySelectorAll('.carousel-slide'));
        let index = 0;
        let autoplayTimer = null;

        const update = () => {
            track.style.transform = `translateX(-${index * 100}%)`;
            if (dotsContainer) {
                dotsContainer.querySelectorAll('.carousel-dot').forEach((d, i) => {
                    d.classList.toggle('active', i === index);
                });
            }
        };

        const buildDots = () => {
            if (!dotsContainer) return;
            dotsContainer.innerHTML = '';
            slides.forEach((_, i) => {
                const dot = document.createElement('button');
                dot.className = 'carousel-dot' + (i === index ? ' active' : '');
                dot.setAttribute('aria-label', `Go to photo ${i + 1}`);
                dot.addEventListener('click', () => { index = i; update(); restartAutoplay(); });
                dotsContainer.appendChild(dot);
            });
            const single = slides.length <= 1;
            [prevBtn, nextBtn].forEach(b => { if (b) b.style.display = single ? 'none' : ''; });
            dotsContainer.style.display = single ? 'none' : '';
        };

        const go = (dir) => {
            if (slides.length === 0) return;
            index = (index + dir + slides.length) % slides.length;
            update();
        };

        function restartAutoplay() {
            if (autoplayTimer) clearInterval(autoplayTimer);
            if (carousel.contains(document.activeElement)) return;
            if (slides.length > 1 && !prefersReducedMotion) autoplayTimer = setInterval(() => go(1), 5000);
        }

        // Drop slides whose image can't load (e.g. photos not added yet),
        // and hide the whole section if none remain.
        slides.forEach(slide => {
            const img = slide.querySelector('img');
            if (!img) return;
            const drop = () => {
                slide.remove();
                slides = Array.from(track.querySelectorAll('.carousel-slide'));
                if (slides.length === 0) {
                    const section = carousel.closest('section');
                    if (section) section.style.display = 'none';
                    if (autoplayTimer) clearInterval(autoplayTimer);
                    return;
                }
                if (index >= slides.length) index = slides.length - 1;
                buildDots();
                update();
                restartAutoplay();
            };
            img.addEventListener('error', drop);
            if (img.complete && img.naturalWidth === 0) drop();
        });

        if (prevBtn) prevBtn.addEventListener('click', () => { go(-1); restartAutoplay(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { go(1); restartAutoplay(); });

        carousel.addEventListener('mouseenter', () => { if (autoplayTimer) clearInterval(autoplayTimer); });
        carousel.addEventListener('mouseleave', restartAutoplay);
        carousel.addEventListener('focusin', () => { if (autoplayTimer) clearInterval(autoplayTimer); });
        carousel.addEventListener('focusout', () => setTimeout(restartAutoplay, 0));

        // Touch swipe support
        let startX = 0;
        track.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
        track.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - startX;
            if (Math.abs(dx) > 40) { go(dx < 0 ? 1 : -1); restartAutoplay(); }
        }, { passive: true });

        buildDots();
        update();
        restartAutoplay();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    injectThemeSwitcher();
    initCarousels();
    // Navigation scroll effect
    const nav = document.querySelector('.nav');
    const navToggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelector('.nav-links');
    
    // Scroll handler for navigation
    const handleScroll = () => {
        if (window.scrollY > 50) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
    };
    
    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial check
    
    // Mobile navigation toggle
    const setMenu = (open) => {
        navLinks.classList.toggle('active', open);
        navToggle.classList.toggle('active', open);
        navToggle.setAttribute('aria-expanded', String(open));
    };

    navToggle.addEventListener('click', () => {
        setMenu(!navLinks.classList.contains('active'));
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('active')) {
            setMenu(false);
            navToggle.focus();
        }
    });
    
    // Close mobile nav when clicking outside
    document.addEventListener('click', (e) => {
        if (!nav.contains(e.target) && navLinks.classList.contains('active')) {
            setMenu(false);
        }
    });
    
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: prefersReducedMotion ? 'auto' : 'smooth',
                    block: 'start'
                });
                // Close mobile nav if open
                setMenu(false);
            }
        });
    });
    
    // Intersection Observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    if (!prefersReducedMotion) document.querySelectorAll('.visual-card, .event-card, .topic-card, .tier-card, .content-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
    
    // Add animate-in styles
    const style = document.createElement('style');
    style.textContent = `
        .animate-in {
            opacity: 1 !important;
            transform: translateY(0) !important;
        }
    `;
    document.head.appendChild(style);
    
    // Event filter functionality (for events page)
    const filterBtns = document.querySelectorAll('.filter-btn');
    const eventCards = document.querySelectorAll('.event-card-full');
    const countedEventTypes = new Set(['hackathon', 'meetup', 'workshop']);

    filterBtns.forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));
        const filter = btn.dataset.filter;
        const count = [...eventCards].filter(card => {
            const type = card.dataset.type;
            return filter === 'all' ||
                (filter === 'other' ? !countedEventTypes.has(type) : type === filter);
        }).length;
        const countLabel = btn.querySelector('[data-event-count]');
        if (countLabel) countLabel.textContent = `(${count})`;
    });
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active state
            filterBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-pressed', String(b === btn));
            });
            
            const filter = btn.dataset.filter;
            
            eventCards.forEach(card => {
                const matchesFilter = filter === 'all' ||
                    (filter === 'other'
                        ? !countedEventTypes.has(card.dataset.type)
                        : card.dataset.type === filter);

                if (matchesFilter) {
                    card.style.display = 'grid';
                    setTimeout(() => {
                        card.style.opacity = '1';
                        card.style.transform = 'translateY(0)';
                    }, 10);
                } else {
                    card.style.opacity = '0';
                    card.style.transform = 'translateY(20px)';
                    setTimeout(() => {
                        card.style.display = 'none';
                    }, 300);
                }
            });
        });
    });
    
    // Contact Form Handling
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        const formMessage = document.getElementById('formMessage');
        const submitBtn = document.getElementById('submitBtn');
        const submitText = document.getElementById('submitText');
        const submitIcon = document.getElementById('submitIcon');
        const emailInput = document.getElementById('email');
        const replyToInput = document.getElementById('replyTo');
        
        // Update reply-to field when email changes
        if (emailInput && replyToInput) {
            emailInput.addEventListener('input', () => {
                replyToInput.value = emailInput.value;
            });
        }
        
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            // Remove previous messages
            formMessage.style.display = 'none';
            formMessage.className = 'form-message';
            
            // Clear previous error styles
            contactForm.querySelectorAll('.form-group input, .form-group textarea, .form-group select').forEach(input => {
                input.style.borderColor = '';
                input.classList.remove('error');
            });
            
            // Basic validation
            const formData = new FormData(contactForm);
            let isValid = true;
            const firstInvalid = [];
            
            contactForm.querySelectorAll('[required]').forEach(input => {
                const value = input.value.trim();
                if (!value) {
                    isValid = false;
                    input.style.borderColor = '#ef4444';
                    input.classList.add('error');
                    if (firstInvalid.length === 0) {
                        firstInvalid.push(input);
                    }
                } else {
                    input.style.borderColor = '';
                    input.classList.remove('error');
                }
            });
            
            // Email validation
            const email = emailInput.value.trim();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (email && !emailRegex.test(email)) {
                isValid = false;
                emailInput.style.borderColor = '#ef4444';
                showMessage('Please enter a valid email address.', 'error');
                return;
            }
            
            if (!isValid) {
                showMessage('Please fill in all required fields.', 'error');
                if (firstInvalid[0]) {
                    firstInvalid[0].focus();
                }
                return;
            }
            
            // Show loading state
            submitBtn.disabled = true;
            submitText.textContent = 'Sending...';
            submitIcon.style.display = 'none';
            
            try {
                const response = await fetch(contactForm.action, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'Accept': 'application/json'
                    }
                });
                
                if (response.ok) {
                    showMessage('Thank you! Your message has been sent. We\'ll get back to you soon.', 'success');
                    contactForm.reset();
                    // Clear all validation errors after successful submission
                    contactForm.querySelectorAll('.form-group input, .form-group textarea, .form-group select').forEach(input => {
                        input.style.borderColor = '';
                        input.classList.remove('error');
                    });
                } else {
                    const data = await response.json();
                    if (data.errors) {
                        showMessage('There was an error submitting the form. Please try again or email us directly at indore@pydata.org', 'error');
                    } else {
                        throw new Error('Form submission failed');
                    }
                }
            } catch (error) {
                console.error('Form submission error:', error);
                showMessage('Unable to send message. Please email us directly at indore@pydata.org or try again later.', 'error');
            } finally {
                // Reset button state
                submitBtn.disabled = false;
                submitText.textContent = 'Send Message';
                submitIcon.style.display = 'block';
            }
        });
        
        function showMessage(text, type) {
            formMessage.textContent = text;
            formMessage.className = `form-message form-message-${type}`;
            formMessage.style.display = 'flex';
            
            // Scroll to message
            formMessage.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
            
            // Auto-hide success messages after 5 seconds
            if (type === 'success') {
                setTimeout(() => {
                    formMessage.style.display = 'none';
                }, 5000);
            }
        }
    }
    
    // Proposal Form — GitHub Issues
    const proposalForm = document.getElementById('proposalForm');
    if (proposalForm) {
        proposalForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const type      = document.getElementById('proposalType').value.trim();
            const title     = document.getElementById('proposalTitle').value.trim();
            const desc      = document.getElementById('proposalDesc').value.trim();
            const date      = document.getElementById('proposalDate').value.trim();
            const attendees = document.getElementById('proposalAttendees').value.trim();
            const name      = document.getElementById('proposalName').value.trim();
            const contact   = document.getElementById('proposalContact').value.trim();
            const msgEl     = document.getElementById('proposalMessage');

            // Validate required fields
            let valid = true;
            [document.getElementById('proposalType'),
             document.getElementById('proposalTitle'),
             document.getElementById('proposalDesc'),
             document.getElementById('proposalName')].forEach(el => {
                if (!el.value.trim()) {
                    el.style.borderColor = '#ef4444';
                    valid = false;
                } else {
                    el.style.borderColor = '';
                }
            });

            if (!valid) {
                msgEl.textContent = 'Please fill in all required fields.';
                msgEl.className = 'form-message form-message-error';
                msgEl.style.display = 'flex';
                return;
            }

            msgEl.style.display = 'none';

            // Build issue title and body
            const issueTitle = `[Event Proposal] ${type}: ${title}`;
            const issueBody = [
                `## Event Proposal`,
                ``,
                `**Type:** ${type}`,
                `**Title:** ${title}`,
                ``,
                `### Description`,
                desc,
                ``,
                `### Details`,
                `- **Proposed Date/Timeframe:** ${date || '_Not specified_'}`,
                `- **Expected Attendees:** ${attendees || '_Not specified_'}`,
                ``,
                `### Proposer`,
                `- **Name:** ${name}`,
                `- **Contact:** ${contact || '_Not provided_'}`,
                ``,
                `---`,
                `_Submitted via the PyData Indore website_`,
            ].join('\n');

            const baseUrl  = 'https://github.com/pydataindore/pydataindore.github.io/issues/new';
            const params   = new URLSearchParams({
                title: issueTitle,
                body:  issueBody,
                labels: 'event-proposal',
            });

            window.open(`${baseUrl}?${params.toString()}`, '_blank', 'noopener');

            // Confirmation message
            msgEl.textContent = 'GitHub opened in a new tab — review the pre-filled issue and click "Submit new issue" to send your proposal.';
            msgEl.className = 'form-message form-message-success';
            msgEl.style.display = 'flex';
        });
    }

    // Add staggered animation delays to grid items
    document.querySelectorAll('.topics-grid .topic-card').forEach((card, index) => {
        card.style.transitionDelay = `${index * 0.05}s`;
    });
    
    document.querySelectorAll('.events-grid .event-card').forEach((card, index) => {
        card.style.transitionDelay = `${index * 0.1}s`;
    });
    
    // Parallax effect for floating shapes
    const shapes = document.querySelectorAll('.shape');
    if (shapes.length > 0 && !prefersReducedMotion) {
        window.addEventListener('mousemove', (e) => {
            const x = (e.clientX / window.innerWidth - 0.5) * 2;
            const y = (e.clientY / window.innerHeight - 0.5) * 2;
            
            shapes.forEach((shape, index) => {
                const speed = (index + 1) * 10;
                shape.style.transform = `translate(${x * speed}px, ${y * speed}px)`;
            });
        });
    }
    
    // Counter animation for stats
    const animateCounter = (el, target) => {
        const duration = 2000;
        const start = 0;
        const increment = target / (duration / 16);
        let current = start;
        
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                el.textContent = target + '+';
                clearInterval(timer);
            } else {
                el.textContent = Math.floor(current) + '+';
            }
        }, 16);
    };
    
    // Observe stats for counter animation
    const statsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const statNumber = entry.target.querySelector('.stat-number');
                if (statNumber && !statNumber.dataset.animated) {
                    const text = statNumber.textContent;
                    const num = parseInt(text);
                    if (!isNaN(num)) {
                        statNumber.dataset.animated = 'true';
                        animateCounter(statNumber, num);
                    }
                }
                statsObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    
    if (!prefersReducedMotion) document.querySelectorAll('.stat').forEach(stat => {
        statsObserver.observe(stat);
    });
});
