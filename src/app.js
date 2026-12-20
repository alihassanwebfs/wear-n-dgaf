import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import api from './routes/api.js';

const app=express();
app.set('trust proxy',1);
const origins=(process.env.FRONTEND_ORIGIN || 'http://localhost:5173').split(',').map(x=>x.trim());
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use(cors({origin:(origin,cb)=>{
  if (!origin || origins.includes('*') || origins.includes(origin)) return cb(null,true);
  return cb(new Error('Origin not allowed by CORS'));
}}));
app.use(express.json({limit:'1mb'}));
app.use('/api',rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:true,legacyHeaders:false}));
app.use('/api',api);
app.use((req,res)=>res.status(404).json({message:'Route not found.'}));
app.use((err,req,res,next)=>{
  console.error(err);
  if (err.message==='Origin not allowed by CORS') return res.status(403).json({message:'Origin not allowed.'});
  res.status(500).json({message:'Server error. Please try again.'});
});
export default app;
