import { AppError } from '../utils/errors.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      return next(
        new AppError('Validation failed', 400, 'VALIDATION_ERROR', parsed.error.flatten().fieldErrors)
      );
    }
    req[source] = parsed.data;
    return next();
  };
}
