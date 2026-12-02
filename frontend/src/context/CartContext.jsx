import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);

const getSavedCart = () => {
  try {
    const saved = localStorage.getItem("shopora_cart");
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const getCartKey = (item) =>
  [
    String(item._id),
    item.selectedColor?.name || "",
    item.selectedSize || "",
  ].join("::");

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(getSavedCart);

  useEffect(() => {
    localStorage.setItem("shopora_cart", JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product) => {
    if (!product?._id || product.stock <= 0) return false;

    const selectedSize = product.selectedSize || null;

    const sizeInventory = selectedSize
      ? product.sizes?.find((item) => item.size === selectedSize)?.stock
      : product.stock;

    if (
      selectedSize &&
      (!Number.isFinite(sizeInventory) || sizeInventory <= 0)
    ) {
      return false;
    }

    const availableStock = selectedSize ? sizeInventory : product.stock;

    const newItem = {
      _id: product._id,
      name: product.name,
      price: product.price,
      image: product.image || "",
      stock: availableStock,
      quantity: 1,
      selectedColor: product.selectedColor || null,
      selectedSize,
    };

    setCartItems((currentItems) => {
      const key = getCartKey(newItem);

      const existing = currentItems.find((item) => getCartKey(item) === key);

      const currentQuantity = existing?.quantity || 0;

      if (currentQuantity >= availableStock) {
        return currentItems;
      }

      if (existing) {
        return currentItems.map((item) =>
          getCartKey(item) === key
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [...currentItems, newItem];
    });

    return true;
  };

  const updateQuantity = (productOrItem, quantity) => {
    const requestedQuantity = Number(quantity);

    setCartItems((items) =>
      items.map((item) => {
        const matches =
          typeof productOrItem === "object"
            ? getCartKey(item) === getCartKey(productOrItem)
            : String(item._id) === String(productOrItem);

        if (!matches) return item;

        const safeQuantity = Math.min(
          Number(item.stock),
          Math.max(1, Math.floor(requestedQuantity || 1)),
        );

        return { ...item, quantity: safeQuantity };
      }),
    );
  };

  const removeFromCart = (productOrItem) => {
    setCartItems((items) =>
      items.filter((item) => {
        if (typeof productOrItem === "object") {
          return getCartKey(item) !== getCartKey(productOrItem);
        }

        return String(item._id) !== String(productOrItem);
      }),
    );
  };

  const clearCart = () => setCartItems([]);

  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  const cartTotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price || 0) * Number(item.quantity || 0),
    0,
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        cartTotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
