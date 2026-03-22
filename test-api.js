/**
 * Week 1 API Testing Script
 * Run with: node test-api.js
 */

import { getProducts, getListings } from './src/services/api.js';

async function testAPIs() {
  console.log('🧪 Testing Share-Ban APIs...\n');

  // Test 1: Get all products
  console.log('Test 1: Fetching all products...');
  const { data: products, error: productsError } = await getProducts();
  if (productsError) {
    console.error('❌ Products failed:', productsError);
  } else {
    console.log(`✅ Products: ${products.length} found`);
    console.log(`   Categories: ${[...new Set(products.map(p => p.category))].join(', ')}\n`);
  }

  // Test 2: Get VOD products
  console.log('Test 2: Fetching VOD products...');
  const { data: vodProducts, error: vodError } = await getProducts('vod');
  if (vodError) {
    console.error('❌ VOD products failed:', vodError);
  } else {
    console.log(`✅ VOD Products: ${vodProducts.length} found`);
    console.log(`   Examples: ${vodProducts.slice(0, 3).map(p => p.name).join(', ')}\n`);
  }

  // Test 3: Get all listings
  console.log('Test 3: Fetching all listings...');
  const { data: listings, error: listingsError } = await getListings();
  if (listingsError) {
    console.error('❌ Listings failed:', listingsError);
  } else {
    console.log(`✅ Listings: ${listings.length} found`);
    if (listings.length > 0) {
      console.log(`   Prices: ${listings.map(l => `$${l.price}`).join(', ')}\n`);
    }
  }

  console.log('🎉 API tests complete!');
}

testAPIs().catch(console.error);
