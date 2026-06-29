/* ==========================================================================
   PORTFOLIO INTERACTIVE CONTROLLER — EDITORIAL MAGAZINE THEME
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // ─── DESKTOP DETECTION ──────────────────────────────────────
    function isDesktop() {
        return window.innerWidth >= 992;
    }

    // ─── CURSOR GLOW ────────────────────────────────────────────
    const cursorGlow = document.getElementById('cursorGlow');
    let mouseX = 0, mouseY = 0;

    document.addEventListener('mousemove', (e) => {
        if (!isDesktop()) return;
        mouseX = e.clientX;
        mouseY = e.clientY;
        cursorGlow.style.left = mouseX + 'px';
        cursorGlow.style.top = mouseY + 'px';
        cursorGlow.style.opacity = '1';
    });

    document.addEventListener('mouseleave', () => {
        cursorGlow.style.opacity = '0';
    });

    // ─── VERTICAL NAVIGATION & SMOOTH SCROLLING ────────────────
    const navLogo = document.getElementById('navLogo');
    const navLinks = document.querySelectorAll('.nav__link');
    const openBookBtn = document.getElementById('openBookBtn');
    const sections = document.querySelectorAll('.magazine-page');

    // Click handler for logo (scroll to top)
    if (navLogo) {
        navLogo.addEventListener('click', (e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // Click handler for explore cover button
    if (openBookBtn) {
        openBookBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const targetEl = document.querySelector('#about');
            if (targetEl) {
                const yOffset = -90;
                const y = targetEl.getBoundingClientRect().top + window.scrollY + yOffset;
                window.scrollTo({ top: y, behavior: 'smooth' });
            }
        });
    }

    // Click handler for navbar links with scroll offset
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('href');
            if (!targetId || targetId === '#') return; // Skip resume link or empty hrefs
            
            e.preventDefault();
            const targetEl = document.querySelector(targetId);
            if (targetEl) {
                const yOffset = -90; // offset to clear sticky navbar
                const y = targetEl.getBoundingClientRect().top + window.scrollY + yOffset;
                window.scrollTo({ top: y, behavior: 'smooth' });
            }
        });
    });

    // Resume button download click event
    const resumeBtn = document.getElementById('resumeBtn');
    if (resumeBtn) {
        resumeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            alert("Sudeeksha's Resume:\nOpening 'resume.pdf'... (In a production deployment, this will link to your resume document).");
        });
    }

    // Scrollspy: Highlight navbar link based on current scroll position
    function updateActiveNav() {
        let currentSectionId = '';
        const scrollPosition = window.scrollY + 220; // offset trigger point

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                currentSectionId = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('nav__link--active');
            if (link.getAttribute('href') === `#${currentSectionId}`) {
                link.classList.add('nav__link--active');
            }
        });
    }

    window.addEventListener('scroll', updateActiveNav);
    updateActiveNav(); // run once initially

    // ─── TYPING ANIMATION (Cover tagline) ──────────────────────────
    const typingEl = document.getElementById('typingText');
    const phrases = [
        'web applications.',
        'full-stack solutions.',
        'hardware-software designs.',
        'data visualizations.',
        'computational logic.'
    ];
    let phraseIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let typeSpeed = 80;

    function typeEffect() {
        if (!typingEl) return;
        const currentPhrase = phrases[phraseIndex];

        if (isDeleting) {
            typingEl.textContent = currentPhrase.substring(0, charIndex - 1);
            charIndex--;
            typeSpeed = 40;
        } else {
            typingEl.textContent = currentPhrase.substring(0, charIndex + 1);
            charIndex++;
            typeSpeed = 80;
        }

        if (!isDeleting && charIndex === currentPhrase.length) {
            isDeleting = true;
            typeSpeed = 1800; // End pause
        } else if (isDeleting && charIndex === 0) {
            isDeleting = false;
            phraseIndex = (phraseIndex + 1) % phrases.length;
            typeSpeed = 400; // Pause before writing next
        }

        setTimeout(typeEffect, typeSpeed);
    }

    // Initialize typing animation immediately
    typeEffect();

    // ─── FLOATING PARTICLES (Magazine ambient) ────────────────────
    const particlesContainer = document.getElementById('particles');

    function createParticle() {
        if (!particlesContainer) return;
        const particle = document.createElement('div');
        particle.classList.add('particle');

        const x = Math.random() * 100;
        const size = Math.random() * 2 + 1;
        const duration = Math.random() * 12 + 8;
        const delay = Math.random() * 3;

        particle.style.cssText = `
            left: ${x}%;
            bottom: -10px;
            width: ${size}px;
            height: ${size}px;
            animation-duration: ${duration}s;
            animation-delay: ${delay}s;
        `;

        particlesContainer.appendChild(particle);

        setTimeout(() => {
            particle.remove();
        }, (duration + delay) * 1000);
    }

    // Initialize ambient background logic
    for (let i = 0; i < 15; i++) {
        createParticle();
    }
    setInterval(createParticle, 2000);

    // ─── CONTACT FORM SUBMISSION ─────────────────────────────────
    const form = document.getElementById('contactForm');
    const submitBtn = document.getElementById('submitBtn');

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            // Submission visual feedback
            const originalContent = submitBtn.innerHTML;
            submitBtn.innerHTML = `<span>Inquiry Sent! ✓</span>`;
            submitBtn.style.color = '#15161c';
            submitBtn.style.background = '#cfa87b';
            submitBtn.style.borderColor = '#cfa87b';

            setTimeout(() => {
                submitBtn.innerHTML = originalContent;
                submitBtn.style.color = '';
                submitBtn.style.background = '';
                submitBtn.style.borderColor = '';
                form.reset();
            }, 3000);
        });
    }

    // ─── SILENT VISITOR LOGGING ──────────────────────────────────
    function logVisitSilently() {
        if (sessionStorage.getItem('visitLogged') === 'true') return;

        fetch('/api/visitors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                name: 'Anonymous Visitor', 
                relation: 'Web Reader' 
            })
        })
        .then(res => res.json())
        .then(() => {
            sessionStorage.setItem('visitLogged', 'true');
        })
        .catch(err => {
            console.warn('Backend server offline or running locally. Visit not logged to DB.', err);
        });
    }
    logVisitSilently();

    // ─── ADMIN DASHBOARD CONTROLLER ─────────────────────────────
    const adminPanel = document.getElementById('adminPanel');
    const adminTriggerBtn = document.getElementById('adminTriggerBtn');
    const adminCloseBtn = document.getElementById('adminCloseBtn');
    const adminLoginForm = document.getElementById('adminLoginForm');
    const adminLoginView = document.getElementById('adminLoginView');
    const adminLogsView = document.getElementById('adminLogsView');
    const adminLogsTableBody = document.getElementById('adminLogsTableBody');
    const adminLoginError = document.getElementById('adminLoginError');
    const adminClearBtn = document.getElementById('adminClearBtn');

    // Admin Panel Toggles
    if (adminTriggerBtn) {
        adminTriggerBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (adminPanel) {
                adminPanel.classList.remove('hidden');
            }
            
            // Check if already authenticated in this session
            const token = sessionStorage.getItem('adminToken');
            if (token) {
                if (adminLoginView) adminLoginView.classList.add('hidden');
                if (adminLogsView) adminLogsView.classList.remove('hidden');
                loadVisitorLogs(token);
            } else {
                if (adminLoginView) adminLoginView.classList.remove('hidden');
                if (adminLogsView) adminLogsView.classList.add('hidden');
            }
        });
    }

    if (adminCloseBtn) {
        adminCloseBtn.addEventListener('click', () => {
            if (adminPanel) adminPanel.classList.add('hidden');
            if (adminLoginError) adminLoginError.classList.add('hidden');
            if (adminLoginForm) adminLoginForm.reset();
        });
    }

    // Admin Login Submission
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const password = document.getElementById('adminPassword').value;

            fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            })
            .then(res => {
                if (!res.ok) throw new Error('Unauthorized');
                return res.json();
            })
            .then(data => {
                sessionStorage.setItem('adminToken', data.token);
                if (adminLoginView) adminLoginView.classList.add('hidden');
                if (adminLogsView) adminLogsView.classList.remove('hidden');
                loadVisitorLogs(data.token);
            })
            .catch(err => {
                if (adminLoginError) adminLoginError.classList.remove('hidden');
            });
        });
    }

    // Load visitor logs from server
    function loadVisitorLogs(token) {
        if (!adminLogsTableBody) return;
        fetch('/api/visitors', {
            headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(res => res.json())
        .then(visitors => {
            adminLogsTableBody.innerHTML = '';
            
            if (visitors.length === 0) {
                adminLogsTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--ink-muted);">No visitors logged yet.</td></tr>`;
                return;
            }

            visitors.forEach(v => {
                const tr = document.createElement('tr');
                const dateStr = new Date(v.timestamp).toLocaleString();
                
                tr.innerHTML = `
                    <td><strong>${escapeHTML(v.name)}</strong></td>
                    <td><span class="skill-tag-editorial" style="border-color: var(--accent-gold); color: var(--accent-gold);">${escapeHTML(v.relation)}</span></td>
                    <td>${dateStr}</td>
                    <td>IP: ${escapeHTML(v.ip)}<br>UA: ${escapeHTML(v.userAgent)}</td>
                `;
                adminLogsTableBody.appendChild(tr);
            });
        })
        .catch(err => {
            adminLogsTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #ef4444;">Failed to load logs.</td></tr>`;
        });
    }

    // Clear Visitor Logs
    if (adminClearBtn) {
        adminClearBtn.addEventListener('click', () => {
            if (!confirm('Are you sure you want to clear all visitor log data? This cannot be undone.')) return;
            const token = sessionStorage.getItem('adminToken');
            
            fetch('/api/visitors/clear', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            })
            .then(res => res.json())
            .then(data => {
                loadVisitorLogs(token);
            });
        });
    }

    // Utility: sanitize input values
    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

});
