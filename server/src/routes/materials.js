import {Router} from 'express';
import {pool} from '../config/db.js';
import {requireAuth,requireRole} from '../middleware/auth.js';
const router=Router();
router.get('/',async(req,res,next)=>{try{
 const topicId=req.query.topic_id?Number(req.query.topic_id):null;
 let sql='SELECT m.id,m.topic_id,t.title topic_title,m.title,m.description,m.resource_url,m.material_type FROM materials m JOIN topics t ON t.id=m.topic_id',params=[];
 if(topicId){sql+=' WHERE m.topic_id=?';params.push(topicId);}sql+=' ORDER BY m.created_at DESC';
 const [materials]=await pool.execute(sql,params);res.json({materials});
}catch(e){next(e);}});
router.post('/',requireAuth,requireRole('faculty','admin'),async(req,res,next)=>{try{
 const {topic_id,title,description='',resource_url='',material_type='link'}=req.body;
 if(!Number.isInteger(Number(topic_id))||!String(title||'').trim())return res.status(400).json({message:'Valid topic_id and title are required.'});
 const [r]=await pool.execute('INSERT INTO materials(topic_id,title,description,resource_url,material_type) VALUES(?,?,?,?,?)',[Number(topic_id),String(title).trim(),description,resource_url,material_type]);
 res.status(201).json({id:r.insertId,topic_id:Number(topic_id),title:String(title).trim()});
}catch(e){next(e);}});
export default router;