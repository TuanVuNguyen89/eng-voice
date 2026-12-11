export type TopicGroup = 'everyday' | 'study' | 'out';

export const TOPIC_GROUPS: TopicGroup[];
/** The icon name (shared/icons), colour and list group of a topic id. */
export function topicStyle(id: string): { icon: string; color: string; group: TopicGroup };
/** The icon name and colour of a role-play scenario id. */
export function scenarioStyle(id: string): { icon: string; color: string };
