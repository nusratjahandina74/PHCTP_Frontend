import { createContext, useContext, useEffect, useState } from "react";

// ---------------------------------------------------------------------------
// Lightweight EN / বাংলা switch for the public website chrome. The choice is
// persisted in localStorage and reflected on <html lang>. Only the labels the
// public shell + landing page need are translated — the rest of the platform
// stays English, so this stays tiny and dependency-free.
// ---------------------------------------------------------------------------

const DICT = {
  en: {
    "nav.home": "Home",
    "nav.programmes": "Programmes",
    "nav.branches": "Branches",
    "nav.about": "About",
    "nav.gallery": "Gallery",
    "nav.transparency": "Transparency",
    "nav.contact": "Contact",
    "nav.login": "Login",
    "nav.donate": "Donate Now",

    "prog.school": "School Project",
    "prog.training": "PHCTP — Primary Health Care And Vocational Training Project",
    "prog.medical": "Primary Health Care Project",
    "prog.school.desc": "Quality schooling, scholarships and a caring environment for under-privileged children.",
    "prog.training.desc": "Hands-on vocational skills, recognised certification and employment linkage.",
    "prog.medical.desc": "Affordable OPD & IPD care, diagnostics, pharmacy and welfare discounts.",

    "home.heroCta1": "Explore Our Projects",
    "home.heroCta2": "Support / Donate",
    "home.impact": "Our impact, live",
    "home.programmes": "Three core programmes",
    "home.programmesSub": "One organisation, three ways we serve",
    "home.noticeBoard": "Notice Board",
    "home.newsEvents": "News & Events",
    "home.successStories": "Success Stories",
    "home.viewProject": "Visit Project Page",
    "home.mission": "Who we are",
    "home.noticesEmpty": "No notices have been published yet.",
    "home.newsEmpty": "No news has been published yet.",
    "home.storiesEmpty": "Success stories will appear here soon.",

    "stat.branches": "Total Branches",
    "stat.students": "School Students",
    "stat.trainees": "PHCTP Trainees",
    "stat.patients": "Patients Served",

    "footer.programmes": "Programmes",
    "footer.quickLinks": "Quick Links",
    "footer.contact": "Contact",
    "footer.courses": "Courses",
    "footer.findDoctor": "Find a Doctor",
    "footer.branchLocator": "Branch Locator",
    "footer.admission": "Online Admission",
    "footer.donate": "Donate",
    "footer.verify": "Verify Certificate / Card",
  },
  bn: {
    "nav.home": "হোম",
    "nav.programmes": "প্রকল্পসমূহ",
    "nav.branches": "শাখাসমূহ",
    "nav.about": "পরিচিতি",
    "nav.gallery": "গ্যালারি",
    "nav.transparency": "স্বচ্ছতা",
    "nav.contact": "যোগাযোগ",
    "nav.login": "লগইন",
    "nav.donate": "এখনই দান করুন",

    "prog.school": "বিদ্যালয় প্রকল্প",
    "prog.training": "পিএইচসিটিপি — প্রাথমিক স্বাস্থ্যসেবা ও কারিগরি প্রশিক্ষণ প্রকল্প",
    "prog.medical": "প্রাথমিক স্বাস্থ্যসেবা প্রকল্প",
    "prog.school.desc": "সুবিধাবঞ্চিত শিশুদের জন্য মানসম্মত শিক্ষা, বৃত্তি ও যত্নশীল পরিবেশ।",
    "prog.training.desc": "হাতে-কলমে কারিগরি দক্ষতা, স্বীকৃত সনদ ও কর্মসংস্থানের সংযোগ।",
    "prog.medical.desc": "সাশ্রয়ী ওপিডি ও আইপিডি সেবা, ডায়াগনস্টিক, ফার্মেসি এবং কল্যাণ ছাড়।",

    "home.heroCta1": "আমাদের প্রকল্প দেখুন",
    "home.heroCta2": "সহায়তা / দান করুন",
    "home.impact": "আমাদের প্রভাব",
    "home.programmes": "তিনটি মূল প্রকল্প",
    "home.programmesSub": "একটি প্রতিষ্ঠান, সেবার তিনটি পথ",
    "home.noticeBoard": "নোটিশ বোর্ড",
    "home.newsEvents": "সংবাদ ও ইভেন্ট",
    "home.successStories": "সফলতার গল্প",
    "home.viewProject": "প্রকল্প পৃষ্ঠা দেখুন",
    "home.mission": "আমরা কারা",
    "home.noticesEmpty": "এখনো কোনো নোটিশ প্রকাশিত হয়নি।",
    "home.newsEmpty": "এখনো কোনো সংবাদ প্রকাশিত হয়নি।",
    "home.storiesEmpty": "সফলতার গল্প শীঘ্রই এখানে প্রকাশিত হবে।",

    "stat.branches": "মোট শাখা",
    "stat.students": "বিদ্যালয়ের শিক্ষার্থী",
    "stat.trainees": "পিএইচসিটিপি প্রশিক্ষণার্থী",
    "stat.patients": "সেবা প্রাপ্ত রোগী",

    "footer.programmes": "প্রকল্পসমূহ",
    "footer.quickLinks": "দ্রুত লিংক",
    "footer.contact": "যোগাযোগ",
    "footer.courses": "কোর্স",
    "footer.findDoctor": "ডাক্তার খুঁজুন",
    "footer.branchLocator": "শাখা অনুসন্ধান",
    "footer.admission": "অনলাইন ভর্তি",
    "footer.donate": "দান করুন",
    "footer.verify": "সার্টিফিকেট / কার্ড যাচাই",
  },
};

const LanguageContext = createContext({ lang: "en", setLang: () => {}, toggle: () => {}, t: (k) => k });

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem("lang") || "en"; } catch { return "en"; }
  });

  useEffect(() => {
    try { localStorage.setItem("lang", lang); } catch { /* storage unavailable */ }
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (key) => DICT[lang]?.[key] ?? DICT.en[key] ?? key;
  const toggle = () => setLang((p) => (p === "en" ? "bn" : "en"));

  return <LanguageContext.Provider value={{ lang, setLang, toggle, t }}>{children}</LanguageContext.Provider>;
}

export const useLang = () => useContext(LanguageContext);

export function LanguageToggle({ className = "" }) {
  const { lang, toggle } = useLang();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle language"
      title={lang === "en" ? "বাংলায় দেখুন" : "View in English"}
      className={
        "inline-flex h-9 items-center justify-center gap-1 rounded-md border px-2.5 text-xs font-semibold transition-colors hover:bg-accent hover:text-accent-foreground " +
        className
      }
    >
      <span className={lang === "en" ? "opacity-100" : "opacity-50"}>EN</span>
      <span className="opacity-30">/</span>
      <span className={lang === "bn" ? "opacity-100" : "opacity-50"}>বাং</span>
    </button>
  );
}
