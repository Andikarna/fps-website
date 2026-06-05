import { createServer } from './infrastructure/server.js';
import dotenv from 'dotenv';

dotenv.config();

const port = process.env.PORT || 5000;
const app = createServer();

app.listen(port, () => {
  console.log(`[Warfront Server] Running on port http://localhost:${port}`);
});
