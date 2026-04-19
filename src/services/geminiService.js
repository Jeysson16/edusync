import { GoogleGenAI } from '@google/genai';
import { useSettingsStore } from '../store/useSessionStore';

export const analyzeSchedule = async (goals, tasks, courses, timeframeDays = 7) => {
  const apiKey = useSettingsStore.getState().geminiApiKey;
  
  if (!apiKey) {
    throw new Error('API Key de Gemini no configurada.');
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });

  const systemInstruction = `
    Eres un asistente experto en productividad integral basado en un sistema de 6 pasos.
    Tu tarea principal es analizar las Metas (Goals), Tareas pendientes (Tasks) y el Horario fijo (Courses) del usuario.
    Debes devolver un JSON estrictamente estructurado que recomiende cuándo ejecutar las Tareas pendientes durante los próximos ${timeframeDays} días, evitando cruces con el Horario fijo.
    
    Reglas:
    1. Asegúrate de sugerir fechas ("YYYY-MM-DD") y horas de inicio ("HH:MM") racionales.
    2. Las horas de sueño y comidas deben respetarse (no asignar tareas de 00:00 a 06:00 ni a las 13:00).
    3. Responde SOLO con un string en formato JSON válido.
    
    Formato esperado:
    {
      "taskSchedules": [
        { "taskId": "id_de_la_tarea", "recommendedDate": "YYYY-MM-DD", "recommendedTime": "HH:MM", "reason": "Breve justificación de por qué es buena esta hora" }
      ],
      "productivityAdvice": "Un mensaje motivacional o ajuste de sistema (Paso II o IV) para el usuario según su carga de trabajo."
    }
  `;

  const prompt = `
    Horario fijo (Cursos): ${JSON.stringify(courses)}
    Metas activas: ${JSON.stringify(goals)}
    Tareas a agendar: ${JSON.stringify(tasks.filter(t => t.status === 'pending' || !t.date))}
    Fecha actual: ${new Date().toISOString()}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;
  } catch (error) {
    console.error('Error in analyzeSchedule:', error);
    throw error;
  }
};

export const extractTextFromImage = async (base64Image) => {
  const apiKey = useSettingsStore.getState().geminiApiKey;
  if (!apiKey) throw new Error('API Key de Gemini no configurada.');

  const ai = new GoogleGenAI({ apiKey: apiKey });

  // Remove the data:image/png;base64, prefix if present
  const base64Data = base64Image.split(',')[1] || base64Image;
  const mimeType = base64Image.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+).*,.*/)?.[1] || 'image/jpeg';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        },
        "Extrae todo el texto legible de esta imagen respetando saltos de línea y estructura. Si no hay texto, responde exactamente con la palabra: VACIO"
      ],
    });

    return response.text;
  } catch (error) {
    console.error('Error extracting text:', error);
    throw error;
  }
};

export const transcribeAudio = async (base64Audio, mimeType) => {
  const apiKey = useSettingsStore.getState().geminiApiKey;
  if (!apiKey) throw new Error('API Key de Gemini no configurada.');

  const ai = new GoogleGenAI({ apiKey: apiKey });

  const cleanedBase64 = base64Audio.split(',')[1] || base64Audio;
  const mt = mimeType || 'audio/webm';

  try {
    // Gemini 1.5 Flash supports robust audio transcription inline up to ~20MB
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            data: cleanedBase64,
            mimeType: mt
          }
        },
        "Por favor, escucha cuidadosamente este audio y genera una transcripción exacta, limpia y estructurada de su contenido en español, preservando saltos de línea cuando haya cambios de idea o sujeto. Añade puntuación adecuada. Si detectas información muy importante, sumárizala brevemente al final."
      ],
    });

    return response.text;
  } catch (error) {
    console.error('Error transcribing audio:', error);
    throw error;
  }
};
