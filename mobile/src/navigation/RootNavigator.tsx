import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { useSettings } from "../context/SettingsContext";
import { useTheme } from "../theme";
import { BudgetScreen } from "../screens/BudgetScreen";
import { HomesScreen } from "../screens/HomesScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { PayScreen } from "../screens/PayScreen";
import { PricesScreen } from "../screens/PricesScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { TabBar, type TabMeta } from "./TabBar";

export type Tabs = {
  Home: undefined;
  Pay: undefined;
  Prices: undefined;
  Homes: undefined;
  Budget: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<Tabs>();

export function RootNavigator({ initial }: { initial: "Home" | "Pay" }) {
  const { t } = useSettings();
  const { c, isDark } = useTheme();

  const navTheme = React.useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: c.bg, card: c.surface, text: c.ink, border: c.line } };
  }, [c, isDark]);

  const meta: TabMeta = {
    Home: { icon: "home-outline", active: "home", label: t.tabHome },
    Pay: { icon: "cash-outline", active: "cash", label: t.tabPay },
    Prices: { icon: "pricetags-outline", active: "pricetags", label: t.tabPrices },
    Homes: { icon: "business-outline", active: "business", label: t.tabHomes },
    Budget: { icon: "wallet-outline", active: "wallet", label: t.tabBudget }
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        initialRouteName={initial}
        backBehavior="history"
        screenOptions={{ headerShown: false, animation: "fade" }}
        tabBar={(props) => <TabBar {...props} meta={meta} />}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Pay" component={PayScreen} />
        <Tab.Screen name="Prices" component={PricesScreen} />
        <Tab.Screen name="Homes" component={HomesScreen} />
        <Tab.Screen name="Budget" component={BudgetScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
