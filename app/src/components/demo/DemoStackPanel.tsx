import { designTokens } from '@car/ui';
import { ScrollView, Text, View } from 'react-native';

import { demoFeatureItems, demoIntegrationItems, demoStackItems } from './demoShowcaseContent';

const panelColors = designTokens.dark;

type DemoStackPanelProps = {
  height: number;
  width: number;
};

function ShowcaseSection({
  compact = false,
  title,
  items,
}: {
  compact?: boolean;
  title: string;
  items: string[];
}): JSX.Element {
  return (
    <View style={{ gap: 8 }}>
      <Text
        style={{
          color: panelColors.tertiary,
          fontSize: 12,
          fontWeight: '700',
          letterSpacing: 0.3,
          textTransform: 'uppercase',
        }}
      >
        {title}
      </Text>

      <View
        style={{
          flexDirection: compact ? 'row' : 'column',
          flexWrap: compact ? 'wrap' : 'nowrap',
          gap: 6,
        }}
      >
        {items.map((item) => (
          <View
            key={item}
            style={{
              borderRadius: 12,
              borderWidth: 1,
              borderColor: panelColors.border,
              backgroundColor: panelColors.surface,
              paddingHorizontal: 10,
              paddingVertical: 7,
              ...(compact ? { width: '48%' as never } : null),
            }}
          >
            <Text
              style={{
                color: panelColors.primary,
                fontSize: compact ? 11 : 12,
                lineHeight: compact ? 14 : 16,
                fontWeight: '600',
              }}
            >
              {item}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function DemoStackPanel({ height, width }: DemoStackPanelProps): JSX.Element {
  return (
    <View style={{ width, height }}>
      <Text
        style={{
          color: panelColors.primary,
          fontSize: 13,
          fontWeight: '800',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
          marginBottom: 12,
        }}
      >
        Product snapshot
      </Text>

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 14, paddingBottom: 6 }}
      >
        <ShowcaseSection compact title="Stack" items={demoStackItems} />
        <ShowcaseSection compact title="Main features" items={demoFeatureItems} />
        <ShowcaseSection compact title="Third-party" items={demoIntegrationItems} />
      </ScrollView>
    </View>
  );
}
