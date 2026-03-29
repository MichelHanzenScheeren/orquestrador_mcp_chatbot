import Database from 'better-sqlite3';
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';

export interface Conversation {
  id?: number;
  user_id: string;
  message: string;
  response: string;
  timestamp?: string;
}

export class ConversationDB {
  private db: Database.Database;

  constructor(dbPath?: string) {
    const defaultPath = join(process.cwd(), 'database');
    
    // Garante que o diretório existe
    if (!existsSync(defaultPath)) {
      mkdirSync(defaultPath, { recursive: true });
    }

    const path = dbPath || join(defaultPath, 'conversations.db');
    this.db = new Database(path);
    this.initialize();
  }

  private initialize(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        message TEXT NOT NULL,
        response TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Criar índice para melhorar performance de consultas por user_id
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_user_id ON conversations(user_id)
    `);
  }

  /**
   * Cria uma nova conversa
   */
  create(conversation: Omit<Conversation, 'id' | 'timestamp'>): Conversation {
    const stmt = this.db.prepare(`
      INSERT INTO conversations (user_id, message, response)
      VALUES (?, ?, ?)
    `);

    const result = stmt.run(conversation.user_id, conversation.message, conversation.response);
    
    return this.getById(result.lastInsertRowid as number)!;
  }

  /**
   * Busca conversa por ID
   */
  getById(id: number): Conversation | undefined {
    const stmt = this.db.prepare('SELECT * FROM conversations WHERE id = ?');
    return stmt.get(id) as Conversation | undefined;
  }

  /**
   * Lista todas as conversas de um usuário
   */
  listByUser(userId: string, limit: number = 50): Conversation[] {
    const stmt = this.db.prepare(`
      SELECT * FROM conversations 
      WHERE user_id = ? 
      ORDER BY timestamp DESC 
      LIMIT ?
    `);
    return stmt.all(userId, limit) as Conversation[];
  }

  /**
   * Lista todas as conversas (com limite)
   */
  listAll(limit: number = 100): Conversation[] {
    const stmt = this.db.prepare(`
      SELECT * FROM conversations 
      ORDER BY timestamp DESC 
      LIMIT ?
    `);
    return stmt.all(limit) as Conversation[];
  }

  /**
   * Atualiza uma conversa
   */
  update(id: number, updates: Partial<Omit<Conversation, 'id' | 'timestamp'>>): Conversation | undefined {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.user_id) {
      fields.push('user_id = ?');
      values.push(updates.user_id);
    }
    if (updates.message) {
      fields.push('message = ?');
      values.push(updates.message);
    }
    if (updates.response) {
      fields.push('response = ?');
      values.push(updates.response);
    }

    if (fields.length === 0) {
      return this.getById(id);
    }

    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE conversations 
      SET ${fields.join(', ')} 
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getById(id);
  }

  /**
   * Deleta uma conversa
   */
  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM conversations WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  /**
   * Busca conversas por texto
   */
  search(query: string, limit: number = 50): Conversation[] {
    const stmt = this.db.prepare(`
      SELECT * FROM conversations 
      WHERE message LIKE ? OR response LIKE ?
      ORDER BY timestamp DESC 
      LIMIT ?
    `);
    const searchPattern = `%${query}%`;
    return stmt.all(searchPattern, searchPattern, limit) as Conversation[];
  }

  /**
   * Fecha a conexão com o banco de dados
   */
  close(): void {
    this.db.close();
  }
}
