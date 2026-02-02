An intelligent nutrition analysis application that uses AI-powered image recognition to analyze food and provide detailed nutritional insights. This project combines machine learning models with a modern React frontend to deliver an accessible nutrition tracking experience.

Features
📸 Food Image Recognition – Upload photos to identify food items
🧠 AI-Powered Analysis – Uses advanced AI models for intelligent meal analysis
📊 Nutritional Insights – Get detailed breakdown of calories, macros, and nutrients
🏃 Multi-Model Support – Uses Indian and UEC-100 food detection models
💾 Offline Data Support – Access nutrition database without internet
🎨 Modern UI – Clean, responsive interface with real-time feedback

Tech Stack
Frontend: React 19 + TypeScript
Build Tool: Vite
AI/ML: Google Gemini API
UI Components: Lucide React Icons
Visualization: Recharts
Styling: CSS / Tailwind


Prerequisites
Node.js (v18 or higher recommended)
npm or yarn
A valid Gemini API key

Installation
Navigate to the project directory:
cd nutrivision-ai

Install dependencies:
npm install

Set up environment variables:
Create or update the .env.local file in the root directory
Add your Gemini API key:
GEMINI_API_KEY=your_api_key_here

Start the development server:
npm run dev


Open in your browser:
The app will be available at http://localhost:5173 (or the URL shown in your terminal)

Available Scripts
npm run dev – Start the development server with hot reload
npm run build – Build the app for production
npm run preview – Preview the production build locally


Project Structure
src/
├── components/       # React UI components
├── services/         # API & database services
├── types.ts          # TypeScript type definitions
└── App.tsx           # Main application component

public/
└── model/            # Pre-trained ML models

Troubleshooting
API Key Error? Make sure your .env.local file has the correct GEMINI_API_KEY
Port Already in Use? Vite will automatically use the next available port
Dependency Issues? Try running npm install again or use npm ci for a clean install
