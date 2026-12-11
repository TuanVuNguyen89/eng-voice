// A topic's (or role-play's) coloured icon and its name.
import { scenarioStyle, topicStyle } from '@shared/topicStyle';
import { View } from 'react-native';
import Icon, { type IconName } from '@/components/ui/Icon';
import { Txt, type TxtSize } from '@/components/ui/Text';

export default function TopicLabel({
  topic,
  scenario = false,
  size = 'small',
}: {
  topic: { id: string; name: string };
  scenario?: boolean;
  size?: TxtSize;
}) {
  const { icon, color } = scenario ? scenarioStyle(topic.id) : topicStyle(topic.id);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon name={icon as IconName} size="sm" color={color} />
      <Txt size={size} weight="medium" tone="inkStrong">
        {topic.name}
      </Txt>
    </View>
  );
}
