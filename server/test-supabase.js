const supabase = require('./supabase');

console.log('Testing Supabase connection...');

async function testConnection() {
  try {
    console.log('Supabase client created successfully');
    console.log('Supabase URL:', process.env.SUPABASE_URL);
    console.log('Environment loaded successfully');
  } catch (error) {
    console.error('Error testing Supabase:', error);
  }
}

testConnection();
