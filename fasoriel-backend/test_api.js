const axios = require('axios');

async function testServices() {
  try {
    const res = await axios.get('http://localhost:5000/api/services');
    console.log('Services from API:', res.data);
  } catch (err) {
    console.error('API Error:', err.message);
    if (err.response) {
      console.error('Response data:', err.response.data);
    }
  }
}

testServices();
