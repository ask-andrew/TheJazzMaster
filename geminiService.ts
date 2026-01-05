

import { GoogleGenAI, Type, Chat, GenerateContentResponse } from "@google/genai";
import { Tune, Transposition } from "./types.ts";
import { transposeChord, getRootNote, getRecommendedScale, getGuideTones } from './musicUtils.ts';

/**
 * Gemini service powering 'The Shed Oracle'.
 * Using the latest Gemini 3 Flash model for low-latency, pedagogical jazz insights.
 */

const EFFICIENT_MODEL = "gemini-3-flash-preview";

// Renamed and refactored to start a chat session
export async function startOracleChat(tune: Tune, transposition: Transposition): Promise<Chat> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const chat = ai.chats.create({
    model: EFFICIENT_MODEL,
    config: {
      systemInstruction: `You are 'The Shed Oracle', a grizzled, encouraging, veteran jazz educator. 
        Your primary goal is to provide concise, pedagogical jazz insights.
        All chord and note names in your responses MUST be transposed for the student's ${transposition} instrument.
        The student is currently practicing "${tune.title}" (Concert Key: ${tune.key}).`
    }
  });
  return chat;
}

// New function to send messages to an ongoing chat session
export async function sendOracleMessage(chat: Chat, message: string, isInitialStructuredPrompt: boolean = false): Promise<any> {
  let response: GenerateContentResponse;

  if (isInitialStructuredPrompt) {
    // For the very first structured prompt, we still use responseSchema
    response = await chat.sendMessage({
      message: message,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            veteransWisdom: { type: Type.STRING, description: "A concise, grizzled tip using transposed chord names for the instrument." },
            practiceFocus: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "Short, engaging title for the practice focus." },
                description: { type: Type.STRING, description: "Brief description of the practice focus." }
              },
              required: ["title", "description"]
            }
          },
          required: ["veteransWisdom", "practiceFocus"]
        }
      }
    });
    return JSON.parse(response.text); // Still return parsed structured object for initial
  } else {
    // For follow-up messages, just send the text and get a text response
    response = await chat.sendMessage({ message: message });
    return response.text; // Return raw text for follow-up
  }
}

export async function analyzePracticeBalance(sessions: any[]) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const sessionSummary = JSON.stringify(sessions.slice(-7)); // Analyze last 7 sessions
    const response = await ai.models.generateContent({
      model: EFFICIENT_MODEL,
      contents: `You are 'The Shed Oracle', a veteran jazz educator. Analyze this musician's weekly practice log.
      Session Data: ${sessionSummary}.
      Identify if they are neglecting 'Deep Shedding' or 'Long Tones'.
      Provide exactly 3 coaching points in JSON format.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            coachingPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["analysis", "coachingPoints"]
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Oracle analysis error:", error);
    return {
      analysis: "Looks like the crystal ball is foggy, kid. Can't quite get a read on your practice patterns right now.",
      coachingPoints: [
        "Keep logging your sessions consistently.",
        "Ensure you're connected to the main grid.",
        "Sometimes the best analysis is your own ears – how does it feel?"
      ]
    };
  }
}
