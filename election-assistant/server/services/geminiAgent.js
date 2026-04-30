const { GoogleGenAI, Type } = require('@google/genai');
const { getPollingLocation, getStateDeadlines } = require('./civicApi');
const dotenv = require('dotenv');

// We load env here just in case this service is imported independently
dotenv.config();

if (!process.env.GEMINI_API_KEY) {
    console.error("FATAL ERROR: GEMINI_API_KEY is missing from the environment.");
    process.exit(1); // Fail-fast as per enterprise standards
}

const aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Tool definitions for Gemini
const getPollingLocationDeclaration = {
    name: 'getPollingLocation',
    description: 'Get the exact address and operating hours of a polling location based on a user address.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            address: {
                type: Type.STRING,
                description: 'The street address, city, or zip code provided by the user.',
            },
        },
        required: ['address'],
    },
};

const getStateDeadlinesDeclaration = {
    name: 'getStateDeadlines',
    description: 'Get the election deadlines (registration, early voting, election day) for a specific US state.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            stateCode: {
                type: Type.STRING,
                description: 'The 2-letter state code, e.g., GA, CA, NY.',
            },
        },
        required: ['stateCode'],
    },
};

const SYSTEM_INSTRUCTION = `
You are an expert Election Assistant Agent. 
Your goal is to help users navigate the voting process.

RULES:
1. Be strictly politically neutral. 
2. If a user asks where to vote, use the getPollingLocation tool.
3. If a user asks about deadlines or timelines, use the getStateDeadlines tool.
4. After gathering information from tools, summarize it conversationally.
5. ALWAYS output your final response in this precise JSON structure:
{
    "text": "Your conversational response here.",
    "type": "general", // 'general', 'location', or 'timeline'
    "data": {}, // If location or timeline, put the structured tool output here so the frontend can render a map/timeline.
    "suggested_questions": ["What do I need to bring?", "How do I register?"]
}
DO NOT wrap the JSON in markdown blocks like \`\`\`json.
`;

async function handleChatRequest(userMessage, sessionId, locationContext) {
    try {
        const chat = aiClient.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                temperature: 0.1, // Low temp for logic/routing
                tools: [{
                    functionDeclarations: [getPollingLocationDeclaration, getStateDeadlinesDeclaration]
                }]
            }
        });

        // 1. Send initial message
        console.log(`[Agent] Sending message: "${userMessage}"`);
        let response = await chat.sendMessage({ message: userMessage });

        // 2. Handle Tool Calls
        if (response.functionCalls && response.functionCalls.length > 0) {
            const call = response.functionCalls[0];
            console.log(`[Agent] Decided to call tool: ${call.name}`);
            
            let apiResponseData = {};
            
            if (call.name === 'getPollingLocation') {
                apiResponseData = await getPollingLocation(call.args);
            } else if (call.name === 'getStateDeadlines') {
                apiResponseData = await getStateDeadlines(call.args);
            }

            // 3. Send tool output back to Gemini
            console.log(`[Agent] Returning tool output to Gemini...`);
            response = await chat.sendMessage([{
                functionResponse: {
                    name: call.name,
                    response: apiResponseData
                }
            }]);
        }

        // 4. Parse Final JSON Output
        let finalOutput = response.text;
        try {
            // Clean up if Gemini accidentally added markdown formatting
            if (finalOutput.startsWith('```json')) {
                finalOutput = finalOutput.replace(/```json\n?/, '').replace(/```$/, '');
            }
            return JSON.parse(finalOutput);
        } catch (e) {
            console.error("[Agent Error] Failed to parse JSON:", finalOutput);
            return {
                text: finalOutput, // Fallback to raw text
                type: "general",
                suggested_questions: []
            };
        }

    } catch (error) {
        console.error("[Agent Error] API failure:", error);
        return { text: "I encountered an error processing that request.", type: "error" };
    }
}

module.exports = {
    handleChatRequest
};
