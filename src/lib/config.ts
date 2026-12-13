export const PEOPLE = ['Nika', 'Rei'] as const;
export type Person = (typeof PEOPLE)[number];
export const MAX_AUDIO_MB = 10;
export const MAX_IMG_MB = 15;
export const WELCOMES = [
  'Welcome back. The light is good in here.',
  'Take your time. Nothing here is in a hurry.',
  'Someone may have left you something.',
  "It's a good day to leave a little of yourself here.",
  'Sit down. Stay a while.',
  'Quiet in here, in the best way.',
];
