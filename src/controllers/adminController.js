import pool from '../config/db.js';

const fields = ['name','description','price','compare_price','image_url','category_id','stock','is_active','is_featured'];
function cleanProduct(body) {
  const p = {};
  for (const key of fields) if (body[key] !== undefined) p[key] = body[key];
  p.name = String(p.name || '').trim();
  if (!p.name || !Number.isFinite(Number(p.price)) || Number(p.price) < 0) throw new Error('Product name and a valid price are required.');
  p.price = Number(p.price);
  p.stock = Math.max(0, Number.parseInt(p.stock ?? 0,10) || 0);
  p.is_active = p.is_active === false || p.is_active === 0 ? 0 : 1;
  p.is_featured = p.is_featured ? 1 : 0;
  p.slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') + '-' + Date.now().toString(36);
  return p;
}
export async function dashboard(req,res) {
  const [[p]] = await pool.execute('SELECT COUNT(*) AS products, SUM(stock) AS units FROM products');
  const [[o]] = await pool.execute("SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS revenue FROM orders WHERE status <> 'cancelled'");
  const [[pending]] = await pool.execute("SELECT COUNT(*) AS pending FROM orders WHERE status='pending'");
  res.json({products:Number(p.products),units:Number(p.units||0),orders:Number(o.orders),revenue:Number(o.revenue),pending:Number(pending.pending)});
}
export async function adminProducts(req,res) {
  const [rows] = await pool.execute('SELECT p.*,c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.created_at DESC');
  res.json(rows);
}
export async function addProduct(req,res) {
  try {
    const p=cleanProduct(req.body);
    const [r]=await pool.execute('INSERT INTO products (name,slug,description,price,compare_price,image_url,category_id,stock,is_active,is_featured) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [p.name,p.slug,p.description||'',p.price,p.compare_price||null,p.image_url||'',p.category_id||null,p.stock,p.is_active,p.is_featured]);
    res.status(201).json({id:r.insertId,message:'Product added.'});
  } catch(e) { res.status(400).json({message:e.message}); }
}
export async function updateProduct(req,res) {
  try {
    const p=cleanProduct(req.body);
    const [r]=await pool.execute('UPDATE products SET name=?,description=?,price=?,compare_price=?,image_url=?,category_id=?,stock=?,is_active=?,is_featured=? WHERE id=?',
      [p.name,p.description||'',p.price,p.compare_price||null,p.image_url||'',p.category_id||null,p.stock,p.is_active,p.is_featured,req.params.id]);
    if (!r.affectedRows) return res.status(404).json({message:'Product not found.'});
    res.json({message:'Product updated.'});
  } catch(e) { res.status(400).json({message:e.message}); }
}
export async function deleteProduct(req,res) {
  const [r]=await pool.execute('DELETE FROM products WHERE id=?',[req.params.id]);
  if (!r.affectedRows) return res.status(404).json({message:'Product not found.'});
  res.json({message:'Product deleted.'});
}
export async function orders(req,res) {
  const [rows]=await pool.execute('SELECT * FROM orders ORDER BY created_at DESC');
  for (const order of rows) {
    const [items]=await pool.execute('SELECT product_name,unit_price,quantity FROM order_items WHERE order_id=?',[order.id]);
    order.items=items;
  }
  res.json(rows);
}
export async function updateOrderStatus(req,res) {
  const allowed=['pending','confirmed','shipped','delivered','cancelled'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({message:'Invalid order status.'});
  const [r]=await pool.execute('UPDATE orders SET status=? WHERE id=?',[req.body.status,req.params.id]);
  if (!r.affectedRows) return res.status(404).json({message:'Order not found.'});
  res.json({message:'Order status updated.'});
}
