// Rate limiting middleware
class RateLimiter {
  private static requests = new Map<string, { count: number; resetTime: number }>();
  private static readonly MAX_REQUESTS = 10; // 10 requests per minute
  private static readonly WINDOW_MS = 60000; // 1 minute

  static isAllowed(identifier: string): boolean {
    const now = Date.now();
    const userRequests = this.requests.get(identifier);

    if (!userRequests || now > userRequests.resetTime) {
      // Reset or create new entry
      this.requests.set(identifier, {
        count: 1,
        resetTime: now + this.WINDOW_MS
      });
      return true;
    }

    if (userRequests.count >= this.MAX_REQUESTS) {
      return false;
    }

    userRequests.count++;
    return true;
  }

  static getRemainingRequests(identifier: string): number {
    const userRequests = this.requests.get(identifier);
    if (!userRequests || Date.now() > userRequests.resetTime) {
      return this.MAX_REQUESTS;
    }
    return Math.max(0, this.MAX_REQUESTS - userRequests.count);
  }
}

export { RateLimiter };