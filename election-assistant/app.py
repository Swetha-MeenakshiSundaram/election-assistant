import os
import sys
import time
import json
import traceback
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
import google.generativeai as genai
from google.generativeai.types import content_types

load_dotenv()

# Fail-fast configuration
api_key = os.environ.get("GEMINI_API_KEY")
if not api_key:
    print("FATAL ERROR: GEMINI_API_KEY is missing.")
    sys.exit(1)

genai.configure(api_key=api_key)

app = Flask(__name__, static_folder='src')
CORS(app)

# Global store to capture tool outputs for frontend injection
tool_capture = {"data": None, "type": "general"}

# ---------------------------------------------------------
# MOCK CIVIC API TOOLS (Generalized for Global Support)
# ---------------------------------------------------------
def get_polling_location_logic(address, country="USA"):
    # Simulated Global Logic
    data = {
        "status": "success",
        "country": country,
        "locationName": f"Main Community Center ({country})",
        "address": address,
        "hours": "8:00 AM - 8:00 PM",
        "coordinates": {"lat": 0.0, "lng": 0.0} # Placeholder
    }
    
    # Specific mock for demo purposes
    if "Atlanta" in address or "GA" in address:
        data.update({
            "locationName": "Central Library Voting Center",
            "address": "1 Margaret Mitchell Sq, Atlanta, GA 30303",
        })
    elif "London" in address:
        data.update({
            "locationName": "Westminster City Hall",
            "address": "64 Victoria St, London SW1E 6QP, UK",
        })
        
    tool_capture["data"] = data
    tool_capture["type"] = "location"
    return data

def get_election_deadlines_logic(region, country="USA"):
    # Generic global timeline template
    data = {
        "state": f"{region}, {country}",
        "deadlines": [
            {"event": "Registration Deadline", "date": "15 Days before election", "status": "upcoming"},
            {"event": "Postal Voting Request", "date": "10 Days before election", "status": "upcoming"},
            {"event": "Election Day", "date": "TBD (National Schedule)", "status": "upcoming"}
        ]
    }
    
    # Specific logic for key regions
    if country.upper() == "USA" and region.upper() == "GA":
        data["deadlines"] = [
            {"event": "Voter Registration Deadline", "date": "October 7, 2026", "status": "upcoming"},
            {"event": "Early Voting Begins", "date": "October 15, 2026", "status": "upcoming"},
            {"event": "Election Day", "date": "November 3, 2026", "status": "upcoming"}
        ]
    elif country.upper() == "INDIA":
        data["deadlines"] = [
            {"event": "Phase 1 Voting", "date": "April 19, 2026", "status": "upcoming"},
            {"event": "Result Declaration", "date": "June 4, 2026", "status": "upcoming"}
        ]

    tool_capture["data"] = data
    tool_capture["type"] = "timeline"
    return data

# Manually construct FunctionDeclarations
get_polling_location_tool = content_types.FunctionDeclaration(
    name="get_polling_location",
    description="Get the exact address and operating hours of a polling location globally.",
    parameters={
        "type": "object",
        "properties": {
            "address": {"type": "string", "description": "The user's home or current address (e.g. city, street)."},
            "country": {"type": "string", "description": "The country name (e.g., 'United Kingdom', 'India')."}
        },
        "required": ["address"]
    }
)

get_election_deadlines_tool = content_types.FunctionDeclaration(
    name="get_election_deadlines",
    description="Get the election deadlines (registration, voting dates) for any country and region.",
    parameters={
        "type": "object",
        "properties": {
            "country": {"type": "string", "description": "The country name."},
            "region": {"type": "string", "description": "The state, province, or district name."}
        },
        "required": ["country", "region"]
    }
)

election_tools = content_types.Tool(
    function_declarations=[get_polling_location_tool, get_election_deadlines_tool]
)

# ---------------------------------------------------------
# GEMINI AGENT LOGIC
# ---------------------------------------------------------
SYSTEM_INSTRUCTION = """
You are a Global Election Assistant Agent. 
You help users understand election processes worldwide.
If the user mentions a location but not a country, use your knowledge or ask for clarification.
ALWAYS output your final response in this precise JSON structure:
{
    "text": "Your conversational response here summarizing the findings.",
    "type": "general", 
    "data": {}, 
    "suggested_questions": ["What documents do I need?", "How do I register in this country?"]
}
"""

@app.route('/')
def serve_index():
    return send_from_directory('src', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('src', path)

# Model Priority List (Ultra-Resilient Registry)
MODEL_PRIORITY = [
    "gemini-3-flash-preview",
    "gemini-2.5-flash-lite",
    "gemini-flash-latest",
    "gemini-1.5-flash",
    "gemini-pro-latest",
    "gemini-1.5-pro",
    "gemini-pro"
]

@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    user_message = data.get('message', '')
    if not user_message:
        return jsonify({"error": "Message is required"}), 400

    tool_capture["data"] = None
    tool_capture["type"] = "general"

    # Try each model in the priority list until one succeeds
    last_error = None
    for model_name in MODEL_PRIORITY:
        try:
            print(f"[Agent] Attempting with model: {model_name}")
            model = genai.GenerativeModel(
                model_name=model_name,
                tools=[election_tools],
                system_instruction=SYSTEM_INSTRUCTION
            )
            
            chat_session = model.start_chat()
            response = chat_session.send_message(user_message)
            
            # Handle function calls
            if response.candidates and response.candidates[0].content.parts[0].function_call:
                call = response.candidates[0].content.parts[0].function_call
                print(f"[Agent] Tool Triggered: {call.name}")
                
                tool_result = {}
                if call.name == "get_polling_location":
                    tool_result = get_polling_location_logic(
                        call.args.get("address"), 
                        call.args.get("country", "USA")
                    )
                elif call.name == "get_election_deadlines":
                    tool_result = get_election_deadlines_logic(
                        call.args.get("region"), 
                        call.args.get("country")
                    )
                
                response = chat_session.send_message(
                    genai.protos.Part(
                        function_response=genai.protos.FunctionResponse(
                            name=call.name,
                            response=tool_result
                        )
                    )
                )

            final_text = response.text
            if final_text.startswith('```json'):
                final_text = final_text.replace('```json', '').replace('```', '').strip()
                
            res_json = json.loads(final_text)
            if tool_capture["data"]:
                res_json["data"] = tool_capture["data"]
                res_json["type"] = tool_capture["type"]
            
            print(f"[Agent] Success with {model_name}")
            return jsonify(res_json)

        except Exception as e:
            last_error = e
            print(f"[Agent] Model {model_name} failed: {str(e)}")
            # Blindly continue to the next model for any error (Quota, 503, 404, etc.)
            continue

    return jsonify({
        "text": "I'm experiencing high traffic across all AI models. Please try again in a moment.", 
        "type": "error", 
        "debug": str(last_error)
    }), 503

if __name__ == '__main__':
    app.run(port=5000, debug=True)
