# AI-Powered Inmate Emotion & Mental Health Analyzer

A practice project for inmate mental health assessment. It reads an inmate's emotion from a short video, combines it with their answers to a 10-question wellbeing survey and their medical records, and asks an LLM for a structured risk assessment that counsellors can act on.

It's separate from, but related to, the mental health component I built for our final-year research project, the **[AI-Driven Integrated Prison Management System](https://github.com/sachithnim/AI-Driven-Integrated-Prison-Management-System-for-Sri-Lanka)**.

🌐 Project page: **[sachithwasala.me/project/inmate-emotion-mental-health-analyzer](https://sachithwasala.me/project/inmate-emotion-mental-health-analyzer/)**

---

## How it works

1. **Register an inmate:** name, age and gender.
2. **Survey:** the inmate answers 10 questions about mood, anxiety, sleep, energy and self-harm thoughts.
3. **Emotion detection:** a webcam clip is sent to the API, a custom-trained YOLO classification model labels the emotion in each frame, and the most frequent emotion and its average confidence are saved.
4. **Documents:** staff upload medical records and treatment guidelines as PDFs. They are split into chunks, embedded with `all-MiniLM-L6-v2` and stored in ChromaDB.
5. **Analysis:** retrieval-augmented generation pulls the most relevant passages from those documents, and **GPT-4o** combines them with the survey answers and detected emotions into a structured health profile:
   - risk level (Low, Medium or High)
   - suspected conditions
   - recommended actions for staff
   - an urgent-alert flag
   - the reasoning behind the risk level

## Tech stack

| Part | Stack |
|---|---|
| API | Python, Flask, Flask-SQLAlchemy (SQLite) |
| Emotion model | Ultralytics YOLO (classification), OpenCV |
| RAG | LangChain, ChromaDB, sentence-transformers (`all-MiniLM-L6-v2`), PyPDF |
| LLM | OpenAI GPT-4o with structured output |
| Dashboard | React 19, Vite, Tailwind CSS |

## API

The API runs on `http://127.0.0.1:5010`.

| Method | Endpoint | What it does |
|---|---|---|
| `GET` | `/api/inmate/questions` | The 10 survey questions |
| `POST` | `/api/inmate/register` | Register an inmate |
| `POST` | `/api/inmate/submit_survey` | Save the survey answers |
| `POST` | `/api/inmate/detect_emotion` | Detect the emotion in an uploaded video |
| `POST` | `/api/admin/upload_medical_record` | Add a medical PDF to the vector store |
| `POST` | `/api/admin/analyze_inmate` | Generate the health profile |

## Running it locally

### API

```bash
cd AI/prison_health_api
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
echo "OPENAI_API_KEY=your_key" > .env
python run.py                        # http://127.0.0.1:5010
```

> **The trained emotion model isn't in the repo.** Put your own YOLO classification model at `AI/prison_health_api/app/models/best.pt`. Without it, the API still runs, but every video is reported as "neutral".

### Dashboard

```bash
cd frontend
npm install
npm run dev                          # http://localhost:5173
```

## Project structure

```
AI/prison_health_api/
├── app/
│   ├── routes/        inmate and admin endpoints
│   ├── services/      emotion detection, PDF ingestion, RAG analysis
│   ├── utils/         survey questions
│   └── model.py       Inmate, SurveyAnswer and EmotionLog tables
└── run.py
frontend/              React dashboard
```

## Note

This is a learning project, not a medical tool. Its output is meant to support trained staff, not replace their judgement.
