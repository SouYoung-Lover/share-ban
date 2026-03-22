import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { 
  checkout, 
  reserveKey, 
  createOrdersFromCart, 
  getCart, 
  clearCart,
  getMyOrders 
} from '../services/api';

export default function DebugScreen() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const log = (message, data = null) => {
    const entry = {
      time: new Date().toLocaleTimeString(),
      message,
      data: data ? JSON.stringify(data, null, 2) : null
    };
    setLogs(prev => [entry, ...prev].slice(0, 20)); // Keep last 20 logs
    console.log(`[${entry.time}] ${message}`, data);
  };

  const runTest = async (testName, testFunction) => {
    setLoading(true);
    log(`=== Starting ${testName} ===`);
    
    try {
      const result = await testFunction();
      log(`✅ ${testName} SUCCESS`, result);
      Alert.alert('Success', `${testName} passed`);
    } catch (error) {
      log(`❌ ${testName} FAILED`, error.message);
      Alert.alert('Failed', error.message);
    }
    
    setLoading(false);
  };

  const tests = [
    {
      name: 'Check Cart',
      test: async () => {
        const { data } = await getCart();
        return `Cart has ${data?.length || 0} items`;
      }
    },
    {
      name: 'Reserve Key',
      test: async () => {
        const { data: cart } = await getCart();
        if (!cart?.[0]) throw new Error('Cart is empty');
        
        const result = await reserveKey(cart[0].listing.id);
        if (result.error) throw new Error(result.error.message);
        
        return result.data;
      }
    },
    {
      name: 'Create Orders',
      test: async () => {
        const result = await createOrdersFromCart('stripe');
        if (result.error) throw new Error(result.error.message);
        
        return `Created ${result.data.orderCount} orders`;
      }
    },
    {
      name: 'Full Checkout',
      test: async () => {
        const result = await checkout('stripe');
        if (result.error) throw new Error(result.error.message);
        
        return result.data;
      }
    },
    {
      name: 'View Orders',
      test: async () => {
        const { data } = await getMyOrders();
        return `Found ${data?.length || 0} orders`;
      }
    }
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>🛠️ Checkout API Tests</Text>
      
      {tests.map((test, index) => (
        <TouchableOpacity
          key={index}
          style={[styles.testButton, loading && styles.disabled]}
          onPress={() => runTest(test.name, test.test)}
          disabled={loading}
        >
          <Text style={styles.testButtonText}>{test.name}</Text>
        </TouchableOpacity>
      ))}
      
      <TouchableOpacity
        style={styles.clearButton}
        onPress={() => setLogs([])}
      >
        <Text style={styles.clearButtonText}>Clear Logs</Text>
      </TouchableOpacity>
      
      <Text style={styles.logsTitle}>Logs:</Text>
      {logs.map((log, index) => (
        <View key={index} style={styles.logEntry}>
          <Text style={styles.logTime}>{log.time}</Text>
          <Text style={styles.logMessage}>{log.message}</Text>
          {log.data && <Text style={styles.logData}>{log.data}</Text>}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  testButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  disabled: {
    opacity: 0.5,
  },
  testButtonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  clearButton: {
    backgroundColor: '#FF3B30',
    padding: 10,
    borderRadius: 8,
    marginVertical: 20,
  },
  clearButtonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 14,
  },
  logsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  logEntry: {
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 5,
    marginBottom: 5,
  },
  logTime: {
    fontSize: 12,
    color: '#666',
  },
  logMessage: {
    fontSize: 14,
    fontWeight: '500',
    marginVertical: 5,
  },
  logData: {
    fontSize: 12,
    color: '#333',
    fontFamily: 'monospace',
  },
});