import app from './app';
import config from './config';

const server = app.listen(config.port, () => {
  console.log('=================================');
  console.log(`🚀 Praana API - ${config.env.toUpperCase()}`);
  console.log(`📍 http://localhost:${config.port}/api/${config.apiVersion}`);
  console.log('=================================');
});

const gracefulShutdown = (signal: string) => {
  console.log(`\n${signal} received: closing server`);
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default server;

