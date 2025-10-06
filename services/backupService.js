const Contact = require('../models/contact');
const User = require('../models/user');
const fs = require('fs').promises;
const path = require('path');
const csv = require('csv-writer');

/**
 * Create a backup of all user contacts
 * @param {string} userId - The user ID
 * @param {string} format - Backup format ('json', 'csv', 'vcard')
 * @returns {Object} - Backup data and metadata
 */
async function createBackup(userId, format = 'json') {
    try {
        const user = await User.findById(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Get all user contacts
        const contacts = await Contact.find({
            createdBy: userId,
            isActive: true
        }).lean();

        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `backup-${user.username}-${timestamp}`;

        let backupData;
        let mimeType;
        let fileExtension;

        switch (format.toLowerCase()) {
            case 'csv':
                backupData = await createCSVBackup(contacts);
                mimeType = 'text/csv';
                fileExtension = 'csv';
                break;

            case 'vcard':
                backupData = await createVCardBackup(contacts);
                mimeType = 'text/vcard';
                fileExtension = 'vcf';
                break;

            case 'json':
            default:
                backupData = await createJSONBackup(contacts);
                mimeType = 'application/json';
                fileExtension = 'json';
                break;
        }

        return {
            filename: `${filename}.${fileExtension}`,
            data: backupData,
            mimeType,
            format,
            contactCount: contacts.length,
            createdAt: new Date()
        };
    } catch (error) {
        console.error('Error creating backup:', error);
        throw error;
    }
}

/**
 * Create JSON backup
 * @param {Array} contacts - Array of contact objects
 * @returns {string} - JSON string
 */
async function createJSONBackup(contacts) {
    const backup = {
        metadata: {
            version: '1.0',
            createdAt: new Date(),
            totalContacts: contacts.length
        },
        contacts: contacts.map(contact => ({
            ...contact,
            _id: contact._id.toString(),
            createdBy: contact.createdBy.toString(),
            lastModifiedBy: contact.lastModifiedBy?.toString()
        }))
    };

    return JSON.stringify(backup, null, 2);
}

/**
 * Create CSV backup
 * @param {Array} contacts - Array of contact objects
 * @returns {string} - CSV string
 */
async function createCSVBackup(contacts) {
    if (contacts.length === 0) {
        return 'No contacts found';
    }

    // Define CSV headers based on contact fields
    const headers = [
        { id: 'firstName', title: 'First Name' },
        { id: 'lastName', title: 'Last Name' },
        { id: 'fullName', title: 'Full Name' },
        { id: 'email', title: 'Email' },
        { id: 'phone', title: 'Phone' },
        { id: 'company', title: 'Company' },
        { id: 'jobTitle', title: 'Job Title' },
        { id: 'birthday', title: 'Birthday' },
        { id: 'address', title: 'Address' },
        { id: 'groups', title: 'Groups' },
        { id: 'tags', title: 'Tags' },
        { id: 'notes', title: 'Notes' },
        { id: 'isFavorite', title: 'Favorite' },
        { id: 'isEmergencyContact', title: 'Emergency Contact' },
        { id: 'healthScore', title: 'Health Score' },
        { id: 'createdAt', title: 'Created At' },
        { id: 'lastUpdated', title: 'Last Updated' }
    ];

    // Transform contacts for CSV
    const csvData = contacts.map(contact => ({
        firstName: contact.firstName || '',
        lastName: contact.lastName || '',
        fullName: `${contact.firstName || ''} ${contact.lastName || ''}`.trim(),
        email: contact.email || '',
        phone: contact.phone || '',
        company: contact.company || '',
        jobTitle: contact.jobTitle || '',
        birthday: contact.birthday ? new Date(contact.birthday).toLocaleDateString() : '',
        address: formatAddress(contact.address),
        groups: contact.groups ? contact.groups.join('; ') : '',
        tags: contact.tags ? contact.tags.join('; ') : '',
        notes: contact.notes || '',
        isFavorite: contact.isFavorite ? 'Yes' : 'No',
        isEmergencyContact: contact.isEmergencyContact ? 'Yes' : 'No',
        healthScore: contact.healthScore || 0,
        createdAt: new Date(contact.createdAt).toLocaleDateString(),
        lastUpdated: new Date(contact.updatedAt || contact.createdAt).toLocaleDateString()
    }));

    // Create CSV writer
    const writer = csv.createObjectCsvWriter({
        path: '/tmp/temp.csv', // Temporary file
        header: headers
    });

    // Write to temporary file first
    await writer.writeRecords(csvData);

    // Read the file and return content
    const csvContent = await fs.readFile('/tmp/temp.csv', 'utf8');

    // Clean up temporary file
    await fs.unlink('/tmp/temp.csv');

    return csvContent;
}

/**
 * Create vCard backup
 * @param {Array} contacts - Array of contact objects
 * @returns {string} - vCard format string
 */
async function createVCardBackup(contacts) {
    let vcardData = '';

    contacts.forEach(contact => {
        vcardData += 'BEGIN:VCARD\r\n';
        vcardData += 'VERSION:3.0\r\n';
        vcardData += `FN:${contact.firstName} ${contact.lastName}\r\n`;
        vcardData += `N:${contact.lastName};${contact.firstName};;;\r\n`;

        if (contact.email) {
            vcardData += `EMAIL;TYPE=INTERNET:${contact.email}\r\n`;
        }

        if (contact.phone) {
            vcardData += `TEL;TYPE=CELL:${contact.phone}\r\n`;
        }

        if (contact.company) {
            vcardData += `ORG:${contact.company}\r\n`;
        }

        if (contact.jobTitle) {
            vcardData += `TITLE:${contact.jobTitle}\r\n`;
        }

        if (contact.birthday) {
            vcardData += `BDAY:${new Date(contact.birthday).toISOString().split('T')[0].replace(/-/g, '')}\r\n`;
        }

        if (contact.address) {
            const address = contact.address;
            if (address.street || address.city || address.state || address.zipCode) {
                vcardData += `ADR;TYPE=HOME:;;${address.street || ''};${address.city || ''};${address.state || ''};${address.zipCode || ''};${address.country || ''}\r\n`;
            }
        }

        if (contact.notes) {
            vcardData += `NOTE:${contact.notes.replace(/\n/g, '\\n')}\r\n`;
        }

        vcardData += 'END:VCARD\r\n\r\n';
    });

    return vcardData;
}

/**
 * Import contacts from backup file
 * @param {string} userId - The user ID
 * @param {Buffer|string} fileData - The backup file data
 * @param {string} format - The format ('json', 'csv', 'vcard')
 * @returns {Object} - Import results
 */
async function importBackup(userId, fileData, format = 'json') {
    try {
        let contactsToImport = [];

        switch (format.toLowerCase()) {
            case 'csv':
                contactsToImport = await parseCSVImport(fileData);
                break;

            case 'vcard':
            case 'vcf':
                contactsToImport = await parseVCardImport(fileData);
                break;

            case 'json':
            default:
                contactsToImport = await parseJSONImport(fileData);
                break;
        }

        if (contactsToImport.length === 0) {
            return {
                success: false,
                message: 'No valid contacts found in backup file'
            };
        }

        // Add user ID and save contacts
        const savedContacts = [];
        for (const contactData of contactsToImport) {
            const contact = new Contact({
                ...contactData,
                createdBy: userId,
                lastModifiedBy: userId,
                isActive: true
            });

            const savedContact = await contact.save();
            savedContacts.push(savedContact);
        }

        return {
            success: true,
            importedCount: savedContacts.length,
            message: `Successfully imported ${savedContacts.length} contacts`
        };
    } catch (error) {
        console.error('Error importing backup:', error);
        return {
            success: false,
            message: 'Error importing backup file'
        };
    }
}

/**
 * Parse JSON import data
 * @param {string} jsonData - JSON string
 * @returns {Array} - Array of contact objects
 */
async function parseJSONImport(jsonData) {
    try {
        const data = JSON.parse(jsonData);

        if (data.contacts && Array.isArray(data.contacts)) {
            return data.contacts;
        } else if (Array.isArray(data)) {
            return data;
        }

        return [];
    } catch (error) {
        console.error('Error parsing JSON import:', error);
        return [];
    }
}

/**
 * Parse CSV import data (simplified implementation)
 * @param {string} csvData - CSV string
 * @returns {Array} - Array of contact objects
 */
async function parseCSVImport(csvData) {
    try {
        const lines = csvData.split('\n');
        if (lines.length < 2) return [];

        // Simple CSV parser (in production, use a proper CSV parser)
        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const contacts = [];

        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
            if (values.length < 2 || !values[0]) continue; // Skip empty lines

            const contact = {};
            headers.forEach((header, index) => {
                if (values[index]) {
                    contact[header.toLowerCase().replace(' ', '')] = values[index];
                }
            });

            contacts.push(contact);
        }

        return contacts;
    } catch (error) {
        console.error('Error parsing CSV import:', error);
        return [];
    }
}

/**
 * Parse vCard import data
 * @param {string} vcardData - vCard string
 * @returns {Array} - Array of contact objects
 */
async function parseVCardImport(vcardData) {
    try {
        const contacts = [];
        const vcards = vcardData.split('END:VCARD').filter(v => v.trim());

        vcards.forEach(vcard => {
            const contact = {};
            const lines = vcard.split('\n');

            lines.forEach(line => {
                line = line.trim();
                if (!line || !line.includes(':')) return;

                const [property, value] = line.split(':');
                const propertyName = property.split(';')[0];

                switch (propertyName) {
                    case 'FN':
                        const nameParts = value.split(' ');
                        contact.firstName = nameParts[0] || '';
                        contact.lastName = nameParts.slice(1).join(' ') || '';
                        break;
                    case 'N':
                        const nParts = value.split(';');
                        contact.lastName = nParts[0] || '';
                        contact.firstName = nParts[1] || '';
                        break;
                    case 'EMAIL':
                        contact.email = value;
                        break;
                    case 'TEL':
                        contact.phone = value;
                        break;
                    case 'ORG':
                        contact.company = value;
                        break;
                    case 'TITLE':
                        contact.jobTitle = value;
                        break;
                    case 'BDAY':
                        contact.birthday = new Date(value.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3'));
                        break;
                    case 'ADR':
                        const adrParts = value.split(';');
                        contact.address = {
                            street: adrParts[2] || '',
                            city: adrParts[3] || '',
                            state: adrParts[4] || '',
                            zipCode: adrParts[5] || '',
                            country: adrParts[6] || ''
                        };
                        break;
                    case 'NOTE':
                        contact.notes = value.replace(/\\n/g, '\n');
                        break;
                }
            });

            if (contact.firstName || contact.lastName) {
                contacts.push(contact);
            }
        });

        return contacts;
    } catch (error) {
        console.error('Error parsing vCard import:', error);
        return [];
    }
}

/**
 * Format address for CSV export
 * @param {Object} address - Address object
 * @returns {string} - Formatted address string
 */
function formatAddress(address) {
    if (!address) return '';

    const parts = [
        address.street,
        address.city,
        address.state,
        address.zipCode,
        address.country
    ].filter(Boolean);

    return parts.join(', ');
}

/**
 * Get available backup formats
 * @returns {Array} - Array of format objects
 */
function getAvailableFormats() {
    return [
        { value: 'json', label: 'JSON', description: 'JavaScript Object Notation' },
        { value: 'csv', label: 'CSV', description: 'Comma Separated Values' },
        { value: 'vcard', label: 'vCard', description: 'Electronic Business Card' }
    ];
}

module.exports = {
    createBackup,
    importBackup,
    getAvailableFormats,
    createJSONBackup,
    createCSVBackup,
    createVCardBackup,
    parseJSONImport,
    parseCSVImport,
    parseVCardImport
};