import React, { useState, useEffect } from "react";
import {
  View, Text, TextInput, StyleSheet, ScrollView, ActivityIndicator,
  Image, Alert, Modal, Pressable,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../services/api";
import { BASE_URL } from "../constant/config";
import { colors, spacing, radius, sizes, weights, type } from "../theme";
import { Screen, Header, Button, Chips, Icon } from "../components/ui";

const UNITS = ["kg", "litre", "pcs", "box", "dozen"];

export default function AddProduct({ navigation }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("kg");
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState([null, null, null]);

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [catLoading, setCatLoading] = useState(true);
  const [catModal, setCatModal] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest("/categories", "GET");
        const cats = res?.categories || res;
        if (Array.isArray(cats)) setCategories(cats);
      } catch (err) {
        console.log("Category fetch error:", err);
      } finally {
        setCatLoading(false);
      }
    })();
  }, []);

  // ── Image picking (unchanged logic) ──
  const ensurePermission = async (mode) => {
    if (mode === "camera") {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      return status === "granted";
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return status === "granted";
  };

  const openCamera = async (slot) => {
    if (!(await ensurePermission("camera"))) {
      Alert.alert("Permission needed", "Please allow camera access in settings.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!result.canceled) placeImage(slot, result.assets[0]);
  };

  const openGallery = async (slot) => {
    if (!(await ensurePermission("gallery"))) {
      Alert.alert("Permission needed", "Please allow photo library access in settings.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!result.canceled) placeImage(slot, result.assets[0]);
  };

  const placeImage = (slot, asset) =>
    setImages((prev) => prev.map((a, i) => (i === slot ? asset : a)));
  const removeImage = (slot) =>
    setImages((prev) => prev.map((a, i) => (i === slot ? null : a)));

  const pickSource = (slot) =>
    Alert.alert("Add photo", "Choose source", [
      { text: "📷  Camera", onPress: () => openCamera(slot) },
      { text: "🖼️  Photo gallery", onPress: () => openGallery(slot) },
      { text: "Cancel", style: "cancel" },
    ], { cancelable: true });

  // ── Submit (multipart upload; backend contract unchanged) ──
  const buildFormData = () => {
    const formData = new FormData();
    formData.append("name", name);
    formData.append("price", parseFloat(price));
    formData.append("quantity", parseFloat(quantity));
    formData.append("description", description);
    formData.append("unit", unit);
    formData.append("categoryId", selectedCategory._id);
    images.forEach((asset) => {
      if (!asset) return;
      const uri = asset.uri;
      formData.append("images", { uri, name: uri.split("/").pop(), type: asset.mimeType || "image/jpeg" });
    });
    return formData;
  };

  const handleAddProduct = async () => {
    if (!name || !price || !quantity || !unit) {
      Alert.alert("Missing fields", "Please fill name, price, quantity and unit.");
      return;
    }
    if (!selectedCategory) {
      Alert.alert("Missing category", "Please select a category for this product.");
      return;
    }
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) { Alert.alert("Session expired", "Please login again."); return; }

      const response = await fetch(`${BASE_URL}/wholesaler/products`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: buildFormData(),
      });
      const res = await response.json();

      if (res?.success || res?._id || res?.product) {
        Alert.alert("Success", "Product published!");
        navigation.goBack();
      } else {
        Alert.alert("Error", res?.message || "Failed to add product");
      }
    } catch (error) {
      console.log("ADD PRODUCT ERROR 👉", error);
      Alert.alert("Error", error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const renderSlot = (index) => {
    const asset = images[index];
    if (asset) {
      return (
        <View key={index} style={styles.slotFilled}>
          <Image source={{ uri: asset.uri }} style={styles.slotImg} />
          <Pressable style={styles.removeBtn} onPress={() => removeImage(index)} hitSlop={8}>
            <Icon name="close" size={11} color={colors.inkInverse} />
          </Pressable>
        </View>
      );
    }
    return (
      <Pressable key={index} style={styles.slotEmpty} onPress={() => pickSource(index)}>
        <Icon name={index === 0 ? "image" : index === 2 ? "camera" : "plus"} size={22} color="#A6B5AB" />
        <Text style={styles.slotHint}>{index === 0 ? "Main" : index === 2 ? "Camera" : "Add"}</Text>
      </Pressable>
    );
  };

  return (
    <Screen>
      <Header title="Add Product" subtitle="List a new item for buyers" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={[type.label, styles.label]}>
          Photos <Text style={styles.labelMuted}>· up to 3</Text>
        </Text>
        <View style={styles.photoRow}>{[0, 1, 2].map(renderSlot)}</View>

        <Text style={[type.label, styles.label]}>Product name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Fortune Sunflower Oil 1L" placeholderTextColor={colors.inkFaint} />

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Text style={[type.label, styles.label]}>Price (₹)</Text>
            <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="140" placeholderTextColor={colors.inkFaint} />
          </View>
          <View style={styles.flex1}>
            <Text style={[type.label, styles.label]}>Quantity</Text>
            <TextInput style={styles.input} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="320" placeholderTextColor={colors.inkFaint} />
          </View>
        </View>

        <Text style={[type.label, styles.label]}>Unit</Text>
        <Chips items={UNITS} value={unit} onChange={setUnit} />

        <Text style={[type.label, styles.label]}>Category</Text>
        {catLoading ? (
          <ActivityIndicator color={colors.primary} style={{ alignSelf: "flex-start", marginVertical: spacing.sm }} />
        ) : (
          <Pressable style={styles.select} onPress={() => setCatModal(true)}>
            <Text style={selectedCategory ? styles.selectValue : styles.selectPlaceholder}>
              {selectedCategory ? `${selectedCategory.emoji || "📦"}  ${selectedCategory.name}` : "Select a category"}
            </Text>
            <Icon name="chevron-down" size={18} color={colors.inkFaint} />
          </Pressable>
        )}

        <Text style={[type.label, styles.label]}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Short product description…"
          placeholderTextColor={colors.inkFaint}
          multiline
        />
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Publish product" iconLeft="tick" onPress={handleAddProduct} loading={loading} />
      </View>

      {/* Category picker */}
      <Modal visible={catModal} transparent animationType="slide" onRequestClose={() => setCatModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setCatModal(false)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <Text style={[type.h2, { paddingHorizontal: spacing.xxl, marginBottom: spacing.md }]}>Select category</Text>
            <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }} keyboardShouldPersistTaps="handled">
              {Object.entries(
                categories.reduce((acc, c) => {
                  const g = c.group || "Other";
                  (acc[g] = acc[g] || []).push(c);
                  return acc;
                }, {})
              ).map(([group, cats]) => (
                <View key={group}>
                  <Text style={styles.groupHeader}>{group}</Text>
                  {cats.map((cat) => {
                    const active = selectedCategory?._id === cat._id;
                    return (
                      <Pressable
                        key={cat._id}
                        style={styles.option}
                        onPress={() => { setSelectedCategory(cat); setCatModal(false); }}
                      >
                        <Text style={styles.optionEmoji}>{cat.emoji || "📦"}</Text>
                        <Text style={[styles.optionText, active && styles.optionTextActive]}>{cat.name}</Text>
                        {active ? <Icon name="tick" size={16} color={colors.primary} /> : null}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xxxl },
  label: { marginTop: spacing.lg, marginBottom: spacing.sm },
  labelMuted: { color: colors.inkFaint, fontWeight: weights.semibold },

  photoRow: { flexDirection: "row", gap: spacing.md },
  slotEmpty: {
    width: 84, height: 84, borderRadius: radius.lg, borderWidth: 2, borderColor: "#CDDAD0",
    borderStyle: "dashed", backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", gap: 5,
  },
  slotHint: { fontSize: sizes.xs - 1, fontWeight: weights.bold, color: "#A6B5AB" },
  slotFilled: { width: 84, height: 84, borderRadius: radius.lg, overflow: "hidden" },
  slotImg: { width: "100%", height: "100%" },
  removeBtn: {
    position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.danger, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.surface,
  },

  input: {
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong,
    borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: 14,
    fontSize: sizes.md + 0.5, fontWeight: weights.semibold, color: colors.ink,
  },
  textArea: { minHeight: 80, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: spacing.md },
  flex1: { flex: 1 },

  select: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong,
    borderRadius: radius.lg, paddingHorizontal: spacing.lg, height: 52,
  },
  selectValue: { fontSize: sizes.md + 0.5, fontWeight: weights.bold, color: colors.ink },
  selectPlaceholder: { fontSize: sizes.md + 0.5, fontWeight: weights.semibold, color: colors.inkFaint },

  footer: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.xxl + 4 },

  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
  modalSheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xxl + 2, borderTopRightRadius: radius.xxl + 2, paddingTop: spacing.md, maxHeight: "75%" },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: "center", marginBottom: spacing.md },
  groupHeader: { fontSize: sizes.xs, fontWeight: weights.heavy, color: colors.inkFaint, letterSpacing: 1, textTransform: "uppercase", paddingHorizontal: spacing.xxl, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xxl, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.divider },
  optionEmoji: { fontSize: 20 },
  optionText: { flex: 1, fontSize: sizes.md + 0.5, fontWeight: weights.semibold, color: colors.inkMuted },
  optionTextActive: { color: colors.ink, fontWeight: weights.bold },
});
