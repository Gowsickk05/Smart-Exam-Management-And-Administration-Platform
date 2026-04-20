
import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || '';
let ai: GoogleGenAI | null = null;

const getAi = () => {
  if (!apiKey) {
    return null;
  }
  if (!ai) {
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
};

export const geminiService = {
  async optimizeSchedule(exams: any[], halls: any[]) {
    const prompt = `Given the following exams: ${JSON.stringify(exams)} and halls: ${JSON.stringify(halls)}, suggest an optimized examination timetable that minimizes conflicts. Return a JSON array of mappings with properties: examId, hallId, date, timeSlot.`;
    const client = getAi();
    if (!client) {
      console.warn('Gemini service unavailable: missing API key.');
      return [];
    }

    try {
      const response = await client.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                examId: { type: Type.STRING },
                hallId: { type: Type.STRING },
                date: { type: Type.STRING },
                timeSlot: { type: Type.STRING }
              },
              required: ['examId', 'hallId', 'date', 'timeSlot']
            }
          }
        }
      });
      return JSON.parse(response.text || '[]');
    } catch (error) {
      console.error("Gemini optimization error:", error);
      return [];
    }
  },

  async detectConflicts(exams: any[], schedules: any[], halls: any[]) {
    const prompt = `Analyze the following examination data for conflicts:
    Exams: ${JSON.stringify(exams)}
    Schedules: ${JSON.stringify(schedules)}
    Halls: ${JSON.stringify(halls)}
    
    Identify:
    1. Hall Overbooking (Multiple exams in same hall at same time).
    2. Student Overlaps (Same student batch scheduled for different exams at same time).
    3. Invigilator Clashes (Same staff assigned to multiple halls at same time).
    4. Capacity Issues (Student count exceeding hall capacity).
    
    Return a JSON array of objects with: { "examId": "string", "type": "critical" | "warning", "message": "string" }.`;

    const client = getAi();
    if (!client) {
      console.warn('Gemini service unavailable: missing API key.');
      return [];
    }

    try {
      const response = await client.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                examId: { type: Type.STRING },
                type: { type: Type.STRING, enum: ["critical", "warning"] },
                message: { type: Type.STRING }
              },
              required: ['examId', 'type', 'message']
            }
          }
        }
      });
      return JSON.parse(response.text || '[]');
    } catch (error) {
      console.error("Gemini conflict detection error:", error);
      return [];
    }
  },

  async askAiAssistant(query: string, context: string) {
    const client = getAi();
    if (!client) {
      console.warn('Gemini service unavailable: missing API key.');
      return 'AI Assistant is unavailable because no Gemini API key is configured.';
    }

    const response = await client.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: query,
      config: {
        systemInstruction: `You are an Examination Management Assistant. Context: ${context}.`
      }
    });
    return response.text;
  },

  async extractDataFromImage(base64Data: string, mimeType: string, dataType: 'students' | 'staff') {
    const client = getAi();
    if (!client) {
      console.warn('Gemini service unavailable: missing API key.');
      throw new Error('Gemini service unavailable: missing API key.');
    }

    const schema = dataType === 'students' ? {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          rollNumber: { type: Type.STRING },
          department: { type: Type.STRING },
          semester: { type: Type.NUMBER }
        },
        required: ['name', 'rollNumber', 'department', 'semester']
      }
    } : {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          email: { type: Type.STRING },
          department: { type: Type.STRING },
          handlingSubjectCode: { type: Type.STRING }
        },
        required: ['name', 'email', 'department', 'handlingSubjectCode']
      }
    };

    const prompt = `Extract ${dataType} data from this image. Ensure the roll numbers follow the pattern CS2022XXX. Return a clean JSON array matching the requested schema. If a field is missing, make a logical guess.`;

    try {
      const response = await client.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType } },
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema
        }
      });
      return JSON.parse(response.text || '[]');
    } catch (error) {
      console.error("Gemini Vision Error:", error);
      throw error;
    }
  }
};
