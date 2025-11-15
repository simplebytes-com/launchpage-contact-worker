/**
 * Launchpage Contact Form Worker
 * Handles form submissions from launchpage.xyz
 * - Validates honeypot field
 * - Stores submissions in Cloudflare KV
 * - Returns appropriate responses
 */

export default {
  async fetch(request, env, ctx) {
    // Handle CORS preflight requests
    if (request.method === 'OPTIONS') {
      return handleCORS(request, env);
    }

    // Only accept POST requests
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: {
          'Content-Type': 'application/json',
          ...getCORSHeaders(request, env)
        }
      });
    }

    try {
      // Parse JSON body
      const data = await request.json();

      // Validate required fields
      if (!data.email || !data.firstName) {
        return new Response(JSON.stringify({
          error: 'Missing required fields',
          message: 'Email and first name are required'
        }), {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            ...getCORSHeaders(request, env)
          }
        });
      }

      // Check honeypot - if filled, it's a bot
      if (data.winnie_pooh && data.winnie_pooh.trim().length > 0) {
        console.log('Bot detected via honeypot:', data);

        // Silently reject (don't tell the bot it was caught)
        return new Response(JSON.stringify({
          success: true,
          message: 'Thank you for your submission'
        }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCORSHeaders(request, env)
          }
        });
      }

      // Validate email format
      if (!isValidEmail(data.email)) {
        return new Response(JSON.stringify({
          error: 'Invalid email',
          message: 'Please provide a valid email address'
        }), {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            ...getCORSHeaders(request, env)
          }
        });
      }

      // Create submission object
      const submission = {
        firstName: sanitize(data.firstName),
        email: sanitize(data.email),
        page: sanitize(data.page || 'unknown'),
        submittedAt: new Date().toISOString(),
        ip: request.headers.get('CF-Connecting-IP'),
        userAgent: request.headers.get('User-Agent'),
        country: request.cf?.country || 'unknown'
      };

      // Generate unique key for KV storage
      const timestamp = Date.now();
      const key = `submission:${submission.page}:${timestamp}`;

      // Store in KV
      await env.SUBMISSIONS.put(
        key,
        JSON.stringify(submission),
        {
          metadata: {
            email: submission.email,
            page: submission.page,
            timestamp: submission.submittedAt
          }
        }
      );

      console.log('Submission stored:', key);

      // Return success response
      return new Response(JSON.stringify({
        success: true,
        message: 'Thank you for your submission'
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...getCORSHeaders(request, env)
        }
      });

    } catch (error) {
      console.error('Error processing submission:', error);

      return new Response(JSON.stringify({
        error: 'Internal server error',
        message: 'Something went wrong. Please try again later.'
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          ...getCORSHeaders(request, env)
        }
      });
    }
  }
};

/**
 * Handle CORS preflight requests
 */
function handleCORS(request, env) {
  return new Response(null, {
    status: 204,
    headers: getCORSHeaders(request, env)
  });
}

/**
 * Get CORS headers for response
 */
function getCORSHeaders(request, env) {
  const origin = request.headers.get('Origin');

  // Get allowed origins from environment variable
  const allowedOriginsStr = env.ALLOWED_ORIGINS || 'http://localhost:3000';
  const allowedOrigins = allowedOriginsStr.split(',').map(o => o.trim());

  // Check if origin is in the allowed list or matches wildcard patterns
  const isAllowed = allowedOrigins.some(allowed => {
    if (allowed.includes('*')) {
      // Handle wildcard patterns (e.g., https://*.netlify.app)
      const pattern = allowed.replace(/\*/g, '.*');
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(origin);
    }
    return allowed === origin;
  });

  // Default to first allowed origin if none match
  const defaultOrigin = allowedOrigins[0] || 'http://localhost:3000';

  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : defaultOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
}

/**
 * Validate email format
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Sanitize input to prevent XSS
 */
function sanitize(input) {
  if (typeof input !== 'string') return input;

  return input
    .trim()
    .replace(/[<>]/g, '') // Remove angle brackets
    .substring(0, 500); // Limit length
}
