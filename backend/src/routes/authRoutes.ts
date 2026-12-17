import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { env } from '../config/env.js';
import { AuthRequest, requireAuth, signToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { Favourite } from '../models/Favourite.js';
import { RestaurantOwner } from '../models/RestaurantOwner.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(100),
  role: z.enum(['customer', 'owner']).default('customer'),
  city: z.string().trim().min(2).max(60).default('Hyderabad'),
  businessName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(30).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

const googleSchema = z.object({
  idToken: z.string().min(10),
  role: z.enum(['customer', 'owner']).default('customer'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  city: z.string().trim().min(2).max(60).optional(),
  avatar: z.string().trim().min(1).max(500).optional(),
  bio: z.string().trim().max(300).optional(),
});

router.get('/config', (_req, res) => {
  res.json({
    googleEnabled: Boolean(env.googleClientId),
    googleClientId: env.googleClientId || null,
  });
});

router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, role, city, businessName, phone } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      city,
      isDemo: false,
    });

    if (role === 'owner') {
      await RestaurantOwner.create({
        userId: user._id,
        businessName: businessName || `${name}'s Kitchen`,
        phone: phone || 'Not provided',
        verificationStatus: 'pending',
        isDemo: false,
      });
    }

    const token = signToken(user._id.toString(), user.role);
    res.status(201).json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        city: user.city,
        bio: user.bio,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = signToken(user._id.toString(), user.role);
    res.json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        city: user.city,
        bio: user.bio,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/google', validateBody(googleSchema), async (req, res, next) => {
  try {
    if (!env.googleClientId) {
      res.status(501).json({
        error:
          'Google Sign-In is not configured on this server. Set GOOGLE_CLIENT_ID in backend/.env.',
      });
      return;
    }

    const client = new OAuth2Client(env.googleClientId);
    const ticket = await client.verifyIdToken({
      idToken: req.body.idToken,
      audience: env.googleClientId,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      res.status(401).json({ error: 'Unable to verify Google account' });
      return;
    }

    let user = await User.findOne({
      $or: [{ googleId: payload.sub }, { email: payload.email.toLowerCase() }],
    });

    if (!user) {
      user = await User.create({
        name: payload.name || payload.email.split('@')[0],
        email: payload.email.toLowerCase(),
        googleId: payload.sub,
        avatar: payload.picture || undefined,
        role: req.body.role,
        isDemo: false,
      });
      if (req.body.role === 'owner') {
        await RestaurantOwner.create({
          userId: user._id,
          businessName: `${user.name}'s Kitchen`,
          phone: 'Not provided',
          verificationStatus: 'pending',
          isDemo: false,
        });
      }
    } else if (!user.googleId) {
      user.googleId = payload.sub;
      await user.save();
    }

    const token = signToken(user._id.toString(), user.role);
    res.json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        city: user.city,
        bio: user.bio,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await User.findById(req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [totalReviews, favRestaurants, favDishes, ownerProfile] =
      await Promise.all([
        Review.countDocuments({ userId: user._id }),
        Favourite.countDocuments({
          userId: user._id,
          targetType: 'restaurant',
        }),
        Favourite.countDocuments({ userId: user._id, targetType: 'food' }),
        user.role === 'owner'
          ? RestaurantOwner.findOne({ userId: user._id })
          : null,
      ]);

    res.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        city: user.city,
        bio: user.bio,
        createdAt: user.createdAt,
      },
      stats: {
        totalReviews,
        totalRatings: totalReviews,
        favouriteRestaurants: favRestaurants,
        favouriteDishes: favDishes,
      },
      ownerProfile,
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/me',
  requireAuth,
  validateBody(updateProfileSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const updated = await User.findByIdAndUpdate(
        req.user!.id,
        { $set: req.body },
        { new: true, runValidators: true }
      );
      if (!updated) {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      res.json({
        user: {
          id: updated._id.toString(),
          name: updated.name,
          email: updated.email,
          role: updated.role,
          avatar: updated.avatar,
          city: updated.city,
          bio: updated.bio,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
