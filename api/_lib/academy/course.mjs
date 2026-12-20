export const course = 'unlimited-possibilities';
export const steps = ['Observe', 'Separate', 'Practice'];
export const lesson = [
  'Pick one ordinary moment from today. Write what you could see, hear, or feel directly.',
  'Write what you assumed it meant on a separate line. Notice what that assumption made you want to do.',
  'Make two short entries each day for seven days, one earlier and one later. At the end, choose one pattern you actually saw and one thing you still don’t know.'
];
export async function startCheckout(pool, stripe, user, origin) {
  const checkout = await stripe.checkout.sessions.create({
    mode:'payment', payment_method_types:['card'], client_reference_id:user.id,
    metadata:{course, account:user.id}, success_url:origin+'/academy/student#classroom',
    cancel_url:origin+'/academy/student', line_items:[{quantity:1,price_data:{
      currency:'usd',unit_amount:5000,product_data:{name:'Unlimited Possibilities'}
    }}]
  });
  if (checkout.livemode !== false) throw Error('Unexpected payment mode');
  await pool.query('INSERT INTO academy.purchase(account_id,course,checkout) VALUES ($1,$2,$3)',[user.id,course,checkout.id]);
  return checkout.url;
}
export async function entitled(pool, stripe, user) {
  const {rows} = await pool.query('SELECT checkout FROM academy.purchase WHERE account_id=$1 AND course=$2 ORDER BY paid DESC, checked_at DESC NULLS FIRST',[user.id,course]);
  for (const {checkout} of rows) {
    const s = await stripe.checkout.sessions.retrieve(checkout,{expand:['payment_intent.latest_charge']});
    const charge=s.payment_intent?.latest_charge;
    const paid=s.livemode===false && s.client_reference_id===user.id && s.metadata?.course===course &&
      s.metadata?.account===user.id && s.mode==='payment' && s.payment_status==='paid' &&
      s.currency==='usd' && s.amount_total===5000 && charge?.paid===true &&
      charge.amount_refunded===0 && charge.disputed===false;
    await pool.query('UPDATE academy.purchase SET paid=$2,checked_at=now() WHERE checkout=$1',[checkout,paid]);
    if(paid) return true;
  }
  return false;
}
export async function readProgress(pool,user) {
  const {rows} = await pool.query('SELECT step,completed FROM academy.progress WHERE account_id=$1 AND course=$2',[user.id,course]);
  return rows[0] ?? {step:0,completed:false};
}
export async function advance(pool,user,step) {
  if(!Number.isInteger(step)||step<0||step>2) return false;
  await pool.query('INSERT INTO academy.progress(account_id,course,step) VALUES ($1,$2,0) ON CONFLICT DO NOTHING',[user.id,course]);
  await pool.query('UPDATE academy.progress SET step=least(step+1,2),completed=(step=2),updated_at=now() WHERE account_id=$1 AND course=$2 AND step=$3 AND NOT completed',[user.id,course,step]);
  return true;
}
