import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  FlatList,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import AnimatedPressable from '../components/AnimatedPressable';
import { matchesSearch } from '../utils/search';

const Pressable = AnimatedPressable;

const CATEGORIES = ['All', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core', 'Soccer', 'Uncategorized'];


const CATEGORY_COLORS = {
  Chest: '#f97316',
  Back: '#0ed7e9',
  Shoulders: '#8b5cf6',
  Biceps: '#22c55e',
  Triceps: '#ef4444',
  Legs: '#f59e0b',
  Core: '#0b3ef5',
  Soccer: '#000000',
  Uncategorized: '#6b7280'
};


export default function Exercises({
  navigation,
  weightExercises,
  onAddWeightExercise,
  onDeleteWeightExercise,
  onUpdateWeightExercise,
}) {
  const [exerciseName, setExerciseName] = useState('');
  const [isSelectorCollapsed, setIsSelectorCollapsed] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [currentDraft, setCurrentDraft] = useState(null);

  const handleAddExercise = () => {
    onAddWeightExercise(exerciseName);
    setExerciseName('');
  };

  const persistExerciseField = (exerciseId, field, value) => {
    const exercise = weightExercises.find((item) => item.exercise_id === exerciseId);
    if (!exercise) {
      return;
    }

    const currentValue = exercise[field] ?? '';
    if (value === currentValue) {
      return;
    }

    onUpdateWeightExercise(exerciseId, { [field]: value });
    setCurrentDraft(null);
  };
  
  const sortedExerciseOptions = [...weightExercises].sort((a, b) => {
    // sorts by category first, then name

    if (a.category !== b.category) {
      //compare categories alphabetically
      return a.category < b.category ? -1 : 1
    }

    return a.name.localeCompare(b.name);
  });

  const filteredExerciseOptions = sortedExerciseOptions.filter((exercise) => {
    //if true, it gets included
    //if it matches category
    return (selectedCategory === 'All' || exercise.category === selectedCategory) && 
        //and it matches search query
        exercise.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
  
    //if it matches name
    

    return categoryPass && queryPass;
  });

  return (
      <View style={styles.container}>
        <View style={styles.formRow}>
          <TextInput
            style={styles.input}
            placeholder="Enter exercise"
            value={exerciseName}
            onChangeText={setExerciseName}
            onSubmitEditing={handleAddExercise}
          />
          <Pressable style={styles.addButton} onPress={handleAddExercise}>
            <Text style={styles.addButtonText}>Add</Text>
          </Pressable>
        </View>
        {/* Category filters  and search */}
        <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryFiltersRow}
            >
              {CATEGORIES.map((categoryFilter) => {
                const isActive = selectedCategory === categoryFilter;
                return (
                  <Pressable
                    key={categoryFilter}
                    style={[
                      styles.categoryFilterChip,
                      isActive && styles.categoryFilterChipActive,
                    ]}
                    onPress={() => setSelectedCategory(categoryFilter)}
                  >
                    <Text
                      style={[
                        styles.categoryFilterText,
                        isActive && styles.categoryFilterTextActive,
                      ]}
                    >
                      {categoryFilter}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <TextInput
              style={styles.searchInput}
              placeholder="Search exercises"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
        </View>

        <FlatList
          data={filteredExerciseOptions}
          keyExtractor={(item) => item.exercise_id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const categoryColor = CATEGORY_COLORS[item.category];

            // each item row
            return (
              <View style={styles.itemRow}>
                <View style={styles.topRow}>
                  <Pressable
                    style={styles.itemTitleButton}
                    onPress={() =>
                      navigation.navigate('ExerciseDetails', {
                        exerciseId: item.exercise_id,
                        title: item.name,
                      })
                    }
                  >
                    <View style={styles.titleRow}>
                      <Text style={styles.itemText}>{item.name}</Text>
                      <View
                        style={[
                          styles.categoryPill,
                          { backgroundColor: categoryColor },
                        ]}
                      >
                        <Text style={styles.categoryPillText}>{item.category}</Text>
                      </View>
                    </View>
                  </Pressable>
                  <Pressable
                    style={styles.deleteButton}
                    onPress={() => onDeleteWeightExercise(item.exercise_id)}
                  >
                    <Text style={styles.deleteButtonText}>X</Text>
                  </Pressable>
                </View>
                <View style={styles.metricsRow}>
                  <TextInput
                    style={styles.metricInput}
                    placeholder="sets"
                    keyboardType="numbers-and-punctuation"
                    value={currentDraft?.value ?? item.sets ?? ''}
                    onChangeText={(value) => setCurrentDraft({ exerciseId: item.exercise_id, field: 'sets', value })}
                    onBlur={() => persistExerciseField(item.exercise_id, 'sets', currentDraft?.value ?? item.sets ?? '')}
                  />
                  <TextInput
                    style={styles.metricInput}
                    placeholder="reps"
                    keyboardType="numbers-and-punctuation"
                    value={currentDraft?.value ?? item.reps ?? ''}
                    onChangeText={(value) => setCurrentDraft({ exerciseId: item.exercise_id, field: 'reps', value })}
                    onBlur={() => persistExerciseField(item.exercise_id, 'reps', currentDraft?.value ?? item.reps ?? '')}
                  />
                  <TextInput
                    style={styles.metricInput}
                    placeholder="weight (lb)"
                    keyboardType="numbers-and-punctuation"
                    value={currentDraft?.value ?? item.weight_lb ?? ''}
                    onChangeText={(value) => setCurrentDraft({ exerciseId: item.exercise_id, field: 'weight_lb', value })}
                    onBlur={() => persistExerciseField(item.exercise_id, 'weight_lb', currentDraft?.value ?? item.weight_lb ?? '')}
                  />
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No exercises yet.</Text>
          }
        />

        <StatusBar style="auto" />
      </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 12,
    color: '#111827',
  },

  selectorCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
    marginBottom: 14,
  },
  selectorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  selectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  selectorToggleIcon: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '700',
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  categoryFiltersRow: {
    gap: 8,
    paddingVertical: 10,
  },
  categoryFilterChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#ffffff',
  },
  categoryFilterChipActive: {
    backgroundColor: '#f97316',
    borderColor: '#f97316',
  },
  categoryFilterText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 12,
  },
  categoryFilterTextActive: {
    color: '#ffffff',
  },
  optionsList: {
    maxHeight: 220,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 6,
    backgroundColor: '#ffffff',
  },
  dragHintText: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 8,
  },
  optionRow: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  optionRowSelected: {
    backgroundColor: '#e5e7eb',
  },
  optionRowDraggingSource: {
    opacity: 0.2,
  },
  optionRowDragIndicator: {
    width: 260,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  optionName: {
    flex: 1,
    color: '#111827',
    fontWeight: '600',
    marginRight: 8,
  },
  emptySelectorText: {
    textAlign: 'center',
    color: '#6b7280',
    paddingVertical: 12,
  },
  selectedLabel: {
    marginTop: 10,
    marginBottom: 8,
    color: '#4b5563',
    fontWeight: '500',
  },
  addButton: {
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  addButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  helperText: {
    color: '#6b7280',
    marginBottom: 10,
  },
  supersetToolbar: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 10,
  },
  supersetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff7ed',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  supersetBannerText: {
    flex: 1,
    color: '#1f2937',
    fontWeight: '600',
    marginRight: 8,
  },
  formRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  addButton: {
    backgroundColor: '#f97316',
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 24,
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
  itemText: {
    fontSize: 16,
    color: '#111827',
  },
  itemTitleButton: {
    flex: 1,
    marginRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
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
  deleteButton: {
    marginLeft: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#dc2626',
  },
  deleteButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: 20,
  },
});
