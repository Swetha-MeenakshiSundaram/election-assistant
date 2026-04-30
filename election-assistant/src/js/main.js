import { Chatbox } from './components/Chatbox.js';
import { VisualWidgets } from './components/VisualWidgets.js';

// Initialize the Application
document.addEventListener('DOMContentLoaded', () => {
    console.log('[App] Initializing Agentic Election Navigator V2...');
    
    // Instantiate components
    const chatbox = new Chatbox();
    const visualWidgets = new VisualWidgets();
});
