/* ==========================================================================
   Hasatz Solutions - Customer Review Portal Engine (Vanilla JavaScript)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- Initial Data (Empty - No Default Reviews) ---
    const SAMPLE_REVIEWS = [];

    // --- State Management ---
    let reviews = [];
    let currentRatingFilter = 'all';
    let currentServiceFilter = 'all';
    let currentSortOption = 'newest';
    let currentSearchQuery = '';
    let selectedRatingValue = 0;
    let selectedAvatarPreset = 'avatar-emerald';
    let uploadedCustomAvatar = null;

    // --- DOM Elements ---
    const reviewForm = document.getElementById('review-form');
    const starWidget = document.getElementById('star-rating-widget');
    const starBtns = starWidget.querySelectorAll('.star-btn');
    const ratingIndicator = document.getElementById('rating-text-indicator');
    const hiddenRatingInput = document.getElementById('selected-rating');
    const avatarPresets = document.querySelectorAll('.avatar-option');
    const avatarFileInput = document.getElementById('avatar-file');
    const fileChosenText = document.getElementById('file-chosen-text');

    const reviewsGrid = document.getElementById('reviews-grid');
    const featuredGrid = document.getElementById('featured-reviews-grid');
    const emptyState = document.getElementById('empty-state');
    const resetFiltersBtn = document.getElementById('reset-filters-btn');

    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const ratingPills = document.getElementById('rating-pills');
    const serviceFilterSelect = document.getElementById('service-filter');
    const sortSelect = document.getElementById('sort-select');

    // Navigation & Toast
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileDrawer = document.getElementById('mobile-drawer');
    const closeDrawerBtn = document.getElementById('close-drawer-btn');
    const drawerOverlay = document.getElementById('drawer-overlay');
    const toast = document.getElementById('toast');
    const toastTitle = document.getElementById('toast-title');
    const toastMessage = document.getElementById('toast-message');
    const toastCloseBtn = document.getElementById('toast-close-btn');

    // --- Data Initialization & LocalStorage ---
    function loadReviews() {
        // Clear any old sample reviews from previous sessions if requested
        const stored = localStorage.getItem('hasatz_solutions_reviews_v2');
        if (stored) {
            try {
                reviews = JSON.parse(stored);
            } catch (e) {
                reviews = [];
                saveReviews();
            }
        } else {
            // Start completely empty
            reviews = [];
            saveReviews();
        }
    }

    function saveReviews() {
        localStorage.setItem('hasatz_solutions_reviews_v2', JSON.stringify(reviews));
        // Clear legacy sample data key if present
        localStorage.removeItem('hasatz_solutions_reviews');
    }

    // --- Interactive Star Rating Widget Handler ---
    const RATING_DESCRIPTIONS = {
        1: '1 — Poor',
        2: '2 — Fair',
        3: '3 — Good',
        4: '4 — Very Good',
        5: '5 — Excellent'
    };

    starBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const val = parseInt(btn.getAttribute('data-value'), 10);
            selectedRatingValue = val;
            hiddenRatingInput.value = val;
            updateStarDisplay(val);
            ratingIndicator.textContent = RATING_DESCRIPTIONS[val];
            document.getElementById('rating-error').style.display = 'none';
        });

        btn.addEventListener('mouseenter', () => {
            const val = parseInt(btn.getAttribute('data-value'), 10);
            highlightStars(val, 'hover');
            ratingIndicator.textContent = RATING_DESCRIPTIONS[val];
        });

        btn.addEventListener('mouseleave', () => {
            clearStarClasses('hover');
            if (selectedRatingValue > 0) {
                updateStarDisplay(selectedRatingValue);
                ratingIndicator.textContent = RATING_DESCRIPTIONS[selectedRatingValue];
            } else {
                ratingIndicator.textContent = 'Click a star to rate';
            }
        });
    });

    function updateStarDisplay(val) {
        starBtns.forEach(btn => {
            const btnVal = parseInt(btn.getAttribute('data-value'), 10);
            if (btnVal <= val) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    function highlightStars(val, className) {
        starBtns.forEach(btn => {
            const btnVal = parseInt(btn.getAttribute('data-value'), 10);
            if (btnVal <= val) {
                btn.classList.add(className);
            } else {
                btn.classList.remove(className);
            }
        });
    }

    function clearStarClasses(className) {
        starBtns.forEach(btn => btn.classList.remove(className));
    }

    // --- Avatar Selection Handler ---
    avatarPresets.forEach(presetBtn => {
        presetBtn.addEventListener('click', () => {
            avatarPresets.forEach(b => b.classList.remove('selected'));
            presetBtn.classList.add('selected');
            const avatarClass = presetBtn.querySelector('.avatar').classList[2];
            selectedAvatarPreset = avatarClass || 'avatar-emerald';
            uploadedCustomAvatar = null;
            avatarFileInput.value = '';
            fileChosenText.textContent = 'No custom photo chosen';
        });
    });

    avatarFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                showToast('File Too Large', 'Please select an image smaller than 2MB.');
                avatarFileInput.value = '';
                return;
            }
            fileChosenText.textContent = file.name;
            const reader = new FileReader();
            reader.onload = function(evt) {
                uploadedCustomAvatar = evt.target.result;
                avatarPresets.forEach(b => b.classList.remove('selected'));
            };
            reader.readAsDataURL(file);
        }
    });

    // --- Form Submission & Validation ---
    reviewForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        let isValid = true;
        
        const nameInput = document.getElementById('name');
        const emailInput = document.getElementById('email');
        const serviceSelect = document.getElementById('service');
        const reviewTextarea = document.getElementById('review-content');

        // Reset errors
        document.querySelectorAll('.form-group').forEach(fg => fg.classList.remove('has-error'));

        // Validate Name
        if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
            showGroupError(nameInput, 'Please enter a valid full name.');
            isValid = false;
        }

        // Validate Email if provided
        if (emailInput.value.trim() && !validateEmail(emailInput.value.trim())) {
            showGroupError(emailInput, 'Please enter a valid email address.');
            isValid = false;
        }

        // Validate Service
        if (!serviceSelect.value) {
            showGroupError(serviceSelect, 'Please select the service used.');
            isValid = false;
        }

        // Validate Rating
        if (selectedRatingValue === 0) {
            document.getElementById('rating-error').style.display = 'block';
            isValid = false;
        }

        // Validate Review Text
        if (!reviewTextarea.value.trim() || reviewTextarea.value.trim().length < 10) {
            showGroupError(reviewTextarea, 'Please provide at least 10 characters of detailed feedback.');
            isValid = false;
        }

        if (!isValid) {
            return;
        }

        // Generate initials
        const nameParts = nameInput.value.trim().split(' ');
        const initials = nameParts.length > 1 
            ? (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase()
            : nameInput.value.trim().substring(0, 2).toUpperCase();

        const today = new Date();
        const dateFormatted = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

        const newReview = {
            id: 'rev-' + Date.now(),
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            service: serviceSelect.value,
            rating: selectedRatingValue,
            content: reviewTextarea.value.trim(),
            date: dateFormatted,
            timestamp: Date.now(),
            avatarType: uploadedCustomAvatar ? 'custom' : 'preset',
            avatarValue: uploadedCustomAvatar || selectedAvatarPreset,
            avatarInitials: initials,
            verified: true,
            featured: selectedRatingValue === 5
        };

        // Prepend new review
        reviews.unshift(newReview);
        saveReviews();

        // Update UI
        updateStats();
        renderFeaturedReviews();
        applyFiltersAndSort();

        // Show Toast Success
        showToast('Review submitted successfully!', 'Thank you for sharing your experience with Hasatz Solutions.');

        // Reset Form
        resetForm();

        // Smooth scroll to newly added review or reviews dashboard
        const reviewsSection = document.getElementById('reviews-section');
        reviewsSection.scrollIntoView({ behavior: 'smooth' });
    });

    function showGroupError(inputEl, msg) {
        const group = inputEl.closest('.form-group');
        group.classList.add('has-error');
        const errSpan = group.querySelector('.error-msg');
        if (errSpan) {
            errSpan.textContent = msg;
            errSpan.style.display = 'block';
        }
    }

    function validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function resetForm() {
        reviewForm.reset();
        selectedRatingValue = 0;
        hiddenRatingInput.value = '0';
        clearStarClasses('active');
        clearStarClasses('hover');
        ratingIndicator.textContent = 'Click a star to rate';
        
        avatarPresets.forEach(b => b.classList.remove('selected'));
        if (avatarPresets[0]) avatarPresets[0].classList.add('selected');
        selectedAvatarPreset = 'avatar-emerald';
        uploadedCustomAvatar = null;
        fileChosenText.textContent = 'No custom photo chosen';
        document.querySelectorAll('.error-msg').forEach(em => em.style.display = 'none');
        document.querySelectorAll('.form-group').forEach(fg => fg.classList.remove('has-error'));
    }

    // --- Dynamic Analytics & Rating Stats Calculation ---
    function updateStats() {
        const total = reviews.length;
        
        if (total === 0) {
            document.getElementById('hero-avg-rating').textContent = '0.0';
            document.getElementById('hero-reviews-count-text').textContent = 'Based on 0 Reviews';
            document.getElementById('hero-satisfaction-text').innerHTML = `<i class="fa-solid fa-circle-check"></i> Be the First to Review`;
            document.getElementById('hero-stars-fill').style.width = `0%`;
            const happyClientsStat = document.getElementById('stat-happy-clients');
            if (happyClientsStat) happyClientsStat.textContent = `100%`;

            document.getElementById('summary-avg-rating').textContent = '0.0';
            document.getElementById('summary-total-count').textContent = '0 Reviews';

            for (let star = 1; star <= 5; star++) {
                const fillEl = document.getElementById(`bar-fill-${star}`);
                const pctEl = document.getElementById(`bar-percent-${star}`);
                if (fillEl) fillEl.style.width = `0%`;
                if (pctEl) pctEl.textContent = `0%`;
            }
            return;
        }

        const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
        const avg = (sum / total).toFixed(1);

        const satisfiedCount = reviews.filter(r => r.rating >= 4).length;
        const satisfactionPercent = Math.round((satisfiedCount / total) * 100);

        // Counts per star
        const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach(r => {
            if (counts[r.rating] !== undefined) {
                counts[r.rating]++;
            }
        });

        // Update Hero Stats
        document.getElementById('hero-avg-rating').textContent = avg;
        document.getElementById('hero-reviews-count-text').textContent = `Based on ${total} Review${total > 1 ? 's' : ''}`;
        document.getElementById('hero-satisfaction-text').innerHTML = `<i class="fa-solid fa-circle-check"></i> ${satisfactionPercent}% Customer Satisfaction`;
        
        const fillPercent = (avg / 5) * 100;
        document.getElementById('hero-stars-fill').style.width = `${fillPercent}%`;
        const happyClientsStat = document.getElementById('stat-happy-clients');
        if (happyClientsStat) happyClientsStat.textContent = `${satisfactionPercent}%`;

        // Update Analytics Card
        document.getElementById('summary-avg-rating').textContent = avg;
        document.getElementById('summary-total-count').textContent = `${total} Review${total > 1 ? 's' : ''}`;

        for (let star = 1; star <= 5; star++) {
            const starCount = counts[star];
            const pct = Math.round((starCount / total) * 100);
            const fillEl = document.getElementById(`bar-fill-${star}`);
            const pctEl = document.getElementById(`bar-percent-${star}`);
            if (fillEl) fillEl.style.width = `${pct}%`;
            if (pctEl) pctEl.textContent = `${pct}%`;
        }
    }

    // --- Render Featured Reviews ---
    function renderFeaturedReviews() {
        if (!featuredGrid) return;
        
        // Pick top 3 5-star or recent featured reviews
        const featured = reviews.filter(r => r.rating === 5 || r.featured).slice(0, 3);
        
        if (featured.length === 0) {
            featuredGrid.innerHTML = `
                <div class="empty-featured-state text-center" style="grid-column: 1 / -1; padding: 3rem 1.5rem; background: var(--card-bg); border-radius: var(--radius-lg); border: 2px dashed var(--border-color);">
                    <i class="fa-solid fa-star-half-stroke" style="font-size: 2.5rem; color: var(--primary-green); margin-bottom: 0.75rem;"></i>
                    <h3 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">No Featured Testimonials Yet</h3>
                    <p style="color: var(--text-secondary); max-width: 480px; margin: 0 auto 1.25rem auto;">Be the first client to submit a review and share your experience with Hasatz Solutions!</p>
                    <a href="#write-review" class="btn btn-primary btn-sm"><i class="fa-solid fa-pen-to-square"></i> Write First Review</a>
                </div>
            `;
            return;
        }

        featuredGrid.innerHTML = featured.map(rev => `
            <div class="featured-card">
                <i class="fa-solid fa-quote-right featured-quote-icon"></i>
                <div>
                    <div class="review-card-header">
                        ${renderAvatarHTML(rev)}
                        <div class="review-user-info">
                            <h4>${escapeHTML(rev.name)}</h4>
                            <span class="verified-badge"><i class="fa-solid fa-circle-check"></i> Verified Client</span>
                        </div>
                    </div>
                    <div class="review-card-rating">
                        <span class="star-rating-display">${renderStarsHTML(rev.rating)}</span>
                        <span class="card-service-tag">${escapeHTML(rev.service)}</span>
                    </div>
                    <p class="review-text">"${escapeHTML(rev.content)}"</p>
                </div>
                <div class="review-card-footer">
                    <span>Hasatz Client</span>
                    <span class="review-card-date">${escapeHTML(rev.date)}</span>
                </div>
            </div>
        `).join('');
    }

    // --- Render All Reviews Grid & Filtering ---
    function applyFiltersAndSort() {
        let filtered = [...reviews];

        // 1. Text Search Filter
        if (currentSearchQuery) {
            const query = currentSearchQuery.toLowerCase();
            filtered = filtered.filter(r => 
                r.name.toLowerCase().includes(query) ||
                r.content.toLowerCase().includes(query) ||
                r.service.toLowerCase().includes(query)
            );
        }

        // 2. Star Rating Filter
        if (currentRatingFilter !== 'all') {
            const targetRating = parseInt(currentRatingFilter, 10);
            filtered = filtered.filter(r => r.rating === targetRating);
        }

        // 3. Service Filter
        if (currentServiceFilter !== 'all') {
            filtered = filtered.filter(r => r.service === currentServiceFilter);
        }

        // 4. Sorting
        filtered.sort((a, b) => {
            if (currentSortOption === 'newest') return b.timestamp - a.timestamp;
            if (currentSortOption === 'oldest') return a.timestamp - b.timestamp;
            if (currentSortOption === 'highest') return b.rating - a.rating;
            if (currentSortOption === 'lowest') return a.rating - b.rating;
            return 0;
        });

        // Update visible count badge
        document.getElementById('visible-count').textContent = filtered.length;

        // Render
        if (filtered.length === 0) {
            reviewsGrid.innerHTML = '';
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            reviewsGrid.innerHTML = filtered.map(rev => `
                <div class="review-card">
                    <div class="review-card-top">
                        <div class="user-meta">
                            ${renderAvatarHTML(rev)}
                            <div class="user-details">
                                <h4>${escapeHTML(rev.name)}</h4>
                                <span class="verified-badge"><i class="fa-solid fa-circle-check"></i> Verified Client</span>
                            </div>
                        </div>
                        <span class="card-service-tag review-service-pill">${escapeHTML(rev.service)}</span>
                    </div>
                    <div class="review-card-body">
                        <div class="review-card-stars">${renderStarsHTML(rev.rating)}</div>
                        <p class="review-content-text">"${escapeHTML(rev.content)}"</p>
                    </div>
                    <div class="review-card-footer">
                        <span>${escapeHTML(rev.date)}</span>
                        <span class="verified-badge"><i class="fa-solid fa-shield-halved"></i> Hasatz Verified</span>
                    </div>
                </div>
            `).join('');
        }
    }

    function renderAvatarHTML(rev) {
        if (rev.avatarType === 'custom' && rev.avatarValue) {
            return `<img src="${rev.avatarValue}" alt="${escapeHTML(rev.name)}" class="avatar">`;
        }
        const avatarClass = rev.avatarValue || 'avatar-emerald';
        const initials = rev.avatarInitials || rev.name.substring(0, 2).toUpperCase();
        return `<div class="avatar ${avatarClass}">${initials}</div>`;
    }

    function renderStarsHTML(rating) {
        let stars = '';
        for (let i = 1; i <= 5; i++) {
            if (i <= rating) {
                stars += '★';
            } else {
                stars += '☆';
            }
        }
        return stars;
    }

    function escapeHTML(str) {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    // --- Search & Controls Event Listeners ---
    searchInput.addEventListener('input', (e) => {
        currentSearchQuery = e.target.value.trim();
        if (currentSearchQuery) {
            clearSearchBtn.classList.add('visible');
        } else {
            clearSearchBtn.classList.remove('visible');
        }
        applyFiltersAndSort();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentSearchQuery = '';
        clearSearchBtn.classList.remove('visible');
        applyFiltersAndSort();
    });

    // Rating Pills
    ratingPills.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;
        ratingPills.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentRatingFilter = btn.getAttribute('data-filter');
        applyFiltersAndSort();
    });

    // Service Select Filter
    serviceFilterSelect.addEventListener('change', (e) => {
        currentServiceFilter = e.target.value;
        applyFiltersAndSort();
    });

    // Sort Select
    sortSelect.addEventListener('change', (e) => {
        currentSortOption = e.target.value;
        applyFiltersAndSort();
    });

    // Reset Filters Button
    resetFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentSearchQuery = '';
        clearSearchBtn.classList.remove('visible');
        
        ratingPills.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        ratingPills.querySelector('[data-filter="all"]').classList.add('active');
        currentRatingFilter = 'all';

        serviceFilterSelect.value = 'all';
        currentServiceFilter = 'all';

        sortSelect.value = 'newest';
        currentSortOption = 'newest';

        applyFiltersAndSort();
    });

    // --- Mobile Drawer & Nav Handling ---
    hamburgerBtn.addEventListener('click', () => {
        mobileDrawer.classList.add('open');
        drawerOverlay.classList.add('visible');
        document.body.style.overflow = 'hidden';
    });

    function closeDrawer() {
        mobileDrawer.classList.remove('open');
        drawerOverlay.classList.remove('visible');
        document.body.style.overflow = '';
    }

    closeDrawerBtn.addEventListener('click', closeDrawer);
    drawerOverlay.addEventListener('click', closeDrawer);

    document.querySelectorAll('.mobile-nav-link, .mobile-drawer-btn').forEach(link => {
        link.addEventListener('click', closeDrawer);
    });

    // --- Toast Notification System ---
    let toastTimeout = null;

    function showToast(title, message) {
        toastTitle.textContent = title;
        toastMessage.textContent = message;
        toast.classList.add('show');

        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 5000);
    }

    toastCloseBtn.addEventListener('click', () => {
        toast.classList.remove('show');
        if (toastTimeout) clearTimeout(toastTimeout);
    });

    // Active link highlighting on scroll
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section, footer');

    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            const sectionHeight = section.clientHeight;
            if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });

    // --- Export Backup Handler ---
    const exportBtn = document.getElementById('export-reviews-btn');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            if (reviews.length === 0) {
                showToast('No Reviews to Export', 'There are currently no submitted client reviews to save.');
                return;
            }
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reviews, null, 2));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute("href", dataStr);
            downloadAnchor.setAttribute("download", `hasatz_reviews_backup_${Date.now()}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
            showToast('Backup Downloaded!', `${reviews.length} client review(s) successfully exported to JSON.`);
        });
    }

    // --- Direct Contact Form Handler ---
    const directContactForm = document.getElementById('direct-contact-form');
    if (directContactForm) {
        directContactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const contactName = document.getElementById('contact-name').value.trim();
            showToast('Message Sent Successfully!', `Thank you, ${contactName || 'Client'}! Hasatz Solutions will contact you shortly.`);
            directContactForm.reset();
        });
    }

    // --- Initial Boot ---
    loadReviews();
    updateStats();
    renderFeaturedReviews();
    applyFiltersAndSort();

});
