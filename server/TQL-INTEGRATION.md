# TQL Integration Guide

This guide shows how to integrate TQL (EAV Datalog Engine) into your Bun REST API server.

## Overview

TQL has been successfully integrated into the Bun server with the following features:

- **Schema-agnostic data ingestion** - Store any JSON as EAV facts
- **Query capabilities** - Retrieve data by attribute values
- **Store statistics** - Get insights about your data
- **REST API endpoints** - Full HTTP interface to TQL functionality

## Available Endpoints

### TQL Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/tql/facts` | Get all TQL facts |
| GET | `/tql/facts/:entityId` | Get TQL facts by entity |
| GET | `/tql/stats` | Get TQL store statistics |
| GET | `/tql/popular` | Get popular posts (example query) |
| GET | `/tql/query` | Query by attribute value |
| POST | `/tql/ingest` | Ingest JSON data into TQL |
| DELETE | `/tql/clear` | Clear all TQL data |

### Usage Examples

#### 1. Ingest JSON Data

```bash
curl -X POST http://localhost:3434/tql/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "entityId": "post:123",
    "data": {
      "id": 123,
      "title": "My Blog Post",
      "content": "This is amazing content",
      "views": 1500,
      "tags": ["tech", "programming"],
      "metadata": {
        "created": "2024-01-01",
        "author": "john_doe"
      }
    },
    "entityType": "post"
  }'
```

#### 2. Query by Attribute

```bash
# Find posts with specific title
curl "http://localhost:3434/tql/query?attribute=title&value=My%20Blog%20Post"

# Find all entities of type 'post'
curl "http://localhost:3434/tql/query?attribute=type&value=post"

# Find posts with specific view count
curl "http://localhost:3434/tql/query?attribute=views&value=1500"
```

#### 3. Get Store Statistics

```bash
curl http://localhost:3434/tql/stats
```

Response:
```json
{
  "totalFacts": 15,
  "totalLinks": 0,
  "uniqueEntities": 2,
  "uniqueAttributes": 10,
  "catalogEntries": 10
}
```

#### 4. Get All Facts

```bash
curl http://localhost:3434/tql/facts
```

#### 5. Get Facts by Entity

```bash
curl http://localhost:3434/tql/facts/post:123
```

#### 6. Clear Store

```bash
curl -X DELETE http://localhost:3434/tql/clear
```

## Data Model

### EAV Facts Structure

Data ingested into TQL is converted to Entity-Attribute-Value (EAV) facts:

```json
{
  "e": "post:123",        // Entity ID
  "a": "title",           // Attribute name
  "v": "My Blog Post"     // Attribute value
}
```

### Nested Object Handling

Nested JSON objects are flattened using dot notation:

```json
// Input:
{
  "metadata": {
    "created": "2024-01-01",
    "author": "john_doe"
  }
}

// Becomes facts:
[
  {"e": "post:123", "a": "metadata.created", "v": "2024-01-01"},
  {"e": "post:123", "a": "metadata.author", "v": "john_doe"}
]
```

### Array Handling

Arrays are converted to individual facts for each element:

```json
// Input:
{
  "tags": ["tech", "programming"]
}

// Becomes facts:
[
  {"e": "post:123", "a": "tags", "v": "tech"},
  {"e": "post:123", "a": "tags", "v": "programming"}
]
```

## Integration Architecture

### TQLService Class

The `TQLService` class provides a clean interface to TQL functionality:

```typescript
import { TQLService } from './tql-service.js';

const tqlService = new TQLService();

// Ingest data
const result = tqlService.ingestData('entity:1', jsonData, 'post');

// Query data
const facts = tqlService.getFactsByAttribute('title');

// Get statistics
const stats = tqlService.getStats();
```

### Key Components

1. **EAVStore** - Core storage for EAV facts
2. **QueryRunner** - Handles query execution and derived predicates
3. **jsonEntityFacts** - Converts JSON to EAV facts
4. **REST API Layer** - HTTP interface to TQL functionality

## Testing

Run the TQL integration tests:

```bash
bun run test:tql
```

This will test all TQL endpoints with sample data and verify the integration works correctly.

## Development

### Adding New Query Methods

To add new query capabilities, extend the `TQLService` class:

```typescript
// Add new method to TQLService
async getPostsByViews(minViews: number) {
  const allFacts = this.store.getAllFacts();
  const postIds = new Set();
  
  // Find posts with minimum views
  allFacts
    .filter(f => f.a === 'views' && typeof f.v === 'number' && f.v >= minViews)
    .forEach(f => postIds.add(f.e));
  
  // Return all facts for those posts
  return Array.from(postIds).flatMap(id => 
    this.store.getFactsByEntity(id)
  );
}
```

### Adding New Endpoints

Add new routes in `index.ts`:

```typescript
// TQL - Custom endpoint
if (url.pathname === "/tql/custom" && method === "GET") {
  const result = await tqlService.customMethod();
  return sendJSON(result);
}
```

## Production Considerations

### Performance

- TQL uses in-memory storage for fast access
- Consider implementing persistence for production
- Add indexes for frequently queried attributes

### Scaling

- For large datasets, consider:
  - Database backend instead of in-memory
  - Query result caching
  - Pagination for large result sets

### Security

- Add authentication/authorization for sensitive data
- Validate input data before ingestion
- Implement rate limiting for query endpoints

## Advanced Usage

### Complex Queries

While the current integration provides basic attribute queries, TQL supports more complex Datalog queries through the QueryRunner:

```typescript
// Example: Find popular posts with specific tags
const complexQuery = {
  goals: [
    { predicate: 'attr', terms: ['?P', 'type', 'post'] },
    { predicate: 'attr', terms: ['?P', 'views', '?Views'] },
    { predicate: 'gt', terms: ['?Views', 1000] },
    { predicate: 'attr', terms: ['?P', 'tags', 'tech'] }
  ],
  variables: new Set(['P', 'Views'])
};

const results = await tqlService.runComplexQuery(complexQuery);
```

### Derived Predicates

TQL supports derived predicates for complex relationships:

```typescript
// Add rules for derived predicates
evaluator.addRule({
  head: { predicate: 'popular', terms: ['?P', '?Likes'] },
  body: [
    { predicate: 'attr', terms: ['?P', 'type', 'post'] },
    { predicate: 'attr', terms: ['?P', 'reactions.likes', '?Likes'] },
    { predicate: 'gt', terms: ['?Likes', 500] }
  ]
});
```

## Troubleshooting

### Common Issues

1. **Import errors**: Ensure TQL dependencies are installed in both directories
2. **Async/await errors**: The fetch function must be marked as async
3. **Memory usage**: Monitor memory usage with large datasets

### Debug Mode

Enable debug logging by setting environment variable:

```bash
DEBUG=tql bun dev
```

## Next Steps

1. **Add persistence** - Integrate with a database for durable storage
2. **Enhanced queries** - Implement full EQL-S query language support
3. **Real-time updates** - Add WebSocket support for live data updates
4. **Analytics** - Built-in analytics and reporting features
5. **Multi-tenant** - Support for multiple isolated data stores

## Resources

- [TQL Documentation](../tql/docs/)
- [EAV Engine Guide](../tql/docs/EAV-README.md)
- [Query Examples](../tql/examples/)
- [API Testing](test-tql.ts)
