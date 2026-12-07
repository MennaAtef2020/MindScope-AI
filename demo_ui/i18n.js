/**
 * MindScope AI — Bilingual i18n Dictionary & Clinical Localization Helpers
 * Single source of truth for Arabic (RTL, default) and English (LTR).
 */
(function (global) {
  "use strict";

  const UI_TEXT = {
    ar: {
      pageTitle: "MindScope AI — المنصة السريرية المرجعية للصحة النفسية (ICD-11)",
      brandName: "MindScope AI",
      brandTag: "ICD-11",
      subtitle: "منصة ذكاء اصطناعي مرجعية لتحليل الأعراض والاضطرابات النفسية",
      noticePill: "مرجع تعليمي — لا يُغني عن التقييم الطبي",
      navCatalog: "دليل A–Z",
      navAnalyzer: "تحليل الأعراض",
      navRag: "الاستعلام المرجعي",
      navScreening: "مقاييس الفحص",
      navSystem: "النظام والنماذج",
      navAriaLabel: "التنقل الرئيسي",
      langToggleLabel: "English",
      langToggleAria: "التبديل إلى اللغة الإنجليزية",
      themeLight: "الوضع الفاتح",
      themeDark: "الوضع الداكن",
      themeToggleToDark: "تفعيل الوضع الداكن",
      themeToggleToLight: "تفعيل الوضع الفاتح",
      menuOpenAria: "فتح قائمة التنقل",
      menuCloseAria: "إغلاق قائمة التنقل",
      skipToContent: "تخطي إلى المحتوى الرئيسي",

      // Hero / Page Headers
      catalogEyebrow: "تصنيف منظمة الصحة العالمية ICD-11",
      catalogTitle: "دليل الاضطرابات النفسية A–Z",
      catalogDesc: "تصفح 94 اضطراباً وحالة نفسية مصنفة وفق معايير ICD-11 مع التعريفات، الأعراض الأساسية، والتشخيص التفريقي.",
      searchLabel: "البحث في الدليل",
      searchPlaceholder: "ابحث بالاسم بالعربية أو الإنجليزية أو كود ICD-11...",
      categoryFilterLabel: "تصفية حسب التصنيف",
      allCategories: "جميع التصنيفات",
      clearFilters: "إعادة ضبط الفلاتر",
      resultsCount: "عرض {count} من {total} حالة",
      letterAll: "الكل",

      // Detail Panel
      detailLoading: "جاري تحميل تفاصيل الاضطراب...",
      detailNotFound: "تعذر العثور على تفاصيل الاضطراب بالكود {code}.",
      detailCategory: "التصنيف:",
      detailUnspecified: "غير محدد",
      detailClose: "إغلاق",
      detailDef: "التعريف والوصف العام",
      detailNoDef: "لا يوجد وصف متاح.",
      detailCore: "الأعراض الأساسية",
      detailNoCore: "لا توجد أعراض أساسية مسجلة.",
      detailDiff: "التشخيص التفريقي",
      detailNoDiff: "لا توجد فروق تشخيصية مسجلة.",
      detailAssoc: "السمات والأعراض المصاحبة",
      detailNoAssoc: "غير متوفر",
      detailTreat: "العلاج والدعم",
      detailNoTreat: "يرجى مراجعة مختص في الصحة النفسية للحصول على خطة علاجية مناسبة.",
      detailWarn: "العلامات التحذيرية والمخاطر",
      detailNoWarn: "لا توجد علامات تحذيرية إضافية مسجلة.",
      detailScreening: "مقاييس الفحص المقترحة",
      detailRef: "المرجع:",
      detailAskRagBtn: "اسأل المساعد المرجعي عن هذا الاضطراب",

      // Analyzer Page
      analyzerEyebrow: "المعالجة اللغوية والنماذج الهجينة",
      analyzerTitle: "تحليل الأعراض وترتيب الاحتمالات",
      analyzerDesc: "أدخل وصف الأعراض بالعربية أو الإنجليزية لاستخراج السمات السريرية وترتيب التصنيفات المرجعية المحتملة.",
      symptomLabel: "وصف الأعراض",
      symptomPlaceholder: "اكتب الأعراض هنا بالعربية أو الإنجليزية... مثال: قلق مستمر وأرق وتعب وصعوبة في التركيز",
      quickExamplesLabel: "أمثلة سريعة:",
      example1Label: "قلق وأرق وتعب",
      example1Text: "أعاني من قلق مستمر وتوتر وأرق وصعوبة في النوم مع تعب وإرهاق طوال اليوم",
      example2Label: "حزن وفقدان الشغف",
      example2Text: "شعور مستمر بالحزن واليأس وفقدان الشغف مع صعوبة في التركيز وضعف الطاقة",
      example3Label: "نوبات هلع وخفقان",
      example3Text: "نوبات هلع مفاجئة مع خفقان وتسارع ضربات القلب وضيق تنفس وخوف شديد",
      durationLabel: "المدة",
      durationPlaceholder: "مثال: أسبوعين / 3 أشهر",
      severityLabel: "الشدة",
      severitySelectDefault: "اختر الشدة (اختياري)",
      severityMild: "بسيطة / خفيفة",
      severityModerate: "متوسطة",
      severitySevere: "شديدة",
      modelLabel: "نموذج التحليل",
      modelHybrid: "النموذج الهجين (Ensemble)",
      modelTransformer: "المحولات الدلالية (BioBERT / Semantic)",
      modelLstm: "الشبكات العميقة (BiLSTM)",
      modelMl: "التعلم الآلي الأساسي (TF-IDF + LogReg)",
      analyzeBtn: "تحليل الأعراض",
      analyzingBtn: "جاري التحليل...",
      safetyTitle: "تنبيه السلامة والتوعية:",
      safetyCrisisFallback: "يرجى التواصل الفوري مع مختص أو خط مساندة الطوارئ.",
      safetyNormalFallback: "نتائج مرجعية تعليمية وليست تشخيصاً طبياً.",
      extractedTitle: "الأعراض المستخرجة",
      extractedEmpty: "لم يتم رصد كلمات مفتاحية محددة؛ يُنصح بتفصيل الوصف.",
      presentStatus: "مرصود",
      durationSummary: "المدة:",
      severitySummary: "الشدة:",
      modelUsedSummary: "النموذج المستخدم:",
      relevanceLabel: "درجة التطابق",
      screeningToolsLabel: "مقاييس مقترحة:",
      openInCatalog: "عرض التفاصيل",

      // RAG Page
      ragEyebrow: "الاسترجاع المعزز بالمعرفة (RAG)",
      ragTitle: "اسأل قاعدة المعرفة السريرية",
      ragDesc: "اطرح سؤالاً بالعربية أو الإنجليزية للحصول على ملخص موثق من قاعدة بيانات ICD-11 مع الاستشهاد بالمراجع.",
      ragQuestionLabel: "سؤالك المرجعي",
      ragPlaceholder: "مثال: ما هي أعراض اضطراب القلق المعمم وطرق التعامل معه؟",
      ragExamplesLabel: "أسئلة مقترحة:",
      ragEx1Label: "اضطراب القلق المعمم",
      ragEx1Text: "ما هي أعراض اضطراب القلق المعمم وطرق التعامل معه؟",
      ragEx2Label: "نوبة الاكتئاب",
      ragEx2Text: "ما الفرق بين نوبة الاكتئاب واضطراب التكيف؟",
      ragEx3Label: "اضطراب ما بعد الصدمة",
      ragEx3Text: "ما هي الأعراض الأساسية لاضطراب كرب ما بعد الصدمة؟",
      ragAskBtn: "بحث وتوليد الإجابة",
      ragAskingBtn: "جاري البحث والتوليد...",
      ragSummaryTitle: "الملخص المرجعي",
      ragModeLabel: "وضع التوليد:",
      ragModeLocal: "استرجاع محلي TF-IDF",
      ragModeLlm: "نموذج لغوي معزز RAG",
      ragModeFallback: "وضع احتياطي",
      ragSourcesTitle: "المراجع المسترجعة:",

      // Screening Page
      screeningEyebrow: "أدوات التقييم القياسية",
      screeningTitle: "مقاييس الفحص الأولية",
      screeningDesc: "اختر مقياس PHQ-9 (الاكتئاب) أو GAD-7 (القلق) وأجب عن جميع الأسئلة لحساب الدرجة الأولية.",
      toolSelectLabel: "اختر المقياس",
      optPhq: "PHQ-9 — مقياس الاكتئاب (9 أسئلة)",
      optGad: "GAD-7 — مقياس القلق العام (7 أسئلة)",
      loadToolBtn: "تحميل المقياس",
      loadingToolBtn: "جاري التحميل...",
      submitScreeningBtn: "احسب النتيجة",
      submittingScreeningBtn: "جاري الحساب...",
      screeningProgress: "تمت الإجابة على {answered} من {total} أسئلة",
      screeningScoreLabel: "النتيجة الإجمالية",
      screeningBandLabel: "التصنيف الأولي",
      screeningResetBtn: "إعادة الاختبار",

      // System & Models Page
      systemEyebrow: "مراقبة البنية التحتية والنماذج",
      systemTitle: "حالة النظام والخدمات والنماذج",
      systemDesc: "متابعة حية لبوابة FastAPI وخدمات Flask المصغرة ومؤشرات أداء نماذج الذكاء الاصطناعي.",
      refreshSystemBtn: "تحديث الحالة",
      cardGatewayTitle: "بوابة API الرئيسية",
      cardDbTitle: "قاعدة البيانات والمصدر",
      cardDisordersTitle: "السجلات المحملة",
      cardServicesTitle: "الخدمات المصغرة (Flask)",
      statusOnline: "متصل",
      statusOffline: "غير متاح (وضع البوابة الموحدة)",
      statusConnected: "متصل بـ MongoDB",
      statusJsonFallback: "ملف JSON المحلي",
      svcDataName: "خدمة معالجة البيانات (5001)",
      svcPreprocessName: "خدمة المعالجة اللغوية (5002)",
      svcModelName: "خدمة النماذج وRAG (5003)",
      modelsComparisonTitle: "مقارنة أداء النماذج السريرية",
      metricTop1: "دقة Top-1",
      metricTop3: "دقة Top-3",
      metricF1: "درجة F1",
      modelUnavailable: "غير متاح (المكتبة غير مثبتة)",
      loadingSystem: "جاري فحص حالة النظام...",

      // Notifications / Toasts & Validation
      toastLangSwitched: "تم التبديل إلى اللغة العربية (RTL)",
      toastThemeDark: "تم تفعيل الوضع الداكن",
      toastThemeLight: "تم تفعيل الوضع الفاتح",
      toastEmptySymptom: "يرجى كتابة الأعراض أولاً قبل التحليل.",
      toastEmptyRag: "يرجى كتابة سؤالك أولاً قبل البحث.",
      toastAnalysisDone: "تم إكمال تحليل الأعراض بنجاح.",
      toastRagDone: "تم استرجاع المراجع وتوليد الإجابة.",
      toastToolLoaded: "تم تحميل أسئلة المقياس بنجاح.",
      toastScreeningDone: "تم حساب نتيجة الفحص الأولي.",
      toastIncompleteScreening: "يرجى الإجابة على جميع الأسئلة ({remaining} متبقية).",
      toastServerError: "تعذر الاتصال بالخادم. يرجى التأكد من تشغيل السيرفر والمحاولة مجدداً.",
      toastSystemRefreshed: "تم تحديث حالة النظام والنماذج.",

      // Footer
      footerBrandDesc: "منصة مرجعية تعليمية ثنائية اللغة لتحليل الأعراض والاضطرابات النفسية استناداً إلى التصنيف الدولي للأمراض ICD-11.",
      footerQuickLinks: "روابط سريعة",
      footerToolsTitle: "الأدوات والمقاييس",
      footerDisclaimerTitle: "إخلاء المسؤولية الطبية",
      footerDisclaimerBody: "هذا النظام مخصص للأغراض التعليمية والبحثية والمرجعية فقط، ولا يُعد بديلاً عن الاستشارة الطبية أو التشخيص النفسي المتخصص. في حالات الطوارئ يُرجى التواصل الفوري مع خدمات الطوارئ أو المختصين.",
      footerCopyright: "© 2026 MindScope AI — جميع الحقوق محفوظة. مبني على معايير WHO ICD-11.",
      footerVersion: "الإصدار 11.4 ثنائي اللغة",
      emptyDisorders: "لا توجد اضطرابات مطابقة لمعايير البحث الحالية."
    },
    en: {
      pageTitle: "MindScope AI — Clinical Mental Health Reference Platform (ICD-11)",
      brandName: "MindScope AI",
      brandTag: "ICD-11",
      subtitle: "Bilingual Clinical AI Reference for Symptoms & Mental Disorders",
      noticePill: "Educational Reference — Not Medical Diagnosis",
      navCatalog: "A–Z Directory",
      navAnalyzer: "Symptom Analyzer",
      navRag: "Reference Q&A",
      navScreening: "Screening Scales",
      navSystem: "System & Models",
      navAriaLabel: "Primary navigation",
      langToggleLabel: "العربية",
      langToggleAria: "Switch to Arabic language",
      themeLight: "Light Mode",
      themeDark: "Dark Mode",
      themeToggleToDark: "Switch to dark mode",
      themeToggleToLight: "Switch to light mode",
      menuOpenAria: "Open navigation menu",
      menuCloseAria: "Close navigation menu",
      skipToContent: "Skip to main content",

      // Hero / Page Headers
      catalogEyebrow: "WHO ICD-11 Classification",
      catalogTitle: "ICD-11 A–Z Mental Disorders Directory",
      catalogDesc: "Browse 94 mental and behavioural conditions aligned with ICD-11 criteria, including definitions, core symptoms, and differential notes.",
      searchLabel: "Search directory",
      searchPlaceholder: "Search by English or Arabic name, or ICD-11 code...",
      categoryFilterLabel: "Filter by category",
      allCategories: "All Categories",
      clearFilters: "Reset Filters",
      resultsCount: "Showing {count} of {total} conditions",
      letterAll: "ALL",

      // Detail Panel
      detailLoading: "Loading condition details...",
      detailNotFound: "Could not find details for code {code}.",
      detailCategory: "Category:",
      detailUnspecified: "Unspecified",
      detailClose: "Close",
      detailDef: "Definition & Overview",
      detailNoDef: "No description available.",
      detailCore: "Core Symptoms",
      detailNoCore: "No core symptoms recorded.",
      detailDiff: "Differential Diagnosis",
      detailNoDiff: "No differential diagnoses recorded.",
      detailAssoc: "Associated Features",
      detailNoAssoc: "Not available",
      detailTreat: "Treatment & Support",
      detailNoTreat: "Please consult a qualified mental health specialist for appropriate care.",
      detailWarn: "Risk & Warning Signs",
      detailNoWarn: "No additional warning signs recorded.",
      detailScreening: "Suggested Screening Tools",
      detailRef: "Reference:",
      detailAskRagBtn: "Ask Reference Q&A about this condition",

      // Analyzer Page
      analyzerEyebrow: "NLP & Hybrid Clinical Models",
      analyzerTitle: "Symptom Analysis & Differential Ranking",
      analyzerDesc: "Enter symptom descriptions in English or Arabic to extract clinical entities and rank overlapping ICD-11 categories.",
      symptomLabel: "Symptom Description",
      symptomPlaceholder: "Describe symptoms in English or Arabic... e.g., persistent anxiety, insomnia, fatigue, poor focus",
      quickExamplesLabel: "Quick examples:",
      example1Label: "Anxiety, insomnia & fatigue",
      example1Text: "Persistent anxiety, tension, insomnia, and fatigue throughout the day with trouble focusing",
      example2Label: "Low mood & anhedonia",
      example2Text: "Persistent sadness, hopelessness, loss of interest, low energy, and difficulty concentrating",
      example3Label: "Panic & palpitations",
      example3Text: "Sudden panic attacks with heart palpitations, shortness of breath, and intense fear",
      durationLabel: "Duration",
      durationPlaceholder: "e.g., 2 weeks / 3 months",
      severityLabel: "Severity",
      severitySelectDefault: "Select severity (optional)",
      severityMild: "Mild",
      severityModerate: "Moderate",
      severitySevere: "Severe",
      modelLabel: "Model Engine",
      modelHybrid: "Hybrid Ensemble",
      modelTransformer: "Semantic Transformer (BioBERT)",
      modelLstm: "Deep Learning (BiLSTM)",
      modelMl: "Baseline ML (TF-IDF + LogReg)",
      analyzeBtn: "Analyze Symptoms",
      analyzingBtn: "Analyzing...",
      safetyTitle: "Safety & Awareness Notice:",
      safetyCrisisFallback: "Please contact a clinician or crisis support line immediately.",
      safetyNormalFallback: "Educational AI reference only, not a medical diagnosis.",
      extractedTitle: "Extracted Symptoms",
      extractedEmpty: "No specific symptom keywords matched; please provide more detail.",
      presentStatus: "Present",
      durationSummary: "Duration:",
      severitySummary: "Severity:",
      modelUsedSummary: "Model Used:",
      relevanceLabel: "Relevance",
      screeningToolsLabel: "Suggested tools:",
      openInCatalog: "View Details",

      // RAG Page
      ragEyebrow: "Retrieval-Augmented Generation (RAG)",
      ragTitle: "Ask the Clinical Knowledge Base",
      ragDesc: "Ask a question in English or Arabic to receive an evidence-grounded summary with ICD-11 citations.",
      ragQuestionLabel: "Your Reference Question",
      ragPlaceholder: "Example: What are generalized anxiety disorder symptoms and how are they managed?",
      ragExamplesLabel: "Suggested questions:",
      ragEx1Label: "Generalized Anxiety",
      ragEx1Text: "What are the symptoms of generalized anxiety disorder and how is it managed?",
      ragEx2Label: "Depressive Episode",
      ragEx2Text: "How does a depressive episode differ from adjustment disorder?",
      ragEx3Label: "PTSD Overview",
      ragEx3Text: "What are the core symptoms of post-traumatic stress disorder?",
      ragAskBtn: "Search & Generate Answer",
      ragAskingBtn: "Searching & Generating...",
      ragSummaryTitle: "Reference Summary",
      ragModeLabel: "Generation Mode:",
      ragModeLocal: "Local TF-IDF RAG",
      ragModeLlm: "LLM-Assisted RAG",
      ragModeFallback: "Fallback Mode",
      ragSourcesTitle: "Retrieved Citations:",

      // Screening Page
      screeningEyebrow: "Standardized Screening Instruments",
      screeningTitle: "Initial Screening Scales",
      screeningDesc: "Select PHQ-9 (Depression) or GAD-7 (Anxiety) and answer all items to compute a preliminary score.",
      toolSelectLabel: "Select Scale",
      optPhq: "PHQ-9 — Depression Screen (9 items)",
      optGad: "GAD-7 — Anxiety Screen (7 items)",
      loadToolBtn: "Load Scale",
      loadingToolBtn: "Loading...",
      submitScreeningBtn: "Calculate Score",
      submittingScreeningBtn: "Calculating...",
      screeningProgress: "Answered {answered} of {total} items",
      screeningScoreLabel: "Total Score",
      screeningBandLabel: "Preliminary Band",
      screeningResetBtn: "Reset Assessment",

      // System & Models Page
      systemEyebrow: "Infrastructure & Model Telemetry",
      systemTitle: "System, Microservices & Model Status",
      systemDesc: "Live status of the FastAPI gateway, optional Flask microservices, database source, and clinical model metrics.",
      refreshSystemBtn: "Refresh Status",
      cardGatewayTitle: "API Gateway",
      cardDbTitle: "Knowledge Source",
      cardDisordersTitle: "Loaded Conditions",
      cardServicesTitle: "Flask Microservices",
      statusOnline: "Online",
      statusOffline: "Standby (Gateway fallback active)",
      statusConnected: "MongoDB Connected",
      statusJsonFallback: "Local JSON Dataset",
      svcDataName: "Data Handling API (5001)",
      svcPreprocessName: "Preprocessing API (5002)",
      svcModelName: "Model & RAG API (5003)",
      modelsComparisonTitle: "Clinical Model Benchmark Comparison",
      metricTop1: "Top-1 Accuracy",
      metricTop3: "Top-3 Accuracy",
      metricF1: "Macro F1",
      modelUnavailable: "Unavailable (library not installed)",
      loadingSystem: "Checking system telemetry...",

      // Notifications / Toasts & Validation
      toastLangSwitched: "Switched to English (LTR)",
      toastThemeDark: "Dark mode enabled",
      toastThemeLight: "Light mode enabled",
      toastEmptySymptom: "Please describe symptoms before running analysis.",
      toastEmptyRag: "Please enter a question before searching.",
      toastAnalysisDone: "Symptom analysis completed.",
      toastRagDone: "Reference summary and citations retrieved.",
      toastToolLoaded: "Screening scale loaded.",
      toastScreeningDone: "Screening score calculated.",
      toastIncompleteScreening: "Please answer all questions ({remaining} remaining).",
      toastServerError: "Unable to reach the backend server. Ensure the server is running and try again.",
      toastSystemRefreshed: "System and model status updated.",

      // Footer
      footerBrandDesc: "A bilingual educational clinical reference platform for symptom exploration and mental health literacy grounded in WHO ICD-11.",
      footerQuickLinks: "Navigation",
      footerToolsTitle: "Clinical Tools",
      footerDisclaimerTitle: "Clinical Disclaimer",
      footerDisclaimerBody: "This platform is strictly for educational, research, and informational purposes and is not a substitute for professional medical advice, diagnosis, or treatment. In an emergency, contact local crisis services immediately.",
      footerCopyright: "© 2026 MindScope AI — All rights reserved. Grounded in WHO ICD-11.",
      footerVersion: "v11.4 Bilingual",
      emptyDisorders: "No disorders match your current search or filter criteria."
    }
  };

  // All 27 ICD-11 categories mapped cleanly to Arabic
  const CATEGORY_AR = {
    "Anxiety or fear-related disorders": "الاضطرابات المرتبطة بالقلق أو الخوف",
    "Bodily distress or bodily experience disorders": "اضطرابات الضائقة الجسدية أو التجربة الجسدية",
    "Catatonia": "الجامود (التخشب)",
    "Depressive disorders": "الاضطرابات الاكتئابية",
    "Disorders due to addictive behaviours": "الاضطرابات الناتجة عن السلوكيات الإدمانية",
    "Disorders due to substance use": "الاضطرابات الناتجة عن تعاطي المواد",
    "Disorders specifically associated with stress": "الاضطرابات المرتبطة تحديداً بالضغوط والصدمات",
    "Disruptive behaviour or dissocial disorders": "اضطرابات السلوك التخريبي أو المعادي للمجتمع",
    "Dissociative disorders": "الاضطرابات الانشقاقية (التفككية)",
    "Elimination disorders": "اضطرابات الإخراج",
    "Factitious disorders": "الاضطرابات الافتعالية",
    "Feeding or eating disorders": "اضطرابات التغذية والأكل",
    "Impulse control disorders": "اضطرابات التحكم في الاندفاع",
    "Mood disorders": "اضطرابات المزاج",
    "Neurocognitive disorders": "الاضطرابات المعرفية العصبية",
    "Neurodevelopmental / Tic disorders": "اضطرابات النمو العصبي / اللزمات",
    "Neurodevelopmental disorders": "اضطرابات النمو العصبي",
    "Obsessive-compulsive or related disorders": "اضطرابات الوسواس القهري والاضطرابات المرتبطة به",
    "Paraphilic disorders": "اضطرابات الشذوذ الجنسي (البارافيليا)",
    "Perinatal mental and behavioural disorders": "الاضطرابات النفسية والسلوكية في الفترة المحيطة بالولادة",
    "Personality disorder and related traits": "اضطرابات الشخصية والسمات المرتبطة بها",
    "Personality disorders and related traits": "اضطرابات الشخصية والسمات المرتبطة بها",
    "Premenstrual / Mood-related conditions": "الاضطرابات المزاجية المرتبطة بما قبل الحيض",
    "Psychological or behavioural factors": "العوامل النفسية أو السلوكية المؤثرة",
    "Schizophrenia or other primary psychotic disorders": "الفصام والاضطرابات الذهانية الأولية الأخرى",
    "Secondary mental or behavioural syndromes": "المتلازمات النفسية أو السلوكية الثانوية",
    "Substance-induced mental disorders": "الاضطرابات النفسية الناتجة عن تعاطي المواد"
  };

  const SCREENING_AR = {
    "PHQ-9": "مقياس الاكتئاب PHQ-9",
    "GAD-7": "مقياس القلق العام GAD-7",
    "MDQ": "استبيان اضطراب المزاج (MDQ)",
    "MDQ (Mood Disorder Questionnaire - screening only)": "استبيان اضطراب المزاج (MDQ - للفحص الأولي فقط)",
    "PC-PTSD-5": "مقياس فحص اضطراب ما بعد الصدمة (PC-PTSD-5)",
    "PC-PTSD-5 (clinical context)": "مقياس PC-PTSD-5 (في السياق السريري)",
    "PC-PTSD-5 (initial trauma screen)": "مقياس PC-PTSD-5 (فحص أولي للصدمات)",
    "ASRS (Adult ADHD Self-Report Scale)": "مقياس التقرير الذاتي لفرط الحركة وتشتت الانتباه للبالغين (ASRS)",
    "AUDIT-C (for alcohol risk)": "مقياس AUDIT-C لتقييم مخاطر الكحول",
    "GAD-7 (for adults) / Developmental clinical assessment": "مقياس GAD-7 (للبالغين) / تقييم سريري تطوري",
    "Daily symptom tracking across cycles + PHQ-9/GAD-7": "تتبع الأعراض اليومي عبر الدورات + PHQ-9 / GAD-7",
    "Clinical assessment": "التقييم السريري",
    "Clinical psychiatric assessment": "التقييم النفسي السريري",
    "Comprehensive clinical psychiatric assessment": "التقييم النفسي السريري الشامل",
    "Comprehensive developmental & adaptive functioning evaluation": "التقييم الشامل للنمو والأداء التكيفي",
    "Comprehensive longitudinal clinical assessment": "التقييم السريري الطولي الشامل",
    "Developmental & autism-specific clinical assessment": "التقييم السريري التطوري والخاص بطيف التوحد",
    "Developmental & behavioral assessment": "التقييم النمائي والسلوكي",
    "Developmental & behavioral clinical assessment": "التقييم السريري النمائي والسلوكي",
    "Child & family behavioral assessment": "التقييم السلوكي للطفل والأسرة",
    "Child & family clinical evaluation": "التقييم السريري للطفل والأسرة",
    "Child, family & school clinical evaluation": "التقييم السريري للطفل والأسرة والمدرسة",
    "Educational & psychological assessment": "التقييم التربوي والنفسي",
    "Speech-language pathology & developmental evaluation": "تقييم أمراض النطق واللغة والنمو",
    "Occupational/physical & developmental assessment": "التقييم الوظيفي والبدني والنمائي",
    "Cognitive & neurological assessment": "التقييم المعرفي والعصبي",
    "Cognitive screening & specialist neurology evaluation": "الفحص المعرفي وتقييم طب الأعصاب المختص",
    "Neurological & cognitive evaluation": "التقييم العصبي والمعرفي",
    "Neurological & psychological assessment": "التقييم العصبي والنفسي",
    "Medical & neurological assessment": "التقييم الطبي والعصبي",
    "Medical & psychiatric evaluation": "التقييم الطبي والنفسي",
    "Medical & culturally informed clinical evaluation": "التقييم الطبي والسريري المراعي للسياق الثقافي",
    "Medical (including lab check) & behavioral evaluation": "التقييم الطبي (شامل الفحوصات المخبرية) والسلوكي",
    "Medical GI & behavioral assessment": "تقييم الجهاز الهضمي الطبي والسلوكي",
    "Integrated medical-psychological assessment": "التقييم الطبي النفسي المتكامل",
    "Multidisciplinary medical and eating disorder assessment": "تقييم طبي متعدد التخصصات لاضطرابات الأكل",
    "Clinical eating disorder evaluation": "التقييم السريري لاضطرابات الأكل",
    "Clinical eating disorder screening": "الفحص السريري لاضطرابات الأكل",
    "Pediatric medical & behavioral assessment": "التقييم الطبي والسلوكي للأطفال",
    "Pediatric/adult nutritional and clinical assessment": "التقييم الغذائي والسريري للأطفال والبالغين",
    "Perinatal clinical evaluation": "التقييم السريري في الفترة المحيطة بالولادة",
    "Clinical & toxicology/medical evaluation": "التقييم السريري والطبي وفحص السموم",
    "Clinical substance use evaluation": "التقييم السريري لتعاطي المواد",
    "Clinical behavioral addiction assessment": "التقييم السريري للإدمان السلوكي",
    "Clinical gambling screening": "الفحص السريري لاضطراب المقامرة",
    "Clinical gaming & digital habit assessment": "التقييم السريري لاضطراب الألعاب والعادات الرقمية",
    "Clinical OCD & ERP assessment": "التقييم السريري للوسواس القهري والعلاج بالتعرض",
    "Clinical body image & OCD-spectrum assessment": "تقييم صورة الجسد وطيف الوسواس القهري",
    "Clinical BFRB assessment": "التقييم السريري للسلوكيات المتكررة الموجهة للجسد",
    "Clinical habit-reversal assessment": "تقييم عكس العادات السريري",
    "Clinical hoarding & home-safety assessment": "التقييم السريري للاكتناز وسلامة المنزل",
    "Clinical panic assessment": "التقييم السريري لنوبات الهلع",
    "Clinical phobia assessment": "التقييم السريري للرهاب المحدد",
    "Social anxiety assessment": "تقييم القلق الاجتماعي",
    "Health anxiety assessment": "تقييم القلق الصحي",
    "Clinical somatic assessment": "التقييم السريري للأعراض الجسدية",
    "Clinical dissociative assessment": "التقييم السريري للاضطرابات الانشقاقية",
    "Clinical trauma & dissociative assessment": "التقييم السريري للصدمات والانشقاق",
    "Specialist dissociative & trauma evaluation": "تقييم مختص للانشقاق والصدمات",
    "Specialist trauma assessment": "تقييم مختص للصدمات",
    "Clinical grief assessment": "التقييم السريري لاضطراب الحزن المطول",
    "Clinical impulse assessment": "التقييم السريري للاندفاعية",
    "Clinical impulse & anger assessment": "التقييم السريري للاندفاعية والغضب",
    "Clinical impulse & behavioral assessment": "التقييم السريري للاندفاعية والسلوك",
    "Clinical tic assessment": "التقييم السريري للزمات الحركية والصوتية",
    "Clinical tic & neurodevelopmental assessment": "التقييم السريري للزمات والنمو العصبي",
    "Mood tracking": "تتبع تغيرات المزاج",
    "Culturally informed clinical evaluation": "التقييم السريري المراعي للخلفية الثقافية",
    "Non-judgmental clinical assessment": "التقييم السريري الداعم غير القائم على الأحكام",
    "Forensic/specialist clinical assessment": "التقييم السريري التخصصي/الشرعي",
    "Specialist clinical assessment": "التقييم السريري التخصصي",
    "Specialist psychiatric evaluation": "التقييم النفسي التخصصي",
    "Specialist clinical & safeguarding evaluation": "التقييم السريري التخصصي وإجراءات الحماية",
    "Urgent clinical & neurological/psychiatric evaluation": "تقييم سريري وعصبي ونفسي عاجل",
    "Urgent medical evaluation (medical emergency)": "تقييم طبي عاجل (حالة طوارئ طبية)",
    "Urgent specialist & child/dependent protection assessment": "تقييم تخصصي عاجل وحماية الطفل/المُعال",
    "Urgent specialist clinical assessment": "تقييم سريري تخصصي عاجل"
  };

  const ASSOC_AR = {
    "Academic avoidance or low academic self-esteem": "تجنب الأنشطة الدراسية أو انخفاض الثقة الأكاديمية بالنفس",
    "Acquisition of items": "الاستحواذ المفرط على الأشياء",
    "Agoraphobic avoidance": "تجنب الأماكن المفتوحة أو المزدحمة",
    "Altered psychomotor activity": "تغير النشاط النفسي الحركي",
    "Amenorrhea or hormonal changes": "انقطاع الطمث أو تغيرات هرمونية",
    "Anticipatory anxiety": "القلق الاستباقي",
    "Avoidance": "السلوك التجنبي",
    "Avoidance of physical or fine-motor tasks": "تجنب المهام البدنية أو الحركية الدقيقة",
    "Avoidance of social situations or mirrors": "تجنب المواقف الاجتماعية أو النظر في المرايا",
    "Bloating, breast tenderness, fatigue, or sleep changes": "الانتفاخ أو إيلام الثدي أو التعب أو تغيرات النوم",
    "Blushing, trembling, sweating, or racing heart in social settings": "احمرار الوجه أو الرعشة أو التعرق أو تسارع القلب في المواقف الاجتماعية",
    "Camouflaging": "إخفاء الأعراض أو التمويه الاجتماعي",
    "Chasing losses": "ملاحقة الخسائر ومحاولة تعويضها",
    "Chronic shame or guilt": "الشعور المزمن بالخزي أو الذنب",
    "Coercive fantasies or behaviors": "تخيلات أو سلوكيات قسرية",
    "Cognitive difficulties": "صعوبات معرفية",
    "Cold intolerance": "عدم تحمل البرودة",
    "Concealment": "الإخفاء والكتمان",
    "Concentration difficulties": "صعوبات في التركيز",
    "Confusion or disorientation": "الارتباك أو فقدان التوجه",
    "Constipation/overflow or emotional embarrassment": "إمساك أو تسرب لاإرادي أو حرج انفعالي",
    "Continuing despite negative consequences or diminished pleasure": "الاستمرار رغم العواقب السلبية أو تراجع المتعة",
    "Crowded public spaces as situational triggers": "الأماكن العامة المزدحمة كمحفزات ظرفية",
    "Decline in school, work, or social relationships": "تراجع الأداء الدراسي أو المهني أو العلاقات الاجتماعية",
    "Decreased concentration": "انخفاض القدرة على التركيز",
    "Dental enamel erosion": "تآكل مينا الأسنان",
    "Depersonalization or derealization during attacks": "تبدد الشخصية أو تبدد الواقع أثناء النوبات",
    "Difficulty bonding or feeling overwhelmed": "صعوبة الترابط العاطفي أو الشعور بالإرهاق الشديد",
    "Difficulty concentrating": "صعوبة في التركيز",
    "Difficulty describing experiences": "صعوبة في وصف التجارب والمشاعر",
    "Difficulty engaging in social or life activities": "صعوبة الانخراط في الأنشطة الاجتماعية أو الحياتية",
    "Difficulty regulating intense anger or interpersonal conflict": "صعوبة تنظيم الغضب الشديد أو النزاعات الشخصية",
    "Disorientation in time/place": "اضطراب التوجه للزمان أو المكان",
    "Dissociative fugue in specific presentations": "الشرود الانشقاقي في بعض الحالات",
    "Dissociative intrusions or mood/behavior shifts": "اقتحامات انشقاقية أو تقلبات في المزاج والسلوك",
    "Distress or frustration over unreality feelings": "الضيق أو الإحباط بسبب مشاعر عدم الواقعية",
    "Eating rapidly or when not physically hungry": "الأكل بسرعة أو دون الشعور بالجوع الجسدي",
    "Emotional numbing or outbursts": "التبلد العاطفي أو نوبات الانفعال",
    "Emotional reactivity": "الاستجابة الانفعالية المرتفعة",
    "Emotional turmoil": "اضطراب وتوتر انفعالي",
    "Executive dysfunction": "خلل الوظائف التنفيذية",
    "Extensive medical history or inconsistent findings": "تاريخ طبي متشعب أو نتائج فحص غير متسقة",
    "Fatigue": "التعب والإرهاق",
    "Fatigue or low mood in depression": "التعب أو انخفاض المزاج في نوبات الاكتئاب",
    "Fear of choking or vomiting after an aversive event": "الخوف من الاختناق أو القيء بعد تجربة منفرة",
    "Feeling part of oneself is lost": "الشعور بفقدان جزء من الذات",
    "Financial, relational, or occupational strain": "ضغوط مالية أو أسرية أو مهنية",
    "Focal neurological signs": "علامات عصبية بؤرية",
    "Frequent medical visits or avoidance of doctors": "تكرار الزيارات الطبية أو تجنب الأطباء",
    "Frequent medical visits or conflicting histories": "زيارات طبية متكررة أو روايات مرضية متعارضة",
    "Functional impairment": "قصور وظيفي في الحياة اليومية",
    "Functional restriction": "تقييد الأداء الوظيفي",
    "Functioning often less globally impaired than in schizophrenia": "غالباً ما يكون الأداء العام أقل تأثراً مقارنة بالفصام",
    "Grandiosity or inflated self-esteem": "أفكار العظمة أو تضخم تقدير الذات",
    "Guilt or worthlessness": "الشعور بالذنب أو انعدام القيمة",
    "Guilt, remorse, or fear of being caught": "الشعور بالذنب أو الندم أو الخوف من الانكشاف",
    "Guilt, shame, or embarrassment": "الذنب أو الخزي أو الحرج",
    "Health anxiety": "القلق المفرط بشأن الصحة",
    "History of institutional care, neglect, or caregiver changes": "تاريخ من الرعاية المؤسسية أو الإهمال أو تغير مقدمي الرعاية",
    "History of neglect or inadequate caregiving": "تاريخ من الإهمال أو قصور الرعاية",
    "Hopelessness or psychomotor changes": "اليأس أو تغيرات نفسية حركية",
    "Ideas or delusions of reference": "أفكار أو ضلالات الإشارة",
    "Ideas or delusions of reference that others notice the odor": "أفكار أو ضلالات بأن الآخرين يلاحظون الرائحة",
    "Improvement as substance clears (though sometimes persistent)": "تحسن الأعراض مع زوال المادة من الجسم (وقد تستمر أحياناً)",
    "Impulse or stress triggers": "محفزات الاندفاع أو التوتر",
    "Impulsive decisions": "قرارات متسرعة واندفاعية",
    "Impulsivity or stress triggers": "الاندفاعية أو محفزات الضغط النفسي",
    "Increased energy or talkativeness in hypomania": "زيادة الطاقة أو كثرة الكلام في الهوس الخفيف",
    "Indecisiveness": "التردد وصعوبة اتخاذ القرار",
    "Insomnia": "الأرق",
    "Irritability": "سهولة الاستثارة والعصبية",
    "Language or intellectual variation": "تفاوت في القدرات اللغوية أو الذهنية",
    "Language word-finding difficulties": "صعوبة استحضار الكلمات",
    "Limited food repertoire": "محدودية خيارات الطعام المقبولة",
    "Limited prosocial emotions (in specific presentations)": "محدودية المشاعر الاجتماعية الإيجابية (في بعض الحالات)",
    "Marked immobility or motor excess": "جمود حركي ملحوظ أو فرط حركة",
    "Mimicking disability": "تقليد أعراض إعاقة أو مرض",
    "Mood fluctuations": "تقلبات المزاج",
    "Mood or anxiety fluctuations": "تقلبات المزاج أو القلق",
    "Mood or behavioral changes": "تغيرات في المزاج أو السلوك",
    "Mood swings affecting relationships or work": "تقلبات مزاجية تؤثر على العلاقات أو العمل",
    "Muscle tension": "الشد العضلي",
    "Nightmares about separation": "كوابيس متعلقة بالانفصال",
    "Occupational/social functioning changes": "تغيرات في الأداء المهني أو الاجتماعي",
    "Often seen during excitement, boredom, stress, or concentration": "تظهر غالباً أثناء الحماس أو الملل أو التوتر أو التركيز",
    "Pain or gastrointestinal discomfort": "ألم أو اضطرابات في الجهاز الهضمي",
    "Peer or family conflict": "نزاعات مع الأقران أو الأسرة",
    "Perplexity": "الحيرة والارتباك",
    "Physical complaints (headaches, stomachaches) before separation": "شكاوى جسدية (صداع أو آلام معدة) قبل الانفصال",
    "Picking triggered by stress, anxiety, or skin imperfections": "تقشير الجلد المحفَّز بالتوتر أو القلق أو عيوب البشرة",
    "Poor concentration or indecisiveness": "ضعف التركيز أو صعوبة اتخاذ القرار",
    "Possible iron/mineral deficiency or gastrointestinal symptoms": "احتمال نقص الحديد/المعادن أو أعراض هضمية",
    "Post-episode amnesia or fatigue": "فقدان ذاكرة أو إرهاق بعد النوبة",
    "Post-episode regret, remorse, or embarrassment": "ندم أو أسف أو حرج بعد النوبة",
    "Preference for routine/predictability": "تفضيل الروتين وإمكانية التنبؤ",
    "Premonitory urge": "دافع حسي استباقي يسبق السلوك",
    "Preoccupation with food/calories": "الانشغال المفرط بالطعام والسعرات الحرارية",
    "Privacy/boundary violation urges": "دوافع لانتهاك الخصوصية أو الحدود",
    "Procrastination or disorganization": "التسويف أو عدم التنظيم",
    "Psychomotor slowing or agitation": "بطء أو هياج نفسي حركي",
    "Pulling during stress, boredom, or sedentary moments": "نتف الشعر أثناء التوتر أو الملل أو الجلوس",
    "Racing thoughts": "تسارع الأفكار",
    "Rapid mood shifts": "تقلبات مزاجية سريعة",
    "Reading/literacy challenges later in schooling": "صعوبات في القراءة والكتابة لاحقاً في المدرسة",
    "Reassurance seeking or avoidance of triggers": "طلب الطمأنة المستمر أو تجنب المحفزات",
    "Recognition that fear is excessive (in most adults)": "إدراك أن الخوف مبالغ فيه (لدى معظم البالغين)",
    "Refusal to eat or drink": "رفض تناول الطعام أو الشراب",
    "Relationship strain": "توتر في العلاقات",
    "Relying more on lists, notes, or reminders": "الاعتماد الزائد على القوائم والملاحظات والتذكيرات",
    "Repetitive questioning": "تكرار طرح الأسئلة",
    "Requires specialized clinical management and child protection safeguards": "يتطلب إدارة سريرية متخصصة وضمانات لحماية الطفل",
    "Restlessness": "التململ وعدم الاستقرار",
    "Safety behaviors": "سلوكيات الأمان الوقائية",
    "Salivary gland swelling": "تورم الغدد اللعابية",
    "Secrecy or borrowing/debt": "السرية أو الاقتراض وتراكم الديون",
    "Self-judgment or guilt": "لوم الذات أو الشعور بالذنب",
    "Shame or social isolation": "الخزي أو العزلة الاجتماعية",
    "Shame, sleep disruption, or social avoidance": "الخزي أو اضطراب النوم أو التجنب الاجتماعي",
    "Sleep disruption": "اضطراب النوم",
    "Sleep disturbance": "اضطرابات النوم",
    "Sleep or appetite changes": "تغيرات في النوم أو الشهية",
    "Sleep or concentration difficulties": "صعوبات في النوم أو التركيز",
    "Sleep-wake cycle disruption": "اضطراب دورة النوم والاستيقاظ",
    "Social anxiety, shyness, or freezing in speaking situations": "القلق الاجتماعي أو الخجل أو التجمد في مواقف التحدث",
    "Social or occupational functioning decline": "تراجع الأداء الاجتماعي أو المهني",
    "Social or occupational neglect": "إهمال الالتزامات الاجتماعية أو المهنية",
    "Social withdrawal": "الانسحاب الاجتماعي",
    "Stepwise or fluctuating course": "مسار متدرج أو متذبذب",
    "Stress or trauma triggers": "محفزات الضغط النفسي أو الصدمات",
    "Symptom exacerbation during high stress": "تفاقم الأعراض أثناء فترات الضغط الشديد",
    "Symptom fluctuation with stress or attention": "تذبذب الأعراض مع التوتر أو درجة الانتباه",
    "Temporary suppressibility": "إمكانية الكبح المؤقت",
    "Tension relief or gratification during behavior": "تخفيف التوتر أو الشعور بالارتياح أثناء السلوك",
    "Trait qualifiers (negative affectivity, detachment, dissociality, disinhibition, anankastia)": "محددات السمات (الوجدانية السلبية، الانفصال، اللااجتماعية، زوال الكبح، الوسواسية)",
    "Transient psychomotor changes": "تغيرات نفسية حركية عابرة",
    "Transient quasi-psychotic episodes under stress": "نوبات شبه ذهانية عابرة تحت الضغط",
    "Transient stress-related paranoid ideation or severe dissociative symptoms": "أفكار ارتيابية عابرة مرتبطة بالتوتر أو أعراض انشقاقية شديدة",
    "Trauma history or chronic stress": "تاريخ من الصدمات أو التوتر المزمن",
    "Urge/impulse regulation challenges": "صعوبات في تنظيم الدوافع والاندفاعات",
    "Variation alongside medical illness status": "تفاوت الأعراض بالتوازي مع الحالة الطبية",
    "Varying support needs across mild, moderate, severe, and profound levels": "تفاوت احتياجات الدعم عبر المستويات الخفيفة والمتوسطة والشديدة والعميقة",
    "Waxing and waning course": "مسار متصاعد ومتراجع (نوبات تحسن وتفاقم)",
    "Weight loss or social embarrassment": "فقدان الوزن أو الحرج الاجتماعي",
    "Worry": "القلق المستمر",
    "Worsening with stress": "تفاقم الأعراض مع الضغوط"
  };

  // Fallback phrase replacements for mixed-language clinical fields from ICD-11 JSON
  const CLINICAL_EN_TO_AR = [
    ["Anorexia nervosa binge-purge type", "فقدان الشهية العصبي (النوع النهمي التطهيري)"],
    ["Anorexia nervosa", "فقدان الشهية العصبي"],
    ["Binge-eating disorder", "اضطراب نهم الطعام"],
    ["Binge-eating اضطراب", "اضطراب نهم الطعام"],
    ["Body dysmorphic disorder", "اضطراب تشوه صورة الجسد"],
    ["Body dysmorphic اضطراب", "اضطراب تشوه صورة الجسد"],
    ["Bipolar type I اضطراب", "اضطراب ثنائي القطب من النوع الأول"],
    ["Bipolar type I disorder", "اضطراب ثنائي القطب من النوع الأول"],
    ["Bipolar type II disorder", "اضطراب ثنائي القطب من النوع الثاني"],
    ["Tourette syndrome", "متلازمة توريت"],
    ["Conduct-dissocial اضطراب", "اضطراب السلوك المعادي للمجتمع"],
    ["Conduct-dissocial disorder", "اضطراب السلوك المعادي للمجتمع"],
    ["Other paraphilic اضطرابات", "اضطرابات بارافيلية أخرى"],
    ["Catatonia induced by substances أو medications", "الجامود الناتج عن المواد أو الأدوية"],
    ["Prominent psychomotor disturbance involving decreased, increased, أو abnormal motor activity", "اضطراب نفسي حركي بارز يشمل انخفاض أو زيادة أو شذوذ النشاط الحركي"],
    ["Immediate specialist medical/psychiatric التقييم و evidence-based medical/pharmacological management", "تقييم طبي ونفسي تخصصي فوري وعلاج طبي ودوائي مبني على الدليل"],
    ["Stupor, mutism, أو negativism", "الذهول الحركي أو البكم أو السلبية المعارضة"],
    ["Posturing, waxy flexibility, أو echolalia/echopraxia", "اتخاذ وضعيات جامدة أو المرونة الشمعية أو ترديد الكلام والحركات"],
    ["Single أو multiple motor tics", "لزمة حركية مفردة أو متعددة"],
    ["Vocal أو phonic tics (throat clearing, grunting, sounds)", "لزمات صوتية أو لفظية (تنحنح أو أصوات متكررة)"],
    ["Duration exceeding one year", "استمرار الأعراض لأكثر من عام واحد"],
    ["Presence single أو multiple motor tics (without phonic tics) lasting for more than one year", "وجود لزمة حركية مفردة أو متعددة (بدون لزمات صوتية) تستمر لأكثر من عام"],
    ["Presence single أو multiple phonic/vocal tics (without motor tics) lasting for more than one year", "وجود لزمة صوتية مفردة أو متعددة (بدون لزمات حركية) تستمر لأكثر من عام"],
    ["Painful أو injurious tics", "لزمات مؤلمة أو مؤذية"],
    ["Significant distress", "ضائقة نفسية ملحوظة"],
    ["Social distress أو impairment", "ضائقة اجتماعية أو قصور وظيفي"],
    ["Sustained و intense pattern sexual arousal from inflicting physical أو psychological suffering", "نمط مستمر ومكثف من الاستثارة الجنسية عبر إلحاق الأذى الجسدي أو النفسي"],
    ["Sexual arousal from inflicting non-consensual suffering", "استثارة جنسية عبر إلحاق معاناة غير رضائية"],
    ["مزمن phonic tic اضطراب", "اضطراب اللزمة الصوتية المزمن"],
    ["مزمن motor tic اضطراب", "اضطراب اللزمة الحركية المزمن"],
    ["تشخيص أو حالة مرجعية ذات صلة:", ""],
    ["وصف مرجعي سريري:", ""],
    ["without phonic tics", "بدون لزمات صوتية"],
    ["without motor tics", "بدون لزمات حركية"],
    ["lasting for more than one year", "تستمر لأكثر من عام واحد"],
    ["developmental language/learning", "اضطرابات اللغة والتعلم النمائية"],
    ["autism spectrum", "طيف التوحد"],
    ["neurodevelopmental disorders", "اضطرابات النمو العصبي"],
    ["disorders of intellectual development", "اضطرابات النمو الفكري"],
    ["significantly below-average intellectual functioning", "انخفاض ملحوظ في الأداء الذهني مقارنة بالمتوسط"],
    ["adaptive behavior limitations", "محدودية في السلوك التكيفي"],
    ["conceptual, social, and practical domains", "المجالات المفاهيمية والاجتماعية والعملية"],
    ["neurocognitive later in life", "الاضطرابات المعرفية العصبية في مراحل لاحقة من العمر"],
    [" or ", " أو "],
    [" and ", " و "]
  ];

  function hasArabic(text) {
    return /[\u0600-\u06FF]/.test(String(text || ""));
  }

  function hasLatin(text) {
    return /[A-Za-z]/.test(String(text || ""));
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function cleanArabicMixed(text) {
    let out = String(text || "").trim();
    if (!out) return "";
    if (out.includes(" | ")) {
      const [arPart, enPart] = out.split(" | ", 2);
      out = (arPart && arPart.trim()) ? arPart.trim() : (enPart || "").trim();
    }
    for (const [pattern, replacement] of CLINICAL_EN_TO_AR) {
      const re = new RegExp(escapeRegExp(pattern), "gi");
      out = out.replace(re, replacement);
    }
    return out.replace(/\s{2,}/g, " ").replace(/^[•,،\s]+|[•,،\s]+$/g, "").trim();
  }

  function localizeText(val, lang) {
    const str = String(val || "").trim();
    if (!str) return "";
    if (str.includes(" | ")) {
      const [arPart, enPart] = str.split(" | ", 2);
      const chosen = lang === "en" ? (enPart || arPart).trim() : (arPart || enPart).trim();
      return lang === "ar" ? cleanArabicMixed(chosen) : chosen;
    }
    if (lang === "ar") {
      if (ASSOC_AR[str]) return ASSOC_AR[str];
      if (CATEGORY_AR[str]) return CATEGORY_AR[str];
      if (SCREENING_AR[str]) return SCREENING_AR[str];
      if (hasLatin(str)) return cleanArabicMixed(str);
    }
    return str;
  }

  function localizeCategory(cat, lang) {
    const clean = String(cat || "").trim();
    if (!clean) return "";
    if (lang === "en") {
      if (clean.includes(" | ")) return clean.split(" | ", 2)[1].trim();
      const foundEn = Object.keys(CATEGORY_AR).find((k) => CATEGORY_AR[k] === clean);
      return foundEn || clean;
    }
    if (CATEGORY_AR[clean]) return CATEGORY_AR[clean];
    return localizeText(clean, "ar");
  }

  function localizeScreeningTool(tool, lang) {
    const clean = String(tool || "").trim();
    if (!clean) return "";
    if (lang === "en") return clean;
    return SCREENING_AR[clean] || localizeText(clean, "ar");
  }

  function localizeAssociatedSymptom(sym, lang) {
    const clean = String(sym || "").trim();
    if (!clean) return "";
    if (lang === "en") return clean;
    return ASSOC_AR[clean] || localizeText(clean, "ar");
  }

  function localizeField(disorder, fieldBase, lang) {
    const specific = disorder[`${fieldBase}_${lang}`];
    if (Array.isArray(specific) && specific.length) {
      return specific.map((item) => localizeText(item, lang)).filter(Boolean);
    }
    if (typeof specific === "string" && specific.trim()) {
      return localizeText(specific, lang);
    }
    const fallback = disorder[fieldBase];
    if (Array.isArray(fallback)) {
      return fallback.map((item) => {
        if (fieldBase === "associated_symptoms") return localizeAssociatedSymptom(item, lang);
        return localizeText(item, lang);
      }).filter(Boolean);
    }
    if (typeof fallback === "string") {
      return localizeText(fallback, lang);
    }
    return Array.isArray(fallback) ? [] : "";
  }

  function t(lang, key, vars) {
    const dict = UI_TEXT[lang] || UI_TEXT.ar;
    let str = dict[key] || UI_TEXT.ar[key] || key;
    if (vars && typeof vars === "object") {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(vars[k]));
      });
    }
    return str;
  }

  global.MINDSCOPE_I18N = {
    UI_TEXT,
    CATEGORY_AR,
    SCREENING_AR,
    ASSOC_AR,
    t,
    hasArabic,
    hasLatin,
    localizeText,
    localizeCategory,
    localizeScreeningTool,
    localizeAssociatedSymptom,
    localizeField
  };
})(window);
