import { createContext, useContext, useReducer } from "react";
import { Outlet, Link, NavLink, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const CartStateCtx = createContext(null);
const CartDispatchCtx = createContext(null);

const API = "http://localhost:4000/api/store";

function cartReducer(state, action) {
  switch (action.type) {
    case "ADD_ITEM": {
      const key = (i) => `${i.id}__${i.variantId ?? "default"}`;
      const exists = state.items.find((i) => key(i) === key(action.payload));

      if (exists) {
        return {
          ...state,
          items: state.items.map((i) =>
            key(i) === key(action.payload)
              ? {
                  ...i,
                  quantity: i.quantity + (action.payload.quantity ?? 1),
                }
              : i
          ),
        };
      }

      return {
        ...state,
        items: [
          ...state.items,
          {
            ...action.payload,
            quantity: action.payload.quantity ?? 1,
          },
        ],
      };
    }

    case "REMOVE_ITEM": {
      const key = `${action.payload.id}__${action.payload.variantId ?? "default"}`;

      return {
        ...state,
        items: state.items.filter(
          (i) =>
            `${i.id}__${i.variantId ?? "default"}` !== key
        ),
      };
    }

    case "UPDATE_QTY": {
      const key = `${action.payload.id}__${action.payload.variantId ?? "default"}`;

      const safeQty = Math.max(
        1,
        Number(action.payload.quantity) || 1
      );

      return {
        ...state,
        items: state.items
          .map((i) =>
            `${i.id}__${i.variantId ?? "default"}` === key
              ? { ...i, quantity: safeQty }
              : i
          )
          .filter(
            (i) =>
              Number(i.quantity) > 0 &&
              !Number.isNaN(Number(i.quantity))
          ),
      };
    }

    case "CLEAR":
      return { ...state, items: [] };

    case "TOGGLE_CART":
      return {
        ...state,
        isOpen: action.payload ?? !state.isOpen,
      };

    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, {
    items: [],
    isOpen: false,
  });

  const validItems = state.items.filter(
    (i) =>
      i &&
      Number(i.quantity) > 0 &&
      !Number.isNaN(Number(i.quantity)) &&
      !Number.isNaN(Number(i.price)) &&
      Number(i.price) >= 0
  );

  const derived = {
    ...state,
    items: validItems,

    count: validItems.reduce(
      (n, i) => n + (Number(i.quantity) || 0),
      0
    ),

    total: validItems.reduce(
      (s, i) =>
        s +
        (Number(i.price) || 0) *
          (Number(i.quantity) || 0),
      0
    ),
  };

  return (
    <CartStateCtx.Provider value={derived}>
      <CartDispatchCtx.Provider value={dispatch}>
        {children}
      </CartDispatchCtx.Provider>
    </CartStateCtx.Provider>
  );
}