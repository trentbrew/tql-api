import { EAVStore, jsonEntityFacts } from '../core/src/index.js';
import { QueryRunner } from '../core/src/query/index.js';

export class TQLService {
  private store: EAVStore;
  private queryRunner: QueryRunner;

  constructor() {
    this.store = new EAVStore();
    this.queryRunner = new QueryRunner(this.store);
  }

  // Ingest JSON data into TQL
  ingestData(entityId: string, data: any, entityType: string = 'entity') {
    const facts = jsonEntityFacts(entityId, data, entityType);
    this.store.addFacts(facts);
    return { 
      message: `Ingested ${facts.length} facts for ${entityId}`,
      factsCount: facts.length 
    };
  }

  // Query data using built-in query methods
  async getPopularPosts() {
    try {
      const results = await this.queryRunner.getPopularPosts();
      return { 
        success: true, 
        results: results.results,
        count: results.count,
        executionTime: results.executionTime
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Query failed' 
      };
    }
  }

  // Simple query by attribute value
  async queryByAttribute(attribute: string, value: any) {
    try {
      const facts = this.store.getFactsByAttribute(attribute);
      const filteredFacts = facts.filter(fact => fact.v === value);
      return { 
        success: true, 
        results: filteredFacts,
        count: filteredFacts.length
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Query failed' 
      };
    }
  }

  // Get all facts
  getAllFacts() {
    return this.store.getAllFacts();
  }

  // Get facts by entity
  getFactsByEntity(entityId: string) {
    return this.store.getFactsByEntity(entityId);
  }

  // Get facts by attribute
  getFactsByAttribute(attribute: string) {
    return this.store.getFactsByAttribute(attribute);
  }

  // Get store stats
  getStats() {
    return this.store.getStats();
  }

  // Clear all data
  clear() {
    this.store = new EAVStore();
    this.queryRunner = new QueryRunner(this.store);
    return { message: 'TQL store cleared' };
  }
}
