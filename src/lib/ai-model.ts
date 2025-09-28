import { pipeline } from '@huggingface/transformers';

// Global variable to store the model instance
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let generator: any = null;
let isInitializing = false;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function initializeModel(): Promise<any> {
  // Return existing instance if already loaded
  if (generator) {
    return generator;
  }

  // Prevent multiple initialization attempts
  if (isInitializing) {
    // Wait for initialization to complete
    while (isInitializing) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (generator) {
      return generator;
    }
  }

  try {
    isInitializing = true;
    console.log('Initializing Hugging Face model...');
    
    // Load only the original model with optimizations for faster loading
    const modelName = 'HuggingFaceTB/SmolLM2-135M-Instruct';
    
    console.log(`Loading original model: ${modelName}`);
    generator = await pipeline('text-generation', modelName, {
      dtype: 'fp16', // Use fp16 for faster loading and less memory
      device: 'cpu', // Force CPU usage
      progress_callback: (data: any) => {
        if (data.status === 'downloading') {
          console.log(`Downloading: ${Math.round(data.progress || 0)}%`);
        }
      }
    });
    console.log(`Successfully loaded original model: ${modelName}`);
    
    console.log('Model initialized successfully');
    return generator;
    
  } catch (error) {
    console.error('Failed to initialize model:', error);
    throw new Error('Model initialization failed');
  } finally {
    isInitializing = false;
  }
}

export async function generateResponse(
  messages: Array<{ role: string; content: string }>,
  options: { maxTokens?: number; temperature?: number } = {}
): Promise<string> {
  try {
    // Add timeout for model initialization (60 seconds for original model)
    const initTimeout = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Model initialization timeout')), 100000)
    );
    
    const modelPromise = initializeModel();
    const model = await Promise.race([modelPromise, initTimeout]);
    
    // Get the last user message for generation
    const userMessage = messages[messages.length - 1]?.content || '';
    
    // Try different approaches based on model capabilities
    let output;
    try {
      // First try: Chat format for newer models
      output = await model(messages, {
        max_new_tokens: Math.min(options.maxTokens || 128, 150),
        temperature: Math.max(0.1, Math.min(options.temperature || 0.7, 0.8)),
        do_sample: true,
        top_p: 0.9,
        repetition_penalty: 1.1,
        pad_token_id: 50256,
      });
    } catch (chatError) {
      console.log('Chat format failed, trying simple prompt:', chatError instanceof Error ? chatError.message : String(chatError));
      
      // Fallback: Simple prompt for older models like GPT-2
      const prompt = `Question: ${userMessage}\nAnswer:`;
      output = await model(prompt, {
        max_new_tokens: Math.min(options.maxTokens || 128, 100),
        temperature: 0.7,
        do_sample: true,
        top_p: 0.9,
        repetition_penalty: 1.1,
        pad_token_id: 50256,
      });
    }

    // Extract and validate the generated response
    const generatedText = output[0]?.generated_text;
    
    // Handle both chat format and simple text format
    let content = '';
    
    if (Array.isArray(generatedText)) {
      // Chat format response (array of messages)
      const lastMessage = generatedText[generatedText.length - 1];
      content = lastMessage?.content || '';
    } else if (typeof generatedText === 'string') {
      // Simple text format response
      if (generatedText.includes('Answer:')) {
        content = generatedText.split('Answer:')[1]?.trim() || '';
      } else if (generatedText.includes('Assistant:')) {
        content = generatedText.split('Assistant:')[1]?.trim() || '';
      } else {
        // Take the part after the original prompt
        const parts = generatedText.split(userMessage);
        content = parts.length > 1 ? parts[1].trim() : generatedText.trim();
      }
    }

    // Clean up the response
    content = content
      .split('\n')[0] // Take first line/sentence
      .trim()
      .replace(/^["']|["']$/g, '') // Remove quotes
      .replace(/^[.,:;!?]+|[.,:;!?]+$/g, ''); // Clean punctuation

    if (content.length === 0) {
      throw new Error('Empty response generated');
    }

    // Limit response length for better UX
    return content.length > 300 ? content.substring(0, 300) + '...' : content;
    
  } catch (error) {
    console.error('Error generating response:', error);
    
    // Fallback to a helpful response when model fails
    const userMessage = messages[messages.length - 1]?.content || '';
    
    // Simple rule-based fallback responses
    const fallbackResponse = generateFallbackResponse(userMessage);
    
    console.log('Using fallback response due to model error');
    return fallbackResponse;
  }
}

// Fallback response generator when AI model fails
function generateFallbackResponse(userMessage: string): string {
  const lowerMessage = userMessage.toLowerCase();
  
  // Programming-related responses
  if (lowerMessage.includes('javascript') || lowerMessage.includes('js')) {
    return "I'd be happy to help with JavaScript! While my AI model is currently experiencing issues, I can still assist with basic concepts. JavaScript is a versatile programming language used for web development, both frontend and backend.";
  }
  
  if (lowerMessage.includes('python')) {
    return "Python is a great choice for beginners and professionals alike! It's known for its readable syntax and vast ecosystem. While my AI model is temporarily unavailable, I can suggest checking out Python's official documentation or tutorials for specific questions.";
  }
  
  if (lowerMessage.includes('react') || lowerMessage.includes('next')) {
    return "React and Next.js are powerful tools for building modern web applications! Next.js provides great features like server-side rendering and API routes. While my AI model is currently being restored, I recommend checking the official documentation for detailed guidance.";
  }
  
  if (lowerMessage.includes('error') || lowerMessage.includes('bug') || lowerMessage.includes('debug')) {
    return "Debugging can be challenging! Some general tips: check your console for error messages, review your code for typos, and try breaking down complex problems into smaller parts. My AI model is currently experiencing issues, but these fundamentals often help resolve most coding problems.";
  }
  
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
    return "Hello! I'm CodeBro, your AI coding assistant. I'm currently running in fallback mode as my main AI model is experiencing technical difficulties. I can still provide basic programming guidance and suggestions!";
  }
  
  // General fallback
  return `I understand you're asking about: "${userMessage}". I'm currently experiencing some technical difficulties with my AI model, but I'm still here to help! While I work on resolving this issue, I recommend checking official documentation, Stack Overflow, or other coding resources for detailed assistance. Is there a specific programming concept I can help clarify?`;
}

// Cleanup function for graceful shutdown
export function cleanupModel(): void {
  if (generator) {
    console.log('Cleaning up model resources...');
    generator = null;
  }
}