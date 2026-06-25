import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../services/api";
import { colors, spacing, radius, sizes, weights, type } from "../theme";
import { Screen, Button, Icon } from "../components/ui";

export default function Login({ navigation }) {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  // ── Auth (unchanged backend contract) ──
  const handleLogin = async () => {
    if (!phone) {
      Alert.alert("Error", "Enter phone number");
      return;
    }
    try {
      setLoading(true);
      const res = await apiRequest("/auth/wholesaler/login", "POST", { phone });
      await AsyncStorage.setItem("token", res.token);
      await AsyncStorage.setItem("wholesalerId", res.wholesalerId);

      // Existing seller (profile already set up) → straight into the app.
      // New / incomplete seller → the standalone "set up your shop" gate first.
      if (res.isProfileCompleted) {
        navigation.replace("main");
      } else {
        navigation.replace("setupProfile");
      }
    } catch (error) {
      console.log("LOGIN ERROR 👉", error);
      Alert.alert("Login failed", error?.message || "Please try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen background={colors.surface}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.flexGrow} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Dark seller hero */}
          <View style={styles.hero}>
            <View style={styles.brandRow}>
              <View style={styles.logo}>
                <Icon name="shopping-bag" size={20} color={colors.inkInverse} />
              </View>
              <View>
                <Text style={styles.brand}>VendorNest</Text>
                <Text style={styles.brandTag}>SELLER</Text>
              </View>
            </View>
            <View style={styles.heroEmojiWrap}>
              <Text style={styles.heroEmoji}>🏪</Text>
            </View>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={type.display}>Grow your{"\n"}wholesale business.</Text>
            <Text style={[type.body, styles.subtitle]}>
              List products, manage orders, reach more shops. Sign in with your number.
            </Text>

            <Text style={[type.label, styles.fieldLabel]}>Business mobile number</Text>
            <View style={styles.inputRow}>
              <Text style={styles.prefix}>🇮🇳 +91</Text>
              <View style={styles.inputDivider} />
              <TextInput
                style={styles.input}
                placeholder="90123 45678"
                placeholderTextColor={colors.inkFaint}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                maxLength={10}
              />
            </View>

            <Button title="Continue" iconRight="next" onPress={handleLogin} loading={loading} />

            <Text style={styles.note}>New seller? You'll set up your shop profile next.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexGrow: { flexGrow: 1 },

  hero: {
    backgroundColor: colors.primaryDeep,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxxl + 16,
    alignItems: "center",
    borderBottomLeftRadius: 44,
    borderBottomRightRadius: 44,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm + 2, marginBottom: spacing.xxl + 6 },
  logo: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  brand: { fontSize: 20, fontWeight: weights.heavy, color: colors.inkInverse, lineHeight: 22 },
  brandTag: { fontSize: sizes.xs - 1, fontWeight: weights.heavy, color: "#6FD79B", letterSpacing: 2, marginTop: 2 },
  heroEmojiWrap: { width: 130, height: 130, borderRadius: 44, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  heroEmoji: { fontSize: 62 },

  form: { paddingHorizontal: spacing.xxl, paddingTop: spacing.xxxl, flex: 1 },
  subtitle: { marginTop: spacing.sm, marginBottom: spacing.xxl + 4 },
  fieldLabel: { marginBottom: 9 },

  inputRow: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    backgroundColor: colors.surfaceAlt, borderWidth: 1.5, borderColor: colors.borderStrong,
    borderRadius: radius.xl, paddingHorizontal: spacing.lg, height: 58, marginBottom: spacing.xxl,
  },
  prefix: { fontSize: sizes.lg + 1, fontWeight: weights.bold, color: colors.ink },
  inputDivider: { width: 1, height: 24, backgroundColor: "#DCE5DC" },
  input: { flex: 1, fontSize: sizes.lg + 2, fontWeight: weights.bold, color: colors.ink, letterSpacing: 0.5, padding: 0 },

  note: { marginTop: spacing.lg, textAlign: "center", fontSize: sizes.sm, fontWeight: weights.medium, color: colors.inkFaint, lineHeight: 18 },
});
