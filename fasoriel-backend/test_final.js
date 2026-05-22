const axios = require('axios');

async function test() {
  try {
    const res = await axios.get('http://127.0.0.1:5000/api/services');
    console.log('API Response:', JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error('Error:', err.message);
  }
}
test();
