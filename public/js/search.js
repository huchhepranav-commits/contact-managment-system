// Search functionality with Fuse.js
class ContactSearch {
    constructor() {
        this.searchInput = document.getElementById('searchInput');
        this.searchResults = document.getElementById('searchResults');
        this.contacts = [];
        this.fuse = null;
        
        this.init();
    }
    
    async init() {
        if (!this.searchInput || !this.searchResults) return;
        
        // Load contacts for search
        await this.loadContacts();
        
        // Setup search event listeners
        this.searchInput.addEventListener('input', this.debounce(this.handleSearch.bind(this), 300));
        this.searchInput.addEventListener('focus', this.handleFocus.bind(this));
        
        // Close results when clicking outside
        document.addEventListener('click', this.handleClickOutside.bind(this));
    }
    
    async loadContacts() {
        try {
            const response = await fetch('/search?q=');
            this.contacts = await response.json();
            
            // Initialize Fuse.js
            this.fuse = new Fuse(this.contacts, {
                keys: ['firstName', 'lastName', 'email', 'company'],
                threshold: 0.3,
                includeScore: true
            });
        } catch (error) {
            console.error('Error loading contacts:', error);
        }
    }
    
    handleSearch(event) {
        const query = event.target.value.trim();
        
        if (query.length < 2) {
            this.hideResults();
            return;
        }
        
        if (!this.fuse) {
            this.showNoResults();
            return;
        }
        
        const results = this.fuse.search(query);
        this.displayResults(results.slice(0, 5)); // Show top 5 results
    }
    
    handleFocus(event) {
        const query = event.target.value.trim();
        if (query.length >= 2 && this.searchResults.children.length > 0) {
            this.showResults();
        }
    }
    
    handleClickOutside(event) {
        if (!this.searchInput.contains(event.target) && !this.searchResults.contains(event.target)) {
            this.hideResults();
        }
    }
    
    displayResults(results) {
        if (results.length === 0) {
            this.showNoResults();
            return;
        }
        
        this.searchResults.innerHTML = results.map(contact => `
            <div class="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0" 
                 onclick="window.location.href='/contacts/${contact.item._id}'">
                <div class="flex items-center space-x-3">
                    <div class="flex-shrink-0">
                        ${contact.item.profilePhoto ? 
                            `<img src="${contact.item.profilePhoto}" alt="${contact.item.firstName} ${contact.item.lastName}" class="h-8 w-8 rounded-full object-cover">` :
                            `<div class="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                                <i class="fas fa-user text-gray-600 text-xs"></i>
                            </div>`
                        }
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-sm font-medium text-gray-900 truncate">
                            ${contact.item.firstName} ${contact.item.lastName}
                        </p>
                        <p class="text-xs text-gray-500 truncate">${contact.item.email}</p>
                        ${contact.item.company ? `<p class="text-xs text-gray-400 truncate">${contact.item.company}</p>` : ''}
                    </div>
                    <div class="flex-shrink-0">
                        ${contact.item.isFavorite ? '<i class="fas fa-star text-yellow-500 text-xs"></i>' : ''}
                        ${contact.item.isVerified ? '<i class="fas fa-check-circle text-green-500 text-xs"></i>' : ''}
                    </div>
                </div>
            </div>
        `).join('');
        
        this.showResults();
    }
    
    showNoResults() {
        this.searchResults.innerHTML = `
            <div class="p-3 text-center text-gray-500">
                <i class="fas fa-search text-2xl mb-2"></i>
                <p class="text-sm">No contacts found</p>
            </div>
        `;
        this.showResults();
    }
    
    showResults() {
        this.searchResults.classList.remove('hidden');
    }
    
    hideResults() {
        this.searchResults.classList.add('hidden');
    }
    
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize search when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ContactSearch();
});