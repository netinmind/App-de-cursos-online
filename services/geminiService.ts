import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Pillar, Variation, Course } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const SPANISH_INSTRUCTION = "Eres un mentor experto en creación de cursos online. Tu tono es amigable, profesional y motivador. Todo el contenido generado debe estar estrictamente en español.";

export const generatePillars = async (topic: string): Promise<Pillar[]> => {
  const model = "gemini-2.5-flash";
  
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      pillars: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.INTEGER },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ["id", "title", "description"],
        },
      },
    },
    required: ["pillars"],
  };

  const prompt = `Analiza el tema central: "${topic}". Genera 10 temas pilares amplios que podrían servir como base para una estrategia de contenido completa.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: SPANISH_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const json = JSON.parse(response.text || "{}");
    return json.pillars || [];
  } catch (error) {
    console.error("Error generating pillars:", error);
    throw new Error("No se pudieron generar los pilares. Inténtalo de nuevo.");
  }
};

export const generateVariations = async (pillarTitle: string): Promise<Variation[]> => {
  const model = "gemini-2.5-flash";

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      variations: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.INTEGER },
            title: { type: Type.STRING },
            objective: { type: Type.STRING },
          },
          required: ["id", "title", "objective"],
        },
      },
    },
    required: ["variations"],
  };

  const prompt = `Para el tema pilar "${pillarTitle}", genera 10 variaciones específicas de lecciones o ángulos únicos para un curso.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: SPANISH_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const json = JSON.parse(response.text || "{}");
    return json.variations || [];
  } catch (error) {
    console.error("Error generating variations:", error);
    throw new Error("No se pudieron generar las variaciones.");
  }
};

export const generateCourseStructure = async (variationTitle: string): Promise<Course> => {
  const model = "gemini-2.5-flash";

  // Use Google Search for grounding to ensure content is up-to-date and accurate
  const prompt = `
    Crea un curso completo y detallado para: "${variationTitle}".
    El curso debe tener entre 4 y 5 módulos.
    Para cada módulo, genera:
    1. Un título atractivo.
    2. Contenido educativo extenso y de alta calidad (en formato Markdown, usa negritas, listas, etc.). Usa información actualizada.
    3. Un "imagePrompt" detallado y visual en inglés para generar una imagen representativa del módulo.
    4. Una pregunta tipo test (quiz) relacionada con el contenido del módulo.
    
    Además, sugiere un código de color hexadecimal principal para el curso que combine con la temática.
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      description: { type: Type.STRING },
      primaryColor: { type: Type.STRING },
      modules: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            imagePrompt: { type: Type.STRING },
            quiz: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswerIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ["question", "options", "correctAnswerIndex", "explanation"],
            },
          },
          required: ["title", "content", "imagePrompt", "quiz"],
        },
      },
    },
    required: ["title", "description", "primaryColor", "modules"],
  };

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: SPANISH_INSTRUCTION,
        tools: [{ googleSearch: {} }], // Grounding used here
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    // Check for grounding chunks (optional logic to log sources could go here)
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
      console.log("Sources:", response.candidates[0].groundingMetadata.groundingChunks);
    }

    const json = JSON.parse(response.text || "{}");
    return json;
  } catch (error) {
    console.error("Error generating course:", error);
    throw new Error("Error generando el curso completo.");
  }
};

export const generateModuleImage = async (prompt: string): Promise<string> => {
  const model = "gemini-3-pro-image-preview";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
            imageSize: "1K",
            aspectRatio: "16:9"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData && part.inlineData.data) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return "";
  } catch (error) {
    console.error("Error generating image:", error);
    return "https://picsum.photos/800/450"; // Fallback
  }
};