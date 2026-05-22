const axios = require('axios');

async function stressTest() {
  for (let i = 0; i < 5; i++) {
    try {
      const res = await axios.get('http://localhost:5000/api/services');
      console.log(`Attempt ${i+1}: Found ${res.data.services.length} services`);
    } catch (err) {
      console.error(`Attempt ${i+1} Failed:`, err.message);
    }
  }
}
stressTest();
