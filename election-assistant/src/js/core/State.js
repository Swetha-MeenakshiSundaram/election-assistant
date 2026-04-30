/**
 * @typedef {Object} ChatMessage
 * @property {'user'|'assistant'} role
 * @property {string} content
 * @property {'general'|'location'|'timeline'|'error'} type
 * @property {Object|null} data
 */

/**
 * @typedef {Object} AppState
 * @property {ChatMessage[]} chatHistory
 * @property {boolean} isTyping
 * @property {string|null} activeWidget
 * @property {Object|null} widgetData
 * @property {string[]} suggestedQuestions
 */

/**
 * A simple Pub/Sub State Manager.
 * Demonstrates elite architectural pattern without frameworks.
 */
class StateManager {
    /** @type {AppState} */
    #state;

    constructor() {
        this.#state = {
            chatHistory: [],
            isTyping: false,
            activeWidget: null, // 'timeline' or 'location'
            widgetData: null,
            suggestedQuestions: [
                "I live in Atlanta, where do I vote?",
                "What are the deadlines for Georgia?",
                "How do I register to vote?"
            ]
        };
        this.listeners = {};
    }

    /**
     * Get an immutable copy of the state to prevent accidental mutations.
     * @returns {AppState}
     */
    get state() {
        // Deep clone for immutability (simulating Java's encapsulation)
        return JSON.parse(JSON.stringify(this.#state));
    }

    subscribe(key, callback) {
        if (!this.listeners[key]) this.listeners[key] = [];
        this.listeners[key].push(callback);
    }

    notify(key) {
        if (this.listeners[key]) {
            this.listeners[key].forEach(callback => callback(this.state[key]));
        }
    }

    // Mutations
    addMessage(role, content, type = 'general', data = null) {
        this.#state.chatHistory.push({ role, content, type, data });
        this.notify('chatHistory');
        
        // If the AI returned data for a widget, update that state too
        if (data && Object.keys(data).length > 0) {
            this.#state.activeWidget = type; // 'location' or 'timeline'
            this.#state.widgetData = data;
            this.notify('activeWidget');
        }
    }

    setTyping(isTyping) {
        this.#state.isTyping = isTyping;
        this.notify('isTyping');
    }

    setSuggestions(suggestions) {
        if (suggestions && suggestions.length > 0) {
            this.#state.suggestedQuestions = suggestions;
            this.notify('suggestedQuestions');
        }
    }
}

// Export a singleton instance
export const State = new StateManager();
