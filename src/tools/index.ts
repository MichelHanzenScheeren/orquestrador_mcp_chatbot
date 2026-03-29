import { z } from 'zod';
import { getCurrency, getCEP } from '../services/http.js';
import { ConversationDB } from '../db/conversations.js';

const db = new ConversationDB();

/**
 * Tool: Cotação de moedas
 */
export const currencyTool = {
  name: 'get_currency',
  description: 'Consulta cotações de moedas em tempo real via AwesomeAPI. Exemplos de pares: USD-BRL, EUR-BRL, BTC-BRL.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      pairs: {
        type: 'array' as const,
        items: { type: 'string' as const },
        description: 'Lista de pares de moedas (ex: ["USD-BRL", "EUR-BRL"])'
      }
    },
    required: ['pairs']
  },
  handler: async (args: { pairs: string[] }) => {
    const schema = z.object({
      pairs: z.array(z.string().regex(/^[A-Za-z]+-[A-Za-z]+$/, 'Par deve ter formato MOEDA-MOEDA')).min(1)
    });

    const validated = schema.parse(args);
    const data = await getCurrency(validated.pairs);

    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(data, null, 2)
        }
      ]
    };
  }
};

/**
 * Tool: Consulta de CEP
 */
export const cepTool = {
  name: 'get_cep',
  description: 'Consulta informações de endereço a partir de um CEP brasileiro',
  inputSchema: {
    type: 'object' as const,
    properties: {
      cep: {
        type: 'string' as const,
        description: 'CEP brasileiro (8 dígitos, com ou sem formatação)'
      }
    },
    required: ['cep']
  },
  handler: async (args: { cep: string }) => {
    const cepSchema = z.object({
      cep: z.string().regex(/^\d{5}-?\d{3}$/, 'CEP deve ter formato válido (XXXXX-XXX ou XXXXXXXX)')
    });
    
    const validated = cepSchema.parse(args);
    const cepData = await getCEP(validated.cep);
    
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(cepData, null, 2)
        }
      ]
    };
  }
};

/**
 * Tool: Criar conversa
 */
export const createConversationTool = {
  name: 'create_conversation',
  description: 'Salva uma nova conversa do chatbot no banco de dados',
  inputSchema: {
    type: 'object' as const,
    properties: {
      user_id: {
        type: 'string' as const,
        description: 'ID do usuário'
      },
      message: {
        type: 'string' as const,
        description: 'Mensagem do usuário'
      },
      response: {
        type: 'string' as const,
        description: 'Resposta do chatbot'
      }
    },
    required: ['user_id', 'message', 'response']
  },
  handler: async (args: { user_id: string; message: string; response: string }) => {
    const schema = z.object({
      user_id: z.string().min(1),
      message: z.string().min(1),
      response: z.string().min(1)
    });
    
    const validated = schema.parse(args);
    const conversation = db.create(validated);
    
    return {
      content: [
        {
          type: 'text' as const,
          text: `Conversa criada com sucesso: ${JSON.stringify(conversation, null, 2)}`
        }
      ]
    };
  }
};

/**
 * Tool: Listar conversas de um usuário
 */
export const listUserConversationsTool = {
  name: 'list_user_conversations',
  description: 'Lista as conversas de um usuário específico',
  inputSchema: {
    type: 'object' as const,
    properties: {
      user_id: {
        type: 'string' as const,
        description: 'ID do usuário'
      },
      limit: {
        type: 'number' as const,
        description: 'Número máximo de conversas a retornar (padrão: 50)',
        default: 50
      }
    },
    required: ['user_id']
  },
  handler: async (args: { user_id: string; limit?: number }) => {
    const schema = z.object({
      user_id: z.string().min(1),
      limit: z.number().positive().optional().default(50)
    });
    
    const validated = schema.parse(args);
    const conversations = db.listByUser(validated.user_id, validated.limit);
    
    return {
      content: [
        {
          type: 'text' as const,
          text: `Encontradas ${conversations.length} conversas:\n${JSON.stringify(conversations, null, 2)}`
        }
      ]
    };
  }
};

/**
 * Tool: Buscar conversa por ID
 */
export const getConversationTool = {
  name: 'get_conversation',
  description: 'Busca uma conversa específica por ID',
  inputSchema: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'number' as const,
        description: 'ID da conversa'
      }
    },
    required: ['id']
  },
  handler: async (args: { id: number }) => {
    const schema = z.object({
      id: z.number().positive()
    });
    
    const validated = schema.parse(args);
    const conversation = db.getById(validated.id);
    
    if (!conversation) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Conversa com ID ${validated.id} não encontrada`
          }
        ],
        isError: true
      };
    }
    
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(conversation, null, 2)
        }
      ]
    };
  }
};

/**
 * Tool: Atualizar conversa
 */
export const updateConversationTool = {
  name: 'update_conversation',
  description: 'Atualiza uma conversa existente',
  inputSchema: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'number' as const,
        description: 'ID da conversa'
      },
      message: {
        type: 'string' as const,
        description: 'Nova mensagem (opcional)'
      },
      response: {
        type: 'string' as const,
        description: 'Nova resposta (opcional)'
      }
    },
    required: ['id']
  },
  handler: async (args: { id: number; message?: string; response?: string }) => {
    const schema = z.object({
      id: z.number().positive(),
      message: z.string().min(1).optional(),
      response: z.string().min(1).optional()
    });
    
    const validated = schema.parse(args);
    const { id, ...updates } = validated;
    
    const conversation = db.update(id, updates);
    
    if (!conversation) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Conversa com ID ${id} não encontrada`
          }
        ],
        isError: true
      };
    }
    
    return {
      content: [
        {
          type: 'text' as const,
          text: `Conversa atualizada: ${JSON.stringify(conversation, null, 2)}`
        }
      ]
    };
  }
};

/**
 * Tool: Deletar conversa
 */
export const deleteConversationTool = {
  name: 'delete_conversation',
  description: 'Deleta uma conversa do banco de dados',
  inputSchema: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'number' as const,
        description: 'ID da conversa a ser deletada'
      }
    },
    required: ['id']
  },
  handler: async (args: { id: number }) => {
    const schema = z.object({
      id: z.number().positive()
    });
    
    const validated = schema.parse(args);
    const deleted = db.delete(validated.id);
    
    if (!deleted) {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Conversa com ID ${validated.id} não encontrada`
          }
        ],
        isError: true
      };
    }
    
    return {
      content: [
        {
          type: 'text' as const,
          text: `Conversa ${validated.id} deletada com sucesso`
        }
      ]
    };
  }
};

/**
 * Tool: Buscar conversas
 */
export const searchConversationsTool = {
  name: 'search_conversations',
  description: 'Busca conversas que contenham um texto específico',
  inputSchema: {
    type: 'object' as const,
    properties: {
      query: {
        type: 'string' as const,
        description: 'Texto a buscar nas mensagens e respostas'
      },
      limit: {
        type: 'number' as const,
        description: 'Número máximo de resultados (padrão: 50)',
        default: 50
      }
    },
    required: ['query']
  },
  handler: async (args: { query: string; limit?: number }) => {
    const schema = z.object({
      query: z.string().min(1),
      limit: z.number().positive().optional().default(50)
    });
    
    const validated = schema.parse(args);
    const conversations = db.search(validated.query, validated.limit);
    
    return {
      content: [
        {
          type: 'text' as const,
          text: `Encontradas ${conversations.length} conversas contendo "${validated.query}":\n${JSON.stringify(conversations, null, 2)}`
        }
      ]
    };
  }
};

// Lista de todas as tools disponíveis
export const allTools = [
  currencyTool,
  cepTool,
  createConversationTool,
  listUserConversationsTool,
  getConversationTool,
  updateConversationTool,
  deleteConversationTool,
  searchConversationsTool
];
