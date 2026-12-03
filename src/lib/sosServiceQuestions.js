// Service-specific request questions. Each launch service asks only what that
// Hero needs to show up with the right equipment. Answers are written into the
// mission notes the Hero sees ("HERO PREPARATION DETAILS").
//
// type: 'choice' = tap one option, 'text' = short typed answer.
// required: the request can't be sent until it's answered.

export const SERVICE_QUESTIONS = {
  fuel: [
    { key: 'fuelType', label: 'What kind of fuel?', type: 'choice', required: true, options: ['Regular 87', 'Mid-grade 89', 'Premium 91–93', 'Diesel'] },
    { key: 'fuelAmount', label: 'How much fuel?', type: 'choice', options: ['1 gallon', '2 gallons', '3 gallons', '5 gallons'] },
    { key: 'ranOut', label: 'Did it run completely out?', type: 'choice', options: ['Yes, engine won’t start', 'No, running on empty'] },
  ],
  tow: [
    { key: 'towReason', label: 'Why does it need a tow?', type: 'choice', required: true, options: ['Won’t start', 'Accident', 'Flat with no spare', 'Overheated', 'Stuck (ditch, mud, snow)', 'Other'] },
    { key: 'rolls', label: 'Can it roll and steer?', type: 'choice', options: ['Yes', 'No, wheels locked or damaged', 'Not sure'] },
    { key: 'driveType', label: 'Drive type', type: 'choice', options: ['Front-wheel drive', 'Rear-wheel drive', 'All-wheel / 4x4', 'Not sure'] },
    { key: 'keys', label: 'Keys with the vehicle?', type: 'choice', options: ['Yes', 'No'] },
    { key: 'towTo', label: 'Where should it be towed?', type: 'text', required: true, wide: true, placeholder: 'Shop name or full address' },
  ],
  jump: [
    { key: 'symptom', label: 'What happens when you try to start it?', type: 'choice', required: true, options: ['Clicking', 'Nothing at all', 'Cranks slowly', 'Dash lights only', 'Not sure'] },
    { key: 'engine', label: 'Engine type', type: 'choice', options: ['Gas', 'Diesel', 'Hybrid'] },
    { key: 'battery', label: 'Where is the battery?', type: 'choice', options: ['Under the hood', 'Trunk or under a seat', 'Not sure'] },
  ],
  flat: [
    { key: 'whichTire', label: 'Which tire?', type: 'choice', required: true, options: ['Front driver', 'Front passenger', 'Rear driver', 'Rear passenger', 'More than one'] },
    { key: 'spare', label: 'Do you have a spare?', type: 'choice', required: true, options: ['Yes, full-size', 'Yes, small donut', 'No spare', 'Not sure'] },
    { key: 'wheelLock', label: 'Wheel locks?', type: 'choice', options: ['Yes, I have the lock key', 'Yes, key is missing', 'No locks', 'Not sure'] },
    { key: 'tireSize', label: 'Tire size (optional)', type: 'text', placeholder: 'On the tire wall, like 225/55R17' },
  ],
  lockout: [
    { key: 'keysWhere', label: 'Where are the keys?', type: 'choice', required: true, options: ['Locked inside', 'Locked in the trunk', 'Lost', 'Key fob is dead', 'Key broke'] },
    { key: 'running', label: 'Is the engine running?', type: 'choice', options: ['Yes', 'No'] },
    { key: 'inside', label: 'Anyone inside?', type: 'choice', required: true, options: ['No one', 'Child inside', 'Pet inside'] },
  ],
};

// Shown with the answer it belongs to. A child or pet locked in a car is a 911 call first.
export const QUESTION_ALERTS = {
  inside: {
    'Child inside': 'A child is locked in the car: call 911 now. S.O.S. is still on the way.',
    'Pet inside': 'If it’s hot or cold out, call 911 now. S.O.S. is still on the way.',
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
