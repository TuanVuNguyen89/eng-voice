// The four main screens, in navigation order (the order also sets the slide direction).
export const TABS = [
  { id: 'talk', icon: 'chat' },
  { id: 'practice', icon: 'mic' },
  { id: 'notebook', icon: 'book' },
  { id: 'progress', icon: 'chart' },
];

export const tabIndex = (id) => TABS.findIndex((t) => t.id === id);
