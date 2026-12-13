import { z } from 'zod'

// Notification preferences toggles. Send any subset of them.
export const updateSettingsSchema = z
  .object({
    notif: z
      .object({ email: z.boolean(), digest: z.boolean(), reminders: z.boolean() })
      .partial()
      .refine(v => Object.keys(v).length > 0, { message: 'Send at least one notification setting' })
  })
