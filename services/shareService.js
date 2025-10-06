const Contact = require('../models/contact');
const crypto = require('crypto');

/**
 * Create a secure share token for a contact
 * @param {string} contactId - The contact ID
 * @param {number} expirationHours - Hours until expiration (default: 24)
 * @returns {string} - The share token
 */
async function createShareToken(contactId, expirationHours = 24) {
    try {
        const contact = await Contact.findById(contactId);
        if (!contact) {
            throw new Error('Contact not found');
        }

        // Generate secure token
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + (expirationHours * 60 * 60 * 1000));

        // Add share token to contact
        contact.shareTokens.push({
            token,
            expiresAt,
            createdAt: new Date()
        });

        await contact.save();

        return token;
    } catch (error) {
        console.error('Error creating share token:', error);
        throw error;
    }
}

/**
 * Get contact by share token
 * @param {string} token - The share token
 * @returns {Object|null} - The contact object or null
 */
async function getContactByShareToken(token) {
    try {
        const contact = await Contact.findOne({
            'shareTokens.token': token,
            'shareTokens.expiresAt': { $gt: new Date() },
            isActive: true
        });

        if (!contact) {
            return null;
        }

        // Remove the used token for security
        contact.shareTokens = contact.shareTokens.filter(
            shareToken => shareToken.token !== token
        );
        await contact.save();

        return contact;
    } catch (error) {
        console.error('Error getting contact by share token:', error);
        return null;
    }
}

/**
 * Clean up expired share tokens
 */
async function cleanupExpiredShares() {
    try {
        const result = await Contact.updateMany(
            {
                'shareTokens.expiresAt': { $lt: new Date() }
            },
            {
                $pull: {
                    shareTokens: { expiresAt: { $lt: new Date() } }
                }
            }
        );

        console.log(`🧹 Cleaned up ${result.modifiedCount} contacts' expired share tokens`);
    } catch (error) {
        console.error('Error cleaning up expired shares:', error);
    }
}

/**
 * Generate shareable link
 * @param {string} contactId - The contact ID
 * @param {number} expirationHours - Hours until expiration
 * @returns {string} - The shareable link
 */
function generateShareableLink(contactId, expirationHours = 24) {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/shared/${contactId}`;
}

/**
 * Validate share token and return contact
 * @param {string} token - The share token
 * @returns {Object} - Object with valid status and contact data
 */
async function validateShareToken(token) {
    try {
        const contact = await getContactByShareToken(token);

        if (!contact) {
            return {
                valid: false,
                message: 'Invalid or expired share token'
            };
        }

        return {
            valid: true,
            contact: {
                id: contact._id,
                firstName: contact.firstName,
                lastName: contact.lastName,
                fullName: contact.fullName,
                company: contact.company,
                jobTitle: contact.jobTitle,
                email: contact.email,
                phone: contact.phone,
                notes: contact.notes
            }
        };
    } catch (error) {
        console.error('Error validating share token:', error);
        return {
            valid: false,
            message: 'Error validating share token'
        };
    }
}

module.exports = {
    createShareToken,
    getContactByShareToken,
    cleanupExpiredShares,
    generateShareableLink,
    validateShareToken
};