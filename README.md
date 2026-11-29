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

### 1. Turn on the local private model

Letterlock runs its private detection with Chrome's built-in local model. Until the model is ready, the story box and actions stay locked. The pill in the header shows the current state:

| Pill | Meaning |
| --- | --- |
| Local model online | Ready. Detection runs on your device. |
| Set up local model | The model isn't ready yet. Click the pill to start setup. |

The pill sits to the left of the step indicator and always opens the setup dialog when clicked. On screens narrower than 640px it shows only the status dot.

To set it up, click the pill and follow the steps in the dialog:

1. Use Chrome on a laptop or desktop.
2. Free up about 22 GB of free space.
3. Click **Enable local model** and wait for the download to finish. Keep the tab open while it downloads.

When the download finishes, the pill turns green and the story box unlocks immediately - no reload needed. Availability is checked again on page load and whenever the tab regains focus.

To check availability from Chrome DevTools (`F12` > Console), run:

```js
await LanguageModel.availability();
```

`"available"` means it is ready to use, `"downloadable"` or `"downloading"` means it still needs to download, and `"unavailable"` means this browser or device can't run it (needs desktop Chrome and about 22 GB free space).

If the setup doesn't work:

1. Update Chrome at `chrome://settings/help`.
2. Open `chrome://flags/#optimization-guide-on-device-model` and choose **Enabled BypassPerfRequirement**.
3. Open `chrome://flags/#prompt-api-for-gemini-nano`, choose **Enabled**, then click **Relaunch**.
4. Check the model status at `chrome://on-device-internals`.
5. Phones can't run it. Use a laptop or desktop with Chrome and about 22 GB free space.

> **Note:** The story area stays locked until `LanguageModel.availability()` returns `"available"`. Once the model is online, everything unlocks and stays unlocked across reloads.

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
