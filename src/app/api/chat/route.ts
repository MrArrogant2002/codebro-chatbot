import { NextRequest, NextResponse } from 'next/server';
import { RateLimiter } from '@/lib/rate-limiter';
import { chatMessageSchema, sanitizeInput, validateMessage } from '@/lib/validation';
// Import the JavaScript AI model module
const aiModel = require('@/lib/ai-model.js');

// Security headers
function getSecurityHeaders() {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';",
  };
}

// Get client IP for rate limiting
function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIP) {
    return realIP.trim();
  }
  
  // Fallback for development
  return 'unknown';
}

export async function POST(request: NextRequest) {
  try {
    // Get client IP for rate limiting
    const clientIP = getClientIP(request);
    
    // Check rate limit
    if (!RateLimiter.isAllowed(clientIP)) {
      return NextResponse.json(
        { 
          error: 'Too many requests. Please wait before sending another message.',
          remainingRequests: RateLimiter.getRemainingRequests(clientIP)
        },
        { 
          status: 429,
          headers: {
            ...getSecurityHeaders(),
            'Retry-After': '60'
          }
        }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    
    // Validate input schema
    const validation = chatMessageSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid input format', details: validation.error.issues },
        { status: 400, headers: getSecurityHeaders() }
      );
    }

    const { message, conversationHistory } = validation.data;
    
    // Additional message validation
    const messageValidation = validateMessage(message);
    if (!messageValidation.isValid) {
      return NextResponse.json(
        { error: messageValidation.error },
        { status: 400, headers: getSecurityHeaders() }
      );
    }

    // Sanitize the message
    const sanitizedMessage = sanitizeInput(message);

    // Create messages array for the AI model
    const messages = [
      { role: 'system', content: 'You are CodeBro, a helpful AI assistant that helps with coding and general questions. Keep responses concise and friendly.' },
      ...conversationHistory,
      { role: 'user', content: sanitizedMessage }
    ];

    // Use the JavaScript AI model
    const aiResponse = await aiModel.generateResponse(messages, {
      maxTokens: 150,
      temperature: 0.7
    });

    const response = {
      response: aiResponse,
      remainingRequests: RateLimiter.getRemainingRequests(clientIP)
    };

    return NextResponse.json(response, {
      status: 200,
      headers: getSecurityHeaders()
    });

  } catch (error) {
    console.error('Chat API Error:', error);
    
    // Get client IP for fallback response
    const clientIP = getClientIP(request);
    
    // Use fallback response from JavaScript module
    const fallbackResponse = aiModel.getFallbackResponse('Help me with coding');
    
    const response = {
      response: fallbackResponse,
      remainingRequests: RateLimiter.getRemainingRequests(clientIP)
    };

    return NextResponse.json(response, {
      status: 200,
      headers: getSecurityHeaders()
    });
  }
}

// Handle unsupported HTTP methods
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST.' },
    { 
      status: 405,
      headers: {
        ...getSecurityHeaders(),
        'Allow': 'POST'
      }
    }
  );
}