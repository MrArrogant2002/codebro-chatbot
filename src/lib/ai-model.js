const { pipeline } = require('@huggingface/transformers');

// Global variable to store the model instance
let generator = null;
let isInitializing = false;

/**
 * Initialize the Hugging Face model
 * @returns {Promise<any>} The initialized model pipeline
 */
async function initializeModel() {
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
      progress_callback: (data) => {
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

/**
 * Generate a response using the AI model
 * @param {Array<{role: string, content: string}>} messages - Chat messages
 * @param {Object} options - Generation options
 * @param {number} options.maxTokens - Maximum tokens to generate
 * @param {number} options.temperature - Temperature for generation
 * @returns {Promise<string>} Generated response
 */
async function generateResponse(messages, options = {}) {
  try {
    // Add timeout for model initialization (80 seconds for original model)
    const initTimeout = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Model initialization timeout')), 80000)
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
      console.log('Chat format failed, trying simple prompt:', chatError.message);
      
      // Fallback: Simple prompt for older models like GPT-2
      const prompt = `User: ${userMessage}\nAssistant:`;
      output = await model(prompt, {
        max_new_tokens: Math.min(options.maxTokens || 128, 150),
        temperature: Math.max(0.1, Math.min(options.temperature || 0.7, 0.8)),
        do_sample: true,
        top_p: 0.9,
        repetition_penalty: 1.1,
        pad_token_id: 50256,
      });
    }
    
    // Extract response text
    let responseText = '';
    console.log('Raw AI output:', JSON.stringify(output, null, 2));
    
    if (Array.isArray(output) && output.length > 0) {
      if (typeof output[0] === 'string') {
        responseText = output[0];
      } else if (output[0].generated_text) {
        // Handle the complex nested structure from SmolLM2
        const generatedText = output[0].generated_text;
        
        if (Array.isArray(generatedText)) {
          // Find the last assistant message in the conversation
          for (let i = generatedText.length - 1; i >= 0; i--) {
            if (generatedText[i].role === 'assistant' && generatedText[i].content) {
              responseText = generatedText[i].content;
              break;
            }
          }
        } else if (typeof generatedText === 'string') {
          responseText = generatedText;
        } else {
          responseText = String(generatedText);
        }
      } else if (output[0].content) {
        responseText = output[0].content;
      } else {
        // Fallback: try to extract any text content
        responseText = JSON.stringify(output[0]);
      }
    } else if (typeof output === 'string') {
      responseText = output;
    } else {
      // Fallback: convert to string
      responseText = String(output);
    }
    
    // Ensure responseText is a string
    if (typeof responseText !== 'string') {
      responseText = String(responseText);
    }
    
    console.log('Extracted responseText:', responseText);
    
    // Clean up the response only if it's a valid string
    if (responseText && typeof responseText === 'string') {
      if (responseText.includes('User:')) {
        const assistantIndex = responseText.lastIndexOf('Assistant:');
        if (assistantIndex !== -1) {
          responseText = responseText.substring(assistantIndex + 'Assistant:'.length).trim();
        }
      }
      
      // Remove any unwanted prefixes/suffixes
      responseText = responseText
        .replace(/^(Assistant:|AI:|Bot:)/i, '')
        .replace(/User:.*$/s, '')
        .trim();
    }
    
    if (!responseText) {
      throw new Error('Empty response generated');
    }
    
    // Limit response length
    if (responseText.length > 500) {
      responseText = responseText.substring(0, 500) + '...';
    }
    
    return responseText;
    
  } catch (error) {
    console.error('Error generating response:', error);
    throw error;
  }
}

/**
 * Get a fallback response when the AI model fails
 * @param {string} userMessage - The user's message
 * @returns {string} Fallback response
 */
function getFallbackResponse(userMessage) {
  const responses = [
    "I'm CodeBro, your coding assistant! I can help you with programming questions, explain concepts, and provide code examples.",
    "As CodeBro, I'm here to help with your coding journey. What programming topic would you like to explore?",
    "Hey there! I'm CodeBro, ready to assist with coding questions, debugging, and programming best practices.",
    "I'm CodeBro, your friendly coding companion. Ask me about any programming language or development concept!",
    "Welcome to CodeBro! I can help you learn programming, solve coding problems, and understand development concepts."
  ];
  
  if (userMessage.toLowerCase().includes('hello') || userMessage.toLowerCase().includes('hi')) {
    return "Hello! I'm CodeBro, your coding assistant. How can I help you with programming today?";
  }
  
  if (userMessage.toLowerCase().includes('help')) {
    return "I'm CodeBro, and I can help you with:\n• Programming concepts and syntax\n• Code examples and best practices\n• Debugging and problem-solving\n• Learning new languages and frameworks\n\nWhat coding topic interests you?";
  }
  
  return responses[Math.floor(Math.random() * responses.length)];
}

module.exports = {
  initializeModel,
  generateResponse,
  getFallbackResponse
};