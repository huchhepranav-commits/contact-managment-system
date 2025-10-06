// Global Contact Manager JavaScript

// Global search functionality
let searchTimeout;
let fuseInstance;

document.addEventListener('DOMContentLoaded', function() {
    initializeGlobalSearch();
    initializeFormEnhancements();
    initializeNotifications();
});

// Initialize global search with Fuse.js
async function initializeGlobalSearch() {
    const searchInput = document.getElementById('globalSearch');
    const searchResults = document.getElementById('searchResults');
    
    if (!searchInput || !searchResults) return;
    
    // Fetch all contacts for search
    try {
        const response = await fetch('/api/contacts/search?q=');
        const contacts = await response.json();
        
        // Initialize Fuse.js
        const fuseOptions = {
            keys: [
                { name: 'firstName', weight: 0.3 },
                { name: 'lastName', weight: 0.3 },
                { name: 'phoneNumbers.number', weight: 0.2 },
                { name: 'emails.address', weight: 0.2 }
            ],
            threshold: 0.4,
            includeScore: true,
            minMatchCharLength: 2
        };
        
        fuseInstance = new Fuse(contacts, fuseOptions);
        
        // Add search event listener
        searchInput.addEventListener('input', handleGlobalSearch);
        
        // Hide results when clicking outside
        document.addEventListener('click', function(e) {
            if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
                searchResults.classList.add('hidden');
            }
        });
        
    } catch (error) {
        console.error('Failed to initialize search:', error);
    }
}

// Handle global search
function handleGlobalSearch(e) {
    const query = e.target.value.trim();
    const searchResults = document.getElementById('searchResults');
    
    clearTimeout(searchTimeout);
    
    if (query.length < 2) {
        searchResults.classList.add('hidden');
        return;
    }
    
    searchTimeout = setTimeout(() => {
        if (fuseInstance) {
            const results = fuseInstance.search(query);
            displaySearchResults(results.slice(0, 5)); // Show top 5 results
        }
    }, 300);
}

// Display search results
function displaySearchResults(results) {
    const searchResults = document.getElementById('searchResults');
    
    if (results.length === 0) {
        searchResults.innerHTML = `
            <div class="p-4 text-center text-gray-500">
                <i class="fas fa-search mb-2"></i>
                <p>No contacts found</p>
            </div>
        `;
    } else {
        searchResults.innerHTML = results.map(result => {
            const contact = result.item;
            const primaryPhone = contact.phoneNumbers && contact.phoneNumbers[0] ? contact.phoneNumbers[0].number : '';
            const primaryEmail = contact.emails && contact.emails[0] ? contact.emails[0].address : '';
            
            return `
                <div class="p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0">
                    <a href="/contacts/${contact._id}" class="block">
                        <div class="flex items-center space-x-3">
                            ${contact.profilePhoto && contact.profilePhoto.filename ? 
                                `<img src="/uploads/${contact.profilePhoto.filename}" alt="${contact.firstName} ${contact.lastName}" class="w-8 h-8 rounded-full object-cover">` :
                                `<div class="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                                    <span class="text-primary-600 font-semibold text-xs">${contact.firstName.charAt(0)}${contact.lastName.charAt(0)}</span>
                                </div>`
                            }
                            <div class="flex-1 min-w-0">
                                <p class="text-sm font-medium text-gray-900 truncate">
                                    ${contact.firstName} ${contact.lastName}
                                </p>
                                <p class="text-xs text-gray-500 truncate">
                                    ${primaryPhone || primaryEmail || 'No contact info'}
                                </p>
                            </div>
                        </div>
                    </a>
                </div>
            `;
        }).join('');
    }
    
    searchResults.classList.remove('hidden');
}

// Initialize form enhancements
function initializeFormEnhancements() {
    // Auto-format phone numbers
    const phoneInputs = document.querySelectorAll('input[type="tel"]');
    phoneInputs.forEach(input => {
        input.addEventListener('input', formatPhoneNumber);
    });
    
    // Auto-validate emails
    const emailInputs = document.querySelectorAll('input[type="email"]');
    emailInputs.forEach(input => {
        input.addEventListener('blur', validateEmail);
    });
    
    // Enhanced file upload preview
    const fileInputs = document.querySelectorAll('input[type="file"]');
    fileInputs.forEach(input => {
        input.addEventListener('change', handleFilePreview);
    });
    
    // Form auto-save (draft functionality)
    const forms = document.querySelectorAll('form[data-autosave]');
    forms.forEach(form => {
        initializeAutoSave(form);
    });
}

// Format phone number input
function formatPhoneNumber(e) {
    let value = e.target.value.replace(/\D/g, '');
    
    if (value.length >= 10) {
        value = value.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3');
    } else if (value.length >= 6) {
        value = value.replace(/(\d{3})(\d{3})/, '($1) $2-');
    } else if (value.length >= 3) {
        value = value.replace(/(\d{3})/, '($1) ');
    }
    
    e.target.value = value;
}

// Validate email
function validateEmail(e) {
    const email = e.target.value;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (email && !emailRegex.test(email)) {
        e.target.classList.add('border-red-300', 'focus:border-red-500', 'focus:ring-red-500');
        e.target.classList.remove('border-gray-300', 'focus:border-primary-500', 'focus:ring-primary-500');
        
        // Show error message
        let errorMsg = e.target.parentNode.querySelector('.email-error');
        if (!errorMsg) {
            errorMsg = document.createElement('p');
            errorMsg.className = 'email-error text-xs text-red-600 mt-1';
            e.target.parentNode.appendChild(errorMsg);
        }
        errorMsg.textContent = 'Please enter a valid email address';
    } else {
        e.target.classList.remove('border-red-300', 'focus:border-red-500', 'focus:ring-red-500');
        e.target.classList.add('border-gray-300', 'focus:border-primary-500', 'focus:ring-primary-500');
        
        // Remove error message
        const errorMsg = e.target.parentNode.querySelector('.email-error');
        if (errorMsg) {
            errorMsg.remove();
        }
    }
}

// Handle file preview
function handleFilePreview(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        e.target.value = '';
        return;
    }
    
    // Preview image files
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('photoPreview');
            if (preview) {
                preview.innerHTML = `<img src="${e.target.result}" alt="Preview" class="w-20 h-20 rounded-full object-cover border-2 border-gray-200">`;
            }
        };
        reader.readAsDataURL(file);
    }
}

// Initialize auto-save functionality
function initializeAutoSave(form) {
    const formId = form.id || 'form-' + Date.now();
    const saveKey = 'contact-form-draft-' + formId;
    
    // Load saved draft
    const savedData = localStorage.getItem(saveKey);
    if (savedData) {
        try {
            const data = JSON.parse(savedData);
            Object.keys(data).forEach(key => {
                const input = form.querySelector(`[name="${key}"]`);
                if (input && input.type !== 'file') {
                    input.value = data[key];
                }
            });
        } catch (error) {
            console.error('Failed to load draft:', error);
        }
    }
    
    // Save draft on input
    form.addEventListener('input', debounce(() => {
        const formData = new FormData(form);
        const data = {};
        for (let [key, value] of formData.entries()) {
            if (key !== 'profilePhoto') { // Don't save file inputs
                data[key] = value;
            }
        }
        localStorage.setItem(saveKey, JSON.stringify(data));
    }, 1000));
    
    // Clear draft on successful submit
    form.addEventListener('submit', () => {
        localStorage.removeItem(saveKey);
    });
}

// Initialize notifications
function initializeNotifications() {
    // Check for birthday notifications
    checkBirthdayNotifications();
    
    // Check for reminder notifications
    checkReminderNotifications();
    
    // Set up periodic checks
    setInterval(checkBirthdayNotifications, 60000); // Check every minute
    setInterval(checkReminderNotifications, 60000);
}

// Check for birthday notifications
async function checkBirthdayNotifications() {
    try {
        const response = await fetch('/api/contacts/birthdays/today');
        if (response.ok) {
            const birthdays = await response.json();
            if (birthdays.length > 0) {
                showNotification(
                    'Birthday Reminder',
                    `${birthdays.length} contact(s) have birthdays today!`,
                    'birthday'
                );
            }
        }
    } catch (error) {
        console.error('Failed to check birthdays:', error);
    }
}

// Check for reminder notifications
async function checkReminderNotifications() {
    try {
        const response = await fetch('/api/contacts/reminders/due');
        if (response.ok) {
            const reminders = await response.json();
            reminders.forEach(reminder => {
                showNotification(
                    'Reminder',
                    reminder.message,
                    'reminder'
                );
            });
        }
    } catch (error) {
        console.error('Failed to check reminders:', error);
    }
}

// Show notification
function showNotification(title, message, type = 'info') {
    // Check if browser supports notifications
    if ('Notification' in window) {
        if (Notification.permission === 'granted') {
            const notification = new Notification(title, {
                body: message,
                icon: '/favicon.ico',
                tag: type
            });
            
            notification.onclick = function() {
                window.focus();
                if (type === 'birthday') {
                    window.location.href = '/contacts?favorites=true';
                }
                notification.close();
            };
        } else if (Notification.permission !== 'denied') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    showNotification(title, message, type);
                }
            });
        }
    }
    
    // Fallback: show in-app notification
    showInAppNotification(title, message, type);
}

// Show in-app notification
function showInAppNotification(title, message, type) {
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 z-50 max-w-sm w-full bg-white border border-gray-200 rounded-lg shadow-lg p-4 transform transition-transform duration-300 translate-x-full`;
    
    const iconClass = type === 'birthday' ? 'fa-birthday-cake text-yellow-500' : 
                     type === 'reminder' ? 'fa-bell text-blue-500' : 
                     'fa-info-circle text-gray-500';
    
    notification.innerHTML = `
        <div class="flex items-start">
            <div class="flex-shrink-0">
                <i class="fas ${iconClass}"></i>
            </div>
            <div class="ml-3 w-0 flex-1">
                <p class="text-sm font-medium text-gray-900">${title}</p>
                <p class="text-sm text-gray-500">${message}</p>
            </div>
            <div class="ml-4 flex-shrink-0 flex">
                <button onclick="this.parentElement.parentElement.parentElement.remove()" 
                        class="text-gray-400 hover:text-gray-600">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
    }, 100);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        notification.classList.add('translate-x-full');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }, 5000);
}

// Utility functions
function debounce(func, wait) {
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

function showLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
    }
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.add('hidden');
        overlay.classList.remove('flex');
    }
}

// Export functions for global use
window.ContactManager = {
    showLoading,
    hideLoading,
    showNotification,
    debounce
};

// AI Insights functionality (placeholder for future implementation)
class AIInsights {
    static async generateInsights(contactId) {
        try {
            const response = await fetch(`/api/contacts/${contactId}/ai-insights`);
            if (response.ok) {
                const insights = await response.json();
                return insights;
            }
        } catch (error) {
            console.error('Failed to generate AI insights:', error);
        }
        return null;
    }
    
    static async detectDuplicates() {
        try {
            const response = await fetch('/api/contacts/duplicates');
            if (response.ok) {
                const duplicates = await response.json();
                return duplicates;
            }
        } catch (error) {
            console.error('Failed to detect duplicates:', error);
        }
        return [];
    }
    
    static async predictSpam(phoneNumber) {
        try {
            const response = await fetch('/api/contacts/spam-prediction', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ phoneNumber })
            });
            if (response.ok) {
                const prediction = await response.json();
                return prediction;
            }
        } catch (error) {
            console.error('Failed to predict spam:', error);
        }
        return { isSpam: false, confidence: 0 };
    }
}

// Export AI Insights
window.AIInsights = AIInsights;