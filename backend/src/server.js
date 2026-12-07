import app from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.PORT, () => {
  console.log(`vCraft API server running at: http://localhost:${env.PORT}/api/v1`);
  console.log(`Environment: ${env.NODE_ENV}`);
});

export default server;
