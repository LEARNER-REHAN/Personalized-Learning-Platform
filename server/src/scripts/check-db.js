import dotenv from 'dotenv';
dotenv.config();
import {checkDatabase,pool} from '../config/db.js';
try{const db=await checkDatabase();console.log(`Database connection successful: ${db.databaseName} (MySQL ${db.version})`);}
catch(e){console.error(`Database check failed: ${e.code||e.message}`);process.exitCode=1;}
finally{await pool.end();}