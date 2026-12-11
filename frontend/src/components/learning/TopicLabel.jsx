import Icon from '../ui/Icon';
import { scenarioStyle, topicStyle } from '@shared/topicStyle';

/** A topic's (or role-play's) coloured icon and name. */
export default function TopicLabel({ topic, scenario = false }) {
  const { icon, color } = scenario ? scenarioStyle(topic.id) : topicStyle(topic.id);
  return (
    <span className="topic-label" style={{ '--c': color }}>
      <Icon name={icon} size="sm" />
      {topic.name}
    </span>
  );
}
