import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, StyleSheet, ScrollView, Modal, KeyboardAvoidingView,
  Platform, ActivityIndicator, Pressable, Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../services/api";
import { colors, spacing, radius, sizes, weights, type } from "../theme";
import { Screen, Avatar, Card, Button, MenuRow, Icon } from "../components/ui";

function Field({ label, ...props }) {
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={[type.label, { marginBottom: 8 }]}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor={colors.inkFaint} {...props} />
    </View>
  );
}

export default function Profile({ navigation }) {
  const [isProfileCompleted, setIsProfileCompleted] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);

  const [businessName, setBusinessName] = useState("");
  const [shopAddress, setShopAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");

  const [editVisible, setEditVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const prefillForm = (p) => {
    setBusinessName(p?.businessName || "");
    setShopAddress(p?.address?.shopAddress || "");
    setCity(p?.address?.city || "");
    setState(p?.address?.state || "");
    setPincode(p?.address?.pincode || "");
  };

  const fetchProfile = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;
      const res = await apiRequest("/wholesaler/profile", "GET", null, token);
      if (res?.isProfileCompleted) {
        setProfileData(res.profile);
        setIsProfileCompleted(true);
        prefillForm(res.profile);
      }
    } catch (err) {
      console.log("FETCH PROFILE ERROR 👉", err);
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  const validate = () => {
    if (!businessName || !shopAddress || !city || !state || !pincode) {
      Alert.alert("Missing details", "Please fill all details");
      return false;
    }
    return true;
  };

  const handleCompleteProfile = async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) { Alert.alert("Session expired", "Login again."); return; }
      const res = await apiRequest("/wholesaler/complete-profile", "PUT", { businessName, address: { shopAddress, city, state, pincode } }, token);
      setProfileData(res.profile || res);
      setIsProfileCompleted(true);
    } catch (err) {
      Alert.alert("Error", err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProfile = async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) { Alert.alert("Session expired", "Login again."); return; }
      const res = await apiRequest("/wholesaler/update-profile", "PUT", { businessName, address: { shopAddress, city, state, pincode } }, token);
      setProfileData(res.profile);
      prefillForm(res.profile);
      setEditVisible(false);
    } catch (err) {
      Alert.alert("Error", err.message || "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const soon = () => Alert.alert("Coming soon", "This feature is on the way.");

  const openEdit = () => { prefillForm(profileData); setEditVisible(true); };

  const handleLogout = () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.multiRemove(["token", "wholesalerId"]);
          navigation.getParent()?.reset({ index: 0, routes: [{ name: "login" }] });
        },
      },
    ]);
  };

  if (pageLoading) {
    return (
      <Screen>
        <ActivityIndicator style={{ flex: 1 }} size="large" color={colors.primary} />
      </Screen>
    );
  }

  // ── First-time setup ──
  if (!isProfileCompleted) {
    return (
      <Screen>
        <View style={styles.setupHeader}>
          <Text style={styles.eyebrow}>SETUP</Text>
          <Text style={type.h1}>Complete your profile</Text>
          <Text style={[type.body, { marginTop: 4 }]}>Add your business details to start listing products.</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Field label="Business name" placeholder="e.g. Mehta Wholesale" value={businessName} onChangeText={setBusinessName} />
          <Field label="Shop address" placeholder="Street / Area" value={shopAddress} onChangeText={setShopAddress} />
          <View style={styles.row}>
            <View style={styles.flex1}><Field label="City" placeholder="City" value={city} onChangeText={setCity} /></View>
            <View style={styles.flex1}><Field label="State" placeholder="State" value={state} onChangeText={setState} /></View>
          </View>
          <Field label="Pincode" placeholder="6-digit pincode" keyboardType="number-pad" value={pincode} onChangeText={setPincode} />
          <Button title="Save & continue" onPress={handleCompleteProfile} loading={saving} style={{ marginTop: spacing.sm }} />
        </ScrollView>
      </Screen>
    );
  }

  // ── Completed profile ──
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Business profile card */}
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Business Profile</Text>
          <View style={styles.heroRow}>
            <Avatar name={profileData?.businessName || "Shop"} size={60} rounded={radius.xl} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.heroName} numberOfLines={1}>{profileData?.businessName}</Text>
              {profileData?.phone ? <Text style={styles.heroPhone}>+91 {profileData.phone}</Text> : null}
              <View style={styles.completeBadge}>
                <Text style={styles.completeBadgeText}>✓ Profile complete</Text>
              </View>
            </View>
          </View>
        </View>

        <Card padded={false} style={styles.menu}>
          <MenuRow icon="briefcase" label="Business Details" onPress={openEdit} />
          <MenuRow icon="clock" label="Order History" onPress={() => navigation.navigate("orders")} />
          <MenuRow icon="credit-card" label="Payment Methods" onPress={soon} />
          <MenuRow icon="bell" label="Notifications" onPress={soon} />
          <MenuRow icon="settings" label="Settings" onPress={soon} last />
        </Card>

        <Button title="Log out" variant="danger" iconLeft="logout" onPress={handleLogout} />
      </ScrollView>

      {/* Edit modal */}
      <Modal visible={editVisible} transparent animationType="slide" onRequestClose={() => setEditVisible(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.sheetHead}>
              <Text style={type.h2}>Edit profile</Text>
              <Pressable style={styles.closeBtn} onPress={() => setEditVisible(false)} hitSlop={8}>
                <Icon name="close" size={16} color={colors.inkMuted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Field label="Business name" value={businessName} onChangeText={setBusinessName} placeholder="Business name" />
              <Field label="Shop address" value={shopAddress} onChangeText={setShopAddress} placeholder="Shop address" />
              <View style={styles.row}>
                <View style={styles.flex1}><Field label="City" value={city} onChangeText={setCity} placeholder="City" /></View>
                <View style={styles.flex1}><Field label="State" value={state} onChangeText={setState} placeholder="State" /></View>
              </View>
              <Field label="Pincode" value={pincode} onChangeText={setPincode} keyboardType="number-pad" placeholder="Pincode" />
              <Button title="Save changes" onPress={handleUpdateProfile} loading={saving} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  setupHeader: { backgroundColor: colors.surface, paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.lg },
  eyebrow: { fontSize: sizes.xs - 1, fontWeight: weights.heavy, color: colors.inkFaint, letterSpacing: 2, marginBottom: 4 },
  body: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: 110 },
  row: { flexDirection: "row", gap: spacing.md },
  flex1: { flex: 1 },

  input: {
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong,
    borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: 14,
    fontSize: sizes.md + 0.5, fontWeight: weights.semibold, color: colors.ink,
  },

  // Business profile card (inset to match the menu card width)
  heroCard: { backgroundColor: colors.primaryDeep, borderRadius: radius.xxl + 2, padding: spacing.lg, marginBottom: spacing.xl },
  heroTitle: { fontSize: sizes.lg, fontWeight: weights.heavy, color: colors.inkInverse, marginBottom: spacing.md },
  heroRow: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  heroName: { fontSize: sizes.xl, fontWeight: weights.heavy, color: colors.inkInverse },
  heroPhone: { fontSize: sizes.sm + 0.5, fontWeight: weights.semibold, color: "#9DC9AF", marginTop: 2 },
  completeBadge: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 3, marginTop: 6 },
  completeBadgeText: { fontSize: sizes.xs - 0.5, fontWeight: weights.heavy, color: "#6FD79B" },

  menu: { marginBottom: spacing.xl },

  // Edit sheet
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xxl + 2, borderTopRightRadius: radius.xxl + 2, maxHeight: "92%" },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: "center", marginTop: spacing.md },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.xxl, paddingVertical: spacing.lg },
  closeBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  sheetBody: { paddingHorizontal: spacing.xxl, paddingBottom: spacing.xxxl + 8 },
});
