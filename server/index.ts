import 'dotenv/config';
import { validateEnv } from './middleware/validateEnv';

// Antes de importar la app: sus módulos leen el entorno al cargarse.
validateEnv();
const { app } = await import('./app');

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`Hotel Gema en http://localhost:${port}`));
