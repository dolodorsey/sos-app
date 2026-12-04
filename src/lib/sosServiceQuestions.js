// Service-specific request questions. Each launch service asks only what that
// Hero needs to show up with the right equipment. Answers are written into the
// mission notes the Hero sees ("HERO PREPARATION DETAILS").
//
// type: 'choice' = tap one option, 'text' = short typed answer.
// required: the request can't be sent until it's answered.

export const SERVICE_QUESTIONS = {
  fuel: [
    { key: 'fuelType', label: 'What kind of fuel?', type: 'choice', required: true, options: ['Regular', 'Premium', 'Diesel'] },
    { key: 'fuelAmount', label: 'How many gallons?', type: 'choice', options: ['1', '2', '5'] },
  ],
  tow: [
    { key: 'towReason', label: 'What happened?', type: 'choice', required: true, options: ['Won’t start', 'Accident', 'Other'] },
    { key: 'towTo', label: 'Where should we tow it?', type: 'text', required: true, wide: true, placeholder: 'Shop name or address' },
  ],
  jump: [
    { key: 'symptom', label: 'What happens when you start it?', type: 'choice', required: true, options: ['Clicking', 'Nothing', 'Not sure'] },
  ],
  flat: [
    { key: 'whichTire', label: 'Which tire?', type: 'choice', required: true, options: ['Front', 'Back', 'Not sure'] },
    { key: 'spare', label: 'Do you have a spare?', type: 'choice', required: true, options: ['Yes', 'No', 'Not sure'] },
  ],
  lockout: [
    { key: 'keysWhere', label: 'Where are the keys?', type: 'choice', required: true, options: ['Locked inside', 'Lost', 'Not sure'] },
    { key: 'inside', label: 'Anyone inside?', type: 'choice', required: true, options: ['No', 'Child', 'Pet'] },
  ],
};

// Always shown on that service's request form (not a question).
// Lockout: Heroes only open a vehicle after an ownership check (Hero safety rules, Dec 3, 2026).
export const SERVICE_NOTES = {
  lockout: 'Have your ID ready. Your Hero checks it against the registration, insurance card or rental agreement before opening the car.',
};

// Shown with the answer it belongs to. A child or pet locked in a car is a 911 call first.
export const QUESTION_ALERTS = {
  inside: {
    Child: 'A child is locked inside: call 911 now. S.O.S. is still on the way.',
    Pet: 'If it’s hot or cold out, call 911 now. S.O.S. is still on the way.',
  },
};

const BY_NAME = { towing: 'tow', 'fuel delivery': 'fuel', 'jump start': 'jump', 'flat tire help': 'flat', lockout: 'lockout' };

export function serviceKey(service) {
  const name = String(service?.name || '').toLowerCase().trim();
  if (BY_NAME[name]) return BY_NAME[name];
  if (name.includes('tow')) return 'tow';
  if (name.includes('fuel') || name.includes('gas')) return 'fuel';
  if (name.includes('jump') || name.includes('battery')) return 'jump';
  if (name.includes('tire') || name.includes('flat')) return 'flat';
  if (name.includes('lock')) return 'lockout';
  return null;
}

export const questionsFor = service => SERVICE_QUESTIONS[serviceKey(service)] || [];
export const noteFor = service => SERVICE_NOTES[serviceKey(service)] || '';

// First required question that is still blank, or null when the request can be sent.
export function missingAnswer(service, answers = {}) {
  return questionsFor(service).find(q => q.required && !String(answers[q.key] || '').trim()) || null;
}

// Lines for the Hero's notes, in question order, skipping blanks.
export function answerLines(service, answers = {}) {
  return questionsFor(service)
    .filter(q => String(answers[q.key] || '').trim())
    .map(q => `${q.label.replace(/ \(optional\)$/, '').replace(/\?$/, '')}: ${String(answers[q.key]).trim()}`);
}
