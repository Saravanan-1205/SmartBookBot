
import { GoogleGenAI, Type } from "@google/genai";
import { ConversationState, GeminiResponse, Intent } from '../types';
import { STATIONS } from "../constants";

// Read API key from Vite env in the client (quick dev fix). For production, move this call to the server to keep the key secret.
const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY;
if (!apiKey) console.error('Missing VITE_GEMINI_API_KEY in .env.local');
const ai = new GoogleGenAI({ apiKey });

const stationNames = STATIONS.map(s => s.name).join(', ');

// FIX: Define a response schema to ensure consistent JSON output from the model.
const responseSchema = {
  type: Type.OBJECT,
  properties: {
    intent: { type: Type.STRING },
    entities: {
      type: Type.OBJECT,
      properties: {
        source: { type: Type.STRING },
        destination: { type: Type.STRING },
        date: { type: Type.STRING },
        passengers: { type: Type.NUMBER },
        class: { type: Type.STRING },
        pnr: { type: Type.STRING },
      },
    },
    reply: { type: Type.STRING },
  },
  required: ['intent', 'entities', 'reply'],
};

export const processUserMessage = async (
  message: string,
  state: ConversationState
): Promise<GeminiResponse> => {
  const prompt = `
    You are an intelligent railway ticket booking chatbot assistant.
    Your goal is to understand the user's request and extract relevant information.
    The current conversation state is: ${state}.
    The user's message is: "${message}".

    Available stations are: ${stationNames}.
    Available classes are: Sleeper, AC 3, AC 2, AC 1.

    Analyze the user's message based on the current state and respond with a JSON object.
    The JSON object must follow this structure: { "intent": "...", "entities": {...}, "reply": "..." }.
    
    - 'intent': The user's goal. Possible values: 'book_ticket', 'cancel_ticket', 'check_status', 'provide_source', 'provide_destination', 'provide_date', 'provide_passengers', 'provide_class', 'provide_pnr', 'confirm_booking', 'confirm_cancellation', 'greet', 'unknown'.
    - 'entities': Extracted information like 'source', 'destination', 'date' (YYYY-MM-DD), 'passengers', 'class', 'pnr'. If an entity is not found, omit it.
    - 'reply': A short, friendly, and helpful text reply to the user.

    RULES:
    1. If the user provides a date like "today" or "tomorrow", calculate the actual date in YYYY-MM-DD format. Assume today is ${new Date().toISOString().split('T')[0]}.
    2. For source and destination, you MUST use one of the available station names. If the user provides an invalid station, ask them to choose from the list.
    3. If the state is AWAITING_INITIAL_ACTION, infer the primary intent (book, cancel, or status).
    4. For subsequent states (like BOOKING_AWAITING_DESTINATION), the intent should reflect the information provided (e.g., 'provide_source').
    5. Be conversational in your reply.
    6. If the user's message is unclear or irrelevant to the current state, set intent to 'unknown' and ask for clarification.
    7. ALWAYS respond with a valid JSON object. Do not add any text before or after the JSON.
    `;

  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            // Use the defined responseSchema for structured JSON output.
            responseSchema,
            temperature: 0.2,
        }
    });

    // Debug: log raw model response to help diagnosing parse issues
    console.debug('Gemini raw response:', response.text);

    const jsonText = (response.text || '').trim();
    console.debug('Gemini raw response trimmed:', jsonText);

    try {
      const parsedResponse: GeminiResponse = JSON.parse(jsonText);
      return parsedResponse;
    } catch (e) {
      console.error('Failed to parse Gemini JSON:', jsonText, e);
      throw e;
    }

  } catch (error) {
    console.error("Error processing message with Gemini:", error);
    return {
      intent: 'unknown',
      entities: {},
      reply: "I'm having a little trouble understanding. Could you please rephrase that?",
    };
  }
};
