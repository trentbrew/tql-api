#!/usr/bin/env bun

/**
 * TQL Integration Test Script
 * Tests the TQL endpoints in the Bun server
 */

const BASE_URL = "http://localhost:3434";

async function testEndpoint(path: string, method: string = "GET", body?: any) {
  const options: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (body && (method === "POST" || method === "PUT")) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${BASE_URL}${path}`, options);
    const data = await response.json();
    
    console.log(`\n${method} ${path}`);
    console.log(`Status: ${response.status}`);
    console.log(JSON.stringify(data, null, 2));
    
    return { success: response.ok, data };
  } catch (error) {
    console.error(`\n❌ Error ${method} ${path}:`, error);
    return { success: false, error };
  }
}

async function runTests() {
  console.log("🧪 Testing TQL Integration");
  console.log("================================");
  
  // Test health check
  await testEndpoint("/health");
  
  // Test API docs
  await testEndpoint("/");
  
  // Test TQL facts (should be empty initially)
  await testEndpoint("/tql/facts");
  
  // Test TQL ingestion
  const sampleData = {
    entityId: "test:post:1",
    data: {
      id: 1,
      title: "Hello TQL",
      content: "Testing TQL integration",
      views: 42,
      tags: ["test", "tql", "integration"],
      metadata: {
        created: "2024-01-01",
        author: "test-user"
      }
    },
    entityType: "post"
  };
  
  await testEndpoint("/tql/ingest", "POST", sampleData);
  
  // Test TQL facts after ingestion
  await testEndpoint("/tql/facts");
  
  // Test TQL facts by entity
  await testEndpoint("/tql/facts/test:post:1");
  
  // Test TQL queries
  await testEndpoint("/tql/stats");
  await testEndpoint("/tql/query?attribute=title&value=Hello TQL");
  await testEndpoint("/tql/query?attribute=type&value=post");
  
  // Test popular posts (might not work with simple test data)
  await testEndpoint("/tql/popular");
  
  // Test error cases
  await testEndpoint("/tql/query?attribute=missing");
  await testEndpoint("/tql/ingest", "POST", { invalid: "data" });
  
  // Test clear
  await testEndpoint("/tql/clear", "DELETE");
  
  // Test final state
  await testEndpoint("/tql/facts");
  
  console.log("\n✅ TQL Integration Tests Complete!");
}

// Run tests if this script is executed directly
if (import.meta.main) {
  runTests().catch(console.error);
}
