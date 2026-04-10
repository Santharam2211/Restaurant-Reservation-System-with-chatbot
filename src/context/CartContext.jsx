import { createContext, useState, useEffect, useContext } from 'react';
import { toast } from 'react-hot-toast';
import { AuthContext } from './AuthContext';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [cart, setCart] = useState([]);
  const [restaurant, setRestaurant] = useState(null);

  // Load cart from localStorage when user changes
  useEffect(() => {
    if (user) {
      const savedCart = localStorage.getItem(`cart_${user._id}`);
      const savedRestaurant = localStorage.getItem(`restaurant_${user._id}`);
      if (savedCart) {
        try {
          setCart(JSON.parse(savedCart));
        } catch (e) {
          console.error('Error parsing cart from localStorage', e);
        }
      } else {
        setCart([]);
      }
      if (savedRestaurant) {
        try {
          setRestaurant(JSON.parse(savedRestaurant));
        } catch (e) {
          console.error('Error parsing restaurant from localStorage', e);
        }
      } else {
        setRestaurant(null);
      }
    } else {
      setCart([]);
      setRestaurant(null);
    }
  }, [user]);

  // Save cart to localStorage when cart or restaurant changes
  useEffect(() => {
    if (user) {
      localStorage.setItem(`cart_${user._id}`, JSON.stringify(cart));
      localStorage.setItem(`restaurant_${user._id}`, JSON.stringify(restaurant));
    }
  }, [cart, restaurant, user]);

  const addToCart = (item, restaurantData) => {
    if (restaurant && restaurant._id !== restaurantData._id) {
      const confirmChange = window.confirm(
        'Your cart contains items from another restaurant. Do you want to clear it?'
      );
      if (!confirmChange) return;
      setCart([]);
    }

    setRestaurant(restaurantData);

    const existingItem = cart.find((cartItem) => cartItem._id === item._id);

    if (existingItem) {
      setCart(
        cart.map((cartItem) =>
          cartItem._id === item._id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        )
      );
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
    toast.success(`${item.name} added to cart!`);
  };

  const removeFromCart = (itemId) => {
    const newCart = cart.filter((item) => item._id !== itemId);
    setCart(newCart);
    if (newCart.length === 0) {
      setRestaurant(null);
    }
  };

  const updateQuantity = (itemId, quantity) => {
    if (quantity === 0) {
      removeFromCart(itemId);
      return;
    }
    setCart(
      cart.map((item) => (item._id === itemId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
    setRestaurant(null);
    if (user) {
      localStorage.removeItem(`cart_${user._id}`);
      localStorage.removeItem(`restaurant_${user._id}`);
    }
  };

  const getTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        restaurant,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
