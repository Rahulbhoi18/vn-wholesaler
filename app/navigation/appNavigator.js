import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { colors } from "../theme";
import SellerTabBar from "./SellerTabBar";

import Login from "../screens/login";
import SetupProfile from "../screens/setupProfile";
import Home from "../screens/home";
import Profile from "../screens/profile";
import AddProduct from "../screens/addProduct";
import EditProduct from "../screens/editProduct";
import Orders from "../screens/orders";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function SellerTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(props) => <SellerTabBar {...props} />}>
      <Tab.Screen name="home" component={Home} />
      <Tab.Screen name="orders" component={Orders} />
      <Tab.Screen name="profile" component={Profile} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="login"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.screen } }}
    >
      <Stack.Screen name="login" component={Login} />
      <Stack.Screen name="setupProfile" component={SetupProfile} />
      <Stack.Screen name="main" component={SellerTabs} />
      <Stack.Screen name="addProduct" component={AddProduct} />
      <Stack.Screen name="editProduct" component={EditProduct} />
    </Stack.Navigator>
  );
}
