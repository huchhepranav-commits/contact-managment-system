const crypto = require('crypto');

// Encryption configuration
const algorithm = 'aes-256-gcm';
const secretKey = process.env.ENCRYPTION_KEY || 'your-32-character-secret-key-here';

/**
 * Encrypt a field value
 * @param {string} text - The text to encrypt
 * @returns {string} - The encrypted text
 */
function encryptField(text) {
    if (!text) return text;

    try {
        // Generate a random IV for each encryption
        const iv = crypto.randomBytes(16);

        // Create cipher
        const cipher = crypto.createCipher(algorithm, secretKey);

        // Encrypt the text
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');

        // Get auth tag
        const authTag = cipher.getAuthTag();

        // Combine IV, auth tag, and encrypted data
        const result = iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;

        return result;
    } catch (error) {
        console.error('Encryption error:', error);
        return text; // Return original text if encryption fails
    }
}

/**
 * Decrypt a field value
 * @param {string} encryptedText - The encrypted text to decrypt
 * @returns {string} - The decrypted text
 */
function decryptField(encryptedText) {
    if (!encryptedText || !encryptedText.includes(':')) {
        return encryptedText;
    }

    try {
        // Split the encrypted data
        const parts = encryptedText.split(':');
        const iv = Buffer.from(parts[0], 'hex');
        const authTag = Buffer.from(parts[1], 'hex');
        const encrypted = parts[2];

        // Create decipher
        const decipher = crypto.createDecipher(algorithm, secretKey);
        decipher.setAuthTag(authTag);

        // Decrypt the text
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    } catch (error) {
        console.error('Decryption error:', error);
        return encryptedText; // Return original text if decryption fails
    }
}

/**
 * Generate a secure encryption key
 * @returns {string} - A 32-character hex string
 */
function generateEncryptionKey() {
    return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash sensitive data for comparison (one-way)
 * @param {string} data - The data to hash
 * @returns {string} - The hashed data
 */
function hashSensitiveData(data) {
    if (!data) return data;

    return crypto.createHash('sha256').update(data + secretKey).digest('hex');
}

module.exports = {
    encryptField,
    decryptField,
    generateEncryptionKey,
    hashSensitiveData
};