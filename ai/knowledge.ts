// ai/knowledge.ts
// GROUND TRUTH knowledge base — sourced directly from Faizan Khan's resume (Faizan_5.pdf).
// Every fact here is 100% verified. The assistant MUST NOT invent details beyond this.

export interface KnowledgeEntry {
  id: string
  title: string
  keywords: string[]
  text: string       // Full detailed answer (used in system prompt & LLM context)
  short: string      // Concise 1–2 sentence answer for the fallback engine
}

export const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  // ── IDENTITY ──────────────────────────────────────────────────────────────
  {
    id: "about_me",
    title: "About Faizan Khan",
    keywords: ["who", "faizan", "faizan khan", "introduce", "yourself", "profile", "background", "bio", "summary", "about faizan", "who is faizan"],
    text: `Faizan Khan is a **pre-final year B.E. Computer Science & Engineering (AI & ML)** student at JSS Academy of Technical Education (JSSATE), Bengaluru (Sep 2024 – Aug 2028).

He is a **Full-Stack Application Developer + AI Engineer** with hands-on industry experience building scalable web applications and AI systems across healthcare, fintech, and developer tooling domains.

🏆 **Achievements:**
• 4× Hackathon Podium Finisher (3 First-Place Wins, 1 Runner-Up; 1,000+ students defeated)
• 505+ DSA problems solved on LeetCode & GeeksforGeeks

📬 **Contact & Profiles:**
• Phone: 6307672466
• Email: fk6307672466@email.com
• LinkedIn: linkedin.com/in/faizan-khan-57092832a
• GitHub: github.com/FaizanKhan2910`,
    short: "Faizan Khan is a pre-final year B.E. CSE (AI & ML) student at JSSATE Bengaluru, Full-Stack Application Developer + AI Engineer, with industry internship experience and 4× Hackathon Podium Finishes (3 Wins, 1 Runner-Up).",
  },

  // ── PRONUNCIATION ──────────────────────────────────────────────────────────
  {
    id: "pronunciation",
    title: "Name Pronunciation",
    keywords: ["pronounce", "pronunciation", "how to pronounce", "say name", "say faizan", "fay-zahn", "fay-zaan", "how to say"],
    text: `Faizan is pronounced **fay-zahn** (IPA: /feɪˈzɑːn/ or fay-ZAAN). The first syllable "fay" sounds like "day" or "say", and the second syllable "zahn" has an open vowel sound rhyming with "khan".`,
    short: "Faizan is pronounced fay-zahn (IPA: /feɪˈzɑːn/ or fay-ZAAN).",
  },

  // ── EDUCATION ─────────────────────────────────────────────────────────────
  {
    id: "education",
    title: "Education",
    keywords: ["education", "college", "university", "degree", "study", "student", "jssate", "jss", "vtu", "cgpa", "gpa", "school", "batch", "year", "graduation"],
    text: `Faizan is pursuing a Bachelor of Engineering in Computer Science & Engineering with AI & ML specialization at JSS Academy of Technical Education (JSSATE), Bengaluru. Duration: September 2024 to August 2028. This is affiliated with Visvesvaraya Technological University (VTU). He is currently in his pre-final year (3rd year).`,
    short: "Faizan is pursuing his B.E. in CSE (AI & ML) at JSSATE Bengaluru (Sep 2024 – Aug 2028), currently in his pre-final year.",
  },

  // ── EXPERIENCE / INTERNSHIP ───────────────────────────────────────────────
  {
    id: "internship",
    title: "Work Experience – Healthrytix Internship",
    keywords: ["experience", "internship", "intern", "work", "job", "company", "healthrytix", "healthtech", "employed", "professional", "industry", "worked"],
    text: `Faizan worked as a Software Developer Intern (Full-Stack & AI) at Healthrytix Healthtech Solutions, Bengaluru, India in 2026. His contributions included:
1. Built "Green Density" — a GIS-based greenery explorer using Next.js, React, Leaflet, and Turf.js with interactive maps and NDVI data.
2. Engineered AI voice assessment workflows using React/Next.js and FastAPI, integrating audio processing and model predictions. Implemented PostgreSQL storage for assessment metadata, consent, stress biomarkers, model probabilities, and user reflections.
3. Reduced database queries from 2,063 to just 3 across 1,031 green spaces using batched queries. Collaborated with Git/GitHub and Docker.`,
    short: "Faizan interned at Healthrytix Healthtech Solutions (2026) as a Full-Stack & AI Developer, where he built a GIS greenery explorer, AI voice assessment workflows, and reduced DB queries from 2,063 to 3 using batched queries.",
  },

  // ── PROJECTS ─────────────────────────────────────────────────────────────
  {
    id: "projects",
    title: "Projects Overview",
    keywords: ["project", "projects", "built", "build", "portfolio", "work", "apps", "software", "best", "showcase"],
    text: `Faizan's key projects are:
1. TRACE-DSA (RAG, Qdrant, BAAI/bge-small-en-v1.5, Groq Llama-3.3-70B, Next.js, Whisper): Flagship AI-powered DSA learning and retrieval system over Kunal Kushwaha's 69 lectures (79.6 hours). 7,055 transcript passages are embedded (384-dim) and indexed in Qdrant; answers are synthesized only from retrieved excerpts, cited [n] and linked to the exact lecture timestamp.
2. DENTRA – DentalVision AI (YOLOv8, Llama-3, React.js, Node.js, Express.js, MongoDB): AI-powered dental diagnostic ecosystem that automates X-ray to treatment report workflow. Won 1st at JSS Navotthana 2.0.
3. SigmaGPT (React 19, Node.js, Express.js, MongoDB, Gemini 2.5 Flash, Stripe, Render): Production AI chat & image generation platform with JWT/bcrypt auth, Stripe payments, 50+ monthly transactions, 30+ concurrent users, ImageKit CDN reducing load time by 45%.
4. Airbnb Clone (React.js, Node.js, Express.js, MongoDB Atlas, Multer+Cloudinary, Joi, MapLibre GL, Render): Full-stack Airbnb-inspired travel platform with real-time map discovery (MapLibre/GeoJSON), Passport.js auth with 7-day session persistence, role-based authorization, and cascading review deletion via Mongoose middleware.
5. Green Density (Next.js, React, Leaflet, Turf.js): GIS-based greenery explorer built at his internship with NDVI data and interactive maps.`,
    short: "Faizan's flagship project is TRACE-DSA — a RAG system (Qdrant, bge embeddings, Groq Llama-3.3-70B) that answers DSA questions grounded in 69 lectures / 7,055 indexed passages with timestamp citations — followed by DENTRA (AI dental diagnostics), SigmaGPT (AI SaaS with Stripe), an Airbnb clone, and Green Density.",
  },

  {
    id: "trace_dsa",
    title: "TRACE-DSA – AI / RAG Engineering",
    keywords: ["trace", "trace-dsa", "trace dsa", "kdsa", "rag", "retrieval", "qdrant", "kunal", "kushwaha", "bge", "embeddings", "vector search", "semantic search", "groq", "whisper", "deep research"],
    text: `TRACE-DSA is Faizan's flagship AI engineering project: an AI-powered learning and retrieval system built around Kunal Kushwaha's Java + DSA lectures. It indexes 69 lectures (79.6 hours) — transcripts from YouTube captions, with Whisper (faster-whisper) backfilling missing/low-quality videos — into 7,055 passages chunked and embedded with BAAI/bge-small-en-v1.5 (384-dim, fastembed) and stored in Qdrant (cosine). A question is embedded and semantically retrieved from Qdrant; Deep Research mode first decomposes it into 2–4 sub-queries. Llama-3.3-70B via Groq then synthesizes an answer using ONLY the retrieved excerpts, citing claims as [n], replying "not covered in this playlist" when the corpus lacks coverage, and every source links to the exact lecture timestamp in the Next.js + Three.js workbench. Live at trace-kunal-kushwaha.vercel.app, code at github.com/FaizanKhan2910/TRACE-DSA.`,
    short: "TRACE-DSA is Faizan's flagship RAG system: 69 lectures (79.6 hrs) chunked, embedded with BAAI/bge-small-en-v1.5 and indexed as 7,055 Qdrant vectors; questions get Groq Llama-3.3-70B answers grounded only in retrieved excerpts, cited [n] with exact-timestamp links — plus a Deep Research mode that decomposes questions into sub-queries.",
  },

  {
    id: "dentra",
    title: "DENTRA – DentalVision AI",
    keywords: ["dentra", "dental", "dentalvision", "xray", "x-ray", "cavity", "yolo", "yolov8", "llama", "diagnostic", "dental ai"],
    text: `DENTRA is an AI-powered dental diagnostic ecosystem built with YOLOv8, Llama-3, React.js, Node.js, Express.js, and MongoDB. It automates the workflow from dental X-rays to patient-ready treatment reports using computer vision and LLM-based reasoning. YOLOv8 performs dental issue detection, Llama-3 generates treatment insights, and the system produces automated patient visualization and reporting. It won 1st place at JSS Navotthana 2.0 National Hackathon (April 2026) among 70+ teams in a 24-hour sprint.`,
    short: "DENTRA is a national-winning AI dental diagnostic platform: users upload an X-ray, YOLOv8 detects issues, Llama-3 generates clinical treatment insights, and the system produces a patient-ready report — built in 24 hours.",
  },

  {
    id: "sigmagpt",
    title: "SigmaGPT – AI Chat & Image SaaS",
    keywords: ["sigmagpt", "sigma", "image", "saas", "stripe", "imagekit", "gemini", "chat", "image generation", "ai platform"],
    text: `SigmaGPT is a production-ready AI chat & image generation platform built with React 19, Node.js, Express.js, MongoDB, Gemini 2.5 Flash API, Stripe, and Render. Features include JWT/bcrypt authentication, Stripe payment integration supporting 50+ monthly transactions, a scalable credit system for 30+ concurrent users, and ImageKit CDN integration that reduced load time by 45%.`,
    short: "SigmaGPT is a production AI SaaS with Gemini 2.5 Flash, Stripe billing, JWT auth, and ImageKit CDN — supporting 50+ monthly transactions and 30+ concurrent users with a 45% load time improvement.",
  },

  {
    id: "airbnb",
    title: "Airbnb Clone – Full-Stack Travel Platform",
    keywords: ["airbnb", "travel", "listing", "maplibre", "map", "geojson", "geopoint", "cloudinary", "passport", "full stack", "clone"],
    text: `Faizan built a full-stack Airbnb-inspired travel platform using React.js, Node.js, Express.js, MongoDB Atlas, Multer + Cloudinary (image uploads), Joi (validation), MapLibre GL (GeoJSON/GeoPoint real-time map discovery), deployed on Render. It has 3 core models (Listings, Reviews, Users), complete CRUD, and Cloudinary CDN image uploads. Authentication uses Passport.js with 7-day session persistence, role-based authorization, Joi schema validation, and RESTful MVC architecture across 3 modular controllers — supporting listing search, geo-tagged locations, and cascading review deletion via Mongoose middleware.`,
    short: "Faizan built a full-stack Airbnb clone with real-time MapLibre map discovery, Cloudinary image uploads, Passport.js auth (7-day sessions), role-based authorization, and a RESTful MVC architecture — deployed live on Render.",
  },

  {
    id: "green_density",
    title: "Green Density – GIS Greenery Explorer",
    keywords: ["green density", "gis", "greenery", "leaflet", "turf", "ndvi", "map", "healthrytix", "geospatial"],
    text: `Green Density is a GIS-based greenery explorer built at Faizan's internship at Healthrytix. Built with Next.js, React, Leaflet, and Turf.js. It displays interactive maps with NDVI (Normalized Difference Vegetation Index) data for urban greenery analysis. The project also involved reducing database queries from 2,063 to 3 across 1,031 green spaces using batched queries.`,
    short: "Green Density is a GIS-based greenery explorer (Next.js, Leaflet, Turf.js, NDVI data) built at Faizan's Healthrytix internship — it also achieved a 99.85% reduction in database queries (2,063 → 3) via batching.",
  },

  {
    id: "nexus_auth",
    title: "NEXUS AUTH – Multimodal Biometric Security",
    keywords: ["nexus", "nexus auth", "biometric", "security", "gesture", "voice-liveness", "spoof", "sos", "hackatronics"],
    text: `NEXUS AUTH is a multimodal biometric authentication platform built with Computer Vision, Voice AI, React, Node.js, and ML. Features include gesture recognition, voice-liveness detection, spoof prevention, and emergency SOS. Built in a 24-hour sprint, it won 1st Place National across 70+ teams (HACKATRONICS 2.0).`,
    short: "NEXUS AUTH is a multimodal biometric security system (gesture recognition, voice-liveness, anti-spoofing) that won 1st Place at HACKATRONICS 2.0 among 70+ teams.",
  },


  {
    id: "stock_platform",
    title: "Stock Platform – Real-Time Fintech Dashboard",
    keywords: ["stock", "trading", "fintech", "dashboard", "finance", "p&l", "portfolio tracking"],
    text: `The Stock Trading Platform is a real-time fintech dashboard built with React, Node.js, MongoDB Atlas, Express, and deployed on Render. It delivers sub-100ms response times for P&L analytics, order management, and portfolio tracking across 100+ concurrent positions.`,
    short: "Faizan's Stock Trading Platform is a real-time fintech dashboard delivering sub-100ms response times for P&L analytics and order management across 100+ positions.",
  },

  {
    id: "ai_code_analyzer",
    title: "AI Code Analyzer – Generation, Debugging & Analysis",
    keywords: ["code analyzer", "code generation", "ast", "ast analysis", "codeforge", "debugging"],
    text: `AI Code Analyzer is a high-performance code analysis platform built with React 19, FastAPI, Gemini AI, AST Analysis, and Python. Features real-time complexity visualisation and intelligent documentation generation. It won 1st Place at CODEFORGE 2K25.`,
    short: "AI Code Analyzer is a developer tool built with React 19, FastAPI, and AST Analysis for code complexity visualization and debugging, winning 1st Place at CODEFORGE 2K25.",
  },


  // ── TECHNICAL SKILLS ─────────────────────────────────────────────────────
  {
    id: "technical_skills",
    title: "Technical Skills",
    keywords: ["stack", "technology", "technologies", "tools", "language", "languages", "frontend", "backend", "database", "devops", "geospatial", "cs fundamentals"],
    text: `Faizan's verified technical skills from his resume:
- Languages: Java, JavaScript (ES6+), TypeScript, Python, SQL
- Frontend: React, Next.js, Vite, Redux Toolkit, Tailwind CSS, Bootstrap, HTML5, CSS3, Framer Motion, Responsive Design, Component Architecture
- Backend & APIs: Node.js, Express.js, FastAPI, REST APIs, JWT, Passport.js, Bcrypt, Joi, Middleware, Authentication & Authorization
- Databases: MongoDB, MongoDB Atlas, PostgreSQL, Supabase, Qdrant
- AI & LLM Technologies: LLM Integration, LangChain, LangGraph, MCP, LLM Agents, Function Calling, Embeddings, RAG, Vector Search, Prompt Engineering, Gemini API, Groq API, Computer Vision
- Cloud & DevOps: Docker, Kubernetes, Git, GitHub, GitHub Actions, CI/CD, Vercel, Render
- Developer Tools: Postman, Jest, Cloudinary, ImageKit, Stripe
- Geospatial: Leaflet, MapLibre GL, Turf.js, GeoJSON, NDVI Analysis
- CS Fundamentals: Data Structures & Algorithms, Object-Oriented Programming (OOP), Operating Systems, Computer Networks, Database Management Systems (DBMS), System Design`,
    short: "Faizan's verified stack: Java/JS/TS/Python/SQL, React/Next.js/Vite/Framer Motion (frontend), Node.js/Express.js/FastAPI/JWT/Passport.js/Joi (backend), MongoDB/PostgreSQL/Supabase/Qdrant (databases), LangChain/LangGraph/MCP/RAG/Gemini/Groq (AI & LLM), Docker/Kubernetes/CI/CD/Vercel/Render (DevOps), Leaflet/MapLibre GL/Turf.js (Geospatial), and CS Fundamentals.",
  },

  // ── AI / ML EXPERIENCE ───────────────────────────────────────────────────
  {
    id: "ai_ml_experience",
    title: "AI & ML Experience",
    keywords: ["ai", "ml", "machine learning", "artificial intelligence", "yolo", "yolov8", "llama", "gemini", "fastapi", "vision", "nlp", "multimodal", "computer vision", "llm", "rag", "retrieval", "retrieval augmented generation", "generative ai", "gen ai"],
    text: `Faizan's AI/ML experience (verified from resume):
- Computer Vision: YOLOv8 for dental issue detection in DENTRA.
- LLM Integration: Llama-3 for clinical reasoning in DENTRA; Gemini 2.5 Flash in SigmaGPT.
- AI Voice Workflows: Built AI voice assessment workflows at Healthrytix using React/Next.js and FastAPI with audio processing and model predictions.
- Backends: FastAPI for low-latency AI model serving.
- Platforms used: Gemini API, Llama-3, YOLOv8.`,
    short: "Faizan has hands-on AI/ML experience: YOLOv8 (computer vision), Llama-3 & Gemini 2.5 Flash (LLM integration), AI voice assessment workflows (Healthrytix internship), and FastAPI for AI model serving.",
  },

  // ── HACKATHONS ───────────────────────────────────────────────────────────
  {
    id: "hackathon_wins",
    title: "Hackathon Record",
    keywords: ["hackathon", "hackathons", "win", "wins", "won", "winner", "record", "losses", "competition", "competitions", "awards", "first", "1st", "runner-up", "quantum", "navotthana", "hackatronics", "codeforge"],
    text: `Faizan's hackathon record (verified from resume):
- 4× Hackathon Podium Finisher – 3 First-Place Wins and 1 Runner-Up across National & Inter-Collegiate Competitions (2025–2026)
- JSS Navotthana 2.0 – 1st Place among 70+ Teams — 24-Hour National Hackathon (April 2026). Built DENTRA (AI dental diagnostics).
- HACKATRONICS 2.0 – 1st Place among 53+ Teams — 24-Hour Inter-Collegiate Hackathon (December 2025).
- CODEFORGE 2K25 – 1st Place among 53 Teams — 8-Hour Inter-Collegiate Hackathon (February 2025).
- Quantum Quest 2.0 – 2nd Place (1st Runner-Up) among 100+ Teams.
Total: 4 podium finishes (3 wins, 1 runner-up), 1,000+ students defeated.`,
    short: "Faizan is a 4× Hackathon Podium Finisher (3 Wins, 1 Runner-Up): 1st at JSS Navotthana 2.0 (70+ teams), 1st at HACKATRONICS 2.0 (53+ teams), 1st at CODEFORGE 2K25 (53 teams), and 1st Runner-Up at Quantum Quest 2.0 (100+ teams).",
  },

  // ── DSA ──────────────────────────────────────────────────────────────────
  {
    id: "dsa",
    title: "DSA & Problem Solving",
    keywords: ["dsa", "leetcode", "geeksforgeeks", "gfg", "problem", "solving", "algorithms", "data structures", "competitive", "coding"],
    text: `Faizan has solved 505+ DSA problems across LeetCode and GeeksforGeeks (as of 2026). He has strong algorithmic fundamentals in dynamic programming, graph theory, trees, and optimal data structure design.`,
    short: "Faizan has solved 505+ DSA problems on LeetCode and GeeksforGeeks, with strong fundamentals in dynamic programming, graphs, and data structures.",
  },

  // ── CONTACT ──────────────────────────────────────────────────────────────
  {
    id: "contact",
    title: "Contact & Availability",
    keywords: ["contact", "email", "mail", "hire", "internship", "reach", "github", "linkedin", "resume", "connect", "available", "phone", "number"],
    text: `Faizan is actively seeking Software Engineering and AI/ML internship and full-time opportunities. Contact details from resume:
- Phone: 6307672466
- Email: fk6307672466@email.com
- LinkedIn: linkedin.com/in/faizan-khan-57092832a
- GitHub: github.com/FaizanKhan2910`,
    short: "You can reach Faizan at fk6307672466@email.com, call 6307672466, or visit his LinkedIn (linkedin.com/in/faizan-khan-57092832a) and GitHub (github.com/FaizanKhan2910).",
  },

  // ── WHY HIRE ─────────────────────────────────────────────────────────────
  {
    id: "why_hire_me",
    title: "Why Hire Faizan?",
    keywords: ["why", "hire", "recruiter", "intern", "internship", "strengths", "value", "fit", "candidate", "job", "standout", "unique", "best"],
    text: `Why hire Faizan Khan:
1. Real Industry Experience: Interned at Healthrytix Healthtech Solutions (2026) — built production systems used in real-world healthcare contexts.
2. Proven Execution Under Pressure: 4× National & Inter-Collegiate Hackathon Podium Finisher — 3 First-Place Wins & 1 Runner-Up, defeating 1,000+ students.
3. Full-Stack Depth: Proficient across the complete MERN stack, Next.js, FastAPI, PostgreSQL, Docker, Kubernetes, and CI/CD.
4. Applied AI/ML: Hands-on with YOLOv8, Llama-3, Gemini 2.5 Flash, FastAPI AI backends, and voice AI workflows.
5. Strong Fundamentals: 505+ DSA problems solved on LeetCode and GeeksforGeeks.
6. Ships Production-Grade Code: All projects are live, deployed, and functional — not just tutorials.`,
    short: "Faizan brings real industry internship experience (Healthrytix), 4× hackathon podium finishes (3 wins, 1 runner-up), full MERN/Next.js/FastAPI stack depth, applied AI/ML (YOLOv8, Gemini, Llama-3), 505+ DSA problems, and a track record of shipping production-grade applications.",
  },
]

export const GREETING_WORDS = ["hi", "hello", "hey", "hii", "yo", "namaste", "sup", "greetings", "good morning", "good evening"]
