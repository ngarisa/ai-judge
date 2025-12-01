# AI Judge

A full-stack web application for evaluating submissions using AI judges. This application allows you to upload submissions, define AI judges with custom rubrics, assign judges to questions, and run evaluations that call real LLM providers to produce verdicts.

## Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Routing**: React Router
- **Data Fetching**: TanStack Query (React Query)
- **Styling**: Tailwind CSS
- **Port**: 5173

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express
- **Language**: TypeScript
- **Database**: SQLite with Prisma ORM
- **Validation**: Zod
- **LLM Provider**: OpenAI (via official Node SDK)
- **Port**: 3000

### Database Schema
The application uses Prisma with SQLite to persist:
- **Submissions**: Uploaded submission data
- **QuestionTemplates**: Question definitions
- **Answers**: Answers associated with submissions
- **Judges**: AI judge configurations (name, system prompt, target model, active flag)
- **QuestionJudgeAssignments**: Assignments of judges to questions in queues
- **Evaluations**: Results of AI judge evaluations (verdict, reasoning, status, token usage, cost)

## Setup Instructions

### Prerequisites
- Node.js 18 or higher
- npm (comes with Node.js)

### Installation

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```
   Or manually:
   ```bash
   npm install
   cd server && npm install && cd ..
   cd client && npm install && cd ..
   ```

2. **Set up environment variables**:
   Create a `.env` file in the `server/` directory:
   ```bash
   cd server
   touch .env
   ```
   Then edit `server/.env` and add:
   ```
   OPENAI_API_KEY=your_api_key_here
   DATABASE_URL="file:./dev.db"
   ```
   **Important**: The `.env` file must be in the `server/` directory, not the root directory.

3. **Set up the database**:
   ```bash
   cd server
   npx prisma generate
   npx prisma migrate dev --name init
   cd ..
   ```
   This will create the SQLite database file at `server/dev.db` (or `server/prisma/dev.db` depending on migrations).

4. **Start the development servers**:
   ```bash
   npm run dev
   ```

   This will start:
   - Backend server on http://localhost:3000
   - Frontend app on http://localhost:5173

   Open http://localhost:5173 in your browser to use the application.

## Usage

### 1. Upload Submissions
- Navigate to the "Upload" page
- Select a JSON file matching the expected format (see `sample_input.json` for an example)
- Click "Upload & Ingest" to process the submissions

### 2. Create Judges
- Go to the "Judges" page
- Click "Create Judge"
- Fill in:
  - **Name**: A descriptive name for the judge
  - **System Prompt / Rubric**: The evaluation criteria the judge will use
  - **Target Model**: The OpenAI model to use (default: `gpt-4o-mini`)
  - **Active**: Whether the judge is currently active

### 3. Assign Judges to Questions
- Navigate to "Queues"
- Click on a queue to view its questions
- For each question, use the multi-select to assign one or more judges
- Judges will be automatically saved when selected

### 4. Run Evaluations
- On a queue detail page, click "Run AI Judges"
- Optionally check "Include previously failed evaluations?" to retry failed evaluations
- Click "Run" to start the evaluation process
- The system will:
  - Find all submissions in the queue
  - For each submission and question, call the assigned judges
  - Store the verdicts (pass/fail/inconclusive) and reasoning in the database

### 5. View Results
- Go to the "Results" page
- View cost statistics at the top:
  - Total tokens used today
  - Dollars spent today
  - Average cost per submission
  - Active judges count
  - Cost breakdown per judge
- Use filters to narrow down evaluations by:
  - Judge(s)
  - Question(s)
  - Verdict(s)
  - Queue
- View summary statistics including pass rate with visual bar charts
- Browse individual evaluations with full reasoning

## API Endpoints

### Submissions
- `POST /api/submissions/upload` - Upload and ingest submission JSON

### Judges
- `GET /api/judges` - List all judges
- `POST /api/judges` - Create a new judge
- `PUT /api/judges/:id` - Update a judge
- `PATCH /api/judges/:id/toggle` - Toggle judge active status

### Queues
- `GET /api/queues` - List all queues with submission counts
- `GET /api/queues/:queueId/questions` - Get questions in a queue with judge assignments
- `POST /api/queues/:queueId/questions/:questionTemplateId/assignments` - Assign judges to a question

### Evaluations
- `POST /api/evaluations/queues/:queueId/run-evaluations` - Run AI evaluations for a queue (supports `retryFailed` parameter)
- `GET /api/evaluations` - Get evaluations with optional filters (judgeIds, questionTemplateIds, verdicts, queueId)
- `GET /api/evaluations/cost-stats` - Get cost statistics (tokens, dollars spent, cost per judge, average cost per submission)

### Question Templates
- `GET /api/question-templates` - Get all question templates (enhancement for better filtering)

## Enhancements Beyond Requirements

This implementation includes several features that go beyond the basic requirements:

### 1. Retry Failed Evaluations
- **Feature**: Option to retry previously failed evaluations when running AI judges
- **Benefit**: Allows recovery from transient errors (network issues, rate limits) without re-running successful evaluations
- **Implementation**: `retryFailed` parameter in the run-evaluations endpoint

### 2. Flexible JSON Format Support
- **Feature**: Backend accepts multiple JSON input formats for submissions
- **Details**: 
  - Supports both `q_template` and `data` field names for questions
  - Accepts answers as either arrays or objects keyed by question ID
- **Benefit**: More robust data ingestion that handles variations in input format

### 3. Robust LLM Response Parsing
- **Feature**: Advanced JSON extraction with fallback logic
- **Details**: Extracts JSON from LLM responses even when wrapped in extra text or markdown
- **Benefit**: More reliable evaluation execution, reducing failed evaluations due to parsing errors

### 4. Enhanced Results Filtering
- **Feature**: Additional queue filter in Results view (beyond required judge, question, and verdict filters)
- **Benefit**: Better organization when working with multiple queues

### 5. Visual Statistics Dashboard
- **Feature**: Visual bar charts showing pass/fail/inconclusive distribution
- **Details**: Color-coded progress bars alongside the text-based pass rate
- **Benefit**: Quick visual assessment of evaluation quality

### 6. Comprehensive Error Tracking
- **Feature**: Evaluation status field (`completed`/`failed`) with detailed error messages
- **Details**: Stores full LLM raw responses for debugging
- **Benefit**: Better observability and debugging capabilities

### 7. Question Templates API
- **Feature**: Dedicated endpoint for fetching all question templates
- **Benefit**: Improved filtering UX and potential for future features

### 8. Token Usage & Cost Tracking
- **Feature**: Automatic tracking of token usage and cost calculation for each evaluation
- **Details**: 
  - Stores prompt tokens, completion tokens, and total tokens per evaluation
  - Calculates cost based on OpenAI pricing for different models
  - Provides cost statistics dashboard showing total tokens, dollars spent, cost per judge, and average cost per submission
- **Benefit**: Full visibility into API usage and costs for budget management

### 9. Production-Ready UX
- **Features**:
  - Active navigation state highlighting
  - Loading states for all async operations
  - Empty states with helpful messages
  - Comprehensive error handling with user-friendly messages
  - Responsive design for mobile and desktop
  - Proper scrolling for dropdowns and tables
  - Detailed date/time formatting (including seconds)

## Trade-offs and Design Decisions

### SQLite + Prisma
- **Why**: Simple, file-based database that requires no separate server setup
- **Trade-off**: Not suitable for high-concurrency production use, but perfect for local development and small deployments
- **Alternative**: Easy to swap to PostgreSQL/MySQL by changing the Prisma datasource

### OpenAI as LLM Provider
- **Why**: Reliable, well-documented API with good TypeScript support
- **Trade-off**: Vendor lock-in, but the abstraction is clean enough to swap providers
- **Default Model**: `gpt-4o-mini` is used by default for cost efficiency

### Sequential Evaluation Execution
- **Why**: Respects OpenAI rate limits and avoids overwhelming the API
- **Trade-off**: Slower for large batches, but more reliable
- **Future**: Could be enhanced with batching and retry logic with exponential backoff

### Monorepo Structure
- **Why**: Single repository for easier development and deployment
- **Trade-off**: Slightly more complex initial setup, but better for coordinated changes

### TypeScript Everywhere
- **Why**: Type safety reduces bugs and improves developer experience
- **Trade-off**: Slightly more verbose, but catches errors at compile time

## File Structure

```
ai-judge/
├── client/                 # Frontend React app
│   ├── src/
│   │   ├── api/           # API client functions
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── App.tsx        # Main app component
│   │   └── main.tsx       # Entry point
│   ├── package.json
│   └── vite.config.ts
├── server/                 # Backend Express app
│   ├── src/
│   │   ├── routes/        # API route handlers
│   │   ├── utils/          # Utility functions (cost calculator)
│   │   ├── db.ts          # Prisma client
│   │   └── index.ts       # Express server
│   ├── prisma/
│   │   ├── schema.prisma  # Database schema
│   │   └── migrations/    # Database migrations
│   ├── .env               # Environment variables (create this file)
│   └── package.json
├── sample_input.json       # Example submission data
├── package.json            # Root package.json with dev scripts
└── README.md               # This file
```

## Development

### Running Individual Services
- Backend only: `cd server && npm run dev`
- Frontend only: `cd client && npm run dev`

### Database Management
- View database: `cd server && npx prisma studio`
  - Opens Prisma Studio at http://localhost:5555
- Create migration: `cd server && npx prisma migrate dev --name migration_name`
- Reset database: `cd server && npx prisma migrate reset`
- **Note**: The database file is located at `server/dev.db` or `server/prisma/dev.db` depending on your setup

### Troubleshooting

#### Database not found or empty
If you see "Cannot GET /" or empty database:
- Ensure `.env` file exists in `server/` directory (not root)
- Verify `DATABASE_URL="file:./dev.db"` in `server/.env`
- Run migrations: `cd server && npx prisma migrate dev`

#### OpenAI API errors
- Verify `OPENAI_API_KEY` is set in `server/.env`
- Check that the API key is valid and has credits
- The server will fail to start if the key is missing (this is expected)

#### Port already in use
- Backend (3000): Change `PORT` in `server/.env` or kill the process using port 3000
- Frontend (5173): Vite will automatically try the next available port

