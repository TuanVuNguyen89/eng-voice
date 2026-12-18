// The server sends topics and role-plays in English. The interface names them in its own language
// (shared/i18n topicNames / roleplay); something newer than the translations keeps its English.

/** A topic with its name in the interface language (name_en: the server's, for search). */
export function localTopic(t, topic) {
  if (!topic) return topic;
  return { ...topic, name_en: topic.name, name: t(`topicNames.${topic.id}`, { defaultValue: topic.name }) };
}

/** A role-play with its name, roles and goals in the interface language. */
export function localRoleplay(t, scenario) {
  if (!scenario) return scenario;
  const { id } = scenario;
  return {
    ...scenario,
    name_en: scenario.name,
    name: t(`roleplay.${id}.name`, { defaultValue: scenario.name }),
    sao_role: t(`roleplay.${id}.sao`, { defaultValue: scenario.sao_role }),
    learner_role: t(`roleplay.${id}.you`, { defaultValue: scenario.learner_role }),
    goals: (scenario.goals || []).map((goal, i) => t(`roleplay.${id}.goals.${i}`, { defaultValue: goal })),
  };
}

/** What a saved conversation was about (its role-play or its topic), in the interface language. */
export function sessionTopicName(t, session) {
  if (session.scenario?.id) {
    return t(`roleplay.${session.scenario.id}.name`, { defaultValue: session.topic_name });
  }
  return t(`topicNames.${session.topic_id}`, { defaultValue: session.topic_name });
}
