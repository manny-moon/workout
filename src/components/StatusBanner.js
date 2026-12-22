import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function StatusBanner({ status }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    setIsVisible(true);

    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 10000);

    return () => clearTimeout(timer);
  }, [status.phase, status.message]);

  if (!isVisible) {
    return null;
  }

  return (
    <View
      style={[
        styles.banner,
        status.phase === 'success' && styles.bannerSuccess,
        status.phase === 'error' && styles.bannerError,
      ]}
    >
      <Text style={styles.bannerText}>{status.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 52,
    backgroundColor: '#1f2937',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    zIndex: 999,
  },
  bannerSuccess: {
    backgroundColor: '#065f46',
  },
  bannerError: {
    backgroundColor: '#991b1b',
  },
  bannerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});
