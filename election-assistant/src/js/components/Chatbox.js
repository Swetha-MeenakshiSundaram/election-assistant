import { State } from '../core/State.js';
import { ApiClient } from '../core/ApiClient.js';

export class Chatbox {
    constructor() {
        this.chatHistoryEl = document.getElementById('chatHistory');
        this.form = document.getElementById('chatForm');
        this.input = document.getElementById('userInput');
        this.sendBtn = document.getElementById('sendBtn');
        this.chipsContainer = document.getElementById('suggestionChips');

        this.init();
    }

    init() {
        // Subscribe to State changes
        State.subscribe('chatHistory', this.renderMessages.bind(this));
        State.subscribe('isTyping', this.renderTypingIndicator.bind(this));
        State.subscribe('suggestedQuestions', this.renderSuggestions.bind(this));

        // Bind events
        this.form.addEventListener('submit', this.handleSubmit.bind(this));
        
        // Initial render
        this.renderSuggestions(State.state.suggestedQuestions);
    }

    async handleSubmit(e) {
        e.preventDefault();
        const message = this.input.value.trim();
        if (!message) return;

        // Clear input and disable button
        this.input.value = '';
        this.sendBtn.disabled = true;

        // Add user message to state
        State.addMessage('user', message);
        State.setTyping(true);

        // Fetch API
        const response = await ApiClient.sendMessage(message);
        
        // Handle response
        State.setTyping(false);
        State.addMessage('assistant', response.text, response.type, response.data || response.functionResponse);
        State.setSuggestions(response.suggested_questions);

        this.sendBtn.disabled = false;
        this.input.focus();
    }

    sendSuggestedMessage(message) {
        this.input.value = message;
        this.form.dispatchEvent(new Event('submit'));
    }

    renderMessages(history) {
        // We only append the last message to keep it efficient, 
        // or re-render all (for simplicity here, we re-render all to avoid state mismatch)
        
        // Keep the intro message
        const introHTML = `
            <div class="message assistant-message intro">
                <div class="message-content glass-card">
                    <p>Hello! I am an AI agent equipped to help you with election processes. I can look up voting locations, deadlines, and answer general questions.</p>
                </div>
            </div>`;

        let html = introHTML;

        history.forEach(msg => {
            const isUser = msg.role === 'user';
            const cssClass = isUser ? 'user-message' : 'assistant-message';
            
            // Basic HTML escaping for safety
            const safeText = msg.content.replace(/</g, "&lt;").replace(/>/g, "&gt;");

            html += `
                <div class="message ${cssClass}">
                    <div class="message-content glass-card">
                        <p>${safeText}</p>
                    </div>
                </div>
            `;
        });

        this.chatHistoryEl.innerHTML = html;
        this.scrollToBottom();
    }

    renderTypingIndicator(isTyping) {
        let indicator = document.getElementById('typingIndicator');
        
        if (isTyping && !indicator) {
            const html = `
                <div class="message assistant-message" id="typingIndicator">
                    <div class="message-content glass-card typing-indicator">
                        <div class="typing-dot"></div>
                        <div class="typing-dot"></div>
                        <div class="typing-dot"></div>
                    </div>
                </div>
            `;
            this.chatHistoryEl.insertAdjacentHTML('beforeend', html);
            this.scrollToBottom();
        } else if (!isTyping && indicator) {
            indicator.remove();
        }
    }

    renderSuggestions(suggestions) {
        this.chipsContainer.innerHTML = '';
        suggestions.forEach(sug => {
            const btn = document.createElement('button');
            btn.className = 'chip';
            btn.textContent = sug;
            btn.addEventListener('click', () => this.sendSuggestedMessage(sug));
            this.chipsContainer.appendChild(btn);
        });
    }

    scrollToBottom() {
        this.chatHistoryEl.scrollTop = this.chatHistoryEl.scrollHeight;
    }
}
