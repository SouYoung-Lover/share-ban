import React from 'react';
import { View, StyleSheet } from 'react-native';

export default function AnimatedScreen({ children, style }) {
  // Instant rendering - no animation for maximum responsiveness
  return (
    <View style={[styles.container, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141414',
  },
});
