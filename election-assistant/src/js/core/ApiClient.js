export class ApiClient {
    static async sendMessage(message, context = {}) {
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message,
                    sessionId: 'user-session-123', // Hardcoded for demo
                    locationContext: context
                }),
            });

            if (!response.ok) {
                if (response.status === 429) {
                    throw new Error("Rate limit exceeded. Please try again in a few minutes.");
                }
                throw new Error(`API Error: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error('[API Client Error]', error);
            return {
                text: error.message || "Could not connect to the server. Please try again.",
                type: "error",
                suggested_questions: []
            };
        }
    }
}
