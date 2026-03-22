# VernacularAI - Automated Fact Checker for Vernacular News

An intelligent, real-time fact-checking system designed to combat misinformation in vernacular news sources. VernacularAI uses advanced AI models to analyze claims, verify information, and provide confidence scores for news authenticity.

## 🎯 Project Overview

VernacularAI is a web-based platform that leverages AI-powered verification pipelines to detect misinformation in news content across multiple languages. The system ingests news from various sources in real-time, analyzes claims using the Groq/Gemini API, and provides users with verification results backed by evidence sources.

### Key Features

- **Live Post Feed**: Real-time news ingestion and verification pipeline with server-sent events (SSE)
- **Manual Fact Check**: Verify individual claims, articles, or uploaded files using AI analysis
- **AI-Powered Verification**: Groq API integration for intelligent claim analysis and fact matching
- **Firestore Integration**: Persistent storage of verification results and user history
- **Google Authentication**: Secure user login and session management
- **Multi-language Support**: Process and verify news content in multiple languages
- **Confidence Scoring**: AI-generated confidence scores with reasoning for verdicts
- **Evidence Sources**: Linked fact-check sources and supporting documentation
- **Real-time Updates**: Live streaming of news posts with WebSocket/SSE technology

## 🏗️ Architecture

### Tech Stack

**Frontend**
- React 19 with TypeScript
- Vite (build tool)
- Tailwind CSS 4 (styling)
- Motion (animations)
- Lucide React (icons)

**Backend**
- Express.js (server framework)
- Node.js/TypeScript
- Vite dev server

**AI & APIs**
- Groq API (Llama 3.3-70B model for fact-checking)
- Google Gemini API (alternative AI backend)
- RSS Parser (for news ingestion)

**Database & Auth**
- Firebase (authentication and real-time listeners)
- Cloud Firestore (NoSQL database)
- Google OAuth (user authentication)

**Other Tools**
- Axios (HTTP client)
- D3.js (data visualization)
- Recharts (charting library)
- date-fns (date utilities)

### File Structure

```
project-root/
├── src/
│   ├── App.tsx                 # Main React app with UI components
│   ├── main.tsx               # Entry point
│   ├── firebase.ts            # Firebase configuration
│   ├── types.ts               # TypeScript type definitions
│   ├── index.css              # Global styles
│   └── services/
│       ├── factCheckService.ts # Groq-based fact verification logic
│       ├── geminiService.ts    # Gemini AI integration
│       ├── processingService.ts # Text processing and optimization
│       └── mockData.ts        # Mock data for development
├── server.ts                  # Express backend server
├── vite.config.ts            # Vite configuration
├── tsconfig.json             # TypeScript configuration
├── firestore.rules           # Firestore security rules
├── index.html                # HTML template
├── package.json              # Dependencies
└── metadata.json             # Project metadata
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v16+)
- npm or yarn
- Firebase project setup
- Groq API key
- Google OAuth credentials

### Environment Setup

1. **Clone the repository** (or download the project)

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Create a `.env` file in the project root:
   ```
   VITE_GROQ_API_KEY=your_groq_api_key_here
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_firebase_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_firebase_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   GROQ_API_KEY=your_groq_api_key_here
   ```

4. **Firebase Setup**
   - Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
   - Enable Google Authentication
   - Create a Firestore database
   - Download your service account key
   - Update `firebase.ts` with your credentials

### Running the Project

**Development Mode**
```bash
npm run dev
```
This starts the Express server with TypeScript compilation using `tsx`.

**Build for Production**
```bash
npm run build
```

**Preview Production Build**
```bash
npm run preview
```

**Lint TypeScript**
```bash
npm run lint
```

**Clean Build Artifacts**
```bash
npm run clean
```

## 📋 Core Features Explained

### 1. Live Post Feed
- Streams news posts in real-time via Server-Sent Events (SSE)
- Connects to `/api/posts/stream` endpoint
- Deduplicates content to prevent duplicate entries
- Shows language, frequency, and source information
- Click any post to view detailed discussion and analysis

### 2. Manual Fact Check
- User can input claims, headlines, or paste article text
- Upload text files for batch verification
- AI analyzes the claim and compares against known facts
- Returns:
  - Verdict: "Likely Authentic" or "Likely Misinformation"
  - Confidence Score (0-100%)
  - AI Reasoning with detailed explanation
  - Extracted claims from the input
  - Evidence sources with links
- Search history is stored per user and retrievable

### 3. AI Verification Pipeline
- **Claim Extraction**: Identifies key claims from input text
- **Fact Matching**: Compares claims against fact-check database
- **Toxicity Analysis**: Detects potentially harmful content
- **Source Credibility**: Evaluates source reliability
- **Metadata Enrichment**: Adds contextual information

### 4. Firestore Collections
- `posts`: News posts ingested from feeds
- `misinformation`: Verified misinformation entries
- `manual_checks`: User-submitted fact-check requests
- `test`: Connection test collection

## 🔐 Security

- **Firebase Security Rules** (`firestore.rules`): Restricts Firestore access
- **Google OAuth**: Secure user authentication
- **Environment Variables**: API keys stored securely
- **Type Safety**: Full TypeScript implementation

## 📊 Data Flow

```
1. User logs in via Google OAuth
   ↓
2. App fetches posts from /api/posts/stream (SSE)
   ↓
3. Posts are processed through optimization pipeline
   ↓
4. User submits claim for manual verification
   ↓
5. Groq API analyzes claim with prompt engineering
   ↓
6. Results stored in Firestore
   ↓
7. UI displays verification result with confidence score
```

## 🛠️ API Endpoints

### Backend Endpoints (Express Server)

- `GET /api/posts` - Fetch news posts
- `GET /api/posts/stream` - Server-Sent Events stream of posts
- `GET /api/fact-checks` - Retrieve fact-check database

### Firebase Functions

- User authentication via Google OAuth
- Real-time Firestore listeners
- Data validation and access control

## 🧠 AI Models & Integration

### Groq Integration
- **Model**: Llama 3.3-70B (versatile)
- **Purpose**: Claim extraction, verification, reasoning
- **Features**: Fast inference, cost-effective

### Gemini Integration
- **Alternative AI backend**
- **Use case**: Advanced reasoning and multi-modal analysis
- **Status**: Configured but not primary

## 🎨 UI/UX

### Design System
- **Color Scheme**: Slate gray with orange accents
- **Icons**: Lucide React for consistent iconography
- **Animations**: Framer Motion for smooth transitions
- **Responsive**: Mobile-first design with Tailwind CSS
- **Accessibility**: Semantic HTML and ARIA labels

### Pages
1. **Live Post Feed**: Tabular view of real-time news
2. **Manual Fact Check**: Form-based claim verification
3. **User Profile**: Display user info from OAuth

## 📈 Statistics & Monitoring

The app tracks:
- `processedToday`: Count of posts processed
- `misinformationDetected`: Count of false claims
- `avgProcessingTime`: Average verification time

## ⚙️ Configuration Files

### `firestore.rules`
Sets up Firestore security rules for authenticated users.

### `firebase-applet-config.json` & `firebase-blueprint.json`
Firebase configuration templates for deployment.

### `vite.config.ts`
Vite build configuration with:
- React plugin for JSX transformation
- Tailwind CSS integration
- Environment variable loading
- Path alias for imports

### `tsconfig.json`
TypeScript configuration for compilation and type checking.

## 🐛 Troubleshooting

### API Key Issues
- Ensure all API keys are set in `.env`
- Check that API keys have correct permissions
- Verify Firebase project has Firestore database enabled

### Build Errors
- Clear `dist/` directory: `npm run clean`
- Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Check TypeScript errors: `npm run lint`

### Real-time Data Not Updating
- Verify Firebase connection is active
- Check Firestore security rules allow read/write
- Ensure user is properly authenticated

### SSE Connection Issues
- Check that Express server is running on port 3000
- Verify `/api/posts/stream` endpoint is accessible
- Check browser console for CORS errors

## 📝 Development Notes

### Key Functions
- `verifyClaim()`: Main verification logic
- `optimizePipe()`: Deduplication and optimization
- `chatWithAI()`: Groq API communication
- `handleManualCheck()`: Form submission handler
- `autoAnalyzePost()`: Automatic post verification

### Common Tasks
- Add new AI model: Update `geminiService.ts`
- Add new data collection: Update types and Firestore rules
- Modify UI: Edit React components in `src/`
- Change styling: Update Tailwind classes in `App.tsx`

## 🤝 Contributing

1. Ensure code is properly typed with TypeScript
2. Follow existing code style (camelCase variables, JSX formatting)
3. Test changes locally with `npm run dev`
4. Run linting before committing: `npm run lint`

## 📄 License

Specify your project license here.

## 📞 Support

For issues or questions:
- Check the troubleshooting section
- Review Firebase and Groq API documentation
- Check browser console for error messages

---

**Project Version**: 0.0.0  
**Last Updated**: 2026-03-22  
**Main Stack**: React + TypeScript + Firebase + Groq AI
