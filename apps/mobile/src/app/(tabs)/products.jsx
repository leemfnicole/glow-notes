import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Plus, Star, Trash2, X, Share2 } from "lucide-react-native";
import { useState, useEffect, useCallback } from "react";
import useUser from "@/utils/useUser";
import useUpload from "@/utils/useUpload";
import { useRequireAuth } from "@/utils/auth/useAuth";

export default function ProductsPage() {
  useRequireAuth();
  const insets = useSafeAreaInsets();
  const { data: user } = useUser();
  const { upload, uploading } = useUpload();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    brand: "",
    category: "",
    rating: 0,
    review: "",
    image_url: "",
  });

  // Get current date for header
  const now = new Date();
  const day = now.getDate();
  const month = now
    .toLocaleDateString("en-US", { month: "short" })
    .toUpperCase();

  const fetchProducts = useCallback(async () => {
    if (!user?.id) return;

    try {
      const response = await fetch("/api/products");
      if (response.ok) {
        const data = await response.json();
        setProducts(data.products || []);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleImagePick = async () => {
    const result = await upload({
      mediaTypes: "images",
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (result && !result.canceled && result.assets?.[0]) {
      setFormData({ ...formData, image_url: result.assets[0].uri });
    }
  };

  const addProduct = async () => {
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setShowAddModal(false);
        setFormData({
          name: "",
          brand: "",
          category: "",
          rating: 0,
          review: "",
          image_url: "",
        });
        fetchProducts();
      }
    } catch (error) {
      console.error("Error adding product:", error);
    }
  };

  const deleteProduct = async (id) => {
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchProducts();
      }
    } catch (error) {
      console.error("Error deleting product:", error);
    }
  };

  const shareProduct = async (productId) => {
    try {
      const response = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareType: "product",
          itemId: productId,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        alert("Product shared with your friends!");
      } else {
        alert(data.error || "Failed to share product");
      }
    } catch (error) {
      console.error("Error sharing product:", error);
      alert("Failed to share product");
    }
  };

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#4a0e1c",
        }}
      >
        <ActivityIndicator size="large" color="#fce4ec" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#4a0e1c" }}>
      <StatusBar style="light" />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 24,
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 120,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Date Badge */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 32,
          }}
        >
          <View
            style={{
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 16,
              padding: 8,
              paddingHorizontal: 12,
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontSize: 24,
                fontWeight: "500",
                color: "#fce4ec",
                lineHeight: 28,
              }}
            >
              {day}
            </Text>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "500",
                color: "#fce4ec",
                lineHeight: 20,
              }}
            >
              {month}
            </Text>
          </View>

          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text
              style={{
                fontSize: 40,
                fontWeight: "500",
                color: "#fce4ec",
                letterSpacing: -1,
                lineHeight: 44,
              }}
            >
              My Stash
            </Text>
          </View>
        </View>

        {/* Products Grid */}
        {products.length === 0 ? (
          <View
            style={{
              borderWidth: 2.5,
              borderColor: "#fce4ec",
              borderRadius: 24,
              padding: 32,
              alignItems: "center",
              marginBottom: 24,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                color: "#fce4ec",
                textAlign: "center",
                marginBottom: 16,
                opacity: 0.6,
              }}
            >
              No products in your stash yet
            </Text>
            <TouchableOpacity
              onPress={() => setShowAddModal(true)}
              style={{
                backgroundColor: "#fce4ec",
                paddingHorizontal: 20,
                paddingVertical: 12,
                borderRadius: 999,
              }}
            >
              <Text
                style={{ color: "#4a0e1c", fontSize: 14, fontWeight: "600" }}
              >
                Add First Product
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: 16, marginBottom: 24 }}>
            {products.map((product) => (
              <View
                key={product.id}
                style={{
                  borderWidth: 2.5,
                  borderColor: "#fce4ec",
                  borderRadius: 24,
                  padding: 16,
                  flexDirection: "row",
                  backgroundColor: "rgba(252, 228, 236, 0.05)",
                }}
              >
                {product.image_url ? (
                  <Image
                    source={{ uri: product.image_url }}
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 16,
                      marginRight: 16,
                      borderWidth: 2.5,
                      borderColor: "#fce4ec",
                    }}
                  />
                ) : (
                  <View
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 16,
                      backgroundColor: "#4a0e1c",
                      borderWidth: 2.5,
                      borderColor: "#fce4ec",
                      marginRight: 16,
                    }}
                  />
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "500",
                      color: "#fce4ec",
                      marginBottom: 4,
                    }}
                  >
                    {product.name}
                  </Text>
                  {product.brand && (
                    <Text
                      style={{
                        fontSize: 14,
                        color: "#fce4ec",
                        marginBottom: 6,
                        opacity: 0.7,
                      }}
                    >
                      {product.brand}
                    </Text>
                  )}
                  {product.rating > 0 && (
                    <View
                      style={{ flexDirection: "row", gap: 3, marginTop: 4 }}
                    >
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={i < product.rating ? "#ffd700" : "none"}
                          color="#ffd700"
                          strokeWidth={1.5}
                        />
                      ))}
                    </View>
                  )}
                </View>
                <View
                  style={{ flexDirection: "row", gap: 8, alignItems: "center" }}
                >
                  <TouchableOpacity
                    onPress={() => shareProduct(product.id)}
                    style={{ padding: 8 }}
                  >
                    <Share2 size={20} color="#fce4ec" strokeWidth={2.5} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => deleteProduct(product.id)}
                    style={{ padding: 8 }}
                  >
                    <X
                      size={20}
                      color="#fce4ec"
                      strokeWidth={2.5}
                      opacity={0.6}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          onPress={() => setShowAddModal(true)}
          style={{
            backgroundColor: "#fce4ec",
            borderRadius: 999,
            padding: 18,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            borderWidth: 2.5,
            borderColor: "#fce4ec",
          }}
        >
          <Plus size={20} color="#4a0e1c" strokeWidth={2.5} />
          <Text style={{ fontSize: 16, fontWeight: "600", color: "#4a0e1c" }}>
            Add Product
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={showAddModal} animationType="slide" transparent={false}>
        <View style={{ flex: 1, backgroundColor: "#4a0e1c" }}>
          <StatusBar style="light" />
          <View
            style={{
              paddingTop: insets.top + 20,
              paddingHorizontal: 20,
              paddingBottom: 16,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 32, fontWeight: "500", color: "#fce4ec" }}>
              Add Product
            </Text>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <X size={28} color="#fce4ec" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingBottom: insets.bottom + 40,
            }}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ gap: 20 }}>
              <TouchableOpacity
                onPress={handleImagePick}
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: 16,
                  borderWidth: 2.5,
                  borderColor: "#fce4ec",
                  backgroundColor: formData.image_url
                    ? "transparent"
                    : "rgba(252, 228, 236, 0.05)",
                  alignItems: "center",
                  justifyContent: "center",
                  alignSelf: "center",
                  marginBottom: 8,
                }}
              >
                {formData.image_url ? (
                  <Image
                    source={{ uri: formData.image_url }}
                    style={{ width: 115, height: 115, borderRadius: 14 }}
                  />
                ) : (
                  <Plus
                    size={32}
                    color="#fce4ec"
                    strokeWidth={2.5}
                    opacity={0.6}
                  />
                )}
              </TouchableOpacity>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#fce4ec",
                    marginBottom: 8,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    opacity: 0.8,
                  }}
                >
                  Product Name *
                </Text>
                <TextInput
                  value={formData.name}
                  onChangeText={(text) =>
                    setFormData({ ...formData, name: text })
                  }
                  placeholder="e.g., Hyaluronic Acid Serum"
                  placeholderTextColor="rgba(252, 228, 236, 0.4)"
                  style={{
                    backgroundColor: "rgba(252, 228, 236, 0.05)",
                    borderWidth: 2.5,
                    borderColor: "#fce4ec",
                    borderRadius: 16,
                    padding: 16,
                    fontSize: 16,
                    color: "#fce4ec",
                  }}
                />
              </View>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#fce4ec",
                    marginBottom: 8,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    opacity: 0.8,
                  }}
                >
                  Brand
                </Text>
                <TextInput
                  value={formData.brand}
                  onChangeText={(text) =>
                    setFormData({ ...formData, brand: text })
                  }
                  placeholder="e.g., The Ordinary"
                  placeholderTextColor="rgba(252, 228, 236, 0.4)"
                  style={{
                    backgroundColor: "rgba(252, 228, 236, 0.05)",
                    borderWidth: 2.5,
                    borderColor: "#fce4ec",
                    borderRadius: 16,
                    padding: 16,
                    fontSize: 16,
                    color: "#fce4ec",
                  }}
                />
              </View>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#fce4ec",
                    marginBottom: 8,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    opacity: 0.8,
                  }}
                >
                  Category
                </Text>
                <TextInput
                  value={formData.category}
                  onChangeText={(text) =>
                    setFormData({ ...formData, category: text })
                  }
                  placeholder="e.g., Serum, Moisturizer"
                  placeholderTextColor="rgba(252, 228, 236, 0.4)"
                  style={{
                    backgroundColor: "rgba(252, 228, 236, 0.05)",
                    borderWidth: 2.5,
                    borderColor: "#fce4ec",
                    borderRadius: 16,
                    padding: 16,
                    fontSize: 16,
                    color: "#fce4ec",
                  }}
                />
              </View>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#fce4ec",
                    marginBottom: 12,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    opacity: 0.8,
                  }}
                >
                  Rating
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      onPress={() => setFormData({ ...formData, rating: star })}
                    >
                      <Star
                        size={32}
                        fill={star <= formData.rating ? "#ffd700" : "none"}
                        color="#ffd700"
                        strokeWidth={2}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#fce4ec",
                    marginBottom: 8,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    opacity: 0.8,
                  }}
                >
                  Review
                </Text>
                <TextInput
                  value={formData.review}
                  onChangeText={(text) =>
                    setFormData({ ...formData, review: text })
                  }
                  placeholder="How does this product work for you?"
                  placeholderTextColor="rgba(252, 228, 236, 0.4)"
                  multiline
                  numberOfLines={4}
                  style={{
                    backgroundColor: "rgba(252, 228, 236, 0.05)",
                    borderWidth: 2.5,
                    borderColor: "#fce4ec",
                    borderRadius: 16,
                    padding: 16,
                    fontSize: 16,
                    color: "#fce4ec",
                    minHeight: 100,
                    textAlignVertical: "top",
                  }}
                />
              </View>

              <TouchableOpacity
                onPress={addProduct}
                disabled={!formData.name || uploading}
                style={{
                  backgroundColor:
                    formData.name && !uploading
                      ? "#fce4ec"
                      : "rgba(252, 228, 236, 0.2)",
                  borderRadius: 999,
                  padding: 18,
                  alignItems: "center",
                  marginTop: 8,
                  borderWidth: 2.5,
                  borderColor:
                    formData.name && !uploading
                      ? "#fce4ec"
                      : "rgba(252, 228, 236, 0.3)",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color:
                      formData.name && !uploading
                        ? "#4a0e1c"
                        : "rgba(252, 228, 236, 0.4)",
                  }}
                >
                  {uploading ? "Uploading..." : "Add Product"}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
