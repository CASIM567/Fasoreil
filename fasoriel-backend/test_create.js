require('dotenv').config();
const axios = require('axios');

// First login to get a token
async function testCreate() {
  try {
    // Login as client
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'client1@fasoriel.com',
      password: 'client123'
    });
    const token = loginRes.data.token;
    console.log('Login OK, role:', loginRes.data.user.role);

    // Create intervention
    const createRes = await axios.post('http://localhost:5000/api/interventions', {
      titre: 'Test demande',
      description: 'Description de test',
      service_id: 'b513757b-1b21-42ed-b5e0-521326fd7898', // Installation réseau Wi-Fi
      adresse: 'Quartier Test'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Create OK:', createRes.data);
  } catch (err) {
    console.error('Error:', err.response?.data || err.message);
  }
}

testCreate();
