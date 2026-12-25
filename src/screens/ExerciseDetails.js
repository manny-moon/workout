import { Picker } from '@react-native-picker/picker';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

const CATEGORIES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core', 'Soccer'];


const CATEGORY_COLORS = {
  Chest: '#f97316',
  Back: '#0ea5e9',
  Shoulders: '#8b5cf6',
  Biceps: '#22c55e',
  Triceps: '#ef4444',
  Legs: '#f59e0b',
  Core: '#0b3ef5',
  Soccer: '#000000',
  Uncategorized: '#6b7280'
};

export default function ExerciseDetails({ route, weightExercises, onUpdateWeightExercise }) {
  const { exerciseId, title } = route.params;
  const exercise = weightExercises.find((item) => item.exercise_id === exerciseId);

  const [currentDraft, setCurrentDraft] = useState(null);

  const persistExerciseField = (field, value) => {
    if (!exercise) {
      return;
    }

    const currentValue = exercise[field] ?? '';
    if (value === currentValue) {
      return;
    }

    onUpdateWeightExercise(exercise.exercise_id, { [field]: value });
    setCurrentDraft(null);
  };

  return (
    <View style={styles.container}>
      {!exercise ? (
        <>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>This exercise no longer exists.</Text>
        </>
      ) : (
        <>
          <Text style={styles.title}>Exercise Details</Text>
          <View style={styles.itemRow}>
            <View style={styles.topRow}>
              <View style={styles.titleRow}>
                <Text style={styles.itemText}>{exercise.name}</Text>
                <View
                  style={[
                    styles.categoryPill,
                    { backgroundColor: CATEGORY_COLORS[exercise.category] },
                  ]}
                >
                  <Text style={styles.categoryPillText}>
                    {exercise.category}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.metricsRow}>
              <TextInput
                style={styles.metricInput}
                placeholder="sets"
                keyboardType="numbers-and-punctuation"
                value={currentDraft?.field === 'sets' ? currentDraft.value : (exercise?.sets ?? '')}
                onChangeText={(value) => setCurrentDraft({ field: 'sets', value })}
                onBlur={() => persistExerciseField('sets', currentDraft?.field === 'sets' ? currentDraft.value : (exercise?.sets ?? ''))}
              />
              <TextInput
                style={styles.metricInput}
                placeholder="reps"
                keyboardType="numbers-and-punctuation"
                value={currentDraft?.field === 'reps' ? currentDraft.value : (exercise?.reps ?? '')}
                onChangeText={(value) => setCurrentDraft({ field: 'reps', value })}
                onBlur={() => persistExerciseField('reps', currentDraft?.field === 'reps' ? currentDraft.value : (exercise?.reps ?? ''))}
              />
              <TextInput
                style={styles.metricInput}
                placeholder="weight (lb)"
                keyboardType="numbers-and-punctuation"
                value={currentDraft?.field === 'weight_lb' ? currentDraft.value : (exercise?.weight_lb ?? '')}
                onChangeText={(value) => setCurrentDraft({ field: 'weight_lb', value })}
                onBlur={() => persistExerciseField('weight_lb', currentDraft?.field === 'weight_lb' ? currentDraft.value : (exercise?.weight_lb ?? ''))}
              />
            </View>
          </View>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={exercise.category ?? 'Uncategorized'}
              onValueChange={(value) =>
                onUpdateWeightExercise(exercise.exercise_id, { category: value })
              }
            >
              <Picker.Item label="Select category" value="Uncategorized" />
              {CATEGORIES.map((category) => (
                <Picker.Item
                  key={category}
                  label={category}
                  value={category}
                />
              ))}
            </Picker>
          </View>
          <TextInput
            style={styles.notesInput}
            placeholder="notes"
            multiline
            value={currentDraft?.field === 'notes' ? currentDraft.value : (exercise?.notes ?? '')}
            onChangeText={(value) => setCurrentDraft({ field: 'notes', value })}
            onBlur={() => persistExerciseField('notes', currentDraft?.field === 'notes' ? currentDraft.value : (exercise?.notes ?? ''))}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f4f5',
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  itemRow: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemText: {
    fontSize: 16,
    color: '#111827',
  },
  categoryPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  categoryPillText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  metricInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  pickerWrapper: {
    marginTop: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    overflow: 'hidden',
  },
  notesInput: {
    marginTop: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 100,
    textAlignVertical: 'top',
  },
});
