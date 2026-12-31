export const healthService = {
  getLiveness() {
    return {
      service: 'campuscare-api',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  },
};

