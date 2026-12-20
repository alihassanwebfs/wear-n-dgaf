import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import {
  login,
  me,
  forgotPassword,
  changePassword
} from '../controllers/authController.js';

import {
  categories,
  products,
  productById,
  createOrder
} from '../controllers/storeController.js';

import {
  dashboard,
  adminProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  orders,
  updateOrderStatus
} from '../controllers/adminController.js';

import { requireAdmin } from '../middleware/auth.js';

const router = Router();

const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again after 15 minutes.' }
});

router.get('/health', (req, res) =>
  res.json({ status: 'ok', service: 'WEAR N DGAF API' })
);

router.post('/admin/login', login);
router.post('/admin/forgot-password', recoveryLimiter, forgotPassword);
router.post('/admin/change-password', requireAdmin, changePassword);

router.get('/admin/me', requireAdmin, me);

router.get('/categories', categories);
router.get('/products', products);
router.get('/products/:id', productById);
router.post('/orders', createOrder);

router.get('/admin/dashboard', requireAdmin, dashboard);
router.get('/admin/products', requireAdmin, adminProducts);
router.post('/admin/products', requireAdmin, addProduct);
router.put('/admin/products/:id', requireAdmin, updateProduct);
router.delete('/admin/products/:id', requireAdmin, deleteProduct);
router.get('/admin/orders', requireAdmin, orders);
router.patch('/admin/orders/:id/status', requireAdmin, updateOrderStatus);

export default router;