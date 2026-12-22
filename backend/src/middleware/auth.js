import { verifyAccessToken } from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';
import { User } from '../models/User.js';

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    const token = header.slice(7).trim();
    const payload = verifyAccessToken(token);

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError('Account is inactive or not found', 401, 'UNAUTHORIZED');
    }

    req.user = user;
    req.auth = {
      userId: user._id.toString(),
      shopId: user.shopId ? user.shopId.toString() : null,
      role: user.role,
      email: user.email,
    };
    return next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(new AppError('Invalid or expired access token', 401, 'TOKEN_INVALID'));
  }
}
