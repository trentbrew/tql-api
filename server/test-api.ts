#!/usr/bin/env bun

// Test script for the REST API
const API_BASE = 'http://localhost:3001';

interface TestResult {
  status?: number;
  data?: any;
  error?: any;
}

async function testEndpoint(path: string, method: string = 'GET', body?: any): Promise<TestResult> {
  const url = `${API_BASE}${path}`;
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (body && (method === 'POST' || method === 'PUT')) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, options);
    const data = await response.json();
    
    console.log(`${method} ${path} - Status: ${response.status}`);
    console.log('Response:', JSON.stringify(data, null, 2));
    console.log('---');
    
    return { status: response.status, data };
  } catch (error) {
    console.error(`${method} ${path} - Error:`, error);
    return { error };
  }
}

async function runTests() {
  console.log('🧪 Testing Bun REST API\n');
  
  // Test health check
  await testEndpoint('/health');
  
  // Test API documentation
  await testEndpoint('/');
  
  // Test get all users
  await testEndpoint('/users');
  
  // Test create user
  const createResult = await testEndpoint('/users', 'POST', {
    name: 'Test User',
    email: 'test@example.com'
  });
  
  // Test get user by ID (if creation was successful)
  if (createResult.data && typeof createResult.data === 'object' && 'user' in createResult.data && createResult.data.user?.id) {
    const userId = createResult.data.user.id;
    
    await testEndpoint(`/users/${userId}`);
    
    // Test update user
    await testEndpoint(`/users/${userId}`, 'PUT', {
      name: 'Updated Test User'
    });
    
    // Test get updated user
    await testEndpoint(`/users/${userId}`);
    
    // Test delete user
    await testEndpoint(`/users/${userId}`, 'DELETE');
    
    // Test user is gone
    await testEndpoint(`/users/${userId}`);
  }
  
  // Test error cases
  await testEndpoint('/users/999999');
  await testEndpoint('/users/invalid');
  await testEndpoint('/users', 'POST', {}); // Missing required fields
  await testEndpoint('/unknown-route');
  
  console.log('✅ Tests completed!');
}

runTests().catch(console.error);
