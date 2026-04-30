# Election Assistant V2: Agentic Civic Guide

## 📌 Chosen Vertical
**Election Process Assistant:** An interactive, easy-to-follow guide to help users understand election timelines, registration deadlines, and polling locations.

## 🏗️ Approach & Logic
This project focuses on a robust, **zero-dependency "Agentic" architecture** built with pure ES6 JavaScript on the frontend and Python (Flask) on the backend. 

Instead of a traditional chatbot that just returns text, this solution utilizes **Gemini Function Calling (Tools)** to act as an intelligent agent.
1. The user asks a question (e.g., "Where do I vote in Atlanta?").
2. The Gemini AI parses the intent and realizes it needs external civic data.
3. It triggers a backend Python tool (`get_polling_location`).
4. The backend fetches the required structured data (simulated Google Civic API) and returns it to the AI.
5. The AI synthesizes a conversational response, and the backend securely injects the structured data into the JSON payload.
6. The frontend's `State.js` (a Pub/Sub manager) detects the new data and dynamically triggers the `VisualWidgets` component to render a premium Glassmorphism map or timeline widget.

## 🚀 How the Solution Works
*   **Zero-Dependency Frontend:** The UI is built without React/Vue to guarantee microscopic bundle sizes and instant load times. It uses native `import/export` ES modules.
*   **Pub/Sub State Management:** A custom state manager (`src/js/core/State.js`) handles all UI reactivity safely using strict encapsulation.
*   **Secure Backend:** The Python Flask backend keeps the Gemini API key hidden from the public frontend and enforces "fail-fast" initialization for enterprise reliability.

## 🤔 Assumptions Made
*   **Civic API Availability:** Due to the scope of the hackathon, we assumed the user may not have an active Google Civic Information API key. Therefore, the Python tools (`get_polling_location` and `get_state_deadlines`) return mocked, structured data to demonstrate the agentic logic perfectly without requiring extra API setup.
*   **Python Environment:** We assume the evaluator has Python installed to run the backend server (`app.py`).

## 🛠️ How to Run
1. Add your API key to `.env`: `GEMINI_API_KEY=your_key_here`
2. Run the server: `python app.py`
3. Open `http://localhost:5000` in your browser.
