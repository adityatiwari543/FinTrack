const { z } = require('zod');

const isValidDecimalPrecision = (val) => {
  if (val === undefined || val === null) return true;
  const str = val.toString().trim();
  if (str.includes('.')) {
    const decimals = str.split('.')[1];
    return decimals.length <= 2;
  }
  return true;
};

const createTransactionSchema = z.object({
  amount: z.coerce.number()
    .positive('Amount must be a positive number')
    .refine(isValidDecimalPrecision, {
      message: 'Amount cannot have more than 2 decimal places'
    }),
  type: z.enum(['income', 'expense'], {
    errorMap: () => ({ message: "Type must be either 'income' or 'expense'" })
  }),
  category: z.string().trim().min(1, 'Category is required').max(100),
  date: z.string().optional().refine(val => !val || !isNaN(Date.parse(val)), {
    message: 'Date must be a valid ISO date string'
  }),
  note: z.string().trim().max(500, 'Note cannot exceed 500 characters').optional().default('')
});

const updateTransactionSchema = z.object({
  amount: z.coerce.number()
    .positive('Amount must be a positive number')
    .refine(isValidDecimalPrecision, {
      message: 'Amount cannot have more than 2 decimal places'
    })
    .optional(),
  type: z.enum(['income', 'expense']).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  date: z.string().optional().refine(val => !val || !isNaN(Date.parse(val)), {
    message: 'Date must be a valid ISO date string'
  }),
  note: z.string().trim().max(500).optional()
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided to update'
});

const queryTransactionsSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format').optional(),
  type: z.enum(['income', 'expense']).optional(),
  category: z.string().trim().optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

const summaryQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format').optional()
});

module.exports = {
  createTransactionSchema,
  updateTransactionSchema,
  queryTransactionsSchema,
  summaryQuerySchema
};
