import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Workouts from './src/screens/Workouts';
import WorkoutDetails from './src/screens/WorkoutDetails';
import Exercises from './src/screens/Exercises';
import ExerciseDetails from './src/screens/ExerciseDetails';
import History from './src/screens/History';
import Account from './src/screens/Account';
import SignIn from './src/screens/SignIn';
import StatusBanner from './src/components/StatusBanner';
import { supabase } from './src/lib/supabase';
import {
  addExerciseForCurrentUser,
  deleteExerciseForCurrentUser,
  loadExercisesForCurrentUser,
  updateExerciseForCurrentUser,
} from './src/data/exercisesApi';
import {
  addExerciseToWorkout,
  addWorkout,
  deleteWorkoutExercise,
  deleteWorkout,
  loadWorkouts,
  reorderWorkoutExercises,
  setSuperset,
} from './src/data/workoutsApi';

const Tab = createBottomTabNavigator();
const WorkoutStack = createNativeStackNavigator();
const WeightsStack = createNativeStackNavigator();
const HistoryStack = createNativeStackNavigator();
const AccountStack = createNativeStackNavigator();

// Shared options for every stack navigator
const stackOptions = {
  animation: 'slide_from_right',
  animationDuration: 220,
};

// Allows for navigation in a stack for this page, go back, forward...
function WorkoutStackNavigator({
  workouts,
  weightExercises,
  onAddWorkout,
  onDeleteWorkout,
  onAddExerciseToWorkout,
  onDeleteExercise,
  onReorderWorkoutExercises,
  onSetSuperset,
  onUpdateWeightExercise,
}) {
  return (
    /*stackOptions is a reused variable set above*/
    <WorkoutStack.Navigator screenOptions={stackOptions}>
      <WorkoutStack.Screen
        name="WorkoutsList"
        options={{ title: 'Workouts' }}
      >
        {(props) => (
          <Workouts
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
            onDeleteExercise={onDeleteExercise}
            onReorderWorkoutExercises={onReorderWorkoutExercises}
            onSetSuperset={onSetSuperset}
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

// Allows for navigation in a stack for this page, go back, forward...
//Note: History and Account tabs dont have this bc they don't have stack navigation
function WeightsStackNavigator({
  weightExercises,
  onAddWeightExercise,
  onDeleteWeightExercise,
  onUpdateWeightExercise,
}) {
  return (
    <WeightsStack.Navigator screenOptions={stackOptions}>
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
  const [session, setSession] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [workouts, setWorkouts] = useState([]);
  const [weightExercises, setWeightExercises] = useState([]);
  const [supabaseTestStatus, setSupabaseTestStatus] = useState({
    phase: 'loading',
    message: 'Testing Supabase connection...',
  });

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
          loadWorkouts(),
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
      const newWorkout = await addWorkout(trimmedName);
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
      await deleteWorkout(id);

      setWorkouts((currentWorkouts) =>
        currentWorkouts.filter((workout) => workout.workout_id !== id)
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

    //find the workout (workouts is in scope btw)
    const workout = workouts.find((w) => w.workout_id === workoutId);
    
    //array of positions (?? [] covers a workout with no exercises)
    const positions = (workout?.exercises ?? []).map((e) => e.position);

    //highest position + 1; -1 makes an empty workout start at 0
    const nextPosition = Math.max(-1, ...positions) + 1;

    try {
      const newWorkoutExercise = await addExerciseToWorkout(
        workoutId,
        exerciseId,
        nextPosition
      );

      setWorkouts((currentWorkouts) =>
        currentWorkouts.map((workout) => {
          if (workout.workout_id !== workoutId) {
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

  // the partner that would be left alone in its superset, or null
  const getLonelyPartnerId = (workoutId, workoutExerciseId) => {
    const exercises = workouts.find((w) => w.workout_id === workoutId)?.exercises ?? [];
    const groupId = exercises.find((e) => e.workout_exercise_id === workoutExerciseId)?.superset_group_id;

    if (!groupId) return null;

    //other workout_exercises in the superset
    const others = exercises.filter(
      (e) => e.superset_group_id === groupId && e.workout_exercise_id !== workoutExerciseId
    );

    //returns null back not just 1, otherwise return the lonely id
    return others.length === 1 ? others[0].workout_exercise_id : null;
  };

  const handleDeleteExercise = async (workoutId, exerciseId) => {
    //if theres only one partner, remember that to delete them from superset too
    const partnerId = getLonelyPartnerId(workoutId, exerciseId);

    try {
      //makes the db updates, and for the partnerId if needed
      await deleteWorkoutExercise(workoutId, exerciseId);
      if (partnerId) await setSuperset([partnerId], null);

      //updates app state
      setWorkouts((currentWorkouts) =>
        currentWorkouts.map((workout) => {
          if (workout.workout_id !== workoutId) {
            return workout;
          }

          return {
            ...workout,
            exercises: workout.exercises
              .filter((exercise) => exercise.workout_exercise_id !== exerciseId) //removes deleted
              .map((exercise) =>
                exercise.workout_exercise_id === partnerId
                  ? { ...exercise, superset_group_id: null } // untag partner
                  : exercise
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
            : 'Failed to delete workout exercise in Supabase.',
      });
    }
  };



  //pass multiple workoutExerciseIds in, sets them to supersetId
  const handleSetSuperset = async (
    workoutId,
    workoutExerciseIds,
    supersetId
  ) => {

    try {
      // only untagging (null) can leave a lonely partner: WorkoutDetails blocks
      // selections that mix two supersets (isSupersetSelectionInvalid), so an
      // exercise can join a superset or leave one, but never move between them
      if (supersetId === null) {
        const partnerId = getLonelyPartnerId(workoutId, workoutExerciseIds[0]);
        if (partnerId) workoutExerciseIds = [...workoutExerciseIds, partnerId];
      }

      //updates db state
      await setSuperset(workoutExerciseIds, supersetId);

      //updates app state
      //goes through all the workouts in the app and updates the specific workout's exercise superset ids
      setWorkouts((currentWorkouts) =>
        currentWorkouts.map((workout) => {
          //disregards other workouts without the chosen id
          if (workout.workout_id !== workoutId) {
            return workout; //other workouts unchanged
          }

          return {
            ...workout,
            exercises: workout.exercises.map((exercise) => {
              if (!workoutExerciseIds.includes(exercise.workout_exercise_id)) {
                return exercise; // not tagged, unchanged
              }

              //changes affected exercises
              return { ...exercise, superset_group_id: supersetId };
            }),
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
        if (workout.workout_id !== workoutId) {
          return workout;
        }

        return {
          ...workout,
          exercises: reorderedExercises,
        };
      })
    );

    try {
      await reorderWorkoutExercises(workoutId, reorderedExercises);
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
      return newExercise.exercise_id;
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
        currentExercises.filter((exercise) => exercise.exercise_id !== exerciseId)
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
        if (exercise.exercise_id !== exerciseId) {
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
          if (exercise.exercise_id !== exerciseId) {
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
                onDeleteExercise={handleDeleteExercise}
                onReorderWorkoutExercises={handleReorderWorkoutExercises}
                onSetSuperset={handleSetSuperset}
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
          {/* Every tab is wrapped in a native stack so all headers are the same native header (tab headers are off above) */}
          <Tab.Screen
            name="History"
            options={{
              title: 'History',
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="history" color={color} size={size} />
              ),
            }}
          >
            {() => (
              <HistoryStack.Navigator screenOptions={stackOptions}>
                <HistoryStack.Screen name="HistoryHome" options={{ title: 'History' }}>
                  {() => <History />}
                </HistoryStack.Screen>
              </HistoryStack.Navigator>
            )}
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
            {() => (
              <AccountStack.Navigator screenOptions={stackOptions}>
                <AccountStack.Screen name="AccountHome" options={{ title: 'Account' }}>
                  {() => <Account session={session} onLogout={() => supabase.auth.signOut()} />}
                </AccountStack.Screen>
              </AccountStack.Navigator>
            )}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>

      <StatusBanner status={supabaseTestStatus} />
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
});
