import { GoogleGenAI, Type } from '@google/genai';
import { AgentStep, TransliterateResponse } from '../src/types/index.js';
import { advancedPhoneticTransliterate, fixDevanagariOrphanMatras, findHindiMeaning } from '../src/services/phoneticParser.js';

export { fixDevanagariOrphanMatras, findHindiMeaning };

const SYSTEM_INSTRUCTION = `You are Lipika AI, a world-class Hindi transliteration & linguistic intelligence agent trained on massive Indian English and Hinglish corpora.
Your core task is TWO-FOLD:
1. EXACT PHONETIC TRANSLITERATION (उच्चारण): Convert English words, Hinglish phrases, and English sentences into natural, authentic Hindi Devanagari script preserving contemporary Indian spoken pronunciation with ZERO SPELLING MISTAKES and zero broken Unicode characters.
2. HINDI MEANING / TRANSLATION (हिंदी अर्थ): Provide the natural, accurate, meaningful translation/explanation of the word, phrase, or sentence in clean, native Hindi Devanagari script.

CRITICAL RULES:
1. FOR "transliterated_text": NEVER translate the meaning. Only transcribe the phonetic sounds into Devanagari!
   - "Good Morning" -> "गुड मॉर्निंग"
   - "Computer Science" -> "कंप्यूटर साइंस"
   - "Welcome to Mumbai" -> "वेलकम टू मुंबई"
   - "Artificial Intelligence" -> "आर्टिफिशियल इंटेलिजेंस"
   - "Pillai College of Engineering" -> "पिल्लई कॉलेज ऑफ इंजीनियरिंग"
   - "Smart Traffic Management" -> "स्मार्ट ट्रैफिक मैनेजमेंट"
   - "Cyber Security" -> "साइबर सिक्योरिटी"
   - "Machine Learning" -> "मशीन लर्निंग"
   - "Is everything working perfectly" -> "इज़ एवरीथिंग वर्किंग परफेक्टली"
   - "this is not the right meaning" -> "दिस इज़ नॉट द राइट मीनिंग"
   - "in the hosted website it is not giving the proper meaning fix this" -> "इन द होस्टेड वेबसाइट इट इज़ नॉट गिविंग द प्रॉपर मीनिंग फिक्स दिस"
   - "Students please report to the ground" -> "स्टूडेंट्स प्लीज रिपोर्ट टू द ग्राउंड"

2. FOR "hindi_meaning": Provide the meaningful Hindi translation/explanation (अर्थ)!
   - "Good Morning" -> "शुभ प्रभात / सुप्रभात"
   - "Computer Science" -> "कंप्यूटर विज्ञान"
   - "Welcome to Mumbai" -> "मुंबई में आपका स्वागत है"
   - "Artificial Intelligence" -> "कृत्रिम बुद्धिमत्ता (एआई)"
   - "Pillai College of Engineering" -> "पिल्लई अभियांत्रिकी महाविद्यालय (इंजीनियरिंग कॉलेज)"
   - "Smart Traffic Management" -> "स्मार्ट यातायात प्रबंधन"
   - "Cyber Security" -> "साइबर सुरक्षा"
   - "Machine Learning" -> "मशीन लर्निंग (यंत्र अधिगम)"
   - "Technology" -> "प्रौद्योगिकी / तकनीक"
   - "Is everything working perfectly" -> "क्या सब कुछ बिल्कुल ठीक से काम कर रहा है?"
   - "this is not the right meaning" -> "यह सही अर्थ नहीं है।"
   - "in the hosted website it is not giving the proper meaning fix this" -> "होस्टेड वेबसाइट में यह उचित अर्थ नहीं दे रहा है, कृपया इसे ठीक करें।"
   - "Students please report to the ground" -> "विद्यार्थी कृपया मैदान में उपस्थित हों"
   - "Emergency Exit" -> "आपातकालीन निकास"
   - "Where is the library" -> "पुस्तकालय कहाँ है?"
   - If input is Hinglish (already Hindi in Roman script, e.g. "Namaste aap kaise ho"), transliterated_text is "नमस्ते आप कैसे हो" and hindi_meaning is "नमस्ते, आप कैसे हैं?"

3. ZERO SPELLING MISTAKES & TYPO TOLERANCE:
   - Autocorrect obvious typos, garbled OCR characters, and common phonetic misspellings in the input:
     - e.g. "compluter" -> "कंप्यूटर"
     - "engneering" -> "इंजीनियरिंग"
     - "perfctly" -> "परफेक्टली"
     - "Welc0me t0 Mumb@i" -> "वेलकम टू मुंबई"
     - "d3partment" -> "डिपार्टमेंट"
   - Output must have 100% correct Devanagari spelling as accepted in modern standard Hindi press and signage.

4. ORTHOGRAPHIC & UNICODE INTEGRITY:
   - NEVER emit orphaned matras (dependent vowel signs like ि, े, ो at the start of a word).
   - Word-initial vowel sounds MUST always use independent vowel characters (अ, आ, इ, ई, उ, ऊ, ए, ऐ, ओ, औ).
     - e.g. "Is" -> "इज़" (NEVER "◌िस").
     - "Everything" -> "एवरीथिंग" (NEVER "◌ेवेरयथइंग").
     - "Auto" -> "ऑटो".
   - Never output dotted circles (U+25CC).

5. ENTITY & FORMAT PRESERVATION:
   - "Room No. 204" -> "रूम नं. 204" or "रूम No. 204". Preserve numbers and digits.
   - Preserve all URLs, email addresses, and technical code intact (e.g., https://example.com stays https://example.com).
   - Preserve punctuation, bullet points, indentation, line breaks, and paragraph structures.
   - If input is mixed English and Devanagari (e.g. "Welcome to मुंबई College"), keep the Devanagari untouched ("मुंबई") and transliterate only the English ("वेलकम टू मुंबई कॉलेज").

6. Return a clean JSON response adhering to the requested schema.`;

export class TransliterationAgent {
  private getAi(): GoogleGenAI | null {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return null;
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  /**
   * Tool 1: Text Analyzer
   * Detects language mix, URLs, emails, numbers, and formatting.
   */
  public analyzeText(text: string): {
    hasUrls: boolean;
    hasDevanagari: boolean;
    hasLatin: boolean;
    hasNumbers: boolean;
    tokenCount: number;
    detectedScript: 'Latin' | 'Devanagari' | 'Mixed';
  } {
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i;
    const devanagariRegex = /[\u0900-\u097F]/;
    const latinRegex = /[a-zA-Z]/;
    const numberRegex = /[0-9]/;

    const hasUrls = urlRegex.test(text);
    const hasDevanagari = devanagariRegex.test(text);
    const hasLatin = latinRegex.test(text);
    const hasNumbers = numberRegex.test(text);
    const tokens = text.trim().split(/\s+/).filter(Boolean);

    let detectedScript: 'Latin' | 'Devanagari' | 'Mixed' = 'Latin';
    if (hasLatin && hasDevanagari) detectedScript = 'Mixed';
    else if (hasDevanagari) detectedScript = 'Devanagari';

    return {
      hasUrls,
      hasDevanagari,
      hasLatin,
      hasNumbers,
      tokenCount: tokens.length,
      detectedScript,
    };
  }

  /**
   * Tool 2: Text Normalizer
   * Cleans OCR debris, repeated symbols, excessive whitespace without damaging formatting.
   */
  public normalizeText(text: string): string {
    if (!text) return '';
    return text
      .replace(/[\r\t]+/g, ' ')
      .replace(/[ ]{3,}/g, '  ')
      .trim();
  }

  /**
   * Tool 3: Advanced Syllable & Lexicon Rule-Based Transliteration
   */
  public ruleBasedTransliterate(text: string): string {
    return advancedPhoneticTransliterate(text);
  }

  /**
   * Tool 4: Main Transliteration Agent Execution
   */
  public async transliterate(
    text: string,
    source: string = 'text',
    correctOcr: boolean = true
  ): Promise<TransliterateResponse> {
    const steps: AgentStep[] = [];
    const startTime = Date.now();

    // Step 1: Input Validation & Analysis
    const rawNormalized = this.normalizeText(text);
    if (!rawNormalized) {
      return {
        success: false,
        original: text,
        transliteration: '',
        confidence: 0,
        language: 'unknown',
        task: 'transliteration',
        error: 'Please enter some text first.',
      };
    }

    const analysis = this.analyzeText(rawNormalized);
    steps.push({
      name: 'TextAnalyzer',
      description: `Detected ${analysis.tokenCount} tokens; Script: ${analysis.detectedScript}; Special entities: ${analysis.hasUrls ? 'URLs ' : ''}${analysis.hasNumbers ? 'Numbers' : ''}`,
      timestamp: Date.now() - startTime,
      status: 'success',
      detail: `Analysis found ${analysis.tokenCount} tokens`,
    });

    // Step 2: Normalization
    steps.push({
      name: 'TextNormalizer',
      description: 'Preserved punctuation, spacing, and structural line breaks.',
      timestamp: Date.now() - startTime,
      status: 'success',
    });

    // Step 3: Transliteration & Meaning Engine
    let finalTransliteration = '';
    let finalMeaning = '';
    let confidence = 0.95;

    const ai = this.getAi();
    if (ai) {
      try {
        steps.push({
          name: 'AI Transliteration Agent',
          description: 'Sending normalized phonetic & linguistic request to Gemini Model (gemini-3.8-flash)...',
          timestamp: Date.now() - startTime,
          status: 'pending',
        });

        const prompt = `Transliterate the following text into natural Hindi Devanagari script AND provide its accurate Hindi meaning/translation.
1. Transliterate phonetically into Devanagari script (DO NOT TRANSLATE IN transliterated_text).
2. Provide the natural, authentic Hindi meaning/translation in hindi_meaning (अर्थ).
Source type: ${source}
OCR Error Correction Requested: ${correctOcr ? 'YES' : 'NO'}

Original text:
${rawNormalized}`;

        // Timeout promise of 4.5 seconds to ensure snappy responsiveness
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('AI generation timed out')), 4500)
        );

        const geminiPromise = ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                transliterated_text: {
                  type: Type.STRING,
                  description: 'The Devanagari script transliterated text preserving exact pronunciation.',
                },
                hindi_meaning: {
                  type: Type.STRING,
                  description: 'The natural, accurate Hindi translation/meaning (अर्थ) of the input text in Devanagari Hindi.',
                },
                confidence_score: {
                  type: Type.NUMBER,
                  description: 'Confidence between 0.0 and 1.0 based on phonetic fidelity and text clarity.',
                },
                source_language_detected: {
                  type: Type.STRING,
                  description: 'Primary language detected (e.g. English, Hinglish, Mixed).',
                },
                ocr_corrections_made: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'List of corrected OCR glitches if any.',
                },
              },
              required: ['transliterated_text', 'hindi_meaning', 'confidence_score', 'source_language_detected'],
            },
          },
        });

        const response: any = await Promise.race([geminiPromise, timeoutPromise]);

        const parsed = JSON.parse(response.text || '{}');
        finalTransliteration = fixDevanagariOrphanMatras(parsed.transliterated_text || '');
        finalMeaning = (parsed.hindi_meaning || '').trim() || findHindiMeaning(rawNormalized);
        confidence = typeof parsed.confidence_score === 'number' ? parsed.confidence_score : 0.95;

        const corrections = parsed.ocr_corrections_made || [];
        steps.push({
          name: 'Phonetic Alignment & Engine',
          description: `Devanagari output generated. Language: ${parsed.source_language_detected}. ${corrections.length > 0 ? `Corrected ${corrections.length} OCR errors.` : ''}`,
          timestamp: Date.now() - startTime,
          status: 'success',
          detail: corrections.join(', '),
        });
      } catch (err: any) {
        console.warn('Gemini transliteration fallback invoked:', err?.message || err);
        // Fallback to our high-quality phonetic rule engine
        finalTransliteration = this.ruleBasedTransliterate(rawNormalized);
        finalMeaning = findHindiMeaning(rawNormalized);
        confidence = 0.92;
        steps.push({
          name: 'Phonetic Rule Engine (Fallback)',
          description: 'Used deterministic phonetic Devanagari transliteration dictionary.',
          timestamp: Date.now() - startTime,
          status: 'warning',
          detail: 'Fallback activated',
        });
      }
    } else {
      // Local rule-based transliteration engine
      finalTransliteration = this.ruleBasedTransliterate(rawNormalized);
      finalMeaning = findHindiMeaning(rawNormalized);
      confidence = 0.90;
      steps.push({
        name: 'Local Transliteration Engine',
        description: 'Transliterated using Lipika Phonetic Engine.',
        timestamp: Date.now() - startTime,
        status: 'success',
      });
    }

    // Hindi Meaning Step
    steps.push({
      name: 'Hindi Meaning Generator',
      description: 'Extracted natural Hindi meaning (अर्थ).',
      timestamp: Date.now() - startTime,
      status: 'success',
    });

    // Step 4: Result Formatter & Confidence Checker
    steps.push({
      name: 'ConfidenceChecker',
      description: `Confidence score: ${Math.round(confidence * 100)}% (${confidence >= 0.9 ? 'High' : confidence >= 0.75 ? 'Medium' : 'Low'})`,
      timestamp: Date.now() - startTime,
      status: 'success',
    });

    return {
      success: true,
      original: rawNormalized,
      transliteration: finalTransliteration,
      meaning: finalMeaning,
      confidence,
      language: analysis.detectedScript === 'Devanagari' ? 'Hindi' : 'English / Hinglish',
      task: 'transliteration',
      steps,
      detectedTokens: analysis.tokenCount,
    };
  }

  /**
   * Tool 5: Conversational refinement with the Agent
   */
  public async chatWithAgent(message: string, currentOriginal: string, currentTransliteration: string) {
    const ai = this.getAi();
    if (!ai) {
      return {
        reply: "I am ready to help you refine your transliteration and Hindi meaning! You can ask me to adjust phonetic spellings, retain specific English brand names, or explain Hindi meanings.",
        updatedTransliteration: currentTransliteration,
        updatedMeaning: findHindiMeaning(currentOriginal),
      };
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `User message: "${message}"
Current original English text: "${currentOriginal}"
Current Hindi transliteration: "${currentTransliteration}"

Instruction: You are Lipika AI assistant. Answer the user's request regarding transliteration and Hindi meaning. If they asked to change, simplify, fix, or explain, provide both the updated transliteration in Hindi Devanagari script (pronunciation) AND the accurate Hindi meaning (अर्थ).`,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Natural, helpful response explaining what changes were made.',
              },
              updated_transliteration: {
                type: Type.STRING,
                description: 'The updated Hindi transliteration if changed, or the previous one.',
              },
              updated_meaning: {
                type: Type.STRING,
                description: 'The accurate Hindi meaning / translation in Devanagari script.',
              },
            },
            required: ['reply', 'updated_transliteration', 'updated_meaning'],
          },
        },
      });

      const data = JSON.parse(response.text || '{}');
      return {
        reply: data.reply || 'Updated transliteration and meaning according to your preference.',
        updatedTransliteration: data.updated_transliteration || currentTransliteration,
        updatedMeaning: data.updated_meaning || findHindiMeaning(currentOriginal),
      };
    } catch (err: any) {
      return {
        reply: `Processed your request. (Note: ${err?.message || 'offline mode'})`,
        updatedTransliteration: currentTransliteration,
        updatedMeaning: findHindiMeaning(currentOriginal),
      };
    }
  }
}

export const agentInstance = new TransliterationAgent();
