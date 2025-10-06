const Contact = require('../models/contact');

/**
 * Detect duplicate contacts based on similar information
 * @param {string} userId - The user ID to search within
 * @returns {Array} - Array of duplicate contact pairs
 */
async function detectDuplicates(userId) {
    try {
        const contacts = await Contact.find({
            createdBy: userId,
            isActive: true
        }).lean();

        const duplicates = [];

        for (let i = 0; i < contacts.length; i++) {
            for (let j = i + 1; j < contacts.length; j++) {
                const contact1 = contacts[i];
                const contact2 = contacts[j];

                const similarity = calculateSimilarity(contact1, contact2);

                if (similarity >= 0.7) { // 70% similarity threshold
                    duplicates.push({
                        contact1: {
                            id: contact1._id,
                            name: contact1.fullName,
                            email: contact1.email,
                            phone: contact1.phone
                        },
                        contact2: {
                            id: contact2._id,
                            name: contact2.fullName,
                            email: contact2.email,
                            phone: contact2.phone
                        },
                        similarity: Math.round(similarity * 100)
                    });
                }
            }
        }

        return duplicates;
    } catch (error) {
        console.error('Error detecting duplicates:', error);
        return [];
    }
}

/**
 * Calculate similarity score between two contacts
 * @param {Object} contact1 - First contact object
 * @param {Object} contact2 - Second contact object
 * @returns {number} - Similarity score between 0 and 1
 */
function calculateSimilarity(contact1, contact2) {
    let score = 0;
    let factors = 0;

    // Compare emails (high weight)
    if (contact1.email && contact2.email) {
        const emailSimilarity = stringSimilarity(contact1.email, contact2.email);
        if (emailSimilarity > 0.8) {
            score += emailSimilarity * 0.4;
            factors += 0.4;
        }
    }

    // Compare phone numbers (high weight)
    if (contact1.phone && contact2.phone) {
        const phoneSimilarity = stringSimilarity(contact1.phone, contact2.phone);
        if (phoneSimilarity > 0.8) {
            score += phoneSimilarity * 0.3;
            factors += 0.3;
        }
    }

    // Compare names (medium weight)
    if (contact1.firstName && contact2.firstName) {
        const firstNameSimilarity = stringSimilarity(contact1.firstName, contact2.firstName);
        if (firstNameSimilarity > 0.7) {
            score += firstNameSimilarity * 0.15;
            factors += 0.15;
        }
    }

    if (contact1.lastName && contact2.lastName) {
        const lastNameSimilarity = stringSimilarity(contact1.lastName, contact2.lastName);
        if (lastNameSimilarity > 0.7) {
            score += lastNameSimilarity * 0.15;
            factors += 0.15;
        }
    }

    // Return average score
    return factors > 0 ? score / factors : 0;
}

/**
 * Calculate string similarity using Levenshtein distance
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} - Similarity score between 0 and 1
 */
function stringSimilarity(str1, str2) {
    if (!str1 || !str2) return 0;

    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    const distance = levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
}

/**
 * Calculate Levenshtein distance between two strings
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} - Edit distance
 */
function levenshteinDistance(str1, str2) {
    const matrix = [];

    for (let i = 0; i <= str2.length; i++) {
        matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
        for (let j = 1; j <= str1.length; j++) {
            if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }

    return matrix[str2.length][str1.length];
}

/**
 * Generate AI insights for a contact
 * @param {Object} contact - The contact object
 * @param {string} userId - The user ID
 * @returns {Object} - Insights object
 */
async function generateInsights(contact, userId) {
    try {
        const insights = {
            duplicateContacts: [],
            suggestedFavorites: false,
            usageTrends: {
                engagementScore: 50
            }
        };

        // Find potential duplicates
        const duplicates = await detectDuplicates(userId);
        const contactDuplicates = duplicates.filter(
            d => d.contact1.id === contact._id.toString() || d.contact2.id === contact._id.toString()
        );

        insights.duplicateContacts = contactDuplicates.map(d => ({
            contactId: d.contact1.id === contact._id.toString() ? d.contact2.id : d.contact1.id,
            similarityScore: d.similarity
        }));

        // Suggest as favorite if it's a business contact or has high engagement
        if (contact.groups && (contact.groups.includes('Business') || contact.groups.includes('VIP'))) {
            insights.suggestedFavorites = true;
        }

        // Calculate engagement score based on various factors
        let engagementScore = 50; // Base score

        if (contact.isFavorite) engagementScore += 20;
        if (contact.groups && contact.groups.includes('Emergency')) engagementScore += 15;
        if (contact.groups && contact.groups.includes('Family')) engagementScore += 10;
        if (contact.isVerified) engagementScore += 10;
        if (contact.notes) engagementScore += 5;

        insights.usageTrends.engagementScore = Math.min(engagementScore, 100);

        return insights;
    } catch (error) {
        console.error('Error generating insights:', error);
        return {
            duplicateContacts: [],
            suggestedFavorites: false,
            usageTrends: { engagementScore: 50 }
        };
    }
}

/**
 * Get contact recommendations based on user behavior
 * @param {string} userId - The user ID
 * @returns {Array} - Array of recommended actions
 */
async function getRecommendations(userId) {
    try {
        const recommendations = [];

        // Get user's contacts
        const contacts = await Contact.find({
            createdBy: userId,
            isActive: true
        });

        // Recommend adding birthdays for contacts without them
        const contactsWithoutBirthday = contacts.filter(c => !c.birthday);
        if (contactsWithoutBirthday.length > 0) {
            recommendations.push({
                type: 'birthday',
                message: `Add birthdays for ${contactsWithoutBirthday.length} contacts to get reminders`,
                priority: 'medium'
            });
        }

        // Recommend organizing contacts into groups
        const ungroupedContacts = contacts.filter(c => !c.groups || c.groups.length === 0);
        if (ungroupedContacts.length > 5) {
            recommendations.push({
                type: 'groups',
                message: `Organize ${ungroupedContacts.length} ungrouped contacts into categories`,
                priority: 'high'
            });
        }

        // Recommend cleaning up low-health-score contacts
        const lowHealthContacts = contacts.filter(c => c.healthScore < 40);
        if (lowHealthContacts.length > 0) {
            recommendations.push({
                type: 'cleanup',
                message: `${lowHealthContacts.length} contacts have low health scores - consider updating or removing`,
                priority: 'low'
            });
        }

        return recommendations;
    } catch (error) {
        console.error('Error getting recommendations:', error);
        return [];
    }
}

module.exports = {
    detectDuplicates,
    generateInsights,
    getRecommendations,
    calculateSimilarity
};