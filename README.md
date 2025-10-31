# Watch Out Mzansi

A full-stack prototype for a community safety reporting platform focused on Limpopo, South Africa.

## Features

- **Frontend**: React + Tailwind CSS with map-first design
- **Backend**: Node.js + Express with JSON DB (lowdb)
- **AI Analytics**: Server-side clustering for incident verification and risk prediction

## Project Structure

```
watch-out-mzansi/
├── client/          # React frontend
├── server/          # Node.js backend
└── README.md
```

## Quick Start

### Prerequisites
- Node.js 18+
- npm

### Installation & Running

1. **Clone or setup the project**

2. **Start the server:**
   ```bash
   cd server
   npm install
   npm run dev
   ```
   Server runs on http://localhost:4000

3. **Start the client (in a new terminal):**
   ```bash
   cd client
   npm install
   npm run dev
   ```
   Client runs on http://localhost:5173

## Demo Flow

1. **View Dashboard**: See stats, map with pins, and risk areas
2. **Submit Report**: Go to Report page, fill form, submit (shows toast)
3. **Verify Incidents**: Call `/api/verify` to run clustering (e.g., via browser or curl)
4. **View Alerts**: Check Alerts page for verified incidents
5. **Risk Prediction**: Dashboard shows predictions based on recent reports

## API Endpoints

- `GET /api/reports` - All reports
- `POST /api/reports` - Submit report
- `GET /api/alerts` - Verified alerts
- `GET /api/verify` - Run verification
- `GET /api/predict?days=7` - Risk predictions
- `GET /api/heatmap` - Heatmap data

## Tech Stack

### Frontend
- React 19 + TypeScript + Vite
- Tailwind CSS + Heroicons
- React Router

### Backend
- Node.js + Express
- lowdb (JSON file DB)
- density-clustering (DBSCAN for verification)

## Future Enhancements

- Replace lowdb with MongoDB/Firestore
- Integrate Google Maps API
- Add push notifications (FCM/Twilio)
- Implement real ML pipeline for predictions
- Add user authentication
- PWA with service worker

## Notes

- Sample data seeded on first run
- Clustering uses DBSCAN with simple parameters
- Map is placeholder; pins are clickable
- No API keys required for demo
# WatchOutMzanzi
