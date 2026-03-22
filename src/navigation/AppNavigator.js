import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { 
  SignInScreen, 
  CreateAccScreen, 
  RateTransactionScreen, 
  OrdersScreen, 
  ProductDetailScreen, 
  ListingDetailScreen,
  SellerOnboardingScreen,
  SellerDashboardScreen,
  AddListingScreen,
  SellerInventoryScreen,
  CheckoutScreen,
  DisputeScreen,
  SellerEarningsScreen,
  OrderDetailScreen,
  SellerOrdersScreen,
  SellerProductOrdersScreen,
  NotificationsScreen,
  ResetPasswordScreen,
} from '../screens';
import TabNavigator from './TabNavigator';
import { useAuth } from '../context/AuthContext';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { user, loading, isPasswordRecovery } = useAuth();

  // Show loading screen while checking auth state
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#06b6d4" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'fade_from_bottom',
          animationDuration: 200,
          gestureEnabled: true,
          gestureDirection: 'horizontal',
          contentStyle: { backgroundColor: 'transparent' },
        }}
      >
        {isPasswordRecovery ? (
          // Password recovery mode — show reset screen regardless of auth state
          <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        ) : user ? (
          // User is signed in - show main app
          <>
            <Stack.Screen name="Main" component={TabNavigator} />
            <Stack.Screen 
              name="RateTransaction" 
              component={RateTransactionScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#0a0a0a' },
                presentation: 'transparentModal',
              }}
            />
            <Stack.Screen 
              name="Orders" 
              component={OrdersScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#0a0a0a' },
                presentation: 'transparentModal',
              }}
            />
            <Stack.Screen 
              name="Checkout" 
              component={CheckoutScreen}
              options={{
                animation: 'slide_from_bottom',
                animationDuration: 300,
                gestureEnabled: true,
                contentStyle: { backgroundColor: '#f5f5f5' },
              }}
            />
            <Stack.Screen 
              name="ProductDetail" 
              component={ProductDetailScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#000' },
              }}
            />
            <Stack.Screen 
              name="ListingDetail" 
              component={ListingDetailScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#000' },
              }}
            />
            {/* Seller Screens */}
            <Stack.Screen 
              name="SellerOnboarding" 
              component={SellerOnboardingScreen}
              options={{
                animation: 'slide_from_bottom',
                animationDuration: 300,
                gestureEnabled: true,
              }}
            />
            <Stack.Screen 
              name="SellerDashboard" 
              component={SellerDashboardScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
              }}
            />
            <Stack.Screen 
              name="AddListing" 
              component={AddListingScreen}
              options={{
                animation: 'slide_from_bottom',
                animationDuration: 300,
                gestureEnabled: true,
              }}
            />
            <Stack.Screen 
              name="SellerInventory" 
              component={SellerInventoryScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
              }}
            />
            <Stack.Screen 
              name="Dispute" 
              component={DisputeScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                contentStyle: { backgroundColor: '#0a0a0a' },
              }}
            />
            <Stack.Screen 
              name="SellerEarnings" 
              component={SellerEarningsScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                contentStyle: { backgroundColor: '#0a0a0a' },
              }}
            />
            <Stack.Screen 
              name="OrderDetail" 
              component={OrderDetailScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#0a0a0a' },
              }}
            />
            <Stack.Screen 
              name="SellerOrders" 
              component={SellerOrdersScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#0a0a0a' },
              }}
            />
            <Stack.Screen 
              name="SellerProductOrders" 
              component={SellerProductOrdersScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#0a0a0a' },
              }}
            />
            <Stack.Screen 
              name="Notifications" 
              component={NotificationsScreen}
              options={{
                animation: 'slide_from_right',
                animationDuration: 250,
                gestureEnabled: true,
                gestureDirection: 'horizontal',
                contentStyle: { backgroundColor: '#0a0a0a' },
              }}
            />

          </>
        ) : (
          // User is not signed in - show auth screens
          <>
            <Stack.Screen name="SignIn" component={SignInScreen} />
            <Stack.Screen name="CreateAccount" component={CreateAccScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#141414',
  },
});
