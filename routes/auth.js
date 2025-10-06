const express = require('express');
const router = express.Router();
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const { body, validationResult } = require('express-validator');

// Import models
const User = require('../models/user');

// Configure Passport Local Strategy
passport.use(new LocalStrategy({
  usernameField: 'email',
  passwordField: 'password'
}, async (email, password, done) => {
  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return done(null, false, { message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return done(null, false, { message: 'Account is disabled' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return done(null, false, { message: 'Invalid email or password' });
    }

    await user.updateLastLogin();
    return done(null, user);
  } catch (error) {
    return done(error);
  }
}));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error);
  }
});

// GET /auth/login - Show login form
router.get('/login', (req, res) => {
  if (req.user) {
    return res.redirect('/contacts');
  }
  res.render('auth/login', { title: 'Login' });
});

// POST /auth/login - Handle login
router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) {
      console.error('Authentication error:', err);
      return res.status(500).render('auth/login', {
        title: 'Login',
        error: 'An error occurred during login'
      });
    }

    if (!user) {
      return res.render('auth/login', {
        title: 'Login',
        error: info.message
      });
    }

    req.logIn(user, (err) => {
      if (err) {
        console.error('Login error:', err);
        return res.status(500).render('auth/login', {
          title: 'Login',
          error: 'An error occurred during login'
        });
      }

      res.redirect('/contacts');
    });
  })(req, res, next);
});

// GET /auth/register - Show registration form
router.get('/register', (req, res) => {
  if (req.user) {
    return res.redirect('/contacts');
  }
  res.render('auth/register', { title: 'Register' });
});

// POST /auth/register - Handle registration
router.post('/register', [
  body('firstName').trim().isLength({ min: 1, max: 50 }).withMessage('First name is required'),
  body('lastName').trim().isLength({ min: 1, max: 50 }).withMessage('Last name is required'),
  body('username').trim().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match');
    }
    return true;
  })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('auth/register', {
        title: 'Register',
        errors: errors.array(),
        formData: req.body
      });
    }

    const { firstName, lastName, username, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { username: username.toLowerCase() }
      ]
    });

    if (existingUser) {
      return res.render('auth/register', {
        title: 'Register',
        error: 'User with this email or username already exists',
        formData: req.body
      });
    }

    // Create new user
    const user = new User({
      firstName,
      lastName,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password
    });

    await user.save();

    // Log the user in
    req.logIn(user, (err) => {
      if (err) {
        console.error('Registration login error:', err);
        return res.status(500).render('auth/register', {
          title: 'Register',
          error: 'Registration successful but login failed'
        });
      }

      res.redirect('/contacts');
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).render('auth/register', {
      title: 'Register',
      error: 'An error occurred during registration'
    });
  }
});

// POST /auth/logout - Handle logout
router.post('/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/auth/login');
  });
});

// GET /auth/profile - Show user profile
router.get('/profile', (req, res) => {
  if (!req.user) {
    return res.redirect('/auth/login');
  }
  res.render('auth/profile', {
    title: 'Profile',
    user: req.user
  });
});

// PUT /auth/profile - Update user profile
router.put('/profile', [
  body('firstName').trim().isLength({ min: 1, max: 50 }),
  body('lastName').trim().isLength({ min: 1, max: 50 }),
  body('email').isEmail().normalizeEmail()
], async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { firstName, lastName, email } = req.body;

    // Check if email is already taken by another user
    if (email && email.toLowerCase() !== req.user.email) {
      const existingUser = await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: req.user._id }
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email is already taken'
        });
      }
    }

    // Update user
    req.user.firstName = firstName;
    req.user.lastName = lastName;
    if (email) req.user.email = email.toLowerCase();

    await req.user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        email: req.user.email
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

module.exports = router;