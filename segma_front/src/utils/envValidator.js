/**
 * Environment Configuration Validator
 * This file validates that all required environment variables are set
 */

const requiredEnvVars = [
  'VITE_API_URL',
  'VITE_PUSHER_APP_KEY',
  'VITE_PUSHER_APP_CLUSTER',
  'VITE_PUSHER_HOST'
];

const missingVars = requiredEnvVars.filter(
  varName => !import.meta.env[varName]
);

if (missingVars.length > 0) {
  console.error(
    `❌ Missing required environment variables: ${missingVars.join(', ')}`,
    '\n\n📝 Please create a .env file in segma_front/ with the following variables:',
    '\nVITE_API_URL=http://localhost:8000',
    '\nVITE_PUSHER_APP_KEY=d07b1a8bbe9c522fa7fb',
    '\nVITE_PUSHER_APP_CLUSTER=eu',
    '\nVITE_PUSHER_HOST=ws-eu.pusher.com'
  );
  throw new Error(`Missing environment variables: ${missingVars.join(', ')}`);
}

console.log('✅ All environment variables loaded successfully');

export const validateEnvironment = () => {
  return {
    apiUrl: import.meta.env.VITE_API_URL,
    pusherKey: import.meta.env.VITE_PUSHER_APP_KEY,
    pusherCluster: import.meta.env.VITE_PUSHER_APP_CLUSTER,
    pusherHost: import.meta.env.VITE_PUSHER_HOST
  };
};
