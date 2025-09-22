const axios = require('axios');

async function testBackend() {
  try {
    console.log('Testing backend connection...');
    
    // Test elections endpoint
    const response = await axios.get('http://localhost:5000/api/elections');
    console.log('✅ Backend is running!');
    console.log('Elections found:', response.data.elections?.length || response.data.length || 0);
    
    // Test auth endpoint
    try {
      await axios.get('http://localhost:5000/api/auth/me');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Auth endpoint is working (401 expected without token)');
      }
    }
    
  } catch (error) {
    console.log('❌ Backend connection failed:');
    console.log('Error:', error.message);
    console.log('\nMake sure to:');
    console.log('1. Start MongoDB: net start MongoDB');
    console.log('2. Start backend: cd backend && npm start');
  }
}

testBackend();
