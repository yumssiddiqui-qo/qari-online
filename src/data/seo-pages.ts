import type { SupportedCurrency } from "@/lib/utils";

export interface SeoLandingData {
  slug: string;
  title: string;
  metaDescription: string;
  h1: string;
  eyebrow: string;
  intro: string;
  currency: SupportedCurrency;
  countryCode?: "US" | "GB" | "CA" | "AU";
  highlights: { title: string; detail: string }[];
  curriculumFocus: string[];
  ctaText: string;
}

export const SEO_LANDING_PAGES: Record<string, SeoLandingData> = {
  "online-quran-classes": {
    slug: "online-quran-classes",
    title: "Online Quran Classes 1-on-1 with Certified Qaris | Qari Online",
    metaDescription:
      "Join live 1-on-1 online Quran classes with KYC-verified male and female teachers. Interactive Uthmani Mushaf, flexible timezones, plans from $15/mo.",
    h1: "Live 1-on-1 Online Quran Classes Tailored to Your Pace",
    eyebrow: "Interactive Live Classroom",
    intro:
      "Learn Quran reading, Tajweed, and memorization from home with a dedicated verified teacher, synced Mushaf highlighting, and structured checkpoints after every lesson.",
    currency: "USD",
    highlights: [
      {
        title: "Synced Uthmani Mushaf",
        detail: "Your teacher guides your eyes word-by-word with live ayah highlighting and Tajweed colors.",
      },
      {
        title: "KYC-Tested Teachers",
        detail: "Every Qari completes timed Tajweed exams and recorded recitation review before teaching.",
      },
      {
        title: "Built for Busy Families",
        detail: "Schedule across timezones, manage multiple children, and track homework in one place.",
      },
    ],
    curriculumFocus: ["Nazra (Fluent Reading)", "Tajweed Mastery", "Hifz Memorization", "Tafseer & Meaning"],
    ctaText: "Book Your Free Trial Class",
  },
  "quran-teacher-for-kids": {
    slug: "quran-teacher-for-kids",
    title: "Online Quran Teacher for Kids | Safe 1-on-1 Lessons | Qari Online",
    metaDescription:
      "Patient, vetted online Quran teachers for kids aged 4–16. Parent dashboard, child safeguarding controls, and engaging Tajweed games.",
    h1: "Caring, Vetted Quran Teachers Who Inspire Kids to Love Reading",
    eyebrow: "Parent-Approved Safeguarding",
    intro:
      "Designed from the ground up for children and parents: zero unmonitored chat, strict safeguarding policies, multi-child parent switching, and gentle step-by-step Noorani Qaida to Mushaf progression.",
    currency: "USD",
    highlights: [
      {
        title: "Parent Multi-Child Portal",
        detail: "Switch between siblings effortlessly to view checkpoints, attendance, and homework.",
      },
      {
        title: "Child Safeguarding First",
        detail: "Teachers never access your child's contact info and classes are never recorded by default.",
      },
      {
        title: "Visual & Encouraging",
        detail: "Short 30-minute sessions keep young learners engaged with clear weekly milestones.",
      },
    ],
    curriculumFocus: ["Arabic Alphabet & Qaida", "Short Surahs & Salah", "Kids Tajweed Basics", "Islamic Manners"],
    ctaText: "Try a Kid-Friendly Class Free",
  },
  "learn-quran-online": {
    slug: "learn-quran-online",
    title: "Learn Quran Online for Adults & Beginners | Qari Online",
    metaDescription:
      "Start learning Quran online as an adult beginner or returning reader. Private 1-on-1 lessons with patient male & female instructors.",
    h1: "Learn Quran Online with Confidence — At Any Age or Level",
    eyebrow: "Adult & Beginner Friendly",
    intro:
      "Whether you are reading Arabic letters for the first time or polishing your fluency after years away, private 1-on-1 classes give you a judgment-free space to grow.",
    currency: "USD",
    highlights: [
      {
        title: "Private 1-on-1 Pace",
        detail: "No group embarrassment—repeat any ayah or Makhraj until you feel completely confident.",
      },
      {
        title: "Offline Tajweed Practice",
        detail: "Review Makharij, Ghunnah, and Madd rules offline in our built-in Learn module between classes.",
      },
      {
        title: "Real Checkpoints",
        detail: "Always know your exact Surah, Ayah, and next focus area before your session starts.",
      },
    ],
    curriculumFocus: ["Beginner Arabic Reading", "Fluency Correction", "Daily Surah Recitation", "Essential Tafseer"],
    ctaText: "Start Your Free Assessment",
  },
  "online-tajweed-classes": {
    slug: "online-tajweed-classes",
    title: "Online Tajweed Classes with Ijazah Scholars | Qari Online",
    metaDescription:
      "Master Makharij, Sifaat, Noon & Meem Sakinah, Qalqalah, and Madd in live 1-on-1 online Tajweed classes with interactive color-coded Mushaf.",
    h1: "Master Classical Tajweed with Real-Time Audio & Visual Guidance",
    eyebrow: "Ijazah-Standard Curriculum",
    intro:
      "Combine live recitation correction from an Ijazah-certified teacher with our color-coded Tajweed Mushaf and interactive offline rule drills.",
    currency: "USD",
    highlights: [
      {
        title: "Color-Coded Mushaf Legend",
        detail: "Spot Ghunnah, Ikhfa, Idgham, Iqlab, Qalqalah, and Madd immediately while reciting.",
      },
      {
        title: "Makharij Precision",
        detail: "Dedicated articulation feedback for heavy/light letters and throat consonants.",
      },
      {
        title: "Offline Rule Exercises",
        detail: "Practice listen-and-choose Tajweed drills anytime inside the PWA.",
      },
    ],
    curriculumFocus: ["Makharij al-Huruf", "Noon & Meem Sakinah", "Ahkam al-Madd", "Waqf & Ibtida"],
    ctaText: "Book a Tajweed Evaluation",
  },
  "female-quran-teacher": {
    slug: "female-quran-teacher",
    title: "Female Online Quran Teachers (Ustadhas) for Sisters & Kids | Qari Online",
    metaDescription:
      "Connect with KYC-verified female Quran teachers for sisters, mothers, and children. Private 1-on-1 Tajweed, Nazra, and Hifz classes.",
    h1: "Verified Female Quran Teachers for Sisters & Young Learners",
    eyebrow: "Dedicated Ustadhas",
    intro:
      "Filter directly for experienced Hafizat and Ijazah-certified female teachers who provide warm, comfortable 1-on-1 learning for women and children.",
    currency: "USD",
    highlights: [
      {
        title: "Verified Female Faculty",
        detail: "Every Ustadha passes our timed Tajweed exam, recitation check, and credential review.",
      },
      {
        title: "Private Sister-Only Sessions",
        detail: "Encrypted 1-on-1 LiveKit video classrooms with full camera and privacy controls.",
      },
      {
        title: "Flexible Timings",
        detail: "Book around school runs, work, and family schedules in your local timezone.",
      },
    ],
    curriculumFocus: ["Sisters Tajweed & Nazra", "Hifz for Women", "Kids Qaida & Surahs", "Tafseer Circles"],
    ctaText: "Browse Female Teachers",
  },
  "quran-memorization-online": {
    slug: "quran-memorization-online",
    title: "Online Quran Memorization (Hifz) Program | Qari Online",
    metaDescription:
      "Structured 1-on-1 online Hifz classes with Sabaq, Sabqi, and Manzil tracking. Dedicated Hafiz teachers and saved Mushaf checkpoints.",
    h1: "Structured Online Hifz with Daily Sabaq, Sabqi & Manzil Tracking",
    eyebrow: "Hifz & Revision Track",
    intro:
      "Build lasting memorization without burnout. Our Hifz teachers track your new lesson, recent revision, and long-term Manzil at every checkpoint.",
    currency: "USD",
    highlights: [
      {
        title: "Three-Tier Hifz Rhythm",
        detail: "Balanced pacing across Sabaq (new), Sabqi (recent), and Manzil (older Juz).",
      },
      {
        title: "45-Minute Premium Sessions",
        detail: "Extended 1-on-1 listening time with senior Huffaz and Qaris.",
      },
      {
        title: "Checkpoint Continuity",
        detail: "Every memorized ayah and revision target is saved cleanly to your progress log.",
      },
    ],
    curriculumFocus: ["Juz Amma Foundation", "Full Quran Hifz", "Mutashabihat Mastery", "Ijazah Preparation"],
    ctaText: "Start Your Hifz Plan",
  },
  us: {
    slug: "us",
    title: "Online Quran Classes USA | EST, CST & PST Schedules | Qari Online",
    metaDescription:
      "1-on-1 online Quran classes for US families across Eastern, Central, Mountain, and Pacific timezones. Plans starting at $15 USD/month.",
    h1: "Online Quran Classes for Families Across the United States",
    eyebrow: "United States • USD ($)",
    intro:
      "After-school and weekend 1-on-1 Quran classes scheduled seamlessly in EST, CST, MST, and PST with transparent USD pricing starting at $15/month.",
    currency: "USD",
    countryCode: "US",
    highlights: [
      { title: "All US Timezones", detail: "Morning, after-school, and weekend slots tailored to US school calendars." },
      { title: "USD Pricing from $15/mo", detail: "Starter ($15), Growth ($30), and Premium ($45) with no hidden fees." },
      { title: "COPPA-Minded Privacy", detail: "Strict parental consent and safeguarding controls built for American families." },
    ],
    curriculumFocus: ["After-School Kids Nazra", "Weekend Hifz", "Adult Tajweed", "Female Teachers"],
    ctaText: "Book Free Trial (USA)",
  },
  uk: {
    slug: "uk",
    title: "Online Quran Classes UK | GBP Pricing & UK Children's Code | Qari Online",
    metaDescription:
      "Live 1-on-1 online Quran classes for UK families in GMT/BST. Prices in GBP starting at £12/month. Built with UK Children's Code safeguarding.",
    h1: "Trusted Online Quran Classes for UK Families & Madrasah Support",
    eyebrow: "United Kingdom • GBP (£)",
    intro:
      "Evening and weekend 1-on-1 Quran lessons aligned with GMT/BST schedules, priced clearly in British Pounds (£) and designed around UK safeguarding standards.",
    currency: "GBP",
    countryCode: "GB",
    highlights: [
      { title: "GBP Pricing from £12/mo", detail: "Starter (£12), Growth (£24), and Premium (£36) with clear UK VAT-free billing." },
      { title: "UK Children's Code Aligned", detail: "No default recording, GDPR data export/deletion, and strict privacy defaults." },
      { title: "GMT / BST Friendly", detail: "Convenient after-school slots from 4 PM to 8 PM UK time." },
    ],
    curriculumFocus: ["Qaida & Nazra", "Tajweed Certification", "Hifz Revision", "Dedicated Ustadhas"],
    ctaText: "Book Free Trial (UK)",
  },
  ca: {
    slug: "ca",
    title: "Online Quran Classes Canada | CAD Pricing | Qari Online",
    metaDescription:
      "1-on-1 online Quran lessons for Canadian families in Toronto, Vancouver, Calgary, and Montreal. Plans from CA$20/month.",
    h1: "Flexible Online Quran Classes for Canadian Households",
    eyebrow: "Canada • CAD (CA$)",
    intro:
      "Connect with English, Arabic, Urdu, and French-speaking Quran teachers across every Canadian province with straightforward CAD pricing.",
    currency: "CAD",
    countryCode: "CA",
    highlights: [
      { title: "CAD Pricing from CA$20/mo", detail: "Transparent Canadian Dollar display across Starter, Growth, and Premium plans." },
      { title: "Bilingual Faculty", detail: "Find teachers fluent in English, French, Arabic, and Urdu." },
      { title: "Multi-Child Accounts", detail: "Manage siblings in one parent dashboard with zero scheduling friction." },
    ],
    curriculumFocus: ["Kids Quran Reading", "Tajweed Mastery", "French & English Support", "Hifz Program"],
    ctaText: "Book Free Trial (Canada)",
  },
  au: {
    slug: "au",
    title: "Online Quran Classes Australia | AUD Pricing & AEST/AWST | Qari Online",
    metaDescription:
      "Live 1-on-1 online Quran classes for Australian families in Sydney, Melbourne, Brisbane, and Perth. Plans starting at A$23/month.",
    h1: "Live 1-on-1 Online Quran Classes Across Australia",
    eyebrow: "Australia • AUD (A$)",
    intro:
      "Dedicated AEST, ACST, and AWST class times so families in Sydney, Melbourne, Brisbane, and Perth never have to wake up at odd hours.",
    currency: "AUD",
    countryCode: "AU",
    highlights: [
      { title: "AUD Pricing from A$23/mo", detail: "Clear Australian Dollar plan rates with instant free trial booking." },
      { title: "AEST & AWST Availability", detail: "Verified teachers available throughout Australian afternoons and weekends." },
      { title: "Offline PWA Revision", detail: "Study Tajweed rules on the commute or between lessons even without internet." },
    ],
    curriculumFocus: ["Kids Nazra & Qaida", "Tajweed Foundations", "Hifz & Revision", "Adult Beginners"],
    ctaText: "Book Free Trial (Australia)",
  },
};
