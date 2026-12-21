require('dotenv-flow/config');
const express = require('express');
const router = express.Router();
const { getOrder, getPaymentStatus, handleWebhook } = require('../controllers/cashfreeController');

const {authenticate}=require('../middleware/auth')
const pool=require('../config/database')
async function ownsOrder(req,res,next){
  try{
    const field=req.path.endsWith('/status')?'o.id::text':'p.cashfree_order_id';
    const result=await pool.query(`SELECT o.user_id FROM orders o JOIN payments p ON p.order_id=o.id WHERE ${field}=$1`,[req.params.orderId])
    if(!result.rows.some(row=>row.user_id===req.user.id||req.user.role==='ADMIN'))return res.status(404).json({error:'Order not found'})
    next()
  }catch(e){next(e)}
}
router.get('/orders/:orderId', authenticate, ownsOrder,getOrder);
router.get('/orders/:orderId/status', authenticate,ownsOrder,getPaymentStatus);
router.post('/webhook', handleWebhook);

module.exports = router;