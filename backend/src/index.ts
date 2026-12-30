import express from 'express';
import http from 'http';
import cors from 'cors';
import { config } from './config/environment.js';
import { requireSession } from './config/session.js';
import { connectDatabase, closeDatabase, getDatabase } from './database/mongo.js';
import { wsHub } from './websockets/hub.js';
import { pipelineManager } from './compiler/pipelineManager.js';
import { simulator } from './simulator/deviceSimulator.js';

// Route imports
import telemetryRoutes from './routes/telemetryRoutes.js';
import graphRoutes from './routes/graphRoutes.js';
import deviceRoutes from './routes/deviceRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import simulatorRoutes from './routes/simulatorRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js';
import smsRoutes from './routes/smsRoutes.js';
import authRoutes from './routes/authRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import rulesRoutes from './routes/rulesRoutes.js';

export const app = express();

app.use(cors({
  origin: config.corsOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Health Check Endpoints
app.get('/health', async (_req, res) => {
  try {
    await getDatabase().command({ ping: 1 }, { timeoutMS: 3000 });
  } catch {
    res.status(503).json({ status: 'unavailable' });
    return;
  }
  res.json({
    status: 'ok',
    service: 'NexusFlow Reactive Rule Engine',
    version: '2.0.0',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: 'MongoDB Native Time-Series',
  });
});

// Authenticate before granting access to shared simulator state.
app.use('/api/auth', authRoutes);
app.post('/api/mock-webhook-receiver', (_req, res) => {
  res.json({ received: true, timestamp: new Date().toISOString() });
});
app.use('/api', requireSession);
app.use('/api/telemetry', telemetryRoutes);
app.use('/api/graphs', graphRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/simulator', simulatorRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/sms', smsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/rules', rulesRoutes);

// Error handling middleware
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err.status === 400 || err.status === 413 ? err.status : 500;
  console.error('Request failed', status);
  res.status(status).json({ error: status === 500 ? 'Internal Server Error' : 'Invalid request body' });
});

const server = http.createServer(app);

// Initialize WebSocket Hub
wsHub.init(server);

async function startServer(): Promise<void> {
  try {
    await connectDatabase();
    await pipelineManager.loadFromDatabase();

    // Start IoT Simulator automatically in background
    simulator.start();

    server.listen(config.port, '0.0.0.0', () => {
      console.log(`===================================================================`);
      console.log(`⚡ NexusFlow Reactive Engine & Ingestion API running on port ${config.port}`);
      console.log('WebSocket hub ready on /ws');
      console.log(`🍃 Native MongoDB Time-Series collection active`);
      console.log(`🔀 RxJS Stream Compiler ready`);
      console.log(`===================================================================`);
    });
  } catch (err) {
    const code = (err as { code?: unknown })?.code;
    const reason = code === 8000 || code === 18 ? 'MongoDB authentication failed' :
      err instanceof Error ? err.name : 'Unknown error';
    console.error('Server initialization failed:', reason, typeof code === 'number' ? code : '');
    process.exit(1);
  }
}

// Graceful shutdown
async function gracefulShutdown(signal: string) {
  console.log(`\nReceived ${signal}. Shutting down NexusFlow engine gracefully...`);
  simulator.stop();
  pipelineManager.shutdown();
  await closeDatabase();
  server.close(() => {
    console.log('NexusFlow HTTP & WebSocket server closed.');
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Only start when run directly (not in unit tests)
if (process.env.NODE_ENV !== 'test') {
  startServer();
}
