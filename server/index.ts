import { serve } from "bun";
import { TQLService } from "./tql-service.js";

// Define types for our API
interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

interface CreateUserData {
  name: string;
  email: string;
}

// In-memory database (replace with real database in production)
let users: User[] = [
  {
    id: 1,
    name: "John Doe",
    email: "john@example.com",
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    name: "Jane Smith", 
    email: "jane@example.com",
    createdAt: new Date().toISOString(),
  },
];

let nextUserId = 3;

// Initialize TQL service
const tqlService = new TQLService();

// CORS middleware
const addCORS = (response: Response) => {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  return response;
};

// Helper function to parse JSON body
async function parseBody<T>(request: Request): Promise<T | null> {
  try {
    return await request.json() as T;
  } catch {
    return null;
  }
}

// Helper function to send JSON responses
function sendJSON(data: any, status: number = 200): Response {
  return addCORS(
    new Response(JSON.stringify(data), {
      status,
      headers: {
        "Content-Type": "application/json",
      },
    })
  );
}

// Helper function to get URL parameters
function getParams(request: Request): Record<string, string> {
  const url = new URL(request.url);
  const params: Record<string, string> = {};
  
  // Get query parameters
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });
  
  // Get path parameters (for /users/:id pattern)
  const pathParts = url.pathname.split("/").filter(Boolean);
  if (pathParts.length >= 2 && pathParts[0] === "users") {
    params.id = pathParts[1] || "";
  }
  
  return params;
}

/**
 * Start the server with automatic port iteration
 * If the desired port is in use, automatically tries the next port
 * @param startPort - The initial port to try (default: 3434)
 * @param maxAttempts - Maximum number of ports to try (default: 10)
 * @returns Promise<Server> - The running server instance
 */
async function startServer(startPort: number = 3434, maxAttempts: number = 10) {
  let currentPort = startPort;
  let attempts = 0;

  while (attempts < maxAttempts) {
    try {
      const server = serve({
        port: currentPort,
        async fetch(request) {
          const url = new URL(request.url);
          const method = request.method;
    
    // Handle CORS preflight
    if (method === "OPTIONS") {
      return addCORS(new Response(null, { status: 200 }));
    }
    
    // Health check endpoint
    if (url.pathname === "/health" && method === "GET") {
      return sendJSON({ status: "ok", timestamp: new Date().toISOString() });
    }
    
    // Get all users
    if (url.pathname === "/users" && method === "GET") {
      return sendJSON({ 
        users,
        count: users.length,
      });
    }
    
    // Get user by ID
    if (url.pathname.startsWith("/users/") && method === "GET") {
      const params = getParams(request);
      const userId = parseInt(params.id || "");
      
      if (isNaN(userId)) {
        return sendJSON({ error: "Invalid user ID" }, 400);
      }
      
      const user = users.find(u => u.id === userId);
      if (!user) {
        return sendJSON({ error: "User not found" }, 404);
      }
      
      return sendJSON({ user });
    }
    
    // Create new user
    if (url.pathname === "/users" && method === "POST") {
      return (async () => {
        const body = await parseBody<CreateUserData>(request);
        
        if (!body) {
          return sendJSON({ error: "Invalid JSON body" }, 400);
        }
        
        if (!body.name || !body.email) {
          return sendJSON({ error: "Name and email are required" }, 400);
        }
        
        // Check if email already exists
        if (users.some(u => u.email === body.email)) {
          return sendJSON({ error: "Email already exists" }, 409);
        }
        
        const newUser: User = {
          id: nextUserId++,
          name: body.name,
          email: body.email,
          createdAt: new Date().toISOString(),
        };
        
        users.push(newUser);
        
        return sendJSON({ user: newUser }, 201);
      })();
    }
    
    // Update user
    if (url.pathname.startsWith("/users/") && method === "PUT") {
      return (async () => {
        const params = getParams(request);
        const userId = parseInt(params.id || "");
        
        if (isNaN(userId)) {
          return sendJSON({ error: "Invalid user ID" }, 400);
        }
        
        const userIndex = users.findIndex(u => u.id === userId);
        if (userIndex === -1) {
          return sendJSON({ error: "User not found" }, 404);
        }
        
        const body = await parseBody<Partial<CreateUserData>>(request);
        
        if (!body) {
          return sendJSON({ error: "Invalid JSON body" }, 400);
        }
        
        // Update user fields
        if (body.name) {
          users[userIndex]!.name = body.name;
        }
        if (body.email) {
          // Check if new email already exists (excluding current user)
          if (users.some(u => u.email === body.email && u.id !== userId)) {
            return sendJSON({ error: "Email already exists" }, 409);
          }
          users[userIndex]!.email = body.email;
        }
        
        return sendJSON({ user: users[userIndex]! });
      })();
    }
    
    // Delete user
    if (url.pathname.startsWith("/users/") && method === "DELETE") {
      const params = getParams(request);
      const userId = parseInt(params.id || "");
      
      if (isNaN(userId)) {
        return sendJSON({ error: "Invalid user ID" }, 400);
      }
      
      const userIndex = users.findIndex(u => u.id === userId);
      if (userIndex === -1) {
        return sendJSON({ error: "User not found" }, 404);
      }
      
      const deletedUser = users.splice(userIndex, 1)[0];
      
      return sendJSON({ 
        message: "User deleted successfully",
        user: deletedUser 
      });
    }
    
    // API documentation endpoint
    if (url.pathname === "/" && method === "GET") {
      return sendJSON({
        title: "Bun REST API Starter with TQL",
        version: "1.0.0",
        endpoints: {
          "GET /health": "Health check",
          "GET /users": "Get all users",
          "GET /users/:id": "Get user by ID",
          "POST /users": "Create new user (requires: name, email)",
          "PUT /users/:id": "Update user (optional: name, email)",
          "DELETE /users/:id": "Delete user",
          "GET /tql/facts": "Get all TQL facts",
          "GET /tql/facts/:entityId": "Get TQL facts by entity",
          "GET /tql/stats": "Get TQL store statistics",
          "GET /tql/popular": "Get popular posts (TQL query example)",
          "GET /tql/query": "Execute TQL query (requires: attribute and value parameters)",
          "POST /tql/ingest": "Ingest JSON data into TQL",
          "DELETE /tql/clear": "Clear all TQL data",
        },
        examples: {
          createUser: {
            method: "POST",
            url: "/users",
            body: {
              name: "New User",
              email: "newuser@example.com"
            }
          },
          updateUser: {
            method: "PUT", 
            url: "/users/1",
            body: {
              name: "Updated Name"
            }
          },
          tqlQuery: {
            method: "GET",
            url: "/tql/query?attribute=title&value=Hello TQL"
          },
          tqlStats: {
            method: "GET",
            url: "/tql/stats"
          },
          tqlPopular: {
            method: "GET",
            url: "/tql/popular"
          },
          tqlIngest: {
            method: "POST",
            url: "/tql/ingest",
            body: {
              entityId: "data:1",
              data: {
                title: "Sample Post",
                views: 100,
                tags: ["demo", "test"]
              },
              entityType: "post"
            }
          }
        }
      });
    }
    
    // TQL - Get all facts
    if (url.pathname === "/tql/facts" && method === "GET") {
      return sendJSON({ 
        facts: tqlService.getAllFacts(),
        count: tqlService.getAllFacts().length
      });
    }
    
    // TQL - Get facts by entity
    if (url.pathname.startsWith("/tql/facts/") && method === "GET") {
      const pathParts = url.pathname.split("/").filter(Boolean);
      const entityId = pathParts[2];
      
      if (!entityId) {
        return sendJSON({ error: "Entity ID required" }, 400);
      }
      
      return sendJSON({ 
        facts: tqlService.getFactsByEntity(entityId),
        entityId,
        count: tqlService.getFactsByEntity(entityId).length
      });
    }
    
    // TQL - Get store stats
    if (url.pathname === "/tql/stats" && method === "GET") {
      return sendJSON(tqlService.getStats());
    }
    
    // TQL - Get popular posts
    if (url.pathname === "/tql/popular" && method === "GET") {
      const result = await tqlService.getPopularPosts();
      return sendJSON(result, result.success ? 200 : 400);
    }
    
    // TQL - Execute query
    if (url.pathname === "/tql/query" && method === "GET") {
      const attribute = url.searchParams.get("attribute");
      const value = url.searchParams.get("value");
      
      if (!attribute || !value) {
        return sendJSON({ error: "Parameters 'attribute' and 'value' required" }, 400);
      }
      
      const result = await tqlService.queryByAttribute(attribute, value);
      return sendJSON(result, result.success ? 200 : 400);
    }
    
    // TQL - Ingest data
    if (url.pathname === "/tql/ingest" && method === "POST") {
      return (async () => {
        const body = await parseBody<any>(request);
        
        if (!body) {
          return sendJSON({ error: "Invalid JSON body" }, 400);
        }
        
        if (!body.entityId || !body.data) {
          return sendJSON({ error: "entityId and data are required" }, 400);
        }
        
        const result = tqlService.ingestData(body.entityId, body.data, body.entityType);
        return sendJSON(result, 201);
      })();
    }
    
    // TQL - Clear all data
    if (url.pathname === "/tql/clear" && method === "DELETE") {
      const result = tqlService.clear();
      return sendJSON(result);
    }
    
    // 404 for unknown routes
    return sendJSON({ 
      error: "Route not found",
      availableRoutes: [
        "GET /",
        "GET /health", 
        "GET /users",
        "GET /users/:id",
        "POST /users",
        "PUT /users/:id",
        "DELETE /users/:id",
        "GET /tql/facts",
        "GET /tql/facts/:entityId",
        "GET /tql/stats",
        "GET /tql/popular",
        "GET /tql/query",
        "POST /tql/ingest",
        "DELETE /tql/clear"
      ]
    }, 404);
        },
      });

      // Successfully started server
      console.log(`🚀 Server running at http://localhost:${server.port}`);
      console.log(`📚 API documentation available at http://localhost:${server.port}/`);
      console.log(`💚 Health check at http://localhost:${server.port}/health`);
      
      if (currentPort !== startPort) {
        console.log(`⚠️  Note: Port ${startPort} was in use, using port ${currentPort} instead`);
      }
      
      return server;
    } catch (error: any) {
      if (error?.code === "EADDRINUSE") {
        console.log(`⚠️  Port ${currentPort} is in use, trying ${currentPort + 1}...`);
        currentPort++;
        attempts++;
      } else {
        throw error;
      }
    }
  }

  throw new Error(`Failed to start server after ${maxAttempts} attempts. Ports ${startPort}-${startPort + maxAttempts - 1} are all in use.`);
}

// Start the server
startServer().catch(console.error);