<div align="center">

<br/>

# ✦ Solis AI Workspace

**A production-ready, white-label AI chat workspace** — powered by multiple LLM backends, with long-term memory, voice mode, image generation, and multilingual support. Ships as a single self-contained HTML file.

<br/>

[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-7.x-646cff?style=flat-square&logo=vite)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-4.x-38bdf8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-Private-red?style=flat-square)](#)

</div>

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture](#-architecture)
- [Project Structure](#-project-structure)
- [AI Models](#-ai-models)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Internationalization](#-internationalization)
- [Memory System](#-memory-system)
- [Build & Deploy](#-build--deploy)
- [Credits](#-credits)

---

## 🧠 Overview

**Solis AI Workspace** is a branded, white-label AI chat application that presents itself as the **Solis** assistant — built on top of multiple model providers (OpenRouter and Google Gemini Direct API). Designed to be:

- **Provider-agnostic** — intelligent model routing with automatic fallback
- **Privacy-first** — Incognito Mode with zero memory or history retention
- **Multilingual** — full UI translation for 6 languages
- **Zero-dependency deployment** — compiles into a single self-contained `index.html`

> Built by the **Solis Engineering Team**, founded by **Bashmohandes Samir Gad**.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 🤖 **Multi-Model Routing** | Auto-fallback across OpenRouter, Gemini 2.5 Pro/Flash, and 10+ models |
| 🧠 **Long-Term Memory** | Persists user context across sessions via localStorage (up to 200 entries) |
| 🎙️ **Voice Mode** | Dedicated voice interface to talk with Solis |
| 🖼️ **Imagine (Image Gen)** | FLUX.2 Max image generation via Black Forest Labs |
| 🌙 **Theme Support** | Dark / Light / System theme with persistence |
| 🌍 **Multilingual UI** | Arabic, English, Spanish, French, German, Chinese |
| 🕵️ **Incognito Mode** | Zero-persistence private sessions — no memory, no history |
| 📴 **Offline Page** | Graceful offline detection and user feedback |
| 📋 **Conversation History** | Full history browser with search and date grouping |
| ⚙️ **Settings Page** | API key management, model selection, profile, memory control |
| 💻 **Code Highlighting** | Syntax-highlighted code blocks via `react-syntax-highlighter` |
| 📦 **Single-File Build** | Entire app compiles to one self-contained `.html` file |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Solis UI Layer                        │
│  Sidebar · ChatComposer · MessageList · SettingsPage    │
│  VoicePage · HistoryPage · IncognitoPage · OfflinePage  │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│                   useChat Hook                          │
│  - Conversation state management                        │
│  - Model selection + fallback logic                     │
│  - Streaming response handling                          │
│  - Retry & timeout management (20s / 12s validation)    │
└────────┬───────────────────────────┬────────────────────┘
         │                           │
┌────────▼──────────┐    ┌───────────▼────────────────────┐
│   OpenRouter API  │    │   Google Gemini Direct API     │
│  (Auto + Models)  │    │  (2.5 Pro / 2.5 Flash / 2.0)  │
└───────────────────┘    └────────────────────────────────┘
         │
┌────────▼──────────────────────────────────────────────┐
│                    AI Layer                           │
│  prompts/identity.ts  →  Solis persona & rules       │
│  prompts/modelPrompts.ts  →  System prompt builder   │
│  memory/longTermMemory.ts  →  Persistent memory      │
│  models/registry.tsx  →  Model definitions & status  │
└───────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
solis-ai-workspace/
│
├── index.html                    # App entry point
├── vite.config.ts                # Vite + singlefile build config
├── tsconfig.json                 # TypeScript config
├── package.json                  # Dependencies & scripts
├── .env.example                  # Environment variable template
│
└── src/
    ├── main.tsx                  # React root mount
    ├── App.tsx                   # Root component & routing logic
    ├── index.css                 # Global styles (Tailwind + custom)
    │
    ├── types/
    │   └── index.ts              # Core TypeScript interfaces
    │                             #  (Message, Conversation, Artifact, Model)
    │
    ├── utils/
    │   └── cn.ts                 # Tailwind class merging utility
    │
    ├── hooks/
    │   └── useChat.ts            # Main chat logic: streaming, fallback, memory
    │
    ├── i18n/
    │   └── index.tsx             # i18n provider & translations
    │
    ├── ai/
    │   ├── prompts/
    │   │   ├── identity.ts       # Solis persona system prompt
    │   │   └── modelPrompts.ts   # Dynamic system prompt builder
    │   ├── memory/
    │   │   └── longTermMemory.ts # localStorage memory engine
    │   └── models/
    │       └── registry.tsx      # All model definitions + availability cache
    │
    └── components/
        ├── Sidebar.tsx           # Navigation sidebar
        ├── ChatComposer.tsx      # Message input + send logic
        ├── MessageList.tsx       # Conversation view
        ├── UserMessage.tsx       # User message bubble
        ├── AIMessage.tsx         # AI response with markdown + code
        ├── WelcomeScreen.tsx     # First-launch welcome UI
        ├── SettingsPage.tsx      # Full settings panel
        ├── HistoryPage.tsx       # Conversation history browser
        ├── VoicePage.tsx         # Voice interaction interface
        ├── IncognitoPage.tsx     # Private mode interface
        ├── OfflinePage.tsx       # Offline state UI
        ├── ToolPage.tsx          # Tools overview page
        ├── WaveBackground.tsx    # Animated background effect
        ├── NeonGhost.tsx         # Decorative UI element
        └── SolisAvatar.tsx       # Solis brand avatar component
```

---

## 🤖 AI Models

Solis supports the following model backends, with intelligent automatic fallback:

| Model Name | Provider | Specialization | Capabilities |
|---|---|---|---|
| **Solis Core (Auto Router)** | OpenRouter | General Chat | Chat · Reasoning · Coding |
| **Gemini 2.5 Pro** | Google Gemini | Reasoning | Chat · Reasoning · Coding · Multimodal |
| **Gemini 2.5 Flash** | Google Gemini | Fast Chat | Chat · Reasoning · Coding · Multimodal |
| **Gemini 2.0 Flash** | Google Gemini | Fast Chat | Chat · Multimodal |
| **Riverflow v2 Pro** | Sourceful | Reasoning | Chat · Reasoning |
| **Riverflow v2 Fast** | Sourceful | Fast Chat | Chat |
| **Solar Pro 3** | Upstage | Reasoning | Chat · Reasoning |
| **LFM 2.5 Thinking** | Liquid | Reasoning | Chat · Reasoning |
| **LFM 2.5 Instruct** | Liquid | General Chat | Chat |
| **Step 3.5 Flash** | StepFun | Fast Chat | Chat · Reasoning |
| **FLUX.2 Max** | Black Forest Labs | Image Generation | Image Generation |
| **Nemotron 3 Nano** | NVIDIA | General Chat | Chat |

> Model availability is cached for **6 hours** in localStorage to prevent redundant validation on every session start.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-org/solis-ai-workspace.git
cd solis-ai-workspace

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# → Open .env and add your API keys

# 4. Start development server
npm run dev
```

App will be available at `http://localhost:5173`

---

## 🔑 Environment Variables

Create a `.env` file at the project root based on `.env.example`:

```env
# Required for OpenRouter-based models
VITE_OPENROUTER_API_KEY=your_openrouter_api_key_here

# Required for Google Gemini Direct API models
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

> **Tip:** API keys can also be entered at runtime via the **Settings** page — no rebuild needed.

### Where to Get Keys

| Provider | URL |
|---|---|
| OpenRouter | https://openrouter.ai/keys |
| Google Gemini | https://aistudio.google.com/app/apikey |

---

## 🌍 Internationalization

The app ships with a custom i18n provider (`src/i18n/index.tsx`) supporting:

| Code | Language | Native |
|---|---|---|
| `ar` | Arabic | العربية |
| `en` | English | English |
| `es` | Spanish | Español |
| `fr` | French | Français |
| `de` | German | Deutsch |
| `zh` | Chinese | 中文 |

Language preference persists across sessions and can be changed in Settings.

---

## 🧠 Memory System

Solis ships a built-in **Long-Term Memory** engine:

- Stored in `localStorage` under key `solis-long-term-memory-v1`
- Retains up to **200 entries**, deduplicated via normalized string matching
- Injects up to **2,200 characters** of memory context per request
- Fully toggleable and clearable from the Settings page
- **Automatically disabled** in Incognito Mode

---

## 📦 Build & Deploy

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

Output in `dist/`. Thanks to `vite-plugin-singlefile`, the entire application bundles into a **single self-contained `index.html`** — no server required.

### Preview Production Build

```bash
npm run preview
```

### Deploy Options

| Method | Notes |
|---|---|
| **Static Hosting** (Vercel, Netlify, GitHub Pages) | Upload `dist/` folder |
| **Single File Share** | Distribute `index.html` directly — runs fully offline |
| **Docker / NGINX** | Serve `dist/` as a static site |

---

## 🙌 Credits

| Role | Name / Tool |
|---|---|
| **Founder & Vision** | Bashmohandes Samir Gad |
| **Engineering** | Solis Engineering Team |
| **UI Framework** | React 19 + Vite 7 + TailwindCSS 4 |
| **AI Backends** | OpenRouter · Google Gemini |
| **Icons** | Lucide React · React Icons |
| **Markdown Rendering** | react-markdown + react-syntax-highlighter |

---

<div align="center">

<br/>

Made with ❤️ by the **Solis Engineering Team**

<br/>

</div># solis-ai
Experimental AI assistant interface built with React, TypeScript and Vite.
