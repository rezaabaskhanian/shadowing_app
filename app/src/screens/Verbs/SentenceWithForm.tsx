import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { FONT_FAMILY } from '../../theme/typography';

export const SentenceWithForm: React.FC<{ sentence: string; form: string; style?: any }> = ({
  sentence,
  form,
  style,
}) => {
  if (!form) return <Text style={style}>{sentence}</Text>;
  const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = sentence.split(new RegExp(`\\b(${escaped})\\b`, 'i'));
  return (
    <Text style={style}>
      {parts.map((part, i) =>
        part.toLowerCase() === form.toLowerCase() ? (
          <Text key={i} style={styles.highlight}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
};

const styles = StyleSheet.create({
  highlight: {
    color: '#F24E1E',
    fontFamily: FONT_FAMILY.bold,
  },
});

