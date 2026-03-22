import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@shareban_currency';

const CurrencyContext = createContext({
  currency: 'USD',
  setCurrency: () => {},
});

export function CurrencyProvider({ children }) {
  const [currency, setCurrencyState] = useState('USD');

  // Load persisted currency on mount
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'USD' || saved === 'RIEL') {
        setCurrencyState(saved);
      }
    });
  }, []);

  const setCurrency = (newCurrency) => {
    setCurrencyState(newCurrency);
    AsyncStorage.setItem(STORAGE_KEY, newCurrency);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
