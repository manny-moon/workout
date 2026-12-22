import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import WorkoutList from './src/screens/WorkoutList';
import WorkoutDetails from './src/screens/WorkoutDetails';
import Exercises from './src/screens/Exercises';
import ExerciseDetails from './src/screens/ExerciseDetails';
import History from './src/screens/History';
import Account from './src/screens/Account';
import SignIn from './src/screens/SignIn';
import { supabase } from './src/lib/supabase';
import {
  addExerciseForCurrentUser,
  deleteExerciseForCurrentUser,
  loadExercisesForCurrentUser,
  updateExerciseForCurrentUser,
} from './src/data/exercisesApi';
import {
  addExerciseToWorkoutForCurrentUser,
  addWorkoutForCurrentUser,
  createWorkoutExerciseSupersetForCurrentUser,
  deleteWorkoutExerciseForCurrentUser,
  deleteWorkoutForCurrentUser,
  loadWorkoutsForCurrentUser,
  reorderWorkoutExercisesForCurrentUser,
  setWorkoutExerciseSupersetForCurrentUser,
} from './src/data/workoutsApi';

const Tab = createBottomTabNavigator();
const WorkoutStack = createNativeStackNavigator();
const WeightsStack = createNativeStackNavigator();

function normalizeWorkoutSupersets(exercises) {
  const countsBySupersetId = exercises.reduce((counts, exercise) => {
    if (!exercise.supersetId) {
      return counts;
    }

    return {
      ...counts,
      [exercise.supersetId]: (counts[exercise.supersetId] ?? 0) + 1,
    };
  }, {});

  return exercises.map((exercise) => {
    if (!exercise.supersetId) {
      return exercise;
    }

    if ((countsBySupersetId[exercise.supersetId] ?? 0) >= 2) {
      return exercise;
    }

    return {
      ...exercise,
      supersetId: null,
    };
  });
}

function WorkoutStackNavigator({
  workouts,
  weightExercises,
  onAddWorkout,
  onDeleteWorkout,
  onAddExerciseToWorkout,
  onCreateExerciseSuperset,
  onDeleteExercise,
  onReorderWorkoutExercises,
  onSetExerciseSuperset,
  onUpdateWeightExercise,
}) {
  return (
    <WorkoutStack.Navigator
      screenOptions={{
        animation: 'slide_from_right',
        animationDuration: 220,
      }}
    >
      <WorkoutStack.Screen
        name="WorkoutList"
        options={{ title: 'Workouts' }}
      >
        {(props) => (
          <WorkoutList
            {...props}
            workouts={workouts}
            onAddWorkout={onAddWorkout}
            onDeleteWorkout={onDeleteWorkout}
          />
        )}
      </WorkoutStack.Screen>
      <WorkoutStack.Screen
        name="WorkoutDetails"
        options={{ title: 'Workouts' }}
      >
        {(props) => (
          <WorkoutDetails
            {...props}
            workouts={workouts}
            availableExercises={weightExercises}
            onAddExerciseToWorkout={onAddExerciseToWorkout}
            onCreateExerciseSuperset={onCreateExerciseSuperset}
            onDeleteExercise={onDeleteExercise}
            onReorderWorkoutExercises={onReorderWorkoutExercises}
            onSetExerciseSuperset={onSetExerciseSuperset}
            onUpdateWeightExercise={onUpdateWeightExercise}
          />
        )}
      </WorkoutStack.Screen>
      <WorkoutStack.Screen name="ExerciseDetails" options={{ title: 'Exercise Details' }}>
        {(props) => (
          <ExerciseDetails
            {...props}
            weightExercises={weightExercises}
            onUpdateWeightExercise={onUpdateWeightExercise}
          />
        )}
      </WorkoutStack.Screen>
    </WorkoutStack.Navigator>
  );
}

function WeightsStackNavigator({
  weightExercises,
  onAddWeightExercise,
  onDeleteWeightExercise,
  onUpdateWeightExercise,
}) {
  return (
    <WeightsStack.Navigator
      screenOptions={{
        animation: 'slide_from_right',
        animationDuration: 220,
      }}
    >
      <WeightsStack.Screen name="ExercisesList" options={{ title: 'Exercises' }}>
        {(props) => (
          <Exercises
            {...props}
            weightExercises={weightExercises}
            onAddWeightExercise={onAddWeightExercise}
            onDeleteWeightExercise={onDeleteWeightExercise}
            onUpdateWeightExercise={onUpdateWeightExercise}
          />
        )}
      </WeightsStack.Screen>
      <WeightsStack.Screen name="ExerciseDetails" options={{ title: 'Exercise Details' }}>
        {(props) => (
          <ExerciseDetails
            {...props}
            weightExercises={weightExercises}
            onUpdateWeightExercise={onUpdateWeightExercise}
          />
        )}
      </WeightsStack.Screen>
    </WeightsStack.Navigator>
  );
}

export default function App() {
  void supabase;

  const [session, setSession] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [workouts, setWorkouts] = useState([]);
  const [weightExercises, setWeightExercises] = useState([]);
  const [isSupabaseBannerVisible, setIsSupabaseBannerVisible] = useState(true);
  const [supabaseTestStatus, setSupabaseTestStatus] = useState({
    phase: 'loading',
    message: 'Testing Supabase connection...',
  });

  useEffect(() => {
    setIsSupabaseBannerVisible(true);

    const timer = setTimeout(() => {
      setIsSupabaseBannerVisible(false);
    }, 10000);

    return () => clearTimeout(timer);
  }, [supabaseTestStatus.phase, supabaseTestStatus.message]);

  useEffect(() => {
    let isMounted = true;

    const bootstrapAuth = async () => {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (!isMounted) {
        return;
      }

      if (error) {
        setSupabaseTestStatus({
          phase: 'error',
          message: `Supabase session test failed: ${error.message}`,
        });
      }

      setSession(session ?? null);
      setIsAuthLoading(false);
    };

    bootstrapAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) {
        return;
      }

      setSession(nextSession ?? null);
      setIsAuthLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setWorkouts([]);
      setWeightExercises([]);
      setSupabaseTestStatus({
        phase: 'error',
        message: 'Sign in to load data.',
      });
      return;
    }

    const initializeExercises = async () => {
      setSupabaseTestStatus({
        phase: 'loading',
        message: 'Loading data from Supabase...',
      });

      try {
        const [exercisesData, workoutsData] = await Promise.all([
          loadExercisesForCurrentUser(),
          loadWorkoutsForCurrentUser(),
        ]);

        setWeightExercises(exercisesData);
        setWorkouts(workoutsData);

        setSupabaseTestStatus({
          phase: 'success',
          message: `Supabase connected. Loaded ${workoutsData.length} workouts and ${exercisesData.length} exercises.`,
        });
      } catch (error) {
        setSupabaseTestStatus({
          phase: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Failed to load exercises from Supabase.',
        });
      }
    };

    initializeExercises();
  }, [session]);

  const handleSignIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return error.message;
    }

    return '';
  };

  const handleAddWorkout = async (name) => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return;
    }

    try {
      const newWorkout = await addWorkoutForCurrentUser(trimmedName);
      if (!newWorkout) {
        return;
      }

      setWorkouts((currentWorkouts) => [newWorkout, ...currentWorkouts]);
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to add workout in Supabase.',
      });
    }
  };

  const handleDeleteWorkout = async (id) => {
    try {
      await deleteWorkoutForCurrentUser(id);

      setWorkouts((currentWorkouts) =>
        currentWorkouts.filter((workout) => workout.id !== id)
      );
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to delete workout in Supabase.',
      });
    }
  };

  const handleAddExerciseToWorkout = async (workoutId, exerciseId) => {
    if (!exerciseId) {
      return;
    }

    try {
      const newWorkoutExercise = await addExerciseToWorkoutForCurrentUser(
        workoutId,
        exerciseId
      );

      setWorkouts((currentWorkouts) =>
        currentWorkouts.map((workout) => {
          if (workout.id !== workoutId) {
            return workout;
          }

          return {
            ...workout,
            exercises: [...workout.exercises, newWorkoutExercise],
          };
        })
      );
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to add exercise to workout in Supabase.',
      });
    }
  };

  const handleDeleteExercise = async (workoutId, exerciseId) => {
    try {
      await deleteWorkoutExerciseForCurrentUser(workoutId, exerciseId);

      setWorkouts((currentWorkouts) =>
        currentWorkouts.map((workout) => {
          if (workout.id !== workoutId) {
            return workout;
          }

          const nextExercises = workout.exercises.filter(
            (exercise) => exercise.id !== exerciseId
          );

          return {
            ...workout,
            exercises: normalizeWorkoutSupersets(nextExercises),
          };
        })
      );
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to delete workout exercise in Supabase.',
      });
    }
  };

  const handleCreateExerciseSuperset = async (
    workoutId,
    firstWorkoutExerciseId,
    secondWorkoutExerciseId,
    supersetId
  ) => {
    try {
      await createWorkoutExerciseSupersetForCurrentUser(
        workoutId,
        firstWorkoutExerciseId,
        secondWorkoutExerciseId,
        supersetId
      );

      setWorkouts((currentWorkouts) =>
        currentWorkouts.map((workout) => {
          if (workout.id !== workoutId) {
            return workout;
          }

          return {
            ...workout,
            exercises: normalizeWorkoutSupersets(
              workout.exercises.map((exercise) => {
                if (
                  exercise.id !== firstWorkoutExerciseId &&
                  exercise.id !== secondWorkoutExerciseId
                ) {
                  return exercise;
                }

                return {
                  ...exercise,
                  supersetId,
                };
              })
            ),
          };
        })
      );
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to create superset in Supabase.',
      });
    }
  };

  const handleSetExerciseSuperset = async (
    workoutId,
    workoutExerciseId,
    supersetId
  ) => {
    try {
      await setWorkoutExerciseSupersetForCurrentUser(
        workoutId,
        workoutExerciseId,
        supersetId
      );

      setWorkouts((currentWorkouts) =>
        currentWorkouts.map((workout) => {
          if (workout.id !== workoutId) {
            return workout;
          }

          return {
            ...workout,
            exercises: normalizeWorkoutSupersets(
              workout.exercises.map((exercise) => {
                if (exercise.id !== workoutExerciseId) {
                  return exercise;
                }

                return {
                  ...exercise,
                  supersetId,
                };
              })
            ),
          };
        })
      );
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to update superset in Supabase.',
      });
    }
  };

  const handleReorderWorkoutExercises = async (workoutId, reorderedExercises) => {
    setWorkouts((currentWorkouts) =>
      currentWorkouts.map((workout) => {
        if (workout.id !== workoutId) {
          return workout;
        }

        return {
          ...workout,
          exercises: reorderedExercises,
        };
      })
    );

    try {
      await reorderWorkoutExercisesForCurrentUser(workoutId, reorderedExercises);
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to reorder workout exercises in Supabase.',
      });
    }
  };

  const handleAddWeightExercise = async (name) => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return '';
    }

    try {
      const newExercise = await addExerciseForCurrentUser(trimmedName);
      if (!newExercise) {
        return '';
      }

      setWeightExercises((currentExercises) => [newExercise, ...currentExercises]);
      return newExercise.id;
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to add exercise in Supabase.',
      });
      return '';
    }
  };

  const handleDeleteWeightExercise = async (exerciseId) => {
    try {
      await deleteExerciseForCurrentUser(exerciseId);

      setWeightExercises((currentExercises) =>
        currentExercises.filter((exercise) => exercise.id !== exerciseId)
      );
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to delete exercise in Supabase.',
      });
    }
  };

  const handleUpdateWeightExercise = async (exerciseId, updates) => {
    setWeightExercises((currentExercises) =>
      currentExercises.map((exercise) => {
        if (exercise.id !== exerciseId) {
          return exercise;
        }

        return {
          ...exercise,
          ...updates,
        };
      })
    );

    try {
      const updatedExercise = await updateExerciseForCurrentUser(exerciseId, updates);
      if (!updatedExercise) {
        return;
      }

      setWeightExercises((currentExercises) =>
        currentExercises.map((exercise) => {
          if (exercise.id !== exerciseId) {
            return exercise;
          }

          return updatedExercise;
        })
      );
    } catch (error) {
      setSupabaseTestStatus({
        phase: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to update exercise in Supabase.',
      });
    }
  };

  if (isAuthLoading) {
    return (
      <View style={styles.loadingRoot}>
        <Text style={styles.loadingText}>Checking session...</Text>
      </View>
    );
  }

  if (!session) {
    return <SignIn onSignIn={handleSignIn} message={supabaseTestStatus.message} />;
  }

  return (
    <View style={styles.root}>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: '#ea580c',
            tabBarInactiveTintColor: '#9ca3af',
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: '700',
              textTransform: 'none',
            },
            tabBarItemStyle: {
              overflow: 'hidden',
            },
            tabBarStyle: {
              height: 72,
              paddingTop: 8,
              paddingBottom: 10,
              paddingHorizontal: 8,
              backgroundColor: '#ffffff',
              borderTopColor: '#ea580c',
              borderTopWidth: 1,
              elevation: 8,
              shadowColor: '#000000',
              shadowOpacity: 0.15,
              shadowOffset: { width: 0, height: -2 },
              shadowRadius: 8,
            },
          }}
        >
          <Tab.Screen
            name="Workouts"
            options={{
              title: 'Workouts',
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="dumbbell" color={color} size={size} />
              ),
            }}
          >
            {() => (
              <WorkoutStackNavigator
                workouts={workouts}
                weightExercises={weightExercises}
                onAddWorkout={handleAddWorkout}
                onDeleteWorkout={handleDeleteWorkout}
                onAddExerciseToWorkout={handleAddExerciseToWorkout}
                onCreateExerciseSuperset={handleCreateExerciseSuperset}
                onDeleteExercise={handleDeleteExercise}
                onReorderWorkoutExercises={handleReorderWorkoutExercises}
                onSetExerciseSuperset={handleSetExerciseSuperset}
                onUpdateWeightExercise={handleUpdateWeightExercise}
              />
            )}
          </Tab.Screen>
          <Tab.Screen
            name="Exercises"
            options={{
              title: 'Exercises',
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="weight-lifter" color={color} size={size} />
              ),
            }}
          >
            {() => (
              <WeightsStackNavigator
                weightExercises={weightExercises}
                onAddWeightExercise={handleAddWeightExercise}
                onDeleteWeightExercise={handleDeleteWeightExercise}
                onUpdateWeightExercise={handleUpdateWeightExercise}
              />
            )}
          </Tab.Screen>
          <Tab.Screen
            name="History"
            options={{
              title: 'History',
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="history" color={color} size={size} />
              ),
            }}
          >
            {() => <History />}
          </Tab.Screen>
          <Tab.Screen
            name="Account"
            options={{
              title: 'Account',
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="account-circle" color={color} size={size} />
              ),
            }}
          >
            {() => <Account session={session} onLogout={() => supabase.auth.signOut()} />}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>

      {isSupabaseBannerVisible ? (
        <View
          style={[
            styles.supabaseBanner,
            supabaseTestStatus.phase === 'success' && styles.supabaseBannerSuccess,
            supabaseTestStatus.phase === 'error' && styles.supabaseBannerError,
          ]}
        >
          <Text style={styles.supabaseBannerText}>{supabaseTestStatus.message}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  loadingText: {
    color: '#111827',
    fontWeight: '600',
  },
  root: {
    flex: 1,
  },
  supabaseBanner: {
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
  supabaseBannerSuccess: {
    backgroundColor: '#065f46',
  },
  supabaseBannerError: {
    backgroundColor: '#991b1b',
  },
  supabaseBannerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});
