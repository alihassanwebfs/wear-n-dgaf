import 'dotenv/config';
import app from './app.js';
const port=Number(process.env.PORT || 5000);
app.listen(port,()=>console.log(`WEAR N DGAF API running on port ${port}`));
