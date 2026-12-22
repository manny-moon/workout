import { useEffect, useRef, useState } from 'react';
import DragList from 'react-native-draglist';
import {
  Animated,
  FlatList,
  Keyboard,
  PanResponder,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import AnimatedPressable from '../components/AnimatedPressable';

export const Pressable = AnimatedPressable;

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

const SUPERSET_COLORS = [
  '#f97316',
  '#0ea5e9',
  '#22c55e',
  '#8b5cf6',
  '#ef4444',
  '#14b8a6',
];

function createUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Math.floor(Math.random() * 256);
  }

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
}

export default function WorkoutDetails({
  navigation,
  route,
  workouts,
  availableExercises,
  onAddExerciseToWorkout,
  onCreateExerciseSuperset,
  onDeleteExercise,
  onReorderWorkoutExercises,
  onSetExerciseSuperset,
  onUpdateWeightExercise,
}) {
  const { workoutId, title } = route.params;
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isSelectorCollapsed, setIsSelectorCollapsed] = useState(true);
  const [draggingOption, setDraggingOption] = useState(null);
  const [dropZoneActive, setDropZoneActive] = useState(false);
  const [isSupersetSelectionMode, setIsSupersetSelectionMode] = useState(false);
  const [selectedSupersetExerciseIds, setSelectedSupersetExerciseIds] = useState([]);
  const [completedExerciseIds, setCompletedExerciseIds] = useState([]);

  const draggingOptionRef = useRef(null);
  const dropZoneActiveRef = useRef(false);
  const suppressTapAfterLongPressRef = useRef(false);
  const dragIndicatorPosition = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const dragIndicatorSizeRef = useRef({ width: 260, height: 40 });

  const lastDragPointRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef(null);
  const containerBoundsRef = useRef({ x: 0, y: 0 });
  const workoutListZoneRef = useRef(null);
  const workoutListBoundsRef = useRef(null);

  const workout = workouts.find((item) => item.id === workoutId);
  const exercises = workout?.exercises ?? [];

  const sortedExerciseOptions = [...availableExercises].sort((a, b) => {
    const aCategory = normalizeCategory(a.category);
    const bCategory = normalizeCategory(b.category);

    if (aCategory !== bCategory) {
      return aCategory.localeCompare(bCategory);
    }

    return a.name.localeCompare(b.name);
  });

  const filteredExerciseOptions = sortedExerciseOptions.filter((exercise) => {
    const normalizedCategory = normalizeCategory(exercise.category);
    const categoryPass =
      selectedCategory === 'all' || normalizedCategory === selectedCategory;
    const queryPass = exercise.name
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());

    return categoryPass && queryPass;
  });

  const selectedExercise = availableExercises.find(
    (exercise) => exercise.id === selectedExerciseId
  );

  const measureWorkoutListZone = () => {
    if (containerRef.current) {
      containerRef.current.measureInWindow((x, y) => {
        containerBoundsRef.current = { x, y };
      });
    }

    if (!workoutListZoneRef.current) {
      return;
    }

    workoutListZoneRef.current.measureInWindow((x, y, width, height) => {
      workoutListBoundsRef.current = { x, y, width, height };
    });
  };

  const isPointInsideDropTarget = (point, zone) => {
    if (!zone) {
      return false;
    }

    const padding = 18;
    return (
      point.x >= zone.x - padding &&
      point.x <= zone.x + zone.width + padding &&
      point.y >= zone.y - padding &&
      point.y <= zone.y + zone.height + padding
    );
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      measureWorkoutListZone();
    }, 0);

    return () => clearTimeout(timer);
  }, [exercises.length, filteredExerciseOptions.length]);

  useEffect(() => {
    setSelectedSupersetExerciseIds((currentIds) =>
      currentIds.filter((exerciseId) =>
        exercises.some((exercise) => exercise.id === exerciseId)
      )
    );
  }, [exercises]);

  useEffect(() => {
    setCompletedExerciseIds((currentIds) =>
      currentIds.filter((exerciseId) =>
        exercises.some((exercise) => exercise.id === exerciseId)
      )
    );
  }, [exercises]);

  const toLocalIndicatorPosition = (point) => ({
    x:
      point.x -
      containerBoundsRef.current.x -
      dragIndicatorSizeRef.current.width / 2,
    y:
      point.y -
      containerBoundsRef.current.y -
      dragIndicatorSizeRef.current.height / 2,
  });

  const finishOptionDrag = () => {
    const draggedExercise = draggingOptionRef.current;
    if (!draggedExercise) {
      return;
    }

    const releasePoint = lastDragPointRef.current;
    const droppedInWorkoutList = isPointInsideDropTarget(
      releasePoint,
      workoutListBoundsRef.current
    );

    if (droppedInWorkoutList || dropZoneActiveRef.current) {
      onAddExerciseToWorkout(workoutId, draggedExercise.id);
    }

    draggingOptionRef.current = null;
    setDraggingOption(null);
    dropZoneActiveRef.current = false;
    setDropZoneActive(false);
  };

  const startOptionDrag = (item, startPoint) => {
    measureWorkoutListZone();

    draggingOptionRef.current = item;
    setDraggingOption(item);
    lastDragPointRef.current = startPoint;

    const localPosition = toLocalIndicatorPosition(startPoint);
    dragIndicatorPosition.setValue(localPosition);

    const isActive = isPointInsideDropTarget(startPoint, workoutListBoundsRef.current);
    dropZoneActiveRef.current = isActive;
    setDropZoneActive(isActive);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => Boolean(draggingOptionRef.current),
      onMoveShouldSetPanResponder: () => Boolean(draggingOptionRef.current),
      onMoveShouldSetPanResponderCapture: () => Boolean(draggingOptionRef.current),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (event) => {
        if (!draggingOptionRef.current) {
          return;
        }

        const point = {
          x: event.nativeEvent.pageX,
          y: event.nativeEvent.pageY,
        };

        lastDragPointRef.current = point;
        dragIndicatorPosition.setValue(toLocalIndicatorPosition(point));

        const isActive = isPointInsideDropTarget(point, workoutListBoundsRef.current);
        if (isActive !== dropZoneActiveRef.current) {
          dropZoneActiveRef.current = isActive;
          setDropZoneActive(isActive);
        }
      },
      onPanResponderRelease: () => {
        if (draggingOptionRef.current) {
          finishOptionDrag();
        }
      },
      onPanResponderTerminate: () => {
        if (draggingOptionRef.current) {
          finishOptionDrag();
        }
      },
    })
  ).current;

  const handleAddExercise = () => {
    onAddExerciseToWorkout(workoutId, selectedExerciseId);
    setSelectedExerciseId('');
  };

  const handleItemLongPress = (onDragStart) => {
    suppressTapAfterLongPressRef.current = true;
    onDragStart();
  };

  const handleItemPressOut = (onDragEnd) => {
    if (suppressTapAfterLongPressRef.current) {
      onDragEnd();
    }
  };

  const shouldSkipTap = () => {
    if (!suppressTapAfterLongPressRef.current) {
      return false;
    }

    suppressTapAfterLongPressRef.current = false;
    return true;
  };

  const supersetIds = Array.from(
    new Set(exercises.map((exercise) => exercise.supersetId).filter(Boolean))
  );

  const supersetMetaById = supersetIds.reduce((meta, supersetId, index) => {
    meta[supersetId] = {
      label: `S${index + 1}`,
      color: SUPERSET_COLORS[index % SUPERSET_COLORS.length],
    };
    return meta;
  }, {});

  const handleRemoveFromSuperset = (item) => {
    onSetExerciseSuperset(workoutId, item.id, null);
  };

  const selectedSupersetExercises = exercises.filter((exercise) =>
    selectedSupersetExerciseIds.includes(exercise.id)
  );

  const selectedExistingSupersetIds = Array.from(
    new Set(selectedSupersetExercises.map((exercise) => exercise.supersetId).filter(Boolean))
  );

  const selectedExistingSupersetId =
    selectedExistingSupersetIds.length === 1 ? selectedExistingSupersetIds[0] : null;

  const isSupersetSelectionInvalid = selectedExistingSupersetIds.length > 1;

  const toggleSupersetSelection = (item) => {
    setSelectedSupersetExerciseIds((currentIds) => {
      if (currentIds.includes(item.id)) {
        return currentIds.filter((exerciseId) => exerciseId !== item.id);
      }

      return [...currentIds, item.id];
    });
  };

  const toggleExerciseCompleted = (exerciseId) => {
    setCompletedExerciseIds((currentIds) => {
      if (currentIds.includes(exerciseId)) {
        return currentIds.filter((id) => id !== exerciseId);
      }

      return [...currentIds, exerciseId];
    });
  };

  const clearSupersetSelection = () => {
    setIsSupersetSelectionMode(false);
    setSelectedSupersetExerciseIds([]);
  };

  const handleApplySupersetSelection = () => {
    if (isSupersetSelectionInvalid || selectedSupersetExercises.length < 2) {
      return;
    }

    const supersetId = selectedExistingSupersetId ?? createUuid();
    const [firstExercise, secondExercise, ...remainingExercises] = selectedSupersetExercises;

    if (!selectedExistingSupersetId) {
      onCreateExerciseSuperset(workoutId, firstExercise.id, secondExercise.id, supersetId);
    }

    [firstExercise, secondExercise, ...remainingExercises].forEach((exercise) => {
      if (exercise.supersetId !== supersetId) {
        onSetExerciseSuperset(workoutId, exercise.id, supersetId);
      }
    });

    clearSupersetSelection();
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView
        ref={containerRef}
        style={styles.container}
        onLayout={measureWorkoutListZone}
        {...panResponder.panHandlers}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Pressable
            style={[
              styles.supersetToolbarButton,
              isSupersetSelectionMode && styles.supersetToolbarButtonActive,
            ]}
            onPress={() => {
              if (isSupersetSelectionMode) {
                clearSupersetSelection();
                return;
              }

              setIsSupersetSelectionMode(true);
            }}
          >
            <Text style={styles.supersetToolbarButtonText}>
              {isSupersetSelectionMode ? 'Cancel superset' : 'New superset'}
            </Text>
          </Pressable>
        </View>

      {!workout ? (
        <Text style={styles.emptyText}>This workout no longer exists.</Text>
      ) : (
        <>
          <View style={styles.selectorCard}>
            <Pressable
              style={styles.selectorHeader}
              onPress={() => setIsSelectorCollapsed((current) => !current)}
            >
              <Text style={styles.selectorTitle}>Add Exercise To Workout</Text>
              <Text style={styles.selectorToggleIcon}>
                {isSelectorCollapsed ? '▼' : '▲'}
              </Text>
            </Pressable>

            {!isSelectorCollapsed ? (
              <>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search exercises"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  returnKeyType="search"
                />

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryFiltersRow}
                >
                  {CATEGORY_FILTERS.map((categoryFilter) => {
                    const isActive = selectedCategory === categoryFilter.value;
                    return (
                      <Pressable
                        key={categoryFilter.value}
                        style={[
                          styles.categoryFilterChip,
                          isActive && styles.categoryFilterChipActive,
                        ]}
                        onPress={() => setSelectedCategory(categoryFilter.value)}
                      >
                        <Text
                          style={[
                            styles.categoryFilterText,
                            isActive && styles.categoryFilterTextActive,
                          ]}
                        >
                          {categoryFilter.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View style={styles.optionsList}>
                  <FlatList
                    data={filteredExerciseOptions}
                    keyExtractor={(item) => item.id}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({ item }) => {
                      const categoryMeta = getCategoryDisplay(item.category);
                      const isSelected = selectedExerciseId === item.id;
                      const isDraggingThisOption = draggingOption?.id === item.id;

                      return (
                        <Pressable
                          style={[
                            styles.optionRow,
                            isSelected && styles.optionRowSelected,
                            isDraggingThisOption && styles.optionRowDraggingSource,
                          ]}
                          delayLongPress={180}
                          onPress={() => setSelectedExerciseId(item.id)}
                          onLongPress={(event) => {
                            const startPoint = {
                              x: event.nativeEvent.pageX,
                              y: event.nativeEvent.pageY,
                            };

                            startOptionDrag(item, startPoint);
                          }}
                        >
                          <Text style={styles.optionName}>{item.name}</Text>
                          <View
                            style={[
                              styles.categoryPill,
                              { backgroundColor: categoryMeta.color },
                            ]}
                          >
                            <Text style={styles.categoryPillText}>{categoryMeta.label}</Text>
                          </View>
                        </Pressable>
                      );
                    }}
                    ListEmptyComponent={
                      <Text style={styles.emptySelectorText}>No matching exercises.</Text>
                    }
                  />
                </View>

                <Text style={styles.dragHintText}>
                  Tip: Long press an option and drag it into the workout list.
                </Text>

                <Text style={styles.selectedLabel}>
                  Selected: {selectedExercise ? selectedExercise.name : 'None'}
                </Text>

                <Pressable
                  style={[styles.addButton, !selectedExerciseId && styles.addButtonDisabled]}
                  onPress={handleAddExercise}
                  disabled={!selectedExerciseId}
                >
                  <Text style={styles.addButtonText}>Add</Text>
                </Pressable>
              </>
            ) : null}
          </View>

          {availableExercises.length === 0 ? (
            <Text style={styles.helperText}>
              Add exercises in the Exercises tab first.
            </Text>
          ) : null}


          {isSupersetSelectionMode ? (
            <View style={styles.supersetBanner}>
              <Text style={styles.supersetBannerText}>
                {isSupersetSelectionInvalid
                  ? 'Select exercises from only one existing superset at a time.'
                  : selectedExistingSupersetId
                    ? `Select exercises to add to ${supersetMetaById[selectedExistingSupersetId]?.label ?? 'this superset'}.`
                    : 'Select 2 or more exercises to create a superset.'}
              </Text>
              <View style={styles.supersetBannerActions}>
                <Text style={styles.supersetSelectionCount}>
                  {selectedSupersetExerciseIds.length} selected
                </Text>
                <Pressable
                  style={[
                    styles.supersetBannerButton,
                    (isSupersetSelectionInvalid || selectedSupersetExerciseIds.length < 2) &&
                      styles.supersetBannerButtonDisabled,
                  ]}
                  onPress={handleApplySupersetSelection}
                  disabled={isSupersetSelectionInvalid || selectedSupersetExerciseIds.length < 2}
                >
                  <Text style={styles.supersetBannerButtonText}>
                    {selectedExistingSupersetId ? 'Apply' : 'Create'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <View
            ref={workoutListZoneRef}
            collapsable={false}
            onLayout={measureWorkoutListZone}
            style={[
              styles.workoutListZone,
              dropZoneActive && styles.workoutListZoneActive,
            ]}
          >
            <DragList
              data={exercises}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator
              keyboardShouldPersistTaps="handled"
              onReordered={async (fromIndex, toIndex) => {
                const reordered = [...exercises];
                const moved = reordered.splice(fromIndex, 1)[0];
                reordered.splice(toIndex, 0, moved);
                onReorderWorkoutExercises(workoutId, reordered);
              }}
              renderItem={({ item, onDragStart, onDragEnd, isActive }) => {
                const linkedExercise = availableExercises.find(
                  (exercise) => exercise.id === item.exerciseId
                );
                const categoryMeta = getCategoryDisplay(
                  linkedExercise?.category ?? item.category
                );
                const supersetMeta = item.supersetId
                  ? supersetMetaById[item.supersetId] ?? null
                  : null;
                const isSupersetSelected = selectedSupersetExerciseIds.includes(item.id);
                const isCompleted = completedExerciseIds.includes(item.id);

                return (
                  <Pressable
                    style={[
                      styles.itemRow,
                      isCompleted && styles.itemRowCompleted,
                      supersetMeta && {
                        borderLeftWidth: 6,
                        borderLeftColor: supersetMeta.color,
                      },
                      isSupersetSelectionMode && styles.itemRowSelectable,
                      isSupersetSelected && styles.itemRowSelectedForSuperset,
                      isActive && styles.itemRowActive,
                    ]}
                    delayLongPress={180}
                    onLongPress={() => handleItemLongPress(onDragStart)}
                    onPressOut={() => handleItemPressOut(onDragEnd)}
                    onPress={() => {
                      if (!isSupersetSelectionMode) {
                        return;
                      }

                      toggleSupersetSelection(item);
                    }}
                  >
                    <View style={styles.itemTopRow}>
                      <Pressable
                        style={[
                          styles.completedCircle,
                          isCompleted && styles.completedCircleActive,
                        ]}
                        onPress={() => toggleExerciseCompleted(item.id)}
                      >
                        <Text
                          style={[
                            styles.completedCircleText,
                            isCompleted && styles.completedCircleTextActive,
                          ]}
                        >
                          {isCompleted ? '✓' : ''}
                        </Text>
                      </Pressable>

                      <Pressable
                        style={styles.itemInfoRow}
                        delayLongPress={180}
                        onLongPress={() => handleItemLongPress(onDragStart)}
                        onPressOut={() => handleItemPressOut(onDragEnd)}
                        onPress={() => {
                          if (isSupersetSelectionMode) {
                            toggleSupersetSelection(item);
                            return;
                          }

                          if (shouldSkipTap()) {
                            return;
                          }

                          if (!item.exerciseId) {
                            return;
                          }

                          navigation.navigate('ExerciseDetails', {
                            exerciseId: item.exerciseId,
                            title: item.name,
                          });
                        }}
                      >
                        <Text style={[styles.itemText, isCompleted && styles.itemTextCompleted]}>
                          {item.name}
                        </Text>
                        <View
                          style={[
                            styles.categoryPill,
                            { backgroundColor: categoryMeta.color },
                          ]}
                        >
                          <Text style={styles.categoryPillText}>{categoryMeta.label}</Text>
                          
                        </View>
                      </Pressable>
                      {supersetMeta && (
                        <>
                      <Pressable
                        style={styles.supersetRemoveButton}
                        onPress={() => {
                          if (isSupersetSelectionMode) {
                            toggleSupersetSelection(item);
                            return;
                          }

                          handleRemoveFromSuperset(item);
                        }}
                      >
                        <Text style={styles.supersetRemoveButtonText}>Ungroup</Text>
                      </Pressable>
                      <Pressable
                        style={styles.deleteButton}
                        delayLongPress={180}
                        onLongPress={() => handleItemLongPress(onDragStart)}
                        onPressOut={() => handleItemPressOut(onDragEnd)}
                        onPress={() => {
                          if (isSupersetSelectionMode) {
                            toggleSupersetSelection(item);
                            return;
                          }

                          if (shouldSkipTap()) {
                            return;
                          }

                          onDeleteExercise(workoutId, item.id);
                        }}
                      >
                        <Text style={styles.deleteButtonText}>X</Text>
                      </Pressable>
                      </>)}
                    </View>
                    <View style={styles.metricsRow}>
                      <Text style={[styles.metricsText, isCompleted && styles.metricsTextCompleted]}>
                        {linkedExercise?.sets || 'N/A'} x {linkedExercise?.reps || 'N/A'}  - {linkedExercise?.weightLb || 'N/A'}lb
                      </Text>
                    </View>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No exercises yet.</Text>
              }
            />
          </View>
        </>
      )}

        {draggingOption ? (
          <Animated.View
            pointerEvents="none"
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              dragIndicatorSizeRef.current = { width, height };
            }}
            style={[
              styles.dragIndicator,
              {
                transform: [
                  { translateX: dragIndicatorPosition.x },
                  { translateY: dragIndicatorPosition.y },
                ],
              },
            ]}
          >
            <View style={styles.optionRowDragIndicator}>
              <Text style={styles.optionName}>{draggingOption.name}</Text>
              <View
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: getCategoryDisplay(draggingOption.category).color,
                  },
                ]}
              >
                <Text style={styles.categoryPillText}>
                  {getCategoryDisplay(draggingOption.category).label}
                </Text>
              </View>
            </View>
          </Animated.View>
        ) : null}
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f4f5',
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  header: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    margin: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  supersetToolbarButton: {
    display: 'flex',
    justifyContent: 'center',
    height: 45,
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  supersetToolbarButtonActive: {
    backgroundColor: '#2563eb',
  },
  supersetToolbarButtonText: {
    color: '#ffffff',
    fontWeight: '600',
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
  supersetBannerActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  supersetSelectionCount: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '600',
  },
  supersetBannerButton: {
    borderWidth: 1,
    borderColor: '#c2410c',
    backgroundColor: '#ffffff',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  supersetBannerButtonDisabled: {
    opacity: 0.45,
  },
  supersetBannerButtonText: {
    color: '#c2410c',
    fontWeight: '600',
    fontSize: 12,
  },
  workoutListZone: {
    flex: 1,
    minHeight: 280,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 10,
    marginBottom: 8,
  },
  workoutListZoneActive: {
    borderColor: '#f97316',
    backgroundColor: '#fff7ed',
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
    paddingVertical: 8,
    marginBottom: 4,
  },
  itemRowCompleted: {
    backgroundColor: '#ecfdf5',
    borderColor: '#22c55e',
  },
  itemRowSelectable: {
    borderColor: '#cbd5e1',
  },
  itemRowSelectedForSuperset: {
    backgroundColor: '#fff7ed',
    borderColor: '#f97316',
  },
  itemRowActive: {
    opacity: 0.9,
    borderColor: '#d1d5db',
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  completedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    backgroundColor: '#ffffff',
  },
  completedCircleActive: {
    borderColor: '#16a34a',
    backgroundColor: '#16a34a',
  },
  completedCircleText: {
    color: 'transparent',
    fontSize: 12,
    fontWeight: '700',
  },
  completedCircleTextActive: {
    color: '#ffffff',
  },
  supersetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  supersetInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  supersetBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  supersetBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  supersetHintText: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '500',
  },
  supersetSelectionIndicator: {
    backgroundColor: '#f3f4f6',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  supersetSelectionIndicatorActive: {
    backgroundColor: '#f97316',
  },
  supersetSelectionIndicatorText: {
    color: '#111827',
    fontSize: 12,
    fontWeight: '600',
  },
  supersetSelectionIndicatorTextActive: {
    color: '#ffffff',
  },
  supersetRemoveButton: {
    backgroundColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  supersetRemoveButtonText: {
    color: '#111827',
    fontSize: 10,
    fontWeight: '600',
  },
  itemInfoRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 8,
  },
  itemText: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  itemTextCompleted: {
    color: '#166534',
    fontWeight: '600',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  
  metricsText: {
    /*Grayer, smaller text */
    fontSize: 12,
    color: '#555555'
  },
  metricsTextCompleted: {
    color: '#166534',
  },
  categoryPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  categoryPillText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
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
  dragIndicator: {
    position: 'absolute',
    zIndex: 999,
    elevation: 12,
    opacity: 0.45,
  },
});
