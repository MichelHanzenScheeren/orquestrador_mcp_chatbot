#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { allTools } from './tools/index.js';

/**
 * Servidor MCP principal
 */
class ChatbotMCPServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'orquestrador_mcp_chatbot',
        version: '1.0.0'
      },
      {
        capabilities: {
          tools: {}
        }
      }
    );

    this.setupHandlers();
    this.setupErrorHandling();
  }

  private setupHandlers(): void {
    // Handler para listar tools disponíveis
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: allTools.map(tool => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema
        }))
      };
    });

    // Handler para executar tools
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const toolName = request.params.name;
      const tool = allTools.find(t => t.name === toolName);

      if (!tool) {
        throw new Error(`Tool não encontrada: ${toolName}`);
      }

      try {
        const result = await tool.handler(request.params.arguments as any);
        return result;
      } catch (error) {
        if (error instanceof Error) {
          return {
            content: [
              {
                type: 'text' as const,
                text: `Erro ao executar tool: ${error.message}`
              }
            ],
            isError: true
          };
        }
        throw error;
      }
    });
  }

  private setupErrorHandling(): void {
    this.server.onerror = (error) => {
      console.error('[MCP Error]', error);
    };

    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    
    console.error('orquestrador_mcp_chatbot rodando em stdio');
    console.error('Aguardando conexões...');
  }
}

// Inicializar servidor
const server = new ChatbotMCPServer();
server.run().catch((error) => {
  console.error('Erro fatal ao iniciar servidor:', error);
  process.exit(1);
});
