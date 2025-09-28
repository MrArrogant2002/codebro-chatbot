import { z } from 'zod';

// Input validation schemas
export const chatMessageSchema = z.object({
  message: z.string()
    .min(1, 'Message cannot be empty')
    .max(1000, 'Message too long (max 1000 characters)')
    .trim(),
  conversationHistory: z.array(z.object({
    role: z.enum(['system', 'user', 'assistant']),
    content: z.string().max(2000)
  })).max(20, 'Conversation history too long') // Limit to last 20 messages
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

// Sanitize HTML and prevent XSS
export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, '') // Remove < and > to prevent HTML injection
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

// Validate message content
export function validateMessage(message: string): { isValid: boolean; error?: string } {
  if (!message || message.trim().length === 0) {
    return { isValid: false, error: 'Message cannot be empty' };
  }
  
  if (message.length > 1000) {
    return { isValid: false, error: 'Message too long (max 1000 characters)' };
  }

  // Check for potential spam patterns
  const spamPatterns = [
    /(.)\1{10,}/, // Repeated characters
    /https?:\/\/[^\s]+/gi, // URLs (optional: remove if you want to allow URLs)
  ];

  for (const pattern of spamPatterns) {
    if (pattern.test(message)) {
      return { isValid: false, error: 'Message contains invalid content' };
    }
  }

  return { isValid: true };
}