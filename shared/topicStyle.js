// How each topic and role-play looks in the web and mobile apps: a line icon (shared/icons), its
// colour, and the group it is listed in.
// Ids come from backend/app/content/topics.json and scenarios.json; a new id falls back to a neutral style.
const TOPICS = {
  daily: ['sun', '#d97706', 'everyday'],
  family: ['users', '#db2777', 'everyday'],
  food: ['food', '#dc2626', 'everyday'],
  meal: ['food', '#ea580c', 'everyday'],
  hobbies: ['palette', '#9333ea', 'everyday'],
  music: ['music', '#e11d48', 'everyday'],
  movies: ['film', '#7c3aed', 'everyday'],
  sports: ['ball', '#059669', 'everyday'],
  weather: ['weather', '#0891b2', 'everyday'],
  smalltalk: ['coffee', '#b45309', 'everyday'],
  books: ['book', '#4f46e5', 'everyday'],
  childhood: ['smile', '#f59e0b', 'everyday'],
  social: ['phone', '#2563eb', 'everyday'],
  education: ['school', '#7c3aed', 'study'],
  work: ['briefcase', '#475569', 'study'],
  interview: ['mic', '#1f6feb', 'study'],
  tech: ['laptop', '#2563eb', 'study'],
  future: ['rocket', '#db2777', 'study'],
  money: ['wallet', '#059669', 'study'],
  stress: ['heart', '#e11d48', 'study'],
  travel: ['plane', '#0284c7', 'out'],
  restaurant: ['food', '#b45309', 'out'],
  directions: ['map', '#059669', 'out'],
  doctor: ['doctor', '#0d9488', 'out'],
  shopping: ['bag', '#ea580c', 'out'],
  city: ['building', '#475569', 'out'],
  environment: ['leaf', '#16a34a', 'out'],
  tet: ['flag', '#dc2626', 'out'],
  abroad: ['globe', '#0284c7', 'out'],
};

const SCENARIOS = {
  cafe: ['coffee', '#b45309'],
  hotel: ['building', '#2563eb'],
  doctor: ['doctor', '#0d9488'],
  directions: ['map', '#059669'],
  'shop-return': ['bag', '#ea580c'],
  interview: ['briefcase', '#1f6feb'],
  airport: ['plane', '#0284c7'],
  booking: ['call', '#7c3aed'],
};

export const TOPIC_GROUPS = ['everyday', 'study', 'out'];

/** { icon, color, group } for a topic id. */
export function topicStyle(id) {
  const [icon, color, group] = TOPICS[id] || ['chat', '#64748b', 'out'];
  return { icon, color, group };
}

/** { icon, color } for a role-play scenario id. */
export function scenarioStyle(id) {
  const [icon, color] = SCENARIOS[id] || ['target', '#64748b'];
  return { icon, color };
}
