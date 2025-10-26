// src/app.js

// Define the HTML for the "No Results" card. 
// Note: It's wrapped in 'finder-card' to match existing CSS, but lacks the image area.
const NO_RESULTS_HTML = `
    <div class="finder-card-slide centered">
        <div class="finder-card no-results-card" role="status" aria-live="polite">
            <div class="card-image-placeholder" aria-hidden="true">
                <svg width="80" height="80" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </div>

            <div class="card-content">
                <h2 class="card-title">No Rooms Found</h2>
                <p class="card-description">
                    Try adjusting your search filters. We couldn't find any rooms matching
                    <strong class="no-results-query">"{{query}}"</strong>.
                </p>

                <div class="cta-group-wrapper">
                    <div class="cta-group">
                        <button class="reset-filter-btn">Clear Filter</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
`;

// ------------- CACHE DOM -------------
const track = document.getElementById('carousel-track');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const container = document.getElementById('carousel-container');
const searchInput = document.getElementById('search-input'); 

let cardTemplate = null;
let cards = [];
let filteredCards = []; 

// ------------- UTILS -------------
function fillTemplate(tpl, data) {
    return tpl
      .replace(/{{title}}/g, data.title)
      .replace(/{{price}}/g, data.price)
      .replace(/{{currency}}/g, data.currency)
      .replace(/{{description}}/g, data.description)
      .replace(/{{imageUrl}}/g, data.imageUrl)
      .replace(/{{renterName}}/g, data.renter.name)
      .replace(/{{renterAvatar}}/g, data.renter.avatar)
      .replace(/{{whatsappLink}}/g, data.whatsappLink)
      .replace(/{{mapsLink}}/g, data.mapsLink)
      .replace(/{{tags}}/g, data.tags.map(t=>`<span class="tag">${t}</span>`).join(''));
}

// ------------- RENDER -------------
async function loadCardTemplate() {
    if (!cardTemplate) {
        // NOTE: This assumes you have a src/card.html file with the template structure
        const res = await fetch('./src/card.html'); 
        cardTemplate = await res.text();
    }
}

function renderCards(cardData) {
    track.innerHTML = ''; // Clear existing cards
    
    if (cardData.length > 0) {
        // RENDER ACTUAL CARDS
        cardData.forEach(d => track.insertAdjacentHTML('beforeend', fillTemplate(cardTemplate, d)));
        filteredCards = cardData;
        
    } else {
        // RENDER NO RESULTS CARD
        filteredCards = [{}]; 
        
        // Populate the query placeholder
        const currentQuery = searchInput.value.trim() || 'your query'; 
        let message = NO_RESULTS_HTML.replace('{{query}}', currentQuery);
        track.insertAdjacentHTML('beforeend', message);
    }
    
    // Reset carousel position
    moveToSlide(0); 
    
    // Attach event listener to the "Clear Filter" button
    const resetBtn = track.querySelector('.reset-filter-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            searchInput.value = ''; // Clear the input
            filterCards(); // Re-run the filter logic
        });
    }
}

// ------------- FILTER LOGIC -------------
function filterCards() {
    const query = searchInput.value.toLowerCase().trim();

    if (query === '') {
        renderCards(cards);
        return;
    }

    const matchedCards = cards.filter(card => {
        // Check card title, renter name, and tags
        const titleMatch = card.title.toLowerCase().includes(query);
        const nameMatch = card.renter.name.toLowerCase().includes(query);
        const tagMatch = card.tags.some(tag => tag.toLowerCase().includes(query));

        return titleMatch || nameMatch || tagMatch;
    });

    renderCards(matchedCards);
}

// ------------- CAROUSEL (Updated to use filteredCards) -------------
let currentIndex = 0;
function moveToSlide(index) {
    const len = filteredCards.length > 0 ? filteredCards.length : 1; 
    const n = (index + len) % len;
    
    track.style.transform = `translateX(-${n * 100}%)`;
    currentIndex = n;
    
    // Disable buttons if there's only one card (real or no-results)
    const disable = filteredCards.length <= 1;
    prevBtn.disabled = disable;
    nextBtn.disabled = disable;
}

// ------------- EVENTS -------------
prevBtn.addEventListener('click', () => {
    if (filteredCards.length > 0) moveToSlide(currentIndex - 1);
});
nextBtn.addEventListener('click', () => {
    if (filteredCards.length > 0) moveToSlide(currentIndex + 1);
});

// Listen for input changes to filter cards
searchInput.addEventListener('input', filterCards);

// swipe (Updated to use filteredCards for boundary check)
let touchStartX = 0;
container.addEventListener('touchstart', e => {
    if (filteredCards.length > 1) touchStartX = e.changedTouches[0].screenX;
});
container.addEventListener('touchend', e => {
    if (filteredCards.length > 1) {
        const delta = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(delta) > 50) moveToSlide(currentIndex + (delta < 0 ? 1 : -1));
    }
});

// ------------- INIT -------------
async function init() {
    // NOTE: This assumes you have a cards.json file with your room data
    const res = await fetch('./cards.json'); 
    cards = await res.json();

    await loadCardTemplate();
    
    renderCards(cards); // Initially render all cards
}

init();