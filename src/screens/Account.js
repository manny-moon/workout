import { useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import AnimatedPressable from '../components/AnimatedPressable';

const Pressable = AnimatedPressable;

export default function Account({ session, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      if (!session?.user?.id) {
        setProfile(null);
        return;
      }

      setIsLoadingProfile(true);
      setProfileError('');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!isMounted) {
        return;
      }

      if (error) {
        setProfileError(error.message);
        setProfile(null);
      } else {
        setProfile(data ?? null);
      }

      setIsLoadingProfile(false);
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [session]);

  const profileFields = profile
    ? Object.entries(profile).filter(([key]) => key !== 'id')
    : [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Account</Text>
        {session?.user ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Supabase account</Text>
            <Text style={styles.detailLabel}>Email</Text>
            <Text style={styles.detailValue}>{session.user.email ?? 'No email set'}</Text>
            <Text style={styles.detailLabel}>User ID</Text>
            <Text style={styles.detailValue}>{session.user.id}</Text>
            <Text style={styles.detailLabel}>Created</Text>
            <Text style={styles.detailValue}>
              {session.user.created_at ? new Date(session.user.created_at).toLocaleString() : 'Unknown'}
            </Text>
          </View>
        ) : (
          <Text style={styles.subtitle}>No active session.</Text>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Stored profile info</Text>
          {isLoadingProfile ? (
            <Text style={styles.subtitle}>Loading profile...</Text>
          ) : profileError ? (
            <Text style={styles.errorText}>{profileError}</Text>
          ) : profileFields.length > 0 ? (
            profileFields.map(([key, value]) => (
              <View key={key} style={styles.profileRow}>
                <Text style={styles.detailLabel}>{key}</Text>
                <Text style={styles.detailValue}>{String(value ?? '')}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.subtitle}>No profile data saved yet.</Text>
          )}
        </View>

        <Pressable style={styles.logoutButton} onPress={onLogout}>
          <Text style={styles.logoutButtonText}>Log out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f4f5',
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  subtitle: {
    color: '#6b7280',
    fontSize: 16,
  },
  section: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  detailLabel: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    textTransform: 'uppercase',
  },
  detailValue: {
    color: '#111827',
    fontSize: 15,
    marginTop: 2,
  },
  profileRow: {
    marginBottom: 6,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 15,
  },
  logoutButton: {
    marginTop: 18,
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
});
