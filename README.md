# WAWA Bio-Climatic Planner (WBCP)

AI-powered climate analysis tool for sustainable building design. WAWA helps architects and developers analyze construction site climate data and automatically generates green building strategies.

## Features

- **Location-based Climate Analysis**: Enter any address to fetch historical weather data
- **AI-Powered Recommendations**: GPT-4o generates tailored bio-climatic design strategies
- **Visual Data Dashboard**: Interactive charts showing temperature, wind, and solar radiation patterns
- **Monday.com Integration**: Push project tasks directly to your Monday.com board

## Tech Stack

### Frontend
- React (Vite)
- Tailwind CSS
- Recharts (data visualization)
- Lucide React (icons)
- Axios (HTTP client)

### Backend
- Python FastAPI
- OpenAI API (GPT-4o)
- OpenStreetMap Nominatim (geocoding)
- Open-Meteo API (weather data)
- Monday.com GraphQL API

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.9+
- OpenAI API key (optional, demo mode available)

### Installation

1. **Clone the repository**
```bash
cd wawa
```

2. **Set up the backend**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

3. **Configure environment variables**
```bash
# Create .env file in backend directory
cp .env.example .env
# Edit .env with your API keys
```

4. **Set up the frontend**
```bash
cd frontend
npm install
```

### Running the Application

1. **Start the backend server**
```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

2. **Start the frontend development server**
```bash
cd frontend
npm run dev
```

3. Open http://localhost:5173 in your browser

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/geocode` | GET | Convert location to coordinates |
| `/weather` | GET | Fetch historical weather data |
| `/analyze` | POST | AI climate analysis |
| `/create-tasks` | POST | Create Monday.com tasks |

## Environment Variables

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | Your OpenAI API key for GPT-4o |
| `MONDAY_API_KEY` | Monday.com API token |
| `MONDAY_BOARD_ID` | Target board ID for tasks |

## Demo Mode

The application works in demo mode without API keys configured. It will:
- Use live geocoding (OpenStreetMap - free)
- Use live weather data (Open-Meteo - free)
- Generate mock AI analysis
- Simulate Monday.com task creation

## Project Structure

```
wawa/
├── backend/
│   ├── main.py           # FastAPI application
│   ├── requirements.txt  # Python dependencies
│   └── .env.example      # Environment template
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── utils/        # API utilities
│   │   ├── App.jsx       # Main app component
│   │   └── index.css     # Global styles
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## License

MIT License
