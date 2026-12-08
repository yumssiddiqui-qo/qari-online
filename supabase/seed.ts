import "dotenv/config";
import argon2 from "argon2";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

interface KycSeedItem {
  question_type: "AUDIO_RECITATION" | "PRONUNCIATION_MCQ" | "TAJWEED_MCQ";
  topic: string;
  prompt_en: string;
  arabic_text: string;
  highlighted_segment?: string;
  audio_sample_url?: string;
  options?: { id: string; label: string }[];
  correct_option_id?: string;
  difficulty: "FOUNDATION" | "STANDARD" | "ADVANCED";
  is_placeholder: boolean;
}

/**
 * 40 Sample KYC Questions — ALL MARKED AS PLACEHOLDERS (is_placeholder = true)
 * Must be reviewed and approved by a qualified Qari / Ijazah holder before production launch.
 */
const KYC_BANK_PLACEHOLDERS: KycSeedItem[] = [
  // 10 Audio Recitation prompts
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah Al-Fatihah (1:1-4)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite Surah Al-Fatihah verses 1 to 4 clearly with full Tajweed and proper Madd.",
    arabic_text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ",
    difficulty: "FOUNDATION",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah Al-Ikhlas (112:1-4)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite Surah Al-Ikhlas demonstrating Qalqalah Kubra on the final Dal.",
    arabic_text: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ",
    difficulty: "FOUNDATION",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah Al-Falaq (113:1-5)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite Surah Al-Falaq with clear Qalqalah and Ghunnah on 'Min sharri'.",
    arabic_text: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ",
    difficulty: "FOUNDATION",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah An-Nas (114:1-6)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite Surah An-Nas applying full 2-count Ghunnah on Mushaddadah Noon.",
    arabic_text: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ",
    difficulty: "FOUNDATION",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Ayat al-Kursi Opening (2:255)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite the opening of Ayat al-Kursi with proper Madd Munfasil and Idgham.",
    arabic_text: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ",
    difficulty: "STANDARD",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah Al-Asr (103:1-3)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite Surah Al-Asr maintaining Tafkheem on Ra when stopping.",
    arabic_text: "وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ",
    difficulty: "STANDARD",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah Al-Kawthar (108:1-3)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite Surah Al-Kawthar with Madd Muttasil/Munfasil and Izhar Halqi on 'Wanhar'.",
    arabic_text: "إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ ۝ فَصَلِّ لِرَبِّكَ وَانْحَرْ ۝ إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ",
    difficulty: "STANDARD",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah Al-Mulk Opening (67:1-2)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite the opening two verses of Surah Al-Mulk with balanced Tafkheem and Tarqeeq.",
    arabic_text: "تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
    difficulty: "ADVANCED",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah Al-Qadr (97:1-3)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite Surah Al-Qadr with clear Madd Muttasil on 'Al-Malaikah'.",
    arabic_text: "إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ ۝ وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ",
    difficulty: "STANDARD",
    is_placeholder: true,
  },
  {
    question_type: "AUDIO_RECITATION",
    topic: "Surah Ash-Sharh (94:1-4)",
    prompt_en: "[PLACEHOLDER - Qari Review Required] Recite Surah Ash-Sharh observing Ikhfa Haqiqi in 'Anqada'.",
    arabic_text: "أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ ۝ وَوَضَعْنَا عَنكَ وِزْرَكَ ۝ الَّذِي أَنقَضَ ظَهْرَكَ",
    difficulty: "ADVANCED",
    is_placeholder: true,
  },

  // 15 Pronunciation / Makharij MCQs
  ...[
    {
      topic: "Makhraj of Qaf (ق)",
      prompt_en: "[PLACEHOLDER] Where is the articulation point (Makhraj) of the letter ق (Qaf)?",
      arabic_text: "قُلْ هُوَ اللَّهُ أَحَدٌ",
      highlighted_segment: "ق",
      options: [
        { id: "a", label: "Deepest part of the tongue touching the soft palate" },
        { id: "b", label: "Tip of the tongue touching the upper gums" },
        { id: "c", label: "Middle of the throat (Wasat al-Halq)" },
        { id: "d", label: "Both lips pressed tightly together" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Makhraj of Ha (ح)",
      prompt_en: "[PLACEHOLDER] Which part of the throat produces the letter ح (Ha)?",
      arabic_text: "الْحَمْدُ لِلَّهِ",
      highlighted_segment: "ح",
      options: [
        { id: "a", label: "Deepest part of the throat (Adna/Aqsa)" },
        { id: "b", label: "Middle of the throat (Wasat al-Halq)" },
        { id: "c", label: "Closest part of the throat (Adna al-Halq)" },
        { id: "d", label: "Nasal passage (Al-Khayshoom)" },
      ],
      correct_option_id: "b",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Makhraj of Dad (ض)",
      prompt_en: "[PLACEHOLDER] How is the letter ض (Dad) properly articulated?",
      arabic_text: "وَلَا الضَّالِّينَ",
      highlighted_segment: "ض",
      options: [
        { id: "a", label: "Side edge(s) of the tongue against upper molars" },
        { id: "b", label: "Tip of the tongue between the front teeth" },
        { id: "c", label: "Middle of the tongue against the hard palate" },
        { id: "d", label: "Upper front teeth on the lower lip" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Makhraj of Fa (ف)",
      prompt_en: "[PLACEHOLDER] Identify the correct Makhraj for the letter ف (Fa).",
      arabic_text: "فِي جِيدِهَا",
      highlighted_segment: "ف",
      options: [
        { id: "a", label: "Edge of upper front teeth with wet part of lower lip" },
        { id: "b", label: "Both lips rounded without touching" },
        { id: "c", label: "Tip of the tongue with lower incisors" },
        { id: "d", label: "Deep throat with slight vibration" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Makhraj of Ghayn (غ)",
      prompt_en: "[PLACEHOLDER] Where does the letter غ (Ghayn) originate?",
      arabic_text: "غَيْرِ الْمَغْضُوبِ",
      highlighted_segment: "غ",
      options: [
        { id: "a", label: "Closest part of the throat (Adna al-Halq)" },
        { id: "b", label: "Deepest part of the throat (Aqsa al-Halq)" },
        { id: "c", label: "Side of the tongue with upper canines" },
        { id: "d", label: "Hard palate with raised tongue tip" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Makhraj of Tha (ث)",
      prompt_en: "[PLACEHOLDER] Which articulation produces ث (Tha) vs س (Seen)?",
      arabic_text: "مِثْقَالَ ذَرَّةٍ",
      highlighted_segment: "ث",
      options: [
        { id: "a", label: "Tip of tongue touching edge of upper front incisors" },
        { id: "b", label: "Tip of tongue near lower incisors with whistling" },
        { id: "c", label: "Middle of tongue pressed against hard palate" },
        { id: "d", label: "Sides of tongue against upper premolars" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Makhraj of Jeem (ج)",
      prompt_en: "[PLACEHOLDER] Where is the letter ج (Jeem) articulated?",
      arabic_text: "جَنَّاتٍ تَجْرِي",
      highlighted_segment: "ج",
      options: [
        { id: "a", label: "Middle of the tongue against the roof (hard palate)" },
        { id: "b", label: "Tip of the tongue behind upper teeth" },
        { id: "c", label: "Back of the tongue against soft palate" },
        { id: "d", label: "Middle of the throat" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Heavy vs Light Lam in Allah",
      prompt_en: "[PLACEHOLDER] In بِسْمِ اللَّهِ, how is the Lam in the name of Allah pronounced?",
      arabic_text: "بِسْمِ اللَّهِ",
      highlighted_segment: "اللَّهِ",
      options: [
        { id: "a", label: "Tarqeeq (light) because it is preceded by a Kasrah" },
        { id: "b", label: "Tafkheem (heavy) in all positions" },
        { id: "c", label: "With Qalqalah upon continuation" },
        { id: "d", label: "With Ikhfa on the Meem" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Sifaat: Isti'la Letters",
      prompt_en: "[PLACEHOLDER] Which group contains the seven permanent heavy (Isti'la) letters?",
      arabic_text: "خُصَّ ضَغْطٍ قِظْ",
      highlighted_segment: "خ ص ض غ ط ق ظ",
      options: [
        { id: "a", label: "خ ص ض غ ط ق ظ" },
        { id: "b", label: "ق ط ب ج د" },
        { id: "c", label: "ي ر م ل و ن" },
        { id: "d", label: "ف ح ث ه ش خ ص" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Makhraj of Al-Khayshoom",
      prompt_en: "[PLACEHOLDER] Which sound exits exclusively from Al-Khayshoom (nasal passage)?",
      arabic_text: "إِنَّا أَعْطَيْنَاكَ",
      highlighted_segment: "نَّ",
      options: [
        { id: "a", label: "Ghunnah" },
        { id: "b", label: "Qalqalah" },
        { id: "c", label: "Hams" },
        { id: "d", label: "Safeer" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Hams Letters",
      prompt_en: "[PLACEHOLDER] Which mnemonic lists the letters of Hams (breath flow)?",
      arabic_text: "فَحَثَّهُ شَخْصٌ سَكَتْ",
      highlighted_segment: "ت ك",
      options: [
        { id: "a", label: "فَحَثَّهُ شَخْصٌ سَكَتْ" },
        { id: "b", label: "أَجِدْ قَطٍ بَكَتْ" },
        { id: "c", label: "لِنْ عُمَرْ" },
        { id: "d", label: "قُطْبُ جَدٍّ" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Ra Tafkheem Rule",
      prompt_en: "[PLACEHOLDER] When is the letter ر (Ra) read heavy (Tafkheem) in الرَّحْمَٰنِ?",
      arabic_text: "الرَّحْمَٰنِ",
      highlighted_segment: "رَّ",
      options: [
        { id: "a", label: "When it carries a Fathah or Dammah" },
        { id: "b", label: "Only when it carries a Kasrah" },
        { id: "c", label: "Only when preceded by Ya Sakinah" },
        { id: "d", label: "Never — Ra is always light" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Makhraj of Ayn (ع)",
      prompt_en: "[PLACEHOLDER] What distinguishes ع (Ayn) from ء (Hamzah) in articulation?",
      arabic_text: "نَعْبُدُ",
      highlighted_segment: "عْ",
      options: [
        { id: "a", label: "ع is from the middle throat (Wasat al-Halq); ء is from the deepest throat" },
        { id: "b", label: "Both originate from the lips" },
        { id: "c", label: "ع originates from the nasal cavity" },
        { id: "d", label: "ء originates from the tip of the tongue" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Safeer (Whistling) Letters",
      prompt_en: "[PLACEHOLDER] Which three letters possess the characteristic of Safeer?",
      arabic_text: "الصِّرَاطَ الْمُسْتَقِيمَ",
      highlighted_segment: "ص س ز",
      options: [
        { id: "a", label: "ص ز س" },
        { id: "b", label: "ش ج ي" },
        { id: "c", label: "ظ ذ ث" },
        { id: "d", label: "ط د ت" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Makhraj of Waw Ghayr Maddiyyah",
      prompt_en: "[PLACEHOLDER] How is a consonant و (Waw) articulated compared to a Madd Waw?",
      arabic_text: "وَلَا الضَّالِّينَ",
      highlighted_segment: "وَ",
      options: [
        { id: "a", label: "Rounding both lips with slight contact from Al-Shafatan" },
        { id: "b", label: "From the empty space of mouth & throat (Al-Jawf)" },
        { id: "c", label: "From the deepest throat" },
        { id: "d", label: "Tip of tongue on upper palate" },
      ],
      correct_option_id: "a",
      difficulty: "ADVANCED" as const,
    },
  ].map((item) => ({
    ...item,
    question_type: "PRONUNCIATION_MCQ" as const,
    is_placeholder: true,
  })),

  // 15 Tajweed Rules MCQs
  ...[
    {
      topic: "Noon Sakinah: Izhar Halqi",
      prompt_en: "[PLACEHOLDER] Which Tajweed rule applies to مِنْ خَوْفٍ?",
      arabic_text: "الَّذِي أَطْعَمَهُم مِّن جُوعٍ وَآمَنَهُم مِّنْ خَوْفٍ",
      highlighted_segment: "مِنْ خَوْفٍ",
      options: [
        { id: "a", label: "Izhar Halqi (clear pronunciation without extra Ghunnah)" },
        { id: "b", label: "Ikhfa Haqiqi" },
        { id: "c", label: "Idgham bi Ghunnah" },
        { id: "d", label: "Iqlab" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Noon Sakinah: Iqlab",
      prompt_en: "[PLACEHOLDER] In سَمِيعٌ بَصِيرٌ, what happens to the Tanween before ب?",
      arabic_text: "إِنَّ اللَّهَ سَمِيعٌ بَصِيرٌ",
      highlighted_segment: "سَمِيعٌ بَصِيرٌ",
      options: [
        { id: "a", label: "Iqlab — converts into a hidden Meem with 2-count Ghunnah" },
        { id: "b", label: "Izhar — pronounced clearly with no nasalization" },
        { id: "c", label: "Idgham bila Ghunnah" },
        { id: "d", label: "Qalqalah Sughra" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Idgham bila Ghunnah",
      prompt_en: "[PLACEHOLDER] Which letters cause Idgham WITHOUT Ghunnah after Noon Sakinah or Tanween?",
      arabic_text: "مِن رَّبِّهِمْ",
      highlighted_segment: "مِن رَّ",
      options: [
        { id: "a", label: "ل and ر" },
        { id: "b", label: "ي ن م و" },
        { id: "c", label: "ء ه ع ح غ خ" },
        { id: "d", label: "ق ط ب ج د" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Ikhfa Haqiqi",
      prompt_en: "[PLACEHOLDER] Identify the rule in مِن شَرِّ مَا خَلَقَ:",
      arabic_text: "مِن شَرِّ مَا خَلَقَ",
      highlighted_segment: "مِن شَ",
      options: [
        { id: "a", label: "Ikhfa Haqiqi (2-count light Ghunnah)" },
        { id: "b", label: "Izhar Shafawi" },
        { id: "c", label: "Idgham Mutamathilayn" },
        { id: "d", label: "Iqlab" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Qalqalah Letters",
      prompt_en: "[PLACEHOLDER] Which five letters belong to Qalqalah?",
      arabic_text: "قُطْبُ جَدٍّ",
      highlighted_segment: "ق ط ب ج د",
      options: [
        { id: "a", label: "ق ط ب ج د" },
        { id: "b", label: "ي ر م ل و ن" },
        { id: "c", label: "خ ص ض غ ط" },
        { id: "d", label: "ث ذ ظ س ز" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Meem Sakinah: Ikhfa Shafawi",
      prompt_en: "[PLACEHOLDER] What rule applies when Meem Sakinah is followed by Ba (ب)?",
      arabic_text: "تَرْمِيهِم بِحِجَارَةٍ",
      highlighted_segment: "تَرْمِيهِم بِ",
      options: [
        { id: "a", label: "Ikhfa Shafawi (2-count Ghunnah)" },
        { id: "b", label: "Izhar Halqi" },
        { id: "c", label: "Idgham bila Ghunnah" },
        { id: "d", label: "Madd Lazim" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Meem Sakinah: Idgham Shafawi",
      prompt_en: "[PLACEHOLDER] What rule occurs in لَهُم مَّغْفِرَةٌ?",
      arabic_text: "لَهُم مَّغْفِرَةٌ",
      highlighted_segment: "لَهُم مَّ",
      options: [
        { id: "a", label: "Idgham Shafawi (Idgham Mithlayn Saghir with Ghunnah)" },
        { id: "b", label: "Izhar Shafawi" },
        { id: "c", label: "Iqlab" },
        { id: "d", label: "Qalqalah Kubra" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Madd Wajib Muttasil",
      prompt_en: "[PLACEHOLDER] In إِذَا جَاءَ نَصْرُ اللَّهِ, how many counts is Madd Wajib Muttasil in Hafs 'an Asim?",
      arabic_text: "إِذَا جَاءَ نَصْرُ اللَّهِ",
      highlighted_segment: "جَاءَ",
      options: [
        { id: "a", label: "4 or 5 harakat (counts)" },
        { id: "b", label: "2 harakat only" },
        { id: "c", label: "1 harakah" },
        { id: "d", label: "Always 6 harakat" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Madd Lazim Kalimi Muthaqqal",
      prompt_en: "[PLACEHOLDER] In وَلَا الضَّالِّينَ, why is the Alif elongated for 6 counts?",
      arabic_text: "وَلَا الضَّالِّينَ",
      highlighted_segment: "الضَّالِّينَ",
      options: [
        { id: "a", label: "Madd Lazim Kalimi Muthaqqal (Madd letter followed by Shaddah)" },
        { id: "b", label: "Madd Tabee'i" },
        { id: "c", label: "Madd Arid lis-Sukoon" },
        { id: "d", label: "Madd Leen" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Madd Arid lis-Sukoon",
      prompt_en: "[PLACEHOLDER] When stopping on الْعَالَمِينَ, which Madd durations are permitted in Hafs?",
      arabic_text: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
      highlighted_segment: "الْعَالَمِينَ",
      options: [
        { id: "a", label: "2, 4, or 6 counts (consistent within a sitting)" },
        { id: "b", label: "Exactly 1 count" },
        { id: "c", label: "5 counts mandatory" },
        { id: "d", label: "No Madd permitted" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Izhar Mutlaq Exception",
      prompt_en: "[PLACEHOLDER] Why is الدُّنْيَا NOT read with Idgham despite Noon Sakinah before Ya?",
      arabic_text: "الدُّنْيَا",
      highlighted_segment: "نْيَ",
      options: [
        { id: "a", label: "Izhar Mutlaq — Noon Sakinah and Ya occur inside the same word" },
        { id: "b", label: "Because Ya is a heavy letter" },
        { id: "c", label: "Because of Qalqalah" },
        { id: "d", label: "Because it is preceded by Dammah" },
      ],
      correct_option_id: "a",
      difficulty: "ADVANCED" as const,
    },
    {
      topic: "Qalqalah Strength Levels",
      prompt_en: "[PLACEHOLDER] Which example demonstrates Qalqalah Kubra (strongest bounce)?",
      arabic_text: "تَبَّتْ يَدَا أَبِي لَهَبٍ وَتَبَّ",
      highlighted_segment: "وَتَبَّ",
      options: [
        { id: "a", label: "Stopping on a Mushaddad Qalqalah letter like وَتَبَّ" },
        { id: "b", label: "A Qalqalah letter in the middle of a word like يَدْخُلُونَ" },
        { id: "c", label: "A vowelled Qalqalah letter in the middle of a verse" },
        { id: "d", label: "Meem Sakinah before Fa" },
      ],
      correct_option_id: "a",
      difficulty: "ADVANCED" as const,
    },
    {
      topic: "Ghunnah Duration",
      prompt_en: "[PLACEHOLDER] What is the standard duration of Ghunnah on نّ and مّ (Mushaddadah)?",
      arabic_text: "إِنَّ اللَّهَ",
      highlighted_segment: "نَّ",
      options: [
        { id: "a", label: "2 harakat (counts)" },
        { id: "b", label: "0 counts" },
        { id: "c", label: "6 counts" },
        { id: "d", label: "4 to 5 counts" },
      ],
      correct_option_id: "a",
      difficulty: "FOUNDATION" as const,
    },
    {
      topic: "Madd Badal",
      prompt_en: "[PLACEHOLDER] Which word illustrates Madd Badal (Hamzah preceding the Madd letter)?",
      arabic_text: "آمَنُوا وَعَمِلُوا",
      highlighted_segment: "آمَنُوا",
      options: [
        { id: "a", label: "آمَنُوا (2 counts in Hafs)" },
        { id: "b", label: "السَّمَاءِ" },
        { id: "c", label: "الضَّالِّينَ" },
        { id: "d", label: "خَوْفٍ" },
      ],
      correct_option_id: "a",
      difficulty: "STANDARD" as const,
    },
    {
      topic: "Saktah in Surah Al-Kahf / Qiyamah",
      prompt_en: "[PLACEHOLDER] What does a small س (Seen) above a word like مَنْ ۜ رَاقٍ signify in Hafs?",
      arabic_text: "وَقِيلَ مَنْ ۜ رَاقٍ",
      highlighted_segment: "مَنْ ۜ رَاقٍ",
      options: [
        { id: "a", label: "Saktah — brief pause (~2 counts) without taking a breath" },
        { id: "b", label: "Mandatory stop and breath" },
        { id: "c", label: "Idgham bila Ghunnah" },
        { id: "d", label: "Imalah" },
      ],
      correct_option_id: "a",
      difficulty: "ADVANCED" as const,
    },
  ].map((item) => ({
    ...item,
    question_type: "TAJWEED_MCQ" as const,
    is_placeholder: true,
  })),
];

async function seed() {
  console.log("Seeding Qari Online database...");

  // 1. Seed SUPER_ADMIN
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@qarionline.com").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!StrongAdmin";
  const adminName = process.env.SEED_ADMIN_NAME || "Qari Online Super Admin";

  const { data: existingAdmin } = await supabase
    .from("users")
    .select("id")
    .eq("email", adminEmail)
    .maybeSingle();

  if (!existingAdmin) {
    const passwordHash = await argon2.hash(adminPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    const { error } = await supabase.from("users").insert({
      email: adminEmail,
      password_hash: passwordHash,
      full_name: adminName,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      email_verified: true,
      email_verified_at: new Date().toISOString(),
      timezone: "UTC",
      preferred_currency: "USD",
    });
    if (error) throw error;
    console.log("Seeded SUPER_ADMIN:", adminEmail);
  } else {
    console.log("SUPER_ADMIN already exists:", adminEmail);
  }

  // 2. Seed Plans (Starter $15, Growth $30, Premium $45)
  const plans = [
    {
      slug: "starter",
      name: "Starter",
      description: "Ideal for beginners building a steady weekly Quran habit.",
      monthly_price_usd_cents: 1500,
      country_prices: { USD: 1500, GBP: 1200, CAD: 2000, AUD: 2300, AED: 5500 },
      classes_per_month: 4,
      class_duration_minutes: 30,
      features: [
        "4 live 1-on-1 classes per month (30 min)",
        "KYC-tested verified Qari or female teacher",
        "Interactive Uthmani Mushaf with Tajweed colors",
        "Saved lesson checkpoints & progress reports",
      ],
      is_featured: false,
      is_active: true,
      sort_order: 1,
    },
    {
      slug: "growth",
      name: "Growth",
      description: "Our most popular plan for consistent Tajweed, Nazra, or Hifz progress.",
      monthly_price_usd_cents: 3000,
      country_prices: { USD: 3000, GBP: 2400, CAD: 4100, AUD: 4600, AED: 11000 },
      classes_per_month: 8,
      class_duration_minutes: 30,
      features: [
        "8 live 1-on-1 classes per month (30 min)",
        "Dedicated teacher + flexible rescheduling",
        "Weekly homework & audio feedback",
        "Parent multi-child dashboard access",
        "Priority support & offline Tajweed course",
      ],
      is_featured: true,
      is_active: true,
      sort_order: 2,
    },
    {
      slug: "premium",
      name: "Premium",
      description: "Accelerated 45-minute sessions for Hifz, Ijazah track, and families.",
      monthly_price_usd_cents: 4500,
      country_prices: { USD: 4500, GBP: 3600, CAD: 6100, AUD: 6900, AED: 16500 },
      classes_per_month: 12,
      class_duration_minutes: 45,
      features: [
        "12 live 1-on-1 classes per month (45 min)",
        "Senior Ijazah-certified scholars",
        "Custom Hifz revision tracker & monthly assessment",
        "Shareable across siblings in parent account",
        "24/7 priority human support",
      ],
      is_featured: false,
      is_active: true,
      sort_order: 3,
    },
  ];

  for (const plan of plans) {
    const { error } = await supabase.from("plans").upsert(plan, { onConflict: "slug" });
    if (error) throw error;
  }
  console.log("Seeded 3 plans (Starter, Growth, Premium).");

  // 3. Seed 40 Placeholder KYC Questions if fewer than 40 exist
  const { count: kycCount } = await supabase
    .from("kyc_questions")
    .select("*", { count: "exact", head: true });

  if ((kycCount ?? 0) < 40) {
    await supabase.from("kyc_questions").delete().eq("is_placeholder", true);
    const { error } = await supabase.from("kyc_questions").insert(KYC_BANK_PLACEHOLDERS);
    if (error) throw error;
    console.log(`Seeded ${KYC_BANK_PLACEHOLDERS.length} placeholder KYC questions.`);
  } else {
    console.log(`KYC bank already has ${kycCount} items.`);
  }

  // 4. Seed 3 Verified Showcase Teachers for Public Directory & Smoke Tests
  const sampleTeachers = [
    {
      email: "ustadh.yusuf@qarionline.example",
      full_name: "Ustadh Yusuf Al-Mansoor",
      slug: "ustadh-yusuf-al-mansoor",
      gender: "MALE" as const,
      headline: "Al-Azhar Ijazah Holder in Hafs 'an Asim • 11 Years Teaching",
      bio: "Warm, structured one-to-one instruction in Nazra, Tajweed, and Hifz for adults and children aged 6+.",
      languages: ["English", "Arabic"],
      specialties: ["Tajweed", "Hifz", "Nazra"],
      qualifications: ["Ijazah in Hafs 'an Asim", "Al-Azhar Tajweed Diploma"],
      hourly_rate_usd_cents: 1500,
      years_experience: 11,
      teaches_kids: true,
      teaches_adults: true,
    },
    {
      email: "ustadha.amina@qarionline.example",
      full_name: "Ustadha Amina Siddiqui",
      slug: "ustadha-amina-siddiqui",
      gender: "FEMALE" as const,
      headline: "Female Hafizah & Tajweed Specialist for Sisters & Kids",
      bio: "Gentle, encouraging methodology helping sisters and young learners build confident fluency and love for the Quran.",
      languages: ["English", "Urdu", "Arabic"],
      specialties: ["Tajweed", "Nazra", "Islamic Studies"],
      qualifications: ["Hafizah of the Quran", "Certified Tajweed Instructor"],
      hourly_rate_usd_cents: 1500,
      years_experience: 8,
      teaches_kids: true,
      teaches_adults: true,
    },
    {
      email: "qari.tariq@qarionline.example",
      full_name: "Qari Tariq Al-Qudsi",
      slug: "qari-tariq-al-qudsi",
      gender: "MALE" as const,
      headline: "Ten Qira'at Scholar • Hifz & Tafseer Mentor",
      bio: "Specialized in intensive memorization plans, revision schedules, and deep Tadabbur for teens and adults.",
      languages: ["English", "Arabic", "French"],
      specialties: ["Hifz", "Tafseer", "Arabic"],
      qualifications: ["Ijazah in Qira'at", "BA Islamic Studies"],
      hourly_rate_usd_cents: 2000,
      years_experience: 14,
      teaches_kids: true,
      teaches_adults: true,
    },
  ];

  const demoPasswordHash = await argon2.hash("DemoTeacher123!", {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  for (const t of sampleTeachers) {
    let userId: string;
    const { data: existingUser } = await supabase
      .from("users")
      .select("id")
      .eq("email", t.email)
      .maybeSingle();

    if (existingUser) {
      userId = existingUser.id;
    } else {
      const { data: insertedUser, error: uErr } = await supabase
        .from("users")
        .insert({
          email: t.email,
          password_hash: demoPasswordHash,
          full_name: t.full_name,
          role: "TEACHER",
          status: "ACTIVE",
          email_verified: true,
          email_verified_at: new Date().toISOString(),
          timezone: "UTC",
        })
        .select("id")
        .single();
      if (uErr) throw uErr;
      userId = insertedUser.id;
    }

    const { data: teacherRow, error: tErr } = await supabase
      .from("teachers")
      .upsert(
        {
          user_id: userId,
          slug: t.slug,
          gender: t.gender,
          headline: t.headline,
          bio: t.bio,
          languages: t.languages,
          specialties: t.specialties,
          qualifications: t.qualifications,
          hourly_rate_usd_cents: t.hourly_rate_usd_cents,
          years_experience: t.years_experience,
          teaches_kids: t.teaches_kids,
          teaches_adults: t.teaches_adults,
          status: "ACTIVE",
          kyc_approved_at: new Date().toISOString(),
          rating_avg: 4.95,
          rating_count: 18,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();
    if (tErr) throw tErr;

    // Ensure availability blocks exist for each day
    const { count: availCount } = await supabase
      .from("availability")
      .select("*", { count: "exact", head: true })
      .eq("teacher_id", teacherRow.id);

    if ((availCount ?? 0) === 0) {
      const slots = [1, 2, 3, 4, 5, 6].map((day) => ({
        teacher_id: teacherRow.id,
        day_of_week: day,
        start_minute: 540, // 09:00 UTC
        end_minute: 1200, // 20:00 UTC
        is_active: true,
      }));
      await supabase.from("availability").insert(slots);
    }
  }

  console.log("Seed completed successfully.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
