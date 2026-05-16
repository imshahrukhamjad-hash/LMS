const axios = require('axios');
const fs = require('fs');
const lines = fs.readFileSync('.env', 'utf-8').split('\n');
const env = {};
for (const l of lines) {
  if (l.includes('=')) {
    const p = l.split('=');
    env[p[0].trim()] = p.slice(1).join('=').trim();
  }
}
const credentials = Buffer.from(env.ZOOM_CLIENT_ID + ':' + env.ZOOM_CLIENT_SECRET).toString('base64');
axios.post('https://zoom.us/oauth/token?grant_type=account_credentials&account_id=' + env.ZOOM_ACCOUNT_ID, {}, { headers: { Authorization: 'Basic ' + credentials } })
.then(async (res) => {
  const token = res.data.access_token;
  try {
    const usersResponse = await axios.get('https://api.zoom.us/v2/users', { headers: { Authorization: 'Bearer ' + token } });
    const hostUserId = usersResponse.data.users[0].id;
    const meetingResponse = await axios.post('https://api.zoom.us/v2/users/' + hostUserId + '/meetings', { topic: 'Test Class', type: 2, start_time: new Date().toISOString(), duration: 30, timezone: 'UTC' }, { headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' } });
    console.log('SUCCESS! Meeting Join URL:', meetingResponse.data.join_url);
  } catch (e) {
    console.error('MEETING API ERROR:', e.response ? JSON.stringify(e.response.data) : e.message);
  }
}).catch(e => {
  console.error('OAUTH HEADER ERROR:', e.response ? JSON.stringify(e.response.data) : e.message);
});
