import express from 'express';
import cors from 'cors';
import { submissionsRouter } from './routes/submissions.js';
import { judgesRouter } from './routes/judges.js';
import { queuesRouter } from './routes/queues.js';
import { evaluationsRouter } from './routes/evaluations.js';
import { questionTemplatesRouter } from './routes/questionTemplates.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());

app.use('/api/submissions', submissionsRouter);
app.use('/api/judges', judgesRouter);
app.use('/api/queues', queuesRouter);
app.use('/api/evaluations', evaluationsRouter);
app.use('/api/question-templates', questionTemplatesRouter);

app.get('/', (req, res) => {
  res.json({
    message: 'AI Judge API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      submissions: '/api/submissions',
      judges: '/api/judges',
      queues: '/api/queues',
      evaluations: '/api/evaluations',
      questionTemplates: '/api/question-templates',
    },
    frontend: 'http://localhost:5173',
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

