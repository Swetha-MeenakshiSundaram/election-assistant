const rateLimit = require('express-rate-limit');

// Rate limiting to prevent abuse of the Gemini API
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // Limit each IP to 50 requests per `window` (here, per 15 minutes)
    message: {
        error: 'Too many requests from this IP, please try again after 15 minutes.',
        type: 'error'
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

module.exports = {
    apiLimiter
};
