import { Router } from 'express';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  uploadImages.array('images', 5),
  (req: AuthRequest, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'No valid image files uploaded' });
      return;
    }

    const urls = files.map((file) => `/uploads/${file.filename}`);
    res.status(201).json({ urls });
  }
);

export default router;
