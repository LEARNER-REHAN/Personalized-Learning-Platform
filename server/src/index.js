import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import {pool,checkDatabase} from './config/db.js';
import authRoutes from './routes/auth.js';
import topicRoutes from './routes/topics.js';
import materialRoutes from './routes/materials.js';
import assessmentRoutes from './routes/assessments.js';
const app=express(),port=Number(process.env.PORT||5001);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || origin.includes('localhost') || origin.includes('127.0.0.1')) {
      return callback(null, true);
    }
    const origins = process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',').map(s=>s.trim()) : [];
    if (origins.includes(origin)) return callback(null, true);
    callback(null, true);
  },
  credentials: true
}));
app.use(express.json({limit:'1mb'}));
app.get('/api/health',async(_req,res)=>{try{const db=await checkDatabase();res.json({status:'ok',database:db.databaseName,mysql_version:db.version});}catch{res.status(503).json({status:'error',message:'Database connection failed.'});}});
app.use('/api/auth',authRoutes);app.use('/api/topics',topicRoutes);app.use('/api/materials',materialRoutes);app.use('/api/assessments',assessmentRoutes);
app.use((req,res)=>res.status(404).json({message:`Route not found: ${req.method} ${req.path}`}));
app.use((err,_req,res,_next)=>{console.error('API error:',err.code||err.message);if(err.code==='ER_DUP_ENTRY')return res.status(409).json({message:'That record already exists.'});if(err.code==='ER_NO_SUCH_TABLE')return res.status(503).json({message:'Database tables are missing. Run server/sql/schema.sql in MySQL Workbench.'});if(err.code==='ER_ACCESS_DENIED_ERROR')return res.status(503).json({message:'Database login failed. Check server/.env credentials.'});res.status(500).json({message:'Unexpected server error.'});});
const server=app.listen(port,()=>console.log(`Learning Platform API listening on http://localhost:${port}`));
server.on('error',e=>{console.error('Server failed to start:',e.message);process.exitCode=1;});
process.on('SIGINT',async()=>{server.close();await pool.end();process.exit(0);});process.on('SIGTERM',async()=>{server.close();await pool.end();process.exit(0);});