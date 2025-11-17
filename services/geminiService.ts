/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { GoogleGenAI, Modality } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });


// --- Helper Functions ---

export const getDetailedPromptForStyle = (style: string): string => {
    // [DIRECTIVE]
    const facialLikenessDirective = `**[DIRECTIVE] ABSOLUTE & NON-NEGOTIABLE: PERFECT FACIAL LIKENESS.**
Your primary task is to transfer the subject's face from the source image onto the new image with **100% accuracy**. This is not about creating a 'similar' person; it is about replicating the exact individual. **Any alteration to the subject's core facial structure, features, or identity is a hard failure of the entire prompt.** All stylistic instructions below are secondary to this core directive.`;

    // [CONTEXT]
    const context = `**[CONTEXT] THE ARTIFACT:**
You are generating a hyper-realistic, high-resolution scan of a physical Polaroid photograph. The final image must look like a real, tangible object from the past that has been digitized, not a digital creation. This includes:
*   **Physicality:** Show the texture of the Polaroid's cardstock border (it is not pure white). Include subtle signs of age like faint yellowing.
*   **Scan Quality:** The image should be sharp, revealing the film's chemical grain, the texture of the paper, and even minute dust particles as if captured by a high-DPI scanner.`;

    // [NEGATIVE CONSTRAINTS]
    const negativeConstraints = `**[NEGATIVE CONSTRAINTS] DO NOT:**
*   **DO NOT** change the person's face.
*   **DO NOT** create a digital illustration, 3D render, or airbrushed image.
*   **DO NOT** include anachronistic items (modern phones, cars, fashion).
*   **DO NOT** create a blurry, low-quality, or distorted image.
*   **DO NOT** make the Polaroid border perfectly clean or pure white. It must look real.`;

    // [STYLE GUIDE]
    const styleDetails: Record<string, string> = {
        '1970s': `**Aesthetic:** The warm, hazy, and often soft-focus look of Polaroid SX-70 or aged Kodak prints. Think low contrast with milky blacks.
**Color Palette:** Dominated by earth tones: avocado green, harvest gold, burnt orange, and brown. Colors should feel slightly faded, with a distinct yellow/orange cast.
**Lighting:** Soft, natural light, often from a window. Lens flare from uncoated lenses is a common, authentic feature.
**Fashion & Hair:** Bell-bottoms, wide-collar shirts, denim, peasant blouses. Natural, feathered hair, afros, long styles.
**Environment & Tech:** Wood-paneled walls, shag carpets, macramé, wicker furniture. Rotary phones, vinyl record players.`,

        '1980s': `**Aesthetic:** Sharper, more vibrant, and high-contrast than the 70s, typical of Polaroid 600 film or Fuji film prints. Can be either neon-drenched or pastel-heavy.
**Color Palette:** Bold, saturated primary colors, neons (pink, lime green), or soft pastels (mauve, seafoam green). Often has a slight magenta cast in the shadows.
**Lighting:** Hard, direct on-camera flash is very common, creating sharp shadows and bright highlights.
**Fashion & Hair:** Big hair (perms, teased styles), shoulder pads, acid-wash jeans, spandex, oversized sweatshirts.
**Environment & Tech:** Memphis design furniture, chrome and glass tables, boomboxes, early personal computers (Apple IIe, Commodore 64), VCRs.`,

        '1990s': `**Aesthetic:** A more candid, raw feel. Can range from gritty and desaturated (grunge) to bright and poppy. The look of a disposable camera or a simple 35mm point-and-shoot is perfect.
**Color Palette:** Either muted, earthy tones for a grunge look (browns, deep reds, olive green) or bright, primary colors for a pop look. A slight cyan cast from cheap film processing is common.
**Lighting:** Often uses a harsh, direct flash that can cause red-eye and flat lighting.
**Fashion & Hair:** "The Rachel" haircut, baggy jeans, flannel shirts over t-shirts, Doc Martens, slip dresses, choker necklaces.
**Environment & Tech:** Bulky beige CRT computer monitors (showing Windows 95 or AOL), CDs and CD players, video game consoles (SNES, N64), inflatable furniture.`,

        '2000s': `**Aesthetic:** The sharp, often harsh look of early, low-megapixel digital point-and-shoot cameras. This is the Y2K or "McBling" era.
**Color Palette:** Often has a cooler, slightly bluish digital feel. High contrast is common.
**Lighting:** Extremely harsh, direct, often blown-out flash. specular highlights are very prominent.
**Fashion & Hair:** Low-rise jeans, trucker hats, velour tracksuits, spaghetti strap tank tops. Frosted tips or chunky highlights in hair.
**Environment & Tech:** Flip phones (used for mirror selfies), early iPods with click wheels, silvery plastic electronics, translucent colored plastics (iMac G3).`,
    };
    
    const getCustomStylePrompt = (style: string) => `Your task is to generate an image in the style of "${style}". Apply the aesthetic, fashion, and technology of that style to the person in the photo.`;
    
    const styleGuide = styleDetails[style] ? `**[STYLE GUIDE] ${style.toUpperCase()}:**\n${styleDetails[style]}` : `**[STYLE GUIDE] CUSTOM: ${style.toUpperCase()}**\n${getCustomStylePrompt(style)}`;

    // Assemble the final prompt
    return `${facialLikenessDirective}\n\n${context}\n\n${styleGuide}\n\n${negativeConstraints}`;
}


/**
 * Processes the Gemini multimodal API response, extracting the image or throwing an error.
 * @param response The response from the generateContent call.
 * @returns A data URL string for the generated image.
 */
function processMultimodalImageResponse(response: GenerateContentResponse): string {
    const imagePartFromResponse = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);

    if (imagePartFromResponse?.inlineData) {
        const { mimeType, data } = imagePartFromResponse.inlineData;
        return `data:${mimeType};base64,${data}`;
    }

    const textResponse = response.text;
    console.error("API did not return an image. Response:", textResponse);
    throw new Error(`The AI model responded with text instead of an image: "${textResponse || 'No text response received.'}"`);
}


/**
 * A wrapper for the Gemini (multimodal) API call with retry logic.
 * @param imagePart The image part of the request payload.
 * @param textPart The text part of the request payload.
 * @returns The GenerateContentResponse from the API.
 */
async function callMultimodalImageModelWithRetry(imagePart: object, textPart: object): Promise<GenerateContentResponse> {
    const maxRetries = 3;
    const initialDelay = 5000;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts: [imagePart, textPart] },
                config: {
                    responseModalities: [Modality.IMAGE],
                },
            });
        } catch (error) {
            console.error(`Error calling Gemini API (Attempt ${attempt}/${maxRetries}):`, error);
            const errorMessage = (error instanceof Error ? error.message : JSON.stringify(error)).toLowerCase();

            if ((errorMessage.includes('resource_exhausted') || errorMessage.includes('"code":429')) && errorMessage.includes('quota')) {
                 console.error("Hard quota limit reached. Aborting retries.");
                 throw new Error("You've exceeded the daily limit for image generation. Please try again tomorrow.");
            }

            const isRateLimitError = errorMessage.includes('resource_exhausted') || errorMessage.includes('"code":429');
            const isInternalError = errorMessage.includes('internal') || (error instanceof Error && (error as any).status === 500);

            if ((isRateLimitError || isInternalError) && attempt < maxRetries) {
                const delay = initialDelay * Math.pow(2, attempt - 1) + Math.random() * 1000;
                const errorType = isInternalError ? 'Internal Server Error' : 'Rate Limit';
                console.log(`${errorType} detected. Retrying in ${Math.round(delay)}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }
            
            if (isRateLimitError) {
                throw new Error(`The service is busy. Please try again in a moment.`);
            }
            throw new Error(`The AI model failed to generate an image. Details: ${error instanceof Error ? error.message : JSON.stringify(error)}`);
        }
    }
    throw new Error("Gemini API call failed after all retries.");
}


/**
 * Generates a decade-styled image from a source image and a prompt using the Gemini Flash Image model.
 * @param imageDataUrl A data URL string of the source image.
 * @param prompt The prompt to guide the image generation.
 * @returns A promise that resolves to a base64-encoded image data URL of the generated image.
 */
export async function generateDecadeImage(imageDataUrl: string, prompt: string): Promise<string> {
  const match = imageDataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
  if (!match) {
    throw new Error("Invalid image data URL format. Expected 'data:image/...;base64,...'");
  }
  const [, mimeType, base64Data] = match;

  const imagePart = {
    inlineData: { mimeType, data: base64Data },
  };

  const textPart = { text: prompt };

  try {
      console.log("Attempting generation with Gemini-Flash-Image...");
      const response = await callMultimodalImageModelWithRetry(imagePart, textPart);
      return processMultimodalImageResponse(response);
  } catch (error) {
      console.error("Image generation failed after retries.", error);
      throw error;
  }
}

/**
 * Generates a short, first-person story based on an image and a style prompt.
 * @param imageDataUrl The data URL of the image.
 * @param style The style/decade to base the story on.
 * @returns A promise that resolves to the generated story text.
 */
export async function generateStoryForImage(imageDataUrl: string, style: string): Promise<string> {
    const match = imageDataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
    if (!match) {
      throw new Error("Invalid image data URL format.");
    }
    const [, mimeType, base64Data] = match;

    const imagePart = {
      inlineData: { mimeType, data: base64Data },
    };

    const textPart = {
        text: `Analyze this image, which is a retro-style photo from the ${style}.
        From the first-person perspective of the person in the photo, write a short, nostalgic, and evocative story (around 80-120 words) about this specific moment.
        Capture the feeling and slang of the ${style}.
        Do not describe the photo. Instead, tell the memory behind it. Make it feel authentic and personal.`
    };
    
    try {
        console.log(`Generating story for ${style}...`);
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, textPart] },
        });
        const story = response.text;
        if (!story) {
            throw new Error("The AI returned an empty story. Please try again.");
        }
        return story;
    } catch (error) {
        console.error("Story generation failed:", error);
        throw error;
    }
}

/**
 * Edits an image based on a source image and a text prompt using the Gemini Flash Image model.
 * @param imageDataUrl A data URL string of the source image.
 * @param prompt The text prompt describing the desired edit.
 * @returns A promise that resolves to a base64-encoded image data URL of the edited image.
 */
export async function editImage(imageDataUrl: string, prompt: string): Promise<string> {
    const match = imageDataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
    if (!match) {
      throw new Error("Invalid image data URL format. Expected 'data:image/...;base64,...'");
    }
    const [, mimeType, base64Data] = match;
  
      const imagePart = {
          inlineData: { mimeType, data: base64Data },
      };
      
      const textPart = { text: `${prompt}. Also, enhance the overall image quality, resolution, and realism.` };
  
      try {
          console.log("Attempting to edit image with prompt:", prompt);
          const response = await callMultimodalImageModelWithRetry(imagePart, textPart);
          return processMultimodalImageResponse(response);
      } catch (error) {
          console.error("Image editing failed after retries.", error);
          throw error;
      }
}
