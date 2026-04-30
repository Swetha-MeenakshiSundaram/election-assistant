const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const { apiLimiter } = require('./middleware/security');
const { handleChatRequest } = require('./services/geminiAgent');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// High-End Security Middleware
app.use(helmet()); // Sets various HTTP headers for security
app.use(cors({
    origin: process.env.NODE_ENV === 'production' ? process.env.FRONTEND_URL : '*',
    methods: ['GET', 'POST']
}));
app.use(express.json({ limit: '10kb' })); // Prevent large payload attacks

// Serve the frontend static files
app.use(express.static('src')); 
app.use('/public', express.static('public'));

// Health check route
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', version: '2.0', message: 'V2 Agentic Election API is running.' });
});

// Apply rate limiting specifically to the AI endpoint to prevent abuse
app.post('/api/chat', apiLimiter, async (req, res) => {
    try {
        const { message, sessionId, locationContext } = req.body;
        
        if (!message || typeof message !== 'string') {
            return res.status(400).json({ error: 'Valid message is required' });
        }

        // Delegate to the Agentic Gemini Service
        const response = await handleChatRequest(message, sessionId, locationContext);
        res.json(response);

    } catch (error) {
        console.error('[Server Error] /api/chat:', error);
        res.status(500).json({ 
            error: 'The AI assistant encountered an error.', 
            type: 'error' 
        });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`[V2 Server] Running securely on http://localhost:${PORT}`);
});
