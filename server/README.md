# Watch Out Mzansi - Backend Server

A comprehensive Node.js backend server for the Watch Out Mzansi safety reporting application, featuring blockchain-based incident logging with Supabase integration for tamper-proof safety incident reporting.

## 🚀 Features

- **Blockchain Incident Ledger**: Immutable safety incident recording using blockchain technology
- **Multimedia Support**: File upload capabilities for images, videos, audio, and documents
- **Supabase Integration**: Cloud database storage for persistent data
- **RESTful API**: Complete CRUD operations for safety reports
- **Secure File Handling**: Protected file uploads with type validation
- **Real-time Data**: Live incident reporting and retrieval

## 🏗️ Project Structure

```
server/
├── server.js              # Main server application
├── supabase.js            # Supabase client configuration
├── package.json           # Node.js dependencies and scripts
├── .env                   # Environment variables
├── create_table.sql       # Database schema
├── seed.js                # Database seeding utility
├── db.json                # Local JSON database backup
├── example-data.json      # Sample incident data
├── uploads/               # File upload storage
├── public/                # Static HTML files
│   ├── blockchain-viewer.html
│   └── multimedia-form.html
├── lib/                   # Utility libraries
└── demo scripts/          # Testing and demo utilities
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm
- Supabase account and project

### Installation & Setup

1. **Install Dependencies**
```bash
cd server
npm install
```

2. **Environment Configuration**
Copy the `.env.example` to `.env` and configure your Supabase credentials:
```bash
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
```

3. **Database Setup**
Run the SQL schema in your Supabase dashboard:
```bash
# Execute create_table.sql in your Supabase SQL editor
```

4. **Start the Server**
```bash
npm start
# or for development with auto-reload
npm run dev
```

The server will start on `http://localhost:3000`

## 📡 API Endpoints

### 1. Submit a Safety Report
**POST** `/report`

Submit a new safety incident to the blockchain.

**Request Body:**
```json
{
  "reporter": "John Doe",
  "location": "Main Street & 5th Ave", 
  "description": "Pothole causing traffic issues",
  "coordinates": {
    "latitude": -23.9045,
    "longitude": 29.4688
  },
  "incident_type": "Infrastructure",
  "anonymous": false
}
```

### 2. Submit Report with Multimedia
**POST** `/report/multimedia`

Submit a safety report with file attachments (images, videos, audio, documents).

**Form Data:**
- `reporter`: Reporter name
- `location`: Incident location
- `description`: Incident description
- `incident_type`: Type of incident
- `coordinates`: GPS coordinates (JSON string)
- `anonymous`: Boolean for anonymous reporting
- `media`: File uploads (multiple files supported)

### 3. View All Reports
**GET** `/chain`

Retrieve the entire blockchain with all safety reports.

### 4. Get Specific Block
**GET** `/block/:index`

Retrieve a specific block by its index.

### 5. Get Reports by Location
**GET** `/reports/location/:location`

Retrieve all reports for a specific location.

### 6. Verify Blockchain Integrity
**GET** `/verify`

Verify the integrity of the entire blockchain.

### 7. Get Blockchain Statistics
**GET** `/stats`

Get statistics about the blockchain (total blocks, reports, etc.).

## 🗄️ Database Schema

The application uses Supabase with the following table structure:

```sql
CREATE TABLE blocks (
    id SERIAL PRIMARY KEY,
    block_index INTEGER NOT NULL,
    timestamp BIGINT NOT NULL,
    data JSONB NOT NULL,
    previous_hash TEXT NOT NULL,
    hash TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 📁 File Upload Features

- **Supported Formats**: JPEG, PNG, WebP, MP4, AVI, MOV, MP3, WAV, PDF, TXT, DOC
- **File Size Limit**: 10MB per file
- **Multiple Files**: Up to 5 files per request
- **Storage**: Local uploads directory with Supabase metadata storage

## 🛠️ Development Tools

### Seeding Data
```bash
npm run seed
```

### Demo Scripts
- `demo.sh`: Basic API testing
- `demo-multimedia.sh`: Multimedia upload testing

### HTML Interfaces
- `/public/blockchain-viewer.html`: Visual blockchain explorer
- `/public/multimedia-form.html`: File upload testing interface

## 🔧 Configuration

### Environment Variables
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `PORT`: Server port (default: 3000)

### File Upload Configuration
- Maximum file size: 10MB
- Maximum files per request: 5
- Allowed file types: Images, videos, audio, documents

## 🚦 API Response Format

All API responses follow this structure:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {...},
  "timestamp": "2024-01-01T12:00:00Z"
}
```

## 🔐 Security Features

- File type validation
- File size limits
- Path traversal protection
- Input sanitization
- Blockchain integrity verification

## 🧪 Testing

The server includes test utilities and sample data for development:

- `test-supabase.js`: Supabase connection testing
- `test-report.txt`: Sample text report
- `example-data.json`: Sample incident data

## 📱 Integration with Frontend

This server is designed to work with the Watch Out Mzansi React frontend application. It provides all necessary endpoints for:

- Real-time incident reporting
- Map-based incident visualization  
- Anonymous and verified reporting
- Multimedia evidence submission
- Blockchain-verified incident history

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.
