import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';

// Screens
import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import CustomerHomeScreen from '../screens/CustomerHomeScreen';
import IssueSelectionScreen from '../screens/IssueSelectionScreen';
import RequestStatusScreen from '../screens/RequestStatusScreen';
import TrackingScreen from '../screens/TrackingScreen';
import ServiceCompletedScreen from '../screens/ServiceCompletedScreen';
import PaymentScreen from '../screens/PaymentScreen';
import MechanicDashboardScreen from '../screens/MechanicDashboardScreen';
import ProfileScreen from '../screens/ProfileScreen';
import MechanicProfileScreen from '../screens/MechanicProfileScreen';
import MechanicJobsScreen from '../screens/MechanicJobsScreen';
import MechanicEarningsScreen from '../screens/MechanicEarningsScreen';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const { isAuthenticated, user, isLoading } = useAuth();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: '#fff' },
        }}
      >
        {/* Always show splash first */}
        <Stack.Screen name="Splash" component={SplashScreen} />

        {/* Auth Screens */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />

        {user?.role === 'customer' && (
          <>
            <Stack.Screen name="CustomerHome" component={CustomerHomeScreen} />
            <Stack.Screen name="IssueSelection" component={IssueSelectionScreen} />
            <Stack.Screen name="RequestStatus" component={RequestStatusScreen} />
            <Stack.Screen name="Tracking" component={TrackingScreen} />
            <Stack.Screen name="ServiceCompleted" component={ServiceCompletedScreen} />
            <Stack.Screen name="Payment" component={PaymentScreen} />
            <Stack.Screen name="MechanicProfile" component={MechanicProfileScreen} />
          </>
        )}

        {user?.role === 'mechanic' && <>
          <Stack.Screen name="MechanicDashboard" component={MechanicDashboardScreen} />
          <Stack.Screen name="MechanicJobs" component={MechanicJobsScreen} />
          <Stack.Screen name="MechanicEarnings" component={MechanicEarningsScreen} />
        </>}

        {/* Shared Screens */}
        <Stack.Screen name="Profile" component={ProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
