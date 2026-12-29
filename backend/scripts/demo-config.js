// This configuration is intentionally isolated and never reads .env or Atlas.
process.env.NODE_ENV = 'demo';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27019/gigflow_demo?directConnection=true&replicaSet=rs0';
process.env.JWT_SECRET = 'gigflow-local-demo-only-not-a-production-key';
process.env.FRONTEND_URL = 'http://127.0.0.1:5179,http://localhost:5179';
process.env.PORT = '8019';
process.env.HOST = '127.0.0.1';
