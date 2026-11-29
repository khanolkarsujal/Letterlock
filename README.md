# Letterlock 🔒✉️

> **#BuildHybridAI 2026 Hackathon Project Submission**  
> An open-source web application showcasing hybrid AI inference with **Firebase AI Logic**, **Chrome Gemini Nano**, and **Google AI Cloud Models** protected by **Firebase App Check**.

[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Firebase AI Logic](https://img.shields.io/badge/Firebase-AI%20Logic-orange.svg)](https://firebase.google.com/docs/ai)
[![Platform](https://img.shields.io/badge/Platform-Web%20%28Chrome%20Gemini%20Nano%29-yellow.svg)](https://developer.chrome.com/docs/ai/built-in)

---

## 🔗 Quick Links
- **Demo Video (YouTube):** *[Add your YouTube Demo Link Here]*
- **Live Demo:** https://letterlock-fc6f1.firebaseapp.com/
- **Devpost Submission:** [Google Firebase #BuildHybridAI Hackathon](https://firebasehybridaihackathon.devpost.com/)

---

## 💡 Overview & Problem Statement
Drafting dispute letters (such as withheld rental deposits, unfair medical bills, or insurance claim appeals) requires users to share sensitive personal details—names, dates, financial amounts, addresses, and ID numbers. Sending these unencrypted details directly into large remote cloud models creates serious privacy and data security concerns.

**Letterlock** solves this dilemma using a **Hybrid AI Architecture**:
1. **Local Privacy Boundary:** On-device AI (Gemini Nano via Chrome built-in AI) and rule-based detectors find and replace private identifiers with synthetic placeholders (e.g., `{{PERSON_1}}`, `{{AMOUNT_1}}`).
2. **User Transparency & Control:** A human-in-the-loop review interface lets users inspect the redacted payload before a single byte leaves the machine.
3. **Cloud Drafting:** The sanitized prompt is sent to Google Gemini Flash Lite through **Firebase AI Logic** to generate a firm, structured legal dispute letter.
4. **Local Re-hydration:** The returned draft is verified and real sensitive details are restored locally on the user's device. No raw personal data ever touches the cloud.

---

## 🏗️ Architecture & Firebase Integration

```mermaid
flowchart LR
    A[User Intake Story] --> B[On-Device Redaction\nGemini Nano 4 + Rules]
    B --> C[Human Review Screen\nConfirm Placeholders]
    C -->|Sanitized Text Only| D[Firebase AI Logic SDK\nInferenceMode: PREFER_IN_CLOUD]
    D --> E[Gemini Flash Lite Cloud]
    E -->|Draft with Placeholders| F[Local Restoration\nReplace Tokens]
    F --> G[Final Dispute Letter + PDF]
```

### Core Technologies
- **Firebase AI Logic Hybrid SDK (`firebase/ai`):**
  - **On-Device Inference:** Configured with `InferenceMode.ONLY_ON_DEVICE` accessing Chrome's `window.ai` / `LanguageModel` for Gemini Nano.
  - **Cloud Inference:** Configured with `InferenceMode.PREFER_IN_CLOUD` invoking `gemini-3.5-flash-lite` for complex contextual drafting.
- **Firebase App Check (`firebase/app-check`):**
  - Secures cloud inference calls against unauthorized traffic and abuse.
  - Supports debug tokens during development and reCAPTCHA v3 in production.
- **Modern Web Stack:** Built with React 18, TypeScript, Tailwind CSS, Vite, and PDFMake.

---

## 📋 Evaluation & Judging Guide

To test Letterlock with on-device AI enabled in Google Chrome:

### 1. Set up the local private helper

Letterlock hides your real details on your own computer with a small private model that runs inside Chrome. Until that model is ready, the story box and actions stay locked.

The status pill in the top-right shows where you are:

| Pill | Meaning |
| --- | --- |
| Local model online | Ready. Detection runs on your device. |
| Set up local model | The model isn't ready yet. Click the pill to set it up. |

Click the pill and follow the steps in the dialog. The short version:

1. Use Chrome on a laptop or desktop (not a phone or tablet).
2. Have about 22 GB of free space and normal Wi-Fi.
3. Click **Enable local model** and wait for the download to finish. Keep the tab open while it downloads.

If the easy way doesn't work, click **See step-by-step guide** in the dialog, or **See guide: how to set up the local model** under the locked story box. The guide walks through updating Chrome, flipping the two required switches, restarting, and downloading the model, with Before/After screenshots for every step. Click any screenshot to open a larger window, use the zoom controls (100%–400%) to read the details, then press `Esc` or click outside the window to close it. All screenshots ship in [`frontend/public/guide/`](frontend/public/guide/); if a file fails to load, a "Screenshot coming" placeholder appears instead.

When the download finishes, Letterlock runs a quick on-device check before trusting it: the pill only turns green and the story box unlocks after the model creates a session and answers a one-word prompt. No reload needed. Availability is checked again on page load and whenever the tab regains focus.

To check availability from Chrome DevTools (`F12` > Console), run:

```js
await LanguageModel.availability();
```

`"available"` means it is ready to use, `"downloadable"` or `"downloading"` means it still needs to download, and `"unavailable"` means this browser or device can't run it (it needs desktop Chrome and about 22 GB of free space).

> **Note:** The story area stays locked until `LanguageModel.availability()` returns `"available"` and, when enabling from the dialog, the on-device check passes. Letterlock does not fall back to cloud detection - the local model is required to use the app.

---

## 🚀 Local Setup & Installation

### Prerequisites
- Node.js (v18+)
- `pnpm` (or `npm`)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/<your-username>/Letterlock.git
cd Letterlock/frontend
pnpm install
```

### 2. Configure Environment Variables
Copy the sample environment file:
```powershell
Copy-Item .env.example .env
```
Fill in your Firebase credentials in `frontend/.env`:
```ini
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
VITE_FIREBASE_APPCHECK_SITE_KEY=your_recaptcha_site_key
```

### 3. Setup Firebase App Check (Debug Token)
1. In development mode (`pnpm dev`), open Chrome DevTools Console at `http://localhost:5173`.
2. Look for the debug token message:
   ```text
   AppCheck debug token: XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX
   ```
3. Copy this token and register it in:
   **Firebase Console > App Check > Apps > Manage debug tokens**.
4. Ensure **Firebase AI Logic** is enabled in **Firebase Console > App Check > APIs**.

### 4. Run Development Server
```bash
pnpm dev
```
Open `http://localhost:5173` in Chrome to test the application end-to-end.

---

## 🧪 Testing & Validation
Run unit and integration tests:
```bash
pnpm test
```
Build for production:
```bash
pnpm build
```

---

## 📄 License
This project is open-source and available under the terms of the [MIT License](LICENSE).
