export interface FaqItem {
  id: string;
  category: "Getting Started" | "Pricing & Billing" | "Teachers & Safeguarding" | "Technical";
  question: string;
  answer: string;
  keywords: string[];
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "free-trial",
    category: "Getting Started",
    question: "How does the free trial class work?",
    answer:
      "Every new student or parent gets one complimentary 25-minute 1-on-1 assessment class with a KYC-verified teacher. No credit card is required to book your trial.",
    keywords: ["trial", "free", "demo", "assessment", "first class"],
  },
  {
    id: "pricing-plans",
    category: "Pricing & Billing",
    question: "What are the monthly plans and prices?",
    answer:
      "We offer three transparent monthly plans: Starter at $15/month (4 classes, 30 min each), Growth at $30/month (8 classes, 30 min each), and Premium at $45/month (12 classes, 45 min each). We also support local currency display in USD, GBP, CAD, AUD, and AED, plus custom family plans.",
    keywords: ["price", "pricing", "cost", "starter", "growth", "premium", "currency", "gbp", "cad", "aud", "aed"],
  },
  {
    id: "custom-family-plan",
    category: "Pricing & Billing",
    question: "Can I book for multiple children or request a custom schedule?",
    answer:
      "Yes! A single parent account can manage multiple child profiles, switch between children, and track each child's checkpoint and homework separately. If you need a custom class frequency, submit a Custom Plan Request and our admin team will send a tailored quote.",
    keywords: ["family", "children", "kids", "siblings", "custom plan", "quote", "parent"],
  },
  {
    id: "cancellation-refund",
    category: "Pricing & Billing",
    question: "What is your cancellation and refund policy?",
    answer:
      "You can cancel or reschedule a class at least 6 hours before start time at no charge. Monthly subscriptions can be cancelled anytime before renewal, and unused full months within 7 days of charge are eligible for a prorated refund.",
    keywords: ["cancel", "refund", "reschedule", "policy", "money back"],
  },
  {
    id: "teacher-kyc",
    category: "Teachers & Safeguarding",
    question: "How are teachers verified and tested?",
    answer:
      "Every teacher passes a mandatory 8-minute timed KYC assessment featuring randomized Makharij & Tajweed questions and live recorded Quran recitation reviewed by our senior Qari panel, alongside credential verification (Ijazah, Hafiz, Tajweed certificates).",
    keywords: ["teacher", "verified", "kyc", "ijazah", "hafiz", "qualifications", "quality"],
  },
  {
    id: "female-teachers",
    category: "Teachers & Safeguarding",
    question: "Do you have female Quran teachers for sisters and children?",
    answer:
      "Yes. You can filter our teacher directory specifically for verified female teachers (Ustadhas) for sisters, mothers, and young children.",
    keywords: ["female", "sister", "women", "lady", "ustadha", "girls"],
  },
  {
    id: "child-safeguarding",
    category: "Teachers & Safeguarding",
    question: "How do you keep children safe during online classes?",
    answer:
      "Child safeguarding is built into our architecture: teachers never see a child's contact details, there is no private off-platform chat, classes are not recorded by default, and all sessions take place inside our secure LiveKit classroom with parental dashboard oversight.",
    keywords: ["safety", "safeguarding", "child", "privacy", "recording", "coppa", "uk"],
  },
  {
    id: "live-classroom-tech",
    category: "Technical",
    question: "Do I need to install Zoom or Skype?",
    answer:
      "No third-party video apps are needed. Classes run right inside your browser or installed Qari Online PWA using self-hosted LiveKit HD video paired with our synchronized Tajweed-colored Uthmani Mushaf.",
    keywords: ["zoom", "skype", "app", "browser", "video", "livekit", "mushaf", "pwa"],
  },
  {
    id: "offline-quran-learn",
    category: "Technical",
    question: "Can I use Qari Online offline or install it on my phone?",
    answer:
      "Yes! Qari Online is an installable Progressive Web App (PWA). The Quran text and Tajweed basics course are cached locally on your device for offline revision, and progress syncs automatically when you reconnect.",
    keywords: ["offline", "pwa", "install", "ios", "android", "iphone", "tajweed course"],
  },
  {
    id: "religious-rulings",
    category: "Teachers & Safeguarding",
    question: "Can the Help Bot or platform answer Fiqh or Fatwa questions?",
    answer:
      "No. Our Help Bot assists only with schedules, pricing, teacher discovery, and technical questions. Religious rulings (fatwas) are always referred to your qualified teacher or a recognized Islamic scholar.",
    keywords: ["fatwa", "fiqh", "ruling", "halal", "haram", "scholar"],
  },
];
