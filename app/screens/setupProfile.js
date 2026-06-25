import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../services/api";
import { colors, spacing, radius, sizes, weights, type } from "../theme";
import { Screen, Button } from "../components/ui";

// First-run gate: shown only to sellers whose profile isn't complete yet.
// On success it replaces the stack with the main app (tabs).
export default function SetupProfile({ navigation }) {
  const [businessName, setBusinessName] = useState("");
  const [shopAddress, setShopAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!businessName || !shopAddress || !city || !state || !pincode) {
      Alert.alert("Missing details", "Please fill all details to continue.");
      return;
    }
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) { switchAccount(); return; }
      await apiRequest(
        "/wholesaler/complete-profile",
        "PUT",
        { businessName, address: { shopAddress, city, state, pincode } },
        token
      );
      // Profile complete → enter the app.
      navigation.replace("main");
    } catch (err) {
      Alert.alert("Error", err.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  // Wrong number / start over → clear token, back to login.
  const switchAccount = async () => {
    await AsyncStorage.multiRemove(["token", "wholesalerId"]);
    navigation.replace("login");
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.eyebrow}>STEP 1 OF 1</Text>
          <Pressable onPress={switchAccount} hitSlop={8}>
            <Text style={styles.switch}>Not you?</Text>
          </Pressable>
        </View>
        <Text style={type.h1}>Set up your shop</Text>
        <Text style={[type.body, { marginTop: 4 }]}>
          Add your business details to start listing products and receiving orders.
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Field label="Business name" placeholder="e.g. Mehta Wholesale" value={businessName} onChangeText={setBusinessName} />
        <Field label="Shop address" placeholder="Street / Area" value={shopAddress} onChangeText={setShopAddress} />
        <View style={styles.row}>
          <View style={styles.flex1}><Field label="City" placeholder="City" value={city} onChangeText={setCity} /></View>
          <View style={styles.flex1}><Field label="State" placeholder="State" value={state} onChangeText={setState} /></View>
        </View>
        <Field label="Pincode" placeholder="6-digit pincode" keyboardType="number-pad" value={pincode} onChangeText={setPincode} />

        <Button title="Save & continue" iconRight="next" onPress={handleSave} loading={saving} style={{ marginTop: spacing.sm }} />
      </ScrollView>
    </Screen>
  );
}

function Field({ label, ...props }) {
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={[type.label, { marginBottom: 8 }]}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor={colors.inkFaint} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.surface, paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.lg },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm },
  eyebrow: { fontSize: sizes.xs - 1, fontWeight: weights.heavy, color: colors.inkFaint, letterSpacing: 2 },
  switch: { fontSize: sizes.sm, fontWeight: weights.bold, color: colors.primary },

  body: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.xxxl },
  row: { flexDirection: "row", gap: spacing.md },
  flex1: { flex: 1 },
  input: {
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong,
    borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: 14,
    fontSize: sizes.md + 0.5, fontWeight: weights.semibold, color: colors.ink,
  },
});
