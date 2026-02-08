# LegallyEase 

AI-powered browser extension that scans legal documents in real-time and highlights risky clauses with plain English explanations.

## Features

🎯 **Real-time Risk Scoring** - Get instant safety scores (0-100) for any legal document  
🔍 **Smart Highlighting** - Dangerous clauses highlighted in red, caution areas in yellow  
💬 **Plain English** - Complex legalese translated into simple explanations  
⚡ **One-Click Analysis** - Just click the extension icon and scan

## Tech Stack

- **Frontend/Extension**: Plasmo + React  
- **Backend**: Next.js + Google Gemini AI  
- **Database**: Supabase  
- **Styling**: Tailwind CSS

## Quick Start

See [SETUP.md](./SETUP.md) for detailed installation and usage instructions.

**TL;DR:**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Extension  
cd extension
npm run dev

# Then load build/chrome-mv3-dev in Chrome
```

## Project Structure

```
devathon/
├── backend/          # Next.js API
│   └── app/
│       ├── api/analyze-contract/  # Contract analysis endpoint
│       └── lib/ai/                # Gemini AI integration
└── extension/        # Plasmo browser extension
    ├── popup.tsx     # Main UI dashboard
    └── content.ts    # Webpage text highlighter
```

## How It Works

1. User clicks extension icon on a webpage with legal text
2. Extension extracts visible text from the page
3. Text is sent to Next.js backend API
4. Gemini AI analyzes the contract for risky clauses
5. Extension highlights problematic text and shows risk score
6. User can hover over highlights to see explanations

## License

MIT
