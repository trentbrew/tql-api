# Bun REST API Starter

A complete REST API starter built with Bun's built-in HTTP server. This project demonstrates best practices for building scalable APIs with TypeScript.

## Features

- ✅ **TypeScript Support** - Full type safety with TypeScript
- ✅ **CORS Enabled** - Cross-origin requests supported
- ✅ **RESTful Routes** - Complete CRUD operations
- ✅ **Error Handling** - Proper HTTP status codes and error messages
- ✅ **JSON Parsing** - Automatic request body parsing
- ✅ **API Documentation** - Built-in endpoint documentation
- ✅ **Health Check** - Monitoring endpoint
- ✅ **In-memory Storage** - Simple data persistence (replace with database in production)

## Quick Start

```bash
# Install dependencies (if needed)
bun install

# Start the server
bun start

# Development mode with hot reload
bun dev

# Run API tests
bun test:api

# Build for production
bun run build
```

The server will start on `http://localhost:3434`

## API Endpoints

### Base URL: `http://localhost:3434`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API documentation |
| GET | `/health` | Health check |
| GET | `/users` | Get all users |
| GET | `/users/:id` | Get user by ID |
| POST | `/users` | Create new user |
| PUT | `/users/:id` | Update user |
| DELETE | `/users/:id` | Delete user |

## Usage Examples

### Get API Documentation
```bash
curl http://localhost:3434/
```

### Health Check
```bash
curl http://localhost:3434/health
```

### Get All Users
```bash
curl http://localhost:3434/users
```

### Get User by ID
```bash
curl http://localhost:3434/users/1
```

### Create New User
```bash
curl -X POST http://localhost:3434/users \
  -H "Content-Type: application/json" \
  -d '{"name": "Alice Johnson", "email": "alice@example.com"}'
```

### Update User
```bash
curl -X PUT http://localhost:3434/users/1 \
  -H "Content-Type: application/json" \
  -d '{"name": "Updated Name"}'
```

### Delete User
```bash
curl -X DELETE http://localhost:3434/users/1
```

## Response Format

### Success Response
```json
{
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2023-12-07T10:30:00.000Z"
  }
}
```

### Error Response
```json
{
  "error": "User not found"
}
```

## Data Model

### User
```typescript
interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}
```

### Create User Request
```typescript
interface CreateUserData {
  name: string;
  email: string;
}
```

## Development

### Project Structure
```
server/
├── index.ts          # Main server file
├── package.json      # Project configuration
├── tsconfig.json     # TypeScript configuration
├── bun.lock          # Dependency lock file
└── README.md         # This file
```

### TypeScript Configuration
The project uses strict TypeScript settings for better type safety:
- Strict mode enabled
- ESNext target for modern JavaScript features
- No implicit any types
- Proper module resolution

### Adding New Routes

1. Define your data interfaces
2. Add route handler in the `fetch` function
3. Use helper functions for consistent responses

```typescript
// Example new route
if (url.pathname === "/posts" && method === "GET") {
  return sendJSON({ posts: [] });
}
```

### Error Handling Best Practices

- Use appropriate HTTP status codes
- Return consistent error format
- Validate input data
- Handle async errors properly

## Production Considerations

This starter uses in-memory storage for simplicity. For production, consider:

- **Database**: Replace the in-memory array with a proper database (PostgreSQL, MongoDB, etc.)
- **Authentication**: Add JWT or session-based authentication
- **Rate Limiting**: Implement rate limiting to prevent abuse
- **Logging**: Add structured logging for monitoring
- **Environment Variables**: Use environment variables for configuration
- **Validation**: Add request validation with schemas

## Environment Variables

Create a `.env` file for configuration:

```env
PORT=3000
NODE_ENV=development
```

## Deployment

### Build for Production
```bash
bun build index.ts --outdir ./dist
```

### Run in Production
```bash
bun run dist/index.js
```

## Testing with Different HTTP Clients

### JavaScript/TypeScript
```typescript
const response = await fetch('http://localhost:3434/users');
const data = await response.json();
console.log(data);
```

### Python
```python
import requests

response = requests.get('http://localhost:3434/users')
print(response.json())
```

### Postman
Import the collection or manually configure requests with:
- Method: GET/POST/PUT/DELETE
- URL: `http://localhost:3434/users` (or other endpoints)
- Headers: `Content-Type: application/json`
- Body: JSON payload for POST/PUT requests

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this in your own projects!
