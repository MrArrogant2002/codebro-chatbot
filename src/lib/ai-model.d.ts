// Type definitions for ai-model.js

export interface ChatMessage {
  role: string;
  content: string;
}

export interface GenerationOptions {
  maxTokens?: number;
  temperature?: number;
}

export interface AIModelModule {
  /**
   * Initialize the Hugging Face model
   * @returns Promise that resolves to the initialized model pipeline
   */
  initializeModel(): Promise<any>;

  /**
   * Generate a response using the AI model
   * @param messages - Array of chat messages
   * @param options - Generation options
   * @returns Promise that resolves to the generated response
   */
  generateResponse(
    messages: ChatMessage[],
    options?: GenerationOptions
  ): Promise<string>;

  /**
   * Get a fallback response when the AI model fails
   * @param userMessage - The user's message
   * @returns Fallback response string
   */
  getFallbackResponse(userMessage: string): string;
}

declare const aiModel: AIModelModule;
export default aiModel;