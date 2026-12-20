import pool from '../config/db.js';

export async function categories(req, res) {
  const [rows] = await pool.execute('SELECT id,name,slug FROM categories ORDER BY name');
  res.json(rows);
}
export async function products(req, res) {
  const { category, search, featured } = req.query;
  let sql = `SELECT p.id,p.name,p.slug,p.description,p.price,p.compare_price,p.image_url,p.stock,p.is_active,p.is_featured,c.name AS category
             FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.is_active=1`;
  const params = [];
  if (category) { sql += ' AND c.slug=?'; params.push(category); }
  if (search) { sql += ' AND (p.name LIKE ? OR p.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  if (featured === 'true') sql += ' AND p.is_featured=1';
  sql += ' ORDER BY p.is_featured DESC,p.created_at DESC';
  const [rows] = await pool.execute(sql, params);
  res.json(rows);
}
export async function productById(req, res) {
  const [rows] = await pool.execute('SELECT p.id,p.name,p.slug,p.description,p.price,p.compare_price,p.image_url,p.stock,c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.id=? AND p.is_active=1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({message:'Product not found.'});
  res.json(rows[0]);
}
export async function createOrder(req, res) {
  const { customer, items } = req.body || {};
  if (!customer?.name || !customer?.email || !customer?.phone || !customer?.address || !customer?.city || !Array.isArray(items) || !items.length) {
    return res.status(400).json({message:'Please complete your details and add at least one item.'});
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let subtotal = 0;
    const clean = [];
    for (const item of items) {
      const qty = Math.max(1, Math.min(20, Number(item.quantity) || 1));
      const [rows] = await conn.execute('SELECT id,name,price,stock,is_active FROM products WHERE id=? FOR UPDATE', [Number(item.productId)]);
      const p = rows[0];
      if (!p || !p.is_active) throw new Error('A product in your cart is unavailable.');
      if (p.stock < qty) throw new Error(`${p.name} does not have enough stock.`);
      subtotal += Number(p.price) * qty;
      clean.push({id:p.id,name:p.name,price:Number(p.price),qty});
    }
    const fee = Number(process.env.DELIVERY_FEE || 250);
    const total = subtotal + fee;
    const orderNumber = `WND-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random()*900+100)}`;
    const [result] = await conn.execute(
      `INSERT INTO orders (order_number,customer_name,email,phone,address,city,notes,subtotal,delivery_fee,total,payment_method)
       VALUES (?,?,?,?,?,?,?,?,?,?, 'COD')`,
      [orderNumber,customer.name,customer.email,customer.phone,customer.address,customer.city,customer.notes || null,subtotal,fee,total]
    );
    for (const item of clean) {
      await conn.execute('INSERT INTO order_items (order_id,product_id,product_name,unit_price,quantity) VALUES (?,?,?,?,?)',[result.insertId,item.id,item.name,item.price,item.qty]);
      await conn.execute('UPDATE products SET stock=stock-? WHERE id=?',[item.qty,item.id]);
    }
    await conn.commit();
    res.status(201).json({message:'Order placed. You are all set.',orderNumber,total});
  } catch (error) {
    await conn.rollback();
    res.status(400).json({message:error.message || 'Could not place order.'});
  } finally { conn.release(); }
}
