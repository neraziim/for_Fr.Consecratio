import { z } from 'zod';
import { maxCount, prayerTypes } from '@/constants/prayers';

const name = z.string().max(200).transform((value) => value.normalize('NFC').trim().replace(/\s+/gu, ' '))
  .pipe(z.string().min(1).max(40).regex(/^[^\p{Cc}\p{Cf}]+$/u));
const pin = z.string().regex(/^[0-9]{6}$/);
export const groupIds = z.array(z.number().int().positive().max(2147483647)).max(100)
  .refine((ids) => new Set(ids).size === ids.length);
export const credentials = z.strictObject({ name, baptismName: name, pin });
export const registration = credentials.extend({ confirmPin: pin, groupIds })
  .refine((value) => value.pin === value.confirmPin);
export const pinChange = z.strictObject({ currentPin: pin, newPin: pin, confirmPin: pin })
  .refine(({ newPin, confirmPin }) => newPin === confirmPin);
export const memberships = z.strictObject({ groupIds });
export const submission = z.strictObject({
  submissionId: z.uuid().transform((value) => value.toLowerCase()),
  groupId: z.number().int().positive().max(2147483647).nullable(),
  prayers: z.array(z.strictObject({
    prayerType: z.enum(prayerTypes),
    count: z.number().int().min(0).max(maxCount),
  })).min(1).max(prayerTypes.length),
}).refine(({ prayers }) =>
  new Set(prayers.map(({ prayerType }) => prayerType)).size === prayers.length &&
  prayers.some(({ count }) => count > 0));
export type Submission = z.infer<typeof submission>;
