# Hawk-Ear — AI Audio Surveillance System

Hawk-Ear takes in audio, works out who spoke when, writes down what each speaker said, and raises alerts on role-based dashboards for security teams.

AI-powered audio surveillance platform for high-security 
environments including airports, hospitals, and campuses.

## Features
- Real-time speaker diarization
- Keyword spotting and threat detection
- Sentiment and emotion analysis
- Automated Discord alerts (HIGH/CRITICAL only)
- Role-based dashboards (Admin, Supervisor, Analyst, Viewer)
- Speech transcription with speaker labels
- User management with invitation system

## How it works
Audio in → speaker labels and transcription → keyword/threat and emotion checks → alerts and dashboards

1. **Audio in:** an audio file is loaded as 16 kHz mono audio with librosa.
2. **Speaker labels:** a pyannote model (PyanNet: SincNet + LSTM), fine-tuned on VoxConverse, labels who spoke when, marks overlapping speech and tracks speaker changes. The trained checkpoint is in `Backend/models/diarization/` (diarization error rate 7.52%).
3. **Audio type and gender:** each segment is classed as speech, music, noise or silence, and speech is tagged male or female from acoustic features.
4. **Transcription:** Whisper transcribes each speaker segment, giving text with speaker tags, timestamps and confidence scores. The transcription script saves results as JSON and TXT.
5. **Keyword/threat and emotion checks:** not wired up in the code yet. `app/services/keyword_spotting.py` and `app/services/sentiment.py` are empty placeholders, and the dashboard's keyword manager uses sample data.
6. **Alerts:** `POST /api/alerts` creates an alert. HIGH and CRITICAL alerts are sent to a Discord webhook. A failed send is recorded on the response and never blocks the alert.
7. **Dashboards:** a React + TypeScript dashboard with separate views for Admin, Supervisor, Analyst and Viewer. Admins invite users by email and can resend or revoke invitations.

Steps 2 to 4 run from the scripts in `Backend/scripts/` and `tests/`. The FastAPI app (`main.py`) currently serves the alerts, users and password-reset endpoints and keeps users in memory. Dashboard pages without a backend endpoint yet show sample data.

## Run it locally
**Backend** (tested on Python 3.12, per `requirements.txt`)
```bash
python -m venv venv
venv\Scripts\activate          # Windows
source venv/bin/activate       # Linux/Mac
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Check it at http://localhost:8000/health.

- For Discord alerts, set the `DISCORD_WEBHOOK_URL` environment variable (see `.env.example`).
- Diarization uses pyannote.audio: accept the model license at https://huggingface.co/pyannote/speaker-diarization-3.1 and set `HF_AUTH_TOKEN`.

**Run the audio models on a file**
```bash
python Backend/scripts/process_transcription.py path/to/audio.wav
python tests/test_both_modules.py path/to/audio.wav
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```
Then open http://localhost:5173. To use the backend above, set `VITE_API_URL=http://localhost:8000` (the default is port 3002).

**Database:** see [DATABASE_SETUP.md](DATABASE_SETUP.md).

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React + TypeScript |
| Backend | Python + FastAPI |
| AI/ML | PyTorch, Whisper, librosa |
| Database | PostgreSQL + Redis |
| Notifications | Discord Webhook |

## Project Structure
```
Hawk-Ear/
├── app/               → FastAPI backend modules (API routes, security, schemas, Discord and email services)
├── Backend/           → Python AI services
│   ├── app/services/  → speaker diarization, audio segmentation, transcription
│   ├── models/        → trained diarization checkpoint
│   ├── scripts/       → run and benchmark the audio models
│   └── tests/         → diarization tests
├── frontend/          → React + TypeScript dashboard
├── scripts/           → Test scripts (Discord alerts, user invitations)
├── tests/             → diarization + segmentation run on one file
├── main.py            → FastAPI entry point
├── requirements.txt
└── DATABASE_SETUP.md
```

## Team
COMSATS University Islamabad — BS Data Science 2022-2026
Muhammad Abdullah (FA22-BDS-022)
Muhammad Nouman (FA22-BDS-028)
Supervisor: Ma'am Ayesha Hussain Khan
