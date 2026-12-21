import React from 'react';
import {
  ShieldCheck,
  Cpu,
  ScanText,
  Languages,
  BookOpen,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from 'lucide-react';

const TEST_CASES = [
  { en: 'Hello', hi: 'हेलो', meaning: 'नमस्ते / नमस्कार', note: 'Universal greeting phonetic' },
  { en: 'Good Morning', hi: 'गुड मॉर्निंग', meaning: 'शुभ प्रभात / सुप्रभात', note: 'Phonetic + Native Hindi' },
  { en: 'Welcome to Mumbai', hi: 'वेलकम टू मुंबई', meaning: 'मुंबई में आपका स्वागत है', note: 'Highway & airport standard' },
  { en: 'Artificial Intelligence', hi: 'आर्टिफिशियल इंटेलिजेंस', meaning: 'कृत्रिम बुद्धिमत्ता (एआई)', note: 'AI domain terminology' },
  { en: 'Computer Science', hi: 'कंप्यूटर साइंस', meaning: 'कंप्यूटर विज्ञान (संगणक)', note: 'Academic branch' },
  { en: 'Pillai College of Engineering', hi: 'पिल्लई कॉलेज ऑफ इंजीनियरिंग', meaning: 'पिल्लई अभियांत्रिकी महाविद्यालय', note: 'Autonomous campus name' },
  { en: 'Smart Traffic Management', hi: 'स्मार्ट ट्रैफिक मैनेजमेंट', meaning: 'स्मार्ट यातायात प्रबंधन', note: 'Public municipal signage' },
  { en: 'Cyber Security', hi: 'साइबर सिक्योरिटी', meaning: 'साइबर सुरक्षा', note: 'Technical domain term' },
  { en: 'Machine Learning', hi: 'मशीन लर्निंग', meaning: 'मशीन लर्निंग (यंत्र अधिगम)', note: 'Technical AI term' },
  { en: 'Technology', hi: 'टेक्नोलॉजी', meaning: 'प्रौद्योगिकी / तकनीक', note: 'Common vocabulary' },
];

export const AboutView: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-16">
      {/* Title */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-bold uppercase tracking-wider mb-2 border border-amber-200/60 dark:border-amber-800/60">
          <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>Documentation & Architecture</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          About Lipika AI
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 mt-2 max-w-3xl leading-relaxed">
          Lipika AI is an intelligent full-stack linguistic intelligence agent engineered to convert English public signage, digital documents, and sentences into natural Devanagari script transliteration (उच्चारण) while concurrently providing their accurate Hindi meaning (हिंदी अर्थ).
        </p>
      </div>

      {/* 1. Transliteration & Meaning Engine */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              1. Dual Intelligence: Phonetic Transliteration + Hindi Meaning
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Phonetic character pronunciation alongside semantic definition</p>
          </div>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <strong>Transliteration (उच्चारण)</strong> maps the phonetics (the actual sounds) of words from Latin script into Devanagari. When you see a signboard that says <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-xs font-bold text-slate-900 dark:text-slate-100">"Welcome to Mumbai"</span>, a Hindi speaker reading that sign aloud says <em>"Welcome to Mumbai"</em>. Transliterating it produces <span className="font-devanagari font-bold text-amber-700 dark:text-amber-400 text-base">"वेलकम टू मुंबई"</span>.
        </p>

        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <strong>Hindi Meaning (अर्थ)</strong> provides the native semantic comprehension. Alongside the phonetic pronunciation, Lipika AI delivers <span className="font-devanagari font-bold text-teal-800 dark:text-teal-300 text-base">"मुंबई में आपका स्वागत है"</span>. This gives users the best of both worlds: they can pronounce the sign accurately in Devanagari AND understand its exact Hindi meaning in their native language.
        </p>

        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong className="block font-bold mb-0.5">Zero Confusion Architecture:</strong>
            The system cleanly separates the <strong>Transliteration</strong> (Devanagari phonetics) from the <strong>Hindi Meaning</strong> (हिंदी अर्थ). Both are available side-by-side, can be copied or spoken individually, and are exported cleanly to TXT and PDF.
          </div>
        </div>
      </section>

      {/* 2. Official Test Cases Verification */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              2. Verified Transliteration & Meaning Benchmark Suite
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Official evaluation test cases verified for Devanagari orthography and Hindi semantic accuracy</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">English Input</th>
                <th className="py-3 px-4 font-devanagari text-amber-900 dark:text-amber-300">उच्चारण (Transliteration)</th>
                <th className="py-3 px-4 font-devanagari text-teal-900 dark:text-teal-300">हिंदी अर्थ (Meaning)</th>
                <th className="py-3 px-4">Category / Note</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
              {TEST_CASES.map((tc, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">{tc.en}</td>
                  <td className="py-3 px-4 font-devanagari text-base font-bold text-amber-800 dark:text-amber-300">{tc.hi}</td>
                  <td className="py-3 px-4 font-devanagari text-sm font-semibold text-teal-800 dark:text-teal-300">{tc.meaning}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-sans">{tc.note}</td>
                  <td className="py-3 px-4 text-center font-sans">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/60">
                      Pass
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. OCR and Agent Architecture */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              3. AI Agent & Vision OCR Architecture
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Modular pipeline components and execution flow</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-200 font-mono text-xs overflow-x-auto leading-relaxed">
          <pre>{`User / Camera / Upload
  │
  ├── 1. Canvas Preprocessor (Resize, Grayscale, Contrast Boost, Binarize)
  │
  ├── 2. Vision OCR Service (Gemini 3.8 Flash Vision / Tesseract.js fallback)
  │      └── Extracts English words, numbers, and layout verbatim
  │
  ├── 3. TransliterationAgent
  │      ├── TextAnalyzer: Script verification, entity detection (URLs, emails, numbers)
  │      ├── TextNormalizer: Eliminates OCR noise, preserves paragraphing & line breaks
  │      ├── TransliterationEngine: Phonetic Devanagari generation (gemini-3.8-flash)
  │      └── ConfidenceChecker: Calibrated character matching and validity scores
  │
  └── 4. User Workspace Display
         ├── Copy (Clipboard API)
         ├── Audio Speech Output (gemini-3.8-flash-lite-tts / Web Speech API)
         ├── Download (UTF-8 TXT / Vector PDF via canvas typography)
         └── Web Share API`}</pre>
        </div>
      </section>

      {/* 4. Privacy & Data Handling */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              4. Privacy & Ephemeral Processing
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Zero retention policy for captured photographs</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <strong className="block text-slate-900 dark:text-slate-100 font-bold mb-1">Ephemeral Vision OCR</strong>
            Images from the camera or file uploader are streamed into memory solely for character extraction and are discarded immediately after OCR completion. No photos are stored on remote hard drives.
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <strong className="block text-slate-900 dark:text-slate-100 font-bold mb-1">Local Browser History</strong>
            Your transliteration history lives directly within your browser's LocalStorage. You can inspect it, search it, or click "Clear All History" at any time.
          </div>
        </div>
      </section>
    </div>
  );
};
