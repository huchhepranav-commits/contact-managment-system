const Contact = require('../models/contact');
const User = require('../models/user');
const nodemailer = require('nodemailer');

/**
 * Send birthday reminders to users
 */
async function sendBirthdayReminders() {
    try {
        const today = new Date();
        const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

        // Find contacts with birthdays today
        const birthdayContacts = await Contact.find({
            birthday: {
                $gte: startOfDay,
                $lt: endOfDay
            },
            isActive: true
        }).populate('createdBy');

        if (birthdayContacts.length === 0) {
            console.log('🎂 No birthdays today');
            return;
        }

        // Group contacts by user
        const userBirthdays = {};
        birthdayContacts.forEach(contact => {
            const userId = contact.createdBy._id.toString();
            if (!userBirthdays[userId]) {
                userBirthdays[userId] = {
                    user: contact.createdBy,
                    contacts: []
                };
            }
            userBirthdays[userId].contacts.push(contact);
        });

        // Send notifications for each user
        for (const [userId, data] of Object.entries(userBirthdays)) {
            await sendBirthdayNotification(data.user, data.contacts);
        }

        console.log(`🎂 Sent birthday reminders for ${birthdayContacts.length} contacts`);
    } catch (error) {
        console.error('Error sending birthday reminders:', error);
    }
}

/**
 * Send birthday notification to a user
 * @param {Object} user - The user object
 * @param {Array} contacts - Array of contacts with birthdays
 */
async function sendBirthdayNotification(user, contacts) {
    try {
        // Email notification
        if (user.preferences?.notifications?.email) {
            await sendBirthdayEmail(user, contacts);
        }

        // Browser notification (if user is online)
        if (user.preferences?.notifications?.browser) {
            // This would typically use WebSockets or Server-Sent Events
            // For now, we'll just log it
            console.log(`📧 Would send browser notification to ${user.email}`);
        }
    } catch (error) {
        console.error(`Error sending birthday notification to ${user.email}:`, error);
    }
}

/**
 * Send birthday email
 * @param {Object} user - The user object
 * @param {Array} contacts - Array of contacts with birthdays
 */
async function sendBirthdayEmail(user, contacts) {
    try {
        // Create transporter
        const transporter = nodemailer.createTransporter({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: process.env.SMTP_PORT || 587,
            secure: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });

        // Generate email content
        const contactList = contacts.map(contact =>
            `<li>${contact.fullName} - ${contact.age ? `${contact.age} years old` : 'Age not specified'}</li>`
        ).join('');

        const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #3b82f6;">🎂 Birthday Reminders</h2>
                <p>Hi ${user.firstName},</p>
                <p>Don't forget to wish these contacts a happy birthday today:</p>
                <ul style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    ${contactList}
                </ul>
                <p>Keep track of all your important dates with Contact Manager!</p>
                <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
                <p style="color: #6b7280; font-size: 14px;">
                    You received this email because you have birthday notifications enabled.
                    <a href="#" style="color: #3b82f6;">Manage your preferences</a>
                </p>
            </div>
        `;

        const mailOptions = {
            from: process.env.FROM_EMAIL || 'Contact Manager <noreply@contactmanager.com>',
            to: user.email,
            subject: `🎂 ${contacts.length} Birthday(s) Today!`,
            html: emailHtml
        };

        await transporter.sendMail(mailOptions);
        console.log(`📧 Birthday email sent to ${user.email}`);
    } catch (error) {
        console.error(`Error sending birthday email to ${user.email}:`, error);
    }
}

/**
 * Send emergency notification to all emergency contacts
 * @param {string} userId - The user ID
 * @param {string} message - Emergency message
 * @param {Object} location - Location object with lat/lng
 */
async function sendEmergencyNotification(userId, message, location = null) {
    try {
        // Find user
        const user = await User.findById(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Find emergency contacts
        const emergencyContacts = await Contact.find({
            createdBy: userId,
            isEmergencyContact: true,
            isActive: true
        });

        if (emergencyContacts.length === 0) {
            console.log('No emergency contacts found');
            return;
        }

        // Send SMS notifications (using Twilio)
        if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
            const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

            const smsPromises = emergencyContacts.map(contact => {
                let smsMessage = `EMERGENCY from ${user.firstName}: ${message}`;

                if (location) {
                    smsMessage += ` Location: https://maps.google.com/maps?q=${location.lat},${location.lng}`;
                }

                return twilio.messages.create({
                    body: smsMessage,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: contact.phone
                });
            });

            await Promise.all(smsPromises);
            console.log(`📱 Emergency SMS sent to ${emergencyContacts.length} contacts`);
        }

        // Send email notifications
        if (user.preferences?.notifications?.email) {
            await sendEmergencyEmail(user, emergencyContacts, message, location);
        }

        console.log(`🚨 Emergency notification sent for user ${user.email}`);
    } catch (error) {
        console.error('Error sending emergency notification:', error);
    }
}

/**
 * Send emergency email notification
 * @param {Object} user - The user object
 * @param {Array} contacts - Array of emergency contacts
 * @param {string} message - Emergency message
 * @param {Object} location - Location object
 */
async function sendEmergencyEmail(user, contacts, message, location) {
    try {
        const transporter = nodemailer.createTransporter({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: process.env.SMTP_PORT || 587,
            secure: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });

        const locationText = location ?
            `<p><strong>Location:</strong> <a href="https://maps.google.com/maps?q=${location.lat},${location.lng}">View on Map</a></p>` : '';

        const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background-color: #fee2e2; border: 1px solid #fca5a5; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                    <h2 style="color: #dc2626; margin: 0;">🚨 EMERGENCY ALERT</h2>
                </div>
                <p><strong>From:</strong> ${user.firstName} ${user.lastName}</p>
                <p><strong>Message:</strong> ${message}</p>
                ${locationText}
                <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
                <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
                <p style="color: #6b7280; font-size: 14px;">
                    This is an automated emergency notification from Contact Manager.
                </p>
            </div>
        `;

        const mailOptions = {
            from: process.env.FROM_EMAIL || 'Contact Manager <noreply@contactmanager.com>',
            to: user.email,
            subject: '🚨 EMERGENCY ALERT',
            html: emailHtml
        };

        await transporter.sendMail(mailOptions);
        console.log(`📧 Emergency email sent to ${user.email}`);
    } catch (error) {
        console.error(`Error sending emergency email to ${user.email}:`, error);
    }
}

/**
 * Send weekly digest to users
 * @param {string} userId - The user ID
 */
async function sendWeeklyDigest(userId) {
    try {
        const user = await User.findById(userId);
        if (!user || !user.preferences?.notifications?.email) {
            return;
        }

        // Get user's recent activity
        const recentContacts = await Contact.find({
            createdBy: userId,
            createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        }).sort({ createdAt: -1 }).limit(5);

        const upcomingBirthdays = await Contact.find({
            createdBy: userId,
            birthday: {
                $gte: new Date(),
                $lt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            }
        }).sort({ birthday: 1 });

        if (recentContacts.length === 0 && upcomingBirthdays.length === 0) {
            return; // No activity to report
        }

        const transporter = nodemailer.createTransporter({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: process.env.SMTP_PORT || 587,
            secure: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });

        const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #3b82f6;">📊 Weekly Contact Manager Digest</h2>
                <p>Hi ${user.firstName},</p>
                <p>Here's your weekly summary:</p>

                ${recentContacts.length > 0 ? `
                    <h3 style="color: #059669;">✅ Recent Contacts Added</h3>
                    <ul style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        ${recentContacts.map(contact => `<li>${contact.fullName} - ${contact.company || 'No company'}</li>`).join('')}
                    </ul>
                ` : ''}

                ${upcomingBirthdays.length > 0 ? `
                    <h3 style="color: #dc2626;">🎂 Upcoming Birthdays</h3>
                    <ul style="background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        ${upcomingBirthdays.map(contact => `<li>${contact.fullName} - ${new Date(contact.birthday).toLocaleDateString()}</li>`).join('')}
                    </ul>
                ` : ''}

                <p>Keep your contacts organized!</p>
                <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
                <p style="color: #6b7280; font-size: 14px;">
                    You received this email because you have weekly digest notifications enabled.
                </p>
            </div>
        `;

        const mailOptions = {
            from: process.env.FROM_EMAIL || 'Contact Manager <noreply@contactmanager.com>',
            to: user.email,
            subject: '📊 Your Weekly Contact Manager Summary',
            html: emailHtml
        };

        await transporter.sendMail(mailOptions);
        console.log(`📧 Weekly digest sent to ${user.email}`);
    } catch (error) {
        console.error(`Error sending weekly digest to user ${userId}:`, error);
    }
}

module.exports = {
    sendBirthdayReminders,
    sendBirthdayNotification,
    sendBirthdayEmail,
    sendEmergencyNotification,
    sendEmergencyEmail,
    sendWeeklyDigest
};